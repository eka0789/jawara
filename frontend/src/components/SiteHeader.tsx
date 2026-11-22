import Image from "next/image";
import Link from "next/link";
import { HeaderShell, SiteNav } from "@/components/SiteNav";
import { VERIFICATION_LABEL } from "@/lib/types";

export function BrandMark({ tone = "light" }: { tone?: "light" | "dark" }) {
  const isDark = tone === "dark";
  return (
    <span className="inline-flex items-center gap-2.5">
      <Image
        src="/assets/brand/jawara-mark.jpg"
        alt=""
        width={36}
        height={36}
        priority
        className={`h-9 w-9 shrink-0 rounded-lg object-cover ${
          isDark ? "ring-1 ring-white/20" : "ring-1 ring-[#0B1F3A]/10"
        }`}
      />
      <span className="flex flex-col leading-none">
        <span
          className={`text-base font-extrabold tracking-tight ${
            isDark ? "text-white" : "text-[#0B1F3A]"
          }`}
        >
          JAWARA
        </span>
        <span
          className={`mt-0.5 text-[10px] font-semibold tracking-wide ${
            isDark ? "text-slate-300" : "text-slate-600"
          }`}
        >
          B2B Indonesia
        </span>
      </span>
    </span>
  );
}

export function SiteHeader() {
  return (
    <HeaderShell>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="JAWARA Beranda"
          className="inline-flex min-h-[44px] items-center rounded-lg pr-1 transition hover:opacity-90"
        >
          <BrandMark tone="light" />
        </Link>
        <SiteNav />
      </div>
    </HeaderShell>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#1C3354] bg-[#0B1F3A] text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center">
              <BrandMark tone="dark" />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              Platform direktori bisnis, katalog produk, dan pengadaan B2B untuk
              UMKM, distributor, manufaktur, dan enterprise di Jawa Tengah dan
              Indonesia.
            </p>
            <p className="mt-4 font-mono text-xs font-medium text-[#FBBF24]">
              Salatiga · Semarang · Solo
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Eksplorasi
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/directory"
                  className="inline-block py-0.5 text-slate-300 transition hover:text-white"
                >
                  Direktori Bisnis
                </Link>
              </li>
              <li>
                <Link
                  href="/products"
                  className="inline-block py-0.5 text-slate-300 transition hover:text-white"
                >
                  Katalog Produk
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Akun & Pengadaan
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/register"
                  className="inline-block py-0.5 text-slate-300 transition hover:text-white"
                >
                  Daftar Bisnis Baru
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="inline-block py-0.5 text-slate-300 transition hover:text-white"
                >
                  Masuk ke Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="inline-block py-0.5 text-slate-300 transition hover:text-white"
                >
                  Ruang Kerja Organisasi
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>Connecting Businesses. Empowering Opportunities. Building the Future.</p>
          <p>© JAWARA. Seluruh hak cipta dilindungi.</p>
        </div>
      </div>
    </footer>
  );
}

export function VerificationBadge({ status }: { status: string }) {
  // Audit: status rejected/resubmission_required sebelumnya salah tampil
  // sebagai "Belum terverifikasi" — gunakan peta label lengkap.
  const label = VERIFICATION_LABEL[status] ?? "Belum terverifikasi";

  if (status === "verified") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/20">
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-3.5 w-3.5"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8.5l3 3 6-6.5" />
        </svg>
        Terverifikasi
      </span>
    );
  }
  if (status === "pending" || status === "under_review") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-700/20">
        Dalam proses
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 ring-1 ring-inset ring-red-700/20">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-600/20">
      {label}
    </span>
  );
}
