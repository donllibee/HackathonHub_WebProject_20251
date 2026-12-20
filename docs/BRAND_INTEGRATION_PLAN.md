# HackathonHub — Brand Identity Integration

2026-12-21 · `feature/brand-identity` · MODULAR HUB v1.0.

**BI INTEGRATION — COMPLETE BRAND IDENTITY APPLIED — FINAL VERIFICATION PENDING.**

## Scope and review

User-authorized BI Integration A–K; stop before BI Final. No tests/build/browser/DB, dependencies, backend/API/schema changes, commit/push/merge/deploy. Preserve existing local changes. Baseline: [implementation plan](IMPLEMENTATION_PLAN.md), [project specification](PROJECT_SPEC.md), [brand guidelines](../branding/brand-guidelines.md); current behavior in source supersedes historical module descriptions in PROJECT_SPEC. Existing T01–T08, Q13/Q14 and module Final gates stay open.

| Decision | Existing implementation / action |
| --- | --- |
| KEEP | Routes, sidebar expansion/mobile drawer/avatar/RBAC; auth and onboarding state/validation; task/calendar/status palettes; Saved four-column container grid; statistics/search/filter/sorting/pagination; dialogs and focus management |
| REPLACE | HH placeholders and plain navigation wordmarks → approved SVGs; auth gradients/code illustration → dark logo + existing key visual; profile ellipse → small modular graphic |
| REFINE | Global font pairing without changing product type sizes; shared controls/cards/empty states; neutral surfaces, minimal Discovery accent and navigation active cue |
| ADD | BrandLogo, shared AuthBrandPanel, opt-in branded full-page Loading and empty artwork, favicon links, self-hosted fonts/licenses, README banner |

## Asset mapping

Master kit stays in `branding/`; production receives only used files. SVG imports and CSS font URLs in `frontend/src/assets/brand/` are resolved by Vite; favicon files in `frontend/public/brand/` use `%BASE_URL%` in index.html. No absolute local paths, PWA, external fonts or new icon library.

| Master asset | Product consumer |
| --- | --- |
| logo/logo-primary.svg | Expanded sidebar, mobile header/drawer, onboarding, verification |
| logo/brand-mark.svg | Collapsed sidebar, onboarding accent, initial session loading |
| logo/logo-dark.svg | Login/register/recovery panel |
| key-visual/hero-dark.svg | Auth decorative artwork below copy; never behind logo/headline |
| graphic-elements/connected-nodes.svg | Selected list empty states and profile cover |
| icons/favicon.svg, favicon-32.png, apple-touch-icon.png | Browser identity, fallback and Apple touch icon |
| fonts/Inter.ttf, PlusJakartaSans.ttf and OFL notices | Self-hosted UI/headings; derivatives and reproduction details in frontend asset README |
| tokens/brand-tokens.css | Exact scoped token mirror imported once; `.hh-brand` on html covers body, portals and native dialogs |
| applications/github-readme-banner.png | Root README relative image; outside production bundle |

## Typography and tokens

Inter 400–700 for UI/body/buttons/inputs/tables/badges/dialog copy; Plus Jakarta Sans 600–700 for headings and selected statistics. Preserve existing product font sizes and line heights; no campaign 48–64px scale in workspaces. `font-display: swap`, system fallbacks, Vietnamese glyph coverage retained. No full font-weight range or external request. WOFF2 deferred: installed FontTools has no Brotli encoder; no packages installed.

Brand CSS is the only runtime definition of `--hh-*` values; Tailwind 4 `@theme inline` aliases those values with `hh-*` utilities and adopts body font. Do not override Tailwind color defaults: existing semantic/Calendar classes retain their colors. Brand Indigo/Deep/Light for primary/nav; Slate for neutrals; violet/cyan restricted to approved artwork. Shared controls use component radius, 44px minimum height and motion tokens. Existing input border-only focus, invalid styling and forced-color behavior retained.

## Component and page coverage

- Navbar: approved mark/lockup, opaque White, restrained borders, active cue beyond color; existing hover/focus expansion and mobile handlers unchanged. Mobile below 400px uses a mark to protect space for controls; header/drawer controls have 44px targets.
- AuthForm/RecoveryForm: shared brand panel, dark logo/tagline/key visual; mobile logo in form, hidden artwork; fields/actions/errors retain handlers and semantics. VerifyEmailChange receives a light logo.
- Onboarding: logo/mark and brand active progress colors; same four steps/required fields/progress/save/completion/navigation.
- Button/Input: token sizing/radius/motion, consistent primary/outline/ghost/destructive presentation; existing busy/disabled/validation behavior. No new button API needed for unused variants.
- EmptyState: optional compact connected-nodes artwork, default plain for small profile sections and administration. Existing text/CTA/filter-reset branches retained.
- Loading: branded mark only for full-page session guards; local loading remains plain status text.
- All product pages inherit heading/UI typography and neutral base. Discovery gets a short brand eyebrow; existing cards receive only token presentation. Saved/MyTasks/Teams/Calendar use selected empty artwork. Team detail/board, profiles/security and admin retain page structures, native table scrolling, badge palettes and dialog behavior. No large key visual in workspaces/admin.
- Shared Pagination stays left page metadata / right previous-next, border-top, wrapping, original sizes/handlers/page-size.

