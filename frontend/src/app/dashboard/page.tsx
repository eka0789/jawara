"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import {
  btnPrimary,
  btnSecondary,
  EmptyState,
  ErrorState,
  Loading,
} from "@/components/ui";
import { api, API_URL, ApiError } from "@/lib/api";
import type { MeResponse } from "@/lib/types";

// Audit: label peran dalam Bahasa Indonesia (sebelumnya enum mentah).
const ROLE_LABELS: Record<string, string> = {
  "organization-owner": "Owner",
  "organization-admin": "Admin",
  "business-manager": "Manajer Bisnis",
  "procurement-manager": "Manajer Pengadaan",
  "sales-manager": "Manajer Penjualan",
  "purchasing-staff": "Staf Pengadaan",
  "sales-staff": "Staf Penjualan",
  "finance-staff": "Staf Keuangan",
  member: "Anggota",
  "super-admin": "Super Admin",
  moderator: "Moderator",
};

// Dashboard shell (S3.4). Private area behind Sanctum session (AD-7).

export default function DashboardPage() {
  const router = useRouter();

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        const res = await api.get<MeResponse>("/auth/me");
        return res.data;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          router.push("/login");
        }
        throw err;
      }
    },
    retry: false,
  });

  const logout = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => router.push("/"),
  });

  // GDPR: penghapusan akun (anonymize server-side) — irreversibel.
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  const deleteAccount = useMutation({
    mutationFn: (password: string) => api.delete<{ message: string }>("/auth/me", undefined, { password }),
    onSuccess: (res) => {
      setAccountNotice(res.message);
      setTimeout(() => router.push("/"), 1200);
    },
    onError: (err) =>
      setAccountNotice(
        err instanceof ApiError ? err.message : "Tidak dapat terhubung ke server.",
      ),
  });

  const me = meQuery.data;
  const isStaff = me?.organizations.some(
    (o) => o.role === "super-admin" || o.role === "moderator"
  );

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          {meQuery.isLoading ? (
            <Loading label="Memuat ruang kerja Anda..." />
          ) : meQuery.isError ? (
            <ErrorState
              title="Gagal memuat data akun"
              body="Pastikan Anda sudah masuk dan server backend aktif."
              onRetry={() => meQuery.refetch()}
            />
          ) : (
            <>
              {/* Top workspace header */}
              <div className="jawara-card rounded-2xl p-6 sm:p-7">
                <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                      Dashboard Akun
                    </p>
                    <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                      Selamat datang, {me?.user.name}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">{me?.user.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link href="/dashboard/messages" className={btnSecondary}>
                      Pesan
                    </Link>
                    <Link href="/dashboard/notifications" className={btnSecondary}>
                      Notifikasi
                    </Link>
                    {isStaff && (
                      <Link
                        href="/admin"
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-amber-500 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
                      >
                        Portal Admin
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => logout.mutate()}
                      disabled={logout.isPending}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {logout.isPending ? "Keluar..." : "Keluar"}
                    </button>
                  </div>
                </div>
              </div>

              {/* GDPR: portabilitas + penghapusan data pribadi. */}
              <div className="mt-4 rounded-xl border border-[#E5E2DC] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0B1F3A]">Data &amp; Akun Anda</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Unduh salinan data pribadi, atau hapus akun secara permanen.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`${API_URL}/api/v1/auth/me/export`}
                      className={btnSecondary}
                      download
                    >
                      Unduh Data Saya
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm("Hapus akun secara PERMANEN? Seluruh data pribadi Anda akan dianonimkan dan Anda keluar dari semua organisasi.")) return;
                        const password = window.prompt("Konfirmasi password Anda untuk menghapus akun:");
                        if (!password) return;
                        deleteAccount.mutate(password);
                      }}
                      disabled={deleteAccount.isPending}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {deleteAccount.isPending ? "Memproses..." : "Hapus Akun"}
                    </button>
                  </div>
                </div>
                {accountNotice && (
                  <p role="status" className="mt-3 rounded-lg bg-[#F1EFEA] px-3.5 py-2 text-sm font-medium text-[#0B1F3A]">
                    {accountNotice}
                  </p>
                )}
              </div>

              {/* Tier 3: referral share card */}
              {me?.organizations.some((o) => o.referral_code) && (
                <div className="mt-8 rounded-xl border border-amber-300 bg-amber-50 p-5">
                  <p className="font-bold text-[#0B1F3A]">Ajak bisnis lain bergabung</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Bagikan tautan undangan Anda — bisnis yang mendaftar lewat
                    tautan ini tercatat sebagai jaringan Anda.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {me.organizations
                      .filter((o) => o.referral_code)
                      .map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => {
                            navigator.clipboard
                              ?.writeText(
                                `${window.location.origin}/join/${o.referral_code}`
                              )
                              .then(() => alert("Tautan undangan disalin!"))
                              .catch(() => undefined);
                          }}
                          className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-400 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          Salin tautan: {o.name}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Organizations section */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A]">
                    Organisasi Anda
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Pilih organisasi untuk mengelola profil bisnis, katalog, RFQ,
                    dan Purchase Order.
                  </p>
                </div>
                <Link href="/dashboard/organization/new" className={btnPrimary}>
                  + Buat Organisasi
                </Link>
              </div>

              {(me?.organizations.length ?? 0) === 0 ? (
                <div className="mt-5">
                  <EmptyState
                    showIllustration
                    title="Anda belum tergabung di organisasi bisnis"
                    body="Buat organisasi baru untuk mulai mempublikasikan profil bisnis, mengunggah katalog, dan bertransaksi di JAWARA."
                    action={
                      <Link
                        href="/dashboard/organization/new"
                        className={btnPrimary}
                      >
                        Buat Organisasi Pertama
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {me?.organizations.map((org) => (
                    <div
                      key={org.id}
                      className="jawara-card jawara-card-interactive flex flex-col justify-between rounded-2xl p-6"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <Link
                            href={`/dashboard/org/${org.id}`}
                            className="text-lg font-bold text-[#0B1F3A] transition hover:text-[#B45309]"
                          >
                            {org.name}
                          </Link>
                          <span className="shrink-0 rounded-md bg-[#F1EFEA] px-2.5 py-1 text-xs font-semibold text-[#0B1F3A]">
                            {ROLE_LABELS[org.role ?? ""] ?? org.role ?? "Anggota"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-slate-600">
                          Akses cepat modul organisasi:
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2 border-t border-[#F1EFEA] pt-4">
                        <Link
                          href={`/dashboard/org/${org.id}`}
                          className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0B1F3A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#132C4F]"
                        >
                          Profil Bisnis
                        </Link>
                        <Link
                          href={`/dashboard/org/${org.id}/rfqs`}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-white"
                        >
                          RFQ
                        </Link>
                        <Link
                          href={`/dashboard/org/${org.id}/catalog`}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-white"
                        >
                          Katalog
                        </Link>
                        <Link
                          href={`/dashboard/org/${org.id}/pos`}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-white"
                        >
                          PO
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
