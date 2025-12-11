<?php

use App\Http\Controllers\PosController;
use App\Http\Controllers\ProductController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
    return Inertia::render('welcome', [
        'canRegister' => Features::enabled(Features::registration()),
    ]);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', fn () => Inertia::render('dashboard/index'))->name('dashboard');
    Route::resource('products', ProductController::class)->except(['show']);
});

Route::get('/pos', PosController::class)->name('pos.index');

require __DIR__.'/settings.php';
