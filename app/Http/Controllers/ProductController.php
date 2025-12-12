<?php

namespace App\Http\Controllers;

use App\Http\Requests\Product\ProductStoreRequest;
use App\Http\Requests\Product\ProductUpdateRequest;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $status = (string) $request->query('status', 'all');

        $filters = [
            'search' => $search !== '' ? $search : null,
            'category_id' => $request->filled('category_id')
                ? (int) $request->query('category_id')
                : null,
            'status' => in_array($status, ['active', 'inactive'], true)
                ? $status
                : 'all',
        ];

        $products = Product::with('category')
            ->when($filters['search'], function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($filters['category_id'], fn ($query, $categoryId) => $query->where('category_id', $categoryId))
            ->when($filters['status'] === 'active', fn ($query) => $query->where('is_active', true))
            ->when($filters['status'] === 'inactive', fn ($query) => $query->where('is_active', false))
            ->latest()
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('products/index', [
            'products' => $products,
            'categories' => Category::orderBy('name')->get(['id', 'name']),
            'filters' => [
                'search' => $filters['search'],
                'category_id' => $filters['category_id'],
                'status' => $filters['status'] ?? 'all',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('products/create', [
            'categories' => Category::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(ProductStoreRequest $request): RedirectResponse
    {
        $payload = $this->formatPayload($request);
        $payload['image_path'] = $this->handleImageUpload($request);

        $product = Product::create($payload);

        $this->syncVariants($product, $request->validated('variants') ?? []);
        $this->syncModifiers($product, $request->validated('modifiers') ?? []);

        return redirect()->route('products.index')
            ->with('success', 'Product created successfully.');
    }

    public function edit(Product $product): Response
    {
        return Inertia::render('products/edit', [
            'product' => $product->load('category', 'variants', 'modifiers'),
            'categories' => Category::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(ProductUpdateRequest $request, Product $product): RedirectResponse
    {
        $payload = $this->formatPayload($request);
        $payload['image_path'] = $this->handleImageUpload($request, $product);

        $product->update($payload);

        $this->syncVariants($product, $request->validated('variants') ?? []);
        $this->syncModifiers($product, $request->validated('modifiers') ?? []);

        return redirect()->route('products.index')
            ->with('success', 'Product updated successfully.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        if ($product->image_path) {
            Storage::disk('public')->delete($product->image_path);
        }

        $product->delete();

        return redirect()->route('products.index')
            ->with('success', 'Product deleted successfully.');
    }

    private function formatPayload(FormRequest $request): array
    {
        $data = $request->validated();
        $data['is_active'] = $request->boolean('is_active');
        $data['price'] = (float) $data['price'];
        $data['stock_quantity'] = isset($data['stock_quantity'])
            ? (int) $data['stock_quantity']
            : 0;
        $data['category_id'] = (int) $data['category_id'];
        unset($data['variants'], $data['modifiers'], $data['image'], $data['remove_image']);

        return $data;
    }

    private function handleImageUpload(FormRequest $request, ?Product $product = null): ?string
    {
        $disk = 'public';

        if ($request->boolean('remove_image')) {
            if ($product?->image_path) {
                Storage::disk($disk)->delete($product->image_path);
            }

            return null;
        }

        if ($request->hasFile('image')) {
            if ($product?->image_path) {
                Storage::disk($disk)->delete($product->image_path);
            }

            return $request->file('image')->store('products', $disk);
        }

        return $product?->image_path;
    }

    private function syncVariants(Product $product, array $variants): void
    {
        $product->variants()->delete();

        $payload = collect($variants)
            ->filter(fn ($variant) => filled($variant['name'] ?? null))
            ->map(fn ($variant) => [
                'name' => $variant['name'],
                'price' => isset($variant['price'])
                    ? (float) $variant['price']
                    : 0,
            ])
            ->values();

        if ($payload->isNotEmpty()) {
            $product->variants()->createMany($payload->all());
        }
    }

    private function syncModifiers(Product $product, array $modifiers): void
    {
        $product->modifiers()->delete();

        $payload = collect($modifiers)
            ->filter(fn ($modifier) => filled($modifier['name'] ?? null))
            ->map(fn ($modifier) => [
                'name' => $modifier['name'],
                'price' => isset($modifier['price'])
                    ? (float) $modifier['price']
                    : 0,
            ])
            ->values();

        if ($payload->isNotEmpty()) {
            $product->modifiers()->createMany($payload->all());
        }
    }
}
