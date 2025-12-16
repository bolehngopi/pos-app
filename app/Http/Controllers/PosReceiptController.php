<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Barryvdh\DomPDF\Facade\Pdf;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PosReceiptController extends Controller
{
    public function __invoke(Order $order): BinaryFileResponse
    {
        $order->load(['orderItems.product', 'orderItems.variant', 'payments']);

        $receipt = $this->transformOrder($order);

        $pdf = Pdf::loadView('pdf.pos-receipt', [
            'order' => $receipt,
            'items' => $receipt['items'],
            'payments' => $receipt['payments'],
        ])->setPaper('a4');

        $filename = 'pos-receipt-' . $receipt['reference_number'] . '.pdf';
        $tempPath = tempnam(sys_get_temp_dir(), 'pos_receipt_');
        file_put_contents($tempPath, $pdf->output());

        return response()
            ->download($tempPath, $filename, ['Content-Type' => 'application/pdf'])
            ->deleteFileAfterSend(true);
    }

    protected function transformOrder(Order $order): array
    {
        $items = $order->orderItems->map(function ($item) {
            $lineTotal = round((float) $item->price * $item->quantity, 2);
            $productName = $item->product?->name ?? 'Product #' . $item->product_id;

            return [
                'name' => $productName,
                'variant' => $item->variant?->name,
                'modifiers' => $item->modifiers ?? [],
                'quantity' => $item->quantity,
                'unit_price' => (float) $item->price,
                'line_total' => $lineTotal,
            ];
        })->values()->all();

        $subtotal = round(array_sum(array_column($items, 'line_total')), 2);
        $total = round((float) $order->total_amount, 2);
        $tax = max(round($total - $subtotal, 2), 0);
        $taxRate = $subtotal > 0
            ? round($tax / $subtotal, 2)
            : (float) config('pos.tax_rate', 0.1);

        $payments = $order->payments->map(function ($payment) use ($total) {
            $metadata = $payment->metadata ?? [];
            $amountReceived = round(($payment->amount_received ?? 0) / 100, 2);

            return [
                'method' => $payment->payment_method_type ?? 'cash',
                'amount_due' => (float) ($metadata['amount_due'] ?? $total),
                'amount_received' => $amountReceived,
                'change' => (float) ($metadata['change'] ?? max($amountReceived - $total, 0)),
            ];
        })->values()->all();

        $amountPaid = round(array_sum(array_column($payments, 'amount_received')), 2);
        $change = round(max($amountPaid - $total, 0), 2);
        $primaryMethod = $payments[0]['method']
            ?? array_key_first(config('pos.payment_methods', []))
            ?? 'cash';

        $placedAt = $order->created_at?->timezone(config('app.timezone'));

        return [
            'reference_number' => $order->reference_number,
            'customer_name' => $order->customer_name ?? 'Walk-in customer',
            'customer_email' => $order->customer_email,
            'subtotal' => $subtotal,
            'tax' => $tax,
            'tax_rate' => $taxRate,
            'total' => $total,
            'amount_paid' => $amountPaid,
            'change' => $change,
            'payment_method' => $primaryMethod,
            'payments' => $payments,
            'items' => $items,
            'placed_at' => $placedAt?->toIso8601String(),
            'placed_at_formatted' => $placedAt?->format('M d, Y h:i A'),
        ];
    }
}
