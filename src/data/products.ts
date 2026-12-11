export const PRODUCT_SELECT_COLUMNS =
  "id, name, price, slug, sku_prefix, category, availability_status, tagline, short_description, full_description, highlights, features, in_the_box, specifications, additional_information, variants";

export interface SupabaseProductRow {
  id: string;
  name: string;
  price: number | string;
  slug?: string | null;
  sku_prefix?: string | null;
  category?: string | null;
  availability_status?: string | null;
  tagline?: string | null;
  short_description?: string | null;
  full_description?: string | null;
  highlights?: unknown;
  features?: unknown;
  in_the_box?: unknown;
  specifications?: unknown;
  additional_information?: string | null;
  variants?: unknown;
}

export interface ProductMediaRow {
  id: string;
  product_id: string;
  storage_path: string;
  public_url: string;
  alt_text: string;
  is_primary: boolean;
  display_order: number;
  created_at: string;
}

export interface BloopProductVariant {
  id: string;
  name: string;
  shortName: string;
  tone: "warm" | "dark" | "cool";
  finishNote: string;
  swatchHex: string;
  image?: string;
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
  fullDescription: string;
  highlights: string[];
  category: string;
  availabilityStatus: "Available" | "Coming Soon" | "Pre-Order";
  price: number;
  priceDisplay: string;
  heroImage?: string;
  heroAlt: string;
  gallery: ProductGalleryAngle[];
  specifications: ProductSpecRow[];
  features: ProductFeatureHighlight[];
  inTheBox: string[];
  additionalInformation: string;
  variants: BloopProductVariant[];
  interactiveExperienceKey?: "goofy";
}

interface ProductPresentationOverride {
  skuPrefix: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  category: string;
  availabilityStatus: "Available" | "Coming Soon" | "Pre-Order";
  heroImage: string;
  heroAlt: string;
  gallery: ProductGalleryAngle[];
  specifications: ProductSpecRow[];
  features: ProductFeatureHighlight[];
  inTheBox: string[];
  additionalInformation: string;
  variants: BloopProductVariant[];
  interactiveExperienceKey?: "goofy";
}

export function formatInrPrice(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return `₹${safeAmount.toLocaleString("en-IN")}`;
}

export function deriveProductSlug(
  name: string,
  explicitSlug?: string | null
): string {
  if (typeof explicitSlug === "string" && explicitSlug.trim()) {
    const cleanExplicit = explicitSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (cleanExplicit) return cleanExplicit;
  }

  const trimmed = name.trim().toLowerCase();
  if (trimmed.includes("goofy")) {
    return "goofy";
  }
  const slugified = trimmed
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slugified || "product";
}

function normalizeAvailabilityStatus(
  value: unknown,
  fallback: "Available" | "Coming Soon" | "Pre-Order"
): "Available" | "Coming Soon" | "Pre-Order" {
  if (
    value === "Available" ||
    value === "Coming Soon" ||
    value === "Pre-Order"
  ) {
    return value;
  }
  return fallback;
}

function parseStringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter(Boolean);
}

function parseFeatureList(value: unknown): ProductFeatureHighlight[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((entry, idx) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const summary = typeof obj.summary === "string" ? obj.summary.trim() : "";
      const index =
        typeof obj.index === "string" && obj.index.trim()
          ? obj.index.trim()
          : String(idx + 1).padStart(2, "0");
      if (!title && !summary) return null;
      return { index, title, summary };
    })
    .filter((item): item is ProductFeatureHighlight => item !== null);
}

function parseSpecList(value: unknown): ProductSpecRow[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const label = typeof obj.label === "string" ? obj.label.trim() : "";
      const val = typeof obj.value === "string" ? obj.value.trim() : "";
      if (!label && !val) return null;
      return { label, value: val };
    })
    .filter((item): item is ProductSpecRow => item !== null);
}

