<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Receipt {{ $order['reference_number'] }}</title>
    <style>
        body {
            font-family: DejaVu Sans, sans-serif;
            color: #0f172a;
            font-size: 12px;
            line-height: 1.6;
            margin: 0;
            padding: 32px;
            background: #fff;
        }
        h1, h2, h3, h4, h5 {
            margin: 0;
            font-weight: 600;
        }
        .header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 12px;
            margin-bottom: 20px;
        }
        .meta {
            display: flex;
            flex-wrap: wrap;
            gap: 12px 24px;
            margin-bottom: 24px;
        }
        .meta-item {
            min-width: 180px;
        }
        .meta-label {
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.2em;
            color: #64748b;
            display: block;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 18px;
        }
        th {
            text-align: left;
            padding: 8px;
            background: #f1f5f9;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #0f172a;
        }
        td {
            padding: 8px;
            border-bottom: 1px solid #e2e8f0;
            vertical-align: top;
        }
        .summary {
            border-top: 1px dashed #cbd5f5;
            padding-top: 12px;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 6px;
        }
        .summary-row.total {
            font-size: 14px;
            font-weight: 600;
        }
        .note {
            margin-top: 16px;
            padding: 12px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
        }
        .footer {
            margin-top: 24px;
            font-size: 11px;
            color: #64748b;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>{{ config('app.name') }} Receipt</h1>
        <p>Reference {{ $order['reference_number'] }}</p>
    </div>

    <div class="meta">
        <div class="meta-item">
            <span class="meta-label">Customer</span>
            <strong>{{ $order['customer_name'] ?? 'Walk-in customer' }}</strong>
        </div>
        <div class="meta-item">
            <span class="meta-label">Email</span>
            <span>{{ $order['customer_email'] ?? 'Not provided' }}</span>
        </div>
        <div class="meta-item">
            <span class="meta-label">Placed at</span>
            <span>{{ $order['placed_at_formatted'] ?? '—' }}</span>
        </div>
        <div class="meta-item">
            <span class="meta-label">Primary payment</span>
            @php
                $paymentLabels = config('pos.payment_methods', []);
                $methodLabel = $paymentLabels[$order['payment_method']] ?? ucfirst(str_replace('_', ' ', $order['payment_method']));
            @endphp
            <span>{{ $methodLabel }}</span>
        </div>
    </div>

    @if(!empty($payments))
        <h3 style="margin-bottom:8px;">Payments</h3>
        <table>
            <thead>
                <tr>
                    <th style="width: 35%;">Method</th>
                    <th style="width: 20%; text-align:right;">Due</th>
                    <th style="width: 20%; text-align:right;">Received</th>
                    <th style="width: 25%; text-align:right;">Change</th>
                </tr>
            </thead>
            <tbody>
                @foreach($payments as $payment)
                    @php
                        $label = $paymentLabels[$payment['method']] ?? ucfirst(str_replace('_', ' ', $payment['method']));
                    @endphp
                    <tr>
                        <td>{{ $label }}</td>
                        <td style="text-align:right;">{{ number_format((float) $payment['amount_due'], 2) }}</td>
                        <td style="text-align:right;">{{ number_format((float) $payment['amount_received'], 2) }}</td>
                        <td style="text-align:right;">{{ number_format(max((float) $payment['change'], 0), 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <h3 style="margin-bottom:8px;">Items</h3>
    <table>
        <thead>
            <tr>
                <th style="width: 55%;">Item</th>
                <th style="width: 15%;">Qty</th>
                <th style="width: 15%; text-align:right;">Unit</th>
                <th style="width: 15%; text-align:right;">Total</th>
            </tr>
        </thead>
        <tbody>
            @foreach($items as $item)
                <tr>
                    <td>
                        <strong>{{ $item['name'] }}</strong>
                        @if(!empty($item['variant']))
                            <div style="color:#64748b;">Variant: {{ $item['variant'] }}</div>
                        @endif
                        @if(!empty($item['modifiers']))
                            <div style="color:#475569;">Options: {{ implode(', ', array_map(static function ($modifier) { return $modifier['name']; }, $item['modifiers'])) }}</div>
                        @endif
                    </td>
                    <td>{{ $item['quantity'] }}</td>
                    <td style="text-align:right;">{{ number_format((float) $item['unit_price'], 2) }}</td>
                    <td style="text-align:right;">{{ number_format((float) $item['line_total'], 2) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <div class="summary">
        <div class="summary-row">
            <span>Subtotal</span>
            <span>{{ number_format((float) $order['subtotal'], 2) }}</span>
        </div>
        <div class="summary-row">
            <span>Tax ({{ number_format((float) $order['tax_rate'] * 100, 2) }}%)</span>
            <span>{{ number_format((float) $order['tax'], 2) }}</span>
        </div>
        <div class="summary-row total">
            <span>Total due</span>
            <span>{{ number_format((float) $order['total'], 2) }}</span>
        </div>
        <div class="summary-row">
            <span>Amount received</span>
            <span>{{ number_format((float) $order['amount_paid'], 2) }}</span>
        </div>
        <div class="summary-row">
            <span>Change</span>
            <span>{{ number_format((float) $order['change'], 2) }}</span>
        </div>
    </div>

    <p class="footer">Thank you for your purchase!</p>
</body>
</html>
