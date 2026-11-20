<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUuid('organization_id')->nullable()->constrained('organizations')->nullOnDelete();
            $table->string('action', 80);              // e.g. quotation.accepted, po.issued, verification.rejected
            $table->nullableMorphs('subject');         // auditable subject
            $table->json('before')->nullable();
            $table->json('after')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['action', 'created_at']);
        });

        Schema::create('reports', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('reporter_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('subject_type', 60);
            $table->uuid('subject_id');
            $table->string('reason', 60);
            $table->text('description')->nullable();
            $table->string('status', 30)->default('open'); // open|reviewing|resolved|dismissed
            $table->timestamps();
            $table->index(['status', 'created_at']);
        });

        Schema::create('moderation_actions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('moderator_user_id')->constrained('users');
            $table->string('action', 60);              // verify.approve|verify.reject|product.unpublish|org.suspend|...
            $table->string('subject_type', 60);
            $table->uuid('subject_id');
            $table->text('reason')->nullable();
            $table->json('data')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('moderation_actions');
        Schema::dropIfExists('reports');
        Schema::dropIfExists('audit_logs');
    }
};
