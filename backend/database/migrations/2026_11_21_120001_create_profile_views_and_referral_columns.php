<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Tier 1 (network features) + Tier 3 (growth):
// - profile_views: org analytics (H14 spec Phase 10: profil views terukur)
// - users.referred_by_org_id: referral attribution
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('profile_views', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('viewer_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('ip_hash', 64);
            $table->date('view_date');
            $table->timestamps();
            // one row per org + visitor + day (privacy-preserving dedupe)
            $table->unique(['organization_id', 'ip_hash', 'view_date']);
            $table->index(['organization_id', 'view_date']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignUuid('referred_by_org_id')->nullable()->after('remember_token');
            $table->foreign('referred_by_org_id')->references('id')->on('organizations')->nullOnDelete();
            $table->unsignedTinyInteger('onboarding_stage')->default(0)->after('referred_by_org_id');
            $table->index('onboarding_stage');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['referred_by_org_id']);
            $table->dropColumn(['referred_by_org_id', 'onboarding_stage']);
        });
        Schema::dropIfExists('profile_views');
    }
};
