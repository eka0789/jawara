<?php

namespace Database\Seeders;

use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            BusinessCategorySeeder::class,
            BusinessLocationSeeder::class,
            PlanSeeder::class,
        ]);

        // System organization hosting platform staff (Super Admin, Moderator).
        // Product principle: no fake business data — this is the platform itself,
        // not a demo company profile.
        $platform = Organization::firstOrCreate(
            ['slug' => 'jawara-platform'],
            ['name' => 'JAWARA Platform', 'organization_type' => 'company', 'status' => 'active'],
        );

        $superAdminRole = Role::where('slug', 'super-admin')->firstOrFail();

        // Platform admin is provisioned via env (no default credentials committed).
        $adminEmail = env('PLATFORM_ADMIN_EMAIL');
        $adminPassword = env('PLATFORM_ADMIN_PASSWORD');

        if ($adminEmail && $adminPassword) {
            $adminUser = User::firstOrCreate(
                ['email' => $adminEmail],
                ['name' => 'Platform Admin', 'password' => $adminPassword],
            );

            OrganizationMember::firstOrCreate(
                [
                    'organization_id' => $platform->id,
                    'user_id' => $adminUser->id,
                ],
                [
                    'role_id' => $superAdminRole->id,
                    'status' => 'active',
                    'joined_at' => now(),
                ],
            );
        }
    }
}
