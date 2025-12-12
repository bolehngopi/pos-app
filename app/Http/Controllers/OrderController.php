<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatusEnum;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = [
            'search' => trim((string) $request->query('search', '')) ?: null,
            'status' => $request->query('status', 'all'),
            'from' => $request->query('from'),
            'to' => $request->query('to'),
        ];

        $status = in_array($filters['status'], OrderStatusEnum::values(), true)
            ? $filters['status']
            : 'all';
        $filters['status'] = $status;

        $fromDate = $this->parseDate($filters['from']);
        $toDate = $this->parseDate($filters['to']);
        $filters['from'] = $fromDate?->toDateString();
        $filters['to'] = $toDate?->toDateString();

        $ordersQuery = Order::query()
            ->with(['cashier:id,name,email'])
            ->withCount('orderItems')
            ->when($filters['search'], function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('reference_number', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhereHas('cashier', fn ($subQuery) => $subQuery->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($status !== 'all', fn ($query) => $query->where('status', $status))
            ->when($fromDate, fn ($query) => $query->where('created_at', '>=', $fromDate->copy()->startOfDay()))
            ->when($toDate, fn ($query) => $query->where('created_at', '<=', $toDate->copy()->endOfDay()))
            ->orderByDesc('created_at');

        $statsQuery = clone $ordersQuery;

        $orders = (clone $ordersQuery)
            ->paginate(12)
            ->withQueryString();

        $totalOrders = (clone $statsQuery)->count();
        $totalAmount = (float) (clone $statsQuery)->sum('total_amount');
        $pendingOrders = (clone $statsQuery)
            ->where('status', OrderStatusEnum::PENDING->value)
            ->count();

        $summary = [
            'total_orders' => $totalOrders,
            'total_amount' => round($totalAmount, 2),
            'average_order_value' => $totalOrders > 0
                ? round($totalAmount / $totalOrders, 2)
                : 0,
            'pending_orders' => $pendingOrders,
        ];

        $statuses = collect(OrderStatusEnum::cases())
            ->map(fn (OrderStatusEnum $statusEnum) => [
                'value' => $statusEnum->value,
                'label' => $statusEnum->label(),
            ])
            ->values()
            ->all();

        return Inertia::render('orders/index', [
            'orders' => $orders,
            'filters' => $filters,
            'summary' => $summary,
            'statuses' => $statuses,
        ]);
    }

    public function show(Order $order): Response
    {
        $order->load([
            'cashier:id,name,email',
            'orderItems.product:id,name,price',
            'orderItems.variant:id,name',
            'payments',
        ]);

        return Inertia::render('orders/show', [
            'order' => $order,
        ]);
    }

    private function parseDate(?string $date): ?Carbon
    {
        if (! $date) {
            return null;
        }

        try {
            return Carbon::parse($date);
        } catch (\Throwable $e) {
            return null;
        }
    }
}
