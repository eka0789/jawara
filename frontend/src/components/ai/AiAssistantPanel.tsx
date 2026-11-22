"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { btnPrimary, inputClass } from "@/components/ui";
import { ApiError } from "@/lib/api";
import {
  chatWithAssistant,
  fetchAiCapabilities,
  type AiChatTurn,
  type AiReference,
} from "@/lib/ai";

interface ChatMessage extends AiChatTurn {
  references?: AiReference[];
}

function ReferenceChips({ references }: { references: AiReference[] }) {
  if (references.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {references.map((ref) => (
        <Link
          key={`${ref.type}-${ref.slug}`}
          href={ref.type === "product" ? `/products/${ref.slug}` : `/directory/${ref.slug}`}
          className="inline-flex min-h-[32px] items-center rounded-full border border-[#E5E2DC] bg-white px-3 py-1 text-xs font-semibold text-[#B45309] transition hover:border-amber-400 hover:bg-amber-50"
        >
          {ref.type === "product" ? "🛍" : "🏢"} {ref.title}
        </Link>
      ))}
    </div>
  );
}

// Tier 5 (JAWARA Pintar): dashboard assistant chat, grounded on public
// platform data by the backend. History is client-side (max 10 turns sent).
export function AiAssistantPanel({ orgId }: { orgId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const caps = useQuery({
    queryKey: ["ai-capabilities", orgId],
    queryFn: () => fetchAiCapabilities(orgId),
    staleTime: 60_000,
  });

  const send = useMutation({
    mutationFn: ({ message, history }: { message: string; history: AiChatTurn[] }) =>
      chatWithAssistant(orgId, message, history),
    onSuccess: (res) => {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: res.reply, references: res.references },
      ]);
      // Quota is consumed per generation — refresh the remaining counter.
      caps.refetch();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Tidak dapat terhubung ke server.");
    },
  });

  if (caps.isLoading) {
    return (
      <div className="jawara-card rounded-2xl p-6">
        <p className="text-sm text-slate-600" role="status">
          Memuat status asisten AI...
        </p>
      </div>
    );
  }

  if (caps.isError || !caps.data?.features.assistant) {
    return (
      <div className="jawara-card rounded-2xl p-6">
        <p className="text-sm text-slate-700">
          Tidak dapat memuat status asisten AI. Pastikan server backend aktif, lalu coba lagi.
        </p>
        <button
          type="button"
          onClick={() => caps.refetch()}
          className={`${btnPrimary} mt-4`}
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const assistant = caps.data.features.assistant;

  if (!assistant.enabled) {
    // Provider aktif tapi kuota plan 0 → fitur dimatikan oleh plan: tawarkan upgrade.
    if (caps.data.enabled) {
      return (
        <div className="jawara-card rounded-2xl border-amber-300 p-6" role="note">
          <h2 className="text-base font-bold text-[#0B1F3A]">Asisten AI belum termasuk plan Anda</h2>
          <p className="mt-2 text-sm text-slate-600">
            Kuota AI pada plan organisasi Anda saat ini adalah 0. Tingkatkan langganan
            untuk mengaktifkan Asisten JAWARA dan fitur AI lainnya.
          </p>
          <Link
            href={`/dashboard/org/${orgId}/billing`}
            className={`${btnPrimary} mt-4`}
          >
            Lihat Plan Langganan
          </Link>
        </div>
      );
    }

    return (
      <div className="jawara-card rounded-2xl p-6" role="note">
        <h2 className="text-base font-bold text-[#0B1F3A]">Asisten AI belum aktif</h2>
        <p className="mt-2 text-sm text-slate-600">
          Fitur asisten AI belum diaktifkan pada platform ini. Anda tetap dapat mencari
          produk dan pemasok melalui halaman{" "}
          <Link href="/directory" className="font-semibold text-[#B45309] hover:underline">
            Direktori Publik
          </Link>{" "}
          dan katalog.
        </p>
      </div>
    );
  }

  const quotaLabel = `Sisa ${assistant.remaining_today}/${assistant.daily_limit} hari ini`;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message || send.isPending) return;

    setError(null);
    setMessages((m) => [...m, { role: "user", content: message }]);
    setInput("");
    send.mutate({
      message,
      history: messages.slice(-10).map(({ role, content }) => ({ role, content })),
    });
  }

  return (
    <div className="jawara-card flex flex-col rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] pb-4">
        <div>
          <h2 className="text-base font-bold text-[#0B1F3A]">Asisten JAWARA</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Tanya cara kerja platform, cari produk & pemasok, atau minta tips pengadaan.
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-[#F1EFEA] px-2.5 py-1 text-xs font-semibold text-slate-700">
          {quotaLabel}
        </span>
      </div>

      <div
        aria-label="Percakapan dengan asisten"
        aria-live="polite"
        className="mt-4 flex min-h-[320px] flex-col gap-3"
      >
        {messages.length === 0 && (
          <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4]/70 p-4 text-sm text-slate-600">
            <p className="font-semibold text-[#0B1F3A]">Halo! Saya Asisten JAWARA 👋</p>
            <p className="mt-1.5">
              Contoh: <span className="italic">&quot;Tolong cari katering untuk rapat kantor&quot;</span>{" "}
              atau{" "}
              <span className="italic">&quot;Bagaimana cara membuat RFQ?&quot;</span>
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              msg.role === "user"
                ? "self-end rounded-br-sm bg-[#0B1F3A] text-white"
                : "self-start rounded-bl-sm border border-[#E5E2DC] bg-white text-slate-800"
            }`}
          >
            <p className="whitespace-pre-line">{msg.content}</p>
            {msg.role === "assistant" && msg.references && (
              <ReferenceChips references={msg.references} />
            )}
          </div>
        ))}

        {send.isPending && (
          <div
            role="status"
            className="self-start rounded-2xl rounded-bl-sm border border-[#E5E2DC] bg-white px-4 py-2.5 text-sm text-slate-500"
          >
            Sedang menyiapkan jawaban...
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="assistant-input" className="sr-only">
          Pesan untuk asisten
        </label>
        <input
          id="assistant-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tulis pertanyaan atau kebutuhan Anda..."
          maxLength={2000}
          className={`${inputClass} mt-0 flex-1`}
        />
        <button
          type="submit"
          disabled={send.isPending || input.trim() === ""}
          className={btnPrimary}
        >
          {send.isPending ? "Mengirim..." : "Kirim"}
        </button>
      </form>
    </div>
  );
}
