<?php

namespace App\Http\Controllers\Dev;

use App\Http\Controllers\Controller;
use App\Services\LiveKit\LiveKitTokenIssuer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LiveKitTokenController extends Controller
{
    public function __invoke(Request $request, LiveKitTokenIssuer $issuer): JsonResponse
    {
        if (app()->environment() !== 'local') {
            return response()->json(['error' => 'Endpoint solo disponible en entorno local.'], 403);
        }

        if (! $this->isPocEnabled()) {
            return response()->json(['error' => 'POC de LiveKit deshabilitado.'], 403);
        }

        if (! $this->validateDevKey($request)) {
            return response()->json(['error' => 'Clave de desarrollo no válida.'], 401);
        }

        $validated = $request->validate([
            'identity' => ['required', 'string', 'max:100'],
            'room' => ['required', 'string', 'max:100'],
            'ttl' => ['sometimes', 'integer', 'min:1', 'max:600'],
        ]);

        try {
            $token = $issuer->issue(
                $validated['identity'],
                $validated['room'],
                $validated['ttl'] ?? null,
            );

            return response()->json([
                'token' => $token,
                'url' => $issuer->getLiveKitUrl(),
                'expires_in' => $validated['ttl'] ?? 300,
            ]);
        } catch (\Throwable $e) {
            return response()->json(['error' => 'No se pudo generar el token: '.$e->getMessage()], 500);
        }
    }

    private function isPocEnabled(): bool
    {
        return (bool) config('livekit.poc_enabled', false);
    }

    private function validateDevKey(Request $request): bool
    {
        $provided = $request->header('X-Dev-Key');
        $expected = config('livekit.dev_key');

        if ($expected === null || $expected === '') {
            return false;
        }

        return hash_equals($expected, (string) $provided);
    }
}
