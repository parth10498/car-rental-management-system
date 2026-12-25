<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class CreateAdminUserCommand extends Command
{
    protected $signature = 'app:create-admin
                            {--name= : Admin display name}
                            {--email= : Admin email address}
                            {--password= : Admin password (minimum 10 characters)}';

    protected $description = 'Create or update an administrator account with the admin role.';

    public function handle(): int
    {
        $name = $this->option('name') ?: $this->ask('Admin Name', 'System Administrator');
        $email = $this->option('email') ?: $this->ask('Admin Email');
        $password = $this->option('password') ?: $this->secret('Admin Password (min 10 chars)');

        if (! $email || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('A valid email address is required.');

            return self::FAILURE;
        }

        if (! $password || strlen($password) < 10) {
            $this->error('Password must be at least 10 characters.');

            return self::FAILURE;
        }

        Role::findOrCreate('admin', 'web');

        $user = User::query()->updateOrCreate(
            ['email' => strtolower(trim($email))],
            [
                'name' => trim($name),
                'password' => Hash::make($password),
            ]
        );

        $user->syncRoles(['admin']);

        $this->info("Admin user [{$user->email}] provisioned with role [admin].");

        return self::SUCCESS;
    }
}
