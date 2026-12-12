<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Api\V1\Concerns\ResolvesActiveDevice;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ChannelResource;
use App\Models\Channel;
use App\Services\Channels\ChannelDirectory;
use App\Services\LiveKit\LiveKitTokenIssuer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Emite un token de LiveKit para el dispositivo autenticado.
 *
 * A diferencia del endpoint POC, exige un dispositivo activado, comprueba la
 * pertenencia al canal y deriva la identidad y el nombre desde la base de datos.
 */
class ChannelTokenController extends Controller
{
    use ResolvesActiveDevice;

    public function __invoke(
        Request $request,
        Channel $channel,
        ChannelDirectory $directory,
        LiveKitTokenIssuer $issuer,
    ): JsonResponse {
        $user = $this->authenticatedUser($request);

        if ($user === null) {
            abort(401);
        }

        $device = $this->activeDevice($request, $user);

        if ($device === null) {
            return response()->json([
                'message' => 'El dispositivo no está activo. Vuelve a activarlo para usar la radio.',
            ], 403);
        }

        if (! $directory->canAccess($user, $channel)) {
            return response()->json([
                'message' => 'No tienes acceso a este canal.',
            ], 403);
        }

        $e2eeKey = $issuer->e2eeKeyForChannel($channel->getKey());

        $token = $issuer->issue(
            sprintf('user-%s.device-%s', $user->getKey(), $device->getKey()),
            $channel->getKey(),
            null,
            $user->name,
            [
                'user_id' => $user->getKey(),
                'employee_code' => $user->employee_code,
                'department' => $user->department?->name,
                'channel' => $channel->name,
            ],
        );

        return response()->json([
            'token' => $token,
            'url' => $issuer->getLiveKitUrl(),
            'channel' => new ChannelResource($channel),
            'identity' => sprintf('user-%s.device-%s', $user->getKey(), $device->getKey()),
            'e2ee_key' => $e2eeKey,
            'expires_in' => LiveKitTokenIssuer::DEFAULT_TTL_SECONDS,
        ]);
    }
}
