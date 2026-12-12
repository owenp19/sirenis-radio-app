<?php

namespace App\Providers;

use App\Services\LiveKit\LiveKitTokenIssuer;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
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
                (string) config('livekit.e2ee_secret'),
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

        RateLimiter::for('device_activation', function (Request $request) {
            $ip = $request->ip() ?? 'unknown';

            return [
                Limit::perMinute(5)->by('device-activation-minute:'.$ip),
                Limit::perHour(20)->by('device-activation-hour:'.$ip),
            ];
        });

        RateLimiter::for('livekit_token', function (Request $request) {
            $userKey = (string) ($request->user()?->getAuthIdentifier() ?? $request->ip() ?? 'unknown');

            return Limit::perMinute(30)->by('livekit-token:'.$userKey);
        });

        RateLimiter::for('channel_transmission', function (Request $request) {
            $userKey = (string) ($request->user()?->getAuthIdentifier() ?? $request->ip() ?? 'unknown');

            return Limit::perMinute(90)->by('channel-transmission:'.$userKey);
        });
    }
}
