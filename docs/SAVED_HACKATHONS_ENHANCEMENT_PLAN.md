# Saved Hackathons Enhancement

## Scope

Enhance existing /my-hackathons in one authorized implementation phase. No new dependencies, schema, endpoints, migrations, Team/Task behavior or archive policy changes. Stop before SH Final.

### Existing findings: KEEP / FIX / ADD

- KEEP: full owner Registration dataset, existing API/status compatibility and manual migration, shared UI controls, confirmation and safe external links. Calendar/Profile load server data on entry/mount.
- FIX: registered records incorrectly marked overdue, invalid/missing date display, duplicated header navigation, clearing data during refresh, local saved override in SaveButton, missing session protection for mutations.
- ADD: statistics, deadline filter, deterministic sorting, nonnegative countdown, result count, refresh/error distinction and request/session guards.

## Business Rules

- Only saved/registered; normalize legacy preparing using existing helper. No migration execution.
- Total = saved + registered; overdue = saved with valid deadline < now. This is a derived warning, never a stored status. No automatic deletion/status changes.
- Open deadline = valid timestamp >= now for either status. Registered with past deadline never matches overdue.
- Search trims and uses lowercase literal title substring. Filters/sorting are client-side over the complete dataset.
- Nearest: future/equal-now ascending, past ascending, missing last. Farthest: deadline descending, missing last. Newest: Registration.createdAt descending, missing last. Tie-break: Registration._id ascending.
- Reset search/deadline/sort while preserving selected status tab. Metrics/tab counts always use the full dataset, including archived/null-parent records.
- Dates use local timezone; timestamp comparison uses render-time clock, no timer/polling.

## UI Specification

### SH UI Refinement — 2026-12-20 (current specification)

**SH UI REFINEMENT — COMPLETED — FINAL VERIFICATION PENDING.** Supersedes the initial visual treatment; Business Rules and Integration Rules remain unchanged.

- Local Modern SaaS styling in `savedHackathons.css`, restricted to this page/classes. Primary #4F46E5, background #F8FAFC, white cards, text #0F172A/#64748B, border #E2E8F0; 12–16px radius, subtle shadows/hover. No global Design System changes, gradients, assets or dependencies.
- Four white metric cards with lightly colored 44px icon containers (Indigo/Slate/Emerald/Red), Slate labels and large neutral numbers. Existing full-dataset logic/dash on initial load or request error retained.
- Compact segmented status control with counts, native buttons/aria-pressed, clear white/Indigo selected state, wrapping and focus outline. Existing query navigation retained.
- Border-light toolbar without outer panel: shared search icon, exact placeholder “Tìm kiếm Hackathon...”, deadline/sort selects and small reset action. Accessible labels remain screen-reader available. One row at content width >=960px, two columns >=580px, stacked below; filtering/sorting semantics unchanged.
- Event cards: white, 16px radius, 20px padding/gap, equal grid-row height, flex column and footer margin-top:auto. Header has 44px Indigo event icon, original status and optional overdue/archived badges, and a single bookmark removal icon button with tooltip/accessibility label/disabled state. Existing confirmation and remove handler retained; no duplicate text removal action.
- Title 18px semibold, long text wraps. Topic/format only if supplied: current API summary does not include them, so no invented metadata or extra fetches.
- Compact calendar deadline block: exact local DD/MM/YYYY · HH:mm (no seconds), valid future countdown without negatives, missing-date text and saved-overdue warning. Background/text: normal saved #F8FAFC/#475569, overdue saved #FEF2F2/#B91C1C, registered #ECFDF5/#047857 regardless of deadline. No whole-card status background.
- Registration badges unchanged: saved #F1F5F9/#475569, registered #D1FAE5/#047857, additional overdue #FEE2E2/#B91C1C. Archived remains independent.
- Footer: secondary button-styled detail Link only for available non-archived parent; primary mark-registered button, secondary return-to-saved button. Compact official registration link with external SVG and existing noopener/noreferrer. No emoji or primary underlined links.
- Shared disclaimer appears once: “Trạng thái đăng ký do bạn tự ghi nhận. Hãy đăng ký chính thức tại trang của ban tổ chức.”
- No existing Toast infrastructure or installed icon library was found. Reuse shared Button/buttonClassName/Input, Loading/ErrorMessage/EmptyState and ManagementIcon search/calendar/reset; minimal local inline SVGs follow the existing icon approach for missing bookmark/check/warning/external/close symbols.
- Page-local compact dismissible feedback is positioned outside document flow; success closes after3500ms, failure remains until dismissed/next mutation/session reset. Timer cleans up on replacement/unmount. No global notification system/library introduced.
- Container-width card grid: one column below720px, two at720px, max three at1120px; gap20px. Buttons/badges wrap, children min-width0 and long titles overflow-wrap:anywhere. Keyboard focus indicators and text labels retained, icons decorative, no nested interactive elements. Transitions respect reduced motion.

### SH Pagination Refinement — 2026-12-20

**SH PAGINATION REFINEMENT — COMPLETED — FINAL VERIFICATION PENDING.**

