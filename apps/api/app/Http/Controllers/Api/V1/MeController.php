<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ChannelResource;
use App\Http\Resources\Api\V1\DeviceResource;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\Device;
use App\Models\User;
use App\Services\Channels\ChannelDirectory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MeController extends Controller
{
    public function __invoke(Request $request, ChannelDirectory $channels): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        $user->loadMissing('department');

        $device = null;
        $token = $user->currentAccessToken();
        $deviceId = $token->getAttribute('device_id');

        if (is_string($deviceId) && $deviceId !== '') {
            $device = Device::query()
                ->whereKey($deviceId)
                ->where('user_id', $user->getKey())
                ->first();

            if ($device !== null && $device->is_active) {
                $device->forceFill(['last_seen_at' => now()])->save();
            }
        }

        return response()->json([
            'data' => [
                'user' => new UserResource($user),
                'device' => $device !== null ? new DeviceResource($device) : null,
                'channels' => ChannelResource::collection($channels->availableFor($user)),
            ],
        ]);
    }
}
