import Image from "next/image";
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
    return { list, categories: categories.data, locations: locations.data, failed: false };
  } catch {
    // Audit: kegagalan backend sebelumnya tampil sebagai "direktori kosong"
    // yang menyesatkan — tandai gagal agar halaman menampilkan error state.
    return {
      list: {
        data: [] as DirectoryItem[],
        meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 },
      },
      categories: [] as FilterOption[],
      locations: [] as FilterOption[],
      failed: true,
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
      aria-current={active ? "true" : undefined}
      className={`inline-flex min-h-[38px] items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
        active
          ? "bg-[#0B1F3A] text-white"
          : "border border-[#E5E2DC] bg-white text-slate-700 hover:border-slate-400 hover:bg-[#F8F7F4]"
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
    "Temukan perusahaan dan supplier terverifikasi di Jawa Tengah: manufaktur, F&B, kemasan, konstruksi, dan berbagai kategori B2B lainnya.",
};

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { list, categories, locations, failed } = await getData(params);
  const hasFilters = Boolean(
    params.q || params.category || params.location || params.verified
  );

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1 bg-[#F8F7F4]">
        {failed && (
          <div className="border-b border-red-200 bg-red-50">
            <div className="mx-auto max-w-6xl px-4 py-3 text-sm font-medium text-red-800 sm:px-6">
              Gagal memuat data direktori — server backend tidak terjangkau.
              Silakan coba beberapa saat lagi.
            </div>
          </div>
        )}
        {/* Header & Search Band */}
        <section className="border-b border-[#E5E2DC] bg-white">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
                  Direktori Bisnis
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {list.meta.total}
                  </span>{" "}
                  perusahaan terdaftar di JAWARA
                </p>
              </div>
              {hasFilters && (
                <Link
                  href="/directory"
                  className="inline-flex min-h-[40px] items-center text-xs font-semibold text-[#B45309] underline underline-offset-4 hover:text-[#92400E]"
                >
                  Hapus semua filter
                </Link>
              )}
            </div>

            {/* Search */}
            <form
              action="/directory"
              method="get"
              role="search"
              aria-label="Cari di direktori bisnis"
              className="mt-6 flex flex-col gap-2.5 sm:flex-row"
            >
              {params.category && (
                <input type="hidden" name="category" value={params.category} />
              )}
              {params.location && (
                <input type="hidden" name="location" value={params.location} />
              )}
              {params.verified && (
                <input type="hidden" name="verified" value={params.verified} />
              )}
              <label htmlFor="directory-search" className="sr-only">
                Cari perusahaan atau produk
              </label>
              <input
                id="directory-search"
                type="search"
                name="q"
                defaultValue={params.q}
                placeholder="Cari nama perusahaan, produk, atau layanan..."
                className="min-h-[46px] flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25"
              />
              <button
                type="submit"
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
              >
                Cari
              </button>
            </form>

            {/* Structured Filters */}
            <div className="mt-5 space-y-3 border-t border-[#F1EFEA] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-slate-600">
                  Filter:
                </span>
                <FilterLink
                  label="Semua"
                  active={!params.category && !params.location && !params.verified}
                  params={{ q: params.q }}
                />
                <FilterLink
                  label="Hanya Terverifikasi"
                  active={params.verified === "1"}
                  params={{
                    ...params,
                    verified: params.verified === "1" ? undefined : "1",
                  }}
                />
                {locations
                  .filter((l) => l.city)
                  .map((l) => (
                    <FilterLink
                      key={l.id}
                      label={l.city ?? l.name}
                      active={params.location === l.slug}
                      params={{
                        ...params,
                        location: params.location === l.slug ? undefined : l.slug,
                      }}
                    />
                  ))}
              </div>

              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-semibold text-slate-600">
                    Kategori:
                  </span>
                  {categories.slice(0, 10).map((c) => (
                    <FilterLink
                      key={c.id}
                      label={c.name}
                      active={params.category === c.slug}
                      params={{
                        ...params,
                        category: params.category === c.slug ? undefined : c.slug,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Results */}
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
                {hasFilters
                  ? "Tidak ada perusahaan yang cocok"
                  : "Direktori masih kosong"}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                {hasFilters
                  ? "Coba ubah kata kunci pencarian atau hapus filter yang sedang aktif."
                  : "Jadilah perusahaan pertama yang tampil di JAWARA — daftar sekarang untuk mulai ditemukan pembeli."}
              </p>
              {hasFilters && (
                <Link
                  href="/directory"
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F] active:scale-[0.98]"
                >
                  Tampilkan Semua Perusahaan
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.data.map((company) => (
                <Link
                  key={company.id}
                  href={`/directory/${company.slug}`}
                  className="jawara-card jawara-card-interactive group flex flex-col justify-between rounded-xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-bold text-[#0B1F3A] transition group-hover:text-[#B45309]">
                        {company.display_name}
                      </h2>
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
                        .join(" · ") || "Umum"}
                    </span>
                    <span className="shrink-0 font-semibold text-[#0B1F3A] group-hover:text-[#B45309]">
                      Detail
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination */}
          {list.meta.last_page > 1 && (
            <nav
              aria-label="Navigasi halaman direktori"
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              {Array.from({ length: list.meta.last_page }, (_, i) => i + 1).map(
                (page) => (
                  <Link
                    key={page}
                    href={buildPageHref(params, page)}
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
                )
              )}
            </nav>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
