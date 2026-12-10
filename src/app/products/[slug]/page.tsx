import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BLOOP_PRODUCTS, getProductBySlug } from "@/data/products";
import { ProductExperienceClient } from "@/components/pages/ProductExperienceClient";

export function generateStaticParams() {
  return BLOOP_PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: `${product.name} — ${product.category}`,
    description: product.shortDescription,
  };
}

async function ProductSlugContent({
  params,
}: {
  params: PageProps<"/products/[slug]">["params"];
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return <ProductExperienceClient product={product} />;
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
