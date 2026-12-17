# Brainstorm & Plan: SEO & LLM Discovery (`sitemap.xml`, `robots.txt`, `llms.txt`)

## 1. Brainstorm

### Goal
Create optimized `public/sitemap.xml`, `public/robots.txt`, and `public/llms.txt` (plus matching SEO/OpenGraph/structured-data metadata in `index.html`) so Vite copies them into `dist/` for production indexing by Google and AI search engines for **ScribeSync** (and common query variant **SyncScribe**).

### Constraints & Realities
- **Search ranking honesty**: `sitemap.xml`, `robots.txt`, and `llms.txt` enable clean crawling, canonicalization, and rich AI/search understanding, which are necessary foundations—actual #1 Google ranking also depends on domain authority, backlinks, Google Search Console submission, and live site uptime.
- **Canonical URL**: Default AWS Amplify Gen 3 production domain is `https://scribesync.amplify.app/` (if using a custom domain, URLs can be updated to match).
- **SPA Routing**: Currently `src/App.tsx` uses hash routing (`#/...`). `sitemap.xml` should only include canonical non-hash URLs (`https://scribesync.amplify.app/`) to avoid duplicate-content or fragment-ignored warnings in Google Search Console.
- **Public assets**: `public/scribesync-cover.svg` and `public/favicon.svg` already exist and can be referenced in OpenGraph/Twitter/JSON-LD metadata in `index.html`.

### Acceptance Criteria
1. `public/robots.txt` allows all crawlers, points `Sitemap:` to `https://scribesync.amplify.app/sitemap.xml`, and references `llms.txt`.
2. `public/sitemap.xml` is valid XML (`sitemaps.org/schemas/sitemap/0.9`) with the canonical production URL, `lastmod`, `changefreq`, and `priority`.
3. `public/llms.txt` follows the `llms.txt` standard (H1 title, concise summary, core features, architecture, live demo/views, official academic email & WCAG 2.2 AA details, and natural mention of both ScribeSync and SyncScribe).
4. `index.html` includes canonical `<link rel="canonical">`, meta description, OpenGraph/Twitter tags (using `/scribesync-cover.svg`), and `SoftwareApplication` JSON-LD structured data.
5. `npm run build` copies `sitemap.xml`, `robots.txt`, and `llms.txt` into `dist/`, and `npm run lint` + `npm test` pass.

## 2. Step-by-Step Plan

1. Create `public/robots.txt`.
2. Create `public/sitemap.xml`.
3. Create `public/llms.txt`.
4. Enhance `index.html` with canonical link, meta description, OpenGraph/Twitter tags, and `SoftwareApplication` JSON-LD.
5. Run `npm run lint`, `npm test`, and `npm run build`, and verify `dist/sitemap.xml`, `dist/robots.txt`, and `dist/llms.txt` exist.
6. Perform a review pass and report exact verification results.