function parseVariantList(
  value: unknown,
  productName: string,
  primaryImageUrl?: string
): BloopProductVariant[] | null {
  if (!Array.isArray(value)) return null;
  const parsed = value
    .map((entry, idx) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const name = typeof obj.name === "string" ? obj.name.trim() : "";
      if (!name) return null;
      const shortName =
        typeof obj.shortName === "string" && obj.shortName.trim()
          ? obj.shortName.trim()
          : name;
      const id =
        typeof obj.id === "string" && obj.id.trim()
          ? obj.id.trim()
          : `finish-${idx + 1}`;
      const tone: "warm" | "dark" | "cool" =
        obj.tone === "dark" || obj.tone === "cool" ? obj.tone : "warm";
      const finishNote =
        typeof obj.finishNote === "string" ? obj.finishNote.trim() : "";
      const swatchHex =
        typeof obj.swatchHex === "string" &&
        /^#[0-9a-fA-F]{3,8}$/.test(obj.swatchHex.trim())
          ? obj.swatchHex.trim()
          : "#17212B";
      const explicitImage =
        typeof obj.image === "string" && obj.image.trim()
          ? obj.image.trim()
          : undefined;
      const alt =
        typeof obj.alt === "string" && obj.alt.trim()
          ? obj.alt.trim()
          : `${productName} in ${name} finish`;

      const resolvedImage = explicitImage ?? primaryImageUrl;

      const variant: BloopProductVariant = {
        id,
        name,
        shortName,
        tone,
        finishNote,
        swatchHex,
        ...(resolvedImage ? { image: resolvedImage } : {}),
        alt,
      };
      return variant;
    })
    .filter((item): item is BloopProductVariant => item !== null);

  return parsed;
}

/**
 * Optional local baseline visual & specification enrichment for the flagship Goofy launch unit.
 * Any non-null field persisted in Supabase `public.products` always takes precedence.
 */
const PRODUCT_PRESENTATION_OVERRIDES: Record<string, ProductPresentationOverride> = {
  goofy: {
    skuPrefix: "ITZ-GFY-01",
    tagline: "A little device. A lot of personality.",
    shortDescription:
      "A compact, robot-inspired interactive smart companion keychain featuring animated eyes, Bluetooth music controls, Wi-Fi photo frame, and everyday essentials.",
    fullDescription:
      "Designed by ITZU to live right on your keyring or desk, Goofy brings expressive presence into a compact portable enclosure without behaving like another notification screen.\n\nPair over Bluetooth for track controls and song details, send favourite snapshots from your phone over Wi-Fi, or simply tap the glass display to wake reactive animated eye expressions throughout the day.",
    highlights: [
      "Animated eyes with blinking, happy, sleeping, idle, and touch-reactive states",
      "Bluetooth music playback controls with supported track metadata & album artwork",
      "Phone-synced Wi-Fi photo frame with touch-to-advance slideshow",
      "Built-in clock, date, battery percentage, low-battery warning & brightness control",
    ],
    category: "Smart Companions",
    availabilityStatus: "Coming Soon",
    heroImage: "/renders/goofy-ivory-front.jpg",
    heroAlt:
      "3D concept render of Goofy Companion by ITZU in Deep Navy & Burnt Orange resting on a warm ivory pedestal.",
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
      { label: "Brand / Maker", value: "ITZU (Product 01)" },
      { label: "Category", value: "Smart Companions" },
      { label: "Display", value: "Curved touch-responsive companion display" },
      {
        label: "Companion Expressions",
        value: "Animated eyes (blinking, happy, sleeping, touch reactions, idle)",
      },
      {
        label: "Audio Control",
        value:
          "Bluetooth music controls (play/pause, next, previous, song info & artwork where supported)",
      },
      {
        label: "Photo Frame",
        value:
          "Transfer photos from phone, stored photos, slideshow, touch to change",
      },
      {
        label: "Everyday Essentials",
        value:
          "Clock, date, battery %, low-battery warning, adjustable display brightness",
      },
      { label: "Connectivity", value: "Wi-Fi and Bluetooth" },
      { label: "Power & Charging", value: "Rechargeable battery via USB-C port" },
    ],
    features: [
      {
        index: "01",
        title: "Interactive Digital Companion",
        summary:
          "Animated expressions and eyes—blinking, sleeping, happy, touch reactions, and idle animations.",
      },
      {
        index: "02",
        title: "Bluetooth Music Controller",
        summary:
          "Play/pause, next, and previous track controls with song info, artwork, and progress where supported.",
      },
      {
        index: "03",
        title: "Phone-Synced Photo Frame",
        summary:
          "Transfer photos from a phone over Wi-Fi, view stored photos, run slideshows, and tap to change.",
      },
      {
        index: "04",
        title: "Everyday Essentials",
        summary:
          "Clock, date, battery percentage, low-battery warning, adjustable brightness, and USB-C recharge.",
      },
    ],
    inTheBox: [
      "GOOFY Smart Companion Unit (selected finish)",
      "Integrated brushed metallic keychain carabiner",
      "USB-C charging cable (planned inbox accessory)",
      "Quick-start & pairing guide",
    ],
    additionalInformation:
      "Goofy Companion hardware and enclosure tolerances are currently in development. Baseline studio visuals represent industrial design concept renders.",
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
};

