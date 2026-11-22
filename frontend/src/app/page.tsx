import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/Motion";
import { SiteFooter, SiteHeader, VerificationBadge } from "@/components/SiteHeader";
import { btnAccent, btnPrimary, EmptyState } from "@/components/ui";
import { fetchPublic } from "@/lib/api";
import type { DirectoryItem, Paginated } from "@/lib/types";

// AD-9: public homepage is server-rendered and SEO-indexable.
async function getFeatured(): Promise<{ items: DirectoryItem[]; failed: boolean }> {
  "use cache";
  try {
    const res = await fetchPublic<Paginated<DirectoryItem>>("/directory?per_page=6");
    return { items: res.data, failed: false };
  } catch {
    // Audit: sembunyikan section "Perusahaan Terdaftar" saat backend down —
    // jangan tampilkan "belum ada perusahaan" yang menyesatkan.
    return { items: [], failed: true };
  }
}

const WORKFLOW_STEPS = [
  {
    step: "01",
    label: "Profil & Verifikasi",
    detail: "Lengkapi profil usaha dan ajukan verifikasi NIB, SIUP, atau Akta.",
  },
  {
    step: "02",
    label: "Katalog & Discovery",
    detail: "Tampilkan produk, MOQ, dan jasa agar mudah ditemukan pembeli B2B.",
  },
  {
    step: "03",
    label: "RFQ & Penawaran",
    detail: "Kirim permintaan harga dan bandingkan penawaran masuk secara objektif.",
  },
  {
    step: "04",
    label: "Purchase Order",
    detail: "Terbitkan PO dan pantau transisi status pengadaan hingga selesai.",
  },
];

