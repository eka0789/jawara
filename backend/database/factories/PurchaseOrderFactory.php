<?php

namespace Database\Factories;

use App\Enums\PurchaseOrderStatus;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PurchaseOrder>
 */
class PurchaseOrderFactory extends Factory
{
    public function definition(): array
    {
        return [
            'buyer_organization_id' => Organization::factory(),
            'supplier_organization_id' => Organization::factory(),
            'created_by' => User::factory(),
            'number' => 'PO-'.now()->format('Y').'-'.strtoupper(uniqid()),
            'status' => PurchaseOrderStatus::Draft,
            'total_amount' => fake()->randomFloat(2, 1000000, 50000000),
            'currency' => 'IDR',
        ];
    }
}
