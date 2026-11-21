<?php

use Illuminate\Support\Facades\Schedule;

// Phase 11 operational schedules. Registered in production via cron entry:
//   * * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1

// Expire quotations past their valid_until window, nightly.
Schedule::command('quotations:expire')->dailyAt('01:00');
