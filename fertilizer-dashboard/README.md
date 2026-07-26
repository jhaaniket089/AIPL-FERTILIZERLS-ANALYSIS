# Fertilizer Market Dashboard — Company Edition

A full-stack website for tracking fertilizer prices, demand, and import/export
shipments, built **entirely around data you feed in yourself** — no live
internet feed, no scraping, no paid data subscription required to run it.

Two kinds of data are kept clearly separate everywhere in the UI:
- **COMPANY** — your own purchase orders, sale contracts, internal records
- **MARKET_REFERENCE** — numbers you typed in yourself from a bulletin/report
  you found online (Argus, FAI, ICIS, a newspaper, etc.)

Nothing is invented or auto-fetched. If a chart is empty, it's because no data
has been entered for that fertilizer/country yet — that's intentional.

---

## 1. What's inside

```
fertilizer-dashboard/
  backend/
    server.js              Express server (API + serves the website)
    db/
      schema.sql            The database structure (SQL)
      index.js               Opens/creates the database file
      seed.js                 Fills in fertilizer names, grades, countries, starter FX rates (NO price data)
    routes/
      meta.js       -> fertilizers, grades, countries, companies, ports
      prices.js     -> add/list price history entries
      trade.js      -> add/list import/export shipment records
      upload.js     -> Excel (.xlsx) bulk import
      fx.js         -> currency conversion rates (you update these manually)
    public/
      index.html    -> the dashboard (charts, tables, country/currency selectors)
      admin.html    -> the data-entry screen (forms + Excel upload)
      app.js / admin.js / style.css
  sample-data/
    price_upload_template.xlsx   -> example file for the bulk importer
  README.md   (this file)
```

## 2. Requirements

