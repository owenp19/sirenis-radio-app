<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Api\V1\Concerns\ResolvesActiveDevice;
use App\Http\Controllers\Controller;
use App\Models\Channel;
use App\Services\Channels\ChannelDirectory;
use App\Services\Channels\TransmissionLeaseManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Turno de transmisión por canal. Mantener el botón PTT solicita el turno y
 * soltarlo lo libera; el servidor es la única autoridad sobre quién habla.
 */
class ChannelTransmissionController extends Controller
{
    use ResolvesActiveDevice;

    public function store(
        Request $request,
        Channel $channel,
        ChannelDirectory $directory,
        TransmissionLeaseManager $leases,
    ): JsonResponse {
        $user = $this->authenticatedUser($request);

        if ($user === null) {
            abort(401);
        }

        $device = $this->activeDevice($request, $user);

        if ($device === null) {
            return response()->json([
                'message' => 'El dispositivo no está activo para transmitir.',
            ], 403);
        }

        if (! $directory->canAccess($user, $channel)) {
            return response()->json([
                'message' => 'No tienes acceso a este canal.',
            ], 403);
        }

        $lease = $leases->acquire($channel, $user, $device);

        if ($lease === null) {
            $holder = $leases->holder($channel);

            return response()->json([
                'message' => ($holder?->user?->name ?? 'Otro compañero').' está hablando en este canal.',
                'holder' => [
                    'name' => $holder?->user?->name,
                    'expires_at' => $holder?->expires_at?->toIso8601String(),
                ],
            ], 409);
        }

        return response()->json([
            'message' => 'Turno de transmisión concedido.',
            'lease' => [
                'holder' => $user->name,
                'expires_at' => $lease->expires_at->toIso8601String(),
            ],
        ]);
    }

    public function destroy(
        Request $request,
        Channel $channel,
        ChannelDirectory $directory,
        TransmissionLeaseManager $leases,
    ): JsonResponse {
        $user = $this->authenticatedUser($request);

        if ($user === null) {
            abort(401);
        }

        if (! $directory->canAccess($user, $channel)) {
            return response()->json([
                'message' => 'No tienes acceso a este canal.',
            ], 403);
        }

        $leases->release($channel, $user);

        return response()->json(['message' => 'Turno de transmisión liberado.']);
    }
}
