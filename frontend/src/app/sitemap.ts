import type { MetadataRoute } from "next";
import { fetchPublic } from "@/lib/api";
import type { DirectoryItem, Paginated } from "@/lib/types";

// FR-9: programmatic sitemap of public company profiles (SEO per spec Phase 10).

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const staticPages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/directory`, changeFrequency: "daily", priority: 0.9 },
  ];

  try {
    const res = await fetchPublic<Paginated<DirectoryItem>>("/directory?per_page=50");
    const profiles: MetadataRoute.Sitemap = res.data.map((p) => ({
      url: `${base}/directory/${p.slug}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
    return [...staticPages, ...profiles];
  } catch {
    return staticPages;
  }
}
