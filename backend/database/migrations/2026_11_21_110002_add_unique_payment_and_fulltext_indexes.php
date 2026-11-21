<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Audit 2026-11-21 fixes:
// - H2: payments.invoice_id must be UNIQUE (webhook retry double-processing).
// - H6: conversations unique on (buyer, supplier) prevents duplicate race.
// - H7: FULLTEXT indexes for public search (MariaDB/MySQL only; Postgres
//   production uses tsvector — see docs/DEPLOYMENT.md). SQLite (tests) skips.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->unique('invoice_id');
        });

        Schema::table('conversations', function (Blueprint $table) {
            $table->unique(['buyer_organization_id', 'supplier_organization_id'], 'conversations_pair_unique');
        });

        if (in_array(DB::connection()->getDriverName(), ['mariadb', 'mysql'], true)) {
            Schema::table('business_profiles', function (Blueprint $table) {
                $table->fullText(['display_name', 'description']);
            });
            Schema::table('products', function (Blueprint $table) {
                $table->fullText(['name', 'description']);
            });
        }
    }

    public function down(): void
    {
        if (in_array(DB::connection()->getDriverName(), ['mariadb', 'mysql'], true)) {
            Schema::table('business_profiles', function (Blueprint $table) {
                $table->dropFullText(['display_name', 'description']);
            });
            Schema::table('products', function (Blueprint $table) {
                $table->dropFullText(['name', 'description']);
            });
        }

        Schema::table('conversations', function (Blueprint $table) {
            $table->dropUnique('conversations_pair_unique');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropUnique(['invoice_id']);
        });
    }
};
