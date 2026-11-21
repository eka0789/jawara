<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Tier 2: featured listing (revenue stream #2, spec Phase 09). Admin-managed
// with an expiry window; expired features drop out of the spotlight queries.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->timestamp('featured_until')->nullable()->after('status');
            $table->index('featured_until');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('featured_until');
        });
    }
};
