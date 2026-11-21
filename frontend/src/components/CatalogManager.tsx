"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { Alert, DashboardHeader, EmptyState, Loading, StatusBadge } from "@/components/ui";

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

// Catalog management (FR-5): products & services per organization.
export function CatalogManager({ orgId }: { orgId: string }) {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyProduct);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const catalog = useQuery({
    queryKey: ["catalog", orgId],
    queryFn: async () => (await api.get<{ data: { products: Product[]; services: Service[] } }>("/catalog", orgId)).data,
  });

  const createProduct = useMutation({
    mutationFn: (payload: { name: string; description?: string; price?: string; unit_of_measure?: string; min_order_quantity?: string; stock_quantity?: string; price_visibility: string; status: string }) =>
      api.post<{ data: Product; message: string }>("/catalog/products", payload, orgId),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setCreating(false);
      setForm(emptyProduct);
      queryClient.invalidateQueries({ queryKey: ["catalog", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  const archive = useMutation({
    mutationFn: (id: string) => api.post<{ message: string }>(`/catalog/products/${id}/archive`, {}, orgId),
    onSuccess: () => {
      setMessage({ kind: "ok", text: "Produk diarsipkan." });
      queryClient.invalidateQueries({ queryKey: ["catalog", orgId] });
    },
    onError: (err) => handleError(err, setMessage),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <DashboardHeader
        title="Katalog Produk & Jasa"
        actions={
          !creating && (
            <button onClick={() => setCreating(true)} className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132c4f]">
              + Produk Baru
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
          className="mb-8 space-y-3 rounded-2xl border border-amber-400/50 bg-white p-6"
        >
          <h3 className="font-semibold text-[#0B1F3A]">Produk Baru</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-500">Nama produk *</label>
              <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Harga (IDR, kosong = harga minta)</label>
              <input type="number" min="0" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Visibilitas harga</label>
              <select value={form.price_visibility} onChange={(e) => setForm((f) => ({ ...f, price_visibility: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="public">Publik</option>
                <option value="on_request">Harga minta</option>
                <option value="members_only">Anggota saja</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Satuan</label>
              <input value={form.unit_of_measure} onChange={(e) => setForm((f) => ({ ...f, unit_of_measure: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">MOQ</label>
              <input type="number" min="1" value={form.min_order_quantity} onChange={(e) => setForm((f) => ({ ...f, min_order_quantity: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Stok (opsional)</label>
              <input type="number" min="0" value={form.stock_quantity} onChange={(e) => setForm((f) => ({ ...f, stock_quantity: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Deskripsi</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={createProduct.isPending} className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {createProduct.isPending ? "Menyimpan…" : "Simpan Produk"}
            </button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-600">
              Batal
            </button>
          </div>
        </form>
      )}

      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Produk</h3>
      {catalog.isLoading ? (
        <Loading />
      ) : (catalog.data?.products?.length ?? 0) === 0 ? (
        <div className="mt-2"><EmptyState title="Belum ada produk" body="Tambahkan produk agar buyer dapat menemukan Anda." /></div>
      ) : (
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Harga</th>
                <th className="px-4 py-3">Visibilitas</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {catalog.data!.products.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-800">{p.name}</td>
                  <td className="px-4 py-3">{formatRupiah(p.price)}</td>
                  <td className="px-4 py-3 text-slate-600">{p.price_visibility}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3">
                    {p.status !== "archived" && (
                      <button onClick={() => archive.mutate(p.id)} disabled={archive.isPending} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                        Arsipkan
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 className="mb-2 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Jasa</h3>
      {(catalog.data?.services?.length ?? 0) === 0 ? (
        <EmptyState title="Belum ada jasa" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Harga mulai</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {catalog.data!.services.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-800">{s.name}</td>
                  <td className="px-4 py-3">{formatRupiah(s.starting_price)}</td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function handleError(err: unknown, setMessage: (m: { kind: "ok" | "err"; text: string }) => void) {
  if (err instanceof ApiError) setMessage({ kind: "err", text: err.message });
  else setMessage({ kind: "err", text: "Tidak dapat terhubung ke server." });
}
