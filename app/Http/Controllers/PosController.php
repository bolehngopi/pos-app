<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Inertia\Inertia;

class PosController extends Controller
{
    public function __invoke()
    {
        $categories = Category::query()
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

        $products = Product::query()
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

        return Inertia::render('pos', [
            'categories' => $categories,
            'products' => $products,
            'taxRate' => (float) config('pos.tax_rate', 0.1),
            'paymentMethods' => config('pos.payment_methods'),
            'recentOrder' => session('recent_order'),
        ]);
    }
}
