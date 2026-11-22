"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { analyzeQuotationsWithAi, fetchAiCapabilities, type AiRfqDraft, type QuotationAnalysis } from "@/lib/ai";
import { AiRfqDraftPanel } from "@/components/ai/AiRfqDraftPanel";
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
  supplier?: { id: string; name: string } | null;
  items?: {
    id: string;
    description: string | null;
    quantity: string;
    unit_price: string;
    line_total: string;
  }[];
}

const emptyForm = {
  title: "",
  description: "",
  quotation_deadline_at: "",
  items: [
    { product_name: "", specification: "", quantity: "1", unit_of_measure: "pcs" },
  ] as RfqItem[],
};

// Buyer RFQ management (FR-6): list, create wizard, publish, close, view quotations.
// Tier 5: "Draft dengan AI" builds the same form from natural language.
export function RfqManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"list" | "create" | "ai-draft" | "detail">("list");
  const [selected, setSelected] = useState<Rfq | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [insights, setInsights] = useState<QuotationAnalysis | null>(null);

  const aiCaps = useQuery({
    queryKey: ["ai-capabilities", orgId],
    queryFn: () => fetchAiCapabilities(orgId),
    staleTime: 60_000,
  });

  function applyAiDraft(draft: AiRfqDraft) {
    setForm({
      title: draft.title,
      description: draft.description ?? "",
      quotation_deadline_at: "",
      items: draft.items.map((item) => ({
        product_name: item.name,
        specification: "",
        quantity: String(item.quantity),
        unit_of_measure: item.unit,
      })),
    });
    setMode("create");
    setMessage({ kind: "ok", text: "Draf AI diterapkan — tinjau dan sesuaikan sebelum menyimpan." });
  }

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
    mutationFn: (payload: {
      title: string;
      description?: string;
      quotation_deadline_at?: string;
      items: RfqItem[];
    }) => api.post<{ data: Rfq; message: string }>("/rfqs", payload, orgId),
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
      api.post<{ data: Rfq; message: string }>(
        `/rfqs/${id}/${action}`,
        { action: action === "close" ? "close" : undefined },
        orgId
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["rfqs", orgId] });
      queryClient.invalidateQueries({ queryKey: ["rfq", selected?.id, orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const detailQuery = useQuery({
    queryKey: ["rfq", selected?.id, orgId],
    queryFn: async () =>
      (await api.get<{ data: Rfq }>(`/rfqs/${selected!.id}`, orgId)).data,
    enabled: mode === "detail" && !!selected,
  });

  const accept = useMutation({
    mutationFn: (quotationId: string) =>
      api.post<{ data: Quotation; message: string }>(
        `/quotations/${quotationId}/accept`,
        {},
        orgId
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["rfq", selected?.id, orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const reject = useMutation({
    mutationFn: (quotationId: string) =>
      api.post<{ message: string }>(`/quotations/${quotationId}/reject`, {}, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["rfq", selected?.id, orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const analyze = useMutation({
    mutationFn: (rfqId: string) => analyzeQuotationsWithAi(orgId, rfqId),
    onSuccess: (res) => {
      setInsights(res.analysis);
      capsQuotaRefetch();
    },
    onError: (err) => handleError(err, setMessage),
  });

  function capsQuotaRefetch() {
    queryClient.invalidateQueries({ queryKey: ["ai-capabilities", orgId] });
  }

  const createPo = useMutation({
    mutationFn: (quotationId: string) =>
      api.post<{ data: { id: string; number: string }; message: string }>(
        `/quotations/${quotationId}/purchase-order`,
        {},
        orgId
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: `${res.message} Nomor: ${res.data.number}` });
      queryClient.invalidateQueries({ queryKey: ["rfq", selected?.id, orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  if (mode === "ai-draft") {
    return <AiRfqDraftPanel orgId={orgId} onApply={applyAiDraft} onBack={() => setMode("list")} />;
  }

  if (mode === "create") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <DashboardHeader
          title="Buat RFQ Baru"
          subtitle="Tentukan item dan batas waktu penawaran. RFQ disimpan sebagai draft sebelum dipublikasikan."
          actions={
            <button
              type="button"
              onClick={() => setMode("list")}
              className={btnSecondary}
            >
              Kembali ke Daftar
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
          className="space-y-5 rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rfq-title"
                className="block text-sm font-semibold text-slate-800"
              >
                Judul RFQ *
              </label>
              <input
                id="rfq-title"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Contoh: Pengadaan kardus packaging"
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor="rfq-deadline"
                className="block text-sm font-semibold text-slate-800"
              >
                Batas waktu penawaran
              </label>
              <input
                id="rfq-deadline"
                type="datetime-local"
                value={form.quotation_deadline_at}
                onChange={(e) =>
                  setForm((f) => ({ ...f, quotation_deadline_at: e.target.value }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="rfq-desc"
              className="block text-sm font-semibold text-slate-800"
            >
              Deskripsi kebutuhan
            </label>
            <textarea
              id="rfq-desc"
              rows={3}
              placeholder="Detail lokasi pengiriman, standar kualitas, atau syarat pembayaran..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={textareaClass}
            />
          </div>

          <fieldset className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4]/60 p-4 sm:p-5">
            <legend className="px-2 text-sm font-bold text-[#0B1F3A]">
              Daftar Item yang Dibutuhkan *
            </legend>
            <div className="mt-2 space-y-3">
              {form.items.map((item, i) => (
                <div
                  key={i}
                  className="grid gap-3 rounded-xl border border-[#E5E2DC] bg-white p-3.5 sm:grid-cols-[2fr_0.8fr_0.9fr_1.4fr_auto] sm:items-end"
                >
                  <div>
                    <label
                      htmlFor={`rfq-item-name-${i}`}
                      className="block text-xs font-semibold text-slate-600"
                    >
                      Nama produk *
                    </label>
                    <input
                      id={`rfq-item-name-${i}`}
                      required
                      placeholder="Nama item"
                      value={item.product_name}
                      onChange={(e) => setItem(i, { product_name: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`rfq-item-qty-${i}`}
                      className="block text-xs font-semibold text-slate-600"
                    >
                      Qty *
                    </label>
                    <input
                      id={`rfq-item-qty-${i}`}
                      required
                      type="number"
                      min="0.0001"
                      step="any"
                      placeholder="1"
                      value={item.quantity}
                      onChange={(e) => setItem(i, { quantity: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`rfq-item-unit-${i}`}
                      className="block text-xs font-semibold text-slate-600"
                    >
                      Satuan
                    </label>
                    <input
                      id={`rfq-item-unit-${i}`}
                      placeholder="pcs"
                      value={item.unit_of_measure}
                      onChange={(e) => setItem(i, { unit_of_measure: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`rfq-item-spec-${i}`}
                      className="block text-xs font-semibold text-slate-600"
                    >
                      Spesifikasi
                    </label>
                    <input
                      id={`rfq-item-spec-${i}`}
                      placeholder="Ukuran / bahan"
                      value={item.specification ?? ""}
                      onChange={(e) => setItem(i, { specification: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  {form.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          items: f.items.filter((_, j) => j !== i),
                        }))
                      }
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  items: [
                    ...f.items,
                    { product_name: "", specification: "", quantity: "1", unit_of_measure: "pcs" },
                  ],
                }))
              }
              className={`${btnSecondary} mt-4`}
            >
              + Tambah Item
            </button>
          </fieldset>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="submit"
              disabled={create.isPending}
              className={btnPrimary}
            >
              {create.isPending ? "Menyimpan..." : "Simpan RFQ (Draft)"}
            </button>
            <button
              type="button"
              onClick={() => setMode("list")}
              className={btnSecondary}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (mode === "detail" && selected) {
    // Audit: kegagalan detail query sebelumnya diam-diam memakai data list
    // basi tanpa retry — tampilkan error state.
    if (detailQuery.isError) {
      return (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <DashboardHeader
            title={`RFQ ${selected.number ?? ""}`}
            subtitle={selected.title}
            actions={
              <button
                type="button"
                onClick={() => setMode("list")}
                className={btnSecondary}
              >
                Kembali ke Daftar
              </button>
            }
          />
          <ErrorState
            title="Gagal memuat detail RFQ"
            body="Pastikan server backend aktif, lalu coba lagi."
            onRetry={() => detailQuery.refetch()}
          />
        </div>
      );
    }

    const rfq = detailQuery.data ?? selected;
    const quotations = rfq.quotations ?? [];

    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <DashboardHeader
          title={`RFQ ${rfq.number ?? ""}`}
          subtitle={rfq.title}
          actions={
            <button
              type="button"
              onClick={() => setMode("list")}
              className={btnSecondary}
            >
              Kembali ke Daftar
            </button>
          }
        />
        {message && <Alert kind={message.kind} text={message.text} />}

        <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-7">
          <div className="flex flex-col gap-4 border-b border-[#F1EFEA] pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold text-[#0B1F3A]">{rfq.title}</h2>
                <StatusBadge status={rfq.status} />
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                Batas penawaran:{" "}
                <span className="font-medium text-slate-800">
                  {formatDateTime(rfq.quotation_deadline_at)}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {rfq.status === "draft" && (
                <button
                  type="button"
                  onClick={() => transition.mutate({ id: rfq.id, action: "publish" })}
                  disabled={transition.isPending}
                  className={btnAccent}
                >
                  Publikasikan RFQ
                </button>
              )}
              {rfq.status === "published" && (
                <button
                  type="button"
                  onClick={() => transition.mutate({ id: rfq.id, action: "close" })}
                  disabled={transition.isPending}
                  className={btnSecondary}
                >
                  Tutup Penawaran
                </button>
              )}
            </div>
          </div>

          {rfq.description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {rfq.description}
            </p>
          )}

          <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-600">
            Item Permintaan
          </h3>
          <div className="mt-2.5 overflow-x-auto rounded-xl border border-[#E5E2DC]">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                  <th className="px-4 py-2.5">Produk</th>
                  <th className="px-4 py-2.5">Qty</th>
                  <th className="px-4 py-2.5">Satuan</th>
                  <th className="px-4 py-2.5">Spesifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {(rfq.items ?? []).map((item) => (
                  <tr key={item.id ?? item.product_name}>
                    <td className="px-4 py-3 font-semibold text-[#0B1F3A]">
                      {item.product_name}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.unit_of_measure}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.specification ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Penawaran Masuk ({quotations.length})
            </h3>
            {aiCaps.data?.features.quotation_comparison.enabled && quotations.length >= 2 && (
              <button
                type="button"
                onClick={() => analyze.mutate(rfq.id)}
                disabled={analyze.isPending}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
              >
                {analyze.isPending ? "Menganalisis..." : "✨ Analisis dengan AI"}
              </button>
            )}
          </div>
          {quotations.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              Belum ada penawaran dari supplier untuk RFQ ini.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-[#E5E2DC]">
              <table className="w-full min-w-[700px] text-sm">
                <thead>
                  <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Total Penawaran</th>
                    <th className="px-4 py-3">Biaya Kirim</th>
                    <th className="px-4 py-3">Lead Time</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA]">
                  {quotations.map((q) => (
                    <tr key={q.id}>
                      <td className="px-4 py-3.5 font-medium text-[#0B1F3A]">
                        {q.supplier?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-[#0B1F3A] tabular-nums">
                        {formatRupiah(q.total_amount)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-700 tabular-nums">
                        {formatRupiah(q.delivery_cost)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {q.lead_time_days ? `${q.lead_time_days} hari` : "-"}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {["published", "closed"].includes(rfq.status) &&
                          ["submitted", "revised"].includes(q.status) && (
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  // H14 (audit): accepting is final in the
                                  // state machine — require confirmation.
                                  if (
                                    window.confirm(
                                      `Terima penawaran dari ${
                                        q.supplier?.name ?? "supplier ini"
                                      } sebesar ${formatRupiah(q.total_amount)}? RFQ akan di-award.`
                                    )
                                  ) {
                                    accept.mutate(q.id);
                                  }
                                }}
                                disabled={accept.isPending}
                                className="inline-flex min-h-[36px] items-center rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                              >
                                Terima
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  // Audit: reject juga final di state machine —
                                  // konfirmasi + pending gating seperti Terima.
                                  if (
                                    window.confirm(
                                      `Tolak penawaran dari ${
                                        q.supplier?.name ?? "supplier ini"
                                      }? Penawaran tidak dapat diajukan ulang.`
                                    )
                                  ) {
                                    reject.mutate(q.id);
                                  }
                                }}
                                disabled={reject.isPending}
                                className="inline-flex min-h-[36px] items-center rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                              >
                                {reject.isPending ? "Memproses..." : "Tolak"}
                              </button>
                            </div>
                          )}
                        {q.status === "accepted" && (
                          <button
                            type="button"
                            onClick={() => createPo.mutate(q.id)}
                            disabled={createPo.isPending}
                            className="inline-flex min-h-[36px] items-center rounded-lg bg-[#0B1F3A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#132C4F] disabled:opacity-50"
                          >
                            Terbitkan PO
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {insights && (
          <section
            aria-label="Analisis penawaran AI"
            className="mt-4 rounded-2xl border border-amber-300 bg-amber-50/60 p-6 sm:p-7"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Analisis Penawaran AI ({insights.insights.length} penawaran dibandingkan)
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{insights.summary}</p>
            <ul className="mt-4 space-y-3">
              {insights.insights.map((insight) => (
                <li
                  key={insight.supplier}
                  className="rounded-xl border border-[#E5E2DC] bg-white p-4 text-sm"
                >
                  <p className="font-bold text-[#0B1F3A]">{insight.supplier}</p>
                  <p className="mt-1.5 text-emerald-800">
                    <span className="font-semibold">Keunggulan: </span>
                    {insight.highlights}
                  </p>
                  <p className="mt-1 text-slate-700">
                    <span className="font-semibold">Perlu dicermati: </span>
                    {insight.concerns}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-relaxed text-slate-700">
              <span className="font-semibold">Pertimbangan: </span>
              {insights.recommendation}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Analisis AI bersifat membantu pertimbangan berdasarkan angka penawaran —
              keputusan akhir tetap Anda sebagai buyer.
            </p>
          </section>
        )}
      </div>
    );
  }

  // List mode
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="RFQ Pembelian"
        subtitle="Kelola permintaan penawaran ke supplier dan tinjau quotation yang masuk."
        actions={
          <div className="flex flex-wrap gap-2">
            {aiCaps.data?.features.rfq_draft.enabled && (
              <button
                type="button"
                onClick={() => setMode("ai-draft")}
                className={btnAccent}
              >
                ✨ Draft dengan AI
              </button>
            )}
            <button
              type="button"
              onClick={() => setMode("create")}
              className={btnPrimary}
            >
              + Buat RFQ Baru
            </button>
          </div>
        }
      />
      {message && <Alert kind={message.kind} text={message.text} />}

      {rfqsQuery.isLoading ? (
        <Loading label="Memuat daftar RFQ..." />
      ) : rfqsQuery.isError ? (
        <ErrorState
          title="Gagal memuat daftar RFQ"
          onRetry={() => rfqsQuery.refetch()}
        />
      ) : (rfqsQuery.data?.length ?? 0) === 0 ? (
        <EmptyState
          showIllustration
          title="Belum ada RFQ"
          body="Buat RFQ pertama untuk mulai mengundang penawaran dari supplier di jaringan JAWARA."
          action={
            <button
              type="button"
              onClick={() => setMode("create")}
              className={btnPrimary}
            >
              + Buat RFQ Pertama
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {rfqsQuery.data!.map((rfq) => (
            <button
              key={rfq.id}
              type="button"
              onClick={() => {
                setSelected(rfq);
                setInsights(null);
                setMode("detail");
              }}
              className="group w-full rounded-xl border border-[#E5E2DC] bg-white p-5 text-left transition hover:border-[#0B1F3A]/40 hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-slate-600">
                    {rfq.number ?? rfq.id}
                  </p>
                  {/* Audit a11y: heading (h2) tidak valid di dalam <button> —
                      pakai span dengan gaya sama. */}
                  <span className="mt-1 block text-base font-bold text-[#0B1F3A] transition group-hover:text-[#B45309]">
                    {rfq.title}
                  </span>
                </div>
                <StatusBadge status={rfq.status} />
              </div>
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-600">
                <span>{rfq.items_count ?? "-"} item</span>
                <span aria-hidden="true">·</span>
                <span>{rfq.quotations_count ?? 0} penawaran masuk</span>
                <span aria-hidden="true">·</span>
                <span>Dibuat {formatDateTime(rfq.created_at)}</span>
              </p>
            </button>
          ))}
        </div>
      )}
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
