import { Suspense } from "react";

// Private route with org-scoped runtime data: blocking render.
export const instant = false;
import { InvoicePrint } from "@/components/InvoicePrint";

export const metadata = { title: "Invoice JAWARA" };

// Tier 2: printable invoice (finance staff print/export flow).
export default async function InvoicePrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ invoiceId: string; orgId?: string }>;
  searchParams: Promise<{ org?: string }>;
}) {
  const [{ invoiceId }, { org }] = await Promise.all([params, searchParams]);

  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-white p-10 text-sm text-slate-500">
          Memuat invoice…
        </main>
      }
    >
      <InvoicePrint invoiceId={invoiceId} orgId={org ?? ""} />
    </Suspense>
  );
}
