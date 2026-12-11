# Shopify Lead Engine

An open-source lead engine for Shopify freelancers and small agencies.

It finds Shopify stores in a niche and country, scans them for conversion (CRO) problems, scores them, and drafts short, personal outreach messages that point to a real issue on the store. Then it tracks every lead through a sales pipeline.

Built by a freelance Shopify developer to replace spreadsheets and copy-pasted cold messages.

## Screenshots

| Dashboard | Leads |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Leads](docs/screenshots/leads.jpg) |
| **CRO audits** | **Outreach queue** |
| ![CRO audits](docs/screenshots/audits.jpg) | ![Outreach queue](docs/screenshots/outreach.jpg) |

Store names in the screenshots are made up.

## What it does

- **Discovery**: finds Shopify stores by niche and country using Google results (Serper.dev), or checks a list of URLs you paste.
- **Niche Hunter and Auto Hunt**: precise sub-niche searches that keep only real local stores with enough products and a way to contact them.
- **Store scanner**: reads the homepage, product pages, `products.json` and the sitemap, then scores the store out of 100 on things like trust signals, product page quality, speed hints and checkout friction.
- **AI outreach drafts**: writes a short WhatsApp or email message built around the store's biggest visible problem, plus 3-day, 7-day and final follow-ups. Messages are drafts. Nothing is ever sent automatically.
- **Pipeline and campaigns**: kanban pipeline, activity history, campaigns, an outreach queue, and API usage tracking.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Prisma · PostgreSQL (Neon) · Groq (Llama 3.1) · Serper.dev

## Setup

1. Clone and install:
   ```bash
   git clone https://github.com/onnise/shopify-lead-engine.git
   cd shopify-lead-engine
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL` and `DIRECT_URL`: a free Postgres database from [Neon](https://neon.tech)
   - `GROQ_API_KEY`: free at [console.groq.com](https://console.groq.com/keys)
   - `SERPER_API_KEY`: 2,500 free searches at [serper.dev](https://serper.dev)
   - `NEXT_PUBLIC_SENDER_NAME`, `NEXT_PUBLIC_SENDER_LOCATION`, `NEXT_PUBLIC_DEFAULT_COUNTRY`: your name, where you are, and the market you prospect in
3. Create the tables and run:
   ```bash
   npm run db:push
   npm run dev
   ```
4. Open http://localhost:3000

Deploys as-is to Vercel with a Neon database.

## Markets

Lebanon has the most detailed local rules built in: phone number formats, Arabic search queries, city names and local store signals. Other countries in `lib/categories.ts` work with general rules. To add strong support for your market, add an entry to `COUNTRY_CONFIG` and `COUNTRY_HARD_SIGNALS` in `lib/discovery/niche-hunter.ts` and `COUNTRY_SEARCH_CONFIG` in `lib/discovery/search.ts`. Pull requests for new markets are very welcome.

## Use it responsibly

This tool only reads public pages and drafts messages. You decide who to contact and you send every message yourself. Follow the cold outreach rules where you and the store are (for example CAN-SPAM, GDPR and WhatsApp's business messaging policy), keep messages personal and few, and stop when someone asks you to.

## Contributing

Issues and pull requests are welcome, especially new market configs, better scanner checks and translations.

## License

[MIT](LICENSE)
