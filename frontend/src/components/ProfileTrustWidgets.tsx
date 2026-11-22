"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  author_name: string;
  created_at: string;
}

interface ReviewsResponse {
  data: Review[];
  meta: { total: number; rating_avg: number };
}

function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    // Audit a11y: span tanpa role tidak diekspos ke screen reader —
    // role="img" + glyph disembunyikan agar label terbaca bersih.
    <span
      role="img"
      aria-label={`Rating ${value.toFixed(1)} dari 5`}
      className="text-amber-500"
    >
      <span aria-hidden="true">{"★".repeat(full)}</span>
      <span aria-hidden="true" className="text-slate-300">
        {"★".repeat(5 - full)}
      </span>
    </span>
  );
}

interface ProfileTrustProps {
  slug: string;
  organizationName: string;
}

// Tier 1 trust widgets (audit feature plan): rating + reviews + follow.
// Anonymous visitors see everything read-only; logged-in users can follow
// and write one review per business.

export function ProfileTrustWidgets({ slug, organizationName }: ProfileTrustProps) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const reviews = useQuery({
    queryKey: ["reviews", slug],
    queryFn: async () => (await api.get<ReviewsResponse>(`/businesses/${slug}/reviews`)),
  });

  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get<{ data: { user: { id: string } } }>("/auth/me")).data,
    retry: false,
  });

  const following = useQuery({
    queryKey: ["following", slug],
    queryFn: async () => {
      try {
        const profile = await api.get<{ data: { is_following: boolean | null; followers_count: number } }>(
          `/directory/${slug}`
        );
        return profile.data;
      } catch {
        return null;
      }
    },
    retry: false,
  });

  const toggleFollow = useMutation({
    mutationFn: (isFollowing: boolean) =>
      isFollowing
        ? api.delete<{ message: string }>(`/businesses/${slug}/follow`)
        : api.post<{ message: string }>(`/businesses/${slug}/follow`),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["following", slug] });
    },
    onError: (err) => setMessage({ kind: "err", text: err instanceof ApiError ? err.message : "Terjadi kesalahan." }),
  });

  const submitReview = useMutation({
    mutationFn: () => api.post<{ message: string }>(`/businesses/${slug}/reviews`, { rating, comment }),
    onSuccess: (res) => {
      setMessage({ kind: "ok", text: res.message });
      setShowForm(false);
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["reviews", slug] });
    },
    onError: (err) =>
      setMessage({ kind: "err", text: err instanceof ApiError ? err.message : "Terjadi kesalahan." }),
  });

  const isLoggedIn = !!me.data;
  const followers = following.data?.followers_count ?? 0;

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Ulasan & Reputasi
          </h2>
          {reviews.data && reviews.data.meta.rating_avg > 0 ? (
            <p className="mt-1 flex items-center gap-2 text-sm">
              <Stars value={reviews.data.meta.rating_avg} />
              <span className="font-semibold text-[#0B1F3A]">
                {reviews.data.meta.rating_avg.toFixed(1)}
              </span>
              <span className="text-slate-500">
                ({reviews.data.meta.total} ulasan)
              </span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-500">Belum ada ulasan.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
            {followers} pengikut
          </span>
          {isLoggedIn && (
            <button
              type="button"
              onClick={() => toggleFollow.mutate(following.data?.is_following === true)}
              disabled={toggleFollow.isPending}
              className={`inline-flex min-h-[40px] items-center rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
                following.data?.is_following
                  ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  : "bg-amber-400 text-[#0B1F3A] hover:bg-amber-300"
              }`}
            >
              {following.data?.is_following ? "Berhenti mengikuti" : "Ikuti"}
            </button>
          )}
        </div>
      </div>

      {message && (
        <div
          role={message.kind === "err" ? "alert" : "status"}
          className={`mt-4 rounded-lg px-4 py-3 text-sm ${
            message.kind === "ok"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      {isLoggedIn && !showForm && (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
        >
          Tulis ulasan
        </button>
      )}

      {isLoggedIn && showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitReview.mutate();
          }}
          className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4"
        >
          <div>
            <label htmlFor="review-rating" className="text-sm font-semibold text-slate-800">
              Rating
            </label>
            <select
              id="review-rating"
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-48"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {"★".repeat(n)} ({n})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="review-comment" className="text-sm font-semibold text-slate-800">
              Ulasan
            </label>
            <textarea
              id="review-comment"
              required
              minLength={10}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Bagikan pengalaman Anda bertransaksi dengan supplier ini…"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitReview.isPending}
              className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitReview.isPending ? "Mengirim…" : "Kirim ulasan"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {!isLoggedIn && (
        <p className="mt-4 text-sm text-slate-500">
          Masuk untuk menulis ulasan dan mengikuti supplier ini.
        </p>
      )}

      <ReviewsList slug={slug} reviews={reviews.data?.data ?? []} />
    </div>
  );
}

function ReviewsList({ slug, reviews }: { slug: string; reviews: Review[] }) {
  if (reviews.length === 0) return null;

  return (
    <ul className="mt-4 space-y-3 border-t border-slate-100 pt-4">
      {reviews.map((r) => (
        <li key={r.id} className="rounded-xl bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#0B1F3A]">{r.author_name}</p>
            <Stars value={r.rating} />
          </div>
          {r.comment && <p className="mt-1.5 text-sm text-slate-700">{r.comment}</p>}
          <p className="mt-1 text-xs text-slate-400">{formatDate(r.created_at)}</p>
        </li>
      ))}
    </ul>
  );
}
