import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader, VerificationBadge } from "@/components/SiteHeader";
import { fetchPublic } from "@/lib/api";
import type { CompanyProfile } from "@/lib/types";

// FR-4 / FR-9: canonical, indexable company profile page with structured data (AD-9).
// The dynamic fetch streams inside Suspense per cacheComponents requirements.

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
    description: company.description?.slice(0, 160) ?? `Profil ${company.display_name} di JAWARA`,
    alternates: { canonical: `/directory/${company.slug}` },
    openGraph: {
      title: company.display_name,
      description: company.description?.slice(0, 160) ?? undefined,
      type: "profile",
    },
  };
}

function ProfileBody({ company }: { company: CompanyProfile }) {
  // Structured data per spec Phase 10 (organization schema).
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

  const contact = [
    company.website_url ? { label: "Website", value: company.website_url } : null,
    company.public_email ? { label: "Email", value: company.public_email } : null,
    company.public_phone ? { label: "Telepon", value: company.public_phone } : null,
    company.full_address ? { label: "Alamat", value: company.full_address } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <main className="flex-1 bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#0B1F3A]">
                {company.display_name}
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                {[company.category, company.location]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <VerificationBadge status={company.verification_status} />
          </div>

          {company.description && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Tentang
              </h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">
                {company.description}
              </p>
            </div>
          )}

          {contact.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Kontak
              </h2>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                {contact.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg bg-slate-50 px-4 py-3"
                  >
                    <dt className="text-xs font-medium text-slate-500">
                      {item.label}
                    </dt>
                    <dd className="mt-0.5 break-words text-sm text-slate-800">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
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
          <main className="flex-1 bg-slate-50">
            <div className="mx-auto max-w-4xl px-4 py-10">
              <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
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
