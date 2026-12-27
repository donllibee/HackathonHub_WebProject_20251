# Production Hackahub brand assets

The Hackahub UI uses GitHub's Primer light/dark color tokens (see `brand-tokens.css`) with the existing two-bar logo lockup, self-hosted typography, and `#0969da` / `#58a6ff` logo accents.

- Tokens: `brand-tokens.css` holds the verbatim GitHub Primer light/dark scales and semantic tokens, plus Bricolage Grotesque headings, Geist body, Geist Mono numerics, focus and radius roles. `product-tokens.css` maps `--hh-surface-hero` to the GitHub muted surface.
- Logo: `BrandLogo.jsx` renders the existing inline logo mark and wordmark (kept unchanged); `brand-mark.svg`, `logo-primary.svg`, and `logo-dark.svg` are matching static fallbacks. Browser icons live in `frontend/public/brand/` (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`).
- Typography: `fonts/hackahub-fonts.css` declares self-hosted WOFF2 subsets for Vietnamese, Latin Extended, and Latin: Bricolage Grotesque (600–700), Geist (400–600), and Geist Mono (400–500). Sources are Google Fonts under the SIL Open Font License; notices live beside the files (`bricolage-grotesque-OFL.txt`, `geist-OFL.txt`, `geist-mono-OFL.txt`).
- Motifs: `connected-nodes.svg` and `hero-dark.svg` use GitHub neutral/blue values (`#D1D9E0`, `#1f2328`, `#0969da`).
