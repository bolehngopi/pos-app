<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Category>
 */
class CategoryFactory extends Factory
{
    protected $model = Category::class;

    public function definition(): array
    {
        $name = $this->faker->unique()->words(2, true);

        return [
            'name' => Str::title($name),
            'slug' => Str::slug($name.'-'.$this->faker->unique()->numberBetween(100, 999)),
            'description' => $this->faker->optional()->sentence(8),
            'is_active' => $this->faker->boolean(90),
            'image_path' => $this->faker->optional()->imageUrl(640, 480, 'food', true),
        ];
    }
}
