// Shared API types (mirrors docs/API_CONTRACT.md).

export interface DirectoryItem {
  id: string;
  slug: string;
  display_name: string;
  description: string;
  logo_path: string | null;
  verification_status: string;
  category: string | null;
  location: string | null;
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface CompanyProfile {
  id: string;
  slug: string;
  display_name: string;
  description: string | null;
  logo_path: string | null;
  website_url: string | null;
  public_email: string | null;
  public_phone: string | null;
  full_address: string | null;
  verification_status: string;
  category: string | null;
  location: string | null;
  updated_at: string;
}

export interface OrgContext {
  id: string;
  name: string;
  slug: string;
  role: string | null;
}

export interface MeResponse {
  data: {
    user: { id: string; name: string; email: string };
    organizations: OrgContext[];
  };
}

export const VERIFICATION_LABEL: Record<string, string> = {
  unverified: "Belum terverifikasi",
  pending: "Menunggu verifikasi",
  under_review: "Sedang direview",
  verified: "Terverifikasi",
  rejected: "Ditolak",
  resubmission_required: "Perlu pengajuan ulang",
};