- Reuse `ManagementPagination` from `components/AdminManagementUI.jsx`, as used by MyTasks (and Admin Discovery results); reuse its shared Button states, focus indicators and wrapping layout. Public Discovery uses the same previous/next conventions. No new pagination styles, icons, component or dependencies.
- Existing Registration API returns the complete dataset. Pipeline: dataset → status → literal title search → deadline filter → deterministic sort → client-side slice → render. Page size12, default page1. All statistics/status-tab counts remain based on the complete dataset; range/totalPages use only filtered results.
- Range above grid: “Hiển thị 1–12 trên 30 Hackathon”; empty results show0–0. Reused navigation below grid shows Trang X / Y, Trang trước and Trang sau with boundary disabling. Hide navigation when totalPages <=1.
- Page state is local, matching existing local Search/Deadline/Sorting state. Existing status URL query remains unchanged; adding a URL-only page without the corresponding local filters would create incomplete deep links, so page is not URL-persisted. Reload/re-entry starts on page1.
- Owner/status/raw search/deadline/sort form the page-state key: a changed filter immediately derives page1 before slicing. Reset also resets page1 while preserving tab. Mutations do not reset the key: retain valid page or clamp to nearest valid page before render, then persist that clamp so later additions cannot restore a previously invalid page. Initial loading/request errors do not prematurely clamp against unavailable data.
- Pagination does not change request dependencies or call reload/API; card redesign, actions, clock/overdue and integration remain unchanged.
- This refinement changes only MyHackathons.jsx, this plan and PROGRESS; earlier uncommitted edits are preserved. Static review and git diff --check completed. No tests/build/browser/Database or commit/push/merge/deploy; stop before SH Final.

## Integration Rules

- RegistrationsContext supplies Saved and Discovery/Detail SaveButtons. Successful mutations update shared data then refresh from server; failures do not apply speculative changes. Filters persist.
- Entry refresh uses the existing full-list API; query filters do not cause requests. Same-owner refresh preserves its snapshot.
- Owner key includes account ID/session generation. Reads check abort/token/owner/request sequence; mutations check token/owner/generation. A list started before a confirmed mutation cannot overwrite its result. Owner change immediately hides old data.
- SaveButton derives saved/registered from context, scopes feedback to owner/card and reloads on duplicate409.
- Calendar and Profile Statistics retain their server reads on entry/mount, with no realtime subscription. Profile API savedCount means all Registration records per existing contract; SH saved metric means only saved status. Preserve that distinction.
- Removing a Registration never changes Team membership, tasks or workspace. Existing backend ownership enforcement remains unchanged.

## Implementation Status

**SH IMPLEMENTATION — COMPLETED — FINAL VERIFICATION PENDING.**

Changed source: frontend/src/pages/MyHackathons.jsx and frontend/src/features/registrations/RegistrationsContext.jsx, SaveButton.jsx, savedHackathons.js. UI refinement additionally adds `frontend/src/features/registrations/savedHackathons.css`; this refinement only changes MyHackathons.jsx, its local CSS and these two documents. Earlier context/SaveButton/helper edits remain intact. Documentation: this plan and PROGRESS.

Static source/contract/consumer review and git diff --check completed. No tests/build/browser/Database performed, as requested. Initial implementation used feature/saved-hackathons-enhancementm with a clean starting tree. UI refinement created the requested feature/saved-hackathons-enhancement from that HEAD and preserved all uncommitted implementation edits. No commit/push/merge/deploy.

## Final Verification Checklist

Execute only when SH Final is authorized; existing REG/CAL/PROFILE and earlier gates remain pending.

- [ ] Past/equal/future/null/invalid deadlines with saved/registered/legacy compatibility. Registered-past never overdue; registered-future matches open.
- [ ] Full-dataset metrics/tab counts unaffected by filters, archived/null parents, initial loading/error without fake zeros, confirmed mutation updates/failure preservation.
- [ ] Literal search including regex characters/trim/case, all sorting directions/ties/missing timestamps, Registration.createdAt, reset preserving tab, deep links/back navigation.
- [ ] Network: no filter requests or per-card requests, entry refresh, duplicate409 and retries. Pending list cannot overwrite a confirmed mutation.
- [ ] Logout/account switch/same-user relogin/unmount/StrictMode and delayed reads/mutations cannot publish old-account data or feedback.
- [ ] Discovery/Detail labels, Calendar/Profile after navigation and mutation/reload, existing migration compatibility (no automatic execution).
- [ ] Real DB/HTTP ownership, non-owner mutations, duplicate conflict, archived/null reference, external links and failure paths; removal leaves Team/Task intact.
- [ ] Mobile/desktop/long unbroken titles, wrapping, keyboard/focus, loading/refresh/error/retry/empty/no-match, countdown and local timezone.
- [ ] Verify white metric cards, segmented controls/counts/focus, search icon/labels and toolbar wrapping; 1–3 columns at actual content widths, long titles/badges and narrow card actions without overflow.
- [ ] Verify deadline local DD/MM/YYYY · HH:mm without seconds, all three deadline palettes and distinct status/overdue badges; archived/null-parent actions and bookmark tooltip/confirm/disabled state.
- [ ] Verify secondary detail/primary mark-registered/secondary return hierarchy and safe compact official link; single disclaimer; dismissible local feedback, 3.5s success expiry and error persistence without layout shift.
- [ ] Pagination: datasets0/1/12/13/24/25/30, range/endpoints/page counts, hidden single-page navigation; full-dataset stats and filter-before-slice behavior.
- [ ] Reset page on each filter/sort/status change; preserve valid page after mutation, clamp after final-item removal/status change, retain clamp on later dataset growth; refresh/error/account changes, keyboard/mobile and zero pagination HTTP requests.
- [ ] Run relevant tests, directly affected regression, build and required runtime/DB checks once authorized. Static review does not establish runtime acceptance.

Limitations: topic/format absent from existing summary; clock advances on render; REG migration and SH runtime/UI/DB verification pending. No source blocker identified in scope.
