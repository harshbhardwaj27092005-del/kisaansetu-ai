# KisanSetu (`KisaanSetu AI`)

> **From Harvest to Highest Value.**  
> Bilingual (`EN / हिंदी`) post-harvest decision co-pilot helping smallholder farmers decide **when to sell**, **where to sell for maximum net profit**, **whether to cold-store or sell immediately**, and **how to reach buyers** — built in a strict 10-phase verified engineering workflow for the **Adaptics – Open Innovation Hackathon**.

- **Live Deployed App:** [https://kisaansetu-ai.vercel.app](https://kisaansetu-ai.vercel.app)
- **GitHub Repository:** [https://github.com/harshbhardwaj27092005-del/kisaansetu-ai](https://github.com/harshbhardwaj27092005-del/kisaansetu-ai)

---

## Core Modules

| Module | Route | Real / Verified Integration & Honesty Guardrails |
| --- | --- | --- |
| **Main Farmer Dashboard** | `/` | Bilingual EN/Hindi overview, farmer profile editor (district, crop, village/block), role switching (`Farmer` / `Buyer` / `Storage Owner`), live Open-Meteo weather with `CACHED · STALE` offline fallback, expandable spoilage assumptions, Net Profit & Buyer Offers summaries. |
| **Smart Weather & Spoilage Predictor** | `/weather` | Live **Open-Meteo Forecast API** (`/api/weather`) temperature, humidity & 5-day rain/heat alerts paired with transparent crop spoilage & shelf-life **model estimates** (`±20%` uncertainty clearly shown). |
| **Smart Mandi Net-Profit Advisor** | `/mandi` | Ranks mandis using exact farmer net earnings: `Net Profit = Selling Revenue - Transport Cost - Handling Cost - Other Expenses`. Uses optional `DATA_GOV_AGMARKNET_API_KEY` server-side or clearly labelled `DEMO` reference rates with timestamps. |
| **Cold Storage Matcher** | `/storage` | Ranks cold storage facilities by distance, capacity & total storage cost (`₹/quintal/day`). Enforces **`Pending Provider Confirmation`** until confirmed by a Storage Provider; owner contact details stay locked until confirmed. |
| **Farmer–Buyer Marketplace & Manual Grading** | `/marketplace` | 30-second harvest lot form, **Manual Grade `A / B / C`** selection (no fake AI image recognition), raster image upload (`JPG/PNG/WebP`), FPO/Buyer bidding, Counter & Accept Offer workflows, honest `Unverified KYC` indicators, and downloadable Digital Deal Receipts (`.txt`). |
| **Voice Krishi Assistant** | `/assistant` | Browser **Web Speech API** (`hi-IN` & `en-IN`) + deterministic Hindi/Hinglish/English crop/quantity/price parser, editable speech transcript before submission, audio TTS reply, and direct Marketplace listing publish. |
| **Offline / Low-Network PWA Mode** | `/offline` | Installable PWA (`manifest.webmanifest`, `icon.svg`, `sw.js`), cached dashboard snapshot always marked `CACHED · STALE` with sync timestamp (never shown as `LIVE`), local Harvest Draft queue, and automatic/manual sync when internet returns. |
| **Authentication & RLS Security** | `/auth` | Supabase Auth (Email/Password + RLS-protected profiles) with instant 1-Click Hackathon Demo Mode fallback when Supabase environment variables are not configured. |

---

## Screenshots

| Farmer Dashboard (`हिंदी`) | Offline & PWA Sync (`हिंदी`) | Marketplace & Offers |
| --- | --- | --- |
| ![Farmer Dashboard Hindi](./docs/screenshots/phase9-full-qa.png) | ![Offline PWA Sync](./docs/screenshots/offline-sync-mobile.png) | ![Farmer Marketplace](./docs/screenshots/marketplace-qa.png) |

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, custom accessible SVG icon system, compact Green & White AgriTech UI (`4px` / `8px` corners)
- **Database & Security:** Supabase PostgreSQL + Row Level Security (`supabase/schema.sql`, `supabase/rls_verification.sql`), HTTP security headers (`next.config.ts`)
- **APIs & Web Platform:** Open-Meteo Forecast API, optional server-only `data.gov.in` Agmarknet API, Web Speech API, Service Worker PWA (`/sw.js`)

---

## Local Setup & Running

### 1. Prerequisites
- Node.js `>= 20` (tested on Node `v22+` / `v26`)
- npm

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables (Optional for Live Supabase / Agmarknet)
Copy `.env.example` to `.env.local`:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
# Optional server-only keys (never prefix with NEXT_PUBLIC_)
# SUPABASE_SERVICE_ROLE_KEY=
# DATA_GOV_AGMARKNET_API_KEY=
```
> **Note:** KisanSetu runs out-of-the-box without Supabase env vars using **1-Click Instant Demo Mode** while keeping Open-Meteo live weather active.

### 4. Apply Supabase Schema & RLS (If using Supabase)
Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor, then run [`supabase/rls_verification.sql`](./supabase/rls_verification.sql) to confirm RLS is enabled on all 7 tables (`profiles`, `crop_listings`, `buyer_offers`, `cold_storages`, `storage_bookings`, `cold_storage_contacts`, `deal_records`) and privilege-escalation protections hold.

### 5. Run Development Server, Tests, Typecheck & Build
```bash
# Run all 7 unit & security regression suites
npm test

# TypeScript strict check
npm run typecheck

# Production build
npm run build

# Start development server
npm run dev
```
Open `http://localhost:3000`.

---

## API Endpoints

- `GET /api/health` — Service & PWA readiness status
- `GET /api/weather?district=Jaipur` — Live Open-Meteo forecast & agricultural weather alerts
- `GET /api/mandi?district=Jaipur&crop=Tomato` — Live Agmarknet rates (when server key is configured) or clearly labelled `DEMO` reference dataset
- `POST /api/auth/validate` — Server-side sanitization and validation for sign-up/sign-in payloads

---

## Engineering Honesty & Security Principles

- **No fabricated live data:** Cached offline weather/mandi snapshots show `CACHED · STALE` + exact sync timestamps; sample mandi/storage/marketplace entries are clearly labelled `DEMO`.
- **Transparent spoilage uncertainty:** Spoilage risk and safe shelf-life display model assumptions and `±20%` estimation variance.
- **Confirmed storage bookings only:** Reservations remain `Pending Provider Confirmation` and owner phone numbers remain hidden until confirmed by the storage owner.
- **Hardened uploads & headers:** Crop photo uploads accept raster images only (`JPG`, `PNG`, `WebP`); SVG/script data URIs are stripped. HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) are enabled in `next.config.ts`.

---

## Hackathon & Author

- **Built by:** Harsh Bhardwaj (B.Tech CSE, Poornima College of Engineering, Jaipur)
- **Hackathon:** Adaptics – Open Innovation Hackathon (Makers Need More / `@mnm`)
- **Progress Tracking:** See [`DEVELOPMENT_PROGRESS.md`](./DEVELOPMENT_PROGRESS.md)
