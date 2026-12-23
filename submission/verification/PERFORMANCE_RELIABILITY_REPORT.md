# Performance & Reliability — Checkpoint 1

Ngày 2026-12-22; source `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**

SP3.G **NOT RUN**: chưa latency benchmark/load test/Lighthouse. Không suy performance từ node:test duration hoặc vài request HTTP. NFR-04 chưa target được duyệt; dataset/concurrency/duration/latency là Proposed Target trong [plan](TEST_EXECUTION_PLAN.md). Chưa có avg/p50/p95/error-rate/throughput hay score để báo.

Reliability selected current evidence: TC-023–030 PASS localHTTP/doubles sau config retry, fixture source-failure/overlap tests PASS; startup TC-031/032/034 FAIL fixture trước intended path. Không actual DB uptime/restart/network/cold-start recovery. Hosting/network latency chưa đo.

Khi tiếp tục: production build/preview, chọn Discovery/MyTasks/Calendar, Chrome DevTools Lighthouse desktop/mobile, ghi browser/version/route/auth/environment và export JSON/HTML; ghi Performance/Accessibility/BestPractices/SEO thực tế nếu áp dụng. Không install dependency hoặc benchmark production. Target approval không bắt buộc để ghi baseline an toàn, nhưng cần DB fixture và runtime verified trước.
