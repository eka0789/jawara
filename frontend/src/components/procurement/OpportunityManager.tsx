"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  Alert,
  btnAccent,
  btnPrimary,
  btnSecondary,
  DashboardHeader,
  EmptyState,
  ErrorState,
  inputClass,
  Loading,
  StatusBadge,
  textareaClass,
} from "@/components/ui";

interface OpenRfq {
  id: string;
  title: string;
  description: string | null;
  quotation_deadline_at: string | null;
  buyer?: { id: string; name: string } | null;
  items: {
    id: string;
    product_name: string;
    quantity: string;
    unit_of_measure: string;
    specification: string | null;
  }[];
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
  items?: {
    id: string;
    description: string | null;
    quantity: string;
    unit_of_measure: string;
    unit_price: string;
    line_total: string;
  }[];
}

// Supplier view (FR-6): open RFQs + quotation submission.
export function OpportunityManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [responding, setResponding] = useState<OpenRfq | null>(null);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    delivery_cost: "0",
    lead_time_days: "7",
    valid_until: "",
    terms: "",
  });
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const opportunities = useQuery({
    queryKey: ["opportunities", orgId],
    queryFn: async () =>
      (await api.get<{ data: OpenRfq[] }>("/opportunities", orgId)).data,
  });

  const myQuotations = useQuery({
    queryKey: ["quotations", orgId],
    queryFn: async () =>
      (await api.get<{ data: Quotation[] }>("/quotations", orgId)).data,
  });

  const submit = useMutation({
    mutationFn: ({ rfqId, payload }: { rfqId: string; payload: unknown }) =>
      api.post<{ data: Quotation; message: string }>(
        `/rfqs/${rfqId}/quotations`,
        payload,
        orgId
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setResponding(null);
      setPrices({});
      queryClient.invalidateQueries({ queryKey: ["quotations", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const withdraw = useMutation({
    mutationFn: (id: string) =>
      api.post<{ message: string }>(`/quotations/${id}/withdraw`, {}, orgId),
    onSuccess: () => {
      setMessage({ kind: "ok", text: "Penawaran berhasil ditarik." });
      queryClient.invalidateQueries({ queryKey: ["quotations", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  function submitQuotation() {
    if (!responding) return;
    const items = responding.items
      .map((item) => ({
        rfq_item_id: item.id,
        unit_price: prices[item.id] ?? "",
        description: null,
      }))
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
        // C6: unique per attempt so revisions actually apply. crypto.randomUUID
        // hanya ada di secure context — fallback untuk HTTP non-localhost.
        idempotency_key:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`,
      },
    });
  }

  if (responding) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <DashboardHeader
          title={`Kirim Penawaran: ${responding.title}`}
          subtitle={`Peminta: ${responding.buyer?.name ?? "-"} · Batas waktu: ${formatDateTime(responding.quotation_deadline_at)}`}
          actions={
            <button
              type="button"
              onClick={() => setResponding(null)}
              className={btnSecondary}
            >
              Kembali
            </button>
          }
        />
        {message && <Alert kind={message.kind} text={message.text} />}

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
          {responding.description && (
            <p className="mb-5 whitespace-pre-line rounded-xl bg-[#F8F7F4] p-4 text-sm leading-relaxed text-slate-700">
              {responding.description}
            </p>
          )}

          <div className="overflow-x-auto rounded-xl border border-[#E5E2DC]">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Produk & Spesifikasi</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Harga Satuan (IDR) *</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {responding.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#0B1F3A]">
                        {item.product_name}
                      </p>
                      {item.specification && (
                        <p className="mt-0.5 text-xs text-slate-600">
                          {item.specification}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-700 tabular-nums">
                      {item.quantity} {item.unit_of_measure}
                    </td>
                    <td className="px-4 py-3.5">
                      <label htmlFor={`price-${item.id}`} className="sr-only">
                        Harga satuan untuk {item.product_name}
                      </label>
                      <input
                        id={`price-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={prices[item.id] ?? ""}
                        onChange={(e) =>
                          setPrices((p) => ({ ...p, [item.id]: e.target.value }))
                        }
                        placeholder="0"
                        className="min-h-[44px] w-44 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="quote-delivery"
                className="block text-sm font-semibold text-slate-800"
              >
                Biaya kirim (IDR)
              </label>
              <input
                id="quote-delivery"
                type="number"
                min="0"
                value={form.delivery_cost}
                onChange={(e) =>
                  setForm((f) => ({ ...f, delivery_cost: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor="quote-lead"
                className="block text-sm font-semibold text-slate-800"
              >
                Estimasi kirim (hari)
              </label>
              <input
                id="quote-lead"
                type="number"
                min="0"
                value={form.lead_time_days}
                onChange={(e) =>
                  setForm((f) => ({ ...f, lead_time_days: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor="quote-valid"
                className="block text-sm font-semibold text-slate-800"
              >
                Berlaku sampai
              </label>
              <input
                id="quote-valid"
                type="date"
                value={form.valid_until}
                onChange={(e) =>
                  setForm((f) => ({ ...f, valid_until: e.target.value }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="quote-terms"
              className="block text-sm font-semibold text-slate-800"
            >
              Syarat & ketentuan penawaran
            </label>
            <textarea
              id="quote-terms"
              rows={2}
              placeholder="Contoh: Pembayaran termin 14 hari setelah barang diterima"
              value={form.terms}
              onChange={(e) => setForm((f) => ({ ...f, terms: e.target.value }))}
              className={textareaClass}
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={submitQuotation}
              disabled={submit.isPending}
              className={btnPrimary}
            >
              {submit.isPending ? "Mengirim penawaran..." : "Kirim Penawaran"}
            </button>
            <button
              type="button"
              onClick={() => setResponding(null)}
              className={btnSecondary}
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Peluang Penjualan & Penawaran"
        subtitle="Tinjau RFQ terbuka dari pembeli B2B dan pantau status penawaran yang telah Anda kirim."
      />
      {message && <Alert kind={message.kind} text={message.text} />}

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
          RFQ Terbuka
        </h2>
        <div className="mt-3">
          {opportunities.isLoading ? (
            <Loading label="Memuat peluang RFQ..." />
          ) : opportunities.isError ? (
            <ErrorState
              title="Gagal memuat peluang penjualan"
              onRetry={() => opportunities.refetch()}
            />
          ) : (opportunities.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="Belum ada RFQ terbuka"
              body="Permintaan penawaran baru yang sesuai dengan kategori usaha Anda akan muncul di sini."
            />
          ) : (
            <div className="space-y-4">
              {opportunities.data!.map((rfq) => (
                <div
                  key={rfq.id}
                  className="rounded-xl border border-[#E5E2DC] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-base font-bold text-[#0B1F3A]">
                        {rfq.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        {rfq.buyer?.name ?? "Pembeli"} · Batas penawaran{" "}
                        {formatDateTime(rfq.quotation_deadline_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setResponding(rfq);
                        setPrices({});
                      }}
                      className={btnAccent}
                    >
                      Kirim Penawaran
                    </button>
                  </div>

                  <ul className="mt-4 space-y-1.5 border-t border-[#F1EFEA] pt-3 text-sm text-slate-700">
                    {rfq.items.map((item) => (
                      <li key={item.id}>
                        <span className="font-semibold text-[#0B1F3A]">
                          {item.product_name}
                        </span>
                        : {item.quantity} {item.unit_of_measure}
                        {item.specification && (
                          <span className="text-slate-600">
                            {" "}
                            ({item.specification})
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
          Penawaran Saya
        </h2>
        <div className="mt-3">
          {myQuotations.isLoading ? (
            <Loading label="Memuat penawaran Anda..." />
          ) : myQuotations.isError ? (
            <ErrorState
              title="Gagal memuat penawaran"
              onRetry={() => myQuotations.refetch()}
            />
          ) : (myQuotations.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="Belum ada penawaran terkirim"
              body="Penawaran yang Anda kirimkan untuk RFQ terbuka akan tercatat di sini."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">RFQ</th>
                    <th className="px-4 py-3">Total Penawaran</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Dikirim</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA]">
                  {myQuotations.data!.map((q) => (
                    <tr key={q.id} className="transition hover:bg-[#F8F7F4]/60">
                      <td className="px-4 py-3.5 font-semibold text-[#0B1F3A]">
                        {q.rfq?.title ?? q.rfq_id}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-800 tabular-nums">
                        {formatRupiah(q.total_amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatDateTime(q.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {["submitted", "revised"].includes(q.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              // Audit: withdraw final di state machine — konfirmasi dulu.
                              if (window.confirm("Tarik penawaran ini? Penawaran tidak dapat diajukan ulang untuk RFQ yang sama.")) {
                                withdraw.mutate(q.id);
                              }
                            }}
                            disabled={withdraw.isPending}
                            className="inline-flex min-h-[36px] items-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                          >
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
      </section>
    </div>
  );
}

function handleError(
  err: unknown,
  setMessage: (m: { kind: "ok" | "err"; text: string }) => void
) {
  if (err instanceof ApiError) {
    // 422 validation: field errors berisi detail per field yang hilang bila
    // hanya message banner ditampilkan.
    const fieldMessages = err.errors
      ? Object.values(err.errors).flat().join(" ")
      : "";
    setMessage({
      kind: "err",
      text: fieldMessages ? err.message + " " + fieldMessages : err.message,
    });
  } else {
    setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
  }
}
