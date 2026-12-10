import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getAllProducts } from "@/data/products";
import { KineticHeadingMask, RevealSection } from "@/components/ui/MotionPrimitives";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore the BLOOP product catalogue—starting with GOOFY, our interactive smart companion keychain, plus upcoming releases in development.",
};

export default function ProductsCataloguePage() {
  const products = getAllProducts();

  return (
    <div className="bg-[#F5F1E9] text-[#17212B]">
      <section className="border-b border-[#DDD4C6] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
            BLOOP Catalogue
          </p>
          <h1
            id="main-heading"
            className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
          >
            <KineticHeadingMask>BLOOP Products</KineticHeadingMask>
          </h1>
          <p className="prose-pretty mt-3 max-w-xl text-base text-[#555E67] sm:text-lg">
            Thoughtfully designed consumer devices built with personality and everyday
            utility. Explore our debut product below alongside our upcoming roadmap.
          </p>
        </div>
      </section>

      {/* Active Catalogue */}
      <section className="border-b border-[#DDD4C6] bg-[#FFFFFF] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="space-y-10">
            {products.map((product) => (
              <article
                key={product.id}
                className="grid grid-cols-1 items-center gap-10 border border-[#DDD4C6] bg-[#F5F1E9] p-6 sm:p-10 lg:grid-cols-12"
              >
                <div className="lg:col-span-6">
                  <div className="editorial-frame relative aspect-square w-full overflow-hidden border border-[#DDD4C6] bg-[#FFFFFF]">
                    <Image
                      src={product.heroImage}
                      alt={product.heroAlt}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="flex flex-wrap items-center gap-3 font-[family-name:var(--font-mono)] text-xs">
                    <span className="bg-[#E8D9C5] px-2.5 py-1 font-semibold text-[#17212B]">
                      {product.category}
                    </span>
                    <span className="border border-[#B84A1E]/40 px-2.5 py-1 font-semibold text-[#B84A1E]">
                      Status: {product.availabilityStatus}
                    </span>
                  </div>

                  <h2 className="font-editorial mt-4 text-3xl font-bold text-[#17212B] sm:text-5xl">
                    {product.name}
                  </h2>
                  <p className="prose-pretty mt-4 text-base leading-relaxed text-[#555E67]">
                    {product.shortDescription}
                  </p>

                  <p className="mt-5 font-[family-name:var(--font-mono)] text-sm font-semibold text-[#17212B]">
                    Target Retail: {product.priceDisplay}
                  </p>

                  <div className="mt-7 flex flex-wrap gap-4">
                    <Link
                      href={`/products/${product.slug}`}
                      className="inline-flex min-h-12 items-center justify-center bg-[#17212B] px-7 text-sm font-semibold text-[#FFFFFF] hover:bg-[#E87545] hover:text-[#17212B]"
                    >
                      Explore Product
                    </Link>
                    <Link
                      href="/shop"
                      className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] hover:opacity-90"
                    >
                      Shop Now
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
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
            Upcoming BLOOP releases
          </h2>
          <p className="prose-pretty mt-3 max-w-xl text-base text-[#555E67]">
            Additional BLOOP devices are currently in early concept exploration and will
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
                Built to share BLOOP&apos;s warm material language and unified shopping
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
