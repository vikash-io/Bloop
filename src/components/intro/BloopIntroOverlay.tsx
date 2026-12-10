"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BloopBrandLogo } from "@/components/ui/BloopBrandLogo";

export const BLOOP_INTRO_STORAGE_KEY = "bloop_intro_seen_v1";

type IntroPhase = "checking" | "playing" | "exiting" | "done";

function markIntroSeen() {
  try {
    sessionStorage.setItem(BLOOP_INTRO_STORAGE_KEY, "1");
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

export function BloopIntroOverlay() {
  const framerReducedMotion = useReducedMotion();
  const shouldReduceMotion = Boolean(framerReducedMotion);
  const [phase, setPhase] = useState<IntroPhase>("checking");
  const autoExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const triggerExit = useCallback(() => {
    markIntroSeen();
    if (autoExitTimerRef.current) {
      clearTimeout(autoExitTimerRef.current);
      autoExitTimerRef.current = null;
    }
    setShellInert(false);
    setPhase((prev) => (prev === "playing" ? "exiting" : prev));
  }, []);

  useEffect(() => {
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(BLOOP_INTRO_STORAGE_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen) {
      clearPrepaintFlag();
      setShellInert(false);
      const doneTimer = setTimeout(() => setPhase("done"), 0);
      return () => clearTimeout(doneTimer);
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const startTimer = setTimeout(() => {
      setPhase("playing");
    }, 0);

    const totalDurationMs = prefersReduced ? 1400 : 4150;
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
      }, 750);
      return () => clearTimeout(settleTimer);
    }
    if (phase === "done") {
      setShellInert(false);
      clearPrepaintFlag();
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        triggerExit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, triggerExit]);

  useEffect(() => {
    const handleReplay = () => {
      try {
        sessionStorage.removeItem(BLOOP_INTRO_STORAGE_KEY);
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
      }, prefersReduced ? 1400 : 4150);
    };
    window.addEventListener("bloop:replay-intro", handleReplay);
    return () => window.removeEventListener("bloop:replay-intro", handleReplay);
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
      }}
    >
      {phase === "playing" && (
        <motion.div
          ref={dialogRef}
          tabIndex={-1}
          key="bloop-cinematic-intro"
          role="dialog"
          aria-modal="true"
          aria-label="BLOOP companion introduction"
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: { duration: 0.25, ease: "easeOut" } }
              : {
                  opacity: 0,
                  scale: 1.06,
                  transition: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
                }
          }
          className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#0E1217] px-5 py-5 text-[#F5F1E9] outline-none sm:px-8 sm:py-8"
        >
          {/* Dark Cinematic Atmosphere + Studio Lighting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 44%, rgba(232, 117, 69, 0.16) 0%, rgba(23, 33, 43, 0.45) 38%, rgba(14, 18, 23, 0.96) 76%)",
            }}
          />
          <div
            aria-hidden="true"
            className="navy-grid pointer-events-none absolute inset-0 opacity-45"
          />

          {/* Top Bar: Minimal Studio Label + Skip Intro */}
          <div className="relative z-20 flex w-full max-w-6xl items-center justify-between">
            <span className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] text-[#E8D9C5]/60 uppercase">
              BLOOP // DIGITAL SHOWROOM
            </span>

            <button
              type="button"
              onClick={triggerExit}
              className="inline-flex min-h-10 items-center gap-2 border border-[#F5F1E9]/20 bg-[#17212B]/70 px-4 py-1.5 font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.12em] text-[#F5F1E9]/85 uppercase backdrop-blur-sm transition-colors hover:border-[#E87545] hover:text-[#E87545] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E87545]"
            >
              <span>Skip Intro</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          {/* Centerpiece: Existing Companion Bot Asset + Animated Glowing Eyes */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center">
            <motion.div
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0.35, scale: 0.72, y: 56 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              {/* Subtle floating & bouncy presence, height-clamped for landscape mobile viewports */}
              <motion.div
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        y: [0, -9, 2, -6, 0],
                        rotate: [0, -0.8, 0.6, -0.3, 0],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: 3.1,
                        delay: 0.72,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
                className="relative aspect-square h-[min(42svh,16rem)] w-[min(42svh,16rem)] sm:h-[min(48svh,20rem)] sm:w-[min(48svh,20rem)] md:h-[min(50svh,21.25rem)] md:w-[min(50svh,21.25rem)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-6 rounded-full bg-[#E87545]/22 blur-3xl"
                />

                {/* Existing GOOFY product render softly feathered into dark studio background */}
                <div
                  className="relative h-full w-full overflow-hidden rounded-full"
                  style={{
                    maskImage:
                      "radial-gradient(closest-side, rgba(0,0,0,1) 66%, rgba(0,0,0,0.55) 82%, rgba(0,0,0,0) 100%)",
                    WebkitMaskImage:
                      "radial-gradient(closest-side, rgba(0,0,0,1) 66%, rgba(0,0,0,0.55) 82%, rgba(0,0,0,0) 100%)",
                  }}
                >
                  <Image
                    src="/renders/goofy-obsidian.jpg"
                    alt="BLOOP companion device waking up inside the dark showroom stage."
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 256px, 340px"
                    className="object-cover"
                  />

                  {/* Registered dark visor layer overlaying static baked eyes */}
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
                        "radial-gradient(circle at 50% 48%, #070709 68%, rgba(7,7,9,0.92) 86%, rgba(7,7,9,0) 100%)",
                    }}
                  >
                    {/* Glowing eyes: blink -> look left -> look right -> center -> blink */}
                    <motion.div
                      animate={
                        shouldReduceMotion
                          ? { x: 0, scaleY: 1 }
                          : {
                              x: [0, 0, -10, -10, 10, 10, 0, 0, 0],
                              scaleY: [1, 0.08, 1, 1, 1, 1, 1, 0.08, 1],
                            }
                      }
                      transition={
                        shouldReduceMotion
                          ? undefined
                          : {
                              duration: 2.9,
                              delay: 0.72,
                              times: [0, 0.12, 0.22, 0.42, 0.6, 0.76, 0.85, 0.92, 1],
                              ease: "easeInOut",
                            }
                      }
                      className="flex items-center gap-[16px] sm:gap-[20px]"
                    >
                      <span
                        className="block h-[22px] w-[10px] rounded-full bg-gradient-to-b from-[#FFD29D] to-[#E87545] sm:h-[27px] sm:w-[13px]"
                        style={{
                          boxShadow:
                            "0 0 14px rgba(232,117,69,0.88), 0 0 28px rgba(255,179,107,0.48)",
                        }}
                      />
                      <span
                        className="block h-[22px] w-[10px] rounded-full bg-gradient-to-b from-[#FFD29D] to-[#E87545] sm:h-[27px] sm:w-[13px]"
                        style={{
                          boxShadow:
                            "0 0 14px rgba(232,117,69,0.88), 0 0 28px rgba(255,179,107,0.48)",
                        }}
                      />
                    </motion.div>

                    <div
                      className="pointer-events-none absolute inset-0 opacity-25"
                      style={{
                        background:
                          "linear-gradient(125deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 45%)",
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* Brand Logo + Tagline Reveal */}
            <div className="mt-3 flex flex-col items-center text-center sm:mt-5">
              <div className="overflow-hidden px-3 py-1.5">
                <motion.div
                  initial={shouldReduceMotion ? false : { y: "100%", opacity: 0.4 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{
                    duration: 0.72,
                    delay: shouldReduceMotion ? 0 : 1.0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <BloopBrandLogo surface="navy" size="lg" />
                </motion.div>
              </div>

              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.65,
                  delay: shouldReduceMotion ? 0 : 1.4,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-editorial mt-2.5 text-lg font-medium tracking-[-0.02em] text-[#E8D9C5] sm:mt-3 sm:text-2xl"
              >
                Small device. Big personality.
              </motion.p>
            </div>
          </div>

          {/* Bottom: Minimal Progress Bar */}
          <div className="relative z-20 flex w-full max-w-xs flex-col items-center gap-2 sm:max-w-sm">
            <div className="h-[2px] w-full overflow-hidden bg-[#F5F1E9]/15">
              <motion.div
                initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.2 }
                    : { duration: 3.75, delay: 0.2, ease: [0.22, 1, 0.36, 1] }
                }
                style={{ transformOrigin: "0% 50%" }}
                className="h-full w-full bg-[#E87545]"
              />
            </div>
            <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] text-[#E8D9C5]/60 uppercase">
              Entering BLOOP Showroom
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
