"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Alert, btnPrimary, inputClass } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// useSearchParams() wajib di dalam <Suspense> agar prerender produksi lolos.
export default function RegisterPage() {
  return (
    <main
      id="main-content"
      className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-10 sm:px-6 sm:py-16"
    >
      <Suspense fallback={<div className="w-full max-w-md text-sm text-slate-500">Memuat...</div>}>
        <RegisterForm />
      </Suspense>
    </main>
  );
}

function RegisterForm() {
  const searchParams = useSearchParams();
  // Tier 3: referral attribution — /join/[code] lands here with ?ref=CODE.
  const referralCode = searchParams.get("ref");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [success, setSuccess] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [resentError, setResentError] = useState(false);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await api.post("/auth/register", {
        ...form,
        referral_code: referralCode ?? undefined,
      });
      setSuccess(true);
    } catch (err) {
      if (err instanceof ApiError) {
        // Satu sumber kebenaran: field errors ATAU banner (pola login) —
        // bukan keduanya, yang membuat pesan ganda.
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
        {success ? (
          <div className="jawara-card w-full max-w-md rounded-2xl border-emerald-200 p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-xl font-bold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
              ✓
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-[#0B1F3A]">
              Registrasi berhasil
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Kami telah mengirim email verifikasi ke{" "}
              <strong className="text-[#0B1F3A]">{form.email}</strong>. Klik
              tautan di email untuk mengaktifkan akun Anda.
            </p>
            <button
              type="button"
              onClick={async () => {
                setResending(true);
                setResentError(false);
                try {
                  await api.post("/auth/email/resend");
                  setResent(true);
                } catch {
                  setResentError(true);
                } finally {
                  setResending(false);
                }
              }}
              disabled={resending || resent}
              className="mt-5 w-full rounded-lg border border-amber-400 px-6 py-2.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-50 disabled:opacity-50"
            >
              {resent
                ? "Email verifikasi dikirim ulang"
                : resending
                  ? "Mengirim..."
                  : resentError
                    ? "Gagal mengirim — coba lagi"
                    : "Kirim ulang email verifikasi"}
            </button>
            <Link href="/login" className={`${btnPrimary} mt-3 w-full`}>
              Ke Halaman Masuk
            </Link>
          </div>
        ) : (
          <div className="jawara-card grid w-full max-w-4xl overflow-hidden rounded-2xl lg:grid-cols-[0.95fr_1.15fr]">
            <div className="jawara-hero-surface flex flex-col justify-between p-7 text-white sm:p-9">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
                  Mulai Bergabung
                </p>
                <h1 className="mt-3 text-2xl font-extrabold leading-tight text-white">
                  Daftarkan akun untuk mulai membangun profil bisnis Anda
                </h1>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                  <li>• Buat organisasi dan kelola profil direktori publik</li>
                  <li>• Ajukan verifikasi dokumen legal (NIB, SIUP, Akta)</li>
                  <li>• Kirim RFQ atau tawarkan katalog produk ke pembeli B2B</li>
                </ul>
                <div className="mt-6 hidden overflow-hidden rounded-xl border border-white/15 bg-[#071529] sm:block">
                  <Image
                    src="/assets/hero/jawara-b2b-hero.jpg"
                    alt=""
                    width={600}
                    height={450}
                    className="aspect-[16/10] h-auto w-full object-cover"
                  />
                </div>
              </div>
              <div className="mt-7 border-t border-white/15 pt-5 text-xs text-slate-300">
                Sudah memiliki akun JAWARA?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#FBBF24] underline underline-offset-4 hover:text-amber-300"
                >
                  Masuk di sini
                </Link>
              </div>
            </div>

            <div className="p-7 sm:p-9">
              <h2 className="text-xl font-extrabold tracking-tight text-[#0B1F3A]">
                Daftar Akun JAWARA
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Lengkapi data diri Anda sebagai penanggung jawab awal.
              </p>

              <div className="mt-5">
                {error && <Alert kind="err" text={error} />}
              </div>

              <form onSubmit={onSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Nama lengkap
                  </label>
                  <input
                    id="reg-name"
                    autoComplete="name"
                    required
                    placeholder="Nama lengkap Anda"
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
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
                    htmlFor="reg-email"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Email bisnis atau pribadi
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="nama@perusahaan.co.id"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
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
                      htmlFor="reg-password"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-xs font-semibold text-[#B45309] transition hover:text-[#92400E]"
                    >
                      {showPassword ? "Sembunyikan" : "Tampilkan"}
                    </button>
                  </div>
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    placeholder="Minimal 8 karakter"
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                    className={inputClass}
                  />
                  <p className="mt-1.5 text-xs text-slate-600">
                    Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.
                  </p>
                  {fieldErrors.password && (
                    <p className="mt-1 text-xs font-medium text-red-700">
                      {fieldErrors.password[0]}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`${btnPrimary} mt-2 w-full`}
                >
                  {loading ? "Memproses..." : "Buat Akun"}
                </button>
              </form>
            </div>
          </div>
        )}
    </>
  );
}
