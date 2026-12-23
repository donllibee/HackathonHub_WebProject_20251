# Global UI/UX consistency audit

Date: 2026-12-23. Branch: `feature/feature-refinement`, HEAD `b35dc0e`, including the existing uncommitted redesign/refinement changes. **Source audit delivered; full visual/responsive verification remains incomplete.** This report does not authorize implementation or close existing project gates.

## Executive summary

The application has a recognizable common foundation: indigo branding, Inter body text, Plus Jakarta Sans headings, one main shell, shared Button/Input, shared pagination, and accessible task/admin native dialogs. The main problem is uneven adoption: feature CSS and inline page markup independently specify controls, focus, headings, panels and feedback. A new framework or full redesign is unnecessary.

Coverage: **20 routed page components, 22 route views, 16 component families** inspected at source level. **9 distinct route pages** were partially inspected visually in the live local application; Privacy was additionally inspected as a Profile substate. Nine representative new screenshots were saved. No full page/state matrix or exact four-viewport verification was completed.

Register totals: **18 grouped issues: CRITICAL 0, HIGH 3, MEDIUM 9, LOW 6**. These are source-confirmed inconsistencies or implementation gaps, with runtime consequences qualified individually. Zero CRITICAL findings does not imply inaccessible or untested pages have passed. Three priorities are mobile drawer focus, join-dialog focus containment/restoration, and an independent focus indicator for invalid text controls.

TeamDetail has the greatest concentration of independently styled forms/actions/status presentation. Global focus CSS has the widest accessibility impact. Discovery's stylesheet also owns unrelated Security styles. Saved/Profile/Discovery are coherent internally but diverge in navigation, panel treatment and action treatment. This is a source-based concentration assessment, not a scored ranking of all rendered pages.

## Method and evidence

- Read AGENTS, current PROGRESS checkpoint, IMPLEMENTATION_PLAN and HANDOVER selectively. Reused [previous UX review](../final-review/03_USER_JOURNEY_UX_REVIEW.md), [refinement report](../../FEATURE_REFINEMENT_REPORT.md), [redesign report](../../UI_UX_REDESIGN_REPORT.md). Historical findings were checked against current source; obsolete TODOs were not mistaken for missing features.
- Enumerated App routes/imports first; inspected the common shell, tokens and primitives, then the feature CSS and page render branches. Did not inspect unrelated backend implementation or read real `.env`/credentials.
- Existing local services were already listening on 5173 and 5000. Reused the running application; did not restart the backend/scheduler or run seed/install/mutation commands.
- Native UI exposed the existing signed-in local member session. Live AX observations included Discovery and MyTasks; correct rendered screenshots were obtained through VS Code's integrated browser. Browser access host returned unavailable. Some native screenshots initially showed unrelated foreground windows; those are excluded from evidence and visual counts.
- Navigation/capture later encountered repeated `user input was detected in this window`; re-observation confirmed the prior Detail page. Stopped UI input to avoid contention. Login navigation was not completed and is not counted.
- Evidence levels: **S** current source; **V** newly viewed rendered region; **H** prior report/image. A screenshot confirms its visible region only. Source-derived dimensions are not browser measurements.

## UI inventory: routes, roles, components and styles

Paths below are relative to `frontend/src/`. All routes except Onboarding inherit `layouts/MainLayout.jsx`: 64px desktop rail at `md`, `max-w-6xl` main/footer, horizontal padding20px, vertical32px then48px at `sm`. Auth pages also inherit this shell.

