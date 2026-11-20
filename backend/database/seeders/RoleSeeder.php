<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

/**
 * The 11 roles from spec Phase 03. Platform-scoped roles are assigned to
 * members of the JAWARA Platform system organization (see DatabaseSeeder).
 */
class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            ['name' => 'Super Admin', 'slug' => 'super-admin', 'scope' => 'platform', 'description' => 'Full platform access'],
            ['name' => 'Moderator', 'slug' => 'moderator', 'scope' => 'platform', 'description' => 'Verification & moderation'],
            ['name' => 'Organization Owner', 'slug' => 'organization-owner', 'scope' => 'organization', 'description' => 'Full organization control'],
            ['name' => 'Organization Admin', 'slug' => 'organization-admin', 'scope' => 'organization', 'description' => 'Manage members & settings'],
            ['name' => 'Business Manager', 'slug' => 'business-manager', 'scope' => 'organization', 'description' => 'Manage business profile & catalog'],
            ['name' => 'Procurement Manager', 'slug' => 'procurement-manager', 'scope' => 'organization', 'description' => 'Manage RFQ & purchase orders'],
            ['name' => 'Purchasing Staff', 'slug' => 'purchasing-staff', 'scope' => 'organization', 'description' => 'Create RFQ, view quotations'],
            ['name' => 'Sales Manager', 'slug' => 'sales-manager', 'scope' => 'organization', 'description' => 'Manage quotations & conversations'],
            ['name' => 'Sales Staff', 'slug' => 'sales-staff', 'scope' => 'organization', 'description' => 'Respond to RFQ as supplier'],
            ['name' => 'Finance Staff', 'slug' => 'finance-staff', 'scope' => 'organization', 'description' => 'Approve PO, view financials'],
            ['name' => 'Member', 'slug' => 'member', 'scope' => 'organization', 'description' => 'Basic member access'],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(['slug' => $role['slug']], $role);
        }
    }
}
