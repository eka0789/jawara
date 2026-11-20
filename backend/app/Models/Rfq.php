<?php

namespace App\Models;

use App\Enums\RfqStatus;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Rfq extends Model
{
    protected string $organizationForeignKey = 'buyer_organization_id';

    use BelongsToOrganization, HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'buyer_organization_id',
        'created_by',
        'number',
        'title',
        'description',
        'status',
        'delivery_location',
        'delivery_deadline_at',
        'quotation_deadline_at',
        'currency',
        'awarded_quotation_id',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => RfqStatus::class,
            'delivery_location' => 'array',
            'delivery_deadline_at' => 'datetime',
            'quotation_deadline_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Organization, $this> */
    public function buyer(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'buyer_organization_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return HasMany<RfqItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(RfqItem::class);
    }

    /** @return HasMany<Quotation, $this> */
    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }

    /** @return HasMany<RfqInvitation, $this> */
    public function invitations(): HasMany
    {
        return $this->hasMany(RfqInvitation::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', RfqStatus::Published);
    }
}