| Route view | Page component in `pages/` | Access / relevant variants | Main UI and styling sources | Evidence this audit |
| --- | --- | --- | --- | --- |
| `/` | Hackathons | Guest/member/admin; completion guard | Filters, HackathonCard, ListResults, SaveButton; `features/hackathons/discovery.css` | S,V |
| `/hackathons/:id` | HackathonDetail | Public read; signed-in recruitment/membership actions | DetailSections, SaveButton, ProfileLink, public-team cards; `hackathonDetail.css`; discovery CSS eagerly loaded through App's Hackathons import | S,V; Codegeist region |
| `/login` | Login | Public | AuthForm, PasswordField, AuthBrandPanel, Button/Input; global CSS | S |
| `/register` | Register | Public | AuthForm registration variant, PasswordRequirements/Strength | S |
| `/forgot-password` | ForgotPassword | Public | RecoveryForm, AuthBrandPanel; global CSS | S |
| `/reset-password` | ResetPassword | Public, token-dependent | RecoveryForm reset/invalid-link variants | S |
| `/verify-email-change` | VerifyEmailChange | Token and session-dependent | BrandLogo, ErrorMessage, Button; narrow Tailwind panel | S |
| `/onboarding` | Onboarding | Signed-in; completion-dependent | ProfileFields, PrivacyControls, Avatar, BrandLogo; standalone container and profile CSS | S |
| `/account/security` | AccountSecurity | Signed-in incl. incomplete profile | AccountSecuritySections, password/email editors, LogoutAll; **Security selectors in `discovery.css`** | S,V |
| `/admin/dashboard` | AdminDashboard | Admin + completion guard | AdminProfileOverview/DashboardStatistics; Tailwind + profile CSS | S |
| `/admin/hackathons` | AdminHackathons | Admin + completion guard | Filters admin variant, editor/native dialog, table, ListResults/pagination | S |
| `/admin/users` | AdminUsers | Admin + completion guard | Avatar, Input, table, ManagementPagination | S |
| `/profile` | Profile | Signed-in; owner member/admin variants | ProfileHeader/Portfolio/Statistics/Fields, PrivacyForm; `features/profile/profile.css` | S,V overview + privacy |
| `/profile/preview` | PublicProfile `preview` | Signed-in owner preview | ProfileUI, shared statistics/activity/EmptyState | S |
| `/users/:userId` | PublicProfile | **Signed-in**, privacy-dependent; name is not Guest access | ProfileUI, taskStatusMeta, mutual-team/activity lists | S |
| `/teams` | Teams | Signed-in | Inline create form/combobox, join div-dialog, own-team cards; Tailwind | S,V |
| `/teams/:id` | TeamDetail | Membership; Leader/assignee/member branches | Inline member/recruitment/invite/editor/board UI; taskStatusMeta, Button/Input | S,V Leader region |
| `/teams/:id/board` | TeamDetail `board` | Same membership; compatibility view | Same page; board mode/return behavior | S; not separately visually counted |
| `/my-hackathons` | MyHackathons | Signed-in owner | Saved cards/metrics/segments/toolbar/toast; `savedHackathons.css`; ManagementPagination | S,V |
| `/schedule` | Schedule | Signed-in | Calendar table, mobile agenda/date input, selected-day list; inline Tailwind/calendar mappings | S,V |
| `/my-tasks` | MyTasks | Signed-in assignee across teams | PersonalTaskItem/Detail, status tabs, metrics/progress, pagination; `myTasks.css` | S,V task-card/footer region |
| `*` | Placeholder `notFound` | Any | Inline 404 panel/link | S |

`/dashboard` redirects to `/`; `/profile/activity` redirects to `/profile`. They add no page component. `Foundation.jsx` is unrouted legacy UI. `features/tasks/TaskCard.jsx`, TaskBoard, TaskForm and `features/teams/TeamForm.jsx`, MemberList are TODO-only files; actual UI lives in TeamDetail/Teams. No standalone Notifications, Task Detail route, Privacy route or Recruitment route exists. Task Detail is a dialog; Privacy is a Profile tab; recruitment is embedded in Detail/TeamDetail. Admin dashboard exists; ordinary `/dashboard` is a redirect.

