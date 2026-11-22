"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { api, API_URL, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import {
  Alert,
  btnSecondary,
  DashboardHeader,
  EmptyState,
  ErrorState,
  Loading,
  StatusBadge,
} from "@/components/ui";

interface Verification {
  id: string;
  status: string;
  document_type: string | null;
  document_path: string;
  notes: string | null;
  created_at: string;
  organization?: { id: string; name: string } | null;
  business_profile?: { display_name: string; slug: string } | null;
  submitter?: { id: string; name: string; email: string } | null;
}

// Platform moderation portal (FR-8, spec Phase 08). Access gated by
// platform.role middleware server-side; UI hides non-staff via /auth/me.
export function AdminPortal() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [tab, setTab] = useState<"verifications" | "organizations" | "audit">("verifications");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const me = useQuery({
    queryKey: ["me-admin"],
    queryFn: async () =>
      (
        await api.get<{
          data: { organizations: { id: string; name: string; role: string | null }[] };
        }>("/auth/me")
      ).data,
  });

  const overview = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () =>
      (await api.get<{ data: Record<string, number> }>("/admin/overview")).data,
  });

  const verifications = useQuery({
    queryKey: ["admin-verifications"],
    queryFn: async () =>
      (
        await api.get<{ data: Verification[] }>(
          "/admin/verifications?status=pending"
        )
      ).data,
  });

  const audit = useQuery({
    queryKey: ["admin-audit"],
    queryFn: async () =>
      (
        await api.get<{
          data: { id: string; action: string; created_at: string; actor?: { name: string } }[];
        }>("/admin/audit-logs")
      ).data,
  });

  const review = useMutation({
    mutationFn: ({
      id,
      action,
      notes,
    }: {
      id: string;
      action: string;
      notes?: string;
    }) =>
      api.post<{ message: string }>(
        `/admin/verifications/${id}/review`,
        { action, notes },
        orgIdOf(me.data)
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["admin-verifications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const isStaff = me.data?.organizations.some(
    (o) => o.role === "super-admin" || o.role === "moderator"
  );

  if (me.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Loading label="Memeriksa akses moderator..." />
      </div>
    );
  }

  if (me.isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <ErrorState
          title="Gagal memuat Portal Admin"
          onRetry={() => me.refetch()}
        />
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10">
          <h1 className="text-xl font-bold text-[#0B1F3A]">Akses ditolak</h1>
          <p className="mt-2 text-sm text-slate-600">
            Portal ini khusus moderator dan administrator platform JAWARA.
          </p>
          <Link href="/dashboard" className={`${btnSecondary} mt-5`}>
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Portal Admin JAWARA"
        subtitle="Moderasi verifikasi legal organisasi, manajemen status akun, dan jejak audit sistem."
        actions={
          <Link href="/dashboard" className={btnSecondary}>
            Dashboard
          </Link>
        }
      />

      {message && <Alert kind={message.kind} text={message.text} />}

      {overview.data && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Object.entries(overview.data)
            .slice(0, 8)
            .map(([key, value]) => (
              <div
                key={key}
                className="rounded-xl border border-[#E5E2DC] bg-white p-4 sm:p-5"
              >
                <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                  {value}
                </p>
                <p className="mt-1 text-xs font-semibold capitalize text-slate-600">
                  {key.replace(/_/g, " ")}
                </p>
              </div>
            ))}
        </div>
      )}

      {/* Accessible tab bar */}
      <div
        role="tablist"
        aria-label="Bagian Portal Admin"
        className="mt-7 flex flex-wrap gap-2 border-b border-[#E5E2DC] pb-3"
      >
        {(
          [
            { id: "verifications", label: "Antrean Verifikasi" },
            { id: "organizations", label: "Organisasi" },
            { id: "audit", label: "Audit Log" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`admin-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`admin-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === t.id
                ? "bg-[#0B1F3A] text-white"
                : "border border-[#E5E2DC] bg-white text-slate-700 hover:bg-[#F8F7F4]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "verifications" && (
        <div
          id={`admin-panel-verifications`}
          role="tabpanel"
          aria-labelledby={`admin-tab-verifications`}
          className="mt-5 space-y-3"
        >          {verifications.isLoading ? (
            <Loading label="Memuat antrean verifikasi..." />
          ) : verifications.isError ? (
            <ErrorState
              title="Gagal memuat antrean verifikasi"
              onRetry={() => verifications.refetch()}
            />
          ) : (verifications.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="Antrean verifikasi kosong"
              body="Semua pengajuan dokumen legal telah diproses."
            />
          ) : (
            verifications.data!.map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-[#E5E2DC] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-[#0B1F3A]">
                      {v.business_profile?.display_name ?? "-"}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      {v.organization?.name} · {v.document_type ?? "Dokumen"} ·
                      Diajukan {formatDateTime(v.created_at)} oleh{" "}
                      {v.submitter?.email}
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F1EFEA] pt-4">
                  <a
                    href={`${API_URL}/api/v1/admin/verifications/${v.id}/document`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] transition hover:bg-[#F8F7F4]"
                  >
                    Lihat Dokumen
                  </a>
                  <label htmlFor={`review-note-${v.id}`} className="sr-only">
                    Catatan review
                  </label>
                  <input
                    id={`review-note-${v.id}`}
                    value={notes[v.id] ?? ""}
                    onChange={(e) =>
                      setNotes((n) => ({ ...n, [v.id]: e.target.value }))
                    }
                    placeholder="Catatan review (opsional)"
                    className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 sm:max-w-xs"
                  />
                  <button
                    type="button"
                    disabled={review.isPending}
                    onClick={() =>
                      review.mutate({
                        id: v.id,
                        action: "under_review",
                        notes: notes[v.id],
                      })
                    }
                    className="inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-800 disabled:opacity-50"
                  >
                    {review.isPending ? "Memproses..." : "Mulai Review"}
                  </button>
                  <button
                    type="button"
                    disabled={review.isPending}
                    onClick={() =>
                      window.confirm(
                        "Setujui verifikasi bisnis ini? Aksi tercatat dalam audit log."
                      ) &&
                      review.mutate({
                        id: v.id,
                        action: "approve",
                        notes: notes[v.id],
                      })
                    }
                    className="inline-flex min-h-[40px] items-center rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                  >
                    Setujui
                  </button>
                  <button
                    type="button"
                    disabled={review.isPending}
                    onClick={() =>
                      window.confirm("Tolak verifikasi bisnis ini?") &&
                      review.mutate({
                        id: v.id,
                        action: "reject",
                        notes: notes[v.id],
                      })
                    }
                    className="inline-flex min-h-[40px] items-center rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
                  >
                    Tolak
                  </button>
                  <button
                    type="button"
                    disabled={review.isPending}
                    onClick={() =>
                      review.mutate({
                        id: v.id,
                        action: "resubmit",
                        notes: notes[v.id],
                      })
                    }
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-amber-500 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    Minta Ulang
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "organizations" && (
        <OrgAdminPanel platformOrgId={orgIdOf(me.data)} />
      )}

      {tab === "audit" && (
        <div className="mt-5">
          {audit.isLoading ? (
            <Loading label="Memuat audit log..." />
          ) : audit.isError ? (
            <ErrorState
              title="Gagal memuat audit log"
              onRetry={() => audit.refetch()}
            />
          ) : (audit.data?.length ?? 0) === 0 ? (
            <EmptyState title="Belum ada catatan audit" />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Aksi</th>
                    <th className="px-4 py-3">Aktor</th>
                    <th className="px-4 py-3">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA]">
                  {audit.data?.map((log) => (
                    <tr key={log.id} className="transition hover:bg-[#F8F7F4]/60">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-[#0B1F3A]">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {log.actor?.name ?? "sistem"}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatDateTime(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OrgAdminPanel({ platformOrgId }: { platformOrgId: string }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const orgs = useQuery({
    queryKey: ["admin-orgs"],
    queryFn: async () =>
      (
        await api.get<{
          data: {
            id: string;
            name: string;
            status: string;
            business_profile?: {
              display_name: string;
              verification_status: string;
            } | null;
          }[];
        }>("/admin/organizations")
      ).data,
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.post<{ message: string }>(
        `/admin/organizations/${id}/status`,
        {
          status,
          reason: status === "suspended" ? "Ditangguhkan oleh admin" : undefined,
        },
        platformOrgId
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["admin-orgs"] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  if (orgs.isLoading) {
    return (
      <div className="mt-5">
        <Loading label="Memuat daftar organisasi..." />
      </div>
    );
  }

  if (orgs.isError) {
    return (
      <div className="mt-5">
        <ErrorState
          title="Gagal memuat organisasi"
          onRetry={() => orgs.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="mt-5">
      {message && <Alert kind={message.kind} text={message.text} />}
      <div className="overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
              <th className="px-4 py-3">Organisasi</th>
              <th className="px-4 py-3">Verifikasi</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EFEA]">
            {orgs.data?.map((org) => (
              <tr key={org.id} className="transition hover:bg-[#F8F7F4]/60">
                <td className="px-4 py-3.5 font-semibold text-[#0B1F3A]">
                  {org.name}
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge
                    status={org.business_profile?.verification_status ?? "unverified"}
                  />
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge status={org.status} />
                </td>
                <td className="px-4 py-3.5 text-right">
                  {org.status === "active" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setStatus.mutate({ id: org.id, status: "suspended" })
                      }
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                    >
                      Tangguhkan
                    </button>
                  ) : org.status === "suspended" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setStatus.mutate({ id: org.id, status: "active" })
                      }
                      className="inline-flex min-h-[36px] items-center rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                    >
                      Pulihkan
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** org.member middleware needs X-Organization-Id: platform staff use the platform org; fallback to any org membership. */
function orgIdOf(
  me?: { organizations: { id: string; role: string | null }[] } | null
): string {
  const platform = me?.organizations.find(
    (o) => o.role === "super-admin" || o.role === "moderator"
  );
  return platform?.id ?? me?.organizations[0]?.id ?? "";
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
