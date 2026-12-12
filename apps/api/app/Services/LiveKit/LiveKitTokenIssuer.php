<?php

namespace App\Services\LiveKit;

use Firebase\JWT\JWT;
use InvalidArgumentException;
use RuntimeException;

class LiveKitTokenIssuer
{
    private const ALGORITHM = 'HS256';

    private const MAX_TTL_SECONDS = 600; // 10 minutos máximo

    public const DEFAULT_TTL_SECONDS = 300; // 5 minutos por defecto

    private string $apiKey;

    private string $apiSecret;

    private string $liveKitUrl;

    private string $e2eeSecret;

    public function __construct(string $apiKey, string $apiSecret, string $liveKitUrl, string $e2eeSecret = '')
    {
        if (trim($apiKey) === '' || trim($apiSecret) === '' || trim($liveKitUrl) === '') {
            throw new InvalidArgumentException('Las credenciales de LiveKit no pueden estar vacías.');
        }
        $this->apiKey = $apiKey;
        $this->apiSecret = $apiSecret;
        $this->liveKitUrl = rtrim($liveKitUrl, '/');
        $this->e2eeSecret = trim($e2eeSecret);
    }

    /**
     * Genera un JWT de acceso para un participante en una sala de LiveKit.
     *
     * @param  string  $identity  Identidad opaca del participante (UUID recomendado)
     * @param  string  $room  Nombre interno del canal/sala
     * @param  int|null  $ttlSeconds  Tiempo de vida en segundos (máx. 600)
     * @param  string|null  $name  Nombre visible del participante
     * @param  array<string, mixed>  $metadata  Datos no sensibles adjuntos al participante
     * @return string JWT firmado con HS256
     *
     * @throws RuntimeException si falla la firma del token
     */
    public function issue(
        string $identity,
        string $room,
        ?int $ttlSeconds = null,
        ?string $name = null,
        array $metadata = [],
    ): string {
        if (trim($identity) === '' || trim($room) === '') {
            throw new InvalidArgumentException('Identidad y sala son obligatorias.');
        }

        $ttl = $ttlSeconds ?? self::DEFAULT_TTL_SECONDS;
        if ($ttl <= 0 || $ttl > self::MAX_TTL_SECONDS) {
            throw new InvalidArgumentException('TTL debe estar entre 1 y '.self::MAX_TTL_SECONDS.' segundos.');
        }

        $now = time();
        $payload = [
            'iss' => $this->apiKey,
            'sub' => $identity,
            'nbf' => $now,
            'iat' => $now,
            'exp' => $now + $ttl,
            'video' => [
                'roomJoin' => true,
                'room' => $room,
                'canPublish' => true,
                'canSubscribe' => true,
                'canPublishData' => false,
                'canPublishSources' => ['microphone'],
            ],
        ];

        if ($name !== null && trim($name) !== '') {
            $payload['name'] = $name;
        }

        if ($metadata !== []) {
            $payload['metadata'] = json_encode($metadata, JSON_THROW_ON_ERROR);
        }

        try {
            return JWT::encode($payload, $this->apiSecret, self::ALGORITHM);
        } catch (\Throwable $e) {
            throw new RuntimeException('No se pudo firmar el token de LiveKit: '.$e->getMessage(), 0, $e);
        }
    }

    public function getLiveKitUrl(): string
    {
        return $this->liveKitUrl;
    }

    /**
     * Deriva la clave E2EE compartida del canal desde un secreto del servidor.
     * La clave nunca se persiste en el dispositivo ni se guarda en LocalStorage.
     */
    public function e2eeKeyForChannel(string $channelId): ?string
    {
        if ($this->e2eeSecret === '') {
            return null;
        }

        return hash_hmac('sha256', 'sirenis-radio:e2ee:'.$channelId, $this->e2eeSecret);
    }
}
