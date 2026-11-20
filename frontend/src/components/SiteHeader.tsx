import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-sm font-bold text-amber-400">
            J
          </span>
          <span className="text-lg font-bold tracking-tight text-[#0B1F3A]">
            JAWARA
          </span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link
            href="/directory"
            className="text-slate-600 transition hover:text-[#0B1F3A]"
          >
            Direktori Bisnis
          </Link>
          <Link
            href="/login"
            className="text-slate-600 transition hover:text-[#0B1F3A]"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-[#0B1F3A] px-4 py-2 font-medium text-white transition hover:bg-[#132c4f]"
          >
            Daftar
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-[#0B1F3A] py-10 text-slate-300">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-sm font-bold text-[#0B1F3A]">
            J
          </span>
          <span className="text-lg font-bold text-white">JAWARA</span>
        </div>
        <p className="mt-3 max-w-xl text-sm">
          Connecting Businesses. Empowering Opportunities. Building the Future.
        </p>
        <p className="mt-4 text-xs text-slate-400">
          © JAWARA. Salatiga · Semarang · Solo.
        </p>
      </div>
    </footer>
  );
}

export function VerificationBadge({ status }: { status: string }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        ✓ Terverifikasi
      </span>
    );
  }
  if (status === "pending" || status === "under_review") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
        Dalam proses
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
      Belum terverifikasi
    </span>
  );
}