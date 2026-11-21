<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Spec Phase 02 billing detail (subscription_invoices, payments) + Phase 10
// growth fields (referral code, founding partner). Billing features activate
// in Phase 09 but the schema ships with the platform per spec.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscription_invoices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('subscription_id')->constrained()->cascadeOnDelete();
            $table->string('number', 40)->unique();
            $table->string('provider', 40)->default('manual'); // manual|xendit|midtrans
            $table->string('provider_ref', 120)->nullable();
            $table->decimal('amount', 18, 2);
            $table->string('currency', 3)->default('IDR');
            $table->string('status', 30)->default('pending'); // pending|paid|failed|expired|refunded
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->index(['subscription_id', 'status']);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('invoice_id')->constrained('subscription_invoices')->cascadeOnDelete();
            $table->string('provider', 40);
            $table->string('provider_ref', 120)->nullable();
            $table->decimal('amount', 18, 2);
            $table->string('currency', 3)->default('IDR');
            $table->string('status', 30); // pending|paid|failed|refunded
            $table->json('meta')->nullable();
            $table->string('confirmed_by', 40)->nullable(); // webhook|admin:userId
            $table->timestamps();
            $table->index(['invoice_id', 'status']);
        });

        Schema::table('organizations', function (Blueprint $table) {
            $table->string('referral_code', 20)->nullable()->unique()->after('status');
            $table->boolean('founding_partner')->default(false)->after('referral_code');
        });
    }

    public function down(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            $table->dropColumn(['referral_code', 'founding_partner']);
        });
        Schema::dropIfExists('payments');
        Schema::dropIfExists('subscription_invoices');
    }
};
