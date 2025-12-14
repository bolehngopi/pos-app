<?php

namespace App\Http\Controllers;

use App\Concerns\ResolvesCustomerUser;
use App\Enums\OrderStatusEnum;
use App\Http\Requests\SelfOrderRequest;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SelfOrderController extends Controller
{
    use ResolvesCustomerUser;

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

    public function store(SelfOrderRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $cartItems = collect($data['items']);
        $taxRate = (float) config('pos.tax_rate', 0.1);

        $productIds = $cartItems->pluck('product_id')->unique()->values();
        $products = Product::with([
            'variants:id,name,price,product_id',
            'modifiers:id,name,price,product_id',
        ])->whereIn('id', $productIds)->get()->keyBy('id');

        if ($products->count() !== $productIds->count()) {
            throw ValidationException::withMessages([
                'items' => 'One or more selected products are not available anymore.',
            ]);
        }

        $preparedItems = $cartItems->map(function (array $item, int $index) use ($products) {
            $product = $products->get($item['product_id']);

            if (! $product) {
                throw ValidationException::withMessages([
                    "items.$index.product_id" => 'Selected product is invalid.',
                ]);
            }

            $quantity = (int) $item['quantity'];

            $variant = null;
            if (! empty($item['variant_id'])) {
                $variant = $product->variants->firstWhere('id', $item['variant_id']);

                if (! $variant) {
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

            $modifierTotal = $modifiers->sum(fn ($modifier) => (float) $modifier->price);
            $unitPrice = round((float) $product->price + ($variant ? (float) $variant->price : 0) + $modifierTotal, 2);

            return [
                'product' => $product,
                'variant' => $variant,
                'modifiers' => $modifiers,
                'modifier_payload' => $modifiers->map(fn ($modifier) => [
                    'id' => $modifier->id,
                    'name' => $modifier->name,
                    'price' => (float) $modifier->price,
                ])->values()->all(),
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
            ];
        });

        $subtotal = $preparedItems->reduce(
            fn (float $carry, array $item) => $carry + ($item['unit_price'] * $item['quantity']),
            0.0
        );

        $taxAmount = round($subtotal * $taxRate, 2);
        $total = round($subtotal + $taxAmount, 2);

        $customer = $this->resolveCustomerUser($data['customer_name'], $data['customer_email']);
        $cashier = $this->resolveCashier();

        $order = DB::transaction(function () use ($preparedItems, $data, $subtotal, $taxAmount, $total, $customer, $cashier) {
            $order = Order::create([
                'cashier_id' => $cashier->id,
                'customer_id' => $customer?->id,
                'reference_number' => $this->generateReferenceNumber(),
                'customer_name' => $customer?->name ?? $data['customer_name'],
                'customer_email' => $customer?->email ?? $data['customer_email'],
                'total_amount' => $total,
                'status' => OrderStatusEnum::PENDING->value,
            ]);

            $order->orderItems()->createMany(
                $preparedItems->map(fn (array $item) => [
                    'product_id' => $item['product']->id,
                    'variant_id' => $item['variant']?->id,
                    'quantity' => $item['quantity'],
                    'price' => $item['unit_price'],
                    'modifiers' => $item['modifier_payload'],
                ])->all()
            );

            return $order;
        });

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
            'items' => $preparedItems->map(fn (array $item) => [
                'name' => $item['product']->name,
                'variant' => $item['variant']?->name,
                'modifiers' => $item['modifier_payload'],
                'quantity' => $item['quantity'],
                'unit_price' => $item['unit_price'],
                'line_total' => round($item['unit_price'] * $item['quantity'], 2),
            ])->values()->all(),
        ];

        return redirect()
            ->route('self-order.index')
            ->with('success', 'Order placed! Please keep the reference number for pickup.')
            ->with('recent_self_order', $receipt);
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

        if (! $cashier) {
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
}
