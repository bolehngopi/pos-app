<?php

namespace Database\Seeders;

use App\Enums\UserRoleEnum;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $user = User::firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'username' => 'testuser',
                'password' => 'password',
                'email_verified_at' => now(),
                'role' => UserRoleEnum::CASHIER->value,
            ]
        );

        $products = Product::factory()
            ->count(12)
            ->hasVariants(3)
            ->hasModifiers(2)
            ->create();

        $products->each(function (Product $product) use ($user) {
            Order::factory()
                ->for($user, 'cashier')
                ->has(
                    OrderItem::factory()
                        ->state(fn () => [
                            'product_id' => $product->id,
                            'quantity' => random_int(1, 3),
                        ])
                        ->count(random_int(1, 3))
                )
                ->create();
        });
    }
}
