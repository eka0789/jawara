<?php

namespace App\Domain\Identity\Actions;

use App\Models\AuditLog;
use App\Models\OrganizationMember;
use App\Models\Role;
use Illuminate\Support\Facades\DB;

/**
 * Changes a member's role (FR-3). Enforces anti-escalation rules (AD-6):
 * - Only organization-owner/admin roles may change roles.
 * - Nobody grants a role above their own rank.
 * - Platform roles are never assignable from organization context.
 */
class ChangeMemberRoleAction
{
    private const RANK = [
        'member' => 1,
        'purchasing-staff' => 2,
        'sales-staff' => 2,
        'finance-staff' => 2,
        'business-manager' => 3,
        'procurement-manager' => 3,
        'sales-manager' => 3,
        'organization-admin' => 4,
        'organization-owner' => 5,
    ];

    public function execute(OrganizationMember $member, Role $newRole, OrganizationMember $actor): OrganizationMember
    {
        if ($newRole->scope === 'platform') {
            throw new \DomainException('Peran platform tidak dapat diatur dari konteks organisasi.');
        }

        $actorRank = self::rankOf($actor);
        $targetRank = self::rankOfRole($newRole);

        if ($actorRank < 4) {
            throw new \DomainException('Hanya Owner atau Admin organisasi yang dapat mengubah peran.');
        }

        if ($targetRank > $actorRank) {
            throw new \DomainException('Tidak dapat memberikan peran di atas peran Anda sendiri.');
        }

        return DB::transaction(function () use ($member, $newRole, $actor) {
            $before = $member->role->slug;

            $member->update(['role_id' => $newRole->id]);

            AuditLog::create([
                'actor_user_id' => $actor->user_id,
                'organization_id' => $member->organization_id,
                'action' => 'member.role_changed',
                'subject_type' => OrganizationMember::class,
                'subject_id' => $member->id,
                'before' => ['role' => $before],
                'after' => ['role' => $newRole->slug],
            ]);

            return $member;
        });
    }

    /** Rank of an active member based on their role slug (0 = unknown). */
    public static function rankOf(OrganizationMember $member): int
    {
        return self::RANK[$member->role->slug] ?? 0;
    }

    /** Rank of a role by slug (0 = unknown). */
    public static function rankOfRole(Role $role): int
    {
        return self::RANK[$role->slug] ?? 0;
    }
}
