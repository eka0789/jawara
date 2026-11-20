<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Models\PlanFeature;
use Illuminate\Database\Seeder;

/** Plans from spec Phase 09 (seeded for the upgrade path; billing features are not active in MVP). */
class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            ['name' => 'Free', 'slug' => 'free', 'monthly_price' => 0, 'features' => ['rfq_monthly_limit' => '5', 'product_listings' => '20']],
            ['name' => 'Starter', 'slug' => 'starter', 'monthly_price' => 99000, 'features' => ['rfq_monthly_limit' => '15', 'product_listings' => '100']],
            ['name' => 'Professional', 'slug' => 'professional', 'monthly_price' => 249000, 'features' => ['rfq_monthly_limit' => '50', 'product_listings' => 'unlimited']],
            ['name' => 'Business', 'slug' => 'business', 'monthly_price' => 599000, 'features' => ['rfq_monthly_limit' => 'unlimited', 'product_listings' => 'unlimited']],
            ['name' => 'Enterprise', 'slug' => 'enterprise', 'monthly_price' => 0, 'features' => ['rfq_monthly_limit' => 'unlimited', 'product_listings' => 'unlimited']],
        ];

        foreach ($plans as $plan) {
            $model = Plan::updateOrCreate(
                ['slug' => $plan['slug']],
                ['name' => $plan['name'], 'monthly_price' => $plan['monthly_price'], 'description' => null],
            );

            foreach ($plan['features'] as $key => $value) {
                PlanFeature::updateOrCreate(
                    ['plan_id' => $model->id, 'feature_key' => $key],
                    ['limit_value' => $value],
                );
            }
        }
    }
}
