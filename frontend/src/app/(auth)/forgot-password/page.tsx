"use client";

import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

// H11 (audit): login previously had no path to password reset even though
// the backend exposed /auth/password/forgot + /auth/password/reset.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/auth/password/forgot", { email });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8">
        {sent ? (
          <>
            <h1 className="text-xl font-bold text-[#0B1F3A]">Periksa email Anda</h1>
            <p className="mt-2 text-sm text-slate-600">
              Jika <strong>{email}</strong> terdaftar, tautan reset password telah
              dikirim. Tautan berlaku terbatas.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-block rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
            >
              Kembali ke halaman masuk
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-[#0B1F3A]">Lupa password</h1>
            <p className="mt-1 text-sm text-slate-500">
              Masukkan email Anda dan kami akan mengirim tautan reset.
            </p>
            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-600/10"
              >
                {error}
              </div>
            )}
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="text-sm font-medium text-slate-700"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F] disabled:opacity-50"
              >
                {loading ? "Mengirim…" : "Kirim tautan reset"}
              </button>
            </form>
            <p className="mt-4 text-sm text-slate-500">
              <Link href="/login" className="font-medium text-amber-600">
                Kembali ke halaman masuk
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
