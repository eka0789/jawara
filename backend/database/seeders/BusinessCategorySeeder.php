<?php

namespace Database\Seeders;

use App\Models\BusinessCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Initial categories from spec Phase 04. */
class BusinessCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'Manufacturing',
            'Food and Beverage',
            'Packaging and Printing',
            'Construction',
            'Wholesale and Distribution',
            'Office Supplies',
            'Industrial Supplies',
            'Technology',
            'Professional Services',
            'Agriculture',
        ];

        foreach ($categories as $category) {
            BusinessCategory::updateOrCreate(
                ['slug' => Str::slug($category)],
                ['name' => $category],
            );
        }
    }
}
