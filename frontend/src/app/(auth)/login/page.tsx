"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Alert, btnPrimary, inputClass } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await api.post("/auth/login", { email, password });
      router.push("/dashboard");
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
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-10 sm:px-6 sm:py-16"
      >
        <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm lg:grid-cols-[0.95fr_1.15fr]">
          {/* Context panel */}
          <div className="flex flex-col justify-between bg-[#0B1F3A] p-7 text-white sm:p-9">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
                Ruang Kerja B2B
              </p>
              <h1 className="mt-3 text-2xl font-extrabold leading-tight text-white">
                Kelola profil, katalog, dan pengadaan organisasi Anda
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Masuk untuk menanggapi RFQ, membandingkan penawaran supplier,
                menerbitkan Purchase Order, dan berkomunikasi langsung dengan
                mitra bisnis.
              </p>
            </div>
            <div className="mt-8 border-t border-white/15 pt-5 text-xs text-slate-300">
              Belum mendaftarkan perusahaan Anda?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#FBBF24] underline underline-offset-4 hover:text-amber-300"
              >
                Daftar akun baru
              </Link>
            </div>
          </div>

          {/* Login form */}
          <div className="p-7 sm:p-9">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Masuk ke JAWARA</h2>
            <p className="mt-1 text-sm text-slate-600">
              Gunakan email dan password akun yang telah terdaftar.
            </p>

            <div className="mt-5">
              {error && <Alert kind="err" text={error} />}
            </div>

            <form onSubmit={onSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="nama@perusahaan.co.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-red-700">
                    {fieldErrors.email[0]}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-xs font-semibold text-[#B45309] hover:text-[#92400E]"
                  >
                    {showPassword ? "Sembunyikan" : "Tampilkan"}
                  </button>
                </div>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Masukkan password Anda"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs font-medium text-red-700">
                    {fieldErrors.password[0]}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`${btnPrimary} mt-2 w-full`}
              >
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
