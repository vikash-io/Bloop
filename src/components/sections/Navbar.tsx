"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { COMPANY_NAV_CENTER } from "@/data/bloop";
import { BloopBrandLogo } from "@/components/ui/BloopBrandLogo";
import { ShowroomScrollProgress } from "@/components/ui/MotionPrimitives";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";

export function Navbar() {
  const pathname = usePathname();
  const { totalCount } = useCart();
  const { user, profile, loading: authLoading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDD4C6] bg-[#F5F1E9]/90 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between px-5 py-2.5 sm:px-8 lg:px-12">
        {/* Left: ITZU Logo */}
        <Link
          href="/"
          aria-label="ITZU Home"
          className="inline-flex min-h-11 items-center py-1 transition-opacity duration-200 hover:opacity-80"
        >
          <BloopBrandLogo surface="light" />
        </Link>

        {/* Centre: Home · Products · Shop · About */}
        <nav aria-label="Primary" className="hidden items-center lg:flex">
          <ul className="flex items-center gap-8">
            {COMPANY_NAV_CENTER.map((item) => {
              const active = isNavActive(item.href);
              return (
                <li key={item.href} className="relative">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex min-h-11 items-center text-sm font-medium transition-colors duration-200 ${
                      active
                        ? "text-[#17212B]"
                        : "text-[#555E67] hover:text-[#17212B]"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="bloop-nav-underline"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#E87545]"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Right: Support · Account/Sign In · Cart */}
        <div className="flex items-center gap-3">
          <Link
            href="/support"
            aria-current={isNavActive("/support") ? "page" : undefined}
            className={`relative hidden min-h-11 items-center px-1 text-sm font-medium transition-colors duration-200 lg:inline-flex ${
              isNavActive("/support")
                ? "text-[#17212B]"
                : "text-[#555E67] hover:text-[#17212B]"
            }`}
          >
            Support
            {isNavActive("/support") && (
              <motion.span
                layoutId="bloop-nav-underline"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                }}
                className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#E87545]"
              />
            )}
          </Link>

          <Link
            href={user ? "/account" : "/login"}
            aria-current={
              isNavActive("/account") || isNavActive("/login") ? "page" : undefined
            }
            className={`relative hidden min-h-11 items-center px-1 text-sm font-medium transition-colors duration-200 lg:inline-flex ${
              isNavActive("/account") || isNavActive("/login")
                ? "text-[#17212B]"
                : "text-[#555E67] hover:text-[#17212B]"
            }`}
          >
            {authLoading
              ? "Account"
              : user
                ? profile?.full_name?.trim()
                  ? profile.full_name.trim().split(/\s+/)[0]
                  : "Account"
                : "Sign In"}
            {(isNavActive("/account") || isNavActive("/login")) && (
              <motion.span
                layoutId="bloop-nav-underline"
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 32,
                }}
                className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#E87545]"
              />
            )}
          </Link>

          {user && (
            <Link
              href="/orders"
              aria-current={isNavActive("/orders") ? "page" : undefined}
              className={`relative hidden min-h-11 items-center px-1 text-sm font-medium transition-colors duration-200 lg:inline-flex ${
                isNavActive("/orders")
                  ? "text-[#17212B]"
                  : "text-[#555E67] hover:text-[#17212B]"
              }`}
            >
              Orders
              {isNavActive("/orders") && (
                <motion.span
                  layoutId="bloop-nav-underline"
                  transition={{
                    type: "spring",
                    stiffness: 380,
                    damping: 32,
                  }}
                  className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#E87545]"
                />
              )}
            </Link>
          )}

          {user && profile?.role === "admin" && (
            <Link
              href="/admin"
              aria-current={isNavActive("/admin") ? "page" : undefined}
              className={`hidden min-h-9 items-center border px-2.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-wider uppercase transition-colors lg:inline-flex ${
                isNavActive("/admin")
                  ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                  : "border-[#E87545] text-[#B84A1E] hover:bg-[#E87545] hover:text-[#17212B]"
              }`}
            >
              Admin
            </Link>
          )}

          <Link
            href="/cart"
            aria-label={`Shopping cart, ${totalCount} ${totalCount === 1 ? "item" : "items"}`}
            className={`inline-flex min-h-11 items-center gap-2 border px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
              pathname === "/cart"
                ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                : "border-[#DDD4C6] bg-[#FFFFFF] text-[#17212B] hover:border-[#E87545]"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M5 7h10l-1 9H6L5 7z" strokeLinejoin="round" />
              <path d="M7.5 7V5.5a2.5 2.5 0 015 0V7" strokeLinecap="round" />
            </svg>
            <span>Cart</span>
            <span
              className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold ${
                pathname === "/cart"
                  ? "bg-[#E87545] text-[#17212B]"
                  : "bg-[#E8D9C5] text-[#17212B]"
              }`}
            >
              {totalCount}
            </span>
          </Link>

          <button
            ref={toggleBtnRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[#DDD4C6] bg-[#FFFFFF] text-[#17212B] transition-colors hover:border-[#17212B] lg:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              {menuOpen ? (
                <>
                  <path d="M6 6l12 12" />
                  <path d="M18 6L6 18" />
                </>
              ) : (
                <>
                  <path d="M4 8h16" />
                  <path d="M4 16h12" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Showroom scroll progress indicator */}
      <ShowroomScrollProgress />

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-panel"
          className="border-t border-[#DDD4C6] bg-[#FFFFFF] px-5 py-5 lg:hidden"
        >
          <nav aria-label="Mobile Primary">
            <ul className="flex flex-col divide-y divide-[#DDD4C6]/70">
              {[
                ...COMPANY_NAV_CENTER,
                { label: "Support", href: "/support" },
                {
                  label: user ? "My Account" : "Sign In",
                  href: user ? "/account" : "/login",
                },
                ...(user
                  ? [{ label: "My Orders", href: "/orders" }]
                  : []),
                ...(user && profile?.role === "admin"
                  ? [{ label: "Admin Console", href: "/admin" }]
                  : []),
              ].map(
                (item) => {
                  const active = isNavActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-12 items-center justify-between py-3 text-base font-medium ${
                          active ? "text-[#B84A1E]" : "text-[#17212B]"
                        }`}
                      >
                        <span>{item.label}</span>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          className="h-4 w-4 text-[#68717A]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        >
                          <path
                            d="M5 10h10M11 6l4 4-4 4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </Link>
                    </li>
                  );
                }
              )}
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
