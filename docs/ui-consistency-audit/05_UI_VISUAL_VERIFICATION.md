# UI1.5 — Visual verification

2026-12-23. Baseline: `feature/feature-refinement`, HEAD `b35dc0e` **plus the existing dirty working tree**. Verification only. This supplements [UI1](01_UI_CONSISTENCY_AUDIT.md), rather than repeating its inventory. **Partial coverage; outstanding verification is not a pass. UI2 is not authorized.**

## Method and evidence limits

- Reused running `http://localhost:5173`, existing public data and existing UI1 reports. No dependencies, server restart, fixtures, account creation, application source changes or intentional data mutations.
- Browser access host unavailable. Used native Microsoft Edge and its responsive DevTools. Dimensions below are CSS pixels from `innerWidth`, `getBoundingClientRect()` and `getComputedStyle()`, not screenshot dimensions. Responsive height was 844px. Fit-to-window shrinks the screenshot without changing CSS dimensions.
- Measurements were read-only expressions in the browser console. No token/storage reads, authentication modifications, DOM style changes or API calls were injected. Console/AX focus metadata sometimes remained stale; keyboard findings rely on rendered focus and, for the drawer's final focus, `document.activeElement`.
- Screenshots were inspected in tool output. No new image files are created under this request's two-deliverable restriction. The evidence ledger below identifies the captures; existing UI1 image links are historical context only.
- A native capture showing VS Code instead of Edge is excluded. A misdirected interaction opened an SVG data URL; that navigation is excluded from product findings. Browser recovery later required the computer-use skill's native API. `input_required did not complete within 10 MRTR rounds`, session reset and subsequent user-input contention interrupted coverage. Actions with uncertain outcomes are not counted.
- Guest was the observed role. The user offered to sign in manually with a test account; the final observed Edge test tab still showed Login. The user then explicitly chose to close the current reports with unverified coverage recorded. No password or account identifier is reproduced here.

## Route and viewport coverage

**M** = rendered region inspected and current CSS geometry measured; **V** = rendered region only; **U** = unverified in UI1.5. Neither M nor V means all states passed. UI1's historical member screenshots remain separate evidence, not fresh verification.

| Existing view/group | 1440 | 1024 | 768 | 390 | State inspected / remaining boundary |
| --- | --- | --- | --- | --- | --- |
| Discovery `/` | M | M | M | M | Guest, populated first page, long title/organizer, multiple lifecycle labels; mobile drawer keyboard. Empty/error/loading/last-page states remain U |
| Detail `/hackathons/:id` | M | M | M | M | YAI long title/organizer; closed registration + ongoing lifecycle; timeline, official/source actions, recruitment loaded from existing public data. Mobile scrolled through footer; tablet recruitment region inspected. Other lifecycle/archive/membership/request variants U |
| Login `/login` | M | M | M | M | Default existing autofill; split/stacked form, visible fields/actions/footer. No credential submission; busy/API errors U |
| Register `/register` | U | U | U | V | Exact390 error state inspected after enabling emulation; empty default and invalid keyboard focus also inspected at an uncalibrated desktop width. Not counted as1440. Empty submission stopped at client validation; no account created |
| Forgot/reset password | U | U | U | U | Public paths available, but not reached before browser interruption; valid reset fixture absent |
| Email-change verification | U | U | U | U | No safe token/session fixture exercised |
| Saved `/my-hackathons` | U | U | U | U | Authenticated session not yet observed in UI1.5; [UI1 saved region](evidence/saved.jpg) is historical |
| My Tasks `/my-tasks` + detail dialog | U | U | U | U | Same session blocker; desktop equal-row policy preserved. Historical checkpoint is not a current four-width test |
| Teams `/teams` + join dialog | U | U | U | U | Same session blocker; UI-02 runtime reproduction pending |
| Team Detail and `/board` | U | U | U | U | Need authorized membership and Leader/assignee variants; no role impersonation |
| Schedule `/schedule` | U | U | U | U | Session blocker; mobile agenda/desktop table transition remains U |
| Profile `/profile`, preview, `/users/:userId` | U | U | U | U | Session and privacy fixtures required; [UI1 profile](evidence/profile.jpg) is historical |
| Privacy (Profile substate) | U | U | U | U | No standalone Privacy route; [UI1 privacy](evidence/privacy.jpg) is historical |
| Account Security `/account/security` | U | U | U | U | Session blocker; editors/cancel/invalid controls remain U |
| Onboarding `/onboarding` | U | U | U | U | Incomplete-profile test session required; do not reset an existing account |
| Admin dashboard/users/hackathons/editor | U | U | U | U | Admin test session required; no archive/restore or management mutations performed |
| 404 /403 /session retry | U | U | U | U | No fresh visual evidence; retain UI1 source findings |

