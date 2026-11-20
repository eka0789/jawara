"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

// Onboarding step: create an organization (FR-2). The creator becomes Organization Owner (backend).

export default function NewOrganizationPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", legal_name: "", organization_type: "company" });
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
        setError(err.message);
        setFieldErrors(err.errors ?? {});
      } else {
        setError("Tidak dapat terhubung ke server.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8">
        <h1 className="text-xl font-bold text-[#0B1F3A]">Buat Organisasi</h1>
        <p className="mt-1 text-sm text-slate-500">
          Anda akan menjadi Owner organisasi ini.
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="text-sm font-medium text-slate-700">
              Nama organisasi
            </label>
            <input
              id="name"
              required
              maxLength={200}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.name[0]}</p>
            )}
          </div>
          <div>
            <label htmlFor="legal" className="text-sm font-medium text-slate-700">
              Nama legal (opsional)
            </label>
            <input
              id="legal"
              value={form.legal_name}
              onChange={(e) => setForm((f) => ({ ...f, legal_name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
          </div>
          <div>
            <label htmlFor="type" className="text-sm font-medium text-slate-700">
              Tipe
            </label>
            <select
              id="type"
              value={form.organization_type}
              onChange={(e) => setForm((f) => ({ ...f, organization_type: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            >
              <option value="individual">Perorangan</option>
              <option value="company">Perusahaan</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#132c4f] disabled:opacity-50"
          >
            {loading ? "Menyimpan…" : "Buat Organisasi"}
          </button>
        </form>
      </div>
    </main>
  );
}
