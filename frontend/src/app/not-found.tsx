import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { btnPrimary, btnSecondary } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-16 sm:px-6"
      >
        <div className="jawara-card w-full max-w-lg rounded-2xl p-8 text-center sm:p-10">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#B45309]">
            404 · Halaman Tidak Ditemukan
          </p>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
            Halaman yang Anda cari tidak tersedia
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Tautan mungkin sudah dipindahkan atau alamat URL kurang tepat. Anda
            dapat kembali ke beranda atau menelusuri direktori bisnis JAWARA.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/" className={btnPrimary}>
              Kembali ke Beranda
            </Link>
            <Link href="/directory" className={btnSecondary}>
              Buka Direktori Bisnis
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
