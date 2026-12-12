<?php

namespace App\Services\Activation;

use App\Models\Device;
use App\Models\User;

class DeviceActivationResult
{
    public function __construct(
        public readonly User $user,
        public readonly Device $device,
        public readonly string $plainTextToken,
    ) {}
}
