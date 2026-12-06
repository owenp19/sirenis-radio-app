<?php

namespace App\Providers;

use App\Services\LiveKit\LiveKitTokenIssuer;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(LiveKitTokenIssuer::class, function (): LiveKitTokenIssuer {
            return new LiveKitTokenIssuer(
                (string) config('livekit.api_key'),
                (string) config('livekit.api_secret'),
                (string) config('livekit.url'),
            );
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('dev_livekit', function () {
            return Limit::perMinute(10);
        });
    }
}
