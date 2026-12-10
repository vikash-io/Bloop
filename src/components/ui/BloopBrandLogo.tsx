import React from "react";

interface BloopBrandLogoProps {
  surface?: "light" | "navy";
  size?: "md" | "lg";
  className?: string;
}

export function BloopBrandLogo({
  surface = "light",
  size = "md",
  className = "",
}: BloopBrandLogoProps) {
  const isLight = surface === "light";
  const isLg = size === "lg";

  return (
    <span
      className={`inline-flex items-center ${isLg ? "gap-3.5" : "gap-2.5"} ${className}`}
    >
      {/* Architectural twin-node BLOOP studio mark */}
      <svg
        aria-hidden="true"
        viewBox="0 0 32 32"
        className={isLg ? "h-9 w-9 shrink-0" : "h-7 w-7 shrink-0"}
        fill="none"
      >
        <rect
          x="2"
          y="6"
          width="28"
          height="20"
          rx="10"
          fill={isLight ? "#17212B" : "#F5F1E9"}
        />
        <circle
          cx="11.5"
          cy="16"
          r="3.2"
          fill={isLight ? "#F5F1E9" : "#17212B"}
        />
        <circle cx="20.5" cy="16" r="3.2" fill="#E87545" />
      </svg>
      <span
        className={`font-editorial font-bold tracking-[0.16em] ${
          isLg ? "text-2xl sm:text-3xl" : "text-lg"
        } ${isLight ? "text-[#17212B]" : "text-[#F5F1E9]"}`}
      >
        BLOOP
      </span>
    </span>
  );
}
