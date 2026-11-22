<?php

// JAWARA app-specific config. Reads env at config load time (safe with
// config:cache) — never use env() directly at runtime (re-audit finding).
return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'search_driver' => env('SEARCH_DRIVER', 'database'),

    // Tier 5 (JAWARA Pintar): LLM features behind App\Domain\AI\Contracts\AiProvider.
    // The provider binds to GeminiProvider only when a driver AND key are set;
    // otherwise NullAiProvider serves a graceful "AI disabled" state.
    'ai' => [
        'driver' => env('AI_PROVIDER', 'null'),   // null|gemini
        'key' => env('GEMINI_API_KEY', ''),
        'model' => env('AI_MODEL', 'gemini-2.5-flash'),
        'embedding_model' => env('AI_EMBEDDING_MODEL', 'gemini-embedding-001'),
        // Daily per-organization generation allowances (ledger: ai_usage).
        // A feature with quota 0 (or missing) is treated as disabled.
        'quotas' => [
            'assistant' => env('AI_QUOTA_ASSISTANT', 20),
            'rfq_draft' => env('AI_QUOTA_RFQ_DRAFT', 10),
            'product_description' => env('AI_QUOTA_PRODUCT_DESCRIPTION', 15),
            'quotation_comparison' => env('AI_QUOTA_QUOTATION_COMPARISON', 10),
        ],
    ],
];
