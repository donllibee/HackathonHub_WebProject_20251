# UI2 verification and UI3 handoff

2026-12-23. **UI2 foundation implementation complete; verified scope is partial. Comprehensive UI acceptance and formal accessibility compliance are not claimed.** User approval is required before starting UI3/CQ1/CQ2. Existing T01–T08/Q13/Q14/Final/migration and FR-05.3 gates remain.

## Build, lint and tests

Frontend build `npm run build`: baseline PASS175 modules, JS545.62kB/CSS79.00kB; final PASS179 modules, JS546.89kB/CSS79.47kB (gzip162.20/16.23kB). Existing >500kB chunk warning remains; no optimization claim. No dependency/package/lockfile changes. No configured lint script; lint was not run. `git diff --check` passes.

| Actual run | Result |
| --- | --- |
| Baseline: navigation, task refinement, Detail sections, product integration, profile-g |35/37 PASS;2 existing failures below |
| After initial controls/typography: navigation, Detail sections, task refinement |15/15 PASS |
| Product + profile-g/d/polish + auth validation after consumer cleanup/join implementation |30/32 PASS; same2 baseline failures |
| New focus helper + profile-f Security checks |6/6 PASS |
| Final affected navigation + focus helper + product integration |20/21 PASS; Saved baseline failure remains |

Across the distinct targeted tests exercised after implementation: **51/53 PASS;2 baseline failures.** This is the union of bounded runs, not a single full-suite invocation. No disabled tests or weakened assertions. New join test checks invalid input makes zero API calls, normalized code, busy cancel/close protection, failure retaining code, success link, modal/scroll cleanup. Its document/dialog objects are test doubles; browser focus verification is separate below.

Existing failures: product MB-T06 expects a Saved `/schedule` link absent before UI2; profile G-T03/G-T04/G-T05 expects `!user || user.onboardingCompleted === false` in RegistrationsContext source. Neither unrelated contract was changed. Vite test tooling logged an occupied24678 HMR port; one parallel run also logged a nonfatal OneDrive `EPERM` optimizer-cache rename. Final affected run had no new assertion failures. Browser already reported `runtime.lastError: Could not establish connection`; source remains untraced, so console-clean is not claimed.

## Rendered verification

Reused running local frontend5173/backend5000 and the existing member session. No backend restart/seed/DB write, production credential entry, login submit, join submit, email/password change or destructive action. Login inspection encountered browser autofill; measurements accessed dimensions only, never field values. Screenshots are visible in this session's tool outputs; no new sanitized screenshot files were saved. UI1.5 saved evidence remains in report05. Initial temporary encoding/layout regression was corrected before the final captures; only final observed states below count.

Browser host was unavailable; native Edge with DevTools responsive dimensions was used. Long multi-action calls twice failed `input_required did not complete within 10 MRTR rounds`, resetting tool bindings; subsequent shorter calls completed. AX clicks occasionally had no effect; only observed successful navigation/input/captures count. Native focus AX metadata was stale, so focus was verified with read-only DOM measurements through the visible DevTools console, without accessing session/token data.

| Interface / state |1440 |1024 |768 |390 | Result / boundary |
| --- | --- | --- | --- | --- | --- |
| Discovery, existing populated results |Viewed/measured |Viewed/measured |Viewed/measured |Viewed/measured | Fields and search/reset actions44px; topic/select/actions share bottom edge when on same row. Text fields16px, actions14px. No document horizontal overflow at each width; long first event title wraps |
| Detail, existing long YAI title/organizer, closed registration/ongoing lifecycle |36px |32.8305px |30.88px |28px | Viewed/measured; no heading dip or document horizontal overflow. Two columns retained at768+, stacked390; overview/timeline/official action hierarchy retained |
| Login, no submit |50px fields/48px submit |50/48 |50/48 |50/48 | Viewed/measured, no document horizontal overflow; split branding at1024+, focused form below. Autofilled values were not read or submitted |
| MyTasks,4 existing cards |Viewed/measured |Not rerun |Not rerun |Header/metrics viewed | All4 desktop cards311px, footer offset233px; two rows and todo/in_review/done visually retain alignment/full details access. Desktop document overflow false. Mobile full-card matrix remains pending |
| Security default panels |Viewed |Not rerun |Not rerun |Viewed | Owned CSS loaded; panel hierarchy/row wrapping retained. Credential mutation/editor states not newly exercised |
| Teams join, empty code, no mutation |Keyboard checked |Not rerun |Not rerun |Viewed/Escape checked | Fits viewport; below |

