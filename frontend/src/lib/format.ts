// Formatting helpers (id-ID locale).

export function formatRupiah(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(num)) return "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export const STATUS_LABELS: Record<string, string> = {
  // RFQ
  draft: "Draft",
  published: "Dipublikasikan",
  closed: "Ditutup",
  cancelled: "Dibatalkan",
  awarded: "Di-award",
  // Quotation
  submitted: "Terkirim",
  revised: "Direvisi",
  accepted: "Diterima",
  rejected: "Ditolak",
  withdrawn: "Ditarik",
  expired: "Kedaluwarsa",
  // PO
  pending_approval: "Menunggu persetujuan",
  approved: "Disetujui",
  issued: "Diterbitkan",
  acknowledged: "Diterima supplier",
  completed: "Selesai",
  // Verification
  pending: "Menunggu",
  under_review: "Direview",
  verified: "Terverifikasi",
  resubmission_required: "Perlu pengajuan ulang",
  unverified: "Belum terverifikasi",
  // Billing
  active: "Aktif",
  pending_payment: "Menunggu pembayaran",
  paid: "Lunas",
  failed: "Gagal",
  refunded: "Dikembalikan",
  // Membership
  sent: "Terkirim",
  viewed: "Dilihat",
  responded: "Direspons",
  declined: "Ditolak",
  new: "Baru",
  read: "Dibaca",
  archived: "Diarsipkan",
  suspended: "Ditangguhkan",
  open: "Terbuka",
  reviewing: "Direview",
  resolved: "Selesai",
  dismissed: "Diabaikan",
};

export const STATUS_COLORS: Record<string, string> = {
  verified: "bg-emerald-50 text-emerald-800 ring-emerald-700/20",
  accepted: "bg-emerald-50 text-emerald-800 ring-emerald-700/20",
  active: "bg-emerald-50 text-emerald-800 ring-emerald-700/20",
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-700/20",
  completed: "bg-emerald-50 text-emerald-800 ring-emerald-700/20",
  published: "bg-sky-50 text-sky-800 ring-sky-700/20",
  issued: "bg-sky-50 text-sky-800 ring-sky-700/20",
  submitted: "bg-sky-50 text-sky-800 ring-sky-700/20",
  awarded: "bg-amber-50 text-amber-800 ring-amber-700/20",
  pending: "bg-amber-50 text-amber-800 ring-amber-700/20",
  under_review: "bg-amber-50 text-amber-800 ring-amber-700/20",
  pending_approval: "bg-amber-50 text-amber-800 ring-amber-700/20",
  pending_payment: "bg-amber-50 text-amber-800 ring-amber-700/20",
  acknowledged: "bg-indigo-50 text-indigo-800 ring-indigo-700/20",
  approved: "bg-indigo-50 text-indigo-800 ring-indigo-700/20",
  draft: "bg-slate-100 text-slate-700 ring-slate-600/20",
  closed: "bg-slate-100 text-slate-700 ring-slate-600/20",
  expired: "bg-slate-100 text-slate-700 ring-slate-600/20",
  withdrawn: "bg-slate-100 text-slate-700 ring-slate-600/20",
  cancelled: "bg-red-50 text-red-800 ring-red-700/20",
  failed: "bg-red-50 text-red-800 ring-red-700/20",
  suspended: "bg-red-50 text-red-800 ring-red-700/20",
  resubmission_required: "bg-orange-50 text-orange-800 ring-orange-700/20",
  unverified: "bg-slate-100 text-slate-700 ring-slate-600/20",
};
