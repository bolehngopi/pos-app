<?php

namespace App\Http\Controllers;

use App\Http\Requests\Category\CategoryStoreRequest;
use App\Http\Requests\Category\CategoryUpdateRequest;
use App\Models\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');

        $filters = [
            'search' => $search !== '' ? $search : null,
            'status' => in_array($status, ['active', 'inactive'], true)
                ? $status
                : 'all',
        ];

        $categories = Category::query()
            ->withCount('products')
            ->when($filters['search'], function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($filters['status'] === 'active', fn ($query) => $query->where('is_active', true))
            ->when($filters['status'] === 'inactive', fn ($query) => $query->where('is_active', false))
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('categories/index', [
            'categories' => $categories,
            'filters' => [
                'search' => $filters['search'],
                'status' => $filters['status'],
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('categories/create');
    }

    public function store(CategoryStoreRequest $request): RedirectResponse
    {
        $payload = $this->formatPayload($request);
        $payload['image_path'] = $this->handleImageUpload($request);

        Category::create($payload);

        return redirect()
            ->route('categories.index')
            ->with('success', 'Category created successfully.');
    }

    public function edit(Category $category): Response
    {
        return Inertia::render('categories/edit', [
            'category' => $category,
        ]);
    }

    public function update(CategoryUpdateRequest $request, Category $category): RedirectResponse
    {
        $payload = $this->formatPayload($request);
        $payload['image_path'] = $this->handleImageUpload($request, $category);

        $category->update($payload);

        return redirect()
            ->route('categories.index')
            ->with('success', 'Category updated successfully.');
    }

    public function destroy(Category $category): RedirectResponse
    {
        if ($category->image_path) {
            Storage::disk('public')->delete($category->image_path);
        }

        $category->delete();

        return redirect()
            ->route('categories.index')
            ->with('success', 'Category deleted successfully.');
    }

    private function formatPayload(FormRequest $request): array
    {
        $data = $request->validated();
        $data['is_active'] = $request->boolean('is_active', true);

        unset($data['image'], $data['remove_image']);

        return $data;
    }

    private function handleImageUpload(FormRequest $request, ?Category $category = null): ?string
    {
        $disk = 'public';

        if ($request->boolean('remove_image')) {
            if ($category?->image_path) {
                Storage::disk($disk)->delete($category->image_path);
            }

            return null;
        }

        if ($request->hasFile('image')) {
            if ($category?->image_path) {
                Storage::disk($disk)->delete($category->image_path);
            }

            return $request->file('image')->store('categories', $disk);
        }

        return $category?->image_path;
    }
}
