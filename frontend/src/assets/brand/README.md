# Production Hackahub brand assets

The Hackahub theme replaces the previous HackathonHub palette and logo. The site keeps the existing two-bar logo lockup (mark and wordmark), self-hosted typography, and a white/zinc/electric-blue palette.

- Tokens: `brand-tokens.css` holds Hackahub colors, Bricolage Grotesque headings, Geist body, Geist Mono numerics, focus `#2F4BFF`, and zinc borders/surfaces. `product-tokens.css` uses `#09090B` for the dark hero header.
- Logo: `BrandLogo.jsx` renders the existing inline logo mark and wordmark (kept unchanged); `brand-mark.svg`, `logo-primary.svg`, and `logo-dark.svg` are matching static fallbacks. Browser icons live in `frontend/public/brand/` (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`).
- Typography: `fonts/hackahub-fonts.css` declares self-hosted WOFF2 subsets for Vietnamese, Latin Extended, and Latin: Bricolage Grotesque (600–700), Geist (400–600), and Geist Mono (400–500). Sources are Google Fonts under the SIL Open Font License; notices live beside the files (`bricolage-grotesque-OFL.txt`, `geist-OFL.txt`, `geist-mono-OFL.txt`).
- Motifs: `connected-nodes.svg` and `hero-dark.svg` use the Hackahub line/bar language and `#09090B` / `#2F4BFF` palette.
