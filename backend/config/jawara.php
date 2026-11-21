<?php

// JAWARA app-specific config. Reads env at config load time (safe with
// config:cache) — never use env() directly at runtime (re-audit finding).
return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'search_driver' => env('SEARCH_DRIVER', 'database'),
];
