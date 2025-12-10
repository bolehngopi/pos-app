<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\Variant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Variant>
 */
class VariantFactory extends Factory
{
    protected $model = Variant::class;

    public function definition(): array
    {
        return [
            'name' => $this->faker->randomElement(['Small', 'Medium', 'Large', 'Extra Large']),
            'price' => $this->faker->randomFloat(2, 0, 10000),
            'product_id' => Product::factory(),
        ];
    }
}
