<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolesAndPermissionsSeeder extends Seeder
{
    public const PERMISSIONS = [
        'cars.manage',
        'bookings.view',
        'bookings.confirm',
        'bookings.cancel',
        'calendar.manage',
        'reports.view',
        'settings.manage',
        'enquiries.manage',
        'customers.view',
    ];

    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::PERMISSIONS as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        $adminRole = Role::findOrCreate('admin', 'web');
        $adminRole->syncPermissions(self::PERMISSIONS);

        // Staff role starts with zero implicit permissions; permissions are granted explicitly per user.
        Role::findOrCreate('staff', 'web');

        $adminEmail = env('SEED_ADMIN_EMAIL');
        $adminPassword = env('SEED_ADMIN_PASSWORD');
        $adminName = env('SEED_ADMIN_NAME', 'System Administrator');

        if ($adminEmail && $adminPassword) {
            $admin = User::query()->firstOrCreate(
                ['email' => strtolower(trim($adminEmail))],
                [
                    'name' => $adminName,
                    'password' => Hash::make($adminPassword),
                ]
            );
            $admin->syncRoles(['admin']);
        }
    }
}
