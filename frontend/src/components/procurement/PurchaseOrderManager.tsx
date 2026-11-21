"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { Alert, DashboardHeader, EmptyState, Loading, StatusBadge } from "@/components/ui";

interface PO {
  id: string;
  number: string;
  status: string;
  total_amount: string;
  currency: string;
  issued_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  created_at: string;
  supplier?: { id: string; name: string } | null;
  items?: { id: string; description: string; quantity: string; unit_of_measure: string; unit_price: string; line_total: string }[];
}

const NEXT_ACTIONS: Record<string, { to: string; label: string; needReason?: boolean }[]> = {
  draft: [{ to: "pending_approval", label: "Ajukan persetujuan" }],
  pending_approval: [{ to: "approved", label: "Setujui" }, { to: "cancelled", label: "Batalkan", needReason: true }],
  approved: [{ to: "issued", label: "Terbitkan PO" }, { to: "cancelled", label: "Batalkan", needReason: true }],
  issued: [{ to: "acknowledged", label: "Konfirmasi terima (supplier)" }, { to: "cancelled", label: "Batalkan", needReason: true }],
  acknowledged: [{ to: "completed", label: "Tandai selesai" }, { to: "cancelled", label: "Batalkan", needReason: true }],
};

// PO lifecycle (FR-6): list, detail, transitions per AD-4 state machine.
export function PurchaseOrderManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<PO | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const pos = useQuery({
    queryKey: ["pos", orgId],
    queryFn: async () => (await api.get<{ data: PO[] }>("/purchase-orders", orgId)).data,
  });

  const detail = useQuery({
    queryKey: ["po", selected?.id, orgId],
    queryFn: async () => (await api.get<{ data: PO }>(`/purchase-orders/${selected!.id}`, orgId)).data,
    enabled: !!selected,
  });

  const transition = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: string; reason?: string }) =>
      api.post<{ data: PO; message: string }>(`/purchase-orders/${id}/transition`, { status, reason }, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setCancelling(null);
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["po", selected?.id, orgId] });
      queryClient.invalidateQueries({ queryKey: ["pos", orgId] });
    },
    onError: (err) => {
      if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
    },
  });

  if (selected) {
    const po = detail.data ?? selected;
    const actions = NEXT_ACTIONS[po.status] ?? [];

    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <DashboardHeader
          title={`Purchase Order ${po.number}`}
          actions={
            <button onClick={() => setSelected(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-white">
              Kembali
            </button>
          }
        />
        {message && <Alert kind={message.kind} text={message.text} />}

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={po.status} />
            <span className="text-sm text-slate-500">Supplier: {po.supplier?.name ?? "—"}</span>
          </div>

          <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Item</h3>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-2">Deskripsi</th>
                <th className="py-2">Qty</th>
                <th className="py-2">Harga</th>
                <th className="py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {(po.items ?? []).map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="py-2 pr-2">{item.description}</td>
                  <td className="py-2 pr-2">{item.quantity} {item.unit_of_measure}</td>
                  <td className="py-2 pr-2">{formatRupiah(item.unit_price)}</td>
                  <td className="py-2">{formatRupiah(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-right text-sm font-bold text-[#0B1F3A]">
            Total: {formatRupiah(po.total_amount)} ({po.currency})
          </p>

          {actions.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {actions.map((a) =>
                a.needReason && cancelling !== a.to ? (
                  <button key={a.to} onClick={() => setCancelling(a.to)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                    {a.label}
                  </button>
                ) : a.needReason ? (
                  <div key={a.to} className="flex items-center gap-2">
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Alasan pembatalan *"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <button
                      onClick={() => transition.mutate({ id: po.id, status: a.to, reason })}
                      disabled={transition.isPending || !reason}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Konfirmasi batal
                    </button>
                    <button onClick={() => setCancelling(null)} className="text-sm text-slate-500">Batal</button>
                  </div>
                ) : (
                  <button
                    key={a.to}
                    onClick={() => transition.mutate({ id: po.id, status: a.to })}
                    disabled={transition.isPending}
                    className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132c4f] disabled:opacity-50"
                  >
                    {a.label}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <DashboardHeader title="Purchase Order" />
      {message && <Alert kind={message.kind} text={message.text} />}

      {pos.isLoading ? (
        <Loading />
      ) : (pos.data?.length ?? 0) === 0 ? (
        <EmptyState title="Belum ada PO" body="PO dibuat dari penawaran yang Anda terima di halaman RFQ." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="px-4 py-3">Nomor</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Dibuat</th>
              </tr>
            </thead>
            <tbody>
              {pos.data!.map((po) => (
                <tr key={po.id} onClick={() => setSelected(po)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0B1F3A]">{po.number}</td>
                  <td className="px-4 py-3">{po.supplier?.name ?? "—"}</td>
                  <td className="px-4 py-3">{formatRupiah(po.total_amount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={po.status} /></td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(po.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
