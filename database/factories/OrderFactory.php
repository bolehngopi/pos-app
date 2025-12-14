<?php

namespace Database\Factories;

use App\Enums\OrderStatusEnum;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    protected $model = Order::class;

    public function definition(): array
    {
        return [
            'cashier_id' => User::factory(),
            'reference_number' => 'POS-' . $this->faker->unique()->numerify('########'),
            'total_amount' => $this->faker->randomFloat(2, 10000, 250000),
            'status' => $this->faker->randomElement(OrderStatusEnum::values()),
            'notes' => $this->faker->optional()->paragraph(),
        ];
    }
}
