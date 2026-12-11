import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { ProductExperienceLoader } from "@/components/pages/ProductExperienceLoader";

export function generateStaticParams() {
  return [{ slug: "goofy" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const label = slug === "goofy" ? "Goofy Companion" : slug.replace(/-/g, " ");
  return {
    title: `${label} — Product`,
    description: `Explore ${label} by ITZU, fetched live from our hardware catalogue.`,
  };
}

async function ProductSlugContent({
  params,
}: {
  params: PageProps<"/products/[slug]">["params"];
}) {
  const { slug } = await params;
  await requireAuthenticatedUser(`/products/${slug}`);
  return <ProductExperienceLoader slug={slug} />;
}

export default function ProductSlugPage({
  params,
}: PageProps<"/products/[slug]">) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="min-h-[80vh] bg-[#F5F1E9] py-20 text-[#17212B]"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <div className="h-4 w-36 bg-[#E8D9C5]" />
            <div className="mt-6 h-12 w-64 bg-[#E8D9C5]" />
            <div className="mt-4 h-5 w-96 max-w-full bg-[#DDD4C6]" />
          </div>
        </div>
      }
    >
      <ProductSlugContent params={params} />
    </Suspense>
  );
}
