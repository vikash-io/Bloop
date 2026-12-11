import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { KineticHeadingMask, RevealSection } from "@/components/ui/MotionPrimitives";
import { ProductsCatalogueClient } from "@/components/pages/ProductsCatalogueClient";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore the ITZU product catalogue sourced live from our hardware database, including Goofy Companion and upcoming releases.",
};

async function ProductsGate() {
  await requireAuthenticatedUser("/products");

  return (
    <div className="bg-[#F5F1E9] text-[#17212B]">
      <section className="border-b border-[#DDD4C6] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
            ITZU Catalogue
          </p>
          <h1
            id="main-heading"
            className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
          >
            <KineticHeadingMask>ITZU Products</KineticHeadingMask>
          </h1>
          <p className="prose-pretty mt-3 max-w-xl text-base text-[#555E67] sm:text-lg">
            Thoughtfully designed consumer devices inspired by &ldquo;It&apos;s
            you.&rdquo; Browse our live hardware catalogue below alongside our upcoming
            roadmap.
          </p>
        </div>
      </section>

      {/* Active Catalogue */}
      <section className="border-b border-[#DDD4C6] bg-[#FFFFFF] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <ProductsCatalogueClient />
        </div>
      </section>

      {/* Clean Upcoming Products Area */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#68717A] uppercase">
              Expanding Lineup
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold text-[#17212B]">
              Upcoming ITZU releases
            </h2>
            <p className="prose-pretty mt-3 max-w-xl text-base text-[#555E67]">
              Additional ITZU devices are currently in early concept exploration and will
              join this catalogue once announced.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-7">
                <p className="font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                  PRODUCT 02 // IN CONCEPT EXPLORATION
                </p>
                <h3 className="font-editorial mt-3 text-xl font-bold text-[#17212B]">
                  Future Companion Hardware
                </h3>
                <p className="mt-2 text-sm text-[#555E67]">
                  Details and industrial designs will be published here when ready for
                  preview.
                </p>
              </div>
              <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-7">
                <p className="font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                  PRODUCT 03 // FUTURE SERIES
                </p>
                <h3 className="font-editorial mt-3 text-xl font-bold text-[#17212B]">
                  Everyday Desk &amp; Carry Objects
                </h3>
                <p className="mt-2 text-sm text-[#555E67]">
                  Built to share ITZU&apos;s warm material language and unified shopping
                  experience.
                </p>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>
    </div>
  );
}

export default function ProductsCataloguePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#F5F1E9] py-20 text-[#17212B]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <div className="h-5 w-32 bg-[#E8D9C5]" />
            <div className="mt-4 h-12 w-64 bg-[#E8D9C5]" />
          </div>
        </div>
      }
    >
      <ProductsGate />
    </Suspense>
  );
}
