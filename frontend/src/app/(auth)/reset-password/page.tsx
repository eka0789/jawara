"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Alert, btnPrimary, inputClass, Loading } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const emailFromLink = params.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/auth/password/reset", {
        token,
        email: emailFromLink,
        password,
        password_confirmation: passwordConfirmation,
      });
      router.push("/login?reset=ok");
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  // QA audit: a garbage link previously rendered the full form (empty email)
  // and leaked an untranslated backend error on submit. Validate both link
  // parts up-front.
  if (!token || !emailFromLink) {
    return (
      <div className="jawara-card w-full max-w-md rounded-2xl p-8 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-red-700">
          Tautan Kedaluwarsa / Tidak Valid
        </p>
        <h1 className="mt-2 text-xl font-extrabold text-[#0B1F3A]">
          Tautan reset tidak lengkap
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Silakan minta tautan reset baru dari halaman lupa password.
        </p>
        <Link href="/forgot-password" className={`${btnPrimary} mt-6 w-full`}>
          Minta Tautan Baru
        </Link>
      </div>
    );
  }

  return (
    <div className="jawara-card w-full max-w-md rounded-2xl p-7 sm:p-9">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B45309]">
        Keamanan Akun
      </p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
        Atur password baru
      </h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Untuk akun <strong className="text-[#0B1F3A]">{emailFromLink}</strong>
      </p>

      <div className="mt-5">
        {error && <Alert kind="err" text={error} />}
      </div>

      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="reset-password"
              className="block text-sm font-semibold text-slate-800"
            >
              Password baru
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
            id="reset-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="reset-password-confirm"
            className="block text-sm font-semibold text-slate-800"
          >
            Konfirmasi password baru
          </label>
          <input
            id="reset-password-confirm"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Ulangi password baru"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`${btnPrimary} mt-2 w-full`}
        >
          {loading ? "Menyimpan..." : "Simpan Password Baru"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-12 sm:px-6 sm:py-16"
      >
        <Suspense
          fallback={
            <div className="w-full max-w-md">
              <Loading label="Memuat formulir reset password..." />
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
