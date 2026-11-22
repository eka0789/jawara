"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Alert,
  btnPrimary,
  btnSecondary,
  DashboardHeader,
  ErrorState,
  inputClass,
  Loading,
  StatusBadge,
  textareaClass,
} from "@/components/ui";
import { API_URL, api, ApiError, xsrfHeaders } from "@/lib/api";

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
  id: null,
  display_name: "",
  description: "",
  category_id: null,
  location_id: null,
  website_url: "",
  public_email: "",
  public_phone: "",
  full_address: "",
  verification_status: "unverified",
  status: "draft",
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
      const p = await api.get<{
        data: Profile | null;
        latestVerification?: { status: string; notes: string | null; reviewed_at: string | null } | null;
      }>("/businesses/profile", orgId);
      const [c, l, a] = await Promise.all([
        api.get<{ data: CategoryOption[] }>("/directory/categories"),
        api.get<{ data: LocationOption[] }>("/directory/locations"),
        api.get<{ data: Record<string, number | null> }>("/analytics/stats", orgId).catch(() => ({ data: {} as Record<string, number | null> })),
      ]);
      return {
        profile: p.data ?? emptyProfile,
        latestVerification: p.latestVerification ?? null,
        analytics: a.data,
        categories: c.data,
        locations: l.data,
      };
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
      if (err instanceof ApiError) {
        // 422: field errors berisi detail per field.
        const fieldMessages = err.errors
          ? Object.values(err.errors).flat().join(" ")
          : "";
        setMessage({
          kind: "err",
          text: fieldMessages ? err.message + " " + fieldMessages : err.message,
        });
      } else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
    },
  });

  const submitVerification = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(
        `${API_URL}/api/v1/businesses/profile/verification`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-Organization-Id": orgId,
            ...(await xsrfHeaders()),
          },
          body: formData,
        }
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new ApiError(
          res.status,
          payload?.message ?? "Gagal mengirim dokumen.",
          payload?.errors
        );
      }
      return payload as { message?: string };
    },
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message ?? "Dokumen dikirim." });
      queryClient.invalidateQueries({ queryKey: ["business-profile", orgId] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        // 422: field errors berisi detail per field.
        const fieldMessages = err.errors
          ? Object.values(err.errors).flat().join(" ")
          : "";
        setMessage({
          kind: "err",
          text: fieldMessages ? err.message + " " + fieldMessages : err.message,
        });
      } else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
    },
  });

  if (profileQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Loading label="Memuat profil bisnis..." />
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ErrorState
          title="Gagal memuat profil bisnis"
          onRetry={() => profileQuery.refetch()}
        />
      </div>
    );
  }

  const profile = draft ?? profileQuery.data?.profile ?? emptyProfile;
  const categories = profileQuery.data?.categories ?? [];
  const locations = profileQuery.data?.locations ?? [];

  const verified = profile.verification_status === "verified";
  const inProcess =
    profile.verification_status === "pending" ||
    profile.verification_status === "under_review";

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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Profil Bisnis"
        subtitle="Informasi ini ditampilkan di direktori publik JAWARA saat status publikasi diatur ke Tayang."
        actions={<StatusBadge status={profile.verification_status} />}
      />

      {message && <Alert kind={message.kind} text={message.text} />}

      {/* Tier 3: org analytics strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Dilihat (30 hari)", profileQuery.data?.analytics?.profile_views_30d],
          ["Pengikut", profileQuery.data?.analytics?.followers],
          ["RFQ Diterbitkan", profileQuery.data?.analytics?.rfq_published],
          ["RFQ Di-award", profileQuery.data?.analytics?.rfq_awarded],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-xl border border-[#E5E2DC] bg-white p-4 text-center"
          >
            <p className="text-xl font-extrabold text-[#0B1F3A]">{value ?? 0}</p>
            <p className="mt-1 text-[11px] text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        {/* Main profile form */}
        <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
          <h2 className="text-base font-bold text-[#0B1F3A]">Identitas & Kontak Publik</h2>

          {typeof profileQuery.data?.analytics?.completeness === "number" && (
            <div className="mt-4 rounded-xl bg-[#F8F7F4] p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Kelengkapan profil</span>
                <span>{profileQuery.data.analytics.completeness}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all"
                  style={{ width: `${profileQuery.data.analytics.completeness}%` }}
                />
              </div>
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-sm font-semibold text-slate-800"
              >
                Nama tampil *
              </label>
              <input
                id="profile-display-name"
                required
                placeholder="Nama perusahaan di direktori"
                value={profile.display_name ?? ""}
                onChange={(e) => update("display_name", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="profile-description"
                className="block text-sm font-semibold text-slate-800"
              >
                Deskripsi usaha
              </label>
              <textarea
                id="profile-description"
                rows={4}
                placeholder="Jelaskan produk utama, kapasitas produksi, dan area layanan..."
                value={profile.description ?? ""}
                onChange={(e) => update("description", e.target.value)}
                className={textareaClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-category"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Kategori industri
                </label>
                <select
                  id="profile-category"
                  value={profile.category_id ?? ""}
                  onChange={(e) =>
                    update("category_id", e.target.value ? Number(e.target.value) : null)
                  }
                  className={inputClass}
                >
                  <option value="">Pilih kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="profile-location"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Lokasi utama
                </label>
                <select
                  id="profile-location"
                  value={profile.location_id ?? ""}
                  onChange={(e) =>
                    update("location_id", e.target.value ? Number(e.target.value) : null)
                  }
                  className={inputClass}
                >
                  <option value="">Pilih lokasi</option>
                  {locations
                    .filter((l) => l.city)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.city ?? l.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-website"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Website
                </label>
                <input
                  id="profile-website"
                  type="url"
                  placeholder="https://perusahaan.co.id"
                  value={profile.website_url ?? ""}
                  onChange={(e) => update("website_url", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Email publik
                </label>
                <input
                  id="profile-email"
                  type="email"
                  placeholder="sales@perusahaan.co.id"
                  value={profile.public_email ?? ""}
                  onChange={(e) => update("public_email", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Telepon publik
                </label>
                <input
                  id="profile-phone"
                  placeholder="0298-xxxxxx / 08xx-xxxx-xxxx"
                  value={profile.public_phone ?? ""}
                  onChange={(e) => update("public_phone", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="profile-status"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Status publikasi
                </label>
                <select
                  id="profile-status"
                  value={profile.status}
                  onChange={(e) => update("status", e.target.value)}
                  className={inputClass}
                >
                  <option value="draft">Draft (tidak tayang)</option>
                  <option value="published">Tayang di direktori</option>
                  <option value="archived">Diarsipkan</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-address"
                className="block text-sm font-semibold text-slate-800"
              >
                Alamat lengkap
              </label>
              <input
                id="profile-address"
                placeholder="Jl. Raya, Kecamatan, Kota, Provinsi"
                value={profile.full_address ?? ""}
                onChange={(e) => update("full_address", e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={save.isPending}
                className={btnPrimary}
              >
                {save.isPending ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </section>

        {/* Verification sidebar panel */}
        <aside className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-7">
          <h2 className="text-base font-bold text-[#0B1F3A]">Verifikasi Bisnis</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Unggah dokumen legal (NIB, SIUP, atau Akta) untuk mendapatkan status
            terverifikasi. Dokumen hanya diakses oleh moderator platform.
          </p>

          {verified ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
              Profil organisasi Anda telah terverifikasi oleh tim JAWARA.
            </div>
          ) : profile.verification_status === "rejected" ||
            profile.verification_status === "resubmission_required" ? (
            <div
              className={`mt-5 rounded-xl border p-4 text-sm ${
                profile.verification_status === "rejected"
                  ? "border-red-200 bg-red-50 text-red-900"
                  : "border-orange-200 bg-orange-50 text-orange-900"
              }`}
            >
              <p className="font-semibold">
                {profile.verification_status === "rejected"
                  ? "Verifikasi ditolak."
                  : "Perlu pengajuan ulang."}
              </p>
              {/* H14 (audit): surface the moderator's reason so orgs can fix it. */}
              {profileQuery.data?.latestVerification?.notes && (
                <p className="mt-1.5 font-normal">
                  Catatan moderator: {profileQuery.data.latestVerification.notes}
                </p>
              )}
              <p className="mt-1.5 font-normal">
                Perbaiki dokumen dan ajukan kembali melalui formulir di bawah.
              </p>
            </div>
          ) : inProcess ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900">
              Dokumen verifikasi sedang dalam proses peninjauan oleh moderator.
            </div>
          ) : (
            <form onSubmit={onVerificationSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="verif-doc-type"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Jenis dokumen
                </label>
                <select
                  id="verif-doc-type"
                  name="document_type"
                  className={inputClass}
                >
                  <option value="nib">NIB (Nomor Induk Berusaha)</option>
                  <option value="siup">SIUP</option>
                  <option value="akta">Akta Perusahaan</option>
                  <option value="other">Dokumen Legal Lainnya</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="verif-file"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Berkas dokumen (PDF/PNG/JPG, maks 5MB)
                </label>
                <input
                  id="verif-file"
                  type="file"
                  name="document"
                  required
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="mt-1.5 block w-full rounded-lg border border-dashed border-slate-300 bg-[#F8F7F4] p-3 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-[#0B1F3A] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#132C4F]"
                />
              </div>
              <button
                type="submit"
                disabled={submitVerification.isPending}
                className={`${btnSecondary} w-full border-[#0B1F3A] text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white`}
              >
                {submitVerification.isPending
                  ? "Mengirim dokumen..."
                  : "Kirim untuk Verifikasi"}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
