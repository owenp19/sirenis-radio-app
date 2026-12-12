<?php

namespace App\Services\Channels;

use App\Models\Channel;
use App\Models\ChannelTransmissionLease;
use App\Models\Device;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Control de turno de transmisión (half-duplex).
 *
 * Sólo un dispositivo puede tener la palabra en un canal. El turno se
 * representa con una concesión temporal en base de datos que el cliente
 * renueva mientras mantiene pulsado el botón PTT. Las concesiones caducadas
 * liberan el canal automáticamente, incluso si el cliente se desconecta.
 */
class TransmissionLeaseManager
{
    public const LEASE_SECONDS = 20;

    /**
     * Solicita o renueva el turno. Devuelve `null` si otro dispositivo lo tiene.
     */
    public function acquire(Channel $channel, User $user, ?Device $device): ?ChannelTransmissionLease
    {
        return DB::transaction(function () use ($channel, $user, $device): ?ChannelTransmissionLease {
            // Serializa las solicitudes del mismo canal.
            Channel::query()->whereKey($channel->getKey())->lockForUpdate()->first();

            $lease = ChannelTransmissionLease::query()
                ->where('channel_id', $channel->getKey())
                ->lockForUpdate()
                ->first();

            if ($lease !== null) {
                $expired = $lease->expires_at->lessThanOrEqualTo(now());
                $heldByOther = ! hash_equals($lease->user_id, $user->getKey());

                if (! $expired && $heldByOther) {
                    return null;
                }

                if (! $expired) {
                    $lease->forceFill([
                        'device_id' => $device?->getKey(),
                        'expires_at' => now()->addSeconds(self::LEASE_SECONDS),
                    ])->save();

                    return $lease;
                }

                $lease->delete();
            }

            return ChannelTransmissionLease::create([
                'channel_id' => $channel->getKey(),
                'user_id' => $user->getKey(),
                'device_id' => $device?->getKey(),
                'acquired_at' => now(),
                'expires_at' => now()->addSeconds(self::LEASE_SECONDS),
                'released_at' => null,
            ]);
        });
    }

    public function release(Channel $channel, User $user): void
    {
        ChannelTransmissionLease::query()
            ->where('channel_id', $channel->getKey())
            ->where('user_id', $user->getKey())
            ->delete();
    }

    public function holder(Channel $channel): ?ChannelTransmissionLease
    {
        return ChannelTransmissionLease::query()
            ->where('channel_id', $channel->getKey())
            ->where('expires_at', '>', now())
            ->with('user')
            ->first();
    }
}
