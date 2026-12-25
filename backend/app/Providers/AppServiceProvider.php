<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        RateLimiter::for('login', function (Request $request) {
            $email = strtolower((string) $request->input('email', ''));

            return [
                Limit::perMinute(10)->by($request->ip().'|'.$email),
            ];
        });

        RateLimiter::for('booking', function (Request $request) {
            return [
                Limit::perMinute(15)->by($request->ip()),
            ];
        });

        RateLimiter::for('enquiry', function (Request $request) {
            return [
                Limit::perMinute(10)->by($request->ip()),
            ];
        });

        RateLimiter::for('availability', function (Request $request) {
            return [
                Limit::perMinute(120)->by($request->ip()),
            ];
        });
    }
}
