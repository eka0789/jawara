<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rfqs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('buyer_organization_id')->index()->constrained('organizations');
            $table->foreignUuid('created_by')->constrained('users');
            $table->string('number', 40)->unique()->nullable(); // human-readable reference e.g. RFQ-2026-0001
            $table->string('title', 255);
            $table->text('description')->nullable();
            $table->string('status', 30)->default('draft'); // RfqStatus: draft|published|closed|cancelled|awarded
            $table->json('delivery_location')->nullable();
            $table->timestamp('delivery_deadline_at')->nullable();
            $table->timestamp('quotation_deadline_at')->nullable();
            $table->string('currency', 3)->default('IDR');
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['buyer_organization_id', 'status']); // idx_rfqs_buyer_status per spec
            $table->index('quotation_deadline_at');             // idx_rfqs_deadline per spec
            $table->index('status');
        });

        Schema::create('rfq_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('rfq_id')->constrained()->cascadeOnDelete();
            $table->string('product_name', 255);
            $table->text('specification')->nullable(); // technical specification per spec
            $table->decimal('quantity', 18, 4);
            $table->string('unit_of_measure', 30)->default('unit');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index('rfq_id');
        });

        Schema::create('rfq_invitations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('rfq_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('supplier_organization_id')->constrained('organizations');
            $table->foreignUuid('invited_by')->constrained('users');
            $table->string('status', 30)->default('sent'); // sent|viewed|responded|declined
            $table->timestamp('viewed_at')->nullable();
            $table->timestamps();
            $table->unique(['rfq_id', 'supplier_organization_id']);
            $table->index('supplier_organization_id');
        });

        Schema::create('quotations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('rfq_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('supplier_organization_id')->index()->constrained('organizations');
            $table->foreignUuid('created_by')->constrained('users');
            $table->string('status', 30)->default('draft'); // QuotationStatus: draft|submitted|revised|accepted|rejected|withdrawn|expired
            $table->decimal('total_amount', 18, 2)->default(0);   // server-side computed (AD-3)
            $table->decimal('delivery_cost', 18, 2)->default(0);
            $table->string('currency', 3)->default('IDR');
            $table->unsignedInteger('lead_time_days')->nullable();
            $table->text('terms')->nullable();
            $table->timestamp('valid_until')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('accepted_at')->nullable();
            $table->json('snapshot')->nullable(); // immutable financial snapshot after acceptance (AD-3)
            $table->string('idempotency_key', 64)->nullable()->index(); // AD-12
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['rfq_id', 'supplier_organization_id']); // one quotation per supplier per RFQ
            $table->index(['supplier_organization_id', 'status']);  // idx_quotations_supplier per spec
        });

        Schema::create('quotation_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('quotation_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('rfq_item_id')->constrained('rfq_items');
            $table->string('description', 255)->nullable();
            $table->decimal('quantity', 18, 4);
            $table->string('unit_of_measure', 30)->default('unit');
            $table->decimal('unit_price', 18, 2);
            $table->decimal('line_total', 18, 2); // server-side computed
            $table->timestamps();
            $table->index('quotation_id');
        });

        // Circular reference resolved here: RFQ can point at the winning quotation
        // once quotations exists (AD-4: awarded status requires an accepted quotation).
        Schema::table('rfqs', function (Blueprint $table) {
            $table->foreignUuid('awarded_quotation_id')
                ->nullable()
                ->after('currency')
                ->constrained('quotations', 'id', 'fk_rfqs_awarded_quotation');
        });

        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('buyer_organization_id')->index()->constrained('organizations');
            $table->foreignUuid('supplier_organization_id')->index()->constrained('organizations');
            $table->foreignUuid('rfq_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUuid('quotation_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUuid('created_by')->constrained('users');
            $table->string('number', 40)->unique(); // human-readable e.g. PO-2026-0001
            $table->string('status', 30)->default('draft'); // PurchaseOrderStatus: draft|pending_approval|approved|issued|acknowledged|completed|cancelled
            $table->decimal('total_amount', 18, 2)->default(0);
            $table->string('currency', 3)->default('IDR');
            $table->json('snapshot')->nullable(); // immutable financial snapshot after issue (AD-3)
            $table->timestamp('issued_at')->nullable();
            $table->timestamp('acknowledged_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['buyer_organization_id', 'status']);
            $table->index(['supplier_organization_id', 'status']);
        });

        Schema::create('purchase_order_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('purchase_order_id')->constrained()->cascadeOnDelete();
            $table->string('description', 255);
            $table->decimal('quantity', 18, 4);
            $table->string('unit_of_measure', 30)->default('unit');
            $table->decimal('unit_price', 18, 2);
            $table->decimal('line_total', 18, 2);
            $table->timestamps();
            $table->index('purchase_order_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('purchase_order_items');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('quotation_items');
        Schema::dropIfExists('quotations');
        Schema::table('rfqs', function (Blueprint $table) {
            $table->dropForeign('fk_rfqs_awarded_quotation');
            $table->dropColumn('awarded_quotation_id');
        });
        Schema::dropIfExists('rfq_invitations');
        Schema::dropIfExists('rfq_items');
        Schema::dropIfExists('rfqs');
    }
};
