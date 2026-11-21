"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { Alert, DashboardHeader, EmptyState, Loading, StatusBadge } from "@/components/ui";

interface OpenRfq {
  id: string;
  title: string;
  description: string | null;
  quotation_deadline_at: string | null;
  buyer?: { id: string; name: string } | null;
  items: { id: string; product_name: string; quantity: string; unit_of_measure: string; specification: string | null }[];
}

interface Quotation {
  id: string;
  rfq_id: string;
  status: string;
  total_amount: string;
  lead_time_days: number | null;
  valid_until: string | null;
  created_at: string;
  rfq?: { id: string; title: string; status: string };
  items?: { id: string; description: string | null; quantity: string; unit_of_measure: string; unit_price: string; line_total: string }[];
}

// Supplier view (FR-6): open RFQs + quotation submission.
export function OpportunityManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [responding, setResponding] = useState<OpenRfq | null>(null);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ delivery_cost: "0", lead_time_days: "7", valid_until: "", terms: "" });
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const opportunities = useQuery({
    queryKey: ["opportunities", orgId],
    queryFn: async () => (await api.get<{ data: OpenRfq[] }>("/opportunities", orgId)).data,
  });

  const myQuotations = useQuery({
    queryKey: ["quotations", orgId],
    queryFn: async () => (await api.get<{ data: Quotation[] }>("/quotations", orgId)).data,
  });

  const submit = useMutation({
    mutationFn: ({ rfqId, payload }: { rfqId: string; payload: unknown }) =>
      api.post<{ data: Quotation; message: string }>(`/rfqs/${rfqId}/quotations`, payload, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setResponding(null);
      setPrices({});
      queryClient.invalidateQueries({ queryKey: ["quotations", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const withdraw = useMutation({
    mutationFn: (id: string) => api.post<{ message: string }>(`/quotations/${id}/withdraw`, {}, orgId),
    onSuccess: () => {
      setMessage({ kind: "ok", text: "Penawaran ditarik." });
      queryClient.invalidateQueries({ queryKey: ["quotations", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  function submitQuotation() {
    if (!responding) return;
    const items = responding.items
      .map((item) => ({ rfq_item_id: item.id, unit_price: prices[item.id] ?? "", description: null }))
      .filter((i) => i.unit_price !== "");

    if (items.length === 0) {
      setMessage({ kind: "err", text: "Isi minimal satu harga penawaran." });
      return;
    }

    submit.mutate({
      rfqId: responding.id,
      payload: {
        items,
        delivery_cost: form.delivery_cost,
        lead_time_days: form.lead_time_days,
        valid_until: form.valid_until || undefined,
        terms: form.terms || undefined,
        idempotency_key: `resp-${responding.id}-${orgId}`,
      },
    });
  }

  if (responding) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <DashboardHeader
          title={`Respons RFQ: ${responding.title}`}
          actions={
            <button onClick={() => setResponding(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-white">
              Kembali
            </button>
          }
        />
        {message && <Alert kind={message.kind} text={message.text} />}

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">
            Peminta: {responding.buyer?.name ?? "—"} · Batas: {formatDateTime(responding.quotation_deadline_at)}
          </p>
          {responding.description && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{responding.description}</p>}

          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-2">Produk</th>
                <th className="py-2">Qty</th>
                <th className="py-2">Harga satuan (IDR) *</th>
              </tr>
            </thead>
            <tbody>
              {responding.items.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="py-2 pr-2">
                    <p className="font-medium text-slate-800">{item.product_name}</p>
                    {item.specification && <p className="text-xs text-slate-500">{item.specification}</p>}
                  </td>
                  <td className="py-2 pr-2">{item.quantity} {item.unit_of_measure}</td>
                  <td className="py-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={prices[item.id] ?? ""}
                      onChange={(e) => setPrices((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder="0"
                      className="w-36 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Biaya kirim (IDR)</label>
              <input type="number" min="0" value={form.delivery_cost} onChange={(e) => setForm((f) => ({ ...f, delivery_cost: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Lead time (hari)</label>
              <input type="number" min="0" value={form.lead_time_days} onChange={(e) => setForm((f) => ({ ...f, lead_time_days: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Berlaku sampai</label>
              <input type="date" value={form.valid_until} onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="mt-3">
            <label className="text-xs font-medium text-slate-500">Syarat & ketentuan</label>
            <textarea rows={2} value={form.terms} onChange={(e) => setForm((f) => ({ ...f, terms: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>

          <button
            onClick={submitQuotation}
            disabled={submit.isPending}
            className="mt-4 rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#132c4f] disabled:opacity-50"
          >
            {submit.isPending ? "Mengirim…" : "Kirim Penawaran"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <DashboardHeader title="Peluang Penjualan" />
      {message && <Alert kind={message.kind} text={message.text} />}

      {opportunities.isLoading ? (
        <Loading />
      ) : (opportunities.data?.length ?? 0) === 0 ? (
        <EmptyState title="Belum ada RFQ terbuka" body="RFQ baru yang sesuai akan muncul di sini." />
      ) : (
        <div className="space-y-3">
          {opportunities.data!.map((rfq) => (
            <div key={rfq.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-[#0B1F3A]">{rfq.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {rfq.buyer?.name} · batas {formatDateTime(rfq.quotation_deadline_at)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setResponding(rfq);
                    setPrices({});
                  }}
                  className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-amber-300"
                >
                  Kirim Penawaran
                </button>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-slate-700">
                {rfq.items.map((item) => (
                  <li key={item.id}>
                    • {item.product_name} — {item.quantity} {item.unit_of_measure}
                    {item.specification && <span className="text-slate-500"> ({item.specification})</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <h2 className="mb-3 mt-10 text-lg font-semibold text-[#0B1F3A]">Penawaran Saya</h2>
      {myQuotations.isLoading ? (
        <Loading />
      ) : (myQuotations.data?.length ?? 0) === 0 ? (
        <EmptyState title="Belum ada penawaran" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="px-4 py-3">RFQ</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Dikirim</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {myQuotations.data!.map((q) => (
                <tr key={q.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-800">{q.rfq?.title ?? q.rfq_id}</td>
                  <td className="px-4 py-3">{formatRupiah(q.total_amount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(q.created_at)}</td>
                  <td className="px-4 py-3">
                    {["submitted", "revised"].includes(q.status) && (
                      <button onClick={() => withdraw.mutate(q.id)} disabled={withdraw.isPending} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                        Tarik
                      </button>
                    )}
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

function handleError(err: unknown, setMessage: (m: { kind: "ok" | "err"; text: string }) => void) {
  if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
  else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
}
