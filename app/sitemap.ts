import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (siteConfig.siteUrl ?? "https://aureve.studio").replace(/\/$/, "");
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/visualise`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/designs`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/gallery`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/aureve`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/credits`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