export function sortProductMediaRows(rows: ProductMediaRow[]): ProductMediaRow[] {
  return [...rows].sort((a, b) => {
    if (a.display_order !== b.display_order) {
      return a.display_order - b.display_order;
    }
    return a.created_at.localeCompare(b.created_at);
  });
}

export function groupMediaByProductId(
  rows: ProductMediaRow[]
): Record<string, ProductMediaRow[]> {
  const grouped: Record<string, ProductMediaRow[]> = {};
  for (const item of rows) {
    if (!grouped[item.product_id]) {
      grouped[item.product_id] = [];
    }
    grouped[item.product_id].push(item);
  }
  for (const productId of Object.keys(grouped)) {
    grouped[productId] = sortProductMediaRows(grouped[productId]);
  }
  return grouped;
}

function buildGalleryFromMedia(
  productName: string,
  sortedMedia: ProductMediaRow[]
): ProductGalleryAngle[] {
  return sortedMedia.map((item, index) => {
    const num = String(index + 1).padStart(2, "0");
    const cleanAlt = item.alt_text.trim();
    return {
      id: item.id,
      label: cleanAlt || `Studio View ${num}`,
      viewTag: item.is_primary ? `VIEW ${num} // PRIMARY` : `VIEW ${num} // GALLERY`,
      image: item.public_url,
      alt: cleanAlt || `${productName} — studio image ${num}`,
      caption: cleanAlt || `${productName} — gallery angle ${num}`,
    };
  });
}

