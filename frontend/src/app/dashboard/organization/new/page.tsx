"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Alert, btnPrimary, btnSecondary, inputClass } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// Onboarding step: create an organization (FR-2). The creator becomes Organization Owner (backend).

export default function NewOrganizationPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    legal_name: "",
    organization_type: "company",
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await api.post<{ data: { id: string } }>("/organizations", form);
      router.push(`/dashboard/org/${res.data.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        // Satu sumber kebenaran: field errors ATAU banner (pola login).
        if (err.errors && Object.keys(err.errors).length > 0) {
          setFieldErrors(err.errors);
        } else {
          setError(err.message);
        }
      } else {
        setError("Tidak dapat terhubung ke server.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="w-full max-w-lg rounded-2xl border border-[#E5E2DC] bg-white p-7 shadow-sm sm:p-9">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] hover:text-[#92400E]"
          >
            ← Kembali ke Dashboard
          </Link>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
            Buat Organisasi Bisnis
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Anda akan tercatat sebagai Owner organisasi ini dan dapat mengelola
            profil, katalog, serta pengadaan.
          </p>

          <div className="mt-5">
            {error && <Alert kind="err" text={error} />}
          </div>

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="org-name"
                className="block text-sm font-semibold text-slate-800"
              >
                Nama organisasi *
              </label>
              <input
                id="org-name"
                required
                maxLength={200}
                placeholder="Contoh: CV Maju Kemasan Salatiga"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={inputClass}
              />
              {fieldErrors.name && (
                <p className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.name[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="org-legal"
                className="block text-sm font-semibold text-slate-800"
              >
                Nama legal badan usaha (opsional)
              </label>
              <input
                id="org-legal"
                placeholder="Sesuai akta atau NIB"
                value={form.legal_name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, legal_name: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="org-type"
                className="block text-sm font-semibold text-slate-800"
              >
                Bentuk usaha
              </label>
              <select
                id="org-type"
                value={form.organization_type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, organization_type: e.target.value }))
                }
                className={inputClass}
              >
                <option value="individual">Perorangan / UMKM</option>
                <option value="company">Perusahaan (CV / PT)</option>
                <option value="enterprise">Enterprise / Korporasi</option>
              </select>
            </div>

            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row">
              <Link href="/dashboard" className={`${btnSecondary} sm:flex-1`}>
                Batal
              </Link>
              <button
                type="submit"
                disabled={loading}
                className={`${btnPrimary} sm:flex-1`}
              >
                {loading ? "Menyimpan..." : "Buat Organisasi"}
              </button>
            </div>
          </form>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
