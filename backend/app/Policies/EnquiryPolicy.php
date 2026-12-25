<?php

namespace App\Policies;

use App\Models\Enquiry;
use App\Models\User;

class EnquiryPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('enquiries.manage');
    }

    public function update(User $user, Enquiry $enquiry): bool
    {
        return $user->can('enquiries.manage');
    }
}
