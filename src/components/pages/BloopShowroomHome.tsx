"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { COMPANY_PHILOSOPHY_PILLARS } from "@/data/bloop";
import { useAuth } from "@/components/auth/AuthProvider";
import { ITZU_INTRO_STORAGE_KEY } from "@/components/intro/BloopIntroOverlay";
import { useCart } from "@/components/cart/CartProvider";
import { useCatalog } from "@/components/products/CatalogProvider";
import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogLoadingState,
} from "@/components/products/CatalogStates";
import {
  KineticHeadingMask,
  RevealSection,
} from "@/components/ui/MotionPrimitives";

interface InspectionChapter {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  specsHighlight: string[];
  image: string;
  alt: string;
  hotspotLabel: string;
  hotspotCoords: { x: string; y: string };
}

const INSPECTION_CHAPTERS: InspectionChapter[] = [
  {
    id: "visor-display",
    code: "CHAPTER 01",
    title: "Expressive glass visor & touch response",
    subtitle: "Animated companion intelligence",
    description:
      "A gently curved display panel frames animated optical expressions—blinking, happy, sleeping, and idle states—that respond instantaneously when tapped.",
    specsHighlight: [
      "Blinking, happy, sleeping & idle states",
      "Touch-responsive glass reactions",
      "Adjustable display brightness",
    ],
    image: "/renders/goofy-ivory-front.jpg",
    alt: "Front studio render of GOOFY showing curved glass display visor and brushed steel carabiner lug.",
    hotspotLabel: "CURVED TOUCH VISOR",
    hotspotCoords: { x: "48%", y: "47%" },
  },
  {
    id: "macro-craft",
    code: "CHAPTER 02",
    title: "Knurled tactile control & recessed USB-C",
    subtitle: "Industrial tolerance up close",
    description:
      "Machined chamfers meet a purposeful knurled side button and a recessed bottom USB-C port—designed for quick, reassuring handling without hunting for fragile switches.",
    specsHighlight: [
      "Dedicated knurled physical side key",
      "Built-in rechargeable USB-C battery",
      "Live battery % & low-battery alerts",
    ],
    image: "/renders/goofy-macro.jpg",
    alt: "Macro engineering view of GOOFY knurled side control button, curved glass seam, and USB-C charging port.",
    hotspotLabel: "TACTILE KEY & USB-C",
    hotspotCoords: { x: "60%", y: "54%" },
  },
  {
    id: "connected-modes",
    code: "CHAPTER 03",
    title: "Bluetooth audio & Wi-Fi photo frame",
    subtitle: "Dual-wireless everyday utility",
    description:
      "Control phone music playback with play, pause, next, and previous actions alongside supported song info and artwork—or transfer personal photos over Wi-Fi to browse on tap.",
    specsHighlight: [
      "Bluetooth music play / pause / skip controls",
      "Song info & artwork where supported",
      "Wi-Fi phone photo transfer & slideshow",
    ],
    image: "/renders/goofy-back-side.jpg",
    alt: "Rear and side enclosure study of GOOFY showing slim chassis geometry and seamless construction.",
    hotspotLabel: "WI-FI & BLUETOOTH CORE",
    hotspotCoords: { x: "52%", y: "44%" },
  },
  {
    id: "everyday-carry",
    code: "CHAPTER 04",
    title: "Built to clip cleanly onto everyday carry",
    subtitle: "Desk clock to keyring companion",
    description:
      "An integrated brushed metallic carabiner lug transitions effortlessly from keyring travel to bedside clock and date display.",
    specsHighlight: [
      "High-contrast clock & date readout",
      "Brushed metallic keychain lug",
      "Compact pocket-ready footprint",
    ],
    image: "/renders/goofy-lifestyle.jpg",
    alt: "GOOFY resting beside metal keys and a woven sand strap on warm ivory travertine stone.",
    hotspotLabel: "INTEGRATED KEYCHAIN LUG",
    hotspotCoords: { x: "42%", y: "36%" },
  },
];

