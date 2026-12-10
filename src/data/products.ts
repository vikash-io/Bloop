export interface BloopProductVariant {
  id: string;
  name: string;
  shortName: string;
  tone: "warm" | "dark" | "cool";
  finishNote: string;
  swatchHex: string;
  image: string;
  alt: string;
}

export interface ProductGalleryAngle {
  id: string;
  label: string;
  viewTag: string;
  image: string;
  alt: string;
  caption: string;
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface ProductFeatureHighlight {
  index: string;
  title: string;
  summary: string;
}

export interface BloopProduct {
  id: string;
  slug: string;
  skuPrefix: string;
  name: string;
  tagline: string;
  shortDescription: string;
  category: string;
  availabilityStatus: "Coming Soon" | "Available" | "Pre-Order";
  priceDisplay: string;
  priceRangeMin: number;
  priceRangeMax: number;
  heroImage: string;
  heroAlt: string;
  gallery: ProductGalleryAngle[];
  specifications: ProductSpecRow[];
  features: ProductFeatureHighlight[];
  inTheBox: string[];
  variants: BloopProductVariant[];
  interactiveExperienceKey?: "goofy";
}

export const BLOOP_PRODUCTS: BloopProduct[] = [
  {
    id: "prod-goofy-01",
    slug: "goofy",
    skuPrefix: "BLP-GFY-01",
    name: "GOOFY",
    tagline: "A little device. A lot of personality.",
    shortDescription:
      "A compact, robot-inspired interactive smart companion keychain featuring animated eyes, Bluetooth music controls, Wi-Fi photo frame, and everyday essentials.",
    category: "Smart Companions",
    availabilityStatus: "Coming Soon",
    priceDisplay: "₹2,500 – ₹4,000",
    priceRangeMin: 2500,
    priceRangeMax: 4000,
    heroImage: "/renders/goofy-ivory-front.jpg",
    heroAlt:
      "3D concept render of GOOFY by BLOOP in Deep Navy & Burnt Orange resting on a warm ivory pedestal.",
    gallery: [
      {
        id: "front",
        label: "Front View",
        viewTag: "VIEW 01 // FRONT",
        image: "/renders/goofy-ivory-front.jpg",
        alt: "Front three-quarter view of GOOFY showing curved glass visor, animated optical eyes, brushed steel carabiner lug, and burnt orange side key.",
        caption:
          "Front three-quarter view — curved glass display, keychain loop, and tactile side key.",
      },
      {
        id: "back-side",
        label: "Back & Side Views",
        viewTag: "VIEW 02 // REAR & SIDE",
        image: "/renders/goofy-back-side.jpg",
        alt: "Rear and side profile views of GOOFY showing clean back casing, brushed steel loop, side button, and bottom USB-C port.",
        caption:
          "Rear enclosure and slim side profile showing chamfered seams, side button, and bottom USB-C port.",
      },
      {
        id: "macro",
        label: "Display & Port Close-Up",
        viewTag: "VIEW 03 // MACRO",
        image: "/renders/goofy-macro.jpg",
        alt: "Macro close-up of GOOFY showing curved glass bezel, knurled tactile side control, and recessed USB-C port.",
        caption:
          "Macro detail — knurled side control, recessed USB-C port, and chamfered enclosure tolerances.",
      },
      {
        id: "lifestyle",
        label: "Lifestyle Carry",
        viewTag: "VIEW 04 // EVERYDAY CARRY",
        image: "/renders/goofy-lifestyle.jpg",
        alt: "Lifestyle concept render of GOOFY clipped onto metal keys with a sand lanyard on a warm ivory travertine table.",
        caption:
          "Everyday carry — clipped onto house keys alongside a woven fabric strap.",
      },
    ],
    specifications: [
      { label: "Brand / Maker", value: "BLOOP (Product 01)" },
      { label: "Category", value: "Smart Companions" },
      { label: "Display", value: "Curved touch-responsive companion display" },
      {
        label: "Companion Expressions",
        value: "Animated eyes (blinking, happy, sleeping, touch reactions, idle)",
      },
      {
        label: "Audio Control",
        value: "Bluetooth music controls (play/pause, next, previous, song info & artwork where supported)",
      },
      {
        label: "Photo Frame",
        value: "Transfer photos from phone, stored photos, slideshow, touch to change",
      },
      {
        label: "Everyday Essentials",
        value: "Clock, date, battery %, low-battery warning, adjustable display brightness",
      },
      { label: "Connectivity", value: "Wi-Fi and Bluetooth" },
      { label: "Power & Charging", value: "Rechargeable battery via USB-C port" },
      { label: "Availability Status", value: "Coming Soon (Pre-production concept)" },
    ],
    features: [
      {
        index: "01",
        title: "Interactive Digital Companion",
        summary: "Animated expressions and eyes—blinking, sleeping, happy, touch reactions, and idle animations.",
      },
      {
        index: "02",
        title: "Bluetooth Music Controller",
        summary: "Play/pause, next, and previous track controls with song info, artwork, and progress where supported.",
      },
      {
        index: "03",
        title: "Phone-Synced Photo Frame",
        summary: "Transfer photos from a phone over Wi-Fi, view stored photos, run slideshows, and tap to change.",
      },
      {
        index: "04",
        title: "Everyday Essentials",
        summary: "Clock, date, battery percentage, low-battery warning, adjustable brightness, and USB-C recharge.",
      },
    ],
    inTheBox: [
      "GOOFY Smart Companion Unit (selected finish)",
      "Integrated brushed metallic keychain carabiner",
      "USB-C charging cable (planned inbox accessory)",
      "Quick-start & pairing guide",
    ],
    variants: [
      {
        id: "deep-navy",
        name: "Deep Navy & Burnt Orange",
        shortName: "Navy Orange",
        tone: "warm",
        finishNote:
          "Matte deep navy enclosure with brushed steel keychain loop and burnt orange side button",
        swatchHex: "#17212B",
        image: "/renders/goofy-ivory-front.jpg",
        alt: "GOOFY in Deep Navy and Burnt Orange finish on warm ivory.",
      },
      {
        id: "obsidian-bronze",
        name: "Obsidian & Brushed Bronze",
        shortName: "Obsidian Bronze",
        tone: "dark",
        finishNote:
          "Bead-blasted obsidian chassis paired with warm brushed bronze keychain hardware",
        swatchHex: "#151518",
        image: "/renders/goofy-obsidian.jpg",
        alt: "GOOFY in Obsidian and Brushed Bronze finish.",
      },
      {
        id: "champagne-titanium",
        name: "Soft Sand Champagne",
        shortName: "Sand Champagne",
        tone: "warm",
        finishNote:
          "Satin warm sand metallic enclosure with brushed bronze carabiner lug",
        swatchHex: "#C9B08E",
        image: "/renders/goofy-champagne.jpg",
        alt: "GOOFY in Soft Sand Champagne finish.",
      },
      {
        id: "graphite-slate",
        name: "Slate Titanium",
        shortName: "Slate Titanium",
        tone: "cool",
        finishNote:
          "Anodized slate gunmetal housing with brushed silver-titanium hardware",
        swatchHex: "#34373E",
        image: "/renders/goofy-graphite.jpg",
        alt: "GOOFY in Slate Titanium finish.",
      },
    ],
    interactiveExperienceKey: "goofy",
  },
];

export function getAllProducts(): BloopProduct[] {
  return BLOOP_PRODUCTS;
}

export function getProductBySlug(slug: string): BloopProduct | undefined {
  return BLOOP_PRODUCTS.find((p) => p.slug === slug);
}

export function getProductCategories(): string[] {
  return Array.from(new Set(BLOOP_PRODUCTS.map((p) => p.category)));
}
