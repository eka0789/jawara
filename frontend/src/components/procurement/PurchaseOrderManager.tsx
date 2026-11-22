"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  Alert,
  btnPrimary,
  btnSecondary,
  DashboardHeader,
  EmptyState,
  ErrorState,
  Loading,
  StatusBadge,
} from "@/components/ui";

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
  items?: {
    id: string;
    description: string;
    quantity: string;
    unit_of_measure: string;
    unit_price: string;
    line_total: string;
  }[];
}

const NEXT_ACTIONS: Record<
  string,
  { to: string; label: string; needReason?: boolean }[]
> = {
  draft: [{ to: "pending_approval", label: "Ajukan Persetujuan" }],
  pending_approval: [
    { to: "approved", label: "Setujui PO" },
    { to: "cancelled", label: "Batalkan", needReason: true },
  ],
  approved: [
    { to: "issued", label: "Terbitkan PO" },
    { to: "cancelled", label: "Batalkan", needReason: true },
  ],
  issued: [
    { to: "acknowledged", label: "Konfirmasi Terima (Supplier)" },
    { to: "cancelled", label: "Batalkan", needReason: true },
  ],
  acknowledged: [
    { to: "completed", label: "Tandai Selesai" },
    { to: "cancelled", label: "Batalkan", needReason: true },
  ],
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
    queryFn: async () =>
      (await api.get<{ data: PO[] }>("/purchase-orders", orgId)).data,
  });

  const detail = useQuery({
    queryKey: ["po", selected?.id, orgId],
    queryFn: async () =>
      (await api.get<{ data: PO }>(`/purchase-orders/${selected!.id}`, orgId)).data,
    enabled: !!selected,
  });

  const transition = useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: string;
      reason?: string;
    }) =>
      api.post<{ data: PO; message: string }>(
        `/purchase-orders/${id}/transition`,
        { status, reason },
        orgId
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setCancelling(null);
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["po", selected?.id, orgId] });
      queryClient.invalidateQueries({ queryKey: ["pos", orgId] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        // 422: field errors berisi detail per field.
        const fieldMessages = err.errors
          ? Object.values(err.errors).flat().join(" ")
          : "";
        setMessage({
          kind: "err",
          text: fieldMessages ? err.message + " " + fieldMessages : err.message,
        });
      } else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
    },
  });

  if (selected) {
    // Audit: kegagalan detail query sebelumnya diam-diam memakai data list
    // basi — tampilkan error state dengan retry.
    if (detail.isError) {
      return (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <DashboardHeader
            title={`Purchase Order ${selected.number}`}
            subtitle={`Supplier: ${selected.supplier?.name ?? "-"}`}
            actions={
              <button
                type="button"
                onClick={() => setSelected(null)}
                className={btnSecondary}
              >
                Kembali ke Daftar
              </button>
            }
          />
          <ErrorState
            title="Gagal memuat detail Purchase Order"
            body="Pastikan server backend aktif, lalu coba lagi."
            onRetry={() => detail.refetch()}
          />
        </div>
      );
    }

    const po = detail.data ?? selected;
    const actions = NEXT_ACTIONS[po.status] ?? [];

    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <DashboardHeader
          title={`Purchase Order ${po.number}`}
          subtitle={`Supplier: ${po.supplier?.name ?? "-"}`}
          actions={
            <button
              type="button"
              onClick={() => setSelected(null)}
              className={btnSecondary}
            >
              Kembali ke Daftar
            </button>
          }
        />
        {message && <Alert kind={message.kind} text={message.text} />}

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1EFEA] pb-4">
            <StatusBadge status={po.status} />
            <span className="text-xs font-medium text-slate-600">
              Dibuat {formatDateTime(po.created_at)}
            </span>
          </div>

          <h2 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-600">
            Rincian Item
          </h2>
          <div className="mt-2.5 overflow-x-auto rounded-xl border border-[#E5E2DC]">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                  <th className="px-4 py-2.5">Deskripsi</th>
                  <th className="px-4 py-2.5">Qty</th>
                  <th className="px-4 py-2.5 text-right">Harga Satuan</th>
                  <th className="px-4 py-2.5 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {(po.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-medium text-[#0B1F3A]">
                      {item.description}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {item.quantity} {item.unit_of_measure}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatRupiah(item.unit_price)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {formatRupiah(item.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex justify-end border-t border-[#F1EFEA] pt-4">
            <p className="font-mono text-base font-bold text-[#0B1F3A] tabular-nums">
              Total: {formatRupiah(po.total_amount)} ({po.currency})
            </p>
          </div>

          {actions.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#F1EFEA] pt-5">
              {actions.map((a) =>
                a.needReason && cancelling !== a.to ? (
                  <button
                    key={a.to}
                    type="button"
                    onClick={() => setCancelling(a.to)}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    {a.label}
                  </button>
                ) : a.needReason ? (
                  <div key={a.to} className="flex flex-wrap items-center gap-2">
                    <label htmlFor="po-cancel-reason" className="sr-only">
                      Alasan pembatalan
                    </label>
                    <input
                      id="po-cancel-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Alasan pembatalan *"
                      className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        transition.mutate({ id: po.id, status: a.to, reason })
                      }
                      disabled={transition.isPending || !reason.trim()}
                      className="inline-flex min-h-[44px] items-center rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
                    >
                      Konfirmasi Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelling(null)}
                      className={btnSecondary}
                    >
                      Kembali
                    </button>
                  </div>
                ) : (
                  <button
                    key={a.to}
                    type="button"
                    onClick={() => transition.mutate({ id: po.id, status: a.to })}
                    disabled={transition.isPending}
                    className={btnPrimary}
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Purchase Order"
        subtitle="Pantau dan kelola status Purchase Order dari persetujuan hingga penyelesaian."
      />
      {message && <Alert kind={message.kind} text={message.text} />}

      {pos.isLoading ? (
        <Loading label="Memuat daftar Purchase Order..." />
      ) : pos.isError ? (
        <ErrorState
          title="Gagal memuat Purchase Order"
          onRetry={() => pos.refetch()}
        />
      ) : (pos.data?.length ?? 0) === 0 ? (
        <EmptyState
          showIllustration
          title="Belum ada Purchase Order"
          body="Purchase Order dibuat dari penawaran supplier yang Anda terima pada halaman RFQ."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Nomor PO</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Dibuat</th>
                <th className="px-4 py-3 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EFEA]">
              {pos.data!.map((po) => (
                <tr key={po.id} className="transition hover:bg-[#F8F7F4]/70">
                  <td className="px-4 py-3.5 font-mono font-bold text-[#0B1F3A]">
                    {po.number}
                  </td>
                  <td className="px-4 py-3.5 text-slate-800">
                    {po.supplier?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {formatRupiah(po.total_amount)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={po.status} />
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {formatDateTime(po.created_at)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(po)}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:border-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white"
                    >
                      Buka PO
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
