<?php

namespace Database\Factories;

use App\Enums\RfqStatus;
use App\Models\Organization;
use App\Models\Rfq;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Rfq>
 */
class RfqFactory extends Factory
{
    public function definition(): array
    {
        return [
            'buyer_organization_id' => Organization::factory(),
            'created_by' => User::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'status' => RfqStatus::Published,
            'currency' => 'IDR',
            'quotation_deadline_at' => now()->addDays(7),
            'published_at' => now(),
        ];
    }

    public function draft(): static
    {
        return $this->state(fn () => [
            'status' => RfqStatus::Draft,
            'published_at' => null,
        ]);
    }
}
