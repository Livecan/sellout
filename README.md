# Sellout

A small site for selling our things. Visitors browse items, filter by
category, see prices in EUR / GBP / USD / RWF, and contact us on WhatsApp. Items are managed at
`/admin`.

**Stack:** Next.js 16 (App Router, Cache Components) · shadcn/ui (Radix) · Tailwind · MongoDB Atlas ·
Cloudinary (photos) · open.er-api.com (exchange rates) · Vercel (hosting).

## 1. One-time setup (all free tiers)

1. **MongoDB Atlas**: create a free cluster, a database user, and allow network access
   (`0.0.0.0/0` is simplest, because Vercel has no fixed IP). Copy the connection string.
2. **Cloudinary**: sign up, then copy *Cloud name*, *API key* and *API secret* from the dashboard.
3. Copy `.env.example` to `.env.local` and fill in every value. Generate `SESSION_SECRET` with:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

## 2. Run locally

```
npm install
npm run dev
```

Open http://localhost:3000. Go to http://localhost:3000/admin, log in with `ADMIN_PASSWORD`,
create a few categories, then add items.

## 3. Deploy to Vercel with sellout.livecan.sk

1. Push this folder to a GitHub repository and import it in Vercel.
2. In *Project → Settings → Environment Variables* add the same variables as `.env.local`,
   with `NEXT_PUBLIC_SITE_URL=https://sellout.livecan.sk`.
3. In *Project → Settings → Domains* add `sellout.livecan.sk`. Vercel shows a `CNAME` record
   to create at your DNS provider for `livecan.sk`.

## How things work

| Topic | Details |
|---|---|
| Prices | Entered in EUR. Other currencies are converted with daily rates and rounded (GBP/USD to whole units, RWF to the nearest 100), shown with "≈". |
| Currency choice | Remembered in the visitor's browser. |
| Sold items | Hidden on the home page unless the visitor turns on "Show sold items". |
| Booking | Per item: tick "Booking required" and set a fee. The item page then shows the fee and a "Book via WhatsApp" button. Payment is arranged by you on WhatsApp. |
| Private items | Tick "Private" on an item to hide it from everyone except visitors who enter an access code (and you, when logged in). `/admin/access` shows the current 6-digit code with copy and WhatsApp buttons. A new code starts every hour; each code can be entered for 2 hours, and entering it unlocks private items in that browser for 2 hours. Codes are computed from `SESSION_SECRET`, so changing it invalidates every code and unlock. |
| Booked items | Shown with a "Booked" badge and an "Ask to be next in line" button. |
| Photos | Uploaded from `/admin` straight to Cloudinary (folder `sellout`). The first photo is the cover. Removing a photo or deleting an item also deletes it from Cloudinary. |
| Freshness | Admin edits show up immediately. Changes made by hand in MongoDB show up within about a minute. |

### Editing data by hand (Atlas / Compass)

Database `sellout`, collections:

- `items`: `{ title, description, price, bookingRequired, bookingFee, categories: ["kitchen"], images: [{ url, publicId }], availableFrom: Date, availableNote, status: "available" | "booked" | "sold", isPrivate, createdAt, updatedAt }`.
  The home page lists available items, then booked, then sold, each newest-`updatedAt` first.
  The app sets `updatedAt` on every save or status change; when editing by hand, set it yourself
  if you want the item to move up.
- `categories`: `{ slug, name, order }`. Items refer to categories by `slug`.
- `settings` (optional): pin an exchange rate by hand, e.g.
  `{ _id: "exchangeRates", overrides: { RWF: 1550 } }`. It takes effect within an hour.

### Changing the WhatsApp number or site name

Edit [src/lib/site-config.ts](src/lib/site-config.ts).
