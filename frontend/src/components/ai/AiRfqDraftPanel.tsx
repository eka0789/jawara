"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { btnAccent, btnSecondary, textareaClass } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { draftRfqWithAi, fetchAiCapabilities, type AiRfqDraft } from "@/lib/ai";

// Tier 5 (JAWARA Pintar): RFQ drafting from natural language. The AI output
// is only a draft — it becomes an RFQ solely through onApply, which hands it
// to the regular create form the user reviews and saves themselves.
export function AiRfqDraftPanel({
  orgId,
  onApply,
  onBack,
}: {
  orgId: string;
  onApply: (draft: AiRfqDraft) => void;
  onBack: () => void;
}) {
  const [description, setDescription] = useState("");
  const [draft, setDraft] = useState<AiRfqDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const caps = useQuery({
    queryKey: ["ai-capabilities", orgId],
    queryFn: () => fetchAiCapabilities(orgId),
    staleTime: 60_000,
  });

  const draftMutation = useMutation({
    mutationFn: (text: string) => draftRfqWithAi(orgId, text),
    onSuccess: (res) => {
      setError(null);
      setDraft(res);
      caps.refetch();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Tidak dapat terhubung ke server.");
    },
  });

  const remaining = caps.data?.features.rfq_draft;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="jawara-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1EFEA] pb-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A]">
              Draft RFQ dengan AI
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Jelaskan kebutuhan pengadaan dengan bahasa sehari-hari — AI menyusun
              draf yang bisa Anda tinjau dan sesuaikan sebelum disimpan.
            </p>
          </div>
          {remaining?.enabled && (
            <span className="shrink-0 rounded-md bg-[#F1EFEA] px-2.5 py-1 text-xs font-semibold text-slate-700">
              Sisa {remaining.remaining_today}/{remaining.daily_limit} hari ini
            </span>
          )}
        </div>

        {!draft ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (description.trim()) draftMutation.mutate(description.trim());
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="ai-rfq-desc"
                className="block text-sm font-semibold text-slate-800"
              >
                Jelaskan kebutuhan Anda *
              </label>
              <textarea
                id="ai-rfq-desc"
                rows={6}
                required
                maxLength={2000}
                placeholder="Contoh: Saya butuh 40 nasi box untuk rapat bulanan di kantor Jakarta Selatan minggu depan, menu ayam atau ikan, ada sayur dan buah."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={textareaClass}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Sertakan jumlah, jenis barang/jasa, dan lokasi pengiriman bila ada.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="submit"
                disabled={draftMutation.isPending || description.trim() === ""}
                className={btnAccent}
              >
                {draftMutation.isPending ? "Menyusun draf..." : "✨ Buat Draf RFQ"}
              </button>
              <button type="button" onClick={onBack} className={btnSecondary}>
                Batal
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4]/60 p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Hasil draf AI — tinjau sebelum digunakan
              </p>
              <h2 className="mt-2 text-lg font-bold text-[#0B1F3A]">{draft.title}</h2>
              {draft.description && (
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                  {draft.description}
                </p>
              )}
              {draft.category_suggestion && (
                <p className="mt-2 text-xs text-slate-600">
                  Saran kategori: <span className="font-semibold">{draft.category_suggestion}</span>
                </p>
              )}
              <ul className="mt-3 space-y-1.5">
                {draft.items.map((item, i) => (
                  <li
                    key={i}
                    className="flex flex-wrap items-baseline gap-2 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-sm"
                  >
                    <span className="font-semibold text-[#0B1F3A]">{item.name}</span>
                    <span className="font-mono text-slate-700">
                      {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={() => onApply(draft)} className={btnAccent}>
                Gunakan Draf Ini
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className={btnSecondary}
                disabled={draftMutation.isPending}
              >
                Buat Ulang
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
