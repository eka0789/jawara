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
};

export default nextConfig;