export function mapSupabaseProductRow(
  row: SupabaseProductRow,
  mediaRows: ProductMediaRow[] = []
): BloopProduct {
  const numericPrice = Number(row.price);
  const price = Number.isFinite(numericPrice) ? Math.max(0, numericPrice) : 0;
  const slug = deriveProductSlug(row.name, row.slug);
  const override = PRODUCT_PRESENTATION_OVERRIDES[slug];
  const sortedMedia = sortProductMediaRows(mediaRows);
  const primaryMedia =
    sortedMedia.find((item) => item.is_primary) ?? sortedMedia[0] ?? null;

  const dbHighlights = parseStringList(row.highlights);
  const dbFeatures = parseFeatureList(row.features);
  const dbSpecs = parseSpecList(row.specifications);
  const dbInTheBox = parseStringList(row.in_the_box);
  const dbVariants = parseVariantList(
    row.variants,
    row.name,
    primaryMedia?.public_url ?? override?.heroImage
  );

  if (override) {
    const heroImage = primaryMedia?.public_url || override.heroImage;
    const heroAlt = primaryMedia?.alt_text.trim() || override.heroAlt;
    const gallery =
      sortedMedia.length > 0
        ? buildGalleryFromMedia(row.name, sortedMedia)
        : override.gallery;

    const baseVariants =
      dbVariants && dbVariants.length > 0 ? dbVariants : override.variants;
    const variants =
      primaryMedia && !dbVariants && baseVariants.length > 0
        ? baseVariants.map((variant, idx) =>
            idx === 0
              ? {
                  ...variant,
                  image: primaryMedia.public_url,
                  alt: heroAlt,
                }
              : variant
          )
        : baseVariants;

    return {
      id: row.id,
      slug,
      skuPrefix:
        typeof row.sku_prefix === "string" && row.sku_prefix.trim()
          ? row.sku_prefix.trim()
          : override.skuPrefix,
      name: row.name,
      tagline:
        typeof row.tagline === "string" && row.tagline.trim()
          ? row.tagline.trim()
          : override.tagline,
      shortDescription:
        typeof row.short_description === "string" && row.short_description.trim()
          ? row.short_description.trim()
          : override.shortDescription,
      fullDescription:
        typeof row.full_description === "string" && row.full_description.trim()
          ? row.full_description.trim()
          : override.fullDescription,
      highlights: dbHighlights ?? override.highlights,
      category:
        typeof row.category === "string" && row.category.trim()
          ? row.category.trim()
          : override.category,
      availabilityStatus: normalizeAvailabilityStatus(
        row.availability_status,
        override.availabilityStatus
      ),
      price,
      priceDisplay: formatInrPrice(price),
      heroImage,
      heroAlt,
      gallery,
      specifications: dbSpecs ?? override.specifications,
      features: dbFeatures ?? override.features,
      inTheBox: dbInTheBox ?? override.inTheBox,
      additionalInformation:
        typeof row.additional_information === "string"
          ? row.additional_information.trim()
          : override.additionalInformation,
      variants,
      interactiveExperienceKey: override.interactiveExperienceKey,
    };
  }

  const fallbackAlt = primaryMedia?.alt_text.trim() || `${row.name} by ITZU`;
  const skuPrefix =
    typeof row.sku_prefix === "string" && row.sku_prefix.trim()
      ? row.sku_prefix.trim()
      : `ITZ-${slug.slice(0, 3).toUpperCase() || "PRD"}`;
  const category =
    typeof row.category === "string" && row.category.trim()
      ? row.category.trim()
      : "ITZU Hardware";
  const tagline =
    typeof row.tagline === "string" && row.tagline.trim()
      ? row.tagline.trim()
      : "ITZU Hardware Edition";
  const shortDescription =
    typeof row.short_description === "string" && row.short_description.trim()
      ? row.short_description.trim()
      : `${row.name} — Connected to ITZU's live product catalogue.`;
  const fullDescription =
    typeof row.full_description === "string" ? row.full_description.trim() : "";
  const additionalInformation =
    typeof row.additional_information === "string"
      ? row.additional_information.trim()
      : "";

  const variants =
    dbVariants && dbVariants.length > 0
      ? dbVariants
      : [
          {
            id: "standard",
            name: "Standard Edition",
            shortName: "Standard",
            tone: "warm" as const,
            finishNote: `${row.name} standard studio finish`,
            swatchHex: "#17212B",
            image: primaryMedia?.public_url,
            alt: fallbackAlt,
          },
        ];

  return {
    id: row.id,
    slug,
    skuPrefix,
    name: row.name,
    tagline,
    shortDescription,
    fullDescription,
    highlights: dbHighlights ?? [],
    category,
    availabilityStatus: normalizeAvailabilityStatus(
      row.availability_status,
      "Available"
    ),
    price,
    priceDisplay: formatInrPrice(price),
    heroImage: primaryMedia?.public_url,
    heroAlt: fallbackAlt,
    gallery:
      sortedMedia.length > 0 ? buildGalleryFromMedia(row.name, sortedMedia) : [],
    specifications: dbSpecs ?? [
      { label: "Catalogue ID", value: row.id },
      { label: "Product Name", value: row.name },
      { label: "Listed Price", value: formatInrPrice(price) },
      { label: "Brand / Maker", value: "ITZU" },
    ],
    features: dbFeatures ?? [],
    inTheBox: dbInTheBox ?? [`${row.name} hardware unit`],
    additionalInformation,
    variants,
  };
}
