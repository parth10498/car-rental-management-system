<?php

namespace App\Policies;

use App\Models\Car;
use App\Models\User;

class CarPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('cars.manage');
    }

    public function view(User $user, Car $car): bool
    {
        return $user->can('cars.manage');
    }

    public function create(User $user): bool
    {
        return $user->can('cars.manage');
    }

    public function update(User $user, Car $car): bool
    {
        return $user->can('cars.manage');
    }

    public function delete(User $user, Car $car): bool
    {
        return $user->can('cars.manage');
    }
}