Twelve route×viewport cells measured across three routes; one additional exact390 Register error region inspected. This is not a full route/state matrix.

## Effective layout and responsive results

Main shell measurements agree across Discovery, Detail and Login. At1440, centered main x176/outer1152 gives inner x196/1112. At1024 and768, the64px rail leaves outer960/704 and inner920/664. At390, mobile shell gives outer390 and inner350 with20px gutters. Main/footer use the same outer width and horizontal padding; Detail's measured footer matches at all four widths.

| CSS viewport | Main outer / inner width | Discovery grid / gap | First-row card width × height | Detail title size | Login field width |
| --- | --- | --- | --- | --- | --- |
| 1440 |1152 /1112 |3 columns /20 |357.33 ×385.5 |36 |448 |
| 1024 |960 /920 |3 /20 |293.33 ×434.5 |28.672 |379 |
| 768 |704 /664 |2 /20 |322 ×434.5 |26 |448 |
| 390 |390 /350 |1 /20 |350 ×406.5 |28 |300 |

`document.documentElement.scrollWidth === innerWidth` for each measured route at each width. This confirms no document-level horizontal overflow in those sampled states; it does not prove every internal element or unvisited variant is unclipped.

- Discovery title, toolbar, card grid and result region share the inner left edge. Desktop Saved shortcut occupies a reserved header action area; mobile moves it below the description. Generous header spacing is visible, but no additional whitespace defect is established without choosing an ordinary-header policy.
- Discovery cards stretch equally **within each row**. At1440 the second row is413.5px versus385.5px in the first; at768 sampled rows are434.5/413.5/357.5px. This is normal row sizing from content, not a new global equal-height defect. Long title/organizer wraps; footers align within the sampled desktop row.
- Detail keeps two columns at768/1024/1440 and stacks at390. Mobile timeline, CTA, recruitment heading/card and footer were inspected by scrolling; normal page scrolling is not clipping. Header identity differs intentionally from ordinary page headers.
- Login splits at1024/1440 and uses one centered form at768/390; brand art hides in the narrow variant. A long existing email value scrolls inside its input at390, which is normal text-input behavior. Footer wraps on mobile. Virtual keyboard behavior remains U.

## Component dimensions and comparison

| Semantic family / observed controls | Actual computed geometry | Conclusion / implementation boundary |
| --- | --- | --- |
| Discovery hackathon card | Radius12; first row sizes above; footer padding8px20px18px and height130.5 | Preserve family-specific row stretching/footer auto-placement; do not force all rows to the tallest card |
| Discovery filter input/select | Search48.5px high, font15, padding12 with36 left; topic47px high, font14, padding12; select45px high, font14, padding12; radius8 | **Measured UI-05:** related controls have different heights despite shared Input ancestry. Class ordering alone cannot explain the computed result |
| Discovery actions | Primary93.55×44, font14, padding10px16px, radius8; text reset47.84×44, font16, radius4 | **Measured UI-04/05 detail:** target height agrees, text-action typography/radius differs. Review text variant deliberately; not every variant needs filled chrome |
| Auth inputs |50px high, font16, padding12, password right56; widths448/379/448/300 at the four widths | Appropriate candidate for a named comfortable form density;44px is a minimum, not the current exact field height |
| Auth buttons | Submit48px high; password visibility44×40 | Intentional auth submit variant candidate.40px visibility target is not automatically an accessibility failure; spacing/target audit remains pending |
| Detail recruitment card | At768:324×167.5;1024:452×167.5;1440:548×167.5; padding20 | Only one real card sampled. Cross-card equal-height/long/archived/action combinations cannot be inferred |
| Detail headings/actions | H1 sizes above; recruitment refresh44px high; footer outer widths match shell | Typography decreases28→26 from390→768. Responsive inconsistency confirmed, impact/design choice requires review; no clipping observed |
| Personal task /Saved /own-team cards | No new computed geometry | Preserve approved desktop personal-task equal rows and mobile natural rows; do not substitute Discovery/recruitment dimensions |
| Metrics /Profile /Security panels | No new computed geometry | Historical screenshots/source only. Content-driven panel heights are not defects by themselves |
| Badges /dialogs | Status wrapping visible in Detail; no full computed badge/dialog comparison | Geometry, long-label and dialog-boundary verification remain U |

