<?php

namespace App\Services\Activation;

use App\Models\ActivationCode;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class ActivationCodeGenerator
{
    private const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

    private const CODE_LENGTH = 12;

    private const GROUP_SIZE = 4;

    private const MAX_GENERATION_ATTEMPTS = 5;

    public function generate(User $user, ?int $ttlHours = null, ?User $createdBy = null): GeneratedActivationCode
    {
        $ttl = $ttlHours ?? (int) config('activation.code_ttl_hours');

        if ($ttl < 1 || $ttl > 720) {
            throw new InvalidArgumentException('La vigencia del código debe estar entre 1 y 720 horas.');
        }

        return DB::transaction(function () use ($user, $ttl, $createdBy): GeneratedActivationCode {
            $lockedUser = User::query()->whereKey($user->getKey())->lockForUpdate()->first();

            if ($lockedUser === null) {
                throw new InvalidArgumentException('El trabajador no existe.');
            }

            $this->revokePendingCodes($lockedUser);

            $expiresAt = now()->addHours($ttl);

            for ($attempt = 0; $attempt < self::MAX_GENERATION_ATTEMPTS; $attempt++) {
                $code = $this->randomCode();
                $hash = $this->hash($code);

                if (ActivationCode::query()->where('code_hash', $hash)->exists()) {
                    continue;
                }

                $activationCode = ActivationCode::create([
                    'user_id' => $lockedUser->getKey(),
                    'code_hash' => $hash,
                    'expires_at' => $expiresAt,
                    'status' => ActivationCode::STATUS_PENDING,
                    'created_by' => $createdBy?->getKey(),
                ]);

                return new GeneratedActivationCode($code, $activationCode);
            }

            throw new RuntimeException('No se pudo generar un código de activación único.');
        });
    }

    public function hash(string $code): string
    {
        $key = (string) config('activation.hash_key');

        if ($key === '') {
            throw new RuntimeException('La clave de hash de activación no está configurada.');
        }

        return hash_hmac('sha256', $this->normalize($code), $key);
    }

    public function normalize(string $code): string
    {
        return strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', $code));
    }

    private function randomCode(): string
    {
        $characters = '';

        for ($position = 0; $position < self::CODE_LENGTH; $position++) {
            $characters .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
        }

        return implode('-', str_split($characters, self::GROUP_SIZE));
    }

    private function revokePendingCodes(User $user): void
    {
        ActivationCode::query()
            ->where('user_id', $user->getKey())
            ->where('status', ActivationCode::STATUS_PENDING)
            ->update(['status' => ActivationCode::STATUS_REVOKED]);
    }
}
