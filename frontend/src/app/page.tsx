import Link from "next/link";
import { SiteFooter, SiteHeader, VerificationBadge } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import type { DirectoryItem, Paginated } from "@/lib/types";

// AD-9: public homepage is server-rendered and SEO-indexable.
// Falls back gracefully when the API is unavailable (local dev before backend start).
async function getFeatured(): Promise<DirectoryItem[]> {
  "use cache";
  try {
    const res = await fetchPublic<Paginated<DirectoryItem>>("/directory?per_page=6");
    return res.data;
  } catch {
    return [];
  }
}

const CAPABILITIES = [
  {
    code: "01",
    title: "Ditemukan di Mesin Pencari",
    body: "Setiap profil bisnis dan katalog produk dipublikasikan dengan struktur SEO dan schema organisasi sehingga pembeli B2B menemukan usaha Anda secara organik.",
  },
  {
    code: "02",
    title: "Verifikasi Dokumen Legal",
    body: "Moderator JAWARA meninjau dokumen legal perusahaan (NIB, SIUP, Akta) sebelum memberikan status terverifikasi, mengurangi risiko saat memilih mitra baru.",
  },
  {
    code: "03",
    title: "Pengadaan Terdokumentasi",
    body: "Buat RFQ, terima dan bandingkan penawaran supplier, lalu terbitkan Purchase Order dalam satu alur transaksi dengan catatan status yang transparan.",
  },
];

const WORKFLOW_STEPS = [
  { step: "1", label: "Profil & Verifikasi", detail: "Lengkapi profil usaha dan ajukan verifikasi NIB/SIUP/Akta." },
  { step: "2", label: "Katalog & Discovery", detail: "Tampilkan produk, MOQ, dan jasa agar ditemukan buyer." },
  { step: "3", label: "RFQ & Penawaran", detail: "Kirim permintaan harga dan bandingkan penawaran masuk." },
  { step: "4", label: "Purchase Order", detail: "Terbitkan PO dan pantau status hingga selesai." },
];

export default async function HomePage() {
  const featured = await getFeatured();

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {/* Hero: Split editorial layout on Deep Nusantara Navy */}
        <section className="border-b border-[#1C3354] bg-[#0B1F3A] text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.25fr_0.95fr] lg:items-center lg:gap-12">
            <div>
              <p className="text-sm font-semibold text-[#FBBF24]">
                Jaringan Bisnis B2B Jawa Tengah & Indonesia
              </p>
              <h1 className="mt-3 text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.12] tracking-tight text-white">
                Connecting Businesses.{" "}
                <span className="text-[#FBBF24]">Empowering Opportunities.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                JAWARA mempertemukan UMKM, distributor, manufaktur, dan
                enterprise di Salatiga, Semarang, dan Solo dalam satu platform
                direktori, katalog produk, dan pengadaan B2B.
              </p>

              {/* Functional directory search directly from hero */}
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
                  className="min-h-[48px] flex-1 rounded-lg border border-white/20 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#FBBF24] focus:ring-2 focus:ring-[#FBBF24]/40"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg bg-[#F59E0B] px-6 py-3 text-sm font-bold text-[#0B1F3A] transition hover:bg-[#FBBF24] active:bg-[#D97706]"
                >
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
                  Lihat Katalog Produk
                </Link>
              </div>
            </div>

            {/* Structured platform workflow panel */}
            <div className="rounded-2xl border border-white/15 bg-[#10294B] p-6 sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <h2 className="text-sm font-bold text-white">
                  Alur Transaksi di JAWARA
                </h2>
                <span className="font-mono text-xs text-[#FBBF24]">
                  B2B Workflow
                </span>
              </div>
              <ol className="mt-5 space-y-4">
                {WORKFLOW_STEPS.map((item) => (
                  <li key={item.step} className="flex items-start gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FBBF24]/15 font-mono text-xs font-bold text-[#FBBF24] ring-1 ring-inset ring-[#FBBF24]/30">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Value Proposition: Asymmetric editorial rhythm */}
        <section className="border-b border-[#E5E2DC] bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[0.85fr_1.35fr] lg:gap-14">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
                Dirancang untuk kebutuhan pengadaan nyata
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Bukan sekadar daftar kontak. JAWARA menyatukan identitas bisnis
                yang terverifikasi dengan proses permintaan penawaran dan
                pembelian yang rapi.
              </p>
              <div className="mt-6">
                <Link
                  href="/directory"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] transition hover:bg-[#0B1F3A] hover:text-white"
                >
                  Buka Direktori Bisnis
                </Link>
              </div>
            </div>

            <div className="divide-y divide-[#E5E2DC] border-y border-[#E5E2DC]">
              {CAPABILITIES.map((item) => (
                <div
                  key={item.code}
                  className="grid gap-3 py-6 sm:grid-cols-[3.5rem_1fr] sm:items-start"
                >
                  <span className="font-mono text-sm font-semibold text-[#B45309]">
                    {item.code}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured companies */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
                Perusahaan Terdaftar
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Mitra bisnis dan supplier yang telah mempublikasikan profilnya di
                direktori JAWARA.
              </p>
            </div>
            <Link
              href="/directory"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#B45309] underline decoration-[#B45309]/40 underline-offset-4 transition hover:text-[#92400E]"
            >
              Lihat seluruh direktori
            </Link>
          </div>

          {featured.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <p className="text-base font-semibold text-[#0B1F3A]">
                Belum ada perusahaan yang tayang di direktori
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                Daftarkan organisasi Anda sekarang agar profil bisnis dan katalog
                produk Anda dapat ditemukan pembeli B2B.
              </p>
              <Link
                href="/register"
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
              >
                Daftarkan Bisnis Pertama
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((company) => (
                <Link
                  key={company.id}
                  href={`/directory/${company.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-[#E5E2DC] bg-white p-5 transition hover:border-[#0B1F3A]/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-bold text-[#0B1F3A] transition group-hover:text-[#B45309]">
                        {company.display_name}
                      </h3>
                      <VerificationBadge status={company.verification_status} />
                    </div>
                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {company.description || "Profil bisnis terdaftar di JAWARA."}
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
        </section>

        {/* Closing Action Band */}
        <section className="border-t border-[#E5E2DC] bg-[#F1EFEA]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:py-14">
            <div className="max-w-xl">
              <h2 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-2xl">
                Siap memperluas jaringan supplier atau pembeli Anda?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Buat akun organisasi dalam beberapa menit, unggah katalog produk,
                dan kelola RFQ secara terstruktur.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/register"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
              >
                Buat Akun Bisnis
              </Link>
              <Link
                href="/products"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-[#0B1F3A] transition hover:border-slate-400 hover:bg-[#F8F7F4]"
              >
                Telusuri Produk
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
