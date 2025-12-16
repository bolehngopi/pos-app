<?php

use App\Http\Controllers\CategoryController;
use App\Http\Controllers\HppCalculatorController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PosCheckoutController;
use App\Http\Controllers\PosController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PosReceiptController;
use App\Http\Controllers\SelfOrderController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
    return Inertia::render('welcome', [
        'canRegister' => Features::enabled(Features::registration()),
    ]);
})->name('home');

Route::get('/self-order', [SelfOrderController::class, 'index'])->name('self-order.index');
Route::post('/self-order/prepare', [SelfOrderController::class, 'prepare'])->name('self-order.prepare');
Route::get('/self-order/checkout', [SelfOrderController::class, 'checkout'])
    ->middleware('auth')
    ->name('self-order.checkout');
Route::get('/self-order/orders/{order:reference_number}', [SelfOrderController::class, 'show'])->name('self-order.orders.show');
Route::get('/self-order/orders/{order:reference_number}/receipt', [SelfOrderController::class, 'downloadReceipt'])
    ->name('self-order.orders.receipt');
Route::post('/self-order', [SelfOrderController::class, 'store'])
    ->middleware('auth')
    ->name('self-order.store');

Route::middleware(['auth', 'verified'])->group(function () {

    Route::get('/pos', PosController::class)->name('pos.index');
    Route::post('/pos/checkout', PosCheckoutController::class)->name('pos.checkout');
    Route::get('/pos/orders/{order}/receipt', PosReceiptController::class)->name('pos.orders.receipt');

    Route::middleware('role:cashier')->group(function () {
        Route::get('/dashboard', fn() => Inertia::render('dashboard/index'))->name('dashboard');
        Route::resource('categories', CategoryController::class)->except(['show']);
        Route::resource('products', ProductController::class)->except(['show']);

        Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
        Route::get('/hpp', HppCalculatorController::class)->name('hpp.index');
    });

});

require __DIR__ . '/settings.php';
