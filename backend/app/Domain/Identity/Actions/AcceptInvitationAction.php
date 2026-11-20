<?php

namespace App\Domain\Identity\Actions;

use App\Models\OrganizationInvitation;
use App\Models\OrganizationMember;
use Illuminate\Support\Facades\DB;

/**
 * Accepts an invitation (FR-2). Validates token + expiry, creates the
 * membership inside a transaction.
 */
class AcceptInvitationAction
{
    public function execute(string $token, string $userId): OrganizationInvitation
    {
        $invitation = OrganizationInvitation::where('token', $token)->first();

        if (! $invitation || $invitation->isExpired()) {
            throw new \DomainException('Undangan tidak valid atau sudah kedaluwarsa.');
        }

        return DB::transaction(function () use ($invitation, $userId) {
            OrganizationMember::create([
                'organization_id' => $invitation->organization_id,
                'user_id' => $userId,
                'role_id' => $invitation->role_id,
                'status' => 'active',
                'joined_at' => now(),
            ]);

            $invitation->update(['status' => 'accepted', 'accepted_at' => now()]);

            return $invitation;
        });
    }
}
