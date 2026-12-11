import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Outfit, Work_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { BloopMotionProvider } from "@/components/ui/MotionPrimitives";
import { BloopIntroOverlay } from "@/components/intro/BloopIntroOverlay";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { CatalogProvider } from "@/components/products/CatalogProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { Navbar } from "@/components/sections/Navbar";
import { Footer } from "@/components/sections/Footer";

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const workSans = Work_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://itzu.studio"),
  title: {
    default: "ITZU — Personal Companion Hardware | It's You",
    template: "%s | ITZU",
  },
  description:
    "ITZU (\"It's you\") creates thoughtfully designed companion hardware that reflects your music, memories, and presence—starting with GOOFY.",
  openGraph: {
    type: "website",
    siteName: "ITZU",
    title: "ITZU — Personal Companion Hardware | It's You",
    description:
      "Built around \"It's you.\" Discover ITZU hardware and our debut interactive companion GOOFY.",
    images: [
      {
        url: "/renders/goofy-lifestyle.jpg",
        width: 1200,
        height: 900,
        alt: "ITZU consumer hardware showcase featuring GOOFY.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ITZU — Personal Companion Hardware | It's You",
    description:
      "Built around \"It's you.\" Discover ITZU hardware and Product 01: GOOFY.",
    images: ["/renders/goofy-lifestyle.jpg"],
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#F5F1E9",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const prepaintScript = `try{if(sessionStorage.getItem('bloop_intro_seen_v1')!=='1'){document.documentElement.setAttribute('data-bloop-intro','active')}}catch(e){}`;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${outfit.variable} ${workSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: prepaintScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[#F5F1E9] text-[#17212B] selection:bg-[#E87545] selection:text-[#17212B]">
        <div aria-hidden="true" className="bloop-prepaint-curtain" />
        <a
          href="#main-content"
          className="visually-hidden focus-visible:fixed focus-visible:top-4 focus-visible:left-4 focus-visible:z-50 focus-visible:bg-[#17212B] focus-visible:px-5 focus-visible:py-2.5 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-[#F5F1E9]"
        >
          Skip to main content
        </a>
        <BloopMotionProvider>
          <BloopIntroOverlay />
          <AuthProvider>
            <CatalogProvider>
              <CartProvider>
                <div id="bloop-app-shell" className="flex min-h-full flex-1 flex-col">
                  <Suspense
                    fallback={
                      <header className="sticky top-0 z-40 h-16 border-b border-[#DDD4C6] bg-[#F5F1E9]/90 backdrop-blur-md" />
                    }
                  >
                    <Navbar />
                  </Suspense>
                  <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
                    {children}
                  </main>
                  <Footer />
                </div>
              </CartProvider>
            </CatalogProvider>
          </AuthProvider>
        </BloopMotionProvider>
      </body>
    </html>
  );
}
