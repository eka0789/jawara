<?php

namespace Tests\Unit\Enums;

use App\Enums\PurchaseOrderStatus;
use App\Enums\QuotationStatus;
use App\Enums\RfqStatus;
use App\Enums\VerificationStatus;
use PHPUnit\Framework\TestCase;

/**
 * AD-4: state machine transition graphs. These are the enforcement tables
 * for the procurement lifecycle — a regression here silently corrupts the
 * business flow, so the full graph is pinned at unit level.
 */
class StateMachineTest extends TestCase
{
    public function test_rfq_happy_path_transitions_are_allowed(): void
    {
        $this->assertTrue(RfqStatus::Draft->canTransitionTo(RfqStatus::Published));
        $this->assertTrue(RfqStatus::Published->canTransitionTo(RfqStatus::Closed));
        $this->assertTrue(RfqStatus::Closed->canTransitionTo(RfqStatus::Awarded));
        $this->assertTrue(RfqStatus::Published->canTransitionTo(RfqStatus::Awarded));
        $this->assertTrue(RfqStatus::Published->canTransitionTo(RfqStatus::Cancelled));
    }

    public function test_rfq_illegal_transitions_are_rejected(): void
    {
        $this->assertFalse(RfqStatus::Draft->canTransitionTo(RfqStatus::Closed));
        $this->assertFalse(RfqStatus::Draft->canTransitionTo(RfqStatus::Awarded));
        $this->assertFalse(RfqStatus::Cancelled->canTransitionTo(RfqStatus::Published));
        $this->assertFalse(RfqStatus::Awarded->canTransitionTo(RfqStatus::Closed));
        $this->assertFalse(RfqStatus::Closed->canTransitionTo(RfqStatus::Published));
    }

    public function test_quotation_happy_path_transitions_are_allowed(): void
    {
        $this->assertTrue(QuotationStatus::Draft->canTransitionTo(QuotationStatus::Submitted));
        $this->assertTrue(QuotationStatus::Submitted->canTransitionTo(QuotationStatus::Revised));
        $this->assertTrue(QuotationStatus::Submitted->canTransitionTo(QuotationStatus::Accepted));
        $this->assertTrue(QuotationStatus::Revised->canTransitionTo(QuotationStatus::Accepted));
        $this->assertTrue(QuotationStatus::Submitted->canTransitionTo(QuotationStatus::Withdrawn));
        $this->assertTrue(QuotationStatus::Submitted->canTransitionTo(QuotationStatus::Expired));
    }

    public function test_quotation_terminal_states_are_frozen(): void
    {
        foreach ([QuotationStatus::Accepted, QuotationStatus::Rejected, QuotationStatus::Withdrawn, QuotationStatus::Expired] as $terminal) {
            $this->assertSame([], $terminal->allowedTransitions(), "Terminal state {$terminal->value} must allow no transitions");
        }
    }

    public function test_purchase_order_full_lifecycle_is_enforced(): void
    {
        $happyPath = [
            PurchaseOrderStatus::Draft,
            PurchaseOrderStatus::PendingApproval,
            PurchaseOrderStatus::Approved,
            PurchaseOrderStatus::Issued,
            PurchaseOrderStatus::Acknowledged,
            PurchaseOrderStatus::Completed,
        ];

        foreach (array_slice($happyPath, 0, -1) as $i => $from) {
            $this->assertTrue($from->canTransitionTo($happyPath[$i + 1]), "{$from->value} → {$happyPath[$i + 1]->value} must be allowed");
        }
    }

    public function test_purchase_order_cannot_skip_steps(): void
    {
        $this->assertFalse(PurchaseOrderStatus::Draft->canTransitionTo(PurchaseOrderStatus::Issued));
        $this->assertFalse(PurchaseOrderStatus::PendingApproval->canTransitionTo(PurchaseOrderStatus::Completed));
        $this->assertFalse(PurchaseOrderStatus::Approved->canTransitionTo(PurchaseOrderStatus::Completed));
        $this->assertFalse(PurchaseOrderStatus::Completed->canTransitionTo(PurchaseOrderStatus::Cancelled));
    }

    public function test_verification_workflow_matches_spec_phase_08(): void
    {
        $this->assertTrue(VerificationStatus::Pending->canTransitionTo(VerificationStatus::UnderReview));
        $this->assertTrue(VerificationStatus::UnderReview->canTransitionTo(VerificationStatus::Verified));
        $this->assertTrue(VerificationStatus::UnderReview->canTransitionTo(VerificationStatus::Rejected));
        $this->assertTrue(VerificationStatus::UnderReview->canTransitionTo(VerificationStatus::ResubmissionRequired));
        $this->assertTrue(VerificationStatus::Rejected->canTransitionTo(VerificationStatus::Pending));
        $this->assertTrue(VerificationStatus::ResubmissionRequired->canTransitionTo(VerificationStatus::Pending));
        $this->assertFalse(VerificationStatus::Pending->canTransitionTo(VerificationStatus::Verified)); // must be reviewed first
        $this->assertFalse(VerificationStatus::Verified->canTransitionTo(VerificationStatus::Rejected));
    }
}