Shared architecture: `main.jsx` mounts BrowserRouter/AuthProvider/RegistrationsProvider; ProtectedRoute and OnboardingGuard gate views. Shared UI includes Button/buttonClassName, Input (`as` control), Loading, ErrorMessage, EmptyState, BrandLogo, Avatar, ProfileLink, AccountDropdown, Navbar, ManagementIcon/ManagementPagination. Feature reuse includes AuthForm/RecoveryForm, PasswordField, ProfileUI/ProfileFields/PrivacyControls, SaveButton, taskStatusMeta. There is no shared exported Card, PageHeader, Badge or Modal primitive; `hh-card` is a CSS class, not a React Card component. The older review's wording about shared Card should be read in that light.

## Current design system assessment

| Layer | Existing implementation | Assessment |
| --- | --- | --- |
| Framework | React19 + Vite8 + Tailwind4; local feature CSS | Appropriate; preserve pinned dependencies |
| Theme | `styles.css` imports `assets/brand/brand-tokens.css`; `@theme inline`; `.hh-brand` on HTML | One brand theme; no implemented dark-mode switching discovered |
| Fonts | Self-hosted Inter400–700, Plus Jakarta Sans600–700; `font-display:swap`; headings family global | Sound family hierarchy. Feature weights550/650/750 and size ladders are not consolidated |
| Tokens | Brand #4F46E5/#3730A3/#EEF2FF; canvas #F8FAFC, surface white, border #E2E8F0; semantic pairs; spacing/radius/shadow/motion/type | Many declarations are reference-only: type-h1-fontSize, spacing24, radius-medium and focus-offset have no consumers outside their declaration file |
| Controls | Button primary/secondary/danger/ghost/text, minimum44px; Input border/padding/minimum44px | Good foundation, bypassed by small inline actions/raw controls and overridden per feature |
| Icons | Inline SVG helpers NavIcon, ManagementIcon, TaskIcon, DetailIcon, SavedIcon, SocialIcon, MetricIcon | **No icon library dependency.** Similar calendar/team symbols duplicated; stroke1.6/1.7/1.8/2 and sizes14/16/17/20/21 |
| Breakpoints | Tailwind defaults where used: sm640/md768/lg1024/xl1280; custom480/639/767/959; mobile logo400; container560/580/820/960/1080 | Some variation is content-driven and justified; vocabulary/ownership undocumented |

Observed spacing includes4/8/12/16/20/24/28/32px plus feature values5/10/14/18px. Radius includes8/9/10/12/14/16/20px and pill. Shadows include brand small/raised, Tailwind sm/md/lg/xl, custom2%/3%/8%. Variations alone are not functional defects; repeated equivalent panels/controls are consolidation opportunities (UI-07,14–16).

## Page layout and grid assessment

The common shell already aligns main/footer; no evidence supports replacing it globally. MyTasks' nested1440px and Detail's1160px caps cannot expand past the parent's1152px outer cap (normally about1112px inner width at maximum). Security intentionally uses a900px content panel while its heading remains in the wider shell. Profile editor52rem, recovery max-w-4xl and verification max-w-xl are meaningful focused variants; login is broader. Document variants before changing widths.

Page headers use independent markup: Teams has title/action without description; MyTasks/Saved/Calendar use title plus description; Admin adds eyebrow; Discovery uses reserved right space and an absolute Saved link; Profile and Detail use identity heroes. Keep the two identity heroes. Standardize ordinary page title/description/action spacing rather than imposing one header on every context.

Grid families: Discovery auto-fit minimum280px/gap20; Saved container-driven1/2/3/4 columns at560/820/1080/gap16; personal Tasks auto-fit minimum460/gap16, all rows equal on desktop, natural rows <=480; Teams2 columns at md; Team board2 at md/4 at xl; Profile portfolio1.6:1 until639; metrics vary with count. These are **not proof of inconsistent cards**: density and purpose differ. Personal task footer alignment was visually intact in the sampled four records. Discovery/Saved use flex and `margin-top:auto` for footer placement; no JavaScript height calculation is needed. Long-content/optional-data states still need live coverage.

## Component-family assessment (16 families)

