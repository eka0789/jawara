<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Models\PlanFeature;
use Illuminate\Database\Seeder;

/** Plans from spec Phase 09 (seeded for the upgrade path). Tier 5: AI daily
 * quotas are plan entitlements too (plan_features "ai_*" keys, values override
 * the platform defaults in config/jawara.php; 0 disables an AI feature). */
class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            ['name' => 'Free', 'slug' => 'free', 'monthly_price' => 0, 'features' => [
                'rfq_monthly_limit' => '5', 'product_listings' => '20',
                'ai_assistant' => '20', 'ai_rfq_draft' => '10', 'ai_product_description' => '15', 'ai_quotation_comparison' => '10',
            ]],
            ['name' => 'Starter', 'slug' => 'starter', 'monthly_price' => 99000, 'features' => [
                'rfq_monthly_limit' => '15', 'product_listings' => '100',
                'ai_assistant' => '50', 'ai_rfq_draft' => '25', 'ai_product_description' => '40', 'ai_quotation_comparison' => '25',
            ]],
            ['name' => 'Professional', 'slug' => 'professional', 'monthly_price' => 249000, 'features' => [
                'rfq_monthly_limit' => '50', 'product_listings' => 'unlimited',
                'ai_assistant' => '120', 'ai_rfq_draft' => '60', 'ai_product_description' => '100', 'ai_quotation_comparison' => '60',
            ]],
            ['name' => 'Business', 'slug' => 'business', 'monthly_price' => 599000, 'features' => [
                'rfq_monthly_limit' => 'unlimited', 'product_listings' => 'unlimited',
                'ai_assistant' => '300', 'ai_rfq_draft' => '150', 'ai_product_description' => '250', 'ai_quotation_comparison' => '150',
            ]],
            ['name' => 'Enterprise', 'slug' => 'enterprise', 'monthly_price' => 0, 'features' => [
                'rfq_monthly_limit' => 'unlimited', 'product_listings' => 'unlimited',
                'ai_assistant' => '500', 'ai_rfq_draft' => '250', 'ai_product_description' => '400', 'ai_quotation_comparison' => '250',
            ]],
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
