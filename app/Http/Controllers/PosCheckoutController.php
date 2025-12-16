<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatusEnum;
use App\Http\Requests\PosCheckoutRequest;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PosCheckoutController extends Controller
{
    public function __invoke(PosCheckoutRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $cartItems = collect($data['items']);
        $taxRate = (float) config('pos.tax_rate', 0.1);

        $productIds = $cartItems->pluck('product_id')->unique()->values();
        $products = Product::query()
            ->with(['variants:id,name,price,product_id', 'modifiers:id,name,price,product_id'])
            ->whereIn('id', $productIds)
            ->get()
            ->keyBy('id');

        if ($products->count() !== $productIds->count()) {
            throw ValidationException::withMessages([
                'items' => 'One or more products are no longer available.',
            ]);
        }

        $preparedItems = $cartItems->map(function (array $item, int $index) use ($products) {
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
                        "items.$index.variant_id" => 'Selected variant is no longer available for this product.',
                    ]);
                }
            }

            $modifierIds = collect($item['modifiers'] ?? [])
                ->filter()
                ->unique()
                ->values();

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
                'modifiers' => $modifiers,
                'modifier_payload' => $modifiers->map(fn($modifier) => [
                    'id' => $modifier->id,
                    'name' => $modifier->name,
                    'price' => (float) $modifier->price,
                ])->values()->all(),
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
            ];
        });

        $stockAdjustments = $preparedItems
            ->groupBy(fn(array $item) => $item['product']->id)
            ->map(fn($items) => $items->sum('quantity'));

        $subtotal = $preparedItems->reduce(
            fn(float $carry, array $item) => $carry + ($item['unit_price'] * $item['quantity']),
            0.0
        );

        $taxAmount = round($subtotal * $taxRate, 2);
        $total = round($subtotal + $taxAmount, 2);

        $payments = collect($data['payments'])->map(
            function (array $payment, int $index) {
                $amountDue = round((float) $payment['amount_due'], 2);
                $amountReceived = array_key_exists('amount_received', $payment)
                    ? round((float) $payment['amount_received'], 2)
                    : $amountDue;

                if ($amountReceived + 0.0001 < $amountDue) {
                    throw ValidationException::withMessages([
                        "payments.$index.amount_received" => 'Amount received must cover the amount due.',
                    ]);
                }

                return [
                    'method' => $payment['method'],
                    'amount_due' => $amountDue,
                    'amount_received' => $amountReceived,
                    'change' => max(round($amountReceived - $amountDue, 2), 0),
                ];
            }
        );

        $dueTotal = round($payments->sum('amount_due'), 2);
        if (abs($dueTotal - $total) > 0.01) {
            throw ValidationException::withMessages([
                'payments' => 'Payment breakdown must match the total due.',
            ]);
        }

        $amountPaid = round($payments->sum('amount_received'), 2);

        if ($amountPaid + 0.0001 < $total) {
            throw ValidationException::withMessages([
                'payments' => 'Total amount received cannot be less than the total due.',
            ]);
        }

        $change = round(max($amountPaid - $total, 0), 2);

        $cashierId = (int) $request->user()->id;

        $order = DB::transaction(function () use ($preparedItems, $data, $total, $cashierId, $payments, $stockAdjustments) {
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
                'cashier_id' => $cashierId,
                'reference_number' => $this->generateReferenceNumber(),
                'customer_name' => $data['customer_name'] ?? null,
                'customer_email' => $data['customer_email'] ?? null,
                'total_amount' => $total,
                'status' => OrderStatusEnum::COMPLETED->value,
            ]);

            $order->orderItems()->createMany(
                $preparedItems->map(fn(array $item) => [
                    'product_id' => $item['product']->id,
                    'variant_id' => $item['variant']?->id,
                    'quantity' => $item['quantity'],
                    'price' => $item['unit_price'],
                    'modifiers' => $item['modifier_payload'],
                ])->all()
            );

            $order->payments()->createMany(
                $payments->map(fn(array $payment) => [
                    'external_id' => (string) Str::uuid(),
                    'reference_id' => $order->reference_number,
                    'currency' => 'IDR',
                    'amount_received' => (int) round($payment['amount_received'] * 100),
                    'fee' => 0,
                    'status' => 'paid',
                    'payment_method_type' => $payment['method'],
                    'payment_channel' => $payment['method'],
                    'paid_at' => now(),
                    'metadata' => [
                        'amount_due' => $payment['amount_due'],
                        'change' => $payment['change'],
                    ],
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

        $primaryPaymentMethod = $payments->first()['method']
            ?? array_key_first(config('pos.payment_methods', []))
            ?? 'cash';

        $customerName = $data['customer_name'] ?? null;
        $customerEmail = $data['customer_email'] ?? null;

        $receipt = [
            'reference_number' => $order->reference_number,
            'subtotal' => $subtotal,
            'tax' => $taxAmount,
            'tax_rate' => $taxRate,
            'total' => $total,
            'amount_paid' => $amountPaid,
            'change' => $change,
            'payment_method' => $primaryPaymentMethod,
            'customer_name' => $customerName,
            'customer_email' => $customerEmail,
            'placed_at' => optional($order->created_at)->toIso8601String() ?? now()->toIso8601String(),
            'payments' => $payments->values()->all(),
            'receipt_url' => route('pos.orders.receipt', $order),
            'items' => $preparedItems->map(fn(array $item) => [
                'name' => $item['product']->name,
                'variant' => $item['variant']?->name,
                'modifiers' => $item['modifier_payload'],
                'quantity' => $item['quantity'],
                'unit_price' => $item['unit_price'],
                'line_total' => round($item['unit_price'] * $item['quantity'], 2),
            ])->values()->all(),
        ];

        return redirect()
            ->route('pos.index')
            ->with('success', 'Order ' . $order->reference_number . ' completed successfully!')
            ->with('recent_order', $receipt);
    }

    private function generateReferenceNumber(): string
    {
        do {
            $reference = 'POS-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));
        } while (Order::where('reference_number', $reference)->exists());

        return $reference;
    }
}
