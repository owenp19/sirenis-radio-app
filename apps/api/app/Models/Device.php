<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $user_id
 * @property string $platform
 * @property string|null $name
 * @property Carbon|null $last_seen_at
 * @property bool $is_active
 * @property Carbon|null $revoked_at
 * @property-read User|null $user
 */
#[Fillable(['user_id', 'platform', 'name', 'last_seen_at', 'is_active', 'revoked_at'])]
class Device extends Model
{
    use HasUuids;

    protected function casts(): array
    {
        return [
            'last_seen_at' => 'datetime',
            'is_active' => 'boolean',
            'revoked_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transmissionLeases(): HasMany
    {
        return $this->hasMany(ChannelTransmissionLease::class);
    }
}
