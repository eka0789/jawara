"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { Alert, DashboardHeader, EmptyState, Loading, StatusBadge } from "@/components/ui";

interface RfqItem {
  id?: string;
  product_name: string;
  specification?: string | null;
  quantity: string | number;
  unit_of_measure: string;
}

interface Rfq {
  id: string;
  number: string | null;
  title: string;
  description: string | null;
  status: string;
  currency: string;
  quotation_deadline_at: string | null;
  delivery_deadline_at: string | null;
  items_count?: number;
  quotations_count?: number;
  items?: RfqItem[];
  quotations?: Quotation[];
  created_at: string;
}

interface Quotation {
  id: string;
  status: string;
  total_amount: string;
  delivery_cost: string;
  lead_time_days: number | null;
  valid_until: string | null;
  supplier_organization_id: string;
  items?: { id: string; description: string | null; quantity: string; unit_price: string; line_total: string }[];
}

const emptyForm = {
  title: "",
  description: "",
  quotation_deadline_at: "",
  items: [{ product_name: "", specification: "", quantity: "1", unit_of_measure: "pcs" }] as RfqItem[],
};

// Buyer RFQ management (FR-6): list, create wizard, publish, close, view quotations.
export function RfqManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"list" | "create" | "detail">("list");
  const [selected, setSelected] = useState<Rfq | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  function setItem(index: number, patch: Partial<RfqItem>) {
    setForm((f) => ({
      ...f,
      items: f.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  const rfqsQuery = useQuery({
    queryKey: ["rfqs", orgId],
    queryFn: async () => (await api.get<{ data: Rfq[] }>("/rfqs", orgId)).data,
  });

  const create = useMutation({
    mutationFn: (payload: { title: string; description?: string; quotation_deadline_at?: string; items: RfqItem[] }) =>
      api.post<{ data: Rfq; message: string }>("/rfqs", payload, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setMode("list");
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ["rfqs", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const transition = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "publish" | "close" }) =>
      api.post<{ data: Rfq; message: string }>(`/rfqs/${id}/${action}`, { action: action === "close" ? "close" : undefined }, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["rfqs", orgId] });
      queryClient.invalidateQueries({ queryKey: ["rfq", selected?.id, orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const detailQuery = useQuery({
    queryKey: ["rfq", selected?.id, orgId],
    queryFn: async () => (await api.get<{ data: Rfq }>(`/rfqs/${selected!.id}`, orgId)).data,
    enabled: mode === "detail" && !!selected,
  });

  const accept = useMutation({
    mutationFn: (quotationId: string) =>
      api.post<{ data: Quotation; message: string }>(`/quotations/${quotationId}/accept`, {}, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["rfq", selected?.id, orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const createPo = useMutation({
    mutationFn: (quotationId: string) =>
      api.post<{ data: { id: string; number: string }; message: string }>(`/quotations/${quotationId}/purchase-order`, {}, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: `${res.message} Nomor: ${res.data.number}` });
      queryClient.invalidateQueries({ queryKey: ["rfq", selected?.id, orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  if (mode === "create") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <DashboardHeader
          title="Buat RFQ Baru"
          actions={
            <button onClick={() => setMode("list")} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-white">
              Kembali
            </button>
          }
        />
        {message && <Alert kind={message.kind} text={message.text} />}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate({
              ...form,
              quotation_deadline_at: form.quotation_deadline_at || undefined,
            });
          }}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div>
            <label className="text-sm font-medium text-slate-700">Judul RFQ *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Pengadaan kardus packaging"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Deskripsi kebutuhan</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Batas waktu penawaran</label>
            <input
              type="datetime-local"
              value={form.quotation_deadline_at}
              onChange={(e) => setForm((f) => ({ ...f, quotation_deadline_at: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
          </div>

          <fieldset className="rounded-xl border border-slate-200 p-4">
            <legend className="px-2 text-sm font-semibold text-[#0B1F3A]">Item yang dibutuhkan *</legend>
            {form.items.map((item, i) => (
              <div key={i} className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                <input
                  required
                  placeholder="Nama produk"
                  value={item.product_name}
                  onChange={(e) => setItem(i, { product_name: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                />
                <input
                  required
                  type="number"
                  min="0.0001"
                  step="any"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => setItem(i, { quantity: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                />
                <input
                  placeholder="Satuan"
                  value={item.unit_of_measure}
                  onChange={(e) => setItem(i, { unit_of_measure: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                />
                <input
                  placeholder="Spesifikasi"
                  value={item.specification ?? ""}
                  onChange={(e) => setItem(i, { specification: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                />
                {form.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, j) => j !== i) }))}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    Hapus
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, items: [...f.items, { product_name: "", specification: "", quantity: "1", unit_of_measure: "pcs" }] }))}
              className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              + Tambah item
            </button>
          </fieldset>

          <button
            type="submit"
            disabled={create.isPending}
            className="rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#132c4f] disabled:opacity-50"
          >
            {create.isPending ? "Menyimpan…" : "Simpan RFQ (draft)"}
          </button>
        </form>
      </div>
    );
  }

  if (mode === "detail" && selected) {
    const rfq = detailQuery.data ?? selected;
    const quotations = rfq.quotations ?? [];

    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <DashboardHeader
          title={`RFQ ${rfq.number ?? ""}`}
          actions={
            <button onClick={() => setMode("list")} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-white">
              Kembali
            </button>
          }
        />
        {message && <Alert kind={message.kind} text={message.text} />}

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#0B1F3A]">{rfq.title}</h2>
              <p className="mt-1 text-sm text-slate-500">Batas penawaran: {formatDateTime(rfq.quotation_deadline_at)}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={rfq.status} />
              {rfq.status === "draft" && (
                <button
                  onClick={() => transition.mutate({ id: rfq.id, action: "publish" })}
                  disabled={transition.isPending}
                  className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-amber-300 disabled:opacity-50"
                >
                  Publikasikan
                </button>
              )}
              {rfq.status === "published" && (
                <button
                  onClick={() => transition.mutate({ id: rfq.id, action: "close" })}
                  disabled={transition.isPending}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Tutup
                </button>
              )}
            </div>
          </div>

          {rfq.description && <p className="mt-4 whitespace-pre-line text-sm text-slate-700">{rfq.description}</p>}

          <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">Item</h3>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-2">Produk</th>
                <th className="py-2">Qty</th>
                <th className="py-2">Satuan</th>
                <th className="py-2">Spesifikasi</th>
              </tr>
            </thead>
            <tbody>
              {(rfq.items ?? []).map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="py-2 pr-2 font-medium text-slate-800">{item.product_name}</td>
                  <td className="py-2 pr-2">{item.quantity}</td>
                  <td className="py-2 pr-2">{item.unit_of_measure}</td>
                  <td className="py-2 text-slate-600">{item.specification ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Penawaran Masuk ({quotations.length})
          </h3>
          {quotations.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Belum ada penawaran.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500">
                    <th className="py-2">Total</th>
                    <th className="py-2">Biaya kirim</th>
                    <th className="py-2">Lead time</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {quotations.map((q) => (
                    <tr key={q.id} className="border-t border-slate-100">
                      <td className="py-2 pr-2 font-semibold text-[#0B1F3A]">{formatRupiah(q.total_amount)}</td>
                      <td className="py-2 pr-2">{formatRupiah(q.delivery_cost)}</td>
                      <td className="py-2 pr-2">{q.lead_time_days ? `${q.lead_time_days} hari` : "—"}</td>
                      <td className="py-2 pr-2"><StatusBadge status={q.status} /></td>
                      <td className="py-2">
                        {["published", "closed"].includes(rfq.status) && ["submitted", "revised"].includes(q.status) && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => accept.mutate(q.id)}
                              disabled={accept.isPending}
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Terima
                            </button>
                            <button
                              onClick={() =>
                                api.post(`/quotations/${q.id}/reject`, {}, orgId).then(() => {
                                  queryClient.invalidateQueries({ queryKey: ["rfq", selected.id, orgId] });
                                }).catch((err) => handleError(err, setMessage))
                              }
                              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Tolak
                            </button>
                          </div>
                        )}
                        {q.status === "accepted" && (
                          <button
                            onClick={() => createPo.mutate(q.id)}
                            disabled={createPo.isPending}
                            className="rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132c4f] disabled:opacity-50"
                          >
                            Buat PO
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
      </div>
    );
  }

  // List mode
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <DashboardHeader
        title="RFQ Pembelian"
        actions={
          <button
            onClick={() => setMode("create")}
            className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132c4f]"
          >
            + Buat RFQ
          </button>
        }
      />
      {message && <Alert kind={message.kind} text={message.text} />}

      {rfqsQuery.isLoading ? (
        <Loading />
      ) : (rfqsQuery.data?.length ?? 0) === 0 ? (
        <EmptyState title="Belum ada RFQ" body="Buat RFQ pertama untuk mulai mengundang penawaran supplier." />
      ) : (
        <div className="space-y-3">
          {rfqsQuery.data!.map((rfq) => (
            <button
              key={rfq.id}
              onClick={() => {
                setSelected(rfq);
                setMode("detail");
              }}
              className="w-full rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-400/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-400">{rfq.number ?? rfq.id}</p>
                  <h3 className="font-semibold text-[#0B1F3A]">{rfq.title}</h3>
                </div>
                <StatusBadge status={rfq.status} />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {rfq.items_count ?? "—"} item · {rfq.quotations_count ?? 0} penawaran · dibuat {formatDateTime(rfq.created_at)}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function handleError(err: unknown, setMessage: (m: { kind: "ok" | "err"; text: string }) => void) {
  if (err instanceof ApiError) {
    setMessage({ kind: "err", text: err.message });
  } else {
    setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
  }
}
