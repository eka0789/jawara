import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

// SEO page with dynamic detail fetch: blocking render per Next 16 [block] option.
export const instant = false;

interface Storefront {
  products: { id: string; slug: string; name: string; description: string; price: string | null; price_visibility: string; unit_of_measure: string; min_order_quantity: number }[];
  services: { id: string; slug: string; name: string; description: string; starting_price: string | null; price_visibility: string }[];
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

export const metadata = { title: "Storefront" };

async function Content({ orgSlug }: { orgSlug: string }) {
  const storefront = await getStorefront(orgSlug);

    if (!storefront) {
      return (
        <main className="flex-1 bg-slate-50 p-16 text-center text-sm text-slate-500">
          Storefront tidak ditemukan.
        </main>
      );
    }

    return (
      <main className="flex-1 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h1 className="text-3xl font-bold text-[#0B1F3A]">Katalog Supplier</h1>

          <h2 className="mb-3 mt-8 text-lg font-semibold text-[#0B1F3A]">Produk</h2>
          {storefront.products.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada produk.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {storefront.products.map((p) => (
                <Link key={p.id} href={`/products/${p.slug}`} className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-amber-400/60">
                  <h3 className="font-semibold text-[#0B1F3A]">{p.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-amber-700">
                    {p.price_visibility === "public" ? formatRupiah(p.price) : "Harga minta"}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.description}</p>
                  <p className="mt-2 text-xs text-slate-500">MOQ {p.min_order_quantity} {p.unit_of_measure}</p>
                </Link>
              ))}
            </div>
          )}

          <h2 className="mb-3 mt-10 text-lg font-semibold text-[#0B1F3A]">Jasa</h2>
          {storefront.services.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada jasa.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {storefront.services.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="font-semibold text-[#0B1F3A]">{s.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-amber-700">
                    {s.price_visibility === "public" ? `Mulai ${formatRupiah(s.starting_price)}` : "Harga minta"}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{s.description}</p>
                </div>
              ))}
            </div>
          )}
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
          <main className="flex-1 bg-slate-50">
            <div className="mx-auto max-w-6xl px-4 py-10">
              <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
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
