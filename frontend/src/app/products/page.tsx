import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import { formatRupiah } from "@/lib/format";

// Search-driven public page: blocking render for fresh results.
export const instant = false;

interface PublicProduct {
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

  let list: { data: PublicProduct[]; meta: { total: number; current_page: number; last_page: number } } = {
    data: [],
    meta: { total: 0, current_page: 1, last_page: 1 },
  };
  let categories: { id: number; name: string; slug: string }[] = [];

  try {
    const [res, cats] = await Promise.all([
      fetchPublic<typeof list>(`/products?${qs.toString()}`),
      fetchPublic<{ data: typeof categories }>("/product-categories"),
    ]);
    list = res;
    categories = cats.data;
  } catch {
    // graceful empty state
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h1 className="text-3xl font-bold text-[#0B1F3A]">Katalog Produk</h1>
          <p className="mt-2 text-sm text-slate-600">{list.meta.total} produk dari supplier JAWARA</p>

          <form action="/products" method="get" className="mt-6 flex gap-2">
            <input
              type="search"
              name="q"
              defaultValue={params.q}
              placeholder="Cari produk…"
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
            <button type="submit" className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white">
              Cari
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/products" className={`rounded-full px-3 py-1.5 text-xs font-medium ${!params.category ? "bg-[#0B1F3A] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              Semua
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${params.category === c.slug ? "bg-[#0B1F3A] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {c.name}
              </Link>
            ))}
          </div>

          {list.data.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              Tidak ada produk yang cocok.
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.data.map((p) => (
                <Link key={p.id} href={`/products/${p.slug}`} className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-amber-400/60">
                  <h2 className="font-semibold text-[#0B1F3A]">{p.name}</h2>
                  <p className="mt-1 text-sm font-semibold text-amber-700">
                    {p.price_visibility === "public" ? formatRupiah(p.price) : "Harga minta"}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.description}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    MOQ {p.min_order_quantity} {p.unit_of_measure}
                    {p.organization && <> · {p.organization.name}</>}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {list.meta.last_page > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: list.meta.last_page }, (_, i) => i + 1).map((page) => {
                const q = new URLSearchParams();
                if (params.q) q.set("q", params.q);
                if (params.category) q.set("category", params.category);
                q.set("page", String(page));
                return (
                  <Link
                    key={page}
                    href={`/products?${q.toString()}`}
                    className={`rounded-lg px-3.5 py-2 text-sm font-medium ${page === list.meta.current_page ? "bg-[#0B1F3A] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
                  >
                    {page}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
