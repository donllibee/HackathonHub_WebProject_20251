# Security Test Report — Checkpoint 1

Ngày 2026-12-22; source `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**

Existing auth/admin/profile/schema/HTTP negative tests được tái sử dụng; chưa penetration test/full security assurance. Mọi PASS chỉ áp named-case scope; source checks không phải browser hoặc DB evidence. [Per-TC results](TEST_EXECUTION_MATRIX.md), [backend TAP](../evidence/automated-tests/backend.tap).

| Controls | Current verification | Residual limitation |
| --- | --- | --- |
| BM-01–03 credential/session | Auth token/DTO/input tests; password/session conditional fixtures trong profile suites | Real DB revocation/concurrent consume chưa verified |
| BM-04–07 auth/RBAC/team/onboarding | Local auth/admin/profile HTTP and handler assertions | TC-067/097/144 drift/fixtures; complete membership E2E/races BLOCKED |
| BM-08 input/data bounds | Existing validators, invalid IDs/body/whitelists/search/schema tests | Selected branches, chưa exhaustive operation coverage |
| BM-09–10 quota/recovery/email/invite | Fixture provider/limiter/CAS/expiry tests trong auth/profile-f | Real quota persistence/race/mail delivery BLOCKED; register quota chưa có |
| BM-11 CORS/config | TC-023–030 PASS after test config; TC-031/032/034 fixture FAIL | AUD-04 missing blueprint rate secret remains static finding; host/proxy identity unknown |
| BM-12–13 privacy/render links | Privacy DTO/unit/SSR/source assertions | Browser/privacy actor matrix, contrast/focus chưa verified |
| BM-14 integrity | Schema/CAS/model-double assertions | Actual indexes/transactions/races BLOCKED |
| BM-15 errors/readiness | Sanitized health/error selected tests PASS; TC-169 status handling FAIL | public teams error500; deployment readiness unknown |

Control implementation không đồng nghĩa control fully verified. Không claim absolute security, không đo cryptographic hardness. Không dùng account/token thật; no brute-force thật, no production probing, no email delivery. Giữ AUD-12 proxy/NAT identity open. Security readiness UNKNOWN cho release hiện tại; GAP-05 vẫn mở.
