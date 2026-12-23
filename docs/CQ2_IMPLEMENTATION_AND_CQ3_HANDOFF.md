# CQ2 implementation and CQ3 handoff

2026-12-23. **CQ2 approved independent implementation COMPLETE; policy-dependent fixes BLOCKED for approval. CQ3 NOT STARTED.** Branch `feature/feature-refinement`, HEAD `b35dc0e` plus preserved dirty baseline. Seven findings resolved, one partially resolved, three blocked, seven deferred (18 total). No commit/push/deploy, dependency upgrade, application schema change, real migration or production modification.

## Executive summary

Fixed public recruitment404 handling and stale TeamDetail invite/visibility/review responses; restored five frontend baseline cases and documented backend fixtures; added startup prerequisites/index readiness and removed five dead TODO files. Saved domain reads for0/1/5 records changed **1/2/6 → 1/2/2**, with unchanged DTO/order/ownership and real MongoDB confirmation after batching. No latency improvement claim.

Final bounded automated evidence: **69 distinct frontend cases PASS** (68-case run plus one additional lifecycle case and affected11-case rerun), **46/46 backend cases PASS**, **53 isolated MongoDB/API assertions satisfied**, frontend build PASS. The DB assertions include an expected reproduction of the unresolved concurrent-date defect; they do **not** mean all application invariants pass. Authenticated browser smoke remains blocked by absent local session; guest Saved/Calendar guards observed. Full role/state/visual/accessibility acceptance remains CQ3.

## Policy approval required — CQ1-01/02/03

Inspected `Hackathon`, `validateHackathon`, Admin PATCH and `sourceSync`: no field ownership/provenance/revision metadata exists; dates are required, PATCH accepts only content fields, schema has `versionKey:false`. Existing values cannot identify manual edits or authoritative dates. Source identity and archive state must remain intact.

Concrete options (not implemented):

| Decision | Recommended option | Alternative and cost |
| --- | --- | --- |
| PD01 Admin ownership | Persist a server-managed set of manually overridden field names; Admin PATCH marks edited fields, sync updates only other fields. Existing manual edits need an explicit reviewed inventory before enabling updates on legacy rows. | Freeze all existing imported content: safer for legacy edits but prevents eligible field refresh and does not satisfy per-field policy. In-memory flags lose protection after restart. |
| PD02 date provenance | Persist per-date `confirmed/inferred/unknown` metadata, expose it in API/UI; unknown legacy dates remain unknown. Decide explicitly whether inferred/unknown deadlines qualify for openOnly, sorting and Calendar. | Reject incomplete source rows: simpler ingestion, but omits events and does not repair previously inferred dates; making dates nullable changes validation/filter/calendar contracts. |
| PD03 conflicts | After isolated DB reproduction, use a shared revision/CAS strategy for Admin and sync, return 409+reload for stale manual edits, skip/reload stale sync writes. Record overrides/revision using existing timestamps plus metadata. | Atomic date-invariant guards avoid invalid combined dates but do not detect every conflicting manual edit. Transactions without shared conflict detection do not establish field precedence. |

These require approved schema/API changes and a non-destructive legacy-data plan; this CQ2 request explicitly requires approval before those changes. No metadata, migration, source identity change, inferred-date relabeling or sync semantics have been applied. CQ1-01/02 remain blocked; CQ1-03 was subsequently confirmed with isolated real-DB evidence below and also remains blocked for implementation.

User response during CQ2: **approved design of schema/API/legacy plan for further review, explicitly not implementation**. The following is a concrete proposed design, not the current contract:

