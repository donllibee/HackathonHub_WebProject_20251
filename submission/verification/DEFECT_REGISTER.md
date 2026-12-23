# Defect & Finding Register

Ngày 2026-12-22; source `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**

| BUG-ID | Related AUD/GAP | Severity | Module | Reproduction | Expected | Actual | Evidence | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BUG-SP3-01 | GAP-17 | P2 | Public teams/error | TC-169 GET missing active match | Business404 | HTTP500 | [HTTP](../evidence/api-database/public-teams.json) | Confirmed Application Defect; OPEN, no fix authorized |
| BUG-SP3-02 | GAP-03 | P2 test | Calendar | TC-157/158/160 | Tests match current deadline-only/new loader design | Old event/key/loader assertions FAIL | [FE TAP](../evidence/automated-tests/frontend.tap) | Test Drift; OPEN |
| BUG-SP3-03 | GAP-03/05 | P2 test | Foundation | TC-031/032/034 | Fixture supplies current required config; intended startup path reached | Missing rate secret rejects first | [BE TAP](../evidence/automated-tests/backend.tap) | Fixture Issue/Test Drift; OPEN |
| BUG-SP3-04 | GAP-03/04 | P2 test | Teams/privacy | TC-067/097 | Fixture covers Registration and current invite/request flow | Unmocked query10s timeout; removed add function | [BE TAP](../evidence/automated-tests/backend.tap) | Fixture Issue/Test Drift; OPEN |
| BUG-SP3-05 | GAP-03 | P2 test | Saved | TC-124 | Current controls/handlers tested | Stops at old schedule-link assertion | [FE TAP](../evidence/automated-tests/frontend.tap) | Test Drift; OPEN; downstream unverified |
| BUG-SP3-06 | GAP-05 | P3 test | Onboarding | TC-144 | Behavior-based owner/onboarding check | Equivalent eligibility source text differs | [FE TAP](../evidence/automated-tests/frontend.tap) | Test Drift; OPEN; not runtime defect |

Severity là triage verification của SP3, không rubric mới. Không duplicate AUD-01–13: giữ [existing finding register](../../docs/final-review/10_FINDINGS_AND_REFINEMENT_ROADMAP.md) làm canonical. AUD-04 fresh blueprintthiếu rate-key prerequisite được đối chiếu source/config; không chứng minh production outage. AUD-03/05/06/07/08/10/12 vẫn thiếu current DB/browser/host reproduction. Environment blocker riêng: unknown test DB, mailbox/host/approved NFR target. Không kết luận application defect từ lỗi fixture hoặc source-string assertion. Proposed next scope: cập nhật test drift/fixtures và sửa GAP-17 chỉ khi được yêu cầu riêng; sau đó rerun affected cases, không đổi business requirements.

## CQ2 follow-up (2026-12-23)

Historical expected/actual/evidence above are retained. Current disposition: BUG-SP3-01 fixed (scoped404 + HTTP/real-DB checks); BUG-SP3-02/05/06 five frontend drift cases PASS with downstream behavioral coverage; BUG-SP3-03 foundation config/index fixture PASS; BUG-SP3-04 current Team prerequisite/privacy/invite-request fixture PASS. See [CQ2 consolidated report](../../docs/CQ2_IMPLEMENTATION_AND_CQ3_HANDOFF.md) for exact bounded runs, limitations and remaining acceptance gates. This does not close SP3 Final or CQ3.
