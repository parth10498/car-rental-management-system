<?php

namespace App\Policies;

use App\Models\Booking;
use App\Models\User;

class BookingPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('bookings.view');
    }

    public function view(User $user, Booking $booking): bool
    {
        return $user->can('bookings.view');
    }

    public function confirm(User $user, Booking $booking): bool
    {
        return $user->can('bookings.confirm');
    }

    public function reject(User $user, Booking $booking): bool
    {
        return $user->can('bookings.confirm') || $user->can('bookings.cancel');
    }

    public function cancel(User $user, Booking $booking): bool
    {
        return $user->can('bookings.cancel');
    }

    public function complete(User $user, Booking $booking): bool
    {
        return $user->can('bookings.confirm');
    }
}