- **Schema proposal:** server-managed `syncOwnership:{reviewed:Boolean, overrides:[content-field enum]}`, per-date `dateProvenance:{registrationDeadline,startDate,endDate}` entries `{kind:confirmed|inferred|unknown, origin:source|admin|unknown}`, and nonnegative integer `contentRevision`. Metadata is never accepted as arbitrary client input; ownership stays internal. Existing source/sourceId/sourceUrl identity and archived state are preserved. No new collection/index/dependency is needed.
- **Admin PATCH proposal:** require a revision alongside the existing content allowlist; expose revision/date provenance in deliberate DTOs and update the existing Admin API client/form. Compare normalized stored values to submitted values before marking overrides: the current form submits unchanged fields too. Only actual changes become overrides; an edited date has confirmed *Admin* provenance, not a claim that upstream confirmed it. Empty/no-change updates need explicit agreed revision behavior. No automatic reset of overrides; a reset workflow is a separate product decision.
- **Sync proposal:** new sourced rows start reviewed with no overrides; existing unreviewed rows are frozen for content refresh. For reviewed rows, update eligible non-overridden fields; all date candidates are validated together with preserved manual values. If that merged date tuple is invalid, skip the conflicting date update and record sanitized source/record/reason using current operational logging; never coerce another manual date to make the write pass. Source adapters must identify authoritative versus inferred dates explicitly; invalid/reversed candidates are skipped rather than silently shifted.
- **Concurrency proposal:** all content writers, including supported legacy Devpost sync functions, read revision and validate the complete merged tuple, then atomically update by ID+revision and increment it. Legacy missing revision is treated as0 through an explicit compatibility predicate. A stale Admin edit returns409 and retains its draft until reload; a stale sync write skips/reloads under a bounded policy. Archive/restore continue editing only archived, independently of content revision; test that neither path overwrites the other. Approval must settle whether per-field merge or any stale content revision produces409; recommendation is deterministic whole-content CAS for this student project.
- **Date consumption proposal for approval:** confirmed deadline dates qualify for openOnly; unknown/inferred deadlines do not assert that registration is open. Show source/provenance labels; sort reliable deadlines first and uncertain/unknown dates afterward, stably by ID; Calendar omits unknown deadlines and labels any displayed inferred milestone. An explicit decision is still needed on whether inferred dates appear in Calendar at all and how date-only precision/timezones are represented. Do not synthesize source-confirmed dates from an unrelated field.
- **Legacy-data plan:** dry-run inventory on an authorized test copy, export IDs/source identity/dates without secrets, compare documented upstream evidence and curator decisions. Missing metadata means unknown/unreviewed, never auto-assume no Admin edits. Review affected rows/fields with the owner, produce an idempotent additive migration and backup/rollback plan, verify counts/IDs/archive values, run on a disposable copy first, then request separate approval before any real migration. If ownership cannot be recovered, freeze those existing rows; new records may use the new policy after approval. Rolling back code must also stop old sync writers from overwriting protected records; metadata alone cannot protect against an old deployment.

Approval checklist for this design: field override/reset semantics; legacy freeze/review policy; date authority/precision and filtering/Calendar behavior; revision request/response and409 policy; additive migration and rollout order. None is silently finalized by CQ2. Required tests: Admin-edit→sync with untouched-field refresh, repeated/racing sync, archive preservation, missing/date-only/reversed/timezone adapters, saved/filter/calendar labels, concurrent PATCH and sync/edit on a replica set, legacy revision0 and unchanged updates, client409 draft/reload.

## Finding-by-finding disposition

| CQ1 ID | Status | Implementation / remaining work |
| --- | --- | --- |
| 01 | BLOCKED | Ownership schema/legacy policy designed only; automatic overwrite risk remains. |
| 02 | BLOCKED | Provenance/API/filter/calendar design only; existing inferred dates remain unchanged. |
| 03 | BLOCKED, now CONFIRMED | Controlled real-DB concurrent PATCH reproduction below; revision/conflict implementation requires approval. |
| 04 | RESOLVED in repository | Blueprint adds required secret placeholder and explicit trustProxy false; guide aligned. Host presence/deploy remains unverified. |
| 05 | RESOLVED | Public-team route catches expected404 with fixed safe message; other errors retain existing handler. |
| 06 | RESOLVED in implementation | Route/user/session identity + mounted guards for reads/mutations; invite version invalidates stale status/visibility results; duplicate ref guards; reset busy/error state and clipboard cleanup. Browser authenticated acceptance pending. |
| 07 | RESOLVED | Five frontend cases and documented backend fixture debt maintained with downstream coverage, no skipped/deleted tests. |
| 08 | RESOLVED in repository/local DB | Await User/Registration/Hackathon/AuthRateLimit/Team/TeamJoinRequest init before app/listen; failure prevents startup. Existing index definitions unchanged. Host/legacy data preflight still required. |
| 09 | RESOLVED | Saved list batch IDs + Map; reused serializer/projection; verified empty/single/multi, archived/null/status/order/owner. |
| 10 | DEFERRED, potential | Loader cancellation/rescan coverage restored; same-count cross-page snapshot guarantee needs separate evidence/API decision. No snapshot claim. |
| 11 | DEFERRED, potential | Requires actual host ingress/proxy/quota evidence; trustProxy false retained. |
| 12 | DEFERRED | PD07 enabled/drain/freshness operational policy remains open; no sync scheduler semantics changed. |
| 13 | DEFERRED, potential | PD04 archived acquisition decision required; existing authorization preserved. |
| 14 | PARTIAL | Five dead TODO files deleted; Foundation retained because owner intent for legacy health/dev workflow is unresolved. No bundle saving claimed. |
| 15 | DEFERRED P3 | Saved optional topic/format DTO unchanged; no unapproved API expansion. |
| 16 | RESOLVED | API_SPEC canonical invite/request/visibility routes, retired email lookup, provisioning guide, API catalog/OpenAPI follow-up aligned. |
| 17 | DEFERRED trade-off | Bundle splitting needs measured benefit; existing warning retained. |
| 18 | DEFERRED trade-off | Domain UI/dialog ownership retained; no universal abstraction or visual redesign. |

