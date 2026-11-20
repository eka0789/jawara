import type { MetadataRoute } from "next";

// FR-9: index control — public pages crawlable, private dashboard excluded.
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/directory"],
        disallow: ["/dashboard", "/login", "/register"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
