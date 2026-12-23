# Evidence Index — Checkpoint 1

Ngày 2026-12-22; source `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**

| EV-ID | Type | Description | Related TC/FR/NFR/BM | Baseline | Environment | Path | Date |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EV-001 | Current Runtime / Automated | Initial BE109cases:96PASS/13FAIL | TC-001–109; see ledger | b35dc0e | Node24 Windows; doubles/localHTTP | [backend TAP](../evidence/automated-tests/backend.tap) | 2026-12-22 |
| EV-002 | Current Runtime / Automated | FE51cases:46PASS/5FAIL | TC-110–160; see ledger | b35dc0e | Vite harness/unit/SSR/source | [frontend TAP](../evidence/automated-tests/frontend.tap) | 2026-12-22 |
| EV-003 | Current Runtime / Automated | Retry8cases PASS after synthetic config | TC-023–030; NFR-07/09/10; BM-11/15 | b35dc0e | LocalHTTP/doubles | [retry TAP](../evidence/automated-tests/foundation-config-retry.tap), [command](../evidence/automated-tests/foundation-config-retry.json) | 2026-12-22 |
| EV-004 | Current Runtime / Automated | Missing active H HTTP500, business expected404 | TC-169; FR-13; NFR-10; API-12; BM-15 | b35dc0e | RealHTTP + exists double; noDB | [JSON](../evidence/api-database/public-teams.json) | 2026-12-22 |
| EV-005 | Execution metadata | Exact files/commands/durations/exits | TC-001–160 | b35dc0e | Node/Windows | [execution](../evidence/automated-tests/execution.json) | 2026-12-22 |
| EV-006 | Consolidated ledger |169 unique entries; final statuses + limits | All TC; FR/NFR per-row | b35dc0e | Per row | [results](../evidence/automated-tests/results.json), [matrix](TEST_EXECUTION_MATRIX.md) | 2026-12-22 |
| EV-007 | Current Static Evidence | Runtime/db/scheduler/config safety preflight and app diff | NFR-03/07/09; AUD-04/13 | b35dc0e | Local files/config key names only | [plan](TEST_EXECUTION_PLAN.md) | 2026-12-22 |
| EV-008 | Current Static Evidence | Counts/IDs/links/metadata/Markdown/script syntax/scope/narrow sensitive patterns | All TC; NFR-08 | b35dc0e | Local documentation checks | [consistency](../evidence/automated-tests/consistency.json) | 2026-12-22 |

EV-006 là consolidation của EV-001–004, không thêm execution. Date áp execution ngày22/12/2026 Asia/Saigon; log times/durations không phải performance baseline. H01–H13 trong [inventory](../catalogs/TEST_INVENTORY.md) là Historical Runtime Evidence, không cộng Current PASS. SP2 VALIDATION giữ Current Static Evidence theo source; full validator/Mermaid chưa verified. Không screenshot/Lighthouse/DB dump/mailbox/host artifact ở checkpoint này. No fabricated evidence; không tạo evidence directories rỗng.

TAP artifacts được sanitize workstation paths thành workspace placeholder và trim trailing whitespace; giữ assertion/error/status/duration. Không có production credential/token/URI trong captured evidence; narrow-pattern scan không thay comprehensive secret audit.
