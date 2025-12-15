<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Receipt {{ $order['reference_number'] }}</title>
    <style>
        body {
            font-family: DejaVu Sans, sans-serif;
            color: #111827;
            font-size: 12px;
            line-height: 1.5;
        }
        .header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 12px;
            margin-bottom: 18px;
        }
        .header h1 {
            margin: 0;
            font-size: 22px;
        }
        .meta {
            display: flex;
            flex-wrap: wrap;
            gap: 12px 24px;
            margin-bottom: 18px;
        }
        .meta div {
            min-width: 160px;
        }
        .meta-label {
            display: block;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.2em;
            color: #6b7280;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        th {
            text-align: left;
            background-color: #f3f4f6;
            padding: 8px;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #374151;
        }
        td {
            padding: 8px;
            border-bottom: 1px solid #e5e7eb;
            vertical-align: top;
        }
        .summary {
            margin-top: 20px;
            border-top: 1px dashed #d1d5db;
            padding-top: 12px;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 4px;
        }
        .summary-row.total {
            font-weight: 600;
            font-size: 14px;
        }
        .note {
            margin-top: 16px;
            padding: 12px;
            background: #f9fafb;
            border-radius: 8px;
            border: 1px solid #e5e7eb;
        }
        .footer {
            margin-top: 24px;
            font-size: 11px;
            color: #6b7280;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>POS Pickup Receipt</h1>
        <p>Reference {{ $order['reference_number'] }} &mdash; {{ $statusLabel }}</p>
    </div>

    <div class="meta">
        <div>
            <span class="meta-label">Customer</span>
            <strong>{{ $order['customer_name'] ?? 'Walk-in guest' }}</strong>
        </div>
        <div>
            <span class="meta-label">Email</span>
            <span>{{ $order['customer_email'] ?? 'Not provided' }}</span>
        </div>
        <div>
            <span class="meta-label">Placed</span>
            <span>{{ $placedAt ?? 'Pending confirmation' }}</span>
        </div>
        <div>
            <span class="meta-label">Payment</span>
            <span>{{ $paymentMethod }}</span>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th style="width: 60%">Item</th>
                <th style="width: 20%">Qty</th>
                <th style="width: 20%; text-align: right;">Total</th>
            </tr>
        </thead>
        <tbody>
            @forelse($items as $item)
                <tr>
                    <td>
                        <strong>{{ $item['name'] }}</strong>
                        @if(!empty($item['variant']))
                            <div style="color:#6b7280;">Variant: {{ $item['variant'] }}</div>
                        @endif
                        @if(!empty($item['modifiers']))
                            <div style="color:#6b7280;">Options: {{ implode(', ', array_map(static function ($modifier) { return $modifier['name']; }, $item['modifiers'])) }}</div>
                        @endif
                        @if(!empty($item['notes']))
                            <div style="color:#374151; margin-top:4px; font-size:11px;">Note: {{ $item['notes'] }}</div>
                        @endif
                    </td>
                    <td>{{ $item['quantity'] }}</td>
                    <td style="text-align: right;">{{ number_format((float) $item['line_total'], 2) }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="3" style="text-align:center; color:#6b7280;">No items recorded for this order.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="summary">
        <div class="summary-row">
            <span>Subtotal</span>
            <span>{{ number_format((float) $summary['subtotal'], 2) }}</span>
        </div>
        <div class="summary-row">
            <span>Tax</span>
            <span>{{ number_format((float) $summary['tax'], 2) }}</span>
        </div>
        <div class="summary-row total">
            <span>Total paid</span>
            <span>{{ number_format((float) $summary['total'], 2) }}</span>
        </div>
    </div>

    @if(!empty($order['notes']))
        <div class="note">
            <strong>Order note:</strong>
            <div>{{ $order['notes'] }}</div>
        </div>
    @endif

    <p class="footer">Thank you for ordering. Present this receipt at the counter to pick up your items.</p>
</body>
</html>
