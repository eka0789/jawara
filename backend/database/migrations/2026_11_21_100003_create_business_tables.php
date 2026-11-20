<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('business_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('slug', 140)->unique();
            $table->text('description')->nullable();
            $table->foreignId('parent_id')->nullable();
            $table->foreign('parent_id')->references('id')->on('business_categories')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('business_locations', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('slug', 140)->unique();
            $table->string('province', 120)->nullable();
            $table->string('city', 120)->nullable();
            $table->foreignId('parent_id')->nullable();
            $table->foreign('parent_id')->references('id')->on('business_locations')->nullOnDelete();
            $table->timestamps();
            $table->index('city');
        });

        Schema::create('business_profiles', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('business_categories')->nullOnDelete();
            $table->foreignId('location_id')->nullable()->constrained('business_locations')->nullOnDelete();
            $table->string('display_name', 200);
            $table->string('slug', 220)->unique();
            $table->text('description')->nullable();
            $table->string('logo_path')->nullable();
            $table->string('website_url', 255)->nullable();
            $table->string('public_email', 255)->nullable();
            $table->string('public_phone', 30)->nullable(); // only with consent (spec: no personal numbers without consent)
            $table->string('full_address', 500)->nullable();
            $table->string('verification_status', 40)->default('unverified'); // unverified|pending|under_review|verified|rejected|resubmission_required
            $table->timestamp('verified_at')->nullable();
            $table->string('status', 30)->default('published'); // draft|published|archived
            $table->timestamps();
            $table->softDeletes();
            $table->index(['verification_status', 'status']);
            $table->index('category_id');
            $table->index('location_id');
        });

        Schema::create('business_verifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('business_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('submitted_by')->constrained('users');
            $table->string('status', 40)->default('pending'); // pending|under_review|verified|rejected|resubmission_required
            $table->string('document_type', 60)->nullable();
            $table->string('document_path')->nullable(); // private disk (AD-11)
            $table->text('notes')->nullable();           // reviewer notes / rejection reason
            $table->foreignUuid('reviewed_by')->nullable()->constrained('users');
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['status', 'created_at']);
        });

        Schema::create('business_connections', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('requester_organization_id')->constrained('organizations');
            $table->foreignUuid('target_organization_id')->constrained('organizations');
            $table->string('status', 30)->default('pending'); // pending|accepted|declined|blocked
            $table->timestamp('connected_at')->nullable();
            $table->timestamps();
            $table->unique(['requester_organization_id', 'target_organization_id'], 'business_connections_pair_unique');
        });

        Schema::create('business_follows', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('organization_id')->constrained()->cascadeOnDelete();
            $table->timestamp('followed_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'organization_id']);
        });

        Schema::create('business_reviews', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('business_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('author_user_id')->constrained('users');
            $table->foreignUuid('author_organization_id')->nullable()->constrained('organizations');
            $table->unsignedTinyInteger('rating'); // 1..5
            $table->text('comment')->nullable();
            $table->timestamps();
            $table->unique(['business_profile_id', 'author_user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_reviews');
        Schema::dropIfExists('business_follows');
        Schema::dropIfExists('business_connections');
        Schema::dropIfExists('business_verifications');
        Schema::dropIfExists('business_profiles');
        Schema::dropIfExists('business_locations');
        Schema::dropIfExists('business_categories');
    }
};
