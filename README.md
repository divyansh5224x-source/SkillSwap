# SkillSwap — Peer Skill Exchange (Roll No: 2601040009)

A responsive web app where students teach what they know, learn what they need, and pay each other in time credits instead of money. Built with React, TypeScript, Vite, and Tailwind CSS — all data persists in browser `localStorage` under the versioned key `skillswap:v1`.

## Features Completed

- **Marketplace (P0/P1)**
  - `Roll No: 2601040009` visible in the header and hero banner
  - 13 seeded offers (`O01`–`O13`) with case-insensitive search (title or mentor), category & level filters, and sort (rating high-to-low, cost low-to-high, cost high-to-low)
  - Unrated offers show `New` and sort after rated offers
  - `Your offer` and `Fully Booked` labels with booking disabled and clear explanations
  - Dedicated inline **Book a Session** section plus Offer Detail dialog
- **Credit Wallet & Integrity (P0/P2)**
  - Derived balance (`10 + sum(ledger entries)`), never stored separately
  - Transaction ledger (`booking`, `refund`, `earning`) with signed amounts and dates
  - Credit conservation invariant enforced: `sum(balances) + held + pool = 10 × members`
  - **CSV ledger export** (P2)
- **Booking & Validation (P0/P1)**
  - Exact 6-rule check order with exact PRD messages
  - Double-click booking guard & unique `SS-YYYYMMDD-XXXX` booking IDs
  - Copy booking ID button
- **My Sessions (P0)**
  - Status badges (`Booked`, `Completed`, `Cancelled`)
  - Cancel with live refund preview (`>= 2h`: 100%, `< 2h`: 50% rounded down; 0-credit refund still logged)
  - One-time 1–5 star rating for completed sessions (updates average immediately)
- **Mentor Desk (P0)**
  - Create offers with field-level validation (title, category, level, duration, cost 1–5, future non-overlapping slots within 7 days)
  - Bookings sorted by start time; completion allowed only after start time
- **Extras & Design**
  - Sunset Coral / Amber / Emerald / Obsidian palette with **Dark / Light Mode** toggle
  - 3D perspective tilt cards with specular glare, orbiting ring, shimmer buttons, and ambient orbs (`prefers-reduced-motion` supported)
  - **Top Mentors Leaderboard** & **Recommended For You** strip
  - `⌘K` / `Ctrl+K` quick search shortcut
  - Multi-tab `storage` event sync, 30s clock refresh, and corrupt-storage recovery

## Run Locally

```bash
npm install
npm run dev
```

## Build & Test

```bash
npm test
npm run typecheck
npm run build
```

## Deployment (Vercel)

Import the repository into Vercel (or run `npx vercel`). Vite is auto-detected with build command `npm run build` and output directory `dist`.

## AI Tools Used

- Built and iterated with Google Antigravity (AI coding assistant).

## Known Issues

- All data is stored client-side in `localStorage` (`skillswap:v1`) as intended for the demo; use **Reset demo** in the header to restore fresh relative slot times before presenting.
