import type { MetadataRoute } from "next";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { deriveProductSlug, SupabaseProductRow } from "@/data/products";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://itzu.studio";
  const staticRoutes = ["/", "/products", "/shop", "/about", "/support", "/cart"];

  let productSlugs = ["goofy"];
  try {
    const supabase = createSupabasePublicClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, slug");
      if (!error && Array.isArray(data) && data.length > 0) {
        productSlugs = Array.from(
          new Set(
            (data as SupabaseProductRow[]).map((r) =>
              deriveProductSlug(r.name, r.slug)
            )
          )
        );
      }
    }
  } catch {
    // Fallback safely to known product route if build environment is offline
  }

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      changeFrequency: "weekly" as const,
      priority: route === "/" ? 1 : 0.8,
    })),
    ...productSlugs.map((slug) => ({
      url: `${baseUrl}/products/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
  ];
}