## Confirmed findings and changed conclusions

1. **UI-01 runtime confirmed:** background focus remains available under the mobile drawer; focus restoration does not target the trigger in the reproduced sequence.
2. **UI-05 dimensions confirmed:** Discovery related controls measure48.5/47/45px with15/14px text. Reuse a defined control density before trying to align their labels/actions.
3. **UI-04 typography evidence:** Discovery text reset uses16px while primary uses14px, both44px high. This is a reviewable same-toolbar variation, not evidence that all text buttons should become primary buttons.
4. **UI-14 responsive title evidence:** Detail h1 is28px at390 and26px at768, then28.672 at1024 and36 at1440. Recommend a monotonic hero scale after approval.
5. **UI-13 clarified:** actual Detail outer content is1112px maximum in this shell; its1160px cap is not an independent wider layout. No new main/footer misalignment was observed in the measured pages.
6. **UI-03 revised:** the predicted permanently red focused invalid border **did not reproduce in Auth**. Keyboard focus changes it to indigo while error text remains red. A non-color focus treatment, other control families, forced colors and contrast are still unresolved; no blanket accessibility pass or global defect claim.

No new horizontal-overflow, global equal-height, Kanban-height or settings-panel-height defect is asserted. Existing UI1 source findings outside this evidence remain unchanged.

## UI-01–UI-03 reproduction

| Issue / status | Steps | Expected | Actual / evidence |
| --- | --- | --- | --- |
| UI-01 **CONFIRMED**,390px Guest | Open Discovery drawer; Tab twice; Shift+Tab; Escape | Focus enters and stays inside modal drawer; background unavailable; Escape returns to opener | Second Tab visibly outlines background “Đăng nhập” while drawer remains open. Shift+Tab returns to background brand link. Escape closes; brand link stays focused. Read-only `document.activeElement` confirms anchor labelled “Trang chủ HackathonHub”, not menu button. Captures D390-open/Tab/Escape below |
| UI-02 **UNVERIFIED runtime** | Intended: authorized Teams → join by code; Tab through last control; Shift+Tab from first; Escape; repeat close button | Input entry, both-direction containment, close/restore to join opener, safe busy behavior | Teams not reached in a signed-in test session. Source gap from UI1 persists; no claim dialog opened or keyboard sequence ran. No join code submitted |
| UI-03 **NOT REPRODUCED as originally described in Auth; partial** | Separate public Register tab, empty form → submit; Tab from invalid name to invalid email; Shift+Tab back | Invalid state remains understandable and keyboard focus distinguishable | Focused invalid field shows indigo border, unfocused invalid fields red; error text remains. No independent outline/dashed cue visible in this Auth sample. Desktop viewport uncalibrated for this sequence;390 error layout inspected separately. Forced colors/other controls U. No account request made by the validation branch |

## Representative screenshot ledger

References identify screenshots inspected in this conversation's tool output; they are not invented local files. New file exports were not made. Existing `evidence/*.jpg` remain UI1 historical context.

| Reference | Capture / visible evidence |
| --- | --- |
| D1440 /D1024 /D768 /D390 | Native Edge “Checking discovery at … CSS pixels”; DevTools width visible, header/filter/grid; numeric console output follows each |
| D390-open /D390-Tab /D390-Escape | “Testing drawer opening focus”, “Checking drawer focus progression”, “Testing drawer Escape and focus return”; background Login outline and subsequent brand-link focus |
| H390-top /timeline /footer /recruitment | “Inspecting detail viewport controls”, “Inspecting mobile timeline and action boundaries”, “Inspecting recruitment section and footer”, “Loading existing public recruitment cards” |
| H768 /H1024 /H1440 | “Inspecting tablet detail header hierarchy”, “Checking detail at1024 CSS pixels”, “Checking desktop detail layout”; measured CSS width separately confirmed |
| A1440 /A1024 /A768 /A390 | Desktop,1024, recovered tablet and mobile authentication captures; form density/split transition. These include autofill, so do not export/share account identifiers |
| R-invalid-Tab /R-invalid-ShiftTab | “Comparing focused and unfocused invalid fields”, “Checking reverse keyboard focus on invalid input”; name/email focus changes with persistent error text |
| R390-error | “Inspecting computed invalid-focus styling”; actual390px Register errors/wrapping; keyboard390 follow-up interrupted and not counted |

