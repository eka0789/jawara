import Link from "next/link";
import { STATUS_COLORS, STATUS_LABELS } from "@/lib/format";

export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  const color = STATUS_COLORS[status] ?? "bg-slate-100 text-slate-600 ring-slate-500/20";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${color}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

const NAV_ITEMS = [
  { key: "profil", label: "Profil Bisnis", href: (id: string) => `/dashboard/org/${id}` },
  { key: "rfq", label: "RFQ (Pembelian)", href: (id: string) => `/dashboard/org/${id}/rfqs` },
  { key: "opportunities", label: "Peluang (Penjualan)", href: (id: string) => `/dashboard/org/${id}/opportunities` },
  { key: "quotations", label: "Penawaran Saya", href: (id: string) => `/dashboard/org/${id}/quotations` },
  { key: "catalog", label: "Katalog", href: (id: string) => `/dashboard/org/${id}/catalog` },
  { key: "pos", label: "Purchase Order", href: (id: string) => `/dashboard/org/${id}/pos` },
  { key: "billing", label: "Langganan", href: (id: string) => `/dashboard/org/${id}/billing` },
];

export function OrgNav({ orgId, active }: { orgId: string; active: string }) {
  return (
    <nav className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-4">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.key}
          href={item.href(orgId)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            active === item.key
              ? "bg-[#0B1F3A] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function DashboardHeader({
  title,
  actions,
}: {
  title: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-bold text-[#0B1F3A]">{title}</h1>
      {actions}
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p className="font-medium text-slate-700">{title}</p>
      {body && <p className="mt-1 text-sm text-slate-500">{body}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="py-16 text-center text-sm text-slate-500">Memuat…</div>
  );
}

export function Alert({ kind, text }: { kind: "ok" | "err"; text: string }) {
  return (
    <div
      className={`mb-4 rounded-lg px-4 py-3 text-sm ${
        kind === "ok"
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10"
          : "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/10"
      }`}
    >
      {text}
    </div>
  );
}
