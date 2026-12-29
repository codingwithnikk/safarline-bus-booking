# SafarLine — Full-Stack Tour Bus Booking App

A full-stack tour bus reservation platform featuring an **airplane-style interactive bus seating layout**, an **Admin Fleet Portal**, **printable QR boarding passes**, and a **pluggable Payment Page API adapter** ready for live gateways.

## Features

- **Interactive Bus Seat Map** (`src/components/BusSeatMap.jsx` + `src/shared/seatLayout.js`)
  - Realistic top-down coach chassis with windshield, mirrors, driver cabin steering wheel, entry door, row numbers, aisle, and rear engine wall.
  - Supports **2+2 Executive Seater**, **2+1 Luxury Pushback**, **Dual-Deck AC Sleeper (Lower + Upper Deck tabs)**, and **1+2 Mini Coach / Traveller**.
  - Accepts **any custom exact seat capacity (8–64)** with live preview in the Admin modal.
  - Color-coded states: Available, Selected, Booked, Temporarily Held (auto-expires), and Admin-Blocked.
- **Full Admin Portal** (`/admin`)
  - Default demo login: `admin@safarline.com` / `Admin@123` (override via `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
  - Add, edit, pause, or delete buses with route, timings, pickup/drop points, exact seat capacity, base price, window surcharge, upper-deck discount, and amenities.
  - Inspect passenger manifest directly on the seat map and click empty seats to block/unblock maintenance seats.
  - Search/filter bookings, confirm or cancel reservations (auto-releasing seats), and export passenger CSV.
- **Pluggable Payment Gateway** (`server/paymentGateway.js`)
  - Works immediately in **Sandbox Mode** (built-in test checkout simulating UPI, Card, Netbanking, Success, Failed, and Cancel).
  - Switch to **Custom Payment Page API** right inside **Admin → Payment Gateway** (or via `.env` variables) to connect any hosted checkout REST API with JSON payload templating, configurable auth headers, dot-path URL extraction, and HMAC-SHA256 webhook verification.
  - Includes a built-in **Webhook Simulator & Logs** tab for testing callbacks.
- **E-Tickets & PNR Lookup** (`/tickets`)
  - Printable boarding pass with deterministic SVG QR code. Try sample PNR `SF84219`.

## Run Locally

```bash
npm install
npm run build
npm start
# Open http://localhost:3001
```

For frontend hot-reload during development, run `npm run server` and `npm run dev` in two terminals (Vite proxies `/api` to port `3001`).

## Connect Your Payment Page API

1. Open **Admin → Payment Gateway**.
2. Switch **Active Gateway Mode** to **Live — Custom Payment Page API**.
3. Enter your **Payment Page API Endpoint URL**, **API Key**, and optional **Webhook HMAC Secret**.
4. Adjust the **JSON Payload Template** and **Response Checkout URL Path** (e.g. `payment_url` or `data.checkout_url`) to match your provider.
5. Configure your provider to send payment status callbacks to `<YOUR_DOMAIN>/api/payments/webhook`.

For production deployments, prefer setting secrets via environment variables (`PAYMENT_MODE`, `PAYMENT_API_URL`, `PAYMENT_API_KEY`, `PAYMENT_WEBHOOK_SECRET`) — see `.env.example`.

## Free Hosting Options

### Option 1: Render (Free Tier Blueprint — Recommended)
1. Push this folder to a GitHub repository.
2. Go to [render.com](https://render.com) → **New → Blueprint** and select your repo.
3. Render automatically reads `render.yaml`, builds the app, starts Node, and gives you a free HTTPS URL.

### Option 2: Railway / Koyeb / Fly.io
- **Railway**: Connect your GitHub repo (`railway.json` is preconfigured).
- **Koyeb / Fly.io**: Deploy directly using the included multi-stage `Dockerfile`.

> **Note on storage:** Out of the box, SafarLine persists data cleanly to `data/db.json` with atomic writes and zero native database dependencies so it runs anywhere for free testing. On ephemeral free tiers that reset disk on restart, attach a small persistent volume mounted at `/app/data` (or swap `server/db.js` to Postgres/Supabase).
