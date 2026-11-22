<?php

use Illuminate\Support\Facades\Schedule;

// Phase 11 operational schedules. Registered in production via cron entry:
//   * * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1

// Expire quotations past their valid_until window, nightly.
Schedule::command('quotations:expire')->dailyAt('01:00');

// Tier 3: email onboarding sequence (day 1/3/7), daily at 07:00.
Schedule::command('jawara:send-onboarding-emails')->dailyAt('07:00');

// Tier 5: semantic search index refresh. No-ops when AI is not configured.
Schedule::command('jawara:ai-index-embeddings')->dailyAt('02:30');

// ROADMAP: Meilisearch indexing pipeline. No-ops when Meilisearch unset.
Schedule::command('jawara:search-index')->dailyAt('02:45');