- [Node.js](https://nodejs.org) version 18 or newer (you have v22 tested working)
- No other installs needed — the database (SQLite) is a single file, nothing
  to configure.

## 3. Run it on your computer (5 minutes)

```bash
cd fertilizer-dashboard/backend
npm install        # installs Express, SQLite driver, Excel parser, etc.
npm run seed        # creates the database file and fills in fertilizer/country names
npm start           # starts the website
```

Then open **http://localhost:4000** in your browser — that's the dashboard.
Open **http://localhost:4000/admin.html** to add data.

Stop the server any time with `Ctrl+C`. Your data stays saved in
`backend/db/fertilizer.db` between restarts.

## 4. How to add your data

You have three ways in, all feeding the same database:

### A. One entry at a time (Admin page, section 1)
Fill in the form: fertilizer, grade, country, date, price, currency, volume,
and whether it's `COMPANY` or `MARKET_REFERENCE` data. Click **Add Price
Entry**. It shows up on the dashboard immediately.

### B. Bulk import from Excel (Admin page, section 2)
Open `sample-data/price_upload_template.xlsx` for the exact column layout,
or use this table:

| Column | Required | Example | Notes |
|---|---|---|---|
| `fertilizer_code` | yes | `MOP` | Must match a code below |
| `grade_name` | no | `Standard Grade` | Left blank = no sub-grade |
| `country_iso` | yes | `IN` | 2-letter code |
| `entry_date` | yes | `2026-06-01` | YYYY-MM-DD |
| `price` | yes | `17400` | Number only |
| `currency` | no | `INR` | INR / USD / EUR (default INR) |
| `unit` | no | `MT` | default MT (metric ton) |
| `volume_tons` | no | `3000` | Tender/shipment quantity |
| `source_type` | yes | `COMPANY` | `COMPANY` or `MARKET_REFERENCE` |
| `source_name` | no | `Our PO #101` | Free text |
| `company_name` | no | `Acme Traders` | Auto-created if new |
| `port_name` | no | `Kandla` | Auto-created if new |
| `notes` | no | | Free text |

Fertilizer codes already set up: `MOP`, `SOP`, `DAP`, `UREA`, `NPK`, `SSP`,
`PHOSPHORIC_ACID`, `SULPHUR`. Countries: `IN`, `CN`, `RU`, `JO`, `MA`, `BY`,
`IL`, `SA`, `OM`, `CA`, `US`, `QA`, `EG` — add more from Admin section 5, or
directly in SQL (see below).

Upload the file on the Admin page — it tells you exactly how many rows were
inserted and lists the row number + reason for any it skipped.

### C. Directly in SQL
If you're comfortable with SQL, open `backend/db/fertilizer.db` with any
SQLite tool (e.g. [DB Browser for SQLite](https://sqlitebrowser.org/), free)
and insert rows straight into the `price_entries` or `trade_shipments`
tables — the column meanings are documented as comments in
`backend/db/schema.sql`.

## 5. Scanned PDF reports (OCR)

Your PDFs are image-scans, so this project does **not** try to auto-read
them — that needs a proper OCR step first (Tesseract, AWS Textract, Google
Document AI, etc.) which is a separate, non-trivial pipeline to get accurate
on a specific report layout. The realistic workflow right now:

1. Open the PDF, read the numbers you need
2. Type them into the Admin form, or add a row to an Excel file and bulk
   upload it, tagged `MARKET_REFERENCE` with `source_name` = the report name

If you want, I can build and test a real OCR extraction step with you next —
upload one actual sample scanned PDF in the chat and I'll run OCR on it here
so you can see genuine extracted text before we wire it into this app.

## 6. Currency switching

The dashboard's currency dropdown (₹ / $ / €) converts every price using the
rates in the `fx_rates` table. There is **no live FX feed** wired in on
purpose — update the rate yourself from Admin section 4 whenever you want
(e.g. weekly, from RBI's published rate or your bank). Until you update it,
it uses the starting rates set in `db/seed.js`.

## 7. Countries section

Each price entry and shipment is tied to a country. Add a new country from
Admin section 5, then select it from the Dashboard's Country dropdown to see
only that country's data.

## 8. Import/export shipment section

Admin section 3 records one shipment: direction (import/export), buyer
company, seller company, origin port, destination port, quantity in tons,
and price. Buyer/seller/port names you type in are created automatically if
they don't exist yet — no need to pre-register them.

This is the same kind of data that paid platforms like Volza, Seair, and
Cybex sell (buyer/seller/port-level shipment records) — since that data is
licensed/commercial, feed in the ones from your own shipments or from any
report you have rights to use.

## 9. Deploying so it's reachable outside your computer

Right now this only runs on your own machine at `localhost:4000`. To make it
a real website your team can reach:

1. **Simplest**: deploy the `backend/` folder as-is to
   [Render](https://render.com) or [Railway](https://railway.app) (both have
   free tiers) — they run `npm install && npm start` automatically. Add a
   persistent disk (Render: "Disks" tab) mounted at `backend/db/` so your
   SQLite file survives restarts.
2. **More scalable**: swap SQLite for a hosted Postgres database (e.g.
   [Supabase](https://supabase.com) or [Neon](https://neon.tech), free tiers
   available) if you expect many simultaneous users — this needs changing
   `db/index.js` and the SQL syntax slightly (I can do this with you when
   you're ready).
3. Put a login/password on `/admin.html` before deploying publicly, so
   strangers can't add or delete your data — right now anyone who can reach
   the site can use the Admin page. Ask me and I'll add basic auth.

## 10. What this does NOT do (by design, for now)

- No automatic internet scraping of prices — real fertilizer price data is
  sold by subscription (Argus, ICIS, Profercy, Green Markets) and licensed
  EXIM data (Volza, Seair, Cybex) — wiring those in means paying for and
  connecting their APIs, which I can help with once you have an account.
- No automatic OCR of scanned PDFs yet — see section 5.
- No live currency feed — see section 6.
- No user accounts/login yet — anyone with the URL can add data via Admin.

## 11. Next steps I can help with

- Add login/password protection to the Admin page
- Add OCR extraction for your actual PDF reports (send me one to test)
- Switch the database to Postgres for a multi-user production deployment
- Add more chart views (e.g. side-by-side fertilizer comparison, % change
  over custom date ranges)
- Wire in a real paid data source once you have API access to one
