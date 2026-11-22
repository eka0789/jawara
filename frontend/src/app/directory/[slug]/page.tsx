import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader, VerificationBadge } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import type { CompanyProfile } from "@/lib/types";
import { ProfileTrustWidgets } from "@/components/ProfileTrustWidgets";
import { ReportDialog } from "@/components/public/ReportDialog";

// FR-4 / FR-9: canonical, indexable company profile page with structured data (AD-9).
export const instant = false;

async function getCompany(slug: string): Promise<CompanyProfile | null> {
  "use cache";
  try {
    const res = await fetchPublic<{ data: CompanyProfile }>(`/directory/${slug}`);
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
  const company = await getCompany(slug);

  if (!company) return { title: "Perusahaan tidak ditemukan" };

  return {
    title: company.display_name,
    description:
      company.description?.slice(0, 160) ?? `Profil ${company.display_name} di JAWARA`,
    alternates: { canonical: `/directory/${company.slug}` },
    openGraph: {
      title: company.display_name,
      description: company.description?.slice(0, 160) ?? undefined,
      type: "profile",
    },
  };
}

function ProfileBody({ company }: { company: CompanyProfile }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.display_name,
    description: company.description ?? undefined,
    url: company.website_url ?? undefined,
    email: company.public_email ?? undefined,
    telephone: company.public_phone ?? undefined,
    address: company.full_address ?? undefined,
  };

  return (
    <main id="main-content" className="flex-1 bg-[#F8F7F4]">
      <script
        type="application/ld+json"
        // C3 (audit): escape '<' so </script> in user content cannot break
        // out of the ld+json block (stored XSS on a public page). NOTE: the
        // TS string must contain a literal backslash + "u003c" — a single
        // backslash evaluates to '<' and makes this replaceAll a no-op.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c"),
        }}
      />

      {/* Breadcrumb & Header Banner */}
      <section className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Link href="/" className="hover:text-[#0B1F3A]">
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/directory" className="hover:text-[#0B1F3A]">
              Direktori Bisnis
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-[#0B1F3A]">{company.display_name}</span>
          </nav>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-3xl">
                  {company.display_name}
                </h1>
                <VerificationBadge status={company.verification_status} />
                {company.founding_partner && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#B45309]/10 px-3 py-1 text-xs font-bold text-[#B45309]">
                    ★ Founding Partner
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-slate-600">
                {[company.category, company.location].filter(Boolean).join(" · ") ||
                  "Perusahaan Terdaftar di JAWARA"}
              </p>
            </div>
            <Link
              href={`/storefront/${company.slug}`}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
            >
              Lihat Katalog Supplier
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content + Contact Card */}
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="jawara-card rounded-2xl p-6 sm:p-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Tentang Perusahaan
          </h2>
          {company.description ? (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
              {company.description}
            </p>
          ) : (
            <p className="mt-3 text-sm text-slate-600">
              Perusahaan ini belum menambahkan deskripsi profil.
            </p>
          )}
        </div>

        <aside className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-7">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Informasi Kontak
          </h2>
          <dl className="mt-4 space-y-3.5 text-sm">
            {company.website_url && (
              <div className="rounded-lg bg-[#F8F7F4] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">Website</dt>
                <dd className="mt-1 break-all">
                  <a
                    href={company.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#B45309] underline decoration-[#B45309]/40 underline-offset-2 hover:text-[#92400E]"
                  >
                    {company.website_url}
                  </a>
                </dd>
              </div>
            )}
            {company.public_email && (
              <div className="rounded-lg bg-[#F8F7F4] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">Email</dt>
                <dd className="mt-1 break-all">
                  <a
                    href={`mailto:${company.public_email}`}
                    className="font-semibold text-[#0B1F3A] hover:text-[#B45309]"
                  >
                    {company.public_email}
                  </a>
                </dd>
              </div>
            )}
            {company.public_phone && (
              <div className="rounded-lg bg-[#F8F7F4] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">Telepon</dt>
                <dd className="mt-1">
                  <a
                    href={`tel:${company.public_phone}`}
                    className="font-mono font-semibold text-[#0B1F3A] hover:text-[#B45309]"
                  >
                    {company.public_phone}
                  </a>
                </dd>
              </div>
            )}
            {company.full_address && (
              <div className="rounded-lg bg-[#F8F7F4] px-4 py-3">
                <dt className="text-xs font-semibold text-slate-600">Alamat</dt>
                <dd className="mt-1 break-words text-slate-800">
                  {company.full_address}
                </dd>
              </div>
            )}
            {!company.website_url &&
              !company.public_email &&
              !company.public_phone &&
              !company.full_address && (
                <p className="text-sm text-slate-600">
                  Kontak publik belum dicantumkan.
                </p>
              )}
          </dl>
        </aside>
      </div>

      {/* Tier 1 trust widgets: rating, reviews, follow */}
      <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
        <ProfileTrustWidgets slug={company.slug} organizationName={company.display_name} />
      </div>

      {/* FR-8 gap closure: laporan profil ke moderator (sisi admin resolve sudah ada). */}
      <div className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
        <ReportDialog
          subjectType="business_profile"
          subjectId={company.id}
          subjectLabel={company.display_name}
        />
      </div>
    </main>
  );
}

async function Content({ slug }: { slug: string }) {
  const company = await getCompany(slug);
  if (!company) notFound();
  return <ProfileBody company={company} />;
}

export default async function CompanyProfilePage({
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
              <div className="h-72 rounded-2xl border border-[#E5E2DC] bg-white p-8">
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