| Family | Implementations / current strengths | Finding or boundary |
| --- | --- | --- |
| 1 Hackathon cards | Discovery identity/body/footer; Saved status/deadline/action card | Same entity, distinct discovery vs owner-management variants. Share basic surface/date/action rules, not identical dimensions |
| 2 Task cards | PersonalTaskItem and inline TeamDetail Kanban | Personal title2/description2/context1/review1 lines with full dialog access; Kanban content-driven with disclosure. Equivalent action treatment diverges (UI-04), density difference intentional |
| 3 Team/member cards | Teams list, Detail public-team cards, TeamDetail member rows | Own-team vs recruit vs member semantics differ; share surfaces/actions, preserve membership conditions |
| 4 Profile cards | ProfileUI/Portfolio/Section, public/preview/owner | Strong reuse,16px panels20px hero radius; public variants source-only |
| 5 Settings panels | PrivacyForm/Controls, Security rows/editors | Different selection and editing tasks; should retain those patterns. Security styles coupled to Discovery |
| 6 Metric/information panels | Saved, MyTasks, ProfileStatistics, AdminProfileOverview | White/gray surfaces and icon/value arrangements independently implemented; reuse presentation without merging counts |
| 7 Auth panels | AuthForm, RecoveryForm, verification, onboarding | Shared BrandPanel and fonts; focused width policy not explicit |
| 8 Buttons/actions | Shared five variants, navButtonClass, raw board/member buttons | UI-04; existing loading replacement text/disabled semantics should be preserved |
| 9 Form controls | Input/PasswordField/ProfileFields; raw team select/textarea/date/search/checkbox; privacy radio cards | UI-05; no upload UI discovered. Native date inputs, not a custom date-picker library |
| 10 Status indicators | taskStatusMeta, registrationStatus, AvailabilityBadge, lifecycle presentation, archive/visibility/request labels | Domain values mostly shared; badge sizing/shape duplicated. Never equate task state, deadline, registration and lifecycle |
| 11 Navigation | Rail/drawer, AccountDropdown, MyTasks tabs, Profile nav buttons, Saved segments, Admin filter nav, breadcrumbs/back links, pagination | Pagination consolidated; tab/selected-state presentation differs; drawer focus gap |
| 12 Dialogs | Native PersonalTaskDetail and HackathonEditor; custom join div-dialog; browser confirms | Two good native references; duplicated lifecycle; join lacks containment/restoration |
| 13 Tables/lists | Admin tables, calendar table, member/request/activity lists | Admin tables already share cell rhythm, captions, header scope and focusable overflow. Calendar is intentionally not an admin table |
| 14 Feedback | Loading/ErrorMessage/EmptyState, local skeletons, Saved fixed toast, inline successes, bare403 | Preserve truthful states/retry/partial data; standardize visual grammar rather than adding fake loading |
| 15 Calendar | Desktop720px table, <md agenda/date selection, day list | Intentional alternate mobile model. Actual mobile transition not tested this audit |
| 16 Identity/icons | BrandLogo, Avatar, monograms and local SVG helpers | Brand reuse sound; icon glyph/size/stroke and text-symbol policy fragmented |

## Responsive assessment

| Viewport | Current audit rendered verification | Source expectations / outstanding work |
| --- | --- | --- |
| 1440px | Not verified at exact CSS width | Desktop shell and grid; need max-width/rail/footer/long-text checks |
| 1024px | Not verified at exact CSS width | Auth split at lg; dense board columns still2 until xl; check actual available width |
| 768px | Not verified at exact CSS width | Desktop rail begins; Calendar desktop replaces mobile view; Detail retains two columns until <=767; verify crowded controls |
| 390px | Not verified | Drawer, wrapped actions, natural task rows, stacked Profile/Detail, mobile calendar, dialog90dvh/keyboard |

