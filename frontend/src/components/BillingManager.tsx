"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import { Alert, DashboardHeader, Loading, StatusBadge } from "@/components/ui";

interface Plan {
  id: number;
  name: string;
  slug: string;
  monthly_price: string;
  currency: string;
  features: { key: string; limit: string }[];
}

interface Invoice {
  id: string;
  number: string;
  amount: string;
  currency: string;
  status: string;
  provider: string;
  paid_at: string | null;
}

interface BillingData {
  subscription: { id: string; status: string; plan?: { id: number; name: string; slug: string; monthly_price: string }; current_period_ends_at: string | null } | null;
  invoices: Invoice[];
}

// Subscription management (Phase 09). Activation only via admin confirmation
// or verified webhook — never from the frontend (spec security rule).
export function BillingManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [instructions, setInstructions] = useState<string | null>(null);

  const plans = useQuery({
    queryKey: ["plans"],
    queryFn: async () => (await api.get<{ data: Plan[] }>("/plans")).data,
  });

  const billing = useQuery({
    queryKey: ["billing", orgId],
    queryFn: async () => (await api.get<{ data: BillingData }>("/billing", orgId)).data,
  });

  const subscribe = useMutation({
    mutationFn: (planSlug: string) =>
      api.post<{ message: string; instructions: string }>("/billing/subscribe", { plan_slug: planSlug }, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setInstructions(res.instructions);
      queryClient.invalidateQueries({ queryKey: ["billing", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const cancel = useMutation({
    mutationFn: () => api.post<{ message: string }>("/billing/cancel", {}, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["billing", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <DashboardHeader title="Langganan" />
      {message && <Alert kind={message.kind} text={message.text} />}
      {instructions && (
        <div className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-600/20">
          <strong>Instruksi pembayaran:</strong> {instructions}
        </div>
      )}

      {billing.isLoading || plans.isLoading ? (
        <Loading />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Langganan Saat Ini</h3>
            {billing.data?.subscription ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="font-semibold text-[#0B1F3A]">{billing.data.subscription.plan?.name ?? "—"}</p>
                <StatusBadge status={billing.data.subscription.status} />
                {billing.data.subscription.current_period_ends_at && (
                  <span className="text-sm text-slate-500">Berlaku sampai {formatDate(billing.data.subscription.current_period_ends_at)}</span>
                )}
                {billing.data.subscription.status === "active" && (billing.data.subscription.plan?.monthly_price ?? "0") !== "0" && (
                  <button onClick={() => cancel.mutate()} disabled={cancel.isPending} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                    Batalkan
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Belum berlangganan — batas Free berlaku.</p>
            )}
          </div>

          <h3 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Pilih Plan</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plans.data!.map((plan) => (
              <div key={plan.id} className={`rounded-xl border p-5 ${plan.slug === "business" ? "border-amber-400" : "border-slate-200"} bg-white`}>
                <h4 className="font-bold text-[#0B1F3A]">{plan.name}</h4>
                <p className="mt-1 text-lg font-semibold">
                  {plan.slug === "enterprise" ? "Kustom" : formatRupiah(plan.monthly_price)}
                  {plan.slug !== "enterprise" && <span className="text-sm font-normal text-slate-500">/bulan</span>}
                </p>
                <ul className="mt-3 space-y-1 text-xs text-slate-600">
                  {plan.features.map((f) => (
                    <li key={f.key}>• {f.key.replace(/_/g, " ")}: {f.limit}</li>
                  ))}
                </ul>
                <button
                  onClick={() => subscribe.mutate(plan.slug)}
                  disabled={subscribe.isPending || billing.data?.subscription?.plan?.slug === plan.slug}
                  className="mt-4 w-full rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-semibold text-white hover:bg-[#132c4f] disabled:opacity-40"
                >
                  {billing.data?.subscription?.plan?.slug === plan.slug ? "Plan aktif" : "Pilih plan"}
                </button>
              </div>
            ))}
          </div>

          {(billing.data?.invoices?.length ?? 0) > 0 && (
            <>
              <h3 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Riwayat Invoice</h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500">
                      <th className="px-4 py-3">Nomor</th>
                      <th className="px-4 py-3">Jumlah</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Dibayar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billing.data!.invoices.map((inv) => (
                      <tr key={inv.id} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-medium text-slate-800">{inv.number}</td>
                        <td className="px-4 py-3">{formatRupiah(inv.amount)}</td>
                        <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                        <td className="px-4 py-3 text-slate-500">{formatDate(inv.paid_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function handleError(err: unknown, setMessage: (m: { kind: "ok" | "err"; text: string }) => void) {
  if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
  else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
}
