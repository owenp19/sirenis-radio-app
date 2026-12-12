<?php

namespace App\Services\Activation;

use App\Exceptions\ActivationException;
use App\Models\ActivationCode;
use App\Models\Device;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DeviceActivator
{
    public function __construct(
        private readonly ActivationCodeGenerator $codeGenerator,
        private readonly AuditLogger $auditLogger,
    ) {}

    public function activate(string $plainCode, string $platform, ?string $deviceName, Request $request): DeviceActivationResult
    {
        $hash = $this->codeGenerator->hash($plainCode);

        return DB::transaction(function () use ($hash, $platform, $deviceName, $request): DeviceActivationResult {
            $candidate = ActivationCode::query()->where('code_hash', $hash)->first();

            if ($candidate === null) {
                throw ActivationException::invalid();
            }

            $user = User::query()
                ->with('department')
                ->whereKey($candidate->user_id)
                ->lockForUpdate()
                ->first();

            if ($user === null) {
                throw ActivationException::invalid();
            }

            $activationCode = ActivationCode::query()
                ->whereKey($candidate->getKey())
                ->lockForUpdate()
                ->first();

            if ($activationCode === null || ! $activationCode->isPending() || $activationCode->isExpired()) {
                throw ActivationException::invalid();
            }

            if (! $user->is_active || $user->role !== User::ROLE_EMPLOYEE) {
                throw ActivationException::inactiveAccount();
            }

            $department = $user->department;

            if ($department === null || ! $department->is_active) {
                throw ActivationException::inactiveDepartment();
            }

            $device = Device::create([
                'user_id' => $user->getKey(),
                'platform' => $platform,
                'name' => $deviceName,
                'last_seen_at' => now(),
                'is_active' => true,
            ]);

            $newToken = $user->createToken('device:'.$device->getKey(), ['device']);
            $newToken->accessToken->forceFill(['device_id' => $device->getKey()])->save();

            $activationCode->forceFill([
                'status' => ActivationCode::STATUS_USED,
                'used_at' => now(),
            ])->save();

            $this->auditLogger->record('device.activated', null, $device, $request, [
                'user_id' => $user->getKey(),
                'department_id' => $department->getKey(),
                'platform' => $platform,
            ]);

            return new DeviceActivationResult($user, $device, $newToken->plainTextToken);
        });
    }
}
