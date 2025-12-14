<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use function collect;
use function random_int;

/**
 * @extends Factory<OrderItem>
 */
class OrderItemFactory extends Factory
{
    protected $model = OrderItem::class;

    public function definition(): array
    {
        return [
            'order_id' => Order::factory(),
            'product_id' => Product::factory()->hasVariants(3)->hasModifiers(3),
            'variant_id' => null,
            'quantity' => $this->faker->numberBetween(1, 5),
            'price' => 0,
            'modifiers' => [],
            'notes' => $this->faker->optional()->sentence(),
        ];
    }

    public function configure(): static
    {
        return $this
            ->afterMaking(fn (OrderItem $orderItem) => $this->applyVariantAndModifiers($orderItem))
            ->afterCreating(fn (OrderItem $orderItem) => $this->applyVariantAndModifiers($orderItem, true));
    }

    private function applyVariantAndModifiers(OrderItem $orderItem, bool $shouldPersist = false): void
    {
        $product = $orderItem->relationLoaded('product')
            ? $orderItem->product
            : Product::with(['variants', 'modifiers'])->find($orderItem->product_id);

        if (! $product) {
            return;
        }

        $variant = $product->variants->isNotEmpty()
            ? $product->variants->random()
            : null;

        $maxSelectableModifiers = min(2, $product->modifiers->count());
        $selectedModifiers = collect();

        if ($maxSelectableModifiers > 0) {
            $take = random_int(0, $maxSelectableModifiers);

            if ($take === 1) {
                $selectedModifiers = collect([$product->modifiers->random()]);
            } elseif ($take > 1) {
                $selectedModifiers = collect($product->modifiers->random($take));
            }
        }

        $orderItem->variant_id = $variant?->id;
        $orderItem->modifiers = $selectedModifiers
            ->map(fn ($modifier) => [
                'id' => $modifier->id,
                'name' => $modifier->name,
                'price' => (float) $modifier->price,
            ])
            ->values()
            ->all();

        $modifierTotal = $selectedModifiers->sum(fn ($modifier) => (float) $modifier->price);
        $variantPrice = $variant ? (float) $variant->price : 0;
        $orderItem->price = round((float) $product->price + $variantPrice + $modifierTotal, 2);

        if ($shouldPersist) {
            $orderItem->save();
        }
    }
}
