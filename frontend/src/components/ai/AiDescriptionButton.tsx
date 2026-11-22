"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { describeProductWithAi, fetchAiCapabilities } from "@/lib/ai";

// Tier 5 (JAWARA Pintar): inline "Tulis dengan AI" affordance for catalog
// description fields. Hidden entirely when the feature is disabled; the
// generated copy replaces the textarea content but stays fully editable.
export function AiDescriptionButton({
  orgId,
  productName,
  onGenerated,
}: {
  orgId: string;
  productName: string;
  onGenerated: (description: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  const caps = useQuery({
    queryKey: ["ai-capabilities", orgId],
    queryFn: () => fetchAiCapabilities(orgId),
    staleTime: 60_000,
  });

  const generate = useMutation({
    mutationFn: () => describeProductWithAi(orgId, { name: productName.trim() }),
    onSuccess: (description) => {
      setError(null);
      onGenerated(description);
      caps.refetch();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Tidak dapat terhubung ke server.");
    },
  });

  if (caps.isLoading || !caps.data) {
    return null;
  }

  const feature = caps.data.features.product_description;

  if (!feature.enabled) {
    // Provider aktif tapi kuota plan 0 → tawarkan upgrade, bukan sekadar hilang.
    if (caps.data.enabled) {
      return (
        <Link
          href={`/dashboard/org/${orgId}/billing`}
          className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
        >
          AI — Upgrade Plan
        </Link>
      );
    }

    return null;
  }

  const disabled = generate.isPending || productName.trim() === "";

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={() => generate.mutate()}
        disabled={disabled}
        aria-label={`Tulis deskripsi dengan AI untuk ${productName || "produk ini"}`}
        title={productName.trim() === "" ? "Isi nama produk terlebih dahulu" : undefined}
        className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {generate.isPending ? "Menulis..." : "✨ Tulis dengan AI"}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
