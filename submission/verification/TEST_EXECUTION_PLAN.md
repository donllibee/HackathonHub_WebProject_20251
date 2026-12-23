# SP3 Test Execution Plan

Ngày 2026-12-22; source `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**

Tiếp tục source baseline SP1/SP2 b35dc0e, không delta application. Working tree ban đầu: docs/PROGRESS.md modified và submission/ untracked; bảo toàn toàn bộ. Đọc checkpoint, IMPLEMENTATION_PLAN (Phase6/T01–T08), catalogs/SP2 validation và source/test dependencies liên quan. Đây là verification theo yêu cầu SP3, không Phase sản phẩm mới.

| Preflight | Actual | Decision |
| --- | --- | --- |
| Runtime/dependencies | Node24.24.0/npm11.21.3; cả hai node_modules có; 25files load/run | Không install/update; manifests và lockfiles giữ nguyên |
| Commands | backend node --test; frontend không có npm test script | Explicit15 BE +10 FE files; see execution.json |
| Database isolation | backend/.env không explicit database pathname; không có inherited TEST DB key | Không connect/write/migration; không coi implicit/default DB là dedicated test DB |
| Env inspection | Chỉ output key names và tên DB/implicit; không lưu raw values/URI | Không sao chép .env vào evidence |
| Ports | Test HTTP listen0 trên127.0.0.1; FE Vite harness do tests quản lý | Không chạy persistent dev server; planned5173/5000 chưa dùng |
| Scheduler | CLI server.js tự startup sync; không có safe env-off | Không chạy normal CLI thành công; existing startup failure tests dùng URI rỗng/closed loopback port; fixture scheduler nhận injected run/timer |
| Mail/external | Inherited DB/provider secrets bị loại khỏi runner; recovery/email-change off ở process mặc định | Provider tests tự inject doubles; không delivery/live source calls |
| Fixture cleanup | Chỉ in-memory doubles, no persistent fixture | All child test commands exited; reproduction closes server/restores model |

Risk-based matrix và expected/actual/status/IDs: [execution matrix](TEST_EXECUTION_MATRIX.md), [machine ledger](../evidence/automated-tests/results.json). P0 ưu tiên security/privacy/integrity; P1 core functional; P2 integration/UX; P3 supplementary chỉ khi gap có giá trị. Không đặt minimum case quota. Tái sử dụng160 existing cases thay vì tạo lại.

[Run metadata](../evidence/automated-tests/execution.json): một batch cho mỗi module. TC-023–030 retry đúng8 case vì Environment Issue được giải quyết bằng key giả; [retry command/reason](../evidence/automated-tests/foundation-config-retry.json). TC-031/032/034 dùng validEnv riêng bên trong test thiếu config nên không thể sửa bằng inherited env; không sửa test cũ. No full regression rerun.

12 existing DB suites trong TEST_INVENTORY đều BLOCKED do chưa verified database/isolation; không chạy check-atlas/auth/teams/mvp/migration/seed. Các suite có cleanup rộng cần review lại trước cấp fixture namespace; không mặc định chúng an toàn khi chỉ đổi dbName. Actual indexes/constraints/transactions/TTL/races/REG migration chưa kiểm chứng.

NFR-04 chưa có approved threshold. **Proposed Target**, chờ duyệt: dedicated DB 200Hackathons/20Teams/200Tasks, synthetic accounts; Discovery/MyTasks/Calendar +1 safe fixture mutation; warm-up5 requests/route, concurrency2, duration30s/route, local p95≤1000ms, error0%. Ghi hardware/dataset/count/duration/avg/p50/p95/error/throughput. Calendar là multi-request client aggregation nên cần đo total retrieval riêng với API latency. Chưa đo; không gắn PASS/FAIL theo đề xuất.

Checkpoint1: hoàn thành phần A–E khả thi; dừng vì cần test DB/mailbox/hosting evidence và performance decision. F–I/Final NOT RUN theo execution gate. Không source/test-old/config/dependency changes, commit/push/deploy. Xem [acceptance checkpoint](ACCEPTANCE_REPORT.md) và checklist thao tác tối thiểu.
