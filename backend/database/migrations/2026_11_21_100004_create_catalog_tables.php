<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('slug', 140)->unique();
            $table->foreignId('parent_id')->nullable();
            $table->foreign('parent_id')->references('id')->on('product_categories')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->index()->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('product_categories')->nullOnDelete();
            $table->string('name', 255);
            $table->string('slug', 280);
            $table->text('description')->nullable();
            $table->string('sku', 80)->nullable()->index();
            $table->string('unit_of_measure', 30)->default('unit');
            $table->unsignedInteger('min_order_quantity')->default(1);
            $table->decimal('price', 18, 2)->nullable(); // null = price on request (private pricing, AD-3)
            $table->string('currency', 3)->default('IDR');
            $table->string('price_visibility', 30)->default('public'); // public|on_request|members_only
            $table->unsignedInteger('stock_quantity')->nullable();
            $table->string('status', 30)->default('draft'); // draft|published|archived
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['organization_id', 'slug']);
            $table->index(['status', 'category_id']);
            $table->index('name');
        });

        Schema::create('product_variants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('product_id')->constrained()->cascadeOnDelete();
            $table->string('name', 255);
            $table->string('sku', 80)->nullable()->index();
            $table->decimal('price_delta', 18, 2)->default(0);
            $table->unsignedInteger('stock_quantity')->nullable();
            $table->timestamps();
            $table->index('product_id');
        });

        Schema::create('product_images', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('product_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
            $table->index('product_id');
        });

        Schema::create('services', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->index()->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('product_categories')->nullOnDelete();
            $table->string('name', 255);
            $table->string('slug', 280);
            $table->text('description')->nullable();
            $table->string('service_area', 255)->nullable();
            $table->decimal('starting_price', 18, 2)->nullable();
            $table->string('currency', 3)->default('IDR');
            $table->string('price_visibility', 30)->default('public');
            $table->string('status', 30)->default('draft');
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['organization_id', 'slug']);
            $table->index(['status', 'category_id']);
        });

        Schema::create('product_inquiries', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->index()->constrained()->cascadeOnDelete(); // receiving org
            $table->foreignUuid('product_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignUuid('service_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignUuid('sender_user_id')->nullable()->constrained('users'); // null = public visitor
            $table->string('sender_name', 120);
            $table->string('sender_email', 255);
            $table->string('sender_phone', 30)->nullable();
            $table->text('message');
            $table->string('status', 30)->default('new'); // new|read|responded|archived
            $table->timestamps();
            $table->index(['organization_id', 'status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_inquiries');
        Schema::dropIfExists('services');
        Schema::dropIfExists('product_images');
        Schema::dropIfExists('product_variants');
        Schema::dropIfExists('products');
        Schema::dropIfExists('product_categories');
    }
};
