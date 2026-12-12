<?php

use App\Http\Controllers\Api\V1\ChannelTokenController;
use App\Http\Controllers\Api\V1\ChannelTransmissionController;
use App\Http\Controllers\Api\V1\DeviceActivationController;
use App\Http\Controllers\Api\V1\DeviceController;
use App\Http\Controllers\Api\V1\MeController;
use App\Http\Controllers\Dev\LiveKitTokenController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->group(function (): void {
    Route::post('/device-activation', DeviceActivationController::class)
        ->middleware('throttle:device_activation');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/me', MeController::class);
        Route::delete('/devices/{device}', [DeviceController::class, 'destroy']);

        Route::post('/channels/{channel}/livekit-token', ChannelTokenController::class)
            ->middleware('throttle:livekit_token');

        Route::post('/channels/{channel}/transmission', [ChannelTransmissionController::class, 'store'])
            ->middleware('throttle:channel_transmission');
        Route::delete('/channels/{channel}/transmission', [ChannelTransmissionController::class, 'destroy']);
    });
});

// POC de LiveKit - Solo entorno local, protegido por clave de desarrollo y rate limiting
Route::post('/dev/livekit/token', LiveKitTokenController::class)
    ->middleware('throttle:dev_livekit');
