<?php

namespace App\Services;

use App\Models\AuditLog;

class AuditLogService
{
    public function record(
        ?int $actorId,
        string $action,
        string $subjectType,
        ?int $subjectId = null,
        array $metadata = []
    ): AuditLog {
        return AuditLog::query()->create([
            'actor_id' => $actorId,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'metadata' => $metadata,
            'created_at' => now('UTC'),
        ]);
    }
}
