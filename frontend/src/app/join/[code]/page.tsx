import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";

// Referral landing: dynamic per code — blocking render (Next 16 [block] option).
export const instant = false;
import { fetchPublic } from "@/lib/api";

interface ReferralInfo {
  ref: string;
  organization_name: string;
  profile_name: string | null;
  profile_slug: string | null;
}

// Tier 3: referral landing — a shared invite link resolves the referrer and
// carries the referral code into registration (?ref= on /register).

async function getReferral(code: string): Promise<ReferralInfo | null> {
  try {
    const res = await fetchPublic<{ data: ReferralInfo }>(`/referrals/${code}`);
    return res.data;
  } catch {
    return null;
  }
}

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const referral = await getReferral(code);

  if (!referral) {
    return (
      <>
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-16 text-center">
          <div className="max-w-md rounded-2xl border border-[#E5E2DC] bg-white p-10">
            <h1 className="text-xl font-bold text-[#0B1F3A]">Undangan tidak ditemukan</h1>
            <p className="mt-2 text-sm text-slate-600">
              Kode referral tidak valid atau sudah tidak aktif. Anda tetap bisa
              mendaftar langsung.
            </p>
            <Link
              href="/register"
              className="mt-5 inline-flex min-h-[44px] items-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Daftar Sekarang
            </Link>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center bg-[#F8F7F4] px-4 py-16">
        <div className="w-full max-w-lg rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
            Undangan Bisnis
          </p>
          <h1 className="mt-3 text-2xl font-extrabold text-[#0B1F3A]">
            Anda diundang oleh {referral.organization_name}
          </h1>
          {referral.profile_name && (
            <p className="mt-2 text-sm text-slate-600">
              Bergabunglah ke jaringan bisnis B2B Jawa Tengah bersama{" "}
              <Link
                href={`/directory/${referral.profile_slug}`}
                className="font-semibold text-amber-700"
              >
                {referral.profile_name}
              </Link>
              .
            </p>
          )}
          <ul className="mt-6 space-y-2 text-left text-sm text-slate-700">
            <li>✓ Profil bisnis terindeks Google</li>
            <li>✓ Ditemukan buyer dari seluruh Jawa Tengah</li>
            <li>✓ RFQ, penawaran, dan PO terdokumentasi</li>
          </ul>
          <Link
            href={`/register?ref=${referral.ref}`}
            className="mt-7 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
          >
            Daftar dengan Undangan Ini
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
