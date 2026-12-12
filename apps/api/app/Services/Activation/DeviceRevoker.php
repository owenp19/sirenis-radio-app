<?php

namespace App\Services\Activation;

use App\Models\Device;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DeviceRevoker
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function revoke(Device $device, User $actor, ?Request $request = null): Device
    {
        return DB::transaction(function () use ($device, $actor, $request): Device {
            $lockedDevice = Device::query()->whereKey($device->getKey())->lockForUpdate()->first();

            if ($lockedDevice === null) {
                throw (new ModelNotFoundException)->setModel(Device::class);
            }

            $owner = User::query()->find($lockedDevice->user_id);

            if ($owner !== null) {
                $owner->tokens()->where('device_id', $lockedDevice->getKey())->delete();
            }

            if (! $lockedDevice->is_active) {
                return $lockedDevice;
            }

            $lockedDevice->forceFill([
                'is_active' => false,
                'revoked_at' => now(),
            ])->save();

            $this->auditLogger->record('device.revoked', $actor, $lockedDevice, $request, [
                'user_id' => $lockedDevice->user_id,
                'platform' => $lockedDevice->platform,
            ]);

            return $lockedDevice;
        });
    }
}
