<?php

namespace App\Services\Audit;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class AuditLogger
{
    /**
     * @param  array<string, mixed>  $metadata
     */
    public function record(
        string $event,
        ?User $actor = null,
        ?Model $auditable = null,
        ?Request $request = null,
        array $metadata = [],
    ): AuditLog {
        $actorId = $actor?->getKey();
        $auditableId = $auditable?->getKey();

        return AuditLog::create([
            'actor_user_id' => $actorId !== null ? (string) $actorId : null,
            'event' => $event,
            'auditable_type' => $auditable?->getMorphClass(),
            'auditable_id' => $auditableId !== null ? (string) $auditableId : null,
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
            'metadata' => $metadata,
        ]);
    }
}