export function BloopShowroomHome() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { products, status, errorMessage, refreshCatalog } = useCatalog();
  const featured =
    products.find((p) => p.slug === "goofy") ?? products[0] ?? null;
  const shouldReduceMotion = useReducedMotion();
  const { getSelectedVariant, setSelectedVariant, addToCart } = useCart();

  // Interactive showroom state
  const selectedVariant = featured ? getSelectedVariant(featured) : null;
  const [heroShowcaseIdx, setHeroShowcaseIdx] = useState(0);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);
  const [introComplete, setIntroComplete] = useState(false);
  const [pendingLoginRedirect, setPendingLoginRedirect] = useState(false);

  // Track when the ITZU intro overlay finishes so we only transition to Google login afterward
  useEffect(() => {
    const checkSettled = () => {
      try {
        const seen = sessionStorage.getItem(ITZU_INTRO_STORAGE_KEY) === "1";
        const shell = document.getElementById("bloop-app-shell");
        const isInert = shell?.getAttribute("aria-hidden") === "true";
        if (seen && !isInert) {
          setIntroComplete(true);
        }
      } catch {
        setIntroComplete(true);
      }
    };

    const handleComplete = () => setIntroComplete(true);
    window.addEventListener("itzu:intro-complete", handleComplete);
    const poll = setTimeout(checkSettled, 80);

    return () => {
      window.removeEventListener("itzu:intro-complete", handleComplete);
      clearTimeout(poll);
    };
  }, []);

  // Mandatory first-visit redirect after landing + intro for unauthenticated visitors (zero redirect loops)
  useEffect(() => {
    if (authLoading || user || !introComplete) {
      return;
    }

    let alreadyRedirected = false;
    try {
      alreadyRedirected =
        sessionStorage.getItem("itzu_landing_login_redirected") === "1";
    } catch {
      alreadyRedirected = false;
    }

    if (alreadyRedirected) {
      return;
    }

    const bannerTimer = setTimeout(() => setPendingLoginRedirect(true), 0);
    const redirectTimer = setTimeout(() => {
      try {
        sessionStorage.setItem("itzu_landing_login_redirected", "1");
      } catch {
        // Ignore storage restrictions
      }
      router.push("/login?next=/products");
    }, 2600);

    return () => {
      clearTimeout(bannerTimer);
      clearTimeout(redirectTimer);
    };
  }, [authLoading, user, introComplete, router]);

  const hasSupabaseGallery = Boolean(
    featured?.gallery.some((angle) => angle.image.startsWith("http"))
  );

  const heroAngles =
    hasSupabaseGallery && featured && featured.gallery.length > 0
      ? featured.gallery.slice(0, 3).map((angle, idx) => ({
          label: angle.label,
          image: angle.image,
          alt: angle.alt,
          tag:
            idx === 0
              ? `${featured.skuPrefix} // PRIMARY`
              : `${featured.skuPrefix} // ${angle.viewTag}`,
        }))
      : [
          {
            label: "Signature Finish",
            image:
              featured?.variants[0]?.image ??
              featured?.heroImage ??
              "/renders/goofy-ivory-front.jpg",
            alt:
              featured?.variants[0]?.alt ??
              featured?.heroAlt ??
              "3D concept render of Goofy Companion by ITZU resting on warm ivory pedestal.",
            tag: "ITZ-GFY-01 // NAVY & ORANGE",
          },
          {
            label: "Macro Engineering",
            image: "/renders/goofy-macro.jpg",
            alt: "Macro engineering view of ITZU compact hardware construction.",
            tag: "ITZU STUDIO // MACRO",
          },
          {
            label: "Everyday Carry",
            image: "/renders/goofy-lifestyle.jpg",
            alt: "ITZU companion hardware alongside daily carry objects on travertine.",
            tag: "ITZU // EVERYDAY CARRY",
          },
        ];
  const activeHeroStage = heroAngles[heroShowcaseIdx] ?? heroAngles[0];
  const activeChapter =
    INSPECTION_CHAPTERS[activeChapterIdx] ?? INSPECTION_CHAPTERS[0];

  // Hero scroll & 3D pointer parallax
  const heroSectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ["start start", "end start"],
  });

  const heroImageY = useTransform(heroScrollProgress, [0, 1], [0, -48]);
  const heroImageScale = useTransform(heroScrollProgress, [0, 1], [1, 1.07]);
  const heroTextY = useTransform(heroScrollProgress, [0, 1], [0, 44]);
  const heroGridY = useTransform(heroScrollProgress, [0, 1], [0, 72]);

  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const springRotateX = useSpring(
    useTransform(rawPointerY, [-0.5, 0.5], [6, -6]),
    { stiffness: 160, damping: 24 }
  );
  const springRotateY = useSpring(
    useTransform(rawPointerX, [-0.5, 0.5], [-7, 7]),
    { stiffness: 160, damping: 24 }
  );
  const sheenPercentX = useSpring(
    useTransform(rawPointerX, [-0.5, 0.5], [22, 78]),
    { stiffness: 140, damping: 26 }
  );
  const sheenPercentY = useSpring(
    useTransform(rawPointerY, [-0.5, 0.5], [22, 78]),
    { stiffness: 140, damping: 26 }
  );
  const studioSheenBg = useMotionTemplate`radial-gradient(circle at ${sheenPercentX}% ${sheenPercentY}%, rgba(255,255,255,0.22) 0%, rgba(232,117,69,0.08) 32%, rgba(255,255,255,0) 68%)`;

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawPointerX.set(nx);
    rawPointerY.set(ny);
  };

  const handleHeroPointerLeave = () => {
    rawPointerX.set(0);
    rawPointerY.set(0);
  };

  // Philosophy macro parallax
  const philosophyRef = useRef<HTMLElement>(null);
  const { scrollYProgress: philosophyProgress } = useScroll({
    target: philosophyRef,
    offset: ["start end", "end start"],
  });
  const philosophyImageY = useTransform(
    philosophyProgress,
    [0, 1],
    [22, -22]
  );

  const handleQuickAddVariant = () => {
    if (!featured || !selectedVariant) return;
    addToCart(featured, selectedVariant.id, 1);
    setAddedFeedback(
      `Added ${featured.name} (${selectedVariant.name}) to ITZU cart.`
    );
  };

  return (
    <>
      {/* =================================================================
          OPENING HERO EXPERIENCE — FULL-VIEWPORT DIGITAL SHOWROOM STAGE
         ================================================================= */}
      <section
        ref={heroSectionRef}
        className="studio-spotlight-ivory relative flex min-h-[calc(100svh-4rem)] flex-col justify-between overflow-hidden bg-[#F5F1E9] pt-6 pb-6 sm:pt-10 sm:pb-8"
        aria-labelledby="main-heading"
      >
        <motion.div
          aria-hidden="true"
          style={shouldReduceMotion ? undefined : { y: heroGridY }}
          className="ivory-grid pointer-events-none absolute inset-0 opacity-75"
        />

        <div className="relative z-10 mx-auto my-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: ITZU Company Typography & Reveal */}
            <motion.div
              style={shouldReduceMotion ? undefined : { y: heroTextY }}
              className="flex flex-col items-start lg:col-span-6"
            >
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0.7, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center gap-3 font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase"
              >
                <span>ITZU</span>
                <span aria-hidden="true" className="text-[#68717A]">
                  /
                </span>
                <span>&ldquo;IT&apos;S YOU&rdquo; · PERSONAL COMPANION STUDIO</span>
              </motion.div>

              <h1
                id="main-heading"
                className="font-editorial mt-5 font-bold tracking-[-0.04em] text-[#17212B]"
                style={{
                  fontSize: "clamp(2.9rem, 2.05rem + 4.1vw, 5.4rem)",
                  lineHeight: 0.94,
                }}
              >
                <KineticHeadingMask delay={0.05}>Personal tech.</KineticHeadingMask>
                <KineticHeadingMask delay={0.14} className="text-[#B84A1E]">
                  Built around
                </KineticHeadingMask>
                <KineticHeadingMask delay={0.22} className="text-[#B84A1E]">
                  It&apos;s you.
                </KineticHeadingMask>
              </h1>

              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0.85, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.65,
                  delay: 0.25,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="prose-pretty mt-6 max-w-lg text-base leading-relaxed text-[#555E67] sm:text-lg"
              >
                <strong className="font-semibold text-[#17212B]">ITZU</strong>{" "}
                takes its name from <em>&ldquo;It&apos;s you.&rdquo;</em> We craft
                compact, expressive hardware objects that reflect the person carrying
                them—opening with our debut interactive companion,{" "}
                <strong className="font-semibold text-[#17212B]">GOOFY</strong>.
              </motion.p>

              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0.9, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: 0.32,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                {user ? (
                  <Link
                    href="/products"
                    className="inline-flex min-h-12 items-center justify-center gap-2.5 bg-[#17212B] px-7 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors duration-200 hover:bg-[#E87545] hover:text-[#17212B]"
                  >
                    <span>Explore All Products</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path
                        d="M5 10h10M11 6l4 4-4 4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                ) : (
                  <Link
                    href="/login?next=/products"
                    className="inline-flex min-h-12 items-center justify-center gap-2.5 bg-[#17212B] px-7 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors duration-200 hover:bg-[#E87545] hover:text-[#17212B]"
                  >
                    <span>Continue with Google</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path
                        d="M5 10h10M11 6l4 4-4 4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                )}

                <a
                  href="#featured-goofy"
                  className="inline-flex min-h-12 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-7 py-3 text-sm font-semibold text-[#17212B] transition-colors duration-200 hover:border-[#E87545] hover:bg-[#E87545]"
                >
                  Spotlight: GOOFY
                </a>
              </motion.div>

              {pendingLoginRedirect && !user && (
                <p
                  role="status"
                  className="mt-4 font-[family-name:var(--font-mono)] text-xs font-medium text-[#B84A1E]"
                >
                  Continuing to Google Sign-In so you can unlock ITZU products &amp; shop...
                </p>
              )}

              {/* Showroom Angle Switcher on Hero Stage */}
              <div
                role="group"
                aria-label="Hero showroom stage view"
                className="mt-9 flex flex-wrap items-center gap-2"
              >
                {heroAngles.map((angle, idx) => {
                  const active = idx === heroShowcaseIdx;
                  return (
                    <button
                      key={angle.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setHeroShowcaseIdx(idx)}
                      className={`min-h-9 border px-3 py-1.5 font-[family-name:var(--font-mono)] text-[11px] font-medium tracking-[0.08em] uppercase transition-colors ${
                        active
                          ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                          : "border-[#DDD4C6] bg-[#FFFFFF]/80 text-[#555E67] hover:border-[#E87545] hover:text-[#17212B]"
                      }`}
                    >
                      0{idx + 1} · {angle.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* Right: 3D Depth & Lighting Product Stage */}
            <div
              className="lg:col-span-6"
              style={{ perspective: "1200px" }}
              onPointerMove={handleHeroPointerMove}
              onPointerLeave={handleHeroPointerLeave}
            >
              <motion.figure
                initial={
                  shouldReduceMotion
                    ? false
                    : { scale: 0.93, rotateX: 8, rotateY: -6 }
                }
                animate={{ scale: 1, rotateX: 0, rotateY: 0 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                style={
                  shouldReduceMotion
                    ? undefined
                    : {
                        y: heroImageY,
                        scale: heroImageScale,
                        rotateX: springRotateX,
                        rotateY: springRotateY,
                        transformStyle: "preserve-3d",
                      }
                }
                className="relative"
              >
                <div className="editorial-frame relative aspect-[4/3] w-full overflow-hidden border border-[#CDBEAA] bg-[#E8D9C5] shadow-[0_28px_60px_-24px_rgba(23,33,43,0.28)]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeHeroStage.image}
                      initial={
                        shouldReduceMotion ? false : { opacity: 0.65, scale: 1.04 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion ? undefined : { opacity: 0.65, scale: 0.98 }
                      }
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="relative h-full w-full"
                    >
                      <Image
                        src={activeHeroStage.image}
                        alt={activeHeroStage.alt}
                        fill
                        priority
                        fetchPriority="high"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Subtle pointer-tracking specular studio lighting layer */}
                  {!shouldReduceMotion && (
                    <motion.div
                      aria-hidden="true"
                      style={{ background: studioSheenBg }}
                      className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                    />
                  )}

                  {/* Minimal exhibition plaque */}
                  <div className="pointer-events-none absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between font-[family-name:var(--font-mono)] text-[10px] tracking-[0.14em] uppercase">
                    <span className="border border-[#17212B]/15 bg-[#F5F1E9]/90 px-2.5 py-1 font-semibold text-[#17212B] backdrop-blur-sm">
                      ITZU EXHIBITION 01
                    </span>
                    <span className="border border-[#17212B]/15 bg-[#17212B]/85 px-2.5 py-1 text-[#F5F1E9] backdrop-blur-sm">
                      CONCEPT HARDWARE
                    </span>
                  </div>
                </div>

                <figcaption className="mt-3.5 flex flex-wrap items-center justify-between gap-2 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                  <span>{activeHeroStage.tag}</span>
                  <span>PRODUCT 01 // GOOFY</span>
                </figcaption>
              </motion.figure>
            </div>
          </div>
        </div>

        {/* Clear Scroll Indicator */}
        <div className="relative z-10 mx-auto mt-8 flex w-full max-w-7xl items-center justify-between border-t border-[#DDD4C6]/80 px-5 pt-4 sm:px-8 lg:px-12">
          <a
            href="#bloop-intro"
            className="group inline-flex min-h-10 items-center gap-3 font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.14em] text-[#17212B] uppercase hover:text-[#B84A1E]"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center border border-[#17212B]/30 bg-[#FFFFFF] transition-colors group-hover:border-[#E87545] group-hover:bg-[#E87545]">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="animate-scroll-cue h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path
                  d="M8 3v10M4.5 9.5L8 13l3.5-3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>Scroll to explore ITZU showroom</span>
          </a>

          <span className="hidden font-[family-name:var(--font-mono)] text-[11px] tracking-[0.14em] text-[#68717A] uppercase sm:inline">
            SCROLL CHAPTERS 01 — 05
          </span>
        </div>
      </section>

      {/* =================================================================
          1. CINEMATIC ITZU INTRODUCTION — "IT'S YOU" ARCHITECTURE
         ================================================================= */}
      <section
        id="bloop-intro"
        className="border-t border-[#DDD4C6] bg-[#FFFFFF] py-20 sm:py-28"
        aria-labelledby="bloop-intro-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
                  01 // Meaning of ITZU
                </p>
                <h2
                  id="bloop-intro-heading"
                  className="font-editorial mt-3 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-5xl"
                  style={{ lineHeight: 1.02 }}
                >
                  Technology with quiet warmth, because &ldquo;It&apos;s you.&rdquo;
                </h2>
              </div>

              <div className="lg:col-span-7">
                <p className="prose-pretty text-base leading-relaxed text-[#555E67] sm:text-xl">
                  Most personal electronics demand constant attention or vanish
                  inside cold plastic.{" "}
                  <strong className="font-semibold text-[#17212B]">ITZU</strong>{" "}
                  — inspired by <em>&ldquo;It&apos;s you&rdquo;</em> — builds
                  intimate companion objects for desks and keyrings that reflect
                  your music, memories, and daily rhythm cleanly.
                </p>

                <div className="mt-10 grid grid-cols-1 gap-6 border-y border-[#DDD4C6] py-7 sm:grid-cols-3 sm:gap-0">
                  <div className="sm:pr-6">
                    <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                      01 · Studio Focus
                    </p>
                    <p className="font-editorial mt-1.5 text-lg font-bold text-[#17212B]">
                      Compact Hardware
                    </p>
                  </div>
                  <div className="sm:border-l sm:border-[#DDD4C6] sm:px-6">
                    <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                      02 · Debut Object
                    </p>
                    <p className="font-editorial mt-1.5 text-lg font-bold text-[#B84A1E]">
                      Product 01: GOOFY
                    </p>
                  </div>
                  <div className="sm:border-l sm:border-[#DDD4C6] sm:pl-6">
                    <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                      03 · Store Architecture
                    </p>
                    <p className="font-editorial mt-1.5 text-lg font-bold text-[#17212B]">
                      Multi-Product Lineup
                    </p>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap gap-6">
                  <Link
                    href="/about"
                    className="inline-flex min-h-11 items-center border-b-2 border-[#17212B] text-sm font-semibold text-[#17212B] transition-colors hover:border-[#E87545] hover:text-[#B84A1E]"
                  >
                    Read ITZU Manifesto →
                  </Link>
                  <Link
                    href="/products"
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-[#555E67] hover:text-[#17212B]"
                  >
                    View Full Catalogue →
                  </Link>
                </div>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* =================================================================
          2. FEATURED PRODUCT SHOWCASE — GOOFY (HIGH-CONTRAST NAVY STAGE)
         ================================================================= */}
      <section
        id="featured-goofy"
        className="surface-navy navy-grid studio-spotlight-navy relative overflow-hidden border-t border-[#2A3746] bg-[#17212B] py-20 text-[#F5F1E9] sm:py-28"
        aria-labelledby="featured-goofy-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <div className="flex flex-col justify-between gap-4 border-b border-[#F5F1E9]/15 pb-7 sm:flex-row sm:items-end">
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#E87545] uppercase">
                  02 // Featured Showcase · Product 01
                </p>
                <h2
                  id="featured-goofy-heading"
                  className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#F5F1E9] sm:text-5xl"
                >
                  {featured ? featured.name : "Featured Hardware"}
                </h2>
              </div>
              {featured && (
                <p className="font-[family-name:var(--font-mono)] text-xs tracking-[0.14em] text-[#E8D9C5]/80 uppercase">
                  {featured.availabilityStatus} · {featured.priceDisplay}
                </p>
              )}
            </div>

            <div className="mt-12">
              {status === "loading" && <CatalogLoadingState surface="navy" />}
              {status === "error" && (
                <CatalogErrorState
                  surface="navy"
                  message={errorMessage}
                  onRetry={() => void refreshCatalog()}
                />
              )}
              {status === "empty" && (
                <CatalogEmptyState
                  surface="navy"
                  onRetry={() => void refreshCatalog()}
                />
              )}
              {status === "ready" && featured && selectedVariant && (
                <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
                  {/* Interactive Finish Stage */}
                  <div className="lg:col-span-6">
                    <figure>
                      <div className="relative aspect-square w-full overflow-hidden border border-[#F5F1E9]/20 bg-[#101820]">
                        {selectedVariant.image ? (
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={selectedVariant.image}
                              initial={
                                shouldReduceMotion
                                  ? false
                                  : { opacity: 0.45, scale: 0.96 }
                              }
                              animate={{ opacity: 1, scale: 1 }}
                              exit={
                                shouldReduceMotion
                                  ? undefined
                                  : { opacity: 0.45, scale: 1.02 }
                              }
                              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                              className="relative h-full w-full"
                            >
                              <Image
                                src={selectedVariant.image}
                                alt={selectedVariant.alt}
                                fill
                                sizes="(max-width: 1024px) 100vw, 48vw"
                                className="object-cover"
                              />
                            </motion.div>
                          </AnimatePresence>
                        ) : (
                          <div className="navy-grid flex h-full w-full items-center justify-center p-8 text-center">
                            <span className="font-editorial text-3xl font-bold text-[#F5F1E9]">
                              {featured.name}
                            </span>
                          </div>
                        )}

                        <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex items-center justify-between font-[family-name:var(--font-mono)] text-[10px] tracking-[0.12em] uppercase">
                          <span className="border border-[#F5F1E9]/20 bg-[#17212B]/85 px-2.5 py-1 text-[#F5F1E9] backdrop-blur-sm">
                            {selectedVariant.name}
                          </span>
                          <span className="border border-[#E87545]/40 bg-[#17212B]/85 px-2.5 py-1 text-[#E87545] backdrop-blur-sm">
                            CONCEPT RENDER
                          </span>
                        </div>
                      </div>
                    </figure>
                  </div>

                  {/* Editorial Dossier + Quick Add */}
                  <div className="lg:col-span-6">
                    <span className="inline-block border border-[#E87545]/40 bg-[#E87545]/10 px-3 py-1 font-[family-name:var(--font-mono)] text-xs font-semibold text-[#E87545]">
                      {featured.category}
                    </span>

                    <p className="font-editorial mt-5 text-2xl font-bold text-[#F5F1E9] sm:text-3xl">
                      &ldquo;{featured.tagline}&rdquo;
                    </p>

                    <p className="prose-pretty mt-4 text-base leading-relaxed text-[#E8D9C5]/85">
                      {featured.shortDescription}
                    </p>

                    <p className="mt-4 font-[family-name:var(--font-mono)] text-sm font-semibold text-[#E87545]">
                      Price: {featured.priceDisplay}
                    </p>

                    {/* Live Finish Switcher */}
                    <fieldset className="mt-7">
                      <legend className="mb-3 font-[family-name:var(--font-mono)] text-xs tracking-[0.12em] text-[#E8D9C5]/75 uppercase">
                        Preview Finish —{" "}
                        <span className="font-semibold text-[#F5F1E9]">
                          {selectedVariant.name}
                        </span>
                      </legend>
                      <div className="grid grid-cols-2 gap-2.5">
                        {featured.variants.map((variant) => {
                          const active = variant.id === selectedVariant.id;
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                setSelectedVariant(featured.slug, variant.id);
                                setAddedFeedback(null);
                              }}
                              className={`flex min-h-11 items-center gap-2.5 border px-3.5 py-2 text-left text-xs font-semibold transition-colors ${
                                active
                                  ? "border-[#E87545] bg-[#E87545] text-[#17212B]"
                                  : "border-[#F5F1E9]/20 bg-[#101820]/60 text-[#F5F1E9] hover:border-[#E8D9C5]/60"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                                style={{ backgroundColor: variant.swatchHex }}
                              />
                              <span className="truncate">{variant.shortName}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-3 text-xs text-[#E8D9C5]/75">
                        {selectedVariant.finishNote}
                      </p>
                    </fieldset>

                    <div className="mt-8 flex flex-wrap gap-3.5">
                      <Link
                        href={`/products/${featured.slug}`}
                        className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90"
                      >
                        Enter {featured.name} Experience
                      </Link>
                      <button
                        type="button"
                        onClick={handleQuickAddVariant}
                        className="inline-flex min-h-12 items-center justify-center border border-[#F5F1E9]/35 px-6 text-sm font-semibold text-[#F5F1E9] transition-colors hover:border-[#F5F1E9] hover:bg-[#F5F1E9] hover:text-[#17212B]"
                      >
                        Add Finish to Cart
                      </button>
                    </div>

                    <div aria-live="polite" className="mt-3 min-h-5">
                      {addedFeedback && (
                        <p className="text-xs font-medium text-[#E8D9C5]">
                          {addedFeedback}{" "}
                          <Link
                            href="/cart"
                            className="font-semibold text-[#E87545] underline"
                          >
                            Open Cart →
                          </Link>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* =================================================================
          3. INTERACTIVE PRODUCT DETAILS — SCROLL-TRIGGERED INSPECTION
         ================================================================= */}
      <section
        id="hardware-study"
        className="border-t border-[#DDD4C6] bg-[#F5F1E9] py-20 sm:py-28"
        aria-labelledby="hardware-study-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <div className="max-w-2xl">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
                03 // Scroll-Triggered Hardware Study
              </p>
              <h2
                id="hardware-study-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-5xl"
              >
                Every chamfer, control, and surface explained.
              </h2>
              <p className="prose-pretty mt-3 text-base text-[#555E67] sm:text-lg">
                Scroll through each industrial chapter or select a subsystem
                below to inspect GOOFY&apos;s hardware details and confirmed
                capabilities.
              </p>
            </div>
          </RevealSection>

          <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
            {/* Sticky Left Inspection Stage */}
            <div className="lg:sticky lg:top-24 lg:col-span-6">
              <div className="editorial-frame relative aspect-[4/3] w-full overflow-hidden border border-[#CDBEAA] bg-[#FFFFFF]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeChapter.image}
                    initial={
                      shouldReduceMotion ? false : { opacity: 0.55, scale: 1.04 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      shouldReduceMotion ? undefined : { opacity: 0.55, scale: 0.98 }
                    }
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={activeChapter.image}
                      alt={activeChapter.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Animated Industrial Callout Reticle */}
                <motion.div
                  key={activeChapter.id}
                  initial={shouldReduceMotion ? false : { scale: 0.88, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    left: activeChapter.hotspotCoords.x,
                    top: activeChapter.hotspotCoords.y,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="flex items-center gap-2 border border-[#17212B]/25 bg-[#F5F1E9]/92 px-2.5 py-1 shadow-sm backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-[#E87545]" />
                    <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold tracking-[0.1em] text-[#17212B] uppercase">
                      {activeChapter.hotspotLabel}
                    </span>
                  </div>
                </motion.div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                <span>
                  {activeChapter.code} — {activeChapter.subtitle}
                </span>
                <Link
                  href="/products/goofy#expressions"
                  className="font-semibold text-[#B84A1E] underline hover:text-[#17212B]"
                >
                  Test Live Visor Demos →
                </Link>
              </div>
            </div>

            {/* Scroll-Triggered Chapter Steps */}
            <div className="space-y-5 lg:col-span-6">
              {INSPECTION_CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeChapterIdx;
                return (
                  <motion.div
                    key={chapter.id}
                    viewport={{ amount: 0.45, margin: "-80px 0px -80px 0px" }}
                    onViewportEnter={() => setActiveChapterIdx(idx)}
                  >
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveChapterIdx(idx)}
                      className={`w-full border p-6 text-left transition-all duration-300 sm:p-7 ${
                        isActive
                          ? "border-[#17212B] bg-[#FFFFFF] shadow-[0_14px_34px_-18px_rgba(23,33,43,0.22)]"
                          : "border-[#DDD4C6] bg-[#FFFFFF]/65 hover:border-[#E87545] hover:bg-[#FFFFFF]"
                      }`}
                    >
                      <div className="flex items-center justify-between font-[family-name:var(--font-mono)] text-xs">
                        <span
                          className={
                            isActive
                              ? "font-semibold text-[#B84A1E]"
                              : "text-[#68717A]"
                          }
                        >
                          {chapter.code}
                        </span>
                        <span className="text-[11px] tracking-wider text-[#68717A] uppercase">
                          {isActive ? "Active Inspection" : "Inspect"}
                        </span>
                      </div>

                      <h3 className="font-editorial mt-3 text-xl font-bold text-[#17212B] sm:text-2xl">
                        {chapter.title}
                      </h3>

                      {/* Inline mobile/tablet visual preview when sticky desktop stage sits above viewport */}
                      <div className="mt-4 overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9] lg:hidden">
                        <div className="relative aspect-[16/10] w-full">
                          <Image
                            src={chapter.image}
                            alt={chapter.alt}
                            fill
                            sizes="(max-width: 1024px) 100vw, 48vw"
                            className="object-cover"
                          />
                        </div>
                      </div>

                      <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67] sm:mt-2 sm:text-base">
                        {chapter.description}
                      </p>

                      <ul className="mt-4 space-y-1.5 border-t border-[#DDD4C6]/80 pt-3.5 text-xs text-[#17212B]">
                        {chapter.specsHighlight.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E87545]"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          4. EXPLORE ALL ITZU PRODUCTS — MULTI-PRODUCT ECOSYSTEM
         ================================================================= */}
      <section
        id="bloop-collection"
        className="border-t border-[#DDD4C6] bg-[#FFFFFF] py-20 sm:py-28"
        aria-labelledby="bloop-collection-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
                  04 // ITZU Collection
                </p>
                <h2
                  id="bloop-collection-heading"
                  className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-5xl"
                >
                  Explore all ITZU products
                </h2>
              </div>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/products"
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-[#17212B] underline decoration-[#E87545] decoration-2 underline-offset-4 hover:text-[#B84A1E]"
                >
                  Product Catalogue →
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-[#555E67] hover:text-[#17212B]"
                >
                  Visit Company Shop →
                </Link>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {status === "loading" && (
                <div className="lg:col-span-6">
                  <CatalogLoadingState surface="white" />
                </div>
              )}

              {status === "error" && (
                <div className="lg:col-span-6">
                  <CatalogErrorState
                    surface="white"
                    message={errorMessage}
                    onRetry={() => void refreshCatalog()}
                  />
                </div>
              )}

              {status === "empty" && (
                <div className="lg:col-span-6">
                  <CatalogEmptyState
                    surface="white"
                    onRetry={() => void refreshCatalog()}
                  />
                </div>
              )}

              {/* Active Product Cards fetched from Supabase `public.products` */}
              {status === "ready" &&
                products.map((product) => (
                  <article
                    key={product.id}
                    className="group flex flex-col justify-between border border-[#17212B] bg-[#F5F1E9] p-6 sm:p-8 lg:col-span-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 font-[family-name:var(--font-mono)] text-xs">
                        <span className="bg-[#E8D9C5] px-2.5 py-1 font-semibold text-[#17212B]">
                          {product.category}
                        </span>
                        <span className="font-semibold text-[#B84A1E]">
                          {product.availabilityStatus} · {product.priceDisplay}
                        </span>
                      </div>

                      <div className="mt-5 overflow-hidden border border-[#DDD4C6] bg-[#FFFFFF]">
                        <div className="relative aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.03]">
                          {product.heroImage ? (
                            <Image
                              src={product.heroImage}
                              alt={product.heroAlt}
                              fill
                              sizes="(max-width: 1024px) 100vw, 45vw"
                              className="object-cover"
                            />
                          ) : (
                            <div className="ivory-grid flex h-full w-full flex-col items-center justify-center p-6 text-center">
                              <span className="font-[family-name:var(--font-mono)] text-xs text-[#B84A1E]">
                                {product.skuPrefix}
                              </span>
                              <p className="font-editorial mt-2 text-2xl font-bold text-[#17212B]">
                                {product.name}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      <h3 className="font-editorial mt-5 text-3xl font-bold text-[#17212B]">
                        {product.name}
                      </h3>
                      <p className="mt-1.5 text-sm font-semibold text-[#17212B]">
                        {product.tagline}
                      </p>
                      <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67]">
                        {product.shortDescription}
                      </p>
                    </div>

                    <div className="mt-7 flex flex-wrap gap-3 border-t border-[#DDD4C6] pt-6">
                      <Link
                        href={`/products/${product.slug}`}
                        className="inline-flex min-h-11 items-center justify-center bg-[#17212B] px-6 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                      >
                        Explore {product.name}
                      </Link>
                      <Link
                        href="/shop"
                        className="inline-flex min-h-11 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-6 text-sm font-semibold text-[#17212B] transition-colors hover:bg-[#E87545]"
                      >
                        Shop Finishes
                      </Link>
                    </div>
                  </article>
                ))}

              {/* Architectural Future Pipeline Slots (zero invented fake products) */}
              <div className="grid grid-cols-1 gap-6 lg:col-span-6">
                <div className="relative flex flex-col justify-between overflow-hidden border border-[#DDD4C6] bg-[#FFFFFF] p-7">
                  <div>
                    <div className="flex items-center justify-between font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                      <span>02 // IN CONCEPT EXPLORATION</span>
                      <span>PIPELINE</span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="ivory-grid mt-4 flex h-24 items-center justify-center border border-[#DDD4C6] bg-[#F5F1E9]/50"
                    >
                      <svg viewBox="0 0 180 64" className="h-12 w-36 text-[#68717A]/60" fill="none">
                        <rect x="24" y="12" width="44" height="40" rx="10" stroke="currentColor" strokeWidth="1.25" strokeDasharray="3 3" />
                        <circle cx="46" cy="32" r="8" stroke="#E87545" strokeWidth="1.25" />
                        <path d="M84 32h72" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
                        <rect x="116" y="18" width="40" height="28" rx="6" stroke="currentColor" strokeWidth="1.25" />
                      </svg>
                    </div>
                    <h3 className="font-editorial mt-4 text-2xl font-bold text-[#17212B]">
                      Future Companion Hardware
                    </h3>
                    <p className="prose-pretty mt-2 text-sm leading-relaxed text-[#555E67]">
                      ITZU&apos;s catalogue schema and store cart are engineered for a
                      multi-product lineup. Subsequent devices will debut here with
                      full specifications once finalized.
                    </p>
                  </div>
                  <p className="mt-5 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                    STATUS: TO BE ANNOUNCED
                  </p>
                </div>

                <div className="relative flex flex-col justify-between overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9]/55 p-7">
                  <div>
                    <div className="flex items-center justify-between font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                      <span>03 // STUDIO LAB</span>
                      <span>ROADMAP</span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="ivory-grid mt-4 flex h-24 items-center justify-center border border-[#DDD4C6] bg-[#FFFFFF]/70"
                    >
                      <svg viewBox="0 0 180 64" className="h-12 w-36 text-[#68717A]/60" fill="none">
                        <circle cx="52" cy="32" r="18" stroke="currentColor" strokeWidth="1.25" strokeDasharray="3 3" />
                        <rect x="92" y="16" width="58" height="32" rx="8" stroke="currentColor" strokeWidth="1.25" />
                        <circle cx="121" cy="32" r="5" fill="#E87545" fillOpacity="0.6" />
                      </svg>
                    </div>
                    <h3 className="font-editorial mt-4 text-2xl font-bold text-[#17212B]">
                      Everyday Carry &amp; Desk Series
                    </h3>
                    <p className="prose-pretty mt-2 text-sm leading-relaxed text-[#555E67]">
                      Expanding ITZU&apos;s anodized metal and warm glass design
                      system across future pocketable and tabletop companions.
                    </p>
                  </div>
                  <Link
                    href="/support#contact"
                    className="mt-5 inline-flex min-h-10 items-center font-[family-name:var(--font-mono)] text-xs font-semibold tracking-wider text-[#B84A1E] uppercase hover:text-[#17212B]"
                  >
                    Request Studio Updates →
                  </Link>
                </div>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* =================================================================
          5. COMPANY PHILOSOPHY & DESIGN APPROACH (SOFT SAND CONTRAST BAND)
         ================================================================= */}
      <section
        ref={philosophyRef}
        id="bloop-philosophy"
        className="overflow-hidden border-t border-[#DDD4C6] bg-[#E8D9C5] py-20 sm:py-28"
        aria-labelledby="bloop-philosophy-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#17212B] uppercase">
                  05 // Philosophy &amp; Craft
                </p>
                <h2
                  id="bloop-philosophy-heading"
                  className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-5xl"
                >
                  Industrial design built around warmth.
                </h2>

                <div className="mt-10 space-y-6 border-t border-[#17212B]/15 pt-8">
                  {COMPANY_PHILOSOPHY_PILLARS.map((pillar) => (
                    <div
                      key={pillar.index}
                      className="border-l-2 border-[#E87545] pl-5"
                    >
                      <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                        {pillar.index}
                      </span>
                      <h3 className="font-editorial mt-1 text-xl font-bold text-[#17212B]">
                        {pillar.title}
                      </h3>
                      <p className="prose-pretty mt-1.5 text-sm leading-relaxed text-[#17212B]/80 sm:text-base">
                        {pillar.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-9 flex flex-wrap gap-4">
                  <Link
                    href="/shop"
                    className="inline-flex min-h-12 items-center justify-center bg-[#17212B] px-7 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                  >
                    Shop Collection
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] transition-colors hover:bg-[#17212B] hover:text-[#FFFFFF]"
                  >
                    About ITZU
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <motion.figure
                  style={
                    shouldReduceMotion ? undefined : { y: philosophyImageY }
                  }
                >
                  <div className="editorial-frame relative aspect-[4/3] w-full overflow-hidden border border-[#CDBEAA] bg-[#F5F1E9] shadow-lg">
                    <Image
                      src="/renders/goofy-lifestyle.jpg"
                      alt="ITZU industrial material study showing brushed metal lug, woven cordage, and everyday objects."
                      fill
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="mt-3 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#17212B]/75 uppercase">
                    ITZU STUDIO MATERIALITY · PRE-PRODUCTION HARDWARE DIRECTION
                  </figcaption>
                </motion.figure>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>
    </>
  );
}
