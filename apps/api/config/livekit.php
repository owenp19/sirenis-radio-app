<?php

return [

    /*
    |--------------------------------------------------------------------------
    | LiveKit Server autoalojado
    |--------------------------------------------------------------------------
    |
    | Estas variables se utilizan exclusivamente en el servidor para firmar
    | tokens de acceso a salas de LiveKit. Nunca se exponen al frontend.
    |
    | Para desarrollo local con livekit-server --dev, las credenciales
    | temporales son: devkey / secret.
    |
    */

    'url' => env('LIVEKIT_URL', ''),

    'api_key' => env('LIVEKIT_API_KEY', ''),

    'api_secret' => env('LIVEKIT_API_SECRET', ''),

    /*
    |--------------------------------------------------------------------------
    | POC de LiveKit (desarrollo local)
    |--------------------------------------------------------------------------
    |
    | El endpoint de token de desarrollo solo está disponible cuando
    | LIVEKIT_POC_ENABLED=true y se proporciona una clave de desarrollo.
    | Nunca habilitar en producción.
    */

    'poc_enabled' => env('LIVEKIT_POC_ENABLED', false),

    'dev_key' => env('LIVEKIT_DEV_KEY', ''),

];
