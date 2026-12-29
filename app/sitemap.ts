import type { MetadataRoute } from "next";
import { articlePosts } from "@/lib/data/articles";
import { labProducts } from "@/lib/data/products";
import { services } from "@/lib/data/services";
import { getPublishedArticles } from "@/lib/queries";

// Read the database on each request so newly published articles show up.
export const dynamic = "force-dynamic";

const SITE_URL = "https://iconicdentaldesigns.com";

const staticPaths = [
  "",
  "/design-services",
  "/dental-lab-services",
  "/dental-milling-services",
  "/articles",
  "/customer-reviews",
  "/webinars",
  "/contact-us",
  "/download-rx-form",
  "/shipping-label",
  "/track-case",
  "/privacy-policy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    ...staticPaths,
    ...services.map((s) => `/services/${s.slug}`),
    ...labProducts.map((p) => `/products/${p.slug}`),
    ...labProducts.map((p) => `/dental-milling-services/${p.slug}`),
  ];

  // Built-in articles first; a database article with the same slug replaces it.
  const articles = new Map<string, string | undefined>(
    articlePosts.map((a) => [a.slug, undefined])
  );
  try {
    for (const a of await getPublishedArticles()) {
      articles.set(a.slug, a.updatedAt || undefined);
    }
  } catch (error) {
    // Still serve the rest of the sitemap if the database is unreachable.
    console.error("sitemap: could not load articles", error);
  }

  return [
    ...paths.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...Array.from(articles, ([slug, lastModified]) => ({
      url: `${SITE_URL}/articles/${slug}`,
      lastModified,
    })),
  ];
}
