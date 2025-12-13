<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class HppCalculatorController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('hpp/index');
    }
}
