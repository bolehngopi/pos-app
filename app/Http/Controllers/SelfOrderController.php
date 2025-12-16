<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatusEnum;
use App\Http\Requests\SelfOrderCartRequest;
use App\Http\Requests\SelfOrderRequest;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SelfOrderController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('self-order/index', [
            'categories' => $this->categories(),
            'products' => $this->products(),
            'taxRate' => (float) config('pos.tax_rate', 0.1),
            'paymentMethods' => config('pos.payment_methods'),
            'recentOrder' => session('recent_self_order'),
        ]);
    }

    public function prepare(SelfOrderCartRequest $request): RedirectResponse
    {
        $cart = $this->buildCartSnapshot(collect($request->validated()['items']));

        session(['self_order_checkout' => $cart]);

        return redirect()->route('self-order.checkout');
    }

    public function checkout(): Response|RedirectResponse
    {
        $cart = session('self_order_checkout');

        if (!$cart || empty($cart['items'])) {
            return redirect()
                ->route('self-order.index')
                ->with('error', 'Add menu items before opening checkout.');
        }

        return Inertia::render('self-order/checkout', [
            'cart' => $cart,
            'paymentMethods' => config('pos.payment_methods'),
            'recentOrder' => session('recent_self_order'),
        ]);
    }

    public function store(SelfOrderRequest $request): RedirectResponse
    {
        $cart = session('self_order_checkout');

        if (!$cart || empty($cart['items'])) {
            throw ValidationException::withMessages([
                'items' => 'Your checkout session has expired. Please rebuild your order.',
            ]);
        }

        $data = $request->validated();

        $sessionItems = collect($cart['items']);
        $sessionTokens = $sessionItems->pluck('token');
        $itemNotes = collect($data['items'] ?? [])->keyBy('token');

        $unknownTokens = $itemNotes->keys()->diff($sessionTokens);

        if ($unknownTokens->isNotEmpty()) {
            throw ValidationException::withMessages([
                'items' => 'Your cart has changed. Please restart checkout.',
            ]);
        }

        $preparedItems = $sessionItems->map(function (array $item) use ($itemNotes) {
            $note = $itemNotes->get($item['token'])['note'] ?? null;
            $note = filled($note) ? $note : null;

            return array_merge($item, [
                'note' => $note,
            ]);
        });

        $subtotal = round($preparedItems->sum(fn(array $item) => $item['unit_price'] * $item['quantity']), 2);
        $taxRate = $cart['tax_rate'] ?? (float) config('pos.tax_rate', 0.1);
        $taxAmount = round($subtotal * $taxRate, 2);
        $total = round($subtotal + $taxAmount, 2);
        $stockAdjustments = $preparedItems
            ->groupBy('product_id')
            ->map(fn($items) => $items->sum('quantity'));

        $customer = Auth::user();

        $order = DB::transaction(function () use ($preparedItems, $data, $total, $customer, $stockAdjustments) {
            $productsToLock = Product::query()
                ->whereIn('id', $stockAdjustments->keys())
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($stockAdjustments as $productId => $requiredQuantity) {
                $lockedProduct = $productsToLock->get($productId);

                if (!$lockedProduct) {
                    throw ValidationException::withMessages([
                        'items' => 'One or more products are no longer available.',
                    ]);
                }

                if ((int) $lockedProduct->stock_quantity < $requiredQuantity) {
                    throw ValidationException::withMessages([
                        'items' => 'Insufficient stock for ' . $lockedProduct->name . '.',
                    ]);
                }
            }

            $order = Order::create([
                'customer_id' => $customer?->id,
                'reference_number' => $this->generateReferenceNumber(),
                'customer_name' => $customer?->name ?? $data['customer_name'],
                'customer_email' => $customer?->email ?? $data['customer_email'],
                'total_amount' => $total,
                'status' => OrderStatusEnum::PENDING->value,
                'notes' => $data['order_note'] ?? null,
            ]);

            $order->orderItems()->createMany(
                $preparedItems->map(fn(array $item) => [
                    'product_id' => $item['product_id'],
                    'variant_id' => $item['variant_id'],
                    'quantity' => $item['quantity'],
                    'price' => $item['unit_price'],
                    'modifiers' => $item['modifiers'],
                    'notes' => $item['note'],
                ])->all()
            );

            foreach ($stockAdjustments as $productId => $requiredQuantity) {
                $product = $productsToLock->get($productId);
                if ($product) {
                    $product->decrement('stock_quantity', $requiredQuantity);
                }
            }

            return $order;
        });

        session()->forget('self_order_checkout');

        $receipt = [
            'reference_number' => $order->reference_number,
            'subtotal' => $subtotal,
            'tax' => $taxAmount,
            'tax_rate' => $taxRate,
            'total' => $total,
            'payment_method' => $data['payment_method'],
            'customer_name' => $order->customer_name,
            'customer_email' => $order->customer_email,
            'placed_at' => now()->toIso8601String(),
            'items' => $preparedItems->map(fn(array $item) => [
                'name' => $item['name'],
                'variant' => $item['variant'],
                'modifiers' => $item['modifiers'],
                'quantity' => $item['quantity'],
                'unit_price' => $item['unit_price'],
                'line_total' => round($item['unit_price'] * $item['quantity'], 2),
            ])->values()->all(),
        ];

        return redirect()
            ->route('self-order.orders.show', ['order' => $order->reference_number])
            ->with('success', 'Order placed! Please keep the reference number for pickup.')
            ->with('recent_self_order', $receipt);
    }

    public function show(Order $order): Response
    {
        $orderPayload = $this->transformOrder($order);
        $recentOrder = session('recent_self_order');

        return Inertia::render('self-order/order', [
            'order' => $orderPayload,
            'paymentMethod' => $recentOrder['payment_method'] ?? null,
            'recentOrder' => $recentOrder,
        ]);
    }

    public function downloadReceipt(Order $order)
    {
        $orderPayload = $this->transformOrder($order);
        $recentOrder = session('recent_self_order');
        $paymentMethod = $recentOrder['payment_method'] ?? 'Pay at pickup';
        $placedAt = $orderPayload['created_at']
            ? Carbon::parse($orderPayload['created_at'])
                ->timezone(config('app.timezone'))
                ->format('M d, Y h:i A')
            : null;
        $statusLabel = $this->statusLabel($orderPayload['status']);

        $pdf = Pdf::loadView('pdf.self-order-receipt', [
            'order' => $orderPayload,
            'items' => $orderPayload['items'],
            'summary' => $orderPayload['summary'],
            'paymentMethod' => $paymentMethod,
            'placedAt' => $placedAt,
            'statusLabel' => $statusLabel,
        ])->setPaper('a4');

        return $pdf->download('receipt-' . $orderPayload['reference_number'] . '.pdf');
    }

    protected function buildCartSnapshot($cartItems): array
    {
        $cartCollection = collect($cartItems);
        $taxRate = (float) config('pos.tax_rate', 0.1);

        $productIds = $cartCollection->pluck('product_id')->unique()->values();
        $products = Product::with([
            'variants:id,name,price,product_id',
            'modifiers:id,name,price,product_id',
        ])->whereIn('id', $productIds)->get()->keyBy('id');

        if ($products->count() !== $productIds->count()) {
            throw ValidationException::withMessages([
                'items' => 'One or more selected products are not available anymore.',
            ]);
        }

        $preparedItems = $cartCollection->map(function (array $item, int $index) use ($products) {
            $product = $products->get($item['product_id']);

            if (!$product) {
                throw ValidationException::withMessages([
                    "items.$index.product_id" => 'Selected product is invalid.',
                ]);
            }

            $quantity = (int) $item['quantity'];

            $variant = null;
            if (!empty($item['variant_id'])) {
                $variant = $product->variants->firstWhere('id', $item['variant_id']);

                if (!$variant) {
                    throw ValidationException::withMessages([
                        "items.$index.variant_id" => 'Selected variant is not available for this product.',
                    ]);
                }
            }

            $modifierIds = collect($item['modifiers'] ?? [])->filter()->unique()->values();
            $modifiers = $product->modifiers->whereIn('id', $modifierIds)->values();

            if ($modifiers->count() !== $modifierIds->count()) {
                throw ValidationException::withMessages([
                    "items.$index.modifiers" => 'One or more modifiers are invalid for this product.',
                ]);
            }

            $modifierTotal = $modifiers->sum(fn($modifier) => (float) $modifier->price);
            $unitPrice = round((float) $product->price + ($variant ? (float) $variant->price : 0) + $modifierTotal, 2);

            return [
                'product' => $product,
                'variant' => $variant,
                'modifier_payload' => $modifiers->map(fn($modifier) => [
                    'id' => $modifier->id,
                    'name' => $modifier->name,
                    'price' => (float) $modifier->price,
                ])->values()->all(),
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
            ];
        });

        $subtotal = round($preparedItems->sum(fn(array $item) => $item['unit_price'] * $item['quantity']), 2);
        $taxAmount = round($subtotal * $taxRate, 2);
        $total = round($subtotal + $taxAmount, 2);

        $sessionItems = $preparedItems->map(function (array $item) {
            $product = $item['product'];
            $variant = $item['variant'];

            return [
                'token' => (string) Str::uuid(),
                'product_id' => $product->id,
                'variant_id' => $variant?->id,
                'name' => $product->name,
                'variant' => $variant?->name,
                'image' => $product->image_path
                    ? asset('storage/' . $product->image_path)
                    : null,
                'modifiers' => $item['modifier_payload'],
                'quantity' => $item['quantity'],
                'unit_price' => $item['unit_price'],
                'line_total' => round($item['unit_price'] * $item['quantity'], 2),
            ];
        });

        return [
            'items' => $sessionItems->values()->all(),
            'subtotal' => $subtotal,
            'tax' => $taxAmount,
            'total' => $total,
            'tax_rate' => $taxRate,
        ];
    }

    protected function categories()
    {
        return Category::query()
            ->select(['id', 'name', 'slug', 'is_active', 'image_path'])
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(function (Category $category) {
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'is_active' => $category->is_active,
                    'image' => $category->image_path
                        ? asset('storage/' . $category->image_path)
                        : null,
                ];
            });
    }

    protected function products()
    {
        return Product::query()
            ->with([
                'category:id,name',
                'variants:id,name,price,product_id',
                'modifiers:id,name,price,product_id',
            ])
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(function (Product $product) {
                return [
                    'id' => $product->id,
                    'category_id' => $product->category_id,
                    'category' => $product->category
                        ? [
                            'id' => $product->category->id,
                            'name' => $product->category->name,
                        ]
                        : null,
                    'name' => $product->name,
                    'description' => $product->description,
                    'price' => (float) $product->price,
                    'stock_quantity' => $product->stock_quantity,
                    'image' => $product->image_path
                        ? asset('storage/' . $product->image_path)
                        : null,
                    'variants' => $product->variants->map(function ($variant) {
                        return [
                            'id' => $variant->id,
                            'name' => $variant->name,
                            'price' => (float) $variant->price,
                        ];
                    }),
                    'modifiers' => $product->modifiers->map(function ($modifier) {
                        return [
                            'id' => $modifier->id,
                            'name' => $modifier->name,
                            'price' => (float) $modifier->price,
                        ];
                    }),
                ];
            });
    }

    protected function resolveCashier(): User
    {
        $cashier = User::cashiers()->orderBy('id')->first();

        if (!$cashier) {
            throw ValidationException::withMessages([
                'items' => 'No cashier is available to assign this order. Please create a cashier account first.',
            ]);
        }

        return $cashier;
    }

    protected function generateReferenceNumber(): string
    {
        do {
            $reference = 'KIOSK-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));
        } while (Order::where('reference_number', $reference)->exists());

        return $reference;
    }

    protected function transformOrder(Order $order): array
    {
        $order->loadMissing([
            'orderItems.product:id,name,image_path,description',
            'orderItems.variant:id,name',
        ]);

        $items = $order->orderItems->map(function (OrderItem $item) {
            $product = $item->product;
            $variant = $item->variant;

            return [
                'id' => $item->id,
                'name' => $product?->name ?? 'Menu item',
                'variant' => $variant?->name,
                'image' => $product?->image_path
                    ? asset('storage/' . $product->image_path)
                    : null,
                'quantity' => $item->quantity,
                'unit_price' => (float) $item->price,
                'line_total' => round((float) $item->price * $item->quantity, 2),
                'modifiers' => collect($item->modifiers ?? [])->map(function ($modifier) {
                    return [
                        'id' => $modifier['id'] ?? null,
                        'name' => $modifier['name'] ?? 'Custom option',
                        'price' => (float) ($modifier['price'] ?? 0),
                    ];
                })->values()->all(),
                'notes' => $item->notes,
            ];
        });

        $subtotal = round($items->sum(fn(array $item) => $item['line_total']), 2);
        $tax = round((float) $order->total_amount - $subtotal, 2);
        if ($tax < 0) {
            $tax = 0.0;
        }

        return [
            'reference_number' => $order->reference_number,
            'status' => $order->status,
            'customer_name' => $order->customer_name,
            'customer_email' => $order->customer_email,
            'notes' => $order->notes,
            'total_amount' => (float) $order->total_amount,
            'created_at' => $order->created_at?->toIso8601String(),
            'items' => $items->values()->all(),
            'summary' => [
                'subtotal' => $subtotal,
                'tax' => $tax,
                'total' => (float) $order->total_amount,
            ],
        ];
    }

    protected function statusLabel(string $status): string
    {
        return [
            OrderStatusEnum::PENDING->value => 'Brewing',
            OrderStatusEnum::COMPLETED->value => 'Ready for pickup',
            OrderStatusEnum::CANCELED->value => 'Canceled',
            'refunded' => 'Refunded',
        ][$status] ?? ucfirst($status);
    }
}
