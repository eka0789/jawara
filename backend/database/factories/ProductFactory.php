<?php

namespace Database\Factories;

use App\Models\Organization;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->words(asText: true);

        return [
            'organization_id' => Organization::factory(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(6)),
            'description' => fake()->paragraph(),
            'unit_of_measure' => 'pcs',
            'min_order_quantity' => 1,
            'price' => fake()->randomFloat(2, 10000, 5000000),
            'currency' => 'IDR',
            'price_visibility' => 'public',
            'status' => 'published',
        ];
    }
}
