"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Alert, DashboardHeader, EmptyState, Loading, StatusBadge } from "@/components/ui";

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
    queryFn: async () => (await api.get<{ data: { organizations: { id: string; name: string; role: string | null }[] } }>("/auth/me")).data,
  });

  const overview = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => (await api.get<{ data: Record<string, number> }>("/admin/overview")).data,
  });

  const verifications = useQuery({
    queryKey: ["admin-verifications"],
    queryFn: async () => (await api.get<{ data: Verification[] }>("/admin/verifications?status=pending")).data,
  });

  const audit = useQuery({
    queryKey: ["admin-audit"],
    queryFn: async () => (await api.get<{ data: { id: string; action: string; created_at: string; actor?: { name: string } }[] }>("/admin/audit-logs")).data,
  });

  const review = useMutation({
    mutationFn: ({ id, action, notes }: { id: string; action: string; notes?: string }) =>
      api.post<{ message: string }>(`/admin/verifications/${id}/review`, { action, notes }, orgIdOf(me.data)),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["admin-verifications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const isStaff = me.data?.organizations.some((o) => o.role === "super-admin" || o.role === "moderator");

  if (me.isLoading) return <Loading />;
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-medium text-slate-700">Akses ditolak</p>
        <p className="mt-1 text-sm text-slate-500">Portal ini khusus moderator platform JAWARA.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DashboardHeader title="Portal Admin JAWARA" />

      {message && <Alert kind={message.kind} text={message.text} />}

      <div className="grid gap-4 sm:grid-cols-4">
        {overview.data &&
          Object.entries(overview.data).slice(0, 8).map(([key, value]) => (
            <div key={key} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-2xl font-bold text-[#0B1F3A]">{value}</p>
              <p className="mt-1 text-xs text-slate-500">{key.replace(/_/g, " ")}</p>
            </div>
          ))}
      </div>

      <div className="mt-6 flex gap-2">
        {(["verifications", "organizations", "audit"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${tab === t ? "bg-[#0B1F3A] text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            {t === "verifications" ? "Verifikasi" : t === "organizations" ? "Organisasi" : "Audit Log"}
          </button>
        ))}
      </div>

      {tab === "verifications" && (
        <div className="mt-4 space-y-3">
          {verifications.isLoading ? (
            <Loading />
          ) : (verifications.data?.length ?? 0) === 0 ? (
            <EmptyState title="Antrean verifikasi kosong" />
          ) : (
            verifications.data!.map((v) => (
              <div key={v.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">{v.business_profile?.display_name ?? "—"}</p>
                    <p className="text-xs text-slate-500">
                      {v.organization?.name} · {v.document_type} · diajukan {formatDateTime(v.created_at)} oleh {v.submitter?.email}
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <a
                    href={`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/verifications/${v.id}/document`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Lihat dokumen
                  </a>
                  <input
                    value={notes[v.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [v.id]: e.target.value }))}
                    placeholder="Catatan review (opsional)"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button onClick={() => review.mutate({ id: v.id, action: "under_review", notes: notes[v.id] })} className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white">Mulai review</button>
                  <button onClick={() => review.mutate({ id: v.id, action: "approve", notes: notes[v.id] })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Setujui</button>
                  <button onClick={() => review.mutate({ id: v.id, action: "reject", notes: notes[v.id] })} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">Tolak</button>
                  <button onClick={() => review.mutate({ id: v.id, action: "resubmit", notes: notes[v.id] })} className="rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-700">Minta pengajuan ulang</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "organizations" && <OrgAdminPanel platformOrgId={orgIdOf(me.data)} />}
      {tab === "audit" && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Aktor</th>
                <th className="px-4 py-3">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {audit.data?.map((log) => (
                <tr key={log.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{log.action}</td>
                  <td className="px-4 py-3">{log.actor?.name ?? "sistem"}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(log.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
    queryFn: async () => (await api.get<{ data: { id: string; name: string; status: string; business_profile?: { display_name: string; verification_status: string } | null }[] }>("/admin/organizations")).data,
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.post<{ message: string }>(`/admin/organizations/${id}/status`, { status, reason: status === "suspended" ? "Ditangguhkan oleh admin" : undefined }, platformOrgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["admin-orgs"] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  return (
    <div className="mt-4">
      {message && <Alert kind={message.kind} text={message.text} />}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th className="px-4 py-3">Organisasi</th>
              <th className="px-4 py-3">Verifikasi</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {orgs.data?.map((org) => (
              <tr key={org.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-800">{org.name}</td>
                <td className="px-4 py-3"><StatusBadge status={org.business_profile?.verification_status ?? "unverified"} /></td>
                <td className="px-4 py-3"><StatusBadge status={org.status} /></td>
                <td className="px-4 py-3">
                  {org.status === "active" ? (
                    <button onClick={() => setStatus.mutate({ id: org.id, status: "suspended" })} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">Tangguhkan</button>
                  ) : org.status === "suspended" ? (
                    <button onClick={() => setStatus.mutate({ id: org.id, status: "active" })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Pulihkan</button>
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
function orgIdOf(me?: { organizations: { id: string; role: string | null }[] } | null): string {
  const platform = me?.organizations.find((o) => o.role === "super-admin" || o.role === "moderator");
  return platform?.id ?? me?.organizations[0]?.id ?? "";
}

function handleError(err: unknown, setMessage: (m: { kind: "ok" | "err"; text: string }) => void) {
  if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
  else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
}
