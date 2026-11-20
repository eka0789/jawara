<?php

namespace Database\Factories;

use App\Enums\QuotationStatus;
use App\Models\Organization;
use App\Models\Quotation;
use App\Models\Rfq;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Quotation>
 */
class QuotationFactory extends Factory
{
    public function definition(): array
    {
        return [
            'rfq_id' => Rfq::factory(),
            'supplier_organization_id' => Organization::factory(),
            'created_by' => User::factory(),
            'status' => QuotationStatus::Submitted,
            'total_amount' => fake()->randomFloat(2, 500000, 20000000),
            'delivery_cost' => fake()->randomFloat(2, 0, 500000),
            'currency' => 'IDR',
            'lead_time_days' => fake()->numberBetween(3, 30),
            'valid_until' => now()->addDays(14),
            'submitted_at' => now(),
        ];
    }
}
