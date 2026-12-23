# API & Database Test Report — Checkpoint 1

Ngày 2026-12-22; source `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**

API catalog54operations giữ nguyên. Không tuyên bố đã gửi đủ54operation hoặc full OpenAPI compliance. Existing admin/profile/auth/schedule/foundation HTTP tests đi qua real local Express + model doubles; validation/DTO/role/error/health assertions chỉ trong scope từng named TC ([matrix](TEST_EXECUTION_MATRIX.md)). API coverage hiện là selected scenario coverage, không54/54 runtime coverage.

TC-169 / API-12 / FR-13 / NFR-10 / BM-15: GET /api/hackathons/:id/public-teams, không Bearer; Hackathon.exists nhận đúng {_id, archived:false} và trả null. Controller throws404; global handler returns **500**, safe JSON message. Business expected404: **FAIL**, GAP-17 application defect. [Sanitized HTTP evidence](../evidence/api-database/public-teams.json), [isolated reproduction](scripts/public-teams.cjs). No real missing/archived persisted fixture; archived branch excluded by query, actual archived DB verification BLOCKED. Hợp đồng OpenAPI SP2 mô tả actual500 không biến lỗi nghiệp vụ thành PASS.

| Database item | Status | Evidence boundary |
| --- | --- | --- |
| Required fields/enums/declared indexes | Selected automated schema assertions PASS theo ledger | Mongoose model validation/declarations, chưa server introspection |
| Actual collection names/indexes/unique/TTL | BLOCKED | Không dedicated DB đã xác minh |
| References/transaction/atomic CAS/concurrency | BLOCKED (real DB) | Mock conditional-update assertions không chứng minh DB races |
| AUD-03/05/06/07/08 | OPEN; DB reproduction BLOCKED | Không tự đóng findings bằng mock/static |
| REG migration applied state | BLOCKED | Script hiện có; không dry-run/apply trên development/production |

Không connect/write/seed/drop/collection cleanup. Persistent fixture count0; không có fixture tồn đọng do SP3.12 DB script suites không chạy, không cộng như12 test case. Historical H01–H13 vẫn historical; không nâng PASS hiện tại.
