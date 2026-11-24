<?php

namespace App\Models;

use App\Enums\QuotationStatus;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Quotation extends Model
{
    use BelongsToOrganization, HasFactory, HasUuids, SoftDeletes;

    /** AD-1: quotations are owned by the supplier side (multi-sided document). */
    protected string $organizationForeignKey = 'supplier_organization_id';

    protected $fillable = [
        'rfq_id',
        'supplier_organization_id',
        'created_by',
        'status',
        'total_amount',
        'delivery_cost',
        'currency',
        'lead_time_days',
        'terms',
        'valid_until',
        'submitted_at',
        'accepted_at',
        'snapshot',
        'idempotency_key',
    ];

    protected function casts(): array
    {
        return [
            'status' => QuotationStatus::class,
            'valid_until' => 'datetime',
            'submitted_at' => 'datetime',
            'accepted_at' => 'datetime',
            'snapshot' => 'array',
        ];
    }

    /** @return BelongsTo<Rfq, $this> */
    public function rfq(): BelongsTo
    {
        return $this->belongsTo(Rfq::class);
    }

    /** Supplier side of the quotation (C9: buyer needs the supplier name to compare). */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'supplier_organization_id');
    }

    /** @return HasMany<QuotationItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }
}
