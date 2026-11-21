"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, ApiError } from "@/lib/api";

// Completes the password reset flow: the email link lands here from the
// backend redirect (routes/web.php password.reset) with token + email.

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const emailFromLink = params.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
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

  if (!token) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-[#0B1F3A]">Tautan tidak valid</h1>
        <p className="mt-2 text-sm text-slate-600">
          Tautan reset tidak lengkap. Minta tautan baru dari halaman{" "}
          <Link href="/forgot-password" className="font-medium text-amber-600">
            lupa password
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8">
      <h1 className="text-xl font-bold text-[#0B1F3A]">Set password baru</h1>
      <p className="mt-1 text-sm text-slate-500">
        Untuk akun <strong>{emailFromLink}</strong>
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
          <label htmlFor="password" className="text-sm font-medium text-slate-700">
            Password baru
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
          />
        </div>
        <div>
          <label
            htmlFor="password_confirmation"
            className="text-sm font-medium text-slate-700"
          >
            Konfirmasi password baru
          </label>
          <input
            id="password_confirmation"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F] disabled:opacity-50"
        >
          {loading ? "Menyimpan…" : "Simpan password baru"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-16">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Memuat…
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
