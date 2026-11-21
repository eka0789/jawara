<?php

namespace App\Domain\Messaging\Actions;

use App\Models\Conversation;
use App\Models\ConversationParticipant;
use App\Models\Organization;
use App\Models\OrganizationMember;
use Illuminate\Support\Facades\DB;

/**
 * Finds or creates a buyer↔supplier conversation (FR-7). One conversation
 * per organization pair; participants are the initiating users plus optional
 * colleague adds later. Authorization is org-membership based (AD-1).
 */
class StartConversationAction
{
    public function execute(Organization $buyerOrg, Organization $supplierOrg, string $userId): Conversation
    {
        if ($buyerOrg->id === $supplierOrg->id) {
            throw new \DomainException('Tidak dapat memulai percakapan dengan organisasi sendiri.');
        }

        return DB::transaction(function () use ($buyerOrg, $supplierOrg, $userId) {
            $conversation = Conversation::where('buyer_organization_id', $buyerOrg->id)
                ->where('supplier_organization_id', $supplierOrg->id)
                ->first();

            if (! $conversation) {
                $conversation = Conversation::create([
                    'type' => 'buyer_supplier',
                    'buyer_organization_id' => $buyerOrg->id,
                    'supplier_organization_id' => $supplierOrg->id,
                    'created_by' => $userId,
                ]);
            }

            foreach ([$buyerOrg->id, $supplierOrg->id] as $orgId) {
                $members = OrganizationMember::where('organization_id', $orgId)->where('status', 'active')->get();

                foreach ($members as $member) {
                    ConversationParticipant::firstOrCreate(
                        ['conversation_id' => $conversation->id, 'user_id' => $member->user_id],
                        ['organization_id' => $orgId],
                    );
                }
            }

            return $conversation;
        });
    }
}
