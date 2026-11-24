<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Fix audit 2026-11-24: audit_logs.subject_id dideklarasikan bigint
 * (`nullableMorphs`) padahal SELURUH subject audit memakai UUID PK (AD-2).
 * Di MySQL/MariaDB penulisan subject UUID ke kolom bigint gagal
 * ("Data truncated for column 'subject_id'"), sehingga transaksi audit
 * (mis. RFQ close/cancel) rollback dan endpoint mengembalikan 500.
 * SQLite tidak menegakkan panjang/tipe sehingga unit test lolos — karena itu
 * perbaikan ini wajib di level skema, bukan hanya logika.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->uuid('subject_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->unsignedBigInteger('subject_id')->nullable()->change();
        });
    }
};
