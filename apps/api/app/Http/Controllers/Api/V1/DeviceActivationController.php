<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\ActivationException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DeviceActivationRequest;
use App\Http\Resources\Api\V1\ChannelResource;
use App\Http\Resources\Api\V1\DeviceResource;
use App\Http\Resources\Api\V1\UserResource;
use App\Services\Activation\DeviceActivator;
use App\Services\Channels\ChannelDirectory;
use Illuminate\Http\JsonResponse;

class DeviceActivationController extends Controller
{
    public function __invoke(
        DeviceActivationRequest $request,
        DeviceActivator $activator,
        ChannelDirectory $channels,
    ): JsonResponse {
        $validated = $request->validated();

        try {
            $result = $activator->activate(
                (string) $validated['activation_code'],
                (string) $validated['platform'],
                isset($validated['device_name']) ? (string) $validated['device_name'] : null,
                $request,
            );
        } catch (ActivationException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 422);
        }

        return response()->json([
            'message' => 'Dispositivo activado correctamente.',
            'token' => $result->plainTextToken,
            'token_type' => 'Bearer',
            'user' => new UserResource($result->user),
            'device' => new DeviceResource($result->device),
            'channels' => ChannelResource::collection($channels->availableFor($result->user)),
        ], 201);
    }
}