## Correctness, cleanup and removal evidence

- Scoped404 handling preserves `{message}` errors and `{data}` success, genuine internal500, CORS403 and optional guest/auth visibility. No global error-policy rewrite. Invalid ID400, active empty200, missing/archived404 and private-team exclusion verified with HTTP doubles and/or actual DB.
- TeamDetail reuses one `isCurrent` predicate across route/session/mount lifecycles, guards success/error/finally, resets local busy state for the new context and gates rapid submits with refs. A→B→A is a new identity; logout invalidates pending work even before rerender. Invite status errors are visible; late status cannot erase a generated code, visibility changes invalidate old invite responses. Existing Task editor, filtering, review, permission and focus behavior retained in targeted tests. Backend authorization was not replaced by these UI checks.
- Removed exactly `frontend/src/features/teams/{TeamForm,MemberList}.jsx` and `frontend/src/features/tasks/{TaskBoard,TaskCard,TaskForm}.jsx`: each contained a single TODO comment, with no exports or behavior. Rechecked imports, dynamic imports/globs, App/main routes, Vite/package config, tests, scripts and repository references before deletion. Only historical design/owner docs referenced these candidates; TEAM_ASSIGNMENT now points to actual pages. Build remains179 modules, consistent with unreachable placeholders. Historical audit evidence is retained.
- Foundation, legacy Devpost helpers, usePersonalData, dynamic CSS variants, brand assets/licenses and dependencies retained. No other unused symbol was confirmed to justify removal. No shared App.jsx/app.js/.env.example change was necessary.

## Performance evidence and database readiness

| Saved records | Before domain reads | After domain reads | Evidence |
| --- | --- | --- | --- |
| 0 | 1 | 1 | Original controller instrumented before edit; final model-boundary + actual DB checks |
| 1 | 2 | 2 | Same boundaries; no empty batch query |
| 5 | 6 | 2 | Registration list1 + Hackathon batch1; exact actual MongoDB command count after edit |

Counts exclude authentication reads. Before values were measured against the original controller with model counters, not inferred latency. After values use both model counters and driver `commandStarted` filtered to registrations/hackathons `find`. No representative network/load benchmark was available; latency unmeasured. List remains unpaginated server-side with existing client pagination; no filter/order/response/pagination contract changed. Creation/status updates retain their required single-record lookup.

