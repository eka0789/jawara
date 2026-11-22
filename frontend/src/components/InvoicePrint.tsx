"use client";

import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatRupiah, STATUS_LABELS } from "@/lib/format";

interface Invoice {
  id: string;
  number: string;
  amount: string;
  currency: string;
  status: string;
  provider: string;
  paid_at: string | null;
  subscription?: {
    plan?: { name: string; monthly_price: string } | null;
    organization?: { name: string } | null;
  } | null;
}

// Tier 2: print-friendly invoice. Uses browser print-to-PDF (window.print).
export function InvoicePrint({ invoiceId, orgId }: { invoiceId: string; orgId: string }) {
  const billing = useQuery({
    queryKey: ["billing", orgId],
    queryFn: async () => (await api.get<{ data: { invoices: Invoice[] } }>("/billing", orgId)).data,
  });

  if (billing.isLoading) {
    return <p className="p-10 text-sm text-slate-500">Memuat invoice…</p>;
  }

  if (billing.isError) {
    return (
      <main className="flex flex-1 items-center justify-center p-10">
        <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Gagal memuat invoice. Pastikan Anda login sebagai anggota organisasi pemilik invoice.
        </div>
      </main>
    );
  }

  const invoice = billing.data?.invoices.find((i) => i.id === invoiceId);

  if (!invoice) {
    return (
      <main className="flex flex-1 items-center justify-center p-10">
        <div role="alert" className="text-sm text-slate-600">Invoice tidak ditemukan.</div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl bg-white p-10 print:p-0">
      <div className="flex items-start justify-between border-b border-slate-200 pb-6">
        <div>
          <p className="text-lg font-extrabold text-[#0B1F3A]">JAWARA</p>
          <p className="text-xs text-slate-500">Jawara B2B Indonesia · jawara.biz.id</p>
        </div>
        <div className="text-right">
          <p className="font-mono font-bold text-[#0B1F3A]">{invoice.number}</p>
          {/* Audit: enum mentah (mis. "pending_payment") — pakai label Indonesia. */}
          <p className="text-xs text-slate-500">
            Status: {STATUS_LABELS[invoice.status] ?? invoice.status}
          </p>
        </div>
      </div>

      <table className="mt-6 w-full text-sm">
        <tbody>
          <tr>
            <td className="py-2 pr-2 text-slate-600">Layanan</td>
            <td className="py-2 text-right font-semibold">Langganan JAWARA</td>
          </tr>
          <tr>
            <td className="py-2 pr-2 text-slate-600">Jumlah</td>
            <td className="py-2 text-right font-semibold">{formatRupiah(invoice.amount)}</td>
          </tr>
          <tr>
            <td className="py-2 pr-2 text-slate-600">Metode</td>
            <td className="py-2 text-right">{invoice.provider}</td>
          </tr>
          <tr>
            <td className="py-2 pr-2 text-slate-600">Dibayar</td>
            <td className="py-2 text-right">{invoice.paid_at ? formatDate(invoice.paid_at) : "—"}</td>
          </tr>
        </tbody>
      </table>

      <p className="mt-8 text-xs text-slate-400">
        Invoice ini dihasilkan otomatis oleh sistem JAWARA dan sah tanpa tanda tangan basah.
      </p>

      <button
        type="button"
        onClick={() => window.print()}
        className="mt-6 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white print:hidden"
      >
        Cetak / Simpan PDF
      </button>
    </main>
  );
}