MainLayout unchanged: existing maximum1112px content within1152px outer. Measured Discovery content920/664/350 at1024/768/390;1440 outer measured1152, preserving the existing40px horizontal padding. All-page/state responsive acceptance is still open.

## Accessibility evidence / issue statuses

- **UI-01 corrected and verified in local member390 scope:** opening places focus on “Đóng menu”; Tab reaches a drawer link; reverse/forward edge sequence stays inside the native modal; Escape closes; close button restores “Mở menu điều hướng”; modal disappears from accessibility tree and scroll restores. Selecting Công việc navigates to `/my-tasks` and closes drawer. Background controls disappear from the modal accessibility tree; native `:modal` is true and body overflow hidden while open. Guest/Admin link order/active routes pass SSR, but their live drawer/removed-trigger/desktop-resize/backdrop paths remain backlog.
- **UI-02 no longer unverified for the reproduced branch:** before modification, open Teams join then Shift+Tab twice from invitation input focused the background create-team submit (`inside:false`). After native dialog + edge-Tab helper, reverse and forward sequences report focus on “Đóng”, `inside:true`, `modal:true`;390 Escape restores “Tham gia đội”, `modal:false`, overflow empty. No real join request. Busy/error/success behavior checked through handler tests; live mutation variants remain open.
- **UI-03 unchanged/revised:** respect UI1.5's Auth invalid-focus evidence; no speculative global focus fix. Existing text-entry border/invalid rules retained; action keyboard focus remains independently visible. Forced-colors, non-Auth invalid and screen-reader checks are not newly verified.
- **UI-05 fixed in measured Discovery scope**; **UI-14 Detail title dip fixed**, while remaining product typography migration stays open. UI-04/06/07/08/09/11/13/18 are partial foundation cleanup, not globally closed. Other findings retain their prior status. Register02 contains the current disposition.

Native labels, error associations, native select semantics, forwarded refs, disabled/busy semantics and domain status labels remain. Existing reduced-motion CSS retained; not all animation contexts were emulated. No WCAG certification, exhaustive contrast, screen-reader, zoom/forced-colors or mobile virtual-keyboard claim.

## Canonical foundations for the next approved scope

- Brand values: `assets/brand/brand-tokens.css` (unchanged mirror). Product roles: `product-tokens.css`, imported by `styles.css`. Keep brand fonts/semantic colors/spacing/radius/elevation/focus/motion. Shell transitions use existing Tailwind640/768/1024/1280; Saved container thresholds and content-fit exceptions stay with features.
- Controls: Button/buttonClassName (primary/secondary/danger/ghost/text; compact/standard/comfortable), Input (`as` for native select/textarea), existing PasswordField and existing field-specific validation.44px toolbar controls are distinct from comfortable Auth fields50px/submit48px.
- Presentation: PageHeader only for ordinary headings; Badge geometry with domain palettes/labels owned by callers; ErrorMessage/Loading/EmptyState; ManagementIcon/Pagination. Identity heroes, task families, Saved toast responsibilities and existing confirms remain separate.
- Modal utility: `containDialogFocus`; modal layout CSS in styles. Navbar/Teams retain their own native dialog effects and busy policy. Do not migrate task/Admin lifecycle just to deduplicate lines.

## Verification backlog and UI3 priorities

1. Complete live guest/Admin/member/Leader role matrix, drawer backdrop/resize/removed-trigger cases, join busy/error/success with approved disposable fixtures, native task/Admin dialogs and Auth recovery/token/incomplete-profile states. No production mutations just to obtain screenshots.
2. Verify remaining shared Input/Button consumers including Admin, Profile/PublicProfile activity, recovery forms, Saved actions/feedback and TeamDetail raw controls at all four widths. Security editors and MyTasks mobile/long/optional/review states need fuller coverage. Existing test baseline failures and console/tooling diagnostics remain separate.
3. In a separately approved UI3 scope, migrate ordinary PageHeader consumers and family-specific spacing/actions incrementally. Preserve shell width, Personal Task equal desktop rows/footer/content constraints and mobile natural height, Saved container queries, Detail information architecture, domain status/date meanings and permission-dependent actions.
4. UI3 acceptance requires rendered before/after at1440/1024/768/390 for each migrated family, measured control/text/layout geometry, no new overflow, keyboard/focus/close recovery, long/optional/loading/error/empty/archive/busy states, correct URL/query/auth/permissions, relevant tests/build and explicit remaining gaps. User visual acceptance remains required; do not interpret this handoff as approval to start.

CQ1/CQ2 candidates are in [08](../FINAL_PROJECT_VERIFICATION.md); modified files and intentional exceptions are in [07](../FINAL_PROJECT_VERIFICATION.md). Stop after UI2; no commit/push/deploy.
