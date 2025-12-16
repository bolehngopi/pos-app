<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'provider',
        'external_id',
        'invoice_id',
        'reference_id',
        'customer_id',
        'currency',
        'amount_received',
        'fee',
        'status',
        'payment_method_type',
        'payment_channel',
        'paid_at',
        'expires_at',
        'metadata',
        'response_payload',
        'failure_code',
        'failure_message',
    ];

    protected $casts = [
        'amount_received' => 'integer',
        'fee' => 'integer',
        'metadata' => 'array',
        'response_payload' => 'array',
        'paid_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
