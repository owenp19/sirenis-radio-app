<?php

namespace App\Services\Channels;

use App\Models\Channel;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Resuelve los canales de comunicación a los que pertenece un trabajador.
 *
 * Regla de negocio: todo empleado activo de un departamento activo tiene un
 * canal asignado. Si todavía no existe una membresía explícita, se crea el
 * canal del departamento (código `dept-{code}`) y se vincula al trabajador.
 */
class ChannelDirectory
{
    /**
     * @return Collection<int, Channel>
     */
    public function availableFor(User $user): Collection
    {
        $channels = Channel::query()
            ->where('is_active', true)
            ->whereHas('members', fn ($query) => $query->whereKey($user->getKey()))
            ->orderBy('name')
            ->get();

        if ($channels->isNotEmpty()) {
            return $channels;
        }

        $channel = $this->ensureDepartmentChannel($user);

        return $channel === null ? collect() : collect([$channel]);
    }

    /**
     * Comprueba el acceso a un canal, asignando el canal del departamento si
     * el trabajador aún no tiene una membresía explícita.
     */
    public function canAccess(User $user, Channel $channel): bool
    {
        if (! $channel->is_active) {
            return false;
        }

        if ($channel->members()->whereKey($user->getKey())->exists()) {
            return true;
        }

        $default = $this->ensureDepartmentChannel($user);

        return $default !== null && $default->is($channel);
    }

    public function ensureDepartmentChannel(User $user): ?Channel
    {
        $user->loadMissing('department');
        $department = $user->department;

        if ($department === null || ! $department->is_active) {
            return null;
        }

        $channel = Channel::query()->firstOrCreate(
            ['code' => 'dept-'.mb_strtolower($department->code)],
            [
                'name' => $department->name,
                'description' => 'Canal del departamento de '.$department->name,
                'is_active' => true,
            ],
        );

        if (! $channel->is_active) {
            return null;
        }

        $channel->members()->syncWithoutDetaching([
            $user->getKey() => [
                'id' => (string) Str::uuid(),
                'joined_at' => now(),
            ],
        ]);

        return $channel;
    }
}
