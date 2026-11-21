"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { MeResponse } from "@/lib/types";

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

  if (meQuery.isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Memuat…</p>
      </main>
    );
  }

  if (meQuery.isError) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-4">
        <div className="rounded-xl bg-red-50 px-6 py-4 text-sm text-red-700">
          Gagal memuat data akun.
        </div>
      </main>
    );
  }

  const me = meQuery.data;

  return (
    <main className="flex-1 bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0B1F3A]">
              Selamat datang, {me?.user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{me?.user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/messages" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white">
              Pesan
            </Link>
            <Link href="/dashboard/notifications" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white">
              Notifikasi
            </Link>
            {me?.organizations.some((o) => o.role === "super-admin" || o.role === "moderator") && (
              <Link href="/admin" className="rounded-lg border border-amber-400 px-4 py-2 text-sm font-medium text-amber-700 transition hover:bg-amber-50">
                Portal Admin
              </Link>
            )}
            <button
              onClick={() => logout.mutate()}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white"
            >
              Keluar
            </button>
          </div>
        </div>

        <h2 className="mt-10 text-lg font-semibold text-[#0B1F3A]">
          Organisasi Anda
        </h2>

        {me?.organizations.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-medium text-slate-700">
              Anda belum tergabung di organisasi bisnis
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Buat organisasi untuk mulai memasarkan bisnis Anda di JAWARA.
            </p>
            <Link
              href="/dashboard/organization/new"
              className="mt-4 inline-block rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132c4f]"
            >
              Buat Organisasi
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {me?.organizations.map((org) => (
              <Link
                key={org.id}
                href={`/dashboard/org/${org.id}`}
                className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-amber-400/60"
              >
                <h3 className="font-semibold text-[#0B1F3A]">{org.name}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Peran Anda: {org.role}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
