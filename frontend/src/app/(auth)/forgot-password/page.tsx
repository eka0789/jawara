"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Alert, btnPrimary, inputClass } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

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
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="jawara-card w-full max-w-md rounded-2xl p-7 sm:p-9">
          {sent ? (
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-xl font-bold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
                ✓
              </div>
              <h1 className="mt-4 text-xl font-extrabold text-[#0B1F3A]">
                Periksa email Anda
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Jika <strong className="text-[#0B1F3A]">{email}</strong>{" "}
                terdaftar, tautan reset password telah dikirim. Tautan berlaku
                terbatas.
              </p>
              <Link href="/login" className={`${btnPrimary} mt-6 w-full`}>
                Kembali ke Halaman Masuk
              </Link>
            </div>
          ) : (
            <>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                Pemulihan Akun
              </p>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                Lupa password
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Masukkan alamat email terdaftar Anda dan kami akan mengirim
                tautan untuk mengatur ulang password.
              </p>

              <div className="mt-5">
                {error && <Alert kind="err" text={error} />}
              </div>

              <form onSubmit={onSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Email
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nama@perusahaan.co.id"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={`${btnPrimary} w-full`}
                >
                  {loading ? "Mengirim..." : "Kirim Tautan Reset"}
                </button>
              </form>

              <p className="mt-5 border-t border-[#F1EFEA] pt-4 text-center text-sm text-slate-600">
                Ingat password Anda?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#B45309] underline underline-offset-4 hover:text-[#92400E]"
                >
                  Kembali ke halaman masuk
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
