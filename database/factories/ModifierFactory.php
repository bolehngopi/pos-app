<?php

namespace Database\Factories;

use App\Models\Modifier;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Modifier>
 */
class ModifierFactory extends Factory
{
    protected $model = Modifier::class;

    public function definition(): array
    {
        return [
            'name' => $this->faker->randomElement([
                'Extra Shot',
                'Whipped Cream',
                'Soy Milk',
                'Vanilla Syrup',
                'Caramel Drizzle',
            ]),
            'price' => $this->faker->randomFloat(2, 1000, 10000),
            'product_id' => Product::factory(),
        ];
    }
}
