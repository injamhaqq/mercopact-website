# MERCOPACT: Static Production Website

A static, GitHub-Pages-ready corporate website for **MERCOPACT**.

## Structure

- `index.html`: corporate homepage
- `buyer-development.html`: Buyer Development Brief
- `international-markets.html`: international buyer development
- `bangladesh-market-entry.html`: legacy redirect to international market development
- `industries.html`: industry focus
- `how-we-work.html`: operating process
- `about.html`: company positioning and principles
- `contact.html`: corporate enquiry page
- `buyer-growth.html`: legacy campaign redirect to contact
- `privacy.html`, `terms.html`, `404.html`: legal and error pages
- `assets/css/`: design system and responsive styles
- `assets/js/`: navigation, reveal motion and static-form behavior
- `assets/images/logo/`: approved Pact vectors and web icons
- `favicon.svg`, `favicon.ico`, `site.webmanifest`, `robots.txt`, `sitemap.xml`, `CNAME`
- `IMAGE-CREDITS.md`: photography source record
- `QA-REPORT.md`, `qa-static.json`, `qa-browser.json`: verification summary and raw QA outputs

## Preview locally

From the project folder, run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`.

## GitHub Pages deployment

1. Create a GitHub repository and copy the **contents** of this folder into the repository root.
2. Commit and push.
3. In **GitHub → Settings → Pages**, deploy from the branch containing these files (normally `main`) and select `/ (root)`.
4. GitHub Pages will detect the included `CNAME` file for `mercopact.com`.
5. In your DNS provider, follow GitHub’s current custom-domain instructions for the apex domain and/or `www`.
6. In GitHub Pages settings, enable **Enforce HTTPS** after DNS is valid.

## Verification

Run `node scripts/verify-trust-pages.js` for structural, link, metadata and offer checks. The GitHub browser workflow checks sitemap routes, the error page and the older India example from 320 to 1920 CSS pixels. It also checks the register, navigation and enquiry journeys. The renderer blocks external requests during tests.

## Custom domain

`CNAME` currently contains:

```text
mercopact.com
```

No rebuild is required when deploying the supplied files.

## Contact-form setup

The shared enquiry builder lives on Contact. Pricing and service links preselect the offer there. The builder creates email and WhatsApp drafts locally. Visitors can open a draft or copy it and send it themselves. Email, WhatsApp and booking links also work without JavaScript. GitHub Pages serves static files, so direct form delivery requires a separately configured receiver with tested receipt and error handling. No analytics script is installed.

## Replacing photography

The homepage photo is served as a local WebP. When replacing it, use a relevant manufacturing or trade photograph and preserve the photographer, original source and license in `IMAGE-CREDITS.md`. Keep illustrative photography separate from claims about real clients or buyers.

## MERCOPACT brand on the web

- The promise is **Across Markets. With Confidence.** MERCOPACT serves international B2B teams seeking buyers, distributors or channel partners. Fixed-fee export projects cover products. Service and technology projects receive individual scopes.
- Confidence means a traceable reason for choosing an account, client approval before contact, and a buyer register the client can continue using.
- Use the approved Pact SVG lockup with Midnight lettering on white and white lettering on Midnight. Both versions use the same Azure symbol. The tab and app icons use the standalone Pact emblem. The Organization logo uses the PNG with Midnight lettering.
- Midnight `#0B1933` is the main text and dark background colour. White `#FFFFFF` is the main light surface. Azure `#3D76ED` appears in the symbol, selected accents and focus indicators. Use the stronger link tone for text on light surfaces. The palette lives in `assets/css/styles.css` and the shared brand layout in `assets/css/mercopact-brand.css`.
- Use the local Manrope face for UI and reading text and Georgia for editorial headings. Keep photography about manufacturing or trade and maintain its attribution. Approved social artwork lives in `assets/images/og`.
- Before shipping, check the wordmark, favicon and share card. Verify page hierarchy, keyboard navigation, contrast and the route from a public evidence example to a written scope. Only publish supportable claims, current commercial terms and permissioned customer proof.

## Release checklist

- Confirm that each offer states the intended customer, deliverables, timeframe, price and next step.
- Read the main pages in order as a buyer. Check that the research, sample register, Pricing, written scope request and founder identity agree.
- Verify the named contact destinations and the enquiry draft on mobile and desktop.
- Keep public claims tied to evidence or client-approved proof. Match commercial terms to the signed scope template before changing commitments.
- Run the static and browser checks, then verify the live custom domain and share assets after deployment.

## Sales systems release

The sales system pages describe a scoped implementation service. The browser demonstration at /demo/ uses fixed fictional scenarios and makes no calls to an inbox, CRM or AI API. Client implementations require a separate agreed scope, compatible tools and authorised access.

Implementation is USD 3,000 once. Optional support is USD 999 per month. Keep the existing buyer development fees and terms separate. The enquiry page prepares email and WhatsApp drafts and never transmits them itself.

Use the approved Pact vectors, Midnight #0B1933, Azure #3D76ED and white. New section styles are scoped in assets/css/sales-system.css. Keep all legacy routes and researched source links.
