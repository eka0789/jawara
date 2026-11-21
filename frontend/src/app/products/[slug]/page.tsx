import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

// SEO page with dynamic detail fetch: blocking render per Next 16 [block] option.
export const instant = false;

interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  unit_of_measure: string;
  min_order_quantity: number;
  price: string | null;
  price_visibility: string;
  currency: string;
  category: string | null;
  organization: { name: string; slug: string } | null;
  variants?: { id: string; name: string; sku: string | null; price: string | null }[];
}

async function getProduct(slug: string): Promise<ProductDetail | null> {
  "use cache";
  try {
    const res = await fetchPublic<{ data: ProductDetail }>(`/products/${slug}`);
    return res.data;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) return { title: "Produk tidak ditemukan" };

  return {
    title: product.name,
    description: product.description?.slice(0, 160) ?? undefined,
    alternates: { canonical: `/products/${product.slug}` },
  };
}

async function Content({ slug }: { slug: string }) {
  const product = await getProduct(slug);
  if (!product) notFound();

    return (
      <main className="flex-1 bg-slate-50">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <p className="text-xs text-slate-500">{product.category ?? "Tanpa kategori"}</p>
            <h1 className="mt-1 text-3xl font-bold text-[#0B1F3A]">{product.name}</h1>
            <p className="mt-2 text-xl font-semibold text-amber-700">
              {product.price_visibility === "public" ? formatRupiah(product.price) : "Hubungi untuk harga"}
            </p>

            {product.description && (
              <p className="mt-4 whitespace-pre-line leading-relaxed text-slate-700">{product.description}</p>
            )}

            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 px-4 py-3">
                <dt className="text-xs font-medium text-slate-500">MOQ</dt>
                <dd className="text-sm text-slate-800">{product.min_order_quantity} {product.unit_of_measure}</dd>
              </div>
              <div className="rounded-lg bg-slate-50 px-4 py-3">
                <dt className="text-xs font-medium text-slate-500">Supplier</dt>
                <dd className="text-sm text-slate-800">
                  {product.organization ? (
                    <a href={`/directory/${product.organization.slug}`} className="font-medium text-amber-600">
                      {product.organization.name}
                    </a>
                  ) : "—"}
                </dd>
              </div>
            </dl>

            {(product.variants?.length ?? 0) > 0 && (
              <div className="mt-6">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Varian</h2>
                <ul className="mt-2 space-y-1 text-sm text-slate-700">
                  {product.variants!.map((v) => (
                    <li key={v.id}>• {v.name}{v.sku ? ` (${v.sku})` : ""} — {v.price ? formatRupiah(v.price) : "harga minta"}</li>
                  ))}
                </ul>
              </div>
            )}

            {product.organization && (
              <a
                href={`/storefront/${product.organization.slug}`}
                className="mt-6 inline-block rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132c4f]"
              >
                Lihat semua produk supplier ini
              </a>
            )}
          </div>
        </div>
      </main>
    );
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <>
      <SiteHeader />
      <Suspense
        fallback={
          <main className="flex-1 bg-slate-50">
            <div className="mx-auto max-w-4xl px-4 py-10">
              <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
            </div>
          </main>
        }
      >
        <Content slug={slug} />
      </Suspense>
      <SiteFooter />
    </>
  );
}
