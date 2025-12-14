<?php

namespace App\Http\Controllers;

use App\Concerns\ResolvesCustomerUser;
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
    use ResolvesCustomerUser;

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
        $amountPaid = round((float) $data['amount_paid'], 2);

        if ($amountPaid + 0.0001 < $total) {
            throw ValidationException::withMessages([
                'amount_paid' => 'Amount received cannot be less than the total due.',
            ]);
        }

        $change = round($amountPaid - $total, 2);

        $cashierId = (int) $request->user()->id;
        $customer = $this->resolveCustomerUser($data['customer_name'] ?? null, $data['customer_email'] ?? null);

        $order = DB::transaction(function () use ($preparedItems, $data, $total, $cashierId, $customer) {
            $order = Order::create([
            'cashier_id' => $cashierId,
            'customer_id' => $customer?->id,
                'reference_number' => $this->generateReferenceNumber(),
                'customer_name' => $customer?->name ?? $data['customer_name'] ?? null,
                'customer_email' => $customer?->email ?? $data['customer_email'] ?? null,
                'total_amount' => $total,
                'status' => OrderStatusEnum::COMPLETED->value,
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
            'amount_paid' => $amountPaid,
            'change' => $change,
            'payment_method' => $data['payment_method'],
            'customer_name' => $customer?->name ?? $data['customer_name'] ?? null,
            'customer_email' => $customer?->email ?? $data['customer_email'] ?? null,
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
