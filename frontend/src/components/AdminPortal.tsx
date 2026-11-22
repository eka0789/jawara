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

interface AdminReport {
  id: string;
  subject_type: string;
  subject_id: string;
  reason: string;
  description: string | null;
  status: string;
  created_at: string;
}

interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  price: string | null;
  price_visibility: string;
  currency: string;
  featured: boolean;
  category: string | null;
  organization: { name: string; slug: string } | null;
}

// Platform moderation portal (FR-8, spec Phase 08). Access gated by
// platform.role middleware server-side; UI hides non-staff via /auth/me.
export function AdminPortal() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [tab, setTab] = useState<
    "verifications" | "organizations" | "reports" | "products" | "audit"
  >("verifications");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [productSearch, setProductSearch] = useState("");

  const me = useQuery({
    queryKey: ["me-admin"],
    queryFn: async () =>
      (
        await api.get<{
          data: { organizations: { id: string; name: string; role: string | null }[] };
        }>("/auth/me")
      ).data,
  });

  // Audit fix: SEMUA endpoint admin membutuhkan konteks organisasi platform
  // (header X-Organization-Id via org.member) — query sebelumnya tidak
  // mengirim header dan selalu 400.
  const orgId = me.data ? orgIdOf(me.data) : undefined;

  const overview = useQuery({
    queryKey: ["admin-overview", orgId],
    queryFn: async () =>
      (await api.get<{ data: Record<string, number> }>("/admin/overview", orgId)).data,
    enabled: !!orgId,
  });

  const verifications = useQuery({
    queryKey: ["admin-verifications", orgId],
    queryFn: async () =>
      (
        await api.get<{ data: Verification[] }>(
          "/admin/verifications?status=pending",
          orgId
        )
      ).data,
    enabled: !!orgId,
  });

  const reports = useQuery({
    queryKey: ["admin-reports", orgId],
    queryFn: async () =>
      (await api.get<{ data: AdminReport[] }>("/admin/reports", orgId)).data,
    enabled: !!orgId && tab === "reports",
  });

  const publicProducts = useQuery({
    queryKey: ["admin-products", orgId, productSearch],
    queryFn: async () =>
      (
        await api.get<{ data: AdminProduct[] }>(
          `/products?per_page=8${productSearch ? `&q=${encodeURIComponent(productSearch)}` : ""}`,
          orgId
        )
      ).data,
    enabled: !!orgId && tab === "products",
  });

  const audit = useQuery({
    queryKey: ["admin-audit", orgId],
    queryFn: async () =>
      (
        await api.get<{
          data: { id: string; action: string; created_at: string; actor?: { name: string } }[];
        }>("/admin/audit-logs", orgId)
      ).data,
    enabled: !!orgId,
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
        orgId
      ),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["admin-verifications", orgId] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview", orgId] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  // FR-8 gap closure: resolve laporan dari portal admin.
  const resolveReport = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.post<{ message: string }>(`/admin/reports/${id}/resolve`, { status }, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["admin-reports", orgId] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  // Revenue stream #2: fiturkan produk (featured listing).
  const featureProduct = useMutation({
    mutationFn: ({ id, days }: { id: string; days: number }) =>
      api.post<{ message: string }>(`/admin/products/${id}/feature`, { days }, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["admin-products", orgId] });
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
    // Gate: /admin adalah area staf — guest (401) sama artinya ditolak,
    // bukan error infrastruktur (audit e2e: gate test gagal karena
    // guest mendapat ErrorState "Gagal memuat" alih-alih penolakan).
    if (me.error instanceof ApiError && me.error.status === 401) {
      return <AdminDenied />;
    }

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
    return <AdminDenied />;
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
            { id: "reports", label: "Laporan" },
            { id: "products", label: "Produk" },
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

      {tab === "organizations" && orgId && (
        <OrgAdminPanel platformOrgId={orgId} />
      )}

      {/* FR-8 gap closure: antrean laporan pengguna. */}
      {tab === "reports" && (
        <div className="mt-5 space-y-3">
          {reports.isLoading ? (
            <Loading label="Memuat laporan..." />
          ) : reports.isError ? (
            <ErrorState
              title="Gagal memuat laporan"
              onRetry={() => reports.refetch()}
            />
          ) : (reports.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="Tidak ada laporan"
              body="Laporan pengguna tentang produk atau profil bisnis akan tampil di sini."
            />
          ) : (
            reports.data!.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-[#E5E2DC] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0B1F3A]">
                      {r.subject_type === "product" ? "Produk" : "Profil Bisnis"}{" "}
                      <span className="font-mono text-xs font-medium text-slate-500">
                        {r.subject_id.slice(0, 8)}…
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      Alasan: <span className="font-semibold uppercase">{r.reason}</span>
                      {r.description && <> · {r.description}</>} ·{" "}
                      {formatDateTime(r.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F1EFEA] pt-3">
                  {r.status !== "resolved" && (
                    <button
                      type="button"
                      disabled={resolveReport.isPending}
                      onClick={() => resolveReport.mutate({ id: r.id, status: "resolved" })}
                      className="inline-flex min-h-[36px] items-center rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Selesaikan
                    </button>
                  )}
                  {r.status === "open" && (
                    <button
                      type="button"
                      disabled={resolveReport.isPending}
                      onClick={() => resolveReport.mutate({ id: r.id, status: "reviewing" })}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Mulai Review
                    </button>
                  )}
                  {r.status !== "dismissed" && (
                    <button
                      type="button"
                      disabled={resolveReport.isPending}
                      onClick={() => resolveReport.mutate({ id: r.id, status: "dismissed" })}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Abaikan
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Revenue stream #2: featured listing dari sisi admin (search katalog publik). */}
      {tab === "products" && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="admin-product-search" className="sr-only">
              Cari produk
            </label>
            <input
              id="admin-product-search"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Cari produk untuk ditampilkan di beranda..."
              className="min-h-[44px] max-w-sm flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500"
            />
          </div>
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFEA]">
                {publicProducts.data?.map((p) => (
                  <tr key={p.id} className="transition hover:bg-[#F8F7F4]/60">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/products/${p.slug}`}
                        className="font-semibold text-[#0B1F3A] hover:text-[#B45309]"
                      >
                        {p.name}
                      </Link>
                      <p className="text-xs text-slate-500">{p.category ?? "-"}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {p.organization?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3.5">
                      {p.featured ? (
                        <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-700/20">
                          ⭐ Featured
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Reguler</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={featureProduct.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Tampilkan "${p.name}" sebagai produk unggulan selama 7 hari? Aksi tercatat dalam audit log.`
                            )
                          ) {
                            featureProduct.mutate({ id: p.id, days: 7 });
                          }
                        }}
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                      >
                        ⭐ Fiturkan 7 Hari
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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

function AdminDenied() {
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
