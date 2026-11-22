import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enables `node server.js` in the production Docker image (infrastructure/frontend.Dockerfile).
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    // CSP hanya untuk build produksi: React dev mode butuh 'unsafe-eval'
    // (rekonstruksi callstack) — menerapkannya di dev memicu error
    // "eval() is not supported" (tertangkap via Next dev overlay).
    if (process.env.NODE_ENV !== "production") {
      return [];
    }

    return [
      {
        source: "/:path*",
        headers: [
          // Audit infra: CSP defense-in-depth untuk SPA. `unsafe-inline` pada
          // script-src adalah keterbatasan hydration Next.js tanpa nonce
          // middleware — tetap membatasi connect-src/object-src/frame-ancestors.
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              // Backend API + Reverb websocket (http/https dev, wss prod).
              "connect-src 'self' " + (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000") + " ws: wss:",
              "font-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "frame-ancestors 'none'",
              "form-action 'self'",
            ].join("; "),
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