## Applied files and static review

Application files changed in this task:

- `frontend/index.html`, `frontend/src/styles.css`; selected files in `frontend/src/assets/brand/` and `frontend/public/brand/` (asset README includes source, derivatives and licenses).
- `frontend/src/components/`: new `BrandLogo.jsx`; `Navbar.jsx`, `Button.jsx`, `Input.jsx`, `EmptyState.jsx`, `Loading.jsx`, `ProtectedRoute.jsx`, `OnboardingGuard.jsx`.
- `frontend/src/features/auth/`: new `AuthBrandPanel.jsx`; `AuthForm.jsx`, `RecoveryForm.jsx`.
- `frontend/src/features/hackathons/`: `HackathonCard.jsx`, `Filters.jsx`, `HackathonForm.jsx`, `ListResults.jsx`. Remove redundant primary-button styling so shared brand colors apply consistently.
- `frontend/src/features/profile/profile.css`: replace only the cover decoration; existing responsive/focus rules retained.
- `frontend/src/pages/`: `Hackathons.jsx`, `HackathonDetail.jsx`, `Onboarding.jsx`, `VerifyEmailChange.jsx`, `Teams.jsx`, `TeamDetail.jsx`, `MyHackathons.jsx`, `MyTasks.jsx`, `Schedule.jsx`. Detail official-registration link reuses shared button styling; Team controls retain handlers. Saved/MyTasks change only empty artwork in this task.
- Root `README.md`, this plan, and `docs/PROGRESS.md`.

Pre-existing work preserved: `AdminManagementUI.jsx`, `AdminUsers.jsx`, `RegistrationsContext.jsx`, `SaveButton.jsx`, saved-workspace CSS/helper, earlier pagination/Saved edits in overlapping files, master `branding/` and historical PROGRESS entries. These are not newly implemented business changes in BI Integration.

Completed static inspection on 2026-12-21:

- Parsed 24 changed/new JSX files with the already-installed Rolldown parser and 3 CSS files with PostCSS; 120 relative source imports and CSS asset URLs resolve. Parsing only: no compilation, app execution, tests or build.
- Inspected 10 exact master copies (5 SVG artworks, 2 licenses, 3 browser icons), SVG viewBoxes, PNG 32/180px dimensions and both font axis ranges/Vietnamese glyph coverage. 101 unique scoped token declarations match the master; only mirror comment differs. Every copied artwork/font is consumed; license/provenance files intentionally accompany fonts.
- Compared business/state/handler code before the main render against HEAD for AuthForm, RecoveryForm, Onboarding, Navbar, Schedule, Teams, TeamDetail and HackathonDetail: unchanged. Reviewed changed JSX branches/props: presentation only. No diff in backend, API clients, AuthContext, calendar loader/aggregation, status mapping files, App routes, package manifest or lockfile. Existing input focus CSS remains unchanged.
- `git diff --check` completed without findings. No source blocker found; this is not runtime/visual/responsive/accessibility acceptance. Font assets total 654,284 bytes before HTTP compression; WOFF2 and actual loading/layout/transfer checks remain pending.

## Final verification checklist — NOT RUN

- [ ] Production build and asset/base-path resolution; no unused font/image requests or bundled kit/generator/PDF; font payload and cache behavior.
- [ ] Wide/small desktop, tablet/mobile: collapsed/expanded logo clear space, 160px lockup/24px mark minimum, no crop/overflow, navigation and avatar focus/keyboard/Escape.
- [ ] Login/register/forgot/reset/verify loading/error/success/invalid fields/password visibility and policy/session/redirect behavior; mobile form and Vietnamese accents, no clipping after font swap.
- [ ] Onboarding resume/all four steps/validation/conflict/privacy/save/completion/back/security links unchanged.
- [ ] Discovery/detail/Saved statistics and four-column grid/search/filter/sort/0–1–many-page boundaries/mutations; no extra Network requests.
- [ ] Teams/detail/Board/MyTasks/Calendar: all status/overdue palettes, Calendar accent/background/compact month/day/filter, task permissions/workflow/deadlines; no behavior or fetch regressions.
- [ ] Profiles/public privacy/admin profile/security; admin dashboard/hackathon dialog/user table responsive behavior.
- [ ] Loading/error/empty/filter-no-match stay distinct, artwork ignored by screen readers, CTA/reset/retry intact.
- [ ] Shared controls/cards/badges/tables/dialogs/pagination: long content, disabled/busy, clear focus/input-border/forced-colors, contrast, reduced motion; existing modal focus restore/Escape and RBAC/session isolation gates.

Static review and final file inventory are recorded with the completion checkpoint in [PROGRESS](PROGRESS.md). Runtime, visual, accessibility and deployment acceptance remain pending BI Final.
