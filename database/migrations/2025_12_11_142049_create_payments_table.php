<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();

            $table->string('external_id');
            $table->string('invoice_id')->nullable();
            $table->string('reference_id')->nullable();
            $table->string('customer_id')->nullable();

            $table->string('currency', 3)->default('IDR');
            $table->unsignedBigInteger('amount');
            $table->unsignedBigInteger('fee')->default(0);

            $table->string('status')->index();
            $table->string('payment_method_type')->nullable();
            $table->string('payment_channel')->nullable();

            $table->timestamp('paid_at')->nullable();
            $table->timestamp('expires_at')->nullable();

            $table->json('metadata')->nullable();
            $table->json('response_payload')->nullable();
            $table->string('failure_code')->nullable();
            $table->string('failure_message')->nullable();

            $table->timestamps();

            $table->unique(['provider', 'external_id']);
            $table->index(['provider', 'status']);
            $table->index(['invoice_id']);
            $table->index(['reference_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
