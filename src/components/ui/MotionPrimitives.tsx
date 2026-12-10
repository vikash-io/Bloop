"use client";

import React from "react";
import {
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useReducedMotion,
} from "framer-motion";

export function BloopMotionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Razor-thin GPU-composited reading/showroom scroll progress bar
 * anchored cleanly beneath the sticky BLOOP navigation header.
 */
export function ShowroomScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-[#E87545]"
    />
  );
}

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Scroll-triggered showroom reveal keeping opacity accessible (>= 0.12 initial
 * or pure spatial motion when reduced motion is off) so assistive tools never
 * encounter hidden offscreen regions.
 */
export function RevealSection({
  children,
  className = "",
  delay = 0,
}: RevealSectionProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.92, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.65,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface KineticHeadingMaskProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function KineticHeadingMask({
  children,
  className = "",
  delay = 0,
}: KineticHeadingMaskProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <span className={`block ${className}`}>{children}</span>;
  }

  return (
    <span className="block overflow-hidden">
      <motion.span
        initial={{ y: "100%" }}
        animate={{ y: "0%" }}
        transition={{
          duration: 0.78,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`block ${className}`}
      >
        {children}
      </motion.span>
    </span>
  );
}
