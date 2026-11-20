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

export default async function HomePage() {
  const featured = await getFeatured();

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-[#0B1F3A] text-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
            <p className="text-sm font-semibold uppercase tracking-widest text-amber-400">
              Jaringan Bisnis B2B Indonesia
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
              Connecting Businesses.{" "}
              <span className="text-amber-400">Empowering Opportunities.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-slate-300">
              JAWARA menghubungkan UMKM, distributor, manufaktur, dan
              enterprise di Salatiga, Semarang, dan Solo — temukan supplier,
              kelola pengadaan, dan bangun koneksi bisnis yang terpercaya.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/directory"
                className="rounded-lg bg-amber-400 px-6 py-3 font-semibold text-[#0B1F3A] transition hover:bg-amber-300"
              >
                Jelajahi Direktori
              </Link>
              <Link
                href="/register"
                className="rounded-lg border border-slate-500 px-6 py-3 font-semibold text-white transition hover:border-amber-400 hover:text-amber-400"
              >
                Daftar Bisnis Anda
              </Link>
            </div>
          </div>
        </section>

        {/* Value props */}
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid gap-8 sm:grid-cols-3">
            {[
              {
                title: "Ditemukan di Google",
                body: "Profil perusahaan Anda terindeks mesin pencari sehingga pembeli baru menemukan bisnis Anda secara organik.",
              },
              {
                title: "Supplier Terverifikasi",
                body: "Verifikasi dokumen legal oleh tim JAWARA memberi kepercayaan sebelum Anda bertransaksi.",
              },
              {
                title: "Pengadaan Terdokumentasi",
                body: "Kirim RFQ, bandingkan penawaran, dan terbitkan purchase order dengan jejak audit yang rapi.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 p-6 transition hover:border-amber-400/60"
              >
                <h2 className="text-lg font-semibold text-[#0B1F3A]">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Featured companies */}
        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#0B1F3A]">
              Perusahaan Terdaftar
            </h2>
            <Link
              href="/directory"
              className="text-sm font-medium text-amber-600 hover:text-amber-700"
            >
              Lihat semua →
            </Link>
          </div>

          {featured.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              Belum ada perusahaan terdaftar. Jadilah yang pertama —{" "}
              <Link href="/register" className="font-medium text-amber-600">
                daftar sekarang
              </Link>
              .
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((company) => (
                <Link
                  key={company.id}
                  href={`/directory/${company.slug}`}
                  className="rounded-xl border border-slate-200 p-5 transition hover:border-amber-400/60 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-[#0B1F3A]">
                      {company.display_name}
                    </h3>
                    <VerificationBadge status={company.verification_status} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                    {company.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    {[company.category, company.location]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
