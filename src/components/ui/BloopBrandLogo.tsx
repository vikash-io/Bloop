import React from "react";

interface ItzuBrandLogoProps {
  surface?: "light" | "navy";
  size?: "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
}

export function ItzuBrandLogo({
  surface = "light",
  size = "md",
  showSubtitle = false,
  className = "",
}: ItzuBrandLogoProps) {
  const isLight = surface === "light";
  const isLg = size === "lg";

  return (
    <span
      className={`inline-flex items-center ${isLg ? "gap-3.5" : "gap-2.5"} ${className}`}
    >
      {/* Architectural optical-visor ITZU studio mark */}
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
        <rect
          x="5"
          y="9"
          width="22"
          height="14"
          rx="7"
          stroke={isLight ? "#E8D9C5" : "#17212B"}
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        <circle
          cx="11.5"
          cy="16"
          r="3"
          fill={isLight ? "#F5F1E9" : "#17212B"}
        />
        <circle cx="20.5" cy="16" r="3" fill="#E87545" />
      </svg>
      <span className="inline-flex flex-col leading-none">
        <span
          className={`font-editorial font-bold tracking-[0.22em] ${
            isLg ? "text-2xl sm:text-3xl" : "text-lg"
          } ${isLight ? "text-[#17212B]" : "text-[#F5F1E9]"}`}
        >
          ITZU
        </span>
        {showSubtitle && (
          <span
            className={`mt-1 font-[family-name:var(--font-mono)] text-[9px] font-medium tracking-[0.28em] uppercase ${
              isLight ? "text-[#B84A1E]" : "text-[#E87545]"
            }`}
          >
            IT&apos;S YOU
          </span>
        )}
      </span>
    </span>
  );
}

export const BloopBrandLogo = ItzuBrandLogo;
