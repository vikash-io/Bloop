"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BloopBrandLogo } from "@/components/ui/BloopBrandLogo";

const SOCIAL_CHANNELS = [
  { id: "instagram", label: "Instagram", handle: "@itzu.hardware" },
  { id: "x", label: "X / Twitter", handle: "@itzu_studio" },
  { id: "youtube", label: "YouTube", handle: "ITZU Lab" },
];

export function Footer() {
  const [selectedChannel, setSelectedChannel] = useState<string | null>(null);

  return (
    <footer className="surface-navy mt-auto border-t border-[#2A3746] bg-[#17212B] text-[#F5F1E9]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link href="/" aria-label="ITZU Home">
              <BloopBrandLogo surface="navy" showSubtitle />
            </Link>
            <p className="prose-pretty mt-4 max-w-xs text-sm leading-relaxed text-[#E8D9C5]/80">
              ITZU (&ldquo;It&apos;s you&rdquo;) creates tactile, expressive companion
              hardware for everyday life—starting with Product 01, GOOFY.
            </p>
            <div className="mt-6 font-[family-name:var(--font-mono)] text-xs text-[#E8D9C5]/75">
              <p className="tracking-[0.14em] text-[#E87545] uppercase">Direct Contact</p>
              <div className="mt-2 flex flex-col gap-1.5">
                <a
                  href="mailto:hello@itzu.studio"
                  className="inline-flex min-h-8 items-center text-[#F5F1E9] underline decoration-[#E87545]/60 underline-offset-4 hover:text-[#E87545]"
                >
                  hello@itzu.studio
                </a>
                <Link
                  href="/support#contact"
                  className="inline-flex min-h-8 items-center text-[#E8D9C5]/85 hover:text-[#E87545]"
                >
                  Contact &amp; Product Support Form →
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:col-span-8">
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.14em] text-[#E87545] uppercase">
                Company
              </p>
              <ul className="mt-4 space-y-2.5 text-sm font-medium text-[#F5F1E9]/90">
                <li>
                  <Link href="/" className="hover:text-[#E87545]">
                    Home Showroom
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-[#E87545]">
                    About ITZU
                  </Link>
                </li>
                <li>
                  <Link href="/support" className="hover:text-[#E87545]">
                    Support
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.14em] text-[#E87545] uppercase">
                Products
              </p>
              <ul className="mt-4 space-y-2.5 text-sm font-medium text-[#F5F1E9]/90">
                <li>
                  <Link href="/products" className="hover:text-[#E87545]">
                    All Products
                  </Link>
                </li>
                <li>
                  <Link href="/products/goofy" className="hover:text-[#E87545]">
                    GOOFY (Product 01)
                  </Link>
                </li>
                <li>
                  <Link href="/products/goofy#expressions" className="hover:text-[#E87545]">
                    Interactive Demos
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.14em] text-[#E87545] uppercase">
                Store
              </p>
              <ul className="mt-4 space-y-2.5 text-sm font-medium text-[#F5F1E9]/90">
                <li>
                  <Link href="/shop" className="hover:text-[#E87545]">
                    Shop ITZU
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="hover:text-[#E87545]">
                    Shopping Cart
                  </Link>
                </li>
                <li>
                  <Link href="/support#contact" className="hover:text-[#E87545]">
                    Launch Updates
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.14em] text-[#E87545] uppercase">
                Social
              </p>
              <ul className="mt-4 space-y-2 text-sm font-medium text-[#F5F1E9]/90">
                {SOCIAL_CHANNELS.map((ch) => (
                  <li key={ch.id}>
                    <button
                      type="button"
                      aria-expanded={selectedChannel === ch.id}
                      onClick={() =>
                        setSelectedChannel((prev) => (prev === ch.id ? null : ch.id))
                      }
                      className="inline-flex min-h-8 items-center gap-1.5 text-left text-[#F5F1E9]/90 transition-colors hover:text-[#E87545]"
                    >
                      <span>{ch.label}</span>
                      <span
                        aria-hidden="true"
                        className="font-[family-name:var(--font-mono)] text-[10px] text-[#E8D9C5]/60"
                      >
                        ↗
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {selectedChannel && (
                <div
                  aria-live="polite"
                  className="mt-3 border border-[#E87545]/40 bg-[#101820] p-3 text-xs text-[#E8D9C5]"
                >
                  <p className="font-[family-name:var(--font-mono)] text-[10px] text-[#E87545] uppercase">
                    Channel Notice
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {SOCIAL_CHANNELS.find((c) => c.id === selectedChannel)?.handle} opens
                    publicly at launch. Use{" "}
                    <Link
                      href="/support#contact"
                      className="font-semibold text-[#F5F1E9] underline"
                    >
                      Support Contact
                    </Link>{" "}
                    in the meantime.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-[#2A3746] pt-6 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.1em] text-[#E8D9C5]/65 uppercase sm:flex-row sm:items-center">
          <p>© 2026 ITZU. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("bloop:replay-intro"))}
              className="border border-[#F5F1E9]/20 px-3 py-1 text-[#E8D9C5]/85 transition-colors hover:border-[#E87545] hover:text-[#E87545]"
            >
              Replay Intro
            </button>
            <p>Consumer Technology &amp; Companion Hardware · Interactive Showroom</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
