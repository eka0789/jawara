import Image from "next/image";
import Link from "next/link";
import { STATUS_COLORS, STATUS_LABELS } from "@/lib/format";

export const inputClass =
  "mt-1.5 block w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition hover:border-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25";

export const textareaClass =
  "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition hover:border-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25";

export const btnPrimary =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#132C4F] active:scale-[0.98] disabled:opacity-50";

export const btnSecondary =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-[#F8F7F4] active:scale-[0.98] disabled:opacity-50";

export const btnAccent =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-5 py-2.5 text-sm font-bold text-[#0B1F3A] shadow-sm transition hover:bg-[#FBBF24] active:scale-[0.98] disabled:opacity-50";

export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  const color =
    STATUS_COLORS[status] ?? "bg-slate-100 text-slate-700 ring-slate-600/20";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${color}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

const NAV_GROUPS = [
  {
    label: "Identitas",
    items: [
      { key: "profil", label: "Profil Bisnis", href: (id: string) => `/dashboard/org/${id}` },
      { key: "catalog", label: "Katalog", href: (id: string) => `/dashboard/org/${id}/catalog` },
      { key: "assistant", label: "Asisten AI", href: (id: string) => `/dashboard/org/${id}/assistant` },
    ],
  },
  {
    label: "Pengadaan",
    items: [
      { key: "rfq", label: "RFQ Pembelian", href: (id: string) => `/dashboard/org/${id}/rfqs` },
      { key: "opportunities", label: "Peluang Penjualan", href: (id: string) => `/dashboard/org/${id}/opportunities` },
      { key: "quotations", label: "Penawaran Saya", href: (id: string) => `/dashboard/org/${id}/quotations` },
      { key: "pos", label: "Purchase Order", href: (id: string) => `/dashboard/org/${id}/pos` },
  { key: "connections", label: "Koneksi", href: (id: string) => `/dashboard/connections` },
    ],
  },
  {
    label: "Administrasi",
    items: [
      { key: "billing", label: "Langganan", href: (id: string) => `/dashboard/org/${id}/billing` },
    ],
  },
];

export function OrgNav({ orgId, active }: { orgId: string; active: string }) {
  const flatItems = NAV_GROUPS.flatMap((g) => g.items);

  return (
    <div className="border-b border-[#E5E2DC] bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 3.5L5.5 8 10 12.5" />
              </svg>
              Semua Organisasi
            </Link>
            <span className="hidden text-xs font-medium text-slate-600 sm:inline">
              Ruang Kerja Organisasi
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/messages"
              className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F8F7F4] hover:text-[#0B1F3A]"
            >
              Pesan
            </Link>
            <Link
              href="/dashboard/notifications"
              className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#F8F7F4] hover:text-[#0B1F3A]"
            >
              Notifikasi
            </Link>
            <Link
              href="/directory"
              className="hidden min-h-[40px] items-center rounded-lg px-3 py-1.5 text-xs font-semibold text-[#B45309] transition hover:bg-amber-50 sm:inline-flex"
            >
              Direktori Publik
            </Link>
          </div>
        </div>

        <nav
          aria-label="Navigasi organisasi"
          className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-0 sm:mx-0 sm:px-0"
        >
          {flatItems.map((item) => {
            const isCurrent = active === item.key;
            return (
              <Link
                key={item.key}
                href={item.href(orgId)}
                aria-current={isCurrent ? "page" : undefined}
                className={`relative inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-3.5 py-2.5 text-sm transition ${
                  isCurrent
                    ? "font-bold text-[#0B1F3A]"
                    : "font-medium text-slate-600 hover:text-[#0B1F3A]"
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#B45309] transition-transform duration-200 ${
                    isCurrent ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function DashboardHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  showIllustration = false,
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
  showIllustration?: boolean;
}) {
  return (
    <div className="jawara-card rounded-2xl border-dashed border-slate-300 px-6 py-12 text-center">
      {showIllustration && (
        <div className="mx-auto mb-4 w-36 overflow-hidden rounded-xl">
          <Image
            src="/assets/illustrations/jawara-empty-state.jpg"
            alt=""
            width={288}
            height={216}
            className="h-auto w-full object-contain"
          />
        </div>
      )}
      <p className="text-base font-bold text-[#0B1F3A]">{title}</p>
      {body && (
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
          {body}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function Loading({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="jawara-card space-y-3 rounded-2xl p-6"
    >
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-[#E5E2DC] border-t-[#0B1F3A]"
        />
        <span>{label}</span>
      </div>
      <div className="space-y-2.5 pt-2">
        <div className="h-4 w-2/3 rounded bg-[#F1EFEA]" />
        <div className="h-4 w-full rounded bg-[#F1EFEA]" />
        <div className="h-4 w-5/6 rounded bg-[#F1EFEA]" />
      </div>
    </div>
  );
}

export function ErrorState({
  title = "Gagal memuat data",
  body = "Terjadi kendala saat menghubungi server. Coba muat ulang.",
  onRetry,
}: {
  title?: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50/80 px-6 py-8 text-center"
    >
      <p className="text-base font-bold text-red-900">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-red-800">{body}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 transition hover:bg-red-50 active:scale-[0.98]"
        >
          Coba Lagi
        </button>
      )}
    </div>
  );
}

export function Alert({ kind, text }: { kind: "ok" | "err"; text: string }) {
  return (
    <div
      // Audit a11y: sukses bersifat polite (status), error assertive (alert).
      role={kind === "ok" ? "status" : "alert"}
      className={`jawara-slide-down mb-5 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium ring-1 ring-inset ${
        kind === "ok"
          ? "bg-emerald-50 text-emerald-900 ring-emerald-700/20"
          : "bg-red-50 text-red-900 ring-red-700/20"
      }`}
    >
      <span aria-hidden="true" className="mt-0.5 shrink-0 font-bold">
        {kind === "ok" ? "✓" : "!"}
      </span>
      <span>{text}</span>
    </div>
  );
}
