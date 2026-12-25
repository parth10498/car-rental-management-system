<?php

namespace App\Policies;

use App\Models\AvailabilityBlock;
use App\Models\User;

class AvailabilityBlockPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('calendar.manage');
    }

    public function create(User $user): bool
    {
        return $user->can('calendar.manage');
    }

    public function delete(User $user, AvailabilityBlock $block): bool
    {
        return $user->can('calendar.manage');
    }
}
