<?php

namespace App\Domain\Identity\Actions;

use App\Models\Organization;
use App\Models\OrganizationInvitation;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

/**
 * Invites a member into an organization (FR-2). Idempotent per (org, email)
 * at the database level; re-inviting a pending invitation refreshes its token.
 */
class InviteMemberAction
{
    public function execute(Organization $organization, User $invitedBy, string $email, Role $role): OrganizationInvitation
    {
        if ($role->scope === 'platform') {
            throw new \InvalidArgumentException('Platform roles are managed by the platform, not organization owners.');
        }

        $invitation = OrganizationInvitation::updateOrCreate(
            ['organization_id' => $organization->id, 'email' => $email],
            [
                'role_id' => $role->id,
                'invited_by' => $invitedBy->id,
                'token' => Str::random(48),
                'status' => 'pending',
                'expires_at' => now()->addDays(7),
                'accepted_at' => null,
            ],
        );

        Mail::raw(
            "Anda diundang bergabung ke {$organization->name} sebagai {$role->name}. Gunakan token: {$invitation->token}",
            fn ($message) => $message->to($invitation->email)->subject('Undangan JAWARA'),
        );

        return $invitation;
    }
}
