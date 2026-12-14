import type { MetadataRoute } from "next";
import { absoluteUrl, publicPages } from "@/lib/seo";
import { destinations } from "@/data/destinations";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...Object.keys(publicPages),
    ...destinations.map(d => `/destinations/${d.slug}`)
  ].map(path => ({ url: absoluteUrl(path) }));
}
