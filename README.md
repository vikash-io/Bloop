# Bloop

**BLOOP** — Consumer technology and companion hardware interactive digital showroom, featuring **Product 01: GOOFY** (pre-production concept).

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components)
- **Language:** TypeScript + React 19
- **Styling:** Tailwind CSS v4
- **Motion:** Framer Motion (`MotionConfig reducedMotion="user"`)

## Routes

- `/` — Animated session-gated companion intro (`BloopIntroOverlay`) + BLOOP interactive digital showroom (`BloopShowroomHome`)
- `/products` — BLOOP product catalogue & future hardware pipeline
- `/products/goofy` — Interactive GOOFY experience (animated expressions, Bluetooth music controls, Wi-Fi photo frame slideshow, everyday essentials, multi-angle gallery, finish selector)
- `/shop` — Company-wide storefront with category and finish tone filters
- `/about` — Company story, philosophy, and design direction
- `/support` — Filterable FAQs, hardware setup guides, and validated contact form
- `/cart` — Shared persistent cart (`localStorage`) with honest pre-production checkout notice

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Verification Scripts

```bash
npx next typegen && npx tsc --noEmit
npm run lint
npm run build
```
