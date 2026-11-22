import Image from "next/image";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

// Search-driven public page: blocking render for fresh results.
export const instant = false;

interface PublicProduct {
  featured?: boolean;
  id: string;
  slug: string;
  name: string;
  description: string;
  unit_of_measure: string;
  min_order_quantity: number;
  price: string | null;
  price_visibility: string;
  currency: string;
  category: string | null;
  organization: { name: string; slug: string } | null;
}

interface SearchParams {
  q?: string;
  category?: string;
  page?: string;
}

// Public product catalog (FR-5/FR-9, server-first SEO per AD-9).
export const metadata = {
  title: "Katalog Produk",
  description: "Temukan produk B2B dari supplier terverifikasi di Jawa Tengah.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category) qs.set("category", params.category);
  if (params.page) qs.set("page", params.page);
  qs.set("per_page", "12");

  let list: {
    data: PublicProduct[];
    meta: { total: number; current_page: number; last_page: number };
  } = {
    data: [],
    meta: { total: 0, current_page: 1, last_page: 1 },
  };
  let categories: { id: number; name: string; slug: string }[] = [];
  let failed = false;

  try {
    const [res, cats] = await Promise.all([
      fetchPublic<typeof list>(`/products?${qs.toString()}`),
      fetchPublic<{ data: typeof categories }>("/product-categories"),
    ]);
    list = res;
    categories = cats.data;
  } catch {
    // Audit: tandai gagal — jangan tampilkan "katalog kosong" saat backend down.
    failed = true;
  }

  const hasFilters = Boolean(params.q || params.category);

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        {failed && (
          <div className="border-b border-red-200 bg-red-50">
            <div className="mx-auto max-w-6xl px-4 py-3 text-sm font-medium text-red-800 sm:px-6">
              Gagal memuat katalog — server backend tidak terjangkau. Silakan
              coba beberapa saat lagi.
            </div>
          </div>
        )}
        <section className="border-b border-[#E5E2DC] bg-white">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
                  Katalog Produk
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {list.meta.total}
                  </span>{" "}
                  produk dari supplier terdaftar di JAWARA
                </p>
              </div>
              {hasFilters && (
                <Link
                  href="/products"
                  className="inline-flex min-h-[40px] items-center text-xs font-semibold text-[#B45309] underline underline-offset-4 hover:text-[#92400E]"
                >
                  Hapus filter
                </Link>
              )}
            </div>

            <form
              action="/products"
              method="get"
              role="search"
              aria-label="Cari produk B2B"
              className="mt-6 flex flex-col gap-2.5 sm:flex-row"
            >
              {params.category && (
                <input type="hidden" name="category" value={params.category} />
              )}
              <label htmlFor="products-search" className="sr-only">
                Cari produk
              </label>
              <input
                id="products-search"
                type="search"
                name="q"
                defaultValue={params.q}
                placeholder="Cari nama produk, bahan baku, atau spesifikasi..."
                className="min-h-[46px] flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25"
              />
              <button
                type="submit"
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
              >
                Cari
              </button>
            </form>

            {categories.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F1EFEA] pt-4">
                <span className="mr-1 text-xs font-semibold text-slate-600">
                  Kategori:
                </span>
                <Link
                  href={params.q ? `/products?q=${encodeURIComponent(params.q)}` : "/products"}
                  className={`inline-flex min-h-[38px] items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    !params.category
                      ? "bg-[#0B1F3A] text-white"
                      : "border border-[#E5E2DC] bg-white text-slate-700 hover:bg-[#F8F7F4]"
                  }`}
                >
                  Semua
                </Link>
                {categories.map((c) => {
                  const active = params.category === c.slug;
                  const catQs = new URLSearchParams();
                  if (params.q) catQs.set("q", params.q);
                  if (!active) catQs.set("category", c.slug);
                  return (
                    <Link
                      key={c.id}
                      href={catQs.toString() ? `/products?${catQs.toString()}` : "/products"}
                      className={`inline-flex min-h-[38px] items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-[#0B1F3A] text-white"
                          : "border border-[#E5E2DC] bg-white text-slate-700 hover:bg-[#F8F7F4]"
                      }`}
                    >
                      {c.name}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          {list.data.length === 0 ? (
            <div className="jawara-card rounded-2xl border-dashed border-slate-300 px-6 py-12 text-center">
              <div className="mx-auto mb-4 w-36 overflow-hidden rounded-xl">
                <Image
                  src="/assets/illustrations/jawara-empty-state.jpg"
                  alt=""
                  width={288}
                  height={216}
                  className="h-auto w-full object-contain"
                />
              </div>
              <p className="text-base font-bold text-[#0B1F3A]">
                Tidak ada produk yang cocok
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                Coba gunakan kata kunci lain atau lihat semua produk yang tersedia.
              </p>
              {hasFilters && (
                <Link
                  href="/products"
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F] active:scale-[0.98]"
                >
                  Tampilkan Semua Produk
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.data.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="jawara-card jawara-card-interactive group flex flex-col justify-between rounded-xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        {p.category ?? "Produk B2B"}
                      </span>
                      <span className="rounded-md bg-[#F1EFEA] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0B1F3A] tabular-nums">
                        MOQ {p.min_order_quantity} {p.unit_of_measure}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-bold text-[#0B1F3A] transition group-hover:text-[#B45309]">
                      {p.name}
                    </h2>
                    <p className="mt-1.5 font-mono text-base font-bold text-[#B45309] tabular-nums">
                      {p.price_visibility === "public"
                        ? formatRupiah(p.price)
                        : "Harga sesuai permintaan"}
                    </p>
                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {p.description || "Lihat detail produk untuk spesifikasi lengkap."}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#F1EFEA] pt-3 text-xs font-medium text-slate-600">
                    <span className="truncate">
                      {p.organization?.name ?? "Supplier JAWARA"}
                    </span>
                    <span className="shrink-0 font-semibold text-[#0B1F3A] group-hover:text-[#B45309]">
                      Detail
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {list.meta.last_page > 1 && (
            <nav
              aria-label="Navigasi halaman katalog"
              className="mt-10 flex flex-wrap justify-center gap-2"
            >
              {Array.from({ length: list.meta.last_page }, (_, i) => i + 1).map(
                (page) => {
                  const q = new URLSearchParams();
                  if (params.q) q.set("q", params.q);
                  if (params.category) q.set("category", params.category);
                  q.set("page", String(page));
                  return (
                    <Link
                      key={page}
                      href={`/products?${q.toString()}`}
                      aria-current={
                        page === list.meta.current_page ? "page" : undefined
                      }
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-3.5 text-sm font-semibold tabular-nums transition ${
                        page === list.meta.current_page
                          ? "bg-[#0B1F3A] text-white"
                          : "border border-[#E5E2DC] bg-white text-slate-700 hover:bg-[#F1EFEA]"
                      }`}
                    >
                      {page}
                    </Link>
                  );
                }
              )}
            </nav>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
