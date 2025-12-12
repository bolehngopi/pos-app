<?php

return [
    'tax_rate' => (float) env('POS_TAX_RATE', 0.1),

    'payment_methods' => [
        'cash' => 'Cash',
        'card' => 'Card',
        'ewallet' => 'E-Wallet',
    ],
];
