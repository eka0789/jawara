"use client";

// Tier 4 realtime wiring (audit gap: backend broadcast ready, frontend belum
// terhubung). Laravel Echo over Reverb websocket. Returns null when Reverb
// env vars are absent so every consumer degrades to polling/fetch fallback.
import Echo from "laravel-echo";
import Pusher from "pusher-js";

let instance: Echo<"pusher"> | null = null;

export function getEcho(): Echo<"pusher"> | null {
  if (typeof window === "undefined") return null;
  if (instance) return instance;

  const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
  if (!key) return null;

  // laravel-echo (reverb broadcaster) resolves pusher-js from the global.
  (window as unknown as { Pusher?: typeof Pusher }).Pusher = Pusher;

  // Options type laravel-echo belum mengenal "reverb" secara literal —
  // runtime-nya didukung penuh (alias broadcaster pusher over Reverb).
  const options = {
    broadcaster: "reverb",
    key,
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? "localhost",
    wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 443),
    forceTLS: (process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "https") === "https",
    enabledTransports: ["ws", "wss"],
    // AD-7: private channel auth via Sanctum session cookies.
    // Broadcast::routes() terdaftar di routes/web.php (bukan prefix /api).
    authEndpoint: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/broadcasting/auth`,
    withCredentials: true,
  } as unknown as ConstructorParameters<typeof Echo>[0];

  instance = new Echo(options) as Echo<"pusher">;

  return instance;
}
