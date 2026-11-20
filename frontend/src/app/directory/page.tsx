import Link from "next/link";
import { SiteFooter, SiteHeader, VerificationBadge } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import type { DirectoryItem, Paginated } from "@/lib/types";

interface SearchParams {
  q?: string;
  category?: string;
  location?: string;
  verified?: string;
  page?: string;
}

interface FilterOption {
  id: number;
  name: string;
  slug: string;
  city?: string | null;
}

export const instant = false;

async function getData(params: SearchParams) {
  "use cache";
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category) qs.set("category", params.category);
  if (params.location) qs.set("location", params.location);
  if (params.verified) qs.set("verified", params.verified);
  if (params.page) qs.set("page", params.page);
  qs.set("per_page", "12");

  try {
    const [list, categories, locations] = await Promise.all([
      fetchPublic<Paginated<DirectoryItem>>(`/directory?${qs.toString()}`),
      fetchPublic<{ data: FilterOption[] }>("/directory/categories"),
      fetchPublic<{ data: FilterOption[] }>("/directory/locations"),
    ]);
    return { list, categories: categories.data, locations: locations.data };
  } catch {
    return {
      list: { data: [] as DirectoryItem[], meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 } },
      categories: [] as FilterOption[],
      locations: [] as FilterOption[],
    };
  }
}

function FilterLink({
  label,
  active,
  params,
}: {
  label: string;
  active: boolean;
  params: SearchParams;
}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && k !== "page") qs.set(k, v);
  }
  const href = qs.toString() ? `/directory?${qs.toString()}` : "/directory";

  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "bg-[#0B1F3A] text-white"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
      }`}
    >
      {label}
    </Link>
  );
}

function buildPageHref(params: SearchParams, page: number): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && k !== "page") qs.set(k, v);
  }
  qs.set("page", String(page));
  return `/directory?${qs.toString()}`;
}

export const metadata = {
  title: "Direktori Bisnis",
  description:
    "Temukan perusahaan dan supplier terverifikasi di Jawa Tengah — manufaktur, F&B, kemasan, konstruksi, dan lebih banyak kategori.",
};

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { list, categories, locations } = await getData(params);

  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h1 className="text-3xl font-bold text-[#0B1F3A]">Direktori Bisnis</h1>
          <p className="mt-2 text-sm text-slate-600">
            {list.meta.total} perusahaan terdaftar di JAWARA
          </p>

          {/* Search */}
          <form action="/directory" method="get" className="mt-6 flex gap-2">
            <input
              type="search"
              name="q"
              defaultValue={params.q}
              placeholder="Cari perusahaan atau produk…"
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132c4f]"
            >
              Cari
            </button>
          </form>

          {/* Filters */}
          <div className="mt-4 flex flex-wrap gap-2">
            <FilterLink label="Semua" active={!params.category && !params.location && !params.verified} params={{}} />
            {categories.slice(0, 10).map((c) => (
              <FilterLink
                key={c.id}
                label={c.name}
                active={params.category === c.slug}
                params={{ ...params, category: c.slug }}
              />
            ))}
            {locations
              .filter((l) => l.city)
              .map((l) => (
                <FilterLink
                  key={l.id}
                  label={l.city ?? l.name}
                  active={params.location === l.slug}
                  params={{ ...params, location: l.slug }}
                />
              ))}
            <FilterLink
              label="Terverifikasi"
              active={params.verified === "1"}
              params={{ ...params, verified: "1" }}
            />
          </div>

          {/* Results */}
          {list.data.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="font-medium text-slate-700">
                Tidak ada perusahaan yang cocok
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Coba ubah kata kunci atau hapus filter.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.data.map((company) => (
                <Link
                  key={company.id}
                  href={`/directory/${company.slug}`}
                  className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-amber-400/60 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-[#0B1F3A]">
                      {company.display_name}
                    </h2>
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

          {/* Pagination */}
          {list.meta.last_page > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: list.meta.last_page }, (_, i) => i + 1).map(
                (page) => (
                  <Link
                    key={page}
                    href={buildPageHref(params, page)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                      page === list.meta.current_page
                        ? "bg-[#0B1F3A] text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {page}
                  </Link>
                )
              )}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
