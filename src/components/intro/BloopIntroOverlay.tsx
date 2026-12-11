"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ItzuBrandLogo } from "@/components/ui/BloopBrandLogo";

export const ITZU_INTRO_STORAGE_KEY = "bloop_intro_seen_v1";
export const BLOOP_INTRO_STORAGE_KEY = ITZU_INTRO_STORAGE_KEY;

type IntroPhase = "checking" | "playing" | "exiting" | "done";

function markIntroSeen() {
  try {
    sessionStorage.setItem(ITZU_INTRO_STORAGE_KEY, "1");
  } catch {
    // Ignore storage restriction errors cleanly
  }
}

function clearPrepaintFlag() {
  if (typeof document !== "undefined") {
    document.documentElement.removeAttribute("data-bloop-intro");
  }
}

function setShellInert(isInert: boolean) {
  if (typeof document === "undefined") return;
  const shell = document.getElementById("bloop-app-shell");
  if (!shell) return;
  if (isInert) {
    shell.setAttribute("inert", "");
    shell.setAttribute("aria-hidden", "true");
  } else {
    shell.removeAttribute("inert");
    shell.removeAttribute("aria-hidden");
  }
}

function dispatchIntroComplete() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("itzu:intro-complete"));
  }
}

export function BloopIntroOverlay() {
  const framerReducedMotion = useReducedMotion();
  const shouldReduceMotion = Boolean(framerReducedMotion);
  const [phase, setPhase] = useState<IntroPhase>("checking");
  const autoExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(ITZU_INTRO_STORAGE_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen) {
      clearPrepaintFlag();
      setShellInert(false);
      const doneTimer = setTimeout(() => {
        setPhase("done");
        dispatchIntroComplete();
      }, 0);
      return () => clearTimeout(doneTimer);
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const startTimer = setTimeout(() => {
      setPhase("playing");
    }, 0);

    // Uninterrupted cinematic launch pacing (~4.65s full sequence, ~1.4s reduced-motion)
    const totalDurationMs = prefersReduced ? 1400 : 4650;
    autoExitTimerRef.current = setTimeout(() => {
      setShellInert(false);
      setPhase((prev) => (prev === "playing" ? "exiting" : prev));
    }, totalDurationMs);

    return () => {
      clearTimeout(startTimer);
      setShellInert(false);
      if (autoExitTimerRef.current) {
        clearTimeout(autoExitTimerRef.current);
        autoExitTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (phase === "playing") {
      markIntroSeen();
      setShellInert(true);
      const raf = requestAnimationFrame(() => {
        clearPrepaintFlag();
        dialogRef.current?.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(raf);
    }
    if (phase === "exiting") {
      setShellInert(false);
      const settleTimer = setTimeout(() => {
        clearPrepaintFlag();
        setPhase("done");
        dispatchIntroComplete();
      }, 720);
      return () => clearTimeout(settleTimer);
    }
    if (phase === "done") {
      setShellInert(false);
      clearPrepaintFlag();
    }
  }, [phase]);

  useEffect(() => {
    const handleReplay = () => {
      try {
        sessionStorage.removeItem(ITZU_INTRO_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      if (autoExitTimerRef.current) {
        clearTimeout(autoExitTimerRef.current);
        autoExitTimerRef.current = null;
      }
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setPhase("playing");
      autoExitTimerRef.current = setTimeout(() => {
        setShellInert(false);
        setPhase((prev) => (prev === "playing" ? "exiting" : prev));
      }, prefersReduced ? 1400 : 4650);
    };
    window.addEventListener("bloop:replay-intro", handleReplay);
    window.addEventListener("itzu:replay-intro", handleReplay);
    return () => {
      window.removeEventListener("bloop:replay-intro", handleReplay);
      window.removeEventListener("itzu:replay-intro", handleReplay);
    };
  }, []);

  if (phase === "done" || phase === "checking") {
    return null;
  }

  return (
    <AnimatePresence
      onExitComplete={() => {
        setShellInert(false);
        clearPrepaintFlag();
        setPhase("done");
        dispatchIntroComplete();
      }}
    >
      {phase === "playing" && (
        <motion.div
          ref={dialogRef}
          tabIndex={-1}
          key="itzu-studio-aperture-intro"
          role="dialog"
          aria-modal="true"
          aria-label="ITZU companion studio introduction"
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: { duration: 0.25, ease: "easeOut" } }
              : {
                  opacity: 0,
                  scale: 1.07,
                  transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
                }
          }
          className="fixed inset-0 z-[999] flex flex-col items-center justify-between overflow-hidden bg-[#07090D] px-5 py-6 text-[#F5F1E9] outline-none sm:px-8 sm:py-9"
        >
          {/* Concept A: Studio Aperture Lighting & Optical Depth */}
          <motion.div
            aria-hidden="true"
            initial={shouldReduceMotion ? false : { opacity: 0.25, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 42%, rgba(232, 117, 69, 0.2) 0%, rgba(23, 33, 43, 0.55) 36%, rgba(7, 9, 13, 0.98) 76%)",
            }}
          />

          {/* Concentric Optical Calibration Rings */}
          {!shouldReduceMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <motion.div
                initial={{ opacity: 0, scale: 1.35 }}
                animate={{ opacity: [0, 0.35, 0.16], scale: [1.35, 1, 0.96] }}
                transition={{ duration: 2.8, ease: [0.22, 1, 0.36, 1] }}
                className="h-[min(78vw,34rem)] w-[min(78vw,34rem)] rounded-full border border-[#E8D9C5]/15"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: [0, 0.45, 0.2], scale: [0.72, 1.04, 1] }}
                transition={{ duration: 2.4, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-[min(58vw,25rem)] w-[min(58vw,25rem)] rounded-full border border-[#E87545]/25"
              />
            </div>
          )}

          {/* Top Bar: Minimal Exhibition Stamp (No Skip Button) */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 flex w-full max-w-6xl items-center justify-center"
          >
            <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.26em] text-[#E8D9C5]/65 uppercase sm:text-[11px]">
              ITZU // DIGITAL SHOWROOM · &ldquo;IT&apos;S YOU&rdquo;
            </span>
          </motion.div>

          {/* Centerpiece: Camera Depth Entrance + Awakening Optical Gaze */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center">
            <motion.div
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0.15, scale: 0.74, y: 46 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <motion.div
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        y: [0, -7, 1, -5, 0],
                        rotate: [0, -0.5, 0.4, -0.2, 0],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: 3.4,
                        delay: 0.8,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
                className="relative aspect-square h-[min(42svh,16rem)] w-[min(42svh,16rem)] sm:h-[min(46svh,20rem)] sm:w-[min(46svh,20rem)] md:h-[min(48svh,21.5rem)] md:w-[min(48svh,21.5rem)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-5 rounded-full bg-[#E87545]/25 blur-3xl"
                />

                {/* Feathered companion bot studio render */}
                <div
                  className="relative h-full w-full overflow-hidden rounded-full"
                  style={{
                    maskImage:
                      "radial-gradient(closest-side, rgba(0,0,0,1) 66%, rgba(0,0,0,0.5) 83%, rgba(0,0,0,0) 100%)",
                    WebkitMaskImage:
                      "radial-gradient(closest-side, rgba(0,0,0,1) 66%, rgba(0,0,0,0.5) 83%, rgba(0,0,0,0) 100%)",
                  }}
                >
                  <Image
                    src="/renders/goofy-obsidian.jpg"
                    alt="ITZU personal companion hardware waking inside the studio stage."
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 256px, 344px"
                    className="object-cover"
                  />

                  {/* Optical visor lens overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute flex items-center justify-center overflow-hidden"
                    style={{
                      left: "34.2%",
                      top: "38.2%",
                      width: "24.2%",
                      height: "22.2%",
                      borderRadius: "28%",
                      background:
                        "radial-gradient(circle at 50% 48%, #070709 68%, rgba(7,7,9,0.94) 86%, rgba(7,7,9,0) 100%)",
                    }}
                  >
                    {/* Expressive optical gaze: awaken blink -> glance left -> glance right -> eye lock on viewer */}
                    <motion.div
                      animate={
                        shouldReduceMotion
                          ? { x: 0, scaleY: 1, opacity: 1 }
                          : {
                              x: [0, 0, -10, -10, 10, 10, 0, 0, 0],
                              scaleY: [0.06, 1, 1, 0.12, 1, 1, 1, 0.08, 1],
                              opacity: [0.4, 1, 1, 1, 1, 1, 1, 1, 1],
                            }
                      }
                      transition={
                        shouldReduceMotion
                          ? undefined
                          : {
                              duration: 3.1,
                              delay: 0.7,
                              times: [0, 0.14, 0.28, 0.4, 0.56, 0.72, 0.84, 0.92, 1],
                              ease: "easeInOut",
                            }
                      }
                      className="flex items-center gap-[16px] sm:gap-[20px]"
                    >
                      <span
                        className="block h-[22px] w-[10px] rounded-full bg-gradient-to-b from-[#FFE0B5] to-[#E87545] sm:h-[27px] sm:w-[13px]"
                        style={{
                          boxShadow:
                            "0 0 16px rgba(232,117,69,0.92), 0 0 32px rgba(255,179,107,0.48)",
                        }}
                      />
                      <span
                        className="block h-[22px] w-[10px] rounded-full bg-gradient-to-b from-[#FFE0B5] to-[#E87545] sm:h-[27px] sm:w-[13px]"
                        style={{
                          boxShadow:
                            "0 0 16px rgba(232,117,69,0.92), 0 0 32px rgba(255,179,107,0.48)",
                        }}
                      />
                    </motion.div>

                    {/* Specular lens sweep */}
                    <div
                      className="pointer-events-none absolute inset-0 opacity-25"
                      style={{
                        background:
                          "linear-gradient(125deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 48%)",
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* Brand & Storytelling Reveal */}
            <div className="mt-4 flex flex-col items-center text-center sm:mt-6">
              <div className="overflow-hidden px-4 py-1.5">
                <motion.div
                  initial={shouldReduceMotion ? false : { y: "110%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{
                    duration: 0.8,
                    delay: shouldReduceMotion ? 0 : 1.15,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <ItzuBrandLogo surface="navy" size="lg" showSubtitle />
                </motion.div>
              </div>

              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.72,
                  delay: shouldReduceMotion ? 0 : 1.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-editorial mt-3 text-xl font-medium tracking-[-0.02em] text-[#F5F1E9] sm:text-2xl"
              >
                Built to feel like{" "}
                <span className="text-[#E87545]">it&apos;s you.</span>
              </motion.p>
            </div>
          </div>

          {/* Bottom: Optical Progress Hairline */}
          <div className="relative z-20 flex w-full max-w-xs flex-col items-center gap-2 sm:max-w-sm">
            <div className="h-[2px] w-full overflow-hidden bg-[#F5F1E9]/15">
              <motion.div
                initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.25 }
                    : { duration: 4.35, delay: 0.15, ease: [0.22, 1, 0.36, 1] }
                }
                style={{ transformOrigin: "0% 50%" }}
                className="h-full w-full bg-[#E87545]"
              />
            </div>
            <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.2em] text-[#E8D9C5]/60 uppercase">
              Opening ITZU Experience
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
