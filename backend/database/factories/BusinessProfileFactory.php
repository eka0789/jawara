<?php

namespace Database\Factories;

use App\Models\BusinessCategory;
use App\Models\BusinessProfile;
use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<BusinessProfile>
 */
class BusinessProfileFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->company();

        return [
            'organization_id' => Organization::factory(),
            'category_id' => BusinessCategory::factory(),
            'display_name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(6)),
            'description' => fake()->paragraph(),
            'verification_status' => 'unverified',
            'status' => 'published',
        ];
    }

    public function verified(): static
    {
        return $this->state(fn () => [
            'verification_status' => 'verified',
            'verified_at' => now(),
        ]);
    }
}
