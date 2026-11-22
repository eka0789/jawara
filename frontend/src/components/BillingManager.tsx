"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import {
  Alert,
  btnPrimary,
  DashboardHeader,
  ErrorState,
  Loading,
  StatusBadge,
} from "@/components/ui";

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
  subscription: {
    id: string;
    status: string;
    plan?: { id: number; name: string; slug: string; monthly_price: string };
    current_period_ends_at: string | null;
  } | null;
  invoices: Invoice[];
}

// Subscription management (Phase 09). Activation only via admin confirmation
// or verified webhook, never from the frontend (spec security rule).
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
      api.post<{ message: string; instructions: string }>(
        "/billing/subscribe",
        { plan_slug: planSlug },
        orgId
      ),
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Langganan & Tagihan"
        subtitle="Pantau paket aktif organisasi, pilih kapasitas sesuai kebutuhan, dan tinjau riwayat invoice."
      />
      {message && <Alert kind={message.kind} text={message.text} />}
      {instructions && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900"
        >
          <p className="font-bold">Instruksi Pembayaran</p>
          <p className="mt-1 leading-relaxed">{instructions}</p>
        </div>
      )}

      {billing.isLoading || plans.isLoading ? (
        <Loading label="Memuat informasi langganan..." />
      ) : billing.isError || plans.isError ? (
        <ErrorState
          title="Gagal memuat data langganan"
          onRetry={() => {
            billing.refetch();
            plans.refetch();
          }}
        />
      ) : (
        <>
          <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Langganan Saat Ini
            </h2>
            {billing.data?.subscription ? (
              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-lg font-bold text-[#0B1F3A]">
                    {billing.data.subscription.plan?.name ?? "-"}
                  </p>
                  <StatusBadge status={billing.data.subscription.status} />
                  {billing.data.subscription.current_period_ends_at && (
                    <span className="text-sm text-slate-600">
                      Berlaku sampai{" "}
                      <span className="font-medium text-slate-800">
                        {formatDate(billing.data.subscription.current_period_ends_at)}
                      </span>
                    </span>
                  )}
                </div>
                {billing.data.subscription.status === "active" &&
                  (billing.data.subscription.plan?.monthly_price ?? "0") !== "0" && (
                    <button
                      type="button"
                      onClick={() => window.confirm("Batalkan langganan berbayar? Manfaat berlaku sampai akhir periode.") && cancel.mutate()}
                      disabled={cancel.isPending}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {cancel.isPending ? "Membatalkan..." : "Batalkan Langganan"}
                    </button>
                  )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                Belum berlangganan paket berbayar. Batas penggunaan paket Free berlaku.
              </p>
            )}
          </section>

          <section className="mt-9">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Pilihan Paket
            </h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {plans.data!.map((plan) => {
                const isCurrent =
                  billing.data?.subscription?.plan?.slug === plan.slug;
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-6 ${
                      isCurrent
                        ? "border-[#0B1F3A] ring-1 ring-[#0B1F3A]"
                        : "border-[#E5E2DC]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-[#0B1F3A]">
                          {plan.name}
                        </h3>
                        {isCurrent && (
                          <span className="rounded-md bg-[#0B1F3A] px-2.5 py-0.5 text-xs font-semibold text-white">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="mt-3 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                        {plan.slug === "enterprise"
                          ? "Kustom"
                          : formatRupiah(plan.monthly_price)}
                        {plan.slug !== "enterprise" && (
                          <span className="font-sans text-sm font-normal text-slate-600">
                            /bulan
                          </span>
                        )}
                      </p>
                      <ul className="mt-4 space-y-2 border-t border-[#F1EFEA] pt-4 text-sm text-slate-700">
                        {plan.features.map((f) => (
                          <li key={f.key} className="flex items-start gap-2">
                            <span aria-hidden="true" className="text-[#B45309]">
                              •
                            </span>
                            <span>
                              <span className="capitalize">
                                {f.key.replace(/_/g, " ")}
                              </span>
                              : <strong className="text-[#0B1F3A]">{f.limit}</strong>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => subscribe.mutate(plan.slug)}
                      disabled={subscribe.isPending || isCurrent}
                      className={`${btnPrimary} mt-6 w-full`}
                    >
                      {isCurrent ? "Paket Aktif" : "Pilih Paket"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {(billing.data?.invoices?.length ?? 0) > 0 && (
            <section className="mt-10">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
                Riwayat Invoice
              </h2>
              <div className="mt-3 overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Nomor Invoice</th>
                      <th className="px-4 py-3">Jumlah</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Tanggal Bayar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA]">
                    {billing.data!.invoices.map((inv) => (
                      <tr key={inv.id} className="transition hover:bg-[#F8F7F4]/60">
                        <td className="px-4 py-3.5 font-mono font-semibold text-[#0B1F3A]">
                          {inv.number}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-800 tabular-nums">
                          {formatRupiah(inv.amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {formatDate(inv.paid_at)}
                        </td>
                        <td className="px-4 py-3.5">
                          <a
                            href={`/dashboard/org/${orgId}/billing/invoice/${inv.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                          >
                            Cetak
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function handleError(
  err: unknown,
  setMessage: (m: { kind: "ok" | "err"; text: string }) => void
) {
  if (err instanceof ApiError) {
    // 422 validation: field errors berisi detail per field yang hilang bila
    // hanya message banner ditampilkan.
    const fieldMessages = err.errors
      ? Object.values(err.errors).flat().join(" ")
      : "";
    setMessage({
      kind: "err",
      text: fieldMessages ? err.message + " " + fieldMessages : err.message,
    });
  } else {
    setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
  }
}
