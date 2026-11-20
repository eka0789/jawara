"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { VERIFICATION_LABEL } from "@/lib/types";

interface Profile {
  id: string | null;
  display_name: string | null;
  description: string | null;
  category_id: number | null;
  location_id: number | null;
  website_url: string | null;
  public_email: string | null;
  public_phone: string | null;
  full_address: string | null;
  verification_status: string;
  status: string;
}

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
}

interface LocationOption {
  id: number;
  name: string;
  slug: string;
  city: string | null;
}

const emptyProfile: Profile = {
  id: null, display_name: "", description: "", category_id: null,
  location_id: null, website_url: "", public_email: "", public_phone: "",
  full_address: "", verification_status: "unverified", status: "draft",
};

// Organization business-profile management (S4.3). Role gating is enforced
// server-side (AD-6); the UI is convenience, not the gate.

export function ProfileManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [draft, setDraft] = useState<Profile | null>(null);

  const profileQuery = useQuery({
    queryKey: ["business-profile", orgId],
    queryFn: async () => {
      try {
        const p = await api.get<{ data: Profile | null }>("/businesses/profile", orgId);
        const [c, l] = await Promise.all([
          api.get<{ data: CategoryOption[] }>("/directory/categories"),
          api.get<{ data: LocationOption[] }>("/directory/locations"),
        ]);
        return { profile: p.data ?? emptyProfile, categories: c.data, locations: l.data };
      } catch (err) {
        if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
        throw err;
      }
    },
  });

  const save = useMutation({
    mutationFn: (data: Profile) =>
      api.put<{ message: string }>("/businesses/profile", data, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setDraft(null);
      queryClient.invalidateQueries({ queryKey: ["business-profile", orgId] });
    },
    onError: (err) => {
      if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
    },
  });

  const submitVerification = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/api/v1/businesses/profile/verification`,
        {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json", "X-Organization-Id": orgId },
          body: formData,
        }
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new ApiError(res.status, payload?.message ?? "Gagal mengirim dokumen.", payload?.errors);
      }
      return payload as { message?: string };
    },
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message ?? "Dokumen dikirim." });
      queryClient.invalidateQueries({ queryKey: ["business-profile", orgId] });
    },
    onError: (err) => {
      if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
    },
  });

  if (profileQuery.isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Memuat…</p>
      </main>
    );
  }

  const profile = draft ?? profileQuery.data?.profile ?? emptyProfile;
  const categories = profileQuery.data?.categories ?? [];
  const locations = profileQuery.data?.locations ?? [];

  const verified = profile.verification_status === "verified";
  const inProcess = profile.verification_status === "pending" || profile.verification_status === "under_review";

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    if (draft === null) setDraft({ ...profile });
    setDraft((d) => d && { ...d, [key]: value });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate(profile);
  }

  function onVerificationSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fileInput = e.currentTarget.elements.namedItem("document") as HTMLInputElement;
    const typeInput = e.currentTarget.elements.namedItem("document_type") as HTMLInputElement;
    const data = new FormData();
    data.append("document_type", typeInput.value);
    if (fileInput.files?.[0]) data.append("document", fileInput.files[0]);
    submitVerification.mutate(data);
  }

  return (
    <main className="flex-1 bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 py-10">
        {message && (
          <div
            className={`mb-6 rounded-lg px-4 py-3 text-sm ${
              message.kind === "ok"
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10"
                : "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/10"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-[#0B1F3A]">Profil Bisnis</h1>
            <span className="text-xs text-slate-500">
              {VERIFICATION_LABEL[profile.verification_status]}
            </span>
          </div>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Nama tampil</label>
              <input
                required
                value={profile.display_name ?? ""}
                onChange={(e) => update("display_name", e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Deskripsi</label>
              <textarea
                rows={4}
                value={profile.description ?? ""}
                onChange={(e) => update("description", e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">Kategori</label>
                <select
                  value={profile.category_id ?? ""}
                  onChange={(e) => update("category_id", e.target.value ? Number(e.target.value) : null)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                >
                  <option value="">Pilih kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Lokasi</label>
                <select
                  value={profile.location_id ?? ""}
                  onChange={(e) => update("location_id", e.target.value ? Number(e.target.value) : null)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                >
                  <option value="">Pilih lokasi</option>
                  {locations.filter((l) => l.city).map((l) => (
                    <option key={l.id} value={l.id}>{l.city ?? l.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">Website</label>
                <input
                  type="url"
                  value={profile.website_url ?? ""}
                  onChange={(e) => update("website_url", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Email publik</label>
                <input
                  type="email"
                  value={profile.public_email ?? ""}
                  onChange={(e) => update("public_email", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-700">Telepon publik</label>
                <input
                  value={profile.public_phone ?? ""}
                  onChange={(e) => update("public_phone", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Status publikasi</label>
                <select
                  value={profile.status}
                  onChange={(e) => update("status", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                >
                  <option value="draft">Draft (tidak tayang)</option>
                  <option value="published">Tayang di direktori</option>
                  <option value="archived">Diarsipkan</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Alamat lengkap</label>
              <input
                value={profile.full_address ?? ""}
                onChange={(e) => update("full_address", e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={save.isPending}
              className="rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132c4f] disabled:opacity-50"
            >
              {save.isPending ? "Menyimpan…" : "Simpan Profil"}
            </button>
          </form>
        </div>

        {/* Verification */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8">
          <h2 className="text-lg font-semibold text-[#0B1F3A]">
            Verifikasi Bisnis
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Kirim dokumen legal (NIB/SIUP/Akta) untuk mendapatkan badge
            terverifikasi. Dokumen hanya dapat dilihat oleh moderator platform.
          </p>

          {verified ? (
            <div className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              Profil Anda telah terverifikasi.
            </div>
          ) : inProcess ? (
            <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">
              Verifikasi sedang dalam proses review oleh tim kami.
            </div>
          ) : (
            <form onSubmit={onVerificationSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-sm font-medium text-slate-700">Jenis dokumen</label>
                <select
                  name="document_type"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                >
                  <option value="nib">NIB</option>
                  <option value="siup">SIUP</option>
                  <option value="akta">Akta Perusahaan</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Dokumen (PDF/gambar, maks 5MB)</label>
                <input
                  type="file"
                  name="document"
                  required
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="mt-1 w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium"
                />
              </div>
              <button
                type="submit"
                disabled={submitVerification.isPending}
                className="rounded-lg border border-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-[#0B1F3A] transition hover:bg-[#0B1F3A] hover:text-white disabled:opacity-50"
              >
                {submitVerification.isPending ? "Mengirim…" : "Kirim untuk Verifikasi"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
