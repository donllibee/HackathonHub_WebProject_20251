# Production brand assets

Master files: `branding/`. Only assets consumed by the product are copied here; Vite resolves imports/CSS URLs with its configured base. Browser icons live in `frontend/public/brand/`. Master artwork remains unchanged.

`brand-tokens.css` mirrors all declarations from `branding/tokens/brand-tokens.css`; only its explanatory header differs. Update the master first and synchronize this mirror when tokens change. `styles.css` imports this once; html carries `.hh-brand`, including native dialogs and future portals. Do not define duplicate `--hh-*` values in product styles.

Fonts derive from the kit's licensed originals, preserving every glyph and both OFL notices:

- `Inter-ui.ttf`: Inter, optical size fixed at 14, variable weight limited to 400–700 (512,920 bytes).
- `PlusJakartaSans-headings.ttf`: Plus Jakarta Sans, variable weight limited to 600–700 (141,364 bytes).

Generated using existing FontTools 4.69.1 `fontTools.varLib.instancer.instantiateVariableFont`: `{'opsz': 14, 'wght': (400, 700)}` for Inter and `{'wght': (600, 700)}` for Jakarta; save as TTF. No subsetting or renaming of font families. Preserve source provenance in `branding/fonts/README.md` and notices [Inter](inter-OFL.txt), [Plus Jakarta Sans](plusjakartasans-OFL.txt).

The existing tooling lacks the Brotli encoder required for WOFF2; no dependencies were installed. Use TTF with `font-display: swap` and system fallbacks. WOFF2 conversion and runtime transfer/rendering checks remain for BI Final. No preload: each family is requested when needed by rendered content.
