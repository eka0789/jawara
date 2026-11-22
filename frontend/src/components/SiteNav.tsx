"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { MeResponse } from "@/lib/types";

const PUBLIC_LINKS = [
  { href: "/directory", label: "Direktori Bisnis" },
  { href: "/products", label: "Katalog Produk" },
  { href: "/dashboard", label: "Dashboard" },
];

// Audit UI/UX: header sebelumnya selalu menampilkan "Masuk/Daftar Bisnis"
// bahkan saat sesi aktif. Query /auth/me ringan (60s stale, guest-safe).
// SSR awal merender versi guest agar tidak hydration mismatch.
function useAuthState() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return (await api.get<MeResponse>("/auth/me")).data;
      } catch {
        return null; // guest atau backend tidak terjangkau — header tetap fungsional
      }
    },
    staleTime: 60_000,
    retry: false,
  });
}

function AuthLinks() {
  const me = useAuthState();
  const firstName = me.data?.user.name.split(" ")[0];

  if (firstName) {
    return (
      <Link
        href="/dashboard"
        className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#132C4F] active:scale-[0.98]"
      >
        Ruang Kerja · {firstName}
      </Link>
    );
  }

  return (
    <>
      <Link
        href="/login"
        className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#0B1F3A] transition hover:bg-[#F8F7F4] active:scale-[0.98]"
      >
        Masuk
      </Link>
      <Link
        href="/register"
        className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#132C4F] active:scale-[0.98]"
      >
        Daftar Bisnis
      </Link>
    </>
  );
}

function MobileAuthLinks({ onNavigate }: { onNavigate: () => void }) {
  const me = useAuthState();
  const firstName = me.data?.user.name.split(" ")[0];

  if (firstName) {
    return (
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className="col-span-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-4 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
      >
        Ruang Kerja · {firstName}
      </Link>
    );
  }

  return (
    <>
      <Link
        href="/login"
        onClick={onNavigate}
        className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#E5E2DC] bg-white px-4 text-sm font-semibold text-[#0B1F3A] transition hover:bg-[#F8F7F4]"
      >
        Masuk
      </Link>
      <Link
        href="/register"
        onClick={onNavigate}
        className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B1F3A] px-4 text-sm font-semibold text-white transition hover:bg-[#132C4F]"
      >
        Daftar Bisnis
      </Link>
    </>
  );
}

export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 12);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 border-b transition-all duration-200 ${
        scrolled
          ? "border-[#D4CFC5] bg-white/92 shadow-[0_6px_20px_-8px_rgba(11,31,58,0.12)] backdrop-blur-md"
          : "border-[#E5E2DC] bg-white"
      }`}
    >
      {children}
    </header>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      {/* Desktop navigation */}
      <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
        {PUBLIC_LINKS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative rounded-lg px-3.5 py-2 text-sm transition ${
                active
                  ? "bg-[#0B1F3A]/[0.05] font-semibold text-[#0B1F3A]"
                  : "font-medium text-slate-600 hover:bg-[#F8F7F4] hover:text-[#0B1F3A]"
              }`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-3.5 -bottom-[17px] h-[2.5px] rounded-full bg-[#B45309] transition-transform duration-200 ${
                  active ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </Link>
          );
        })}

        <div className="ml-3 flex items-center gap-2 border-l border-[#E5E2DC] pl-4">
          <AuthLinks />
        </div>
      </nav>

      {/* Mobile menu trigger (labeled per antislop-layoutmobile) */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-site-menu"
        aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E5E2DC] bg-white px-3.5 py-2 text-sm font-semibold text-[#0B1F3A] transition hover:bg-[#F8F7F4] active:scale-[0.98] md:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-4 w-4"
        >
          {open ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 5l10 10M15 5L5 15" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h14M3 10h14M3 15h14" />
          )}
        </svg>
        <span>{open ? "Tutup" : "Menu"}</span>
      </button>

      {/* Mobile slide-down drawer + subtle backdrop */}
      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-x-0 bottom-0 top-16 z-30 bg-[#0B1F3A]/25 md:hidden"
          />
          <div
            id="mobile-site-menu"
            className="jawara-slide-down fixed inset-x-0 top-16 z-40 border-b border-[#E5E2DC] bg-white px-4 pb-5 pt-3 shadow-xl md:hidden"
          >
            <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
              {PUBLIC_LINKS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "border-l-2 border-[#B45309] bg-[#F8F7F4] font-semibold text-[#0B1F3A]"
                        : "text-slate-700 hover:bg-[#F8F7F4]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span className="text-xs font-semibold text-[#B45309]">
                        Aktif
                      </span>
                    )}
                  </Link>
                );
              })}
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#E5E2DC] pt-3">
                <MobileAuthLinks onNavigate={() => setOpen(false)} />
              </div>
            </nav>
          </div>
        </>
      )}
    </>
  );
}
