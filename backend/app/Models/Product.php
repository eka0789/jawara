<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use BelongsToOrganization, HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'category_id',
        'name',
        'slug',
        'description',
        'sku',
        'unit_of_measure',
        'min_order_quantity',
        'price',
        'currency',
        'price_visibility',
        'stock_quantity',
        'status',
        // Audit 2026-11-24: featured listing admin-managed. Tanpa entri ini
        // mass-assignment membuang nilainya secara senyap → featured admin 500
        // dan katalog publik tidak pernah bisa mengunggulkan produk.
        'featured_until',
    ];

    protected function casts(): array
    {
        return [
            // Diperlukan oleh PublicCatalogController (`isFuture()`) dan
            // AdminController (`toIso8601String()`).
            'featured_until' => 'datetime',
        ];
    }

    /** @return BelongsTo<ProductCategory, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(ProductCategory::class, 'category_id');
    }

    /** @return HasMany<ProductImage, $this> */
    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class);
    }

    /** @return HasMany<ProductVariant, $this> */
    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    /** Price shown to unauthenticated/other users (AD-3: private pricing protection). */
    public function scopeVisiblePrice(Builder $query): Builder
    {
        return $query->where('price_visibility', '!=', 'members_only');
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }
}
