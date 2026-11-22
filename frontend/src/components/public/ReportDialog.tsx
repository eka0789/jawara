"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";

const REASONS = [
  { value: "spam", label: "Spam / iklan tidak relevan" },
  { value: "fraud", label: "Kecurangan / penipuan" },
  { value: "offensive", label: "Konten ofensif" },
  { value: "infringement", label: "Pelanggaran hak / merek" },
  { value: "other", label: "Lainnya" },
];

// FR-8 gap closure: pengunjung (termasuk guest) bisa melaporkan produk atau
// profil bisnis yang bermasalah — sebelumnya hanya sisi admin resolve yang ada.
export function ReportDialog({
  subjectType,
  subjectId,
  subjectLabel,
}: {
  subjectType: "product" | "business_profile";
  subjectId: string;
  subjectLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("spam");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await api.post("/reports", {
        subject_type: subjectType,
        subject_id: subjectId,
        reason,
        description: description.trim() || undefined,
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
      <p role="status" className="rounded-lg bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
        ✓ Laporan terkirim — moderator JAWARA akan meninjau.
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="text-xs font-medium text-slate-500 underline-offset-2 transition hover:text-red-700 hover:underline"
      >
        🚩 Laporkan {subjectType === "product" ? "produk" : "profil"} ini
      </button>

      {open && (
        <form
          onSubmit={onSubmit}
          className="mt-2.5 space-y-2.5 rounded-xl border border-red-200 bg-red-50/40 p-4"
        >
          <p className="text-xs font-semibold text-slate-700">
            Laporkan {subjectLabel} ke moderator JAWARA:
          </p>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          <div>
            <label htmlFor="report-reason" className="sr-only">
              Alasan laporan
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="block w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="report-desc" className="sr-only">
              Penjelasan (opsional)
            </label>
            <textarea
              id="report-desc"
              rows={2}
              maxLength={2000}
              placeholder="Penjelasan singkat (opsional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500"
            />
            {fieldErrors.subject_id && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                {fieldErrors.subject_id[0]}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[36px] items-center rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
          >
            {loading ? "Mengirim..." : "Kirim Laporan"}
          </button>
        </form>
      )}
    </div>
  );
}
