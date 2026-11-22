"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { AiDescriptionButton } from "@/components/ai/AiDescriptionButton";
import { CatalogProductAssets } from "@/components/CatalogProductAssets";
import {
  Alert,
  btnPrimary,
  btnSecondary,
  DashboardHeader,
  EmptyState,
  ErrorState,
  inputClass,
  Loading,
  StatusBadge,
  textareaClass,
} from "@/components/ui";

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

interface Product {
  id: string;
  name: string;
  slug: string;
  price: string | null;
  price_visibility: string;
  unit_of_measure: string;
  min_order_quantity: number;
  stock_quantity: number | null;
  status: string;
  category?: { name: string } | null;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

interface Service {
  id: string;
  name: string;
  starting_price: string | null;
  status: string;
}

const emptyProduct = {
  name: "",
  description: "",
  price: "",
  unit_of_measure: "pcs",
  min_order_quantity: "1",
  stock_quantity: "",
  price_visibility: "public",
  status: "draft",
};

const VISIBILITY_LABEL: Record<string, string> = {
  public: "Publik",
  on_request: "Harga minta",
  members_only: "Anggota saja",
};

// Catalog management (FR-5): products & services per organization.
export function CatalogManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyProduct);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  // FR-5 gap closure: panel kelola gambar & varian per produk.
  const [managingId, setManagingId] = useState<string | null>(null);

  const catalog = useQuery({
    queryKey: ["catalog", orgId],
    queryFn: async () =>
      (await api.get<{ data: { products: Product[]; services: Service[] } }>("/catalog", orgId)).data,
  });

  const createProduct = useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string;
      price?: string;
      unit_of_measure?: string;
      min_order_quantity?: string;
      stock_quantity?: string;
      price_visibility: string;
      status: string;
    }) => api.post<{ data: Product; message: string }>("/catalog/products", payload, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setCreating(false);
      setForm(emptyProduct);
      queryClient.invalidateQueries({ queryKey: ["catalog", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const archive = useMutation({
    mutationFn: (id: string) =>
      api.post<{ message: string }>(`/catalog/products/${id}/archive`, {}, orgId),
    onSuccess: () => {
      setMessage({ kind: "ok", text: "Produk berhasil diarsipkan." });
      queryClient.invalidateQueries({ queryKey: ["catalog", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  // C8 (audit): services could not be created from the UI at all.
  const [creatingService, setCreatingService] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    service_area: "",
    status: "draft",
  });

  const createService = useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string;
      service_area?: string;
      status: string;
    }) => api.post<{ data: Service; message: string }>("/catalog/services", payload, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setCreatingService(false);
      setServiceForm({ name: "", description: "", service_area: "", status: "draft" });
      queryClient.invalidateQueries({ queryKey: ["catalog", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  // C8 (audit): publish/draft toggle — products were previously stuck as draft.
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch<{ message: string }>(`/catalog/products/${id}`, { status }, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["catalog", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <DashboardHeader
        title="Katalog Produk & Jasa"
        subtitle="Kelola daftar produk dan layanan yang ditawarkan organisasi Anda kepada pembeli B2B."
        actions={
          !creating && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className={btnPrimary}
            >
              + Tambah Produk
            </button>
          )
        }
      />
      {message && <Alert kind={message.kind} text={message.text} />}

      {creating && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createProduct.mutate({ ...form, price: form.price || undefined });
          }}
          className="mb-8 space-y-4 rounded-2xl border border-[#B45309]/40 bg-white p-6 shadow-sm sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-[#F1EFEA] pb-3">
            <h2 className="text-base font-bold text-[#0B1F3A]">Tambah Produk Baru</h2>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-xs font-semibold text-slate-600 hover:text-[#0B1F3A]"
            >
              Tutup
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="cat-name" className="block text-sm font-semibold text-slate-800">
                Nama produk *
              </label>
              <input
                id="cat-name"
                required
                placeholder="Contoh: Kardus Corrugated 3 Ply"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cat-price" className="block text-sm font-semibold text-slate-800">
                Harga (IDR, kosong = harga minta)
              </label>
              <input
                id="cat-price"
                type="number"
                min="0"
                placeholder="0"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cat-vis" className="block text-sm font-semibold text-slate-800">
                Visibilitas harga
              </label>
              <select
                id="cat-vis"
                value={form.price_visibility}
                onChange={(e) => setForm((f) => ({ ...f, price_visibility: e.target.value }))}
                className={inputClass}
              >
                <option value="public">Publik</option>
                <option value="on_request">Harga minta</option>
                <option value="members_only">Anggota saja</option>
              </select>
            </div>
            <div>
              <label htmlFor="cat-status" className="block text-sm font-semibold text-slate-800">
                Status publikasi
              </label>
              <select
                id="cat-status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className={inputClass}
              >
                <option value="draft">Draft (tidak tayang)</option>
                <option value="published">Tayang di katalog</option>
              </select>
            </div>
            <div>
              <label htmlFor="cat-unit" className="block text-sm font-semibold text-slate-800">
                Satuan
              </label>
              <input
                id="cat-unit"
                placeholder="pcs, kg, karton"
                value={form.unit_of_measure}
                onChange={(e) => setForm((f) => ({ ...f, unit_of_measure: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cat-moq" className="block text-sm font-semibold text-slate-800">
                Minimum Order (MOQ)
              </label>
              <input
                id="cat-moq"
                type="number"
                min="1"
                value={form.min_order_quantity}
                onChange={(e) => setForm((f) => ({ ...f, min_order_quantity: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cat-stock" className="block text-sm font-semibold text-slate-800">
                Stok (opsional)
              </label>
              <input
                id="cat-stock"
                type="number"
                min="0"
                placeholder="Kosongkan jika dibuat sesuai pesanan"
                value={form.stock_quantity}
                onChange={(e) => setForm((f) => ({ ...f, stock_quantity: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="cat-desc" className="block text-sm font-semibold text-slate-800">
                Deskripsi produk
              </label>
              <AiDescriptionButton
                orgId={orgId}
                productName={form.name}
                onGenerated={(description) => setForm((f) => ({ ...f, description }))}
              />
            </div>
            <textarea
              id="cat-desc"
              rows={3}
              placeholder="Spesifikasi bahan, ukuran, dan ketentuan pengiriman..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={textareaClass}
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="submit"
              disabled={createProduct.isPending}
              className={btnPrimary}
            >
              {createProduct.isPending ? "Menyimpan..." : "Simpan Produk"}
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className={btnSecondary}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {catalog.isLoading ? (
        <Loading label="Memuat katalog..." />
      ) : catalog.isError ? (
        <ErrorState
          title="Gagal memuat katalog"
          onRetry={() => catalog.refetch()}
        />
      ) : (
        <>
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Daftar Produk ({catalog.data?.products?.length ?? 0})
            </h2>
            {(catalog.data?.products?.length ?? 0) === 0 ? (
              <div className="mt-3">
                <EmptyState
                  showIllustration
                  title="Belum ada produk di katalog"
                  body="Tambahkan produk pertama agar pembeli B2B dapat menemukan penawaran Anda."
                  action={
                    !creating && (
                      <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className={btnPrimary}
                      >
                        + Tambah Produk
                      </button>
                    )
                  }
                />
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
                <table className="w-full min-w-[600px] text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Nama Produk</th>
                      <th className="px-4 py-3">Harga</th>
                      <th className="px-4 py-3">Visibilitas</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA]">
                    {catalog.data!.products.map((p) => (
                      <tr key={p.id} className="transition hover:bg-[#F8F7F4]/60">
                        <td className="px-4 py-3.5 font-semibold text-[#0B1F3A]">
                          {p.name}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-800 tabular-nums">
                          {formatRupiah(p.price)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {VISIBILITY_LABEL[p.price_visibility] ?? p.price_visibility}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {p.status !== "archived" && (
                            <div className="flex justify-end gap-2">
                              {/* C8 (audit): suppliers can publish/unpublish
                                  listings — previously impossible from the UI. */}
                              <button
                                type="button"
                                onClick={() =>
                                  setStatus.mutate({
                                    id: p.id,
                                    status: p.status === "published" ? "draft" : "published",
                                  })
                                }
                                disabled={setStatus.isPending}
                                className={`inline-flex min-h-[36px] items-center rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                                  p.status === "published"
                                    ? "border border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                    : "bg-emerald-700 text-white hover:bg-emerald-800"
                                }`}
                              >
                                {p.status === "published" ? "Jadikan Draft" : "Publikasikan"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setManagingId((v) => (v === p.id ? null : p.id))}
                                aria-expanded={managingId === p.id}
                                className={`inline-flex min-h-[36px] items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                  managingId === p.id
                                    ? "border-[#0B1F3A] bg-[#0B1F3A] text-white"
                                    : "border-[#E5E2DC] bg-white text-[#0B1F3A] hover:border-[#0B1F3A]"
                                }`}
                              >
                                Gambar & Varian
                              </button>
                              <button
                                type="button"
                                onClick={() => archive.mutate(p.id)}
                                disabled={archive.isPending}
                                className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                              >
                                Arsipkan
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* FR-5 gap closure: panel kelola gambar & varian untuk produk terpilih. */}
            {managingId &&
              catalog.data?.products
                .filter((p) => p.id === managingId)
                .map((p) => (
                  <CatalogProductAssets key={p.id} orgId={orgId} product={p} />
                ))}
          </section>

          <section className="mt-10">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
                Daftar Jasa ({catalog.data?.services?.length ?? 0})
              </h2>
              <button
                type="button"
                onClick={() => setCreatingService((v) => !v)}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:border-[#0B1F3A]"
              >
                {creatingService ? "Tutup" : "+ Tambah Jasa"}
              </button>
            </div>

            {creatingService && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createService.mutate({ ...serviceForm, description: serviceForm.description || undefined });
                }}
                className="mt-3 grid gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-5 sm:grid-cols-2"
              >
                <div>
                  <label htmlFor="svc-name" className="block text-sm font-semibold text-slate-800">
                    Nama jasa *
                  </label>
                  <input
                    id="svc-name"
                    required
                    value={serviceForm.name}
                    onChange={(e) => setServiceForm((f) => ({ ...f, name: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="svc-area" className="block text-sm font-semibold text-slate-800">
                    Area layanan
                  </label>
                  <input
                    id="svc-area"
                    placeholder="Salatiga, Semarang, Solo"
                    value={serviceForm.service_area}
                    onChange={(e) => setServiceForm((f) => ({ ...f, service_area: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="svc-desc" className="block text-sm font-semibold text-slate-800">
                    Deskripsi
                  </label>
                  <textarea
                    id="svc-desc"
                    rows={2}
                    value={serviceForm.description}
                    onChange={(e) => setServiceForm((f) => ({ ...f, description: e.target.value }))}
                    className={textareaClass}
                  />
                </div>
                <div>
                  <label htmlFor="svc-status" className="block text-sm font-semibold text-slate-800">
                    Status publikasi
                  </label>
                  <select
                    id="svc-status"
                    value={serviceForm.status}
                    onChange={(e) => setServiceForm((f) => ({ ...f, status: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Tayang</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={createService.isPending}
                    className={btnPrimary}
                  >
                    {createService.isPending ? "Menyimpan…" : "Simpan Jasa"}
                  </button>
                </div>
              </form>
            )}

            {(catalog.data?.services?.length ?? 0) === 0 ? (
              <div className="mt-3">
                <EmptyState
                  title="Belum ada layanan jasa"
                  body="Layanan jasa yang ditambahkan organisasi Anda akan tampil di sini."
                />
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white">
                <table className="w-full min-w-[480px] text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-left text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Nama Jasa</th>
                      <th className="px-4 py-3">Harga Mulai</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA]">
                    {catalog.data!.services.map((s) => (
                      <tr key={s.id} className="transition hover:bg-[#F8F7F4]/60">
                        <td className="px-4 py-3.5 font-semibold text-[#0B1F3A]">
                          {s.name}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-800 tabular-nums">
                          {formatRupiah(s.starting_price)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={s.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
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
