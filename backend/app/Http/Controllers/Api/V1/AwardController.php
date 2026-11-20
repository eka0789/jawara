<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Procurement\Actions\AcceptQuotationAction;
use App\Domain\Procurement\Actions\CreatePurchaseOrderAction;
use App\Domain\Procurement\Actions\TransitionPurchaseOrderAction;
use App\Enums\PurchaseOrderStatus;
use App\Enums\QuotationStatus;
use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Models\Quotation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Buyer award + PO lifecycle endpoints (FR-6, S6.3).
 * Buyer authorization: organization must own the RFQ/quotation being acted on.
 */
class AwardController extends Controller
{
    public function acceptQuotation(Request $request, string $quotationId, AcceptQuotationAction $action): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $quotation = Quotation::with('rfq')->findOrFail($quotationId);

        if ($quotation->rfq->buyer_organization_id !== $organization->id) {
            throw ValidationException::withMessages(['rfq' => 'RFQ ini bukan milik organisasi Anda.']);
        }

        $quotation = $action->execute($quotation, $request->user());

        return response()->json(['data' => $quotation, 'message' => 'Penawaran diterima. RFQ di-award.']);
    }

    public function rejectQuotation(Request $request, string $quotationId): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $quotation = Quotation::with('rfq')->findOrFail($quotationId);

        if ($quotation->rfq->buyer_organization_id !== $organization->id) {
            throw ValidationException::withMessages(['rfq' => 'RFQ ini bukan milik organisasi Anda.']);
        }

        if (! $quotation->status->canTransitionTo(QuotationStatus::Rejected)) {
            throw ValidationException::withMessages(['status' => "Penawaran tidak dapat ditolak dari status {$quotation->status->value}."]);
        }

        $quotation->update(['status' => QuotationStatus::Rejected]);

        return response()->json(['data' => $quotation, 'message' => 'Penawaran ditolak.']);
    }

    public function createPurchaseOrder(Request $request, string $quotationId, CreatePurchaseOrderAction $action): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $quotation = Quotation::with('rfq')->findOrFail($quotationId);

        if ($quotation->rfq->buyer_organization_id !== $organization->id) {
            throw ValidationException::withMessages(['rfq' => 'RFQ ini bukan milik organisasi Anda.']);
        }

        $po = $action->execute($quotation, $request->user());

        return response()->json(['data' => $po->load('items'), 'message' => 'Purchase Order dibuat.'], 201);
    }

    public function purchaseOrders(Request $request): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $pos = PurchaseOrder::forOrganization($organization)
            ->with('supplier:id,name')
            ->latest()
            ->paginate(15);

        return response()->json(['data' => $pos->items(), 'meta' => [
            'current_page' => $pos->currentPage(),
            'last_page' => $pos->lastPage(),
            'total' => $pos->total(),
        ]]);
    }

    public function showPurchaseOrder(Request $request, string $id): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $po = PurchaseOrder::forOrganization($organization)->with('items', 'rfq:id,title', 'quotation:id,total_amount')->findOrFail($id);

        return response()->json(['data' => $po]);
    }

    public function transitionPurchaseOrder(Request $request, string $id, TransitionPurchaseOrderAction $action): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $po = PurchaseOrder::forOrganization($organization)->findOrFail($id);

        $validated = $request->validate([
            'status' => ['required', 'in:'.implode(',', array_column(PurchaseOrderStatus::cases(), 'value'))],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $membership = $request->attributes->get('membership');

        // Approval steps require finance-staff or owner/admin rank (AD-6).
        if (in_array($validated['status'], [PurchaseOrderStatus::Approved->value, PurchaseOrderStatus::Cancelled->value], true)
            && ! in_array($membership->role->slug, ['finance-staff', 'organization-owner', 'organization-admin', 'procurement-manager'], true)) {
            throw ValidationException::withMessages(['status' => 'Peran Anda tidak dapat melakukan approval pembatalan/approval PO.']);
        }

        $po = $action->execute($po, PurchaseOrderStatus::from($validated['status']), $request->user(), $validated['reason'] ?? null);

        return response()->json(['data' => $po, 'message' => 'Status PO diperbarui.']);
    }
}
