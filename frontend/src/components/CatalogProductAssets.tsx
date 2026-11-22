"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { API_URL, api, ApiError, xsrfHeaders } from "@/lib/api";

interface ProductImage {
  id: string;
  path: string;
  is_primary: boolean;
}

interface ProductVariant {
  id: string;
  name: string;
  sku: string | null;
  price_delta: string;
  stock_quantity: number | null;
}

export interface ManagedProduct {
  id: string;
  name: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

// FR-5 gap closure: panel kelola gambar & varian produk di sisi supplier
// (write side sebelumnya tidak ada sama sekali).
export function CatalogProductAssets({ orgId, product }: { orgId: string; product: ManagedProduct }) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [variantForm, setVariantForm] = useState({ name: "", sku: "", price_delta: "", stock_quantity: "" });
  const [variantErrors, setVariantErrors] = useState<Record<string, string[]>>({});

  const images = product.images ?? [];
  const variants = product.variants ?? [];

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["catalog", orgId] });
  }

  function handleError(err: unknown) {
    setError(
      err instanceof ApiError
        ? err.errors && Object.keys(err.errors).length > 0
          ? Object.values(err.errors).flat().join(" ")
          : err.message
        : "Tidak dapat terhubung ke server.",
    );
  }

  async function uploadImage(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      // Multipart upload via raw fetch (api.post kirim JSON).
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(`${API_URL}/api/v1/catalog/products/${product.id}/images`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-Organization-Id": orgId,
          ...(await xsrfHeaders()),
        },
        body: formData,
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new ApiError(res.status, payload?.message ?? "Gagal mengunggah gambar.", payload?.errors);
      }

      if (fileRef.current) fileRef.current.value = "";
      refresh();
    } catch (err) {
      handleError(err);
    } finally {
      setUploading(false);
    }
  }

  async function deleteImage(imageId: string) {
    setError(null);
    setBusy(true);
    try {
      await api.delete(`/catalog/products/${product.id}/images/${imageId}`, orgId);
      refresh();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  }

  async function addVariant(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setVariantErrors({});
    setBusy(true);
    try {
      await api.post(
        `/catalog/products/${product.id}/variants`,
        {
          name: variantForm.name.trim(),
          sku: variantForm.sku.trim() || undefined,
          price_delta: variantForm.price_delta || undefined,
          stock_quantity: variantForm.stock_quantity || undefined,
        },
        orgId,
      );
      setVariantForm({ name: "", sku: "", price_delta: "", stock_quantity: "" });
      refresh();
    } catch (err) {
      if (err instanceof ApiError && err.errors && Object.keys(err.errors).length > 0) {
        setVariantErrors(err.errors);
      } else {
        handleError(err);
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteVariant(variantId: string) {
    setError(null);
    setBusy(true);
    try {
      await api.delete(`/catalog/products/${product.id}/variants/${variantId}`, orgId);
      refresh();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "mt-1 block w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500";
  const fieldError = (key: string) =>
    variantErrors[key] ? (
      <p role="alert" className="mt-1 text-xs font-medium text-red-700">
        {variantErrors[key][0]}
      </p>
    ) : null;

  return (
    <div className="mt-3 space-y-5 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4]/60 p-4">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {/* Gambar */}
      <section>
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Gambar Produk ({images.length}/6)
        </h4>
        {images.length > 0 && (
          <ul className="mt-2.5 flex flex-wrap gap-2.5">
            {images.map((img) => (
              <li key={img.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${API_URL}/storage/${img.path}`}
                  alt={`Gambar produk ${product.name}`}
                  className="h-20 w-20 rounded-lg border border-[#E5E2DC] object-cover"
                />
                {img.is_primary && (
                  <span className="absolute left-1 top-1 rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Utama
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => deleteImage(img.id)}
                  disabled={busy}
                  aria-label={`Hapus gambar ${img.is_primary ? "utama" : ""} produk ${product.name}`}
                  className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-red-200 bg-white text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={uploadImage} className="mt-3 flex flex-wrap items-center gap-2.5">
          <label htmlFor={`img-${product.id}`} className="sr-only">
            Pilih gambar produk
          </label>
          <input
            ref={fileRef}
            id={`img-${product.id}`}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="max-w-[240px] text-xs text-slate-600 file:mr-2.5 file:rounded-lg file:border-0 file:bg-[#F1EFEA] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0B1F3A] hover:file:bg-[#E5E2DC]"
          />
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex min-h-[36px] items-center rounded-lg bg-[#0B1F3A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#132C4F] disabled:opacity-50"
          >
            {uploading ? "Mengunggah..." : "Unggah Gambar"}
          </button>
        </form>
      </section>

      {/* Varian */}
      <section>
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Varian ({variants.length})
        </h4>
        {variants.length > 0 && (
          <ul className="mt-2.5 space-y-1.5">
            {variants.map((v) => (
              <li
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-sm"
              >
                <span className="font-semibold text-[#0B1F3A]">
                  {v.name}
                  {v.sku && <span className="ml-2 font-mono text-xs text-slate-500">{v.sku}</span>}
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-mono text-xs text-slate-600">
                    +Rp {Number(v.price_delta ?? 0).toLocaleString("id-ID")}
                    {v.stock_quantity !== null && ` · stok ${v.stock_quantity}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteVariant(v.id)}
                    disabled={busy}
                    className="inline-flex min-h-[30px] items-center rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Hapus
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={addVariant} className="mt-3 grid gap-2.5 sm:grid-cols-[1.4fr_1fr_0.8fr_0.8fr_auto] sm:items-start">
          <div>
            <label htmlFor={`vn-${product.id}`} className="sr-only">
              Nama varian
            </label>
            <input
              id={`vn-${product.id}`}
              required
              maxLength={120}
              placeholder="Nama varian (mis. Ukuran XL)"
              value={variantForm.name}
              onChange={(e) => setVariantForm((f) => ({ ...f, name: e.target.value }))}
              className={inputCls}
            />
            {fieldError("name")}
          </div>
          <div>
            <label htmlFor={`vs-${product.id}`} className="sr-only">
              SKU varian
            </label>
            <input
              id={`vs-${product.id}`}
              placeholder="SKU"
              value={variantForm.sku}
              onChange={(e) => setVariantForm((f) => ({ ...f, sku: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor={`vp-${product.id}`} className="sr-only">
              Tambahan harga
            </label>
            <input
              id={`vp-${product.id}`}
              type="number"
              min="0"
              placeholder="Δ Harga"
              value={variantForm.price_delta}
              onChange={(e) => setVariantForm((f) => ({ ...f, price_delta: e.target.value }))}
              className={inputCls}
            />
            {fieldError("price_delta")}
          </div>
          <div>
            <label htmlFor={`vq-${product.id}`} className="sr-only">
              Stok varian
            </label>
            <input
              id={`vq-${product.id}`}
              type="number"
              min="0"
              placeholder="Stok"
              value={variantForm.stock_quantity}
              onChange={(e) => setVariantForm((f) => ({ ...f, stock_quantity: e.target.value }))}
              className={inputCls}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#132C4F] disabled:opacity-50"
          >
            Tambah
          </button>
        </form>
      </section>
    </div>
  );
}
