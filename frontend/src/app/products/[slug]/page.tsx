import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ProductInquiryForm } from "@/components/public/ProductInquiryForm";
import { ReportDialog } from "@/components/public/ReportDialog";
import { API_URL, fetchPublic } from "@/lib/api";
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
  images?: { path: string; is_primary: boolean }[];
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
    <main id="main-content" className="flex-1 bg-[#F8F7F4]">
      <section className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Link href="/" className="hover:text-[#0B1F3A]">
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/products" className="hover:text-[#0B1F3A]">
              Katalog Produk
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-[#0B1F3A]">{product.name}</span>
          </nav>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-600">
            {product.category ?? "Produk B2B"}
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-3 font-mono text-2xl font-bold text-[#B45309] tabular-nums">
            {product.price_visibility === "public"
              ? formatRupiah(product.price)
              : "Hubungi supplier untuk harga"}
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* FR-5 gap closure: galeri gambar produk (primary dulu). */}
          {(product.images?.length ?? 0) > 0 && (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[...product.images!]
                  .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
                  .map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={img.path}
                      src={`${API_URL}/storage/${img.path}`}
                      alt={`Gambar ${i + 1} produk ${product.name}`}
                      className="aspect-square w-full rounded-xl border border-[#E5E2DC] object-cover"
                    />
                  ))}
              </div>
            </div>
          )}

          <div className="jawara-card rounded-2xl p-6 sm:p-8">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Deskripsi Produk
            </h2>
            {product.description ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                {product.description}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                Belum ada deskripsi tambahan untuk produk ini.
              </p>
            )}
            <div className="mt-4 border-t border-[#F1EFEA] pt-3">
              <ReportDialog
                subjectType="product"
                subjectId={product.id}
                subjectLabel={product.name}
              />
            </div>
          </div>

          {(product.variants?.length ?? 0) > 0 && (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
                Varian Tersedia
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E2DC] text-left text-xs font-semibold text-slate-600">
                      <th className="pb-2.5 pr-4">Varian</th>
                      <th className="pb-2.5 pr-4">SKU</th>
                      <th className="pb-2.5 text-right">Harga</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA]">
                    {product.variants!.map((v) => (
                      <tr key={v.id}>
                        <td className="py-3 pr-4 font-semibold text-[#0B1F3A]">
                          {v.name}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                          {v.sku ?? "-"}
                        </td>
                        <td className="py-3 text-right font-mono font-semibold text-[#B45309] tabular-nums">
                          {v.price ? formatRupiah(v.price) : "Harga minta"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Ringkasan Pemesanan
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-[#F8F7F4] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">
                  Minimum Order (MOQ)
                </dt>
                <dd className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                  {product.min_order_quantity} {product.unit_of_measure}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#F8F7F4] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">Mata Uang</dt>
                <dd className="font-mono font-semibold text-[#0B1F3A]">
                  {product.currency || "IDR"}
                </dd>
              </div>
              <div className="rounded-lg bg-[#F8F7F4] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">Supplier</dt>
                <dd className="mt-1">
                  {product.organization ? (
                    <Link
                      href={`/directory/${product.organization.slug}`}
                      className="font-semibold text-[#B45309] underline decoration-[#B45309]/40 underline-offset-2 hover:text-[#92400E]"
                    >
                      {product.organization.name}
                    </Link>
                  ) : (
                    <span className="text-slate-600">-</span>
                  )}
                </dd>
              </div>
            </dl>

            {product.organization && (
              <div className="mt-5 flex flex-col gap-2.5">
                <Link
                  href={`/storefront/${product.organization.slug}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
                >
                  Lihat Semua Produk Supplier
                </Link>
                <Link
                  href={`/directory/${product.organization.slug}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] transition hover:bg-[#F8F7F4]"
                >
                  Buka Profil Perusahaan
                </Link>
              </div>
            )}
          </div>

          {/* FR-5 gap closure: jalur inquiry publik kini terhubung. */}
          <ProductInquiryForm productId={product.id} productName={product.name} />
        </aside>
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
          <main id="main-content" className="flex-1 bg-[#F8F7F4]">
            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
              <div className="h-64 rounded-2xl border border-[#E5E2DC] bg-white p-8">
                <div className="h-6 w-1/3 rounded bg-[#F1EFEA]" />
                <div className="mt-4 h-4 w-2/3 rounded bg-[#F1EFEA]" />
              </div>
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