For durable UI2 before/after evidence, export sanitized viewport screenshots in an explicitly approved evidence workflow. UI1's [Discovery](evidence/discovery.jpg), [Detail](evidence/hackathon-detail.jpg), [Teams](evidence/teams.jpg) are useful historical references but do not replace these measurements.

## VIS backlog disposition and blockers

| Backlog | UI1.5 disposition | Remaining work |
| --- | --- | --- |
| VIS-01 exact route/viewport/overlay matrix | **PARTIAL**: three routes measured at all four widths; Register390 error region | All protected groups, recovery/token paths and overlays; full-state matrix |
| VIS-02 roles/previously unseen interfaces | **PARTIAL**: Guest and existing public recruitment newly observed | User-provided signed-in test session, Admin and Leader/member distinctions, private/unavailable profile, incomplete onboarding; no bypass/fixture fabrication |
| VIS-03 optional/long/status/actions | **PARTIAL**: real long YAI title/organizer, short overview, closed+ongoing, populated Discovery, one recruitment card | Unbroken text, missing optional fields, archive/review/all-status/action-count/page-boundary variants; no unsafe data creation |
| VIS-04 accessibility/touch/zoom | **PARTIAL**: drawer Tab/ShiftTab/Escape and Auth invalid focus; measured controls | Join dialog, screen-reader/live announcements, contrast,200% zoom, forced colors, virtual keyboard, comprehensive touch spacing |
| VIS-05 repeated-family alignment | **PARTIAL**: Discovery row stretch and footer alignment measured; one recruitment card | Personal task desktop equal-row regression, Saved/own-team/metric/settings families at all four widths |

Tool contention and missing observed authorized sessions are blockers, not product defects. The user explicitly chose to finalize this partial coverage instead of completing manual login during this pass. The console showed `Unchecked runtime.lastError: Could not establish connection. Receiving end does not exist.`; provenance was not established. Do not report a clean console or attribute it to application code without isolation. No application tests/build/DB suites were rerun for this report-only pass.

## Design System readiness

| Policy | Recommended disposition against proposal03 |
| --- | --- |
| Standard container | **Retain existing:** max1152 outer,20px gutters,64px desktop rail,32/48px vertical padding. Evidence supports current shell; no global widening |
| Narrow settings | **Approval required:** keep existing900px cap as candidate; recommend left-align panel and its header to the standard content edge. Protected visual evidence still required before adopting globally |
| Page header | **Approval required:** ordinary title24 small/30 desktop, description gap8, wrapping action gap12; preserve Detail/Profile identity headers and auth-specific hierarchy |
| Sections | **Approval required:**24px ordinary section gap;16/20px family grid gaps remain; avoid adding wrapper padding twice. Existing Detail24px rhythm can remain |
| Card dimensions | **Retain family policy:** Discovery min280/gap20, within-row stretch; Saved own thresholds; personal task equal desktop rows/natural mobile; content-driven Kanban/Profile/settings. No universal fixed card height |
| Buttons/fields | **Adjust proposal:** minimum44, standard action44, auth submit48; comfortable text field currently50. Define exact density, line-height and padding together. Discovery filters need a reviewed common density; do not make50px fields shorter merely because minimum is44 |
| Typography | **Adjust proposal:** retain fonts and semantic title variants; propose continuous28→36px Detail hero scale to eliminate26px tablet dip. General24→30 migration needs user approval; keep card-family title exceptions |
| Radius/elevation | **Candidate, not approved migration:** controls8, cards12, hero/dialog16; Profile20 exception. Preserve current brand/semantic colors. No evidence justifies changing every shadow |
| Responsive | **Retain available-width reasoning:** measured inner1112/920/664/350. Preserve shell768 and auth1024 transitions; evaluate card families by available content width. Remaining route matrix still required |
| Focus | **Revise priority:** fix reproduced drawer first after approval; reproduce join with authorized fixture; Auth UI-03 does not justify a blanket “focus invisible” fix. Review non-color invalid-focus design separately |

Implementation handoff is [06](../FINAL_PROJECT_VERIFICATION.md). Ready to review standards and a bounded next scope; **not ready to claim UI1.5 full visual completion or begin broad UI2 automatically**. Existing T01–T08/Q13/Q14/Final/migration gates remain unchanged. This report is the UI1.5 checkpoint; PROGRESS is intentionally untouched under the two-report restriction.