`backend/scripts/check-cq2.js` refuses anything except a dedicated loopback `hackathonhub_cq2_test_*?replicaSet=cq2` database and checks emptiness with the native client before importing models. It uses random fixture secrets, startup without the executable scheduler, actual MongoDB8.0.40 replica set on127.0.0.1:27129, and no dotenv/provider calls. Binary came from [official MongoDB releases](https://www.mongodb.com/try/download/community-edition/releases); tooling was outside the repository. The freshly owned DB was dropped and temporary MongoDB process stopped after verification. No production access, destructive migration or new application index was performed.

Actual Team unique `(hackathonId,memberIds)` and pending TeamJoinRequest unique `(teamId,userId)` index/options verified; duplicate inserts reject11000. A separate legacy fixture collection deliberately contains duplicate membership rows: building existing indexes fails11000 and both records remain, supporting fail-before-listen rather than destructive repair. Unit seam tests additionally defer Team readiness and reject Team/TeamJoinRequest init failures before listen. Existing DBs still need owner-approved duplicate/index preflight on a test copy; fresh local readiness does not certify host readiness. No speculative index added.

Temporary-tooling cleanup limitation: automatic approval review rejected deletion of the downloaded portable MongoDB/test data files with reason `blocked by policy`. They remain under `C:/Users/nguye/AppData/Local/Temp/hh-cq2-l0g32p04/` (MongoDB archive/extraction and stopped process data/log files). The application test database was already dropped, the owned MongoDB process stopped and port27129 verified without a listener. Baseline/evidence snapshots are also retained in that temporary folder. No deletion retry or unrelated file cleanup was performed.

**CQ1-03 reproduction:** barrier around two actual `Hackathon.findById` snapshot reads, real documents and real saves through the unchanged controller. Starting deadline `2027-01-01T00:00Z`, start `2027-01-02T00:00Z`: PATCH A moves deadline to Jan2, PATCH B moves start to Jan1 12:00. Each validates against its snapshot; final document has deadline > start. Both operations succeed. This confirms the suspected race under controlled interleaving, not its production frequency. The invalid disposable record is removed with the test DB; application fix was explicitly not authorized.

## Test drift and verification results

| Baseline case | Final disposition / restored downstream evidence |
| --- | --- |
| B1/TC-124 Saved MB-T06 | PASS; proper context owner/loaded/mutation fixture, current segmented tabs/search/buttons. Combined filter/reset preserves tab, status/remove/reload and confirmation tested; added0/1/N page, clamp, duplicate-submit, failure and owner-change cases. |
| B2/TC-144 RegistrationsContext | PASS; current eligibility/session source expectations plus actual provider handler tests for guest/incomplete/completed/legacy Admin, session generations, pre-mutation list invalidation, reload, cancellation and disposal. Wizard CAS/completion assertions retained. |
| B3/TC-157 Calendar events | PASS; deadline-only contract, invalid/missing refs and legacy statuses, stable sort, archived URLs, Saved+Team dedupe and four Task statuses tested. |
| B4/TC-158 Calendar grouping | PASS; current registration/task deadline types cross local month/year boundary; local time/day and empty-month assertions retained. |
| B5/TC-160 Calendar route/loader | PASS; protected/onboarding route/navigation/current loader checks retained; new real-loader tests cover all three sources,51 tasks/two pages, one rescan, repeated inconsistency, malformed/error data and abort/session cancellation without partial return. |

Backend debt: foundation now supplies mandatory rate-key config and the complete index-init seam; CLI failure tests reach the local closed-port driver path using fixture env. D05 now models saved prerequisite, checks batch privacy and rejects missing registration before creation. G-T04 tests actual current invite/request routes with incomplete caller403 and no writes; it no longer calls the removed add-email handler. No production credentials or provider submission involved. Original SP3/UI3 FAIL records remain historical evidence.

| Executed check | Result / limits |
| --- | --- |
| Initial Group A CQ2 HTTP fixture + TeamDetail bounded run |1/1 backend +10/10 frontend PASS; HTTP/model doubles and deterministic hooks, not browser/DB |
| Readiness/batching + foundation |20/20 PASS |
| Frontend drift/provider/Calendar group |37/37 PASS |
| Backend D/G maintenance |17/17 PASS |
| Final relevant backend run |46/46 PASS: cq2, foundation, team, featureRefinement, hackathon, profile-d, profile-g |
| Final relevant frontend run |68/68 PASS: product, profile-g/d/polish/f, authValidation, navigation, dialogFocus, task refinement, Detail sections, Calendar and loader |
| Subsequent affected TeamDetail checks after visibility-version tightening |11/11 PASS (includes one added case); added case rechecked after correcting its visibility fixture. Union69 distinct frontend cases; no additional application change after final build |
| Isolated real MongoDB/API verifier |53 assertions satisfied, including the expected unresolved date-race reproduction; no full-system/race acceptance claim |
| Frontend production build |PASS179 modules; final JS543.79kB/gzip162.12kB, CSS77.82kB/gzip16.00kB. Old chunk>500kB warning retained. Baseline JS542.21kB; no bundle reduction claim |
| Backend build / lint |No backend build script; relevant JS syntax/load exercised by tests and `node --check`. Neither package has lint script; lint not claimed |
| Native Edge local smoke |Guest Saved and Calendar navigation remain on login. Existing local tabs lacked authenticated session; no credential entry, fake auth/session injection or live business write. Signed-in TeamDetail/mutation smoke BLOCKED; SSR/handler/DB evidence does not replace it |

Commands: from backend, `node --test test/cq2.test.js test/foundation.test.js test/team.test.js test/featureRefinement.test.js test/hackathon.test.js test/profile-d.test.js test/profile-g.test.js`; from frontend, corresponding12 files above with `node --test`, then `npm run build`; DB verifier `CQ2_TEST_URI=<dedicated-loopback-test-db> node backend/scripts/check-cq2.js`. Do not run DB verifier against a reused environment. Bounded runs reuse unchanged valid results rather than claiming one whole-system suite. Vite tooling still reported occupied HMR port24678/reoptimization in some test runs; assertions exited0. No console-clean or full E2E claim.

## Contract and security review

ObjectId/UTC/JSON shapes and DELETE200 `{data:null}` retained; Saved select string byte-identical, missing H stays null, archived stays available in saved records, legacy preparing normalizes saved. API_SPEC and OpenAPI document the intended missing/archived404 fix; all other boundaries remain. Authentication/admin/onboarding guards and Team transactions remain unchanged. Actual outsider Admin team access404, Saved mutation ownership404, private team exclusion and duplicate409/11000 checks passed. Secrets stay outside Git; blueprint contains placeholders only, trustProxy false. Dependencies/lockfiles, source adapters, migrations and application schema are unchanged. Secure primitives are used through existing libraries only.

## File inventory and preservation

Relative to the saved **dirty start-of-CQ2 snapshot**, **19 modified,4 added,5 removed**; these are CQ2 counts, not all pending Git changes. All other pre-existing files were hash-preserved. `git diff --check` and OpenAPI JSON parsing passed; local links and import resolution checked. No reset/stash/discard or generated build output staged/committed.

| Change | Exact paths (relative to repository root) |
| --- | --- |
| Modified backend source3 | `backend/src/controllers/registration.controller.js`, `backend/src/routes/hackathon.routes.js`, `backend/src/server.js` |
| Modified backend tests3 | `backend/test/foundation.test.js`, `backend/test/profile-d.test.js`, `backend/test/profile-g.test.js` (also removed its now-unused mongoose import) |
| Modified frontend4 | `frontend/src/pages/TeamDetail.jsx`, `frontend/src/features/product/productIntegration.test.js`, `frontend/src/features/profile/profile-g.test.js`, `frontend/src/features/schedule/calendar.test.js` |
| Modified config1 | `render.yaml` |
| Modified docs5 | `docs/API_SPEC.md`, `docs/DEPLOYMENT_GUIDE.md`, `docs/PROGRESS.md`, `docs/TEAM_ASSIGNMENT.md`, `docs/CQ1_CODE_QUALITY_AUDIT_AND_CQ2_HANDOFF.md` |
| Modified submission3 | `submission/catalogs/API_CATALOG.md`, `submission/technical/openapi.yaml`, `submission/verification/DEFECT_REGISTER.md`; current follow-ups retain historical evidence |
| Added4 | `backend/scripts/check-cq2.js`, `backend/test/cq2.test.js`, `frontend/src/features/schedule/calendarLoader.test.js`, `docs/CQ2_IMPLEMENTATION_AND_CQ3_HANDOFF.md` |
| Removed5 | `frontend/src/features/teams/TeamForm.jsx`, `frontend/src/features/teams/MemberList.jsx`, `frontend/src/features/tasks/TaskBoard.jsx`, `frontend/src/features/tasks/TaskCard.jsx`, `frontend/src/features/tasks/TaskForm.jsx` |

## CQ3 handoff and blockers

1. Obtain explicit approval for the design/legacy choices above before implementing CQ1-01/02/03; then verify Admin-edit→sync, date provenance/filter/Calendar, CAS and sync/edit races on a disposable replica set. Date race is now confirmed and remains a correctness blocker; no existing inferred date or overwrite protection was repaired by this CQ2.
2. Repeat signed-in affected browser flows with legitimate safe sessions; Team A→B→A delayed invite/status/revoke, logout/new session, visibility/review/error/finally and Task editor/board permissions. Use disposable fixtures for writes. Cover Saved0/1/N/empty/error/status/remove, Calendar>50 tasks/deduplication/session cancellation. Current guest-only smoke cannot close this gate.
3. Carry CQ1-10/11/12/13, PD04/PD07, actual DB race/legacy-index and host/proxy/mailbox evidence forward. Review staging ingress and rate quotas before any trust-proxy change. No production duplicate scan/deploy/secret presence verification was attempted.
4. Reuse [UI3/UI4 handoff](ui-consistency-audit/11_UI3_VERIFICATION_AND_UI4_HANDOFF.md) and [CQ1 CQ3 matrix](CQ1_CODE_QUALITY_AUDIT_AND_CQ2_HANDOFF.md#11-cq3-verification-handoff): Admin live, Auth/Onboarding/token flows, complete functional/security regression, role/state matrix, keyboard/focus/accessibility/zoom/contrast, responsive/visual at1440/1024/768/390px and final build/test acceptance. Preserve Task equal desktop rows/mobile natural height, Saved container grid and shared UI1–UI3 decisions.
5. T01–T08/Q13/Q14, module Finals, migration/FR-05.3 and user visual acceptance remain open as previously recorded. Foundation owner intent is unresolved. CQ3 is ready for planning/verification with these explicit blockers; it is not started or accepted. Next authorized action is review of this report/design, not automatic implementation, commit/push/deploy.
