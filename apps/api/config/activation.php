<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Activation code lifetime
    |--------------------------------------------------------------------------
    |
    | Number of hours an activation code remains valid after it is generated.
    | Keep this short enough to limit exposure of the delivered code.
    |
    */

    'code_ttl_hours' => (int) env('ACTIVATION_CODE_TTL_HOURS', 72),

    /*
    |--------------------------------------------------------------------------
    | Activation code hash key
    |--------------------------------------------------------------------------
    |
    | Activation codes are stored as deterministic HMAC-SHA256 hashes so they
    | can be looked up without storing the plaintext. The application key is
    | used by default; override with a dedicated pepper if desired.
    |
    */

    'hash_key' => env('ACTIVATION_HASH_KEY') ?: env('APP_KEY'),

];
