"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";

// FR-5 gap closure: form inquiry publik (tanpa akun) ke supplier via
// POST /inquiries (throttle:inquiry 5/menit + 50/hari, backend).
// Sebelumnya endpoint ini tidak pernah dipanggil frontend — jalur
// penjualan B2B untuk visitor terputus.
export function ProductInquiryForm({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const [form, setForm] = useState({
    sender_name: "",
    sender_email: "",
    sender_phone: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await api.post("/inquiries", {
        product_id: productId,
        sender_name: form.sender_name.trim(),
        sender_email: form.sender_email.trim(),
        sender_phone: form.sender_phone.trim() || undefined,
        message: form.message.trim(),
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors && Object.keys(err.errors).length > 0) {
          setFieldErrors(err.errors);
        } else {
          setError(err.message);
        }
      } else {
        setError("Tidak dapat terhubung ke server.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-200 bg-white p-6"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 font-bold text-emerald-800 ring-1 ring-inset ring-emerald-700/20"
          >
            ✓
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#0B1F3A]">
              Pertanyaan terkirim
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Supplier akan menerima pertanyaan Anda tentang{" "}
              <strong className="text-[#0B1F3A]">{productName}</strong> dan
              menghubungi melalui email yang Anda cantumkan.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const fieldError = (key: string) =>
    fieldErrors[key] ? (
      <p role="alert" className="mt-1 text-xs font-medium text-red-700">
        {fieldErrors[key][0]}
      </p>
    ) : null;

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-[#E5E2DC] bg-white p-6"
    >
      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
        Tanya Supplier
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Tanyakan harga, ketersediaan, atau spesifikasi {productName} — tanpa
        perlu akun.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="inq-name"
            className="block text-sm font-semibold text-slate-800"
          >
            Nama Anda *
          </label>
          <input
            id="inq-name"
            required
            maxLength={120}
            value={form.sender_name}
            onChange={(e) => set("sender_name", e.target.value)}
            className={`mt-1.5 block w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition hover:border-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25`}
            placeholder="Nama perusahaan / pribadi"
          />
          {fieldError("sender_name")}
        </div>
        <div>
          <label
            htmlFor="inq-email"
            className="block text-sm font-semibold text-slate-800"
          >
            Email *
          </label>
          <input
            id="inq-email"
            type="email"
            required
            maxLength={255}
            value={form.sender_email}
            onChange={(e) => set("sender_email", e.target.value)}
            className="mt-1.5 block w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition hover:border-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25"
            placeholder="email@perusahaan.co.id"
          />
          {fieldError("sender_email")}
        </div>
        <div>
          <label
            htmlFor="inq-phone"
            className="block text-sm font-semibold text-slate-800"
          >
            Telepon / WhatsApp (opsional)
          </label>
          <input
            id="inq-phone"
            type="tel"
            maxLength={30}
            value={form.sender_phone}
            onChange={(e) => set("sender_phone", e.target.value)}
            className="mt-1.5 block w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition hover:border-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25"
            placeholder="0812-xxxx-xxxx"
          />
          {fieldError("sender_phone")}
        </div>
        <div>
          <label
            htmlFor="inq-message"
            className="block text-sm font-semibold text-slate-800"
          >
            Pertanyaan *
          </label>
          <textarea
            id="inq-message"
            required
            rows={4}
            maxLength={2000}
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition hover:border-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#B45309]/25"
            placeholder="Contoh: berapa harga untuk pembelian 500 pcs? Apakah bisa kirim ke Semarang?"
          />
          {fieldError("message")}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#132C4F] active:scale-[0.98] disabled:opacity-50"
      >
        {loading ? "Mengirim..." : "Kirim Pertanyaan"}
      </button>
    </form>
  );
}