Live screenshots show the integrated browser within a1920×1032 app-window capture, approximately1268px wide visible browser region. These are not calibrated CSS viewport measurements. Do not reinterpret them as1440 or1280 tests. Existing [Detail390 header](../ui-redesign/detail-v2/codegeist-390-header.jpg), [768](../ui-redesign/detail-v2/codegeist-768.jpg), [1024](../ui-redesign/detail-v2/codegeist-1024.jpg), [1440](../ui-redesign/detail-v2/codegeist-1440.jpg) are **H**, not fresh responsive verification. No new horizontal-overflow or card-height defect was established across all viewports.

## Interaction and accessibility assessment

Positive source evidence: button busy/disabled/labels; real labels in auth; ErrorMessage alert; MyTasks roving tab focus/arrow/Home/End handling; semantic task progress; native dialogs with Escape/focus restoration/body scroll handling; privacy radio labels/selection text; admin table captions and focusable overflow; external-link rel attributes. Do not replace these with decorative approximations.

Priority gaps are documented in UI-01–03. Additional source gaps: compact board/member/modal-close actions bypass common target sizes; validation presentation differs by module; active navigation patterns vary; local transitions do not all respect the shared reduced-motion token. No screen-reader, zoom200%, target-spacing or complete keyboard audit passed here. Palette contrast checks from the brand kit do not certify actual text/background/focus combinations. No formal WCAG2.2 AA compliance claim is made.

## Visual evidence ledger

| New evidence | Scope actually viewed | What it supports |
| --- | --- | --- |
| [discovery](evidence/discovery.jpg) | Header/filter/upper cards | Search hierarchy, title wrapping, three-column discovery variant |
| [hackathon detail](evidence/hackathon-detail.jpg) | Codegeist hero/overview/timeline/action top | Intentional hero and desktop sidebar, custom heading/status style |
| [saved](evidence/saved.jpg) | Header/metrics/segments/filter/upper four cards | Denser Saved variant; different segment/panel presentation |
| [schedule](evidence/schedule.jpg) | Month controls/legend/upper calendar rows | Calendar-specific table and event density; distinct from Admin tables |
| [teams](evidence/teams.jpg) | Create controls and first own-team cards | Mixed control sizing/borders and separate navigation-link styling |
| [team detail](evidence/team-detail.jpg) | Leader header/member/invite/progress | Compact member removal vs44px main CTA; not full board evidence |
| [profile](evidence/profile.jpg) | Identity header/tabs/portfolio top | Shared identity design, profile panel hierarchy |
| [privacy](evidence/privacy.jpg) | Profile tab + visibility choices top | Actual embedded privacy UI; no setting changed |
| [security](evidence/security.jpg) | Title/login rows/session section |900px panel and different internal section treatments |
| MyTasks tool screenshot (not saved) | Four live task cards, lower actions/pagination | Aligned footer/dividers, actual overdue/soon/review/done content; partial page only |

Screenshots are original unedited app-window captures, including surrounding IDE chrome; inspect the embedded localhost region. The initial mismatched native captures and unsuccessful navigation attempts are excluded. No new screenshot demonstrates a claimed all-viewport failure. Register findings primarily cite S evidence and use V only where appropriate.

## Limitations, checkpoint and next step

No production credentials, mutation, seed, logout, account editing, dependency install, build/test suite, commit/push/deploy. This audit changes only new reports and their requested evidence attachments. Existing PROGRESS is deliberately unchanged because this request permits only new audit reports; this section is the audit checkpoint.

Admin role, Guest session, incomplete onboarding, token success paths, public-profile access variants, full board/recruitment states, dialogs, empty/error/loading/busy states and exact four-width matrix remain visually unverified. Source inventory includes their render branches, not a claim that each was exercised. No authenticated Admin account was supplied/used, and the existing member session was preserved.

Next: review [register](02_UI_INCONSISTENCY_REGISTER.md), [proposed standards](03_UNIFIED_DESIGN_SYSTEM.md) and [staged plan](04_UI_STANDARDIZATION_PLAN.md). A subsequent authorized verification pass should first complete the missing visual matrix, especially the three HIGH gaps. Application standardization requires explicit approval; no Phase7/new feature or existing gate is implicitly approved.
