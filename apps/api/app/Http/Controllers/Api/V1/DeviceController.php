<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\DeviceResource;
use App\Models\Device;
use App\Models\User;
use App\Services\Activation\DeviceRevoker;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeviceController extends Controller
{
    public function destroy(Request $request, Device $device, DeviceRevoker $revoker): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        if ($device->user_id !== $user->getKey() && $user->role !== User::ROLE_ADMINISTRATOR) {
            abort(404);
        }

        $revokedDevice = $revoker->revoke($device, $user, $request);

        return response()->json([
            'message' => 'Dispositivo revocado correctamente.',
            'device' => new DeviceResource($revokedDevice),
        ]);
    }
}
