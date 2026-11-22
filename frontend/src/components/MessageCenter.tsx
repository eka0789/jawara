"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { API_URL, api, ApiError, xsrfHeaders } from "@/lib/api";
import { getEcho } from "@/lib/echo";
import { formatDateTime } from "@/lib/format";
import {
  Alert,
  btnPrimary,
  btnSecondary,
  DashboardHeader,
  EmptyState,
  ErrorState,
  Loading,
} from "@/components/ui";

interface Conversation {
  id: string;
  counterpart: { id: string; name: string; slug: string } | null;
  side: string;
  last_message_at: string | null;
  unread_count: number;
}

interface Message {
  id: string;
  body: string;
  created_at: string;
  sender: { id: string; name: string };
  attachments: { id: string; original_name: string; path: string }[];
}

// Message center (FR-7): conversation list + thread view + send.
export function MessageCenter({
  orgId,
  conversationId,
}: {
  orgId: string;
  conversationId?: string;
}) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const conversations = useQuery({
    queryKey: ["conversations", orgId],
    queryFn: async () =>
      (await api.get<{ data: Conversation[] }>("/conversations", orgId)).data,
  });

  const thread = useQuery({
    queryKey: ["messages", conversationId, orgId],
    queryFn: async () =>
      (
        await api.get<{ data: Message[] }>(
          `/conversations/${conversationId}/messages`,
          orgId
        )
      ).data,
    enabled: !!conversationId,
  });

  const send = useMutation({
    // FR-7 gap closure: dukung lampiran (multipart) — backend sudah terima
    // `attachment` sejak awal, UI-nya yang tidak pernah ada.
    mutationFn: async (payload: { body: string; attachment?: File | null }) => {
      if (payload.attachment) {
        const formData = new FormData();
        formData.append("body", payload.body);
        formData.append("attachment", payload.attachment);

        return fetch(`${API_URL}/api/v1/conversations/${conversationId}/messages`, {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-Organization-Id": orgId,
            ...(await xsrfHeaders()),
          },
          body: formData,
        }).then(async (res) => {
          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new ApiError(res.status, data?.message ?? "Gagal mengirim pesan.", data?.errors);
          }
          return data as { message: string };
        });
      }

      return api.post<{ message: string }>(
        `/conversations/${conversationId}/messages`,
        { body: payload.body },
        orgId
      );
    },
    onSuccess: () => {
      setBody("");
      setAttachment(null);
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId, orgId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const markRead = useMutation({
    mutationFn: () => api.post(`/conversations/${conversationId}/read`, {}, orgId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["conversations", orgId] }),
    onError: (err) => handleError(err, setMessage),
  });

  // Tier 4 realtime: pesan masuk tampil seketika via Reverb private channel.
  // Degrade senyap ke fetch manual bila websocket tidak dikonfigurasi.
  const threadRef = useRef(conversationId);
  useEffect(() => {
    threadRef.current = conversationId;
  }, [conversationId]);
  useEffect(() => {
    const echo = getEcho();
    if (!echo || !conversationId) return;

    const channel = echo.private(`conversation.${conversationId}`).listen(
      "MessageSent",
      () => {
        queryClient.invalidateQueries({
          queryKey: ["messages", threadRef.current, orgId],
        });
        queryClient.invalidateQueries({ queryKey: ["conversations", orgId] });
      },
    );

    return () => {
      echo.leave(`conversation.${conversationId}`);
    };
  }, [conversationId, orgId, queryClient]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Pesan"
        subtitle="Komunikasi langsung antara pembeli dan supplier organisasi Anda."
        actions={
          <Link href="/dashboard" className={btnSecondary}>
            Kembali ke Dashboard
          </Link>
        }
      />
      {message && <Alert kind={message.kind} text={message.text} />}

      {conversationId ? (
        <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white">
          <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#F8F7F4] px-5 py-3.5">
            <Link
              href="/dashboard/messages"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-[#B45309] hover:text-[#92400E]"
            >
              ← Semua percakapan
            </Link>
          </div>

          <div className="max-h-[26rem] space-y-4 overflow-y-auto p-5">
            {thread.isLoading ? (
              <Loading label="Memuat percakapan..." />
            ) : thread.isError ? (
              <ErrorState
                title="Gagal memuat pesan"
                onRetry={() => thread.refetch()}
              />
            ) : (thread.data?.length ?? 0) === 0 ? (
              <p className="py-6 text-center text-sm text-slate-600">
                Belum ada pesan dalam percakapan ini.
              </p>
            ) : (
              thread.data?.map((m) => (
                <div key={m.id} className="flex flex-col">
                  <p className="text-xs font-medium text-slate-600">
                    <span className="font-semibold text-[#0B1F3A]">
                      {m.sender.name}
                    </span>{" "}
                    · {formatDateTime(m.created_at)}
                  </p>
                  <div className="mt-1.5 max-w-xl rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-4 py-3 text-sm leading-relaxed text-slate-800">
                    <p className="whitespace-pre-line">{m.body}</p>
                    {m.attachments?.map((a) => (
                      // Audit: lampiran sebelumnya hanya nama + ikon tanpa
                      // tautan — penerima tidak bisa mengunduh berkas.
                      <a
                        key={a.id}
                        href={`${API_URL}/api/v1/conversations/${conversationId}/attachments/${a.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] underline-offset-2 hover:underline"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          className="h-3.5 w-3.5 shrink-0"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M11.5 5.5l-4.95 4.95a1.75 1.75 0 01-2.48-2.48l5.3-5.3a2.75 2.75 0 013.89 3.89l-5.3 5.3a3.75 3.75 0 01-5.3-5.3L7.5 1.75"
                          />
                        </svg>
                        <span>{a.original_name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (body.trim()) {
                send.mutate({ body, attachment });
                markRead.mutate();
              }
            }}
            className="flex flex-col gap-2.5 border-t border-[#E5E2DC] bg-white p-4 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
              <label htmlFor="chat-body" className="sr-only">
                Tulis pesan
              </label>
              <input
                id="chat-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Tulis pesan untuk mitra bisnis Anda..."
                className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25"
              />
              <label
                htmlFor="chat-attachment"
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-[#F8F7F4]"
              >
                📎 Lampir
              </label>
              <input
                id="chat-attachment"
                type="file"
                className="sr-only"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"
                onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
              />
            </div>
            {attachment && (
              <p className="max-w-full truncate rounded-lg bg-[#F1EFEA] px-3 py-1.5 text-xs font-semibold text-[#0B1F3A]">
                {attachment.name} ({Math.round(attachment.size / 1024)} KB){" "}
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="font-bold text-red-700 hover:underline"
                  aria-label={`Hapus lampiran ${attachment.name}`}
                >
                  ×
                </button>
              </p>
            )}
            <button
              type="submit"
              disabled={send.isPending || !body.trim()}
              className={btnPrimary}
            >
              {send.isPending ? "Mengirim..." : "Kirim"}
            </button>
          </form>
        </div>
      ) : conversations.isLoading ? (
        <Loading label="Memuat daftar percakapan..." />
      ) : conversations.isError ? (
        <ErrorState
          title="Gagal memuat percakapan"
          onRetry={() => conversations.refetch()}
        />
      ) : (conversations.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="Belum ada percakapan"
          body="Percakapan dengan buyer atau supplier dimulai dari halaman profil perusahaan atau detail RFQ."
        />
      ) : (
        <div className="space-y-2.5">
          {conversations.data!.map((c) => (
            <Link
              key={c.id}
              href={`/dashboard/messages/${c.id}`}
              onClick={() => c.unread_count > 0 && markRead.mutate()}
              className="flex items-center justify-between gap-4 rounded-xl border border-[#E5E2DC] bg-white p-4 transition hover:border-[#0B1F3A]/40 hover:shadow-sm sm:p-5"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-[#0B1F3A]">
                  {c.counterpart?.name ?? "-"}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  {c.side === "buyer"
                    ? "Anda sebagai pembeli"
                    : "Anda sebagai supplier"}{" "}
                  · {formatDateTime(c.last_message_at)}
                </p>
              </div>
              {c.unread_count > 0 && (
                <span className="shrink-0 rounded-md bg-[#F59E0B] px-2.5 py-1 font-mono text-xs font-bold text-[#0B1F3A] tabular-nums">
                  {c.unread_count} baru
                </span>
              )}
            </Link>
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
