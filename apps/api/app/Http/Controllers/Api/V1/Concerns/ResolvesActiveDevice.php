<?php

namespace App\Http\Controllers\Api\V1\Concerns;

use App\Models\Device;
use App\Models\User;
use Illuminate\Http\Request;

trait ResolvesActiveDevice
{
    /**
     * Devuelve el dispositivo activo asociado al token Sanctum actual.
     * Sin dispositivo activo no se permite participar en la radio.
     */
    protected function activeDevice(Request $request, User $user): ?Device
    {
        $token = $user->currentAccessToken();
        $deviceId = $token?->getAttribute('device_id');

        if (! is_string($deviceId) || $deviceId === '') {
            return null;
        }

        $device = Device::query()
            ->whereKey($deviceId)
            ->where('user_id', $user->getKey())
            ->first();

        return $device !== null && $device->is_active ? $device : null;
    }

    protected function authenticatedUser(Request $request): ?User
    {
        $user = $request->user();

        return $user instanceof User ? $user : null;
    }
}
