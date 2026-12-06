<?php

use App\Http\Controllers\Dev\LiveKitTokenController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// POC de LiveKit - Solo entorno local, protegido por clave de desarrollo y rate limiting
Route::post('/dev/livekit/token', LiveKitTokenController::class)
    ->middleware('throttle:dev_livekit');
