# Functional Test Report — Checkpoint 1

Ngày 2026-12-22; source `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**

160 existing named cases:150PASS/10FAIL sau retry8 config-only cases; plus TC-169 FAIL nghiệp vụ public teams. Functional/security/integration categories overlap; chỉ ledger tổng được cộng. [All expected/actual/related IDs/evidence](TEST_EXECUTION_MATRIX.md).

| Flow | Current evidence | Limitation |
| --- | --- | --- |
| Authentication/account/onboarding/profile | auth/auth-enhancement/profile* và FE auth/profile existing tests | Doubles/SSR/source; TC-031/032/034 config fixture lỗi; TC-144 source assertion drift. Real DB/session/mail E2E chưa có |
| Discovery/tracking/Admin | hackathon/admin-final; productIntegration và navigation | Unit/mockHTTP/component handlers; TC-124 Saved case dừng ở link assertion cũ, downstream filter/mutation chưa được chứng minh bởi case đó |
| Team/membership | team input/profile privacy/productIntegration Teams selector | TC-067 unmocked Registration query timeout; TC-097 removed add API; DB membership races/T05 BLOCKED |
| Task/review/MyTasks | productIntegration handler cases và input validators | Không persisted lifecycle/E2E; T06 BLOCKED |
| Calendar | TC-156/159 PASS; TC-157/158/160 FAIL drift; other productIntegration cases in ledger | Deadline-only keys and new loader differ from legacy tests; no current browser/full paging DB proof |
| Public teams unavailable Hackathon | TC-169 actualHTTP500 vs expected404 | Confirmed controller→global handler defect; DB match simulated |

GAP-03 đã có current run evidence cho productIntegration nhưng chưa đóng: TC-124 FAIL; Calendar3 failures và missing browser/DB acceptance vẫn mở. Không sửa expectation/source để nâng PASS. Case FAIL không đồng nghĩa mọi assertion trong case đều đã chạy.
