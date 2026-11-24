<?php

// CORS configuration for the JAWARA SPA (Next.js frontend).
// Origins come from CORS_ALLOWED_ORIGINS (comma-separated) so staging/production
// only need an env change. Falls back to FRONTEND_URL. Dev note: localhost and
// 127.0.0.1 are DIFFERENT browser origins — list both when testing via either.
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', env('CORS_ALLOWED_ORIGINS', env('FRONTEND_URL', 'http://localhost:3000')))
    ))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
