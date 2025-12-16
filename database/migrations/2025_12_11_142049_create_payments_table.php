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

            $table->string('external_id')->unique();
            $table->string('invoice_id')->nullable()->index();
            $table->string('reference_id')->nullable()->index();
            $table->string('customer_id')->nullable();

            $table->string('currency', 3)->default('IDR');
            $table->unsignedBigInteger('amount_received')->default(0);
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
