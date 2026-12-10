import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { COMPANY_PHILOSOPHY_PILLARS } from "@/data/bloop";
import { KineticHeadingMask, RevealSection } from "@/components/ui/MotionPrimitives";

export const metadata: Metadata = {
  title: "About BLOOP",
  description:
    "Learn what BLOOP is, why the company exists, our approach to product design, and our vision for future everyday consumer hardware.",
};

export default function AboutBloopPage() {
  return (
    <div className="bg-[#F5F1E9] text-[#17212B]">
      {/* Company Introduction */}
      <section className="border-b border-[#DDD4C6] py-14 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
                About BLOOP
              </p>
              <h1
                id="main-heading"
                className="font-editorial mt-3 font-bold tracking-[-0.035em] text-[#17212B]"
                style={{
                  fontSize: "clamp(2.5rem, 1.7rem + 3.2vw, 4.4rem)",
                  lineHeight: 0.98,
                }}
              >
                <KineticHeadingMask>Thoughtful devices for</KineticHeadingMask>
                <KineticHeadingMask delay={0.1} className="text-[#B84A1E]">
                  everyday life.
                </KineticHeadingMask>
              </h1>
              <p className="prose-pretty mt-6 max-w-xl text-base leading-relaxed text-[#555E67] sm:text-lg">
                BLOOP is a consumer technology company creating compact, interactive
                hardware with character. We exist to make small everyday objects that feel
                expressive, useful, and genuinely pleasant to keep nearby.
              </p>
            </div>

            <div className="lg:col-span-6">
              <figure>
                <div className="editorial-frame relative aspect-video w-full overflow-hidden border border-[#DDD4C6] bg-[#FFFFFF]">
                  <Image
                    src="/renders/goofy-macro.jpg"
                    alt="Macro industrial design study of BLOOP hardware showing chamfered anodized metal and tactile side control."
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <figcaption className="mt-3 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                  BLOOP Hardware Craft · Pre-Production Concept Study
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Design Approach & Philosophy */}
      <section className="border-b border-[#DDD4C6] bg-[#FFFFFF] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
              Product Design &amp; Innovation
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold text-[#17212B] sm:text-4xl">
              Why we build compact, purposeful hardware
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {COMPANY_PHILOSOPHY_PILLARS.map((pillar) => (
              <div key={pillar.index} className="border-l border-[#DDD4C6] pl-6">
                <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                  {pillar.index}
                </span>
                <h3 className="font-editorial mt-3 text-xl font-bold text-[#17212B]">
                  {pillar.title}
                </h3>
                <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67] sm:text-base">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
          </RevealSection>
        </div>
      </section>

      {/* Future Vision & Closing Visual */}
      <section className="bg-[#E8D9C5] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="editorial-frame relative aspect-[16/10] w-full overflow-hidden border border-[#CDBEAA] bg-[#F5F1E9]">
                <Image
                  src="/renders/goofy-lifestyle.jpg"
                  alt="BLOOP everyday carry concept visual on warm ivory travertine."
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#17212B] uppercase">
                Future Vision
              </p>
              <h2 className="font-editorial mt-3 text-3xl font-bold tracking-[-0.03em] text-[#17212B]">
                Starting with GOOFY. Expanding thoughtfully.
              </h2>
              <p className="prose-pretty mt-4 text-base leading-relaxed text-[#17212B]/85">
                GOOFY is BLOOP&apos;s first product—currently in pre-production as we refine
                hardware and firmware. Over time, BLOOP aims to grow a focused family of
                tactile companions and everyday consumer gadgets built with the same warm
                material standards.
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <Link
                  href="/products"
                  className="inline-flex min-h-12 items-center justify-center bg-[#17212B] px-7 text-sm font-semibold text-[#FFFFFF] hover:bg-[#E87545] hover:text-[#17212B]"
                >
                  Explore Products
                </Link>
                <Link
                  href="/products/goofy"
                  className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  Meet GOOFY
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
