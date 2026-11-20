<?php

namespace Database\Seeders;

use App\Models\BusinessLocation;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Initial geographic focus from spec Phase 04: Salatiga, Semarang, Solo, Central Java. */
class BusinessLocationSeeder extends Seeder
{
    public function run(): void
    {
        $jawaTengah = BusinessLocation::updateOrCreate(
            ['slug' => 'central-java'],
            ['name' => 'Jawa Tengah', 'province' => 'Jawa Tengah'],
        );

        foreach (['Salatiga', 'Semarang', 'Solo'] as $city) {
            BusinessLocation::updateOrCreate(
                ['slug' => Str::slug($city)],
                ['name' => $city, 'province' => 'Jawa Tengah', 'city' => $city, 'parent_id' => $jawaTengah->id],
            );
        }
    }
}
