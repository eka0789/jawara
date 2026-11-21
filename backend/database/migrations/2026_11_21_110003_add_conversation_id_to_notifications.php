<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// M12 (audit): message-read clearing used whereJsonContains on the data JSON
// column (no index support). A real conversation_id column makes the bulk
// mark-read a single indexed update.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('notifications', function (Blueprint $table) {
            $table->foreignUuid('conversation_id')->nullable()->index()->after('data');
        });

        // Backfill existing message notifications from their JSON payload.
        // JSON functions are MariaDB/MySQL/PostgreSQL-only (sqlite tests skip).
        if (in_array(DB::connection()->getDriverName(), ['mariadb', 'mysql', 'pgsql'], true)) {
            DB::statement(
                "UPDATE notifications SET conversation_id = JSON_UNQUOTE(JSON_EXTRACT(data, '$.conversation_id')) WHERE type = 'message.received' AND data IS NOT NULL"
            );
        }
    }

    public function down(): void
    {
        Schema::table('notifications', function (Blueprint $table) {
            $table->dropColumn('conversation_id');
        });
    }
};