export default async function HomePage() {
  const featured = await getFeatured();
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {/* Hero: Atmospheric Deep Nusantara Navy with original 3D architectural visual */}
        <section className="jawara-hero-surface border-b border-[#1C3354] text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:py-20 lg:grid-cols-[1.15fr_0.95fr] lg:items-center lg:gap-12">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
                Jaringan Bisnis B2B Jawa Tengah & Indonesia
              </p>
              <h1 className="mt-3 text-[clamp(2rem,4.4vw,3.35rem)] font-extrabold leading-[1.1] tracking-tight text-white">
                Connecting Businesses.{" "}
                <span className="text-[#FBBF24]">Empowering Opportunities.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                JAWARA mempertemukan UMKM, distributor, manufaktur, dan
                enterprise di Salatiga, Semarang, dan Solo dalam satu platform
                direktori, katalog produk, dan pengadaan B2B.
              </p>

              {/* Functional directory search */}
              <form
                action="/directory"
                method="get"
                role="search"
                aria-label="Cari perusahaan di direktori JAWARA"
                className="mt-7 flex flex-col gap-2.5 sm:flex-row"
              >
                <label htmlFor="hero-search" className="sr-only">
                  Cari perusahaan, kategori, atau kota
                </label>
                <input
                  id="hero-search"
                  type="search"
                  name="q"
                  placeholder="Cari supplier, manufaktur, kemasan, atau kota..."
                  className="min-h-[48px] flex-1 rounded-lg border border-white/20 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-500 shadow-sm transition focus:border-[#FBBF24] focus:ring-2 focus:ring-[#FBBF24]/40"
                />
                <button type="submit" className={`${btnAccent} min-h-[48px] px-6`}>
                  Cari Supplier
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] items-center font-semibold text-[#FBBF24] underline decoration-[#FBBF24]/50 underline-offset-4 transition hover:text-amber-300 hover:decoration-amber-300"
                >
                  Daftarkan Bisnis Anda
                </Link>
                <Link
                  href="/products"
                  className="inline-flex min-h-[44px] items-center font-medium text-slate-300 transition hover:text-white"
                >
                  Telusuri Katalog Produk
                </Link>
              </div>
            </div>

            {/* Hero 3D visual framed in subtle dark glass container (dose cap: 2nd glass surface) */}
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#10294B]/60 p-2.5 shadow-2xl backdrop-blur-md">
              <div className="overflow-hidden rounded-xl bg-[#071529]">
                <Image
                  src="/assets/hero/jawara-b2b-hero.jpg"
                  alt="Ilustrasi arsitektur jaringan bisnis B2B JAWARA yang saling terhubung"
                  width={800}
                  height={600}
                  priority
                  className="aspect-[4/3] h-auto w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs text-slate-300">
                <span className="font-semibold text-white">
                  Ekosistem Pengadaan Terpadu
                </span>
                <span className="font-mono text-[#FBBF24]">
                  Direktori · RFQ · PO
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Editorial Bento Showcase */}
        <section className="border-b border-[#E5E2DC] bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
            <Reveal>
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  Fondasi Kepercayaan B2B
                </p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
                  Dirancang untuk kebutuhan pengadaan nyata
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Setiap fitur dibangun agar pembeli menemukan mitra yang tepat
                  dan supplier mengelola penawaran dengan rapi.
                </p>
              </div>
            </Reveal>

            <div className="mt-9 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
              {/* Flagship Bento Cell with generated editorial illustration */}
              <Reveal>
                <div className="jawara-card flex h-full flex-col justify-between overflow-hidden rounded-2xl">
                  <div className="grid h-full sm:grid-cols-[1.05fr_0.95fr]">
                    <div className="flex flex-col justify-between p-6 sm:p-8">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#B45309]">
                          01 · KEPERCAYAAN & KEPATUHAN
                        </span>
                        <h3 className="mt-2.5 text-xl font-extrabold tracking-tight text-[#0B1F3A]">
                          Verifikasi Dokumen Legal & Jejak Pengadaan
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-slate-600">
                          Moderator JAWARA meninjau dokumen legal perusahaan
                          (NIB, SIUP, Akta) sebelum memberikan status
                          terverifikasi. Proses RFQ, penawaran, hingga Purchase
                          Order tercatat rapi dalam satu alur.
                        </p>
                      </div>
                      <div className="mt-6">
                        <Link
                          href="/directory?verified=1"
                          className="inline-flex min-h-[44px] items-center font-semibold text-sm text-[#0B1F3A] underline decoration-[#B45309] decoration-2 underline-offset-4 transition hover:text-[#B45309]"
                        >
                          Lihat Supplier Terverifikasi
                        </Link>
                      </div>
                    </div>
                    <div className="bg-[#F8F7F4]">
                      <Image
                        src="/assets/illustrations/jawara-procurement-flow.jpg"
                        alt="Ilustrasi verifikasi legal dan pengadaan terstruktur"
                        width={640}
                        height={480}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </Reveal>

              {/* Stacked Precision Bento Cells */}
              <div className="grid gap-5">
                <Reveal delayMs={80}>
                  <div className="jawara-card rounded-2xl p-6 sm:p-7">
                    <span className="font-mono text-xs font-bold text-[#B45309]">
                      02 · VISIBILITAS ORGANIK
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#0B1F3A]">
                      Profil Terindeks Mesin Pencari
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Halaman profil organisasi dan katalog produk dirender dari
                      server dengan schema terstruktur agar mudah ditemukan
                      calon pembeli B2B di pencarian.
                    </p>
                  </div>
                </Reveal>

                <Reveal delayMs={140}>
                  <div className="jawara-card rounded-2xl p-6 sm:p-7">
                    <span className="font-mono text-xs font-bold text-[#B45309]">
                      03 · KATALOG & STOREFRONT
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#0B1F3A]">
                      Fleksibilitas Harga Publik & Harga Minta
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Tampilkan produk lengkap dengan satuan, MOQ, dan varian.
                      Atur visibilitas harga sesuai strategi penjualan B2B
                      perusahaan Anda.
                    </p>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Stage Real Procurement Workflow Strip */}
        <section className="border-b border-[#E5E2DC] bg-[#F1EFEA]/65">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
            <Reveal>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                    Alur Kerja Platform
                  </p>
                  <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-2xl">
                    Dari profil bisnis hingga Purchase Order
                  </h2>
                </div>
                <Link
                  href="/register"
                  className="inline-flex min-h-[40px] items-center text-sm font-semibold text-[#0B1F3A] underline decoration-[#B45309]/60 underline-offset-4 hover:text-[#B45309]"
                >
                  Mulai dari langkah pertama
                </Link>
              </div>

              <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {WORKFLOW_STEPS.map((item) => (
                  <li
                    key={item.step}
                    className="jawara-card rounded-xl p-5"
                  >
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] font-mono text-xs font-bold text-[#FBBF24]">
                      {item.step}
                    </span>
                    <h3 className="mt-3.5 text-sm font-bold text-[#0B1F3A]">
                      {item.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>

        {/* Featured companies */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <Reveal>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
                  Perusahaan Terdaftar
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Mitra bisnis dan supplier yang telah mempublikasikan profilnya
                  di direktori JAWARA.
                </p>
              </div>
              <Link
                href="/directory"
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#B45309] underline decoration-[#B45309]/40 underline-offset-4 transition hover:text-[#92400E]"
              >
                Lihat seluruh direktori
              </Link>
            </div>

            {featured.failed ? null : featured.items.length === 0 ? (
              <div className="mt-8">
                <EmptyState
                  showIllustration
                  title="Belum ada perusahaan yang tayang di direktori"
                  body="Daftarkan organisasi Anda sekarang agar profil bisnis dan katalog produk Anda dapat ditemukan pembeli B2B."
                  action={
                    <Link href="/register" className={btnPrimary}>
                      Daftarkan Bisnis Pertama
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featured.items.map((company) => (
                  <Link
                    key={company.id}
                    href={`/directory/${company.slug}`}
                    className="jawara-card jawara-card-interactive group flex flex-col justify-between rounded-xl p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold text-[#0B1F3A] transition group-hover:text-[#B45309]">
                          {company.display_name}
                        </h3>
                        <VerificationBadge status={company.verification_status} />
                      </div>
                      <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                        {company.description ||
                          "Profil bisnis terdaftar di JAWARA."}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[#F1EFEA] pt-3 text-xs font-medium text-slate-600">
                      <span className="truncate">
                        {[company.category, company.location]
                          .filter(Boolean)
                          .join(" · ") || "Direktori Umum"}
                      </span>
                      <span className="shrink-0 font-semibold text-[#0B1F3A] group-hover:text-[#B45309]">
                        Profil
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Reveal>
        </section>

        {/* Executive Closing CTA Band */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-20">
          <Reveal>
            <div className="jawara-hero-surface flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#1C3354] p-7 text-white shadow-lg sm:p-10 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  Siap memperluas jaringan supplier atau pembeli Anda?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Buat akun organisasi dalam beberapa menit, unggah katalog
                  produk, dan kelola RFQ secara terstruktur.
                </p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Link href="/register" className={btnAccent}>
                  Buat Akun Bisnis
                </Link>
                <Link
                  href="/products"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/25 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 active:scale-[0.98]"
                >
                  Telusuri Produk
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
