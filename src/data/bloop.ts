export interface CompanyNavItem {
  label: string;
  href: string;
}

export interface CompanyPillar {
  index: string;
  title: string;
  description: string;
}

export const COMPANY_NAV_CENTER: CompanyNavItem[] = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
  { label: "Shop", href: "/shop" },
  { label: "About", href: "/about" },
];

export const COMPANY_PHILOSOPHY_PILLARS: CompanyPillar[] = [
  {
    index: "01",
    title: "Personality in physical form",
    description:
      "We design compact electronics that feel welcoming on a desk or keyring—giving quiet digital tools tangible presence.",
  },
  {
    index: "02",
    title: "Focused over bloated",
    description:
      "Every BLOOP product centers on a clear set of everyday moments rather than chasing endless notification feeds.",
  },
  {
    index: "03",
    title: "Honest materials & craft",
    description:
      "Chamfered metal, curved glass, and balanced proportions built to sit naturally alongside the objects you already carry.",
  },
];

export interface SupportFaq {
  id: string;
  productSlug: string | "general";
  category: string;
  question: string;
  answer: string;
}

export const BLOOP_FAQS: SupportFaq[] = [
  {
    id: "faq-bloop-1",
    productSlug: "general",
    category: "BLOOP",
    question: "What is BLOOP?",
    answer:
      "BLOOP is a consumer technology and product design company creating thoughtfully engineered hardware that brings personality, creativity, and everyday usefulness into compact objects.",
  },
  {
    id: "faq-bloop-2",
    productSlug: "general",
    category: "ORDERING",
    question: "How do pre-launch orders and pricing work?",
    answer:
      "Our debut product GOOFY is currently in pre-production with target retail positioning of ₹2,500–₹4,000. Checkout integration will activate when production units are ready for shipment.",
  },
  {
    id: "faq-goofy-1",
    productSlug: "goofy",
    category: "GOOFY · CONNECTIVITY",
    question: "How does Goofy connect to my phone?",
    answer:
      "Goofy supports Bluetooth for phone music controls (play/pause, next, previous, and supported track info/artwork) and Wi-Fi for transferring photos to Goofy's stored photo frame.",
  },
  {
    id: "faq-goofy-2",
    productSlug: "goofy",
    category: "GOOFY · POWER",
    question: "How is Goofy charged and how do I check battery?",
    answer:
      "Goofy includes a rechargeable battery topped up via its bottom USB-C port. Battery percentage is visible directly on screen, along with a low-battery warning before recharge.",
  },
  {
    id: "faq-goofy-3",
    productSlug: "goofy",
    category: "GOOFY · DISPLAY",
    question: "Can I adjust screen brightness and change stored photos?",
    answer:
      "Yes—Goofy supports adjustable display brightness and lets you browse stored photos either via slideshow or by touching the display to change photos.",
  },
];
