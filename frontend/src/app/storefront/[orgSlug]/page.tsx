import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

// SEO page with dynamic detail fetch: blocking render per Next 16 [block] option.
export const instant = false;

interface Storefront {
  products: {
    id: string;
    slug: string;
    name: string;
    description: string;
    price: string | null;
    price_visibility: string;
    unit_of_measure: string;
    min_order_quantity: number;
  }[];
  services: {
    id: string;
    slug: string;
    name: string;
    description: string;
    starting_price: string | null;
    price_visibility: string;
  }[];
}

async function getStorefront(orgSlug: string): Promise<Storefront | null> {
  "use cache";
  try {
    const res = await fetchPublic<{ data: Storefront }>(`/storefront/${orgSlug}`);
    return res.data;
  } catch {
    return null;
  }
}

export const metadata = { title: "Storefront Supplier" };

async function Content({ orgSlug }: { orgSlug: string }) {
  const storefront = await getStorefront(orgSlug);

  if (!storefront) {
    return (
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10">
            <h1 className="text-xl font-bold text-[#0B1F3A]">
              Storefront tidak ditemukan
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Supplier yang Anda cari belum mempublikasikan katalog atau tautan sudah berubah.
            </p>
            <Link
              href="/directory"
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
            >
              Kembali ke Direktori
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" className="flex-1 bg-[#F8F7F4]">
      <section className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Link href="/directory" className="hover:text-[#0B1F3A]">
                Direktori Bisnis
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#0B1F3A]">Storefront</span>
            </nav>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
              Katalog Supplier
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {storefront.products.length} produk dan {storefront.services.length} jasa tersedia
            </p>
          </div>
          <Link
            href={`/directory/${orgSlug}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] transition hover:bg-[#F8F7F4]"
          >
            Lihat Profil Perusahaan
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section>
          <h2 className="text-lg font-bold text-[#0B1F3A]">Produk</h2>
          {storefront.products.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              Supplier ini belum mempublikasikan produk.
            </div>
          ) : (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {storefront.products.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-[#E5E2DC] bg-white p-5 transition hover:border-[#0B1F3A]/40 hover:shadow-md"
                >
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A] transition group-hover:text-[#B45309]">
                      {p.name}
                    </h3>
                    <p className="mt-1.5 font-mono text-base font-bold text-[#B45309] tabular-nums">
                      {p.price_visibility === "public"
                        ? formatRupiah(p.price)
                        : "Harga sesuai permintaan"}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {p.description || "Lihat detail produk."}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-[#F1EFEA] pt-3 font-mono text-xs font-medium text-slate-600 tabular-nums">
                    MOQ {p.min_order_quantity} {p.unit_of_measure}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="mt-12">
          <h2 className="text-lg font-bold text-[#0B1F3A]">Jasa</h2>
          {storefront.services.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              Supplier ini belum mempublikasikan layanan jasa.
            </div>
          ) : (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {storefront.services.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-[#E5E2DC] bg-white p-5"
                >
                  <h3 className="text-base font-bold text-[#0B1F3A]">{s.name}</h3>
                  <p className="mt-1.5 font-mono text-base font-bold text-[#B45309] tabular-nums">
                    {s.price_visibility === "public"
                      ? `Mulai ${formatRupiah(s.starting_price)}`
                      : "Harga sesuai permintaan"}
                  </p>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {s.description || "Hubungi supplier untuk detail layanan."}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;

  return (
    <>
      <SiteHeader />
      <Suspense
        fallback={
          <main id="main-content" className="flex-1 bg-[#F8F7F4]">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
              <div className="h-64 rounded-2xl border border-[#E5E2DC] bg-white p-8">
                <div className="h-6 w-1/3 rounded bg-[#F1EFEA]" />
                <div className="mt-4 h-4 w-2/3 rounded bg-[#F1EFEA]" />
              </div>
            </div>
          </main>
        }
      >
        <Content orgSlug={orgSlug} />
      </Suspense>
      <SiteFooter />
    </>
  );
}
