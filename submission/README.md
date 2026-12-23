# Submission Preparation — SP1 và SP2

Current follow-up (2026-12-23): [CQ3 Lite final verification](../docs/FINAL_PROJECT_VERIFICATION.md) records frontend78/78, backend116/116 and final build PASS on the uncommitted working tree, repository cleanup and remaining acceptance blockers. Historical SP1–SP3 counts/baselines below are preserved; CQ3 does not certify full submission or deployment readiness.

**SP2 — TECHNICAL DOCUMENTATION COMPLETED — READY FOR SP3**

SP1 đã hoàn tất và được giữ như baseline bên dưới; SP2 không tự mở SP3.

Ngày 2026-12-22. Kiểm kê Documentation Only để tái sử dụng cho hồ sơ môn IT4409. Trạng thái trên nghĩa là đã hoàn thành SP1 và có thể bắt đầu SP2 khi được yêu cầu; không phải xác nhận sản phẩm/release/checklist môn đã nghiệm thu. Không tự chuyển SP2.

Baseline source: `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6` (`main` lúc bắt đầu, working tree sạch); branch `docs/submission-preparation`. Local main/origin/main bằng nhau theo refs có sẵn, không fetch. Review gần nhất dùng để reuse: `623a5ffa3543a326ef88970ff7da9be0f83a9a79`; R0–R3 cũ: `1647431`. Mọi source path tương đối được hiểu tại HEAD baseline; PROGRESS chứa checkpoint mới chưa commit.

- [Project Inventory](PROJECT_INVENTORY.md): scope, baseline/delta, actors/modules/stack/architecture/services/deploy và thống kê.
- [Requirements](catalogs/REQUIREMENTS.md): TN/MT/FR/NFR/BP.
- [Screen Catalog](catalogs/SCREEN_CATALOG.md): MH và dialog phụ; danh sách evidence cần SP3.
- [API Catalog](catalogs/API_CATALOG.md): API method + route, quyền và convention.
- [Data Model Catalog](catalogs/DATA_MODEL_CATALOG.md): models/collection names, embedded/refs/indexes/migration.
- [Security Catalog](catalogs/SECURITY_CATALOG.md): BM controls, enforcement và giới hạn verification.
- [Test Inventory](catalogs/TEST_INVENTORY.md): TC cases, script suites, historical ledger H01–H13.
- [Traceability Matrix](catalogs/TRACEABILITY_MATRIX.md): liên kết trung tâm FR/NFR với artifacts.
- [Submission Gap Analysis](SUBMISSION_GAP_ANALYSIS.md): GAP-01–16 và phân việc SP2–SP Final.

## Quy ước evidence và counting

VERIFIED = đã kiểm tra source/evidence tương ứng; hậu tố `(static)` chỉ code path, không runtime acceptance. DOCUMENTED = tài liệu ghi nhưng chưa đủ kiểm chứng; PARTIAL = một phần; PLANNED = đề xuất; NOT IMPLEMENTED = chưa có; UNKNOWN = thiếu thông tin; NOT APPLICABLE/N/A = không áp dụng, kèm lý do. TBD = còn thiếu mục cụ thể. Không đồng nhất status implementation với kết quả kiểm thử.

Test results dùng PASS/FAIL/BLOCKED/NOT RUN. Current source inventory gắn HEAD trên; tất cả168 TC entries NOT RUN trong SP1. Historical Result gắn báo cáo/ngày/baseline riêng tại Test Inventory; không kế thừa PASS cho release hiện tại. Những chỗ report không ghi exact executed SHA được ghi rõ; không tự dựng provenance. Static documentation checks có kết quả riêng, không cộng vào application TC count.

ID canonical khai báo ở cột đầu của mỗi catalog, tái sử dụng ở Matrix. Unit đếm:27 FR,10 NFR,21 màn độc lập (không redirects/Board variant),54 API operations gồm health,7 model/collection names suy ra,15 controls,160 named automated cases +8 manual gate scenarios =168 TC entries.12 script suites là inventory bổ trợ, không cộng vào TC count. Collection/index declarations không là live DB evidence.37/37 requirements có artifact reference; không là acceptance coverage.

## Template và giới hạn

Không thấy ba template IT4409 DOCX/XLSX/PPTX trong repo hoặc thư mục attachment được cung cấp. Checklist GAP dùng nhóm yêu cầu tạm thời của prompt; chưa khẳng định đủ checklist chính thức. Mức fallback này được SP1 cho phép, không chặn inventory; alignment chính thức chờ GAP-01. Không tạo Word/Excel/PPT/OpenAPI/ERD chi tiết trong SP1.

SP1 chỉ đọc Git/docs/source có chọn lọc và viết Markdown. Không application tests/build/browser/benchmark, không DB/email/provider/network verification, migration, source/config/dependency change, commit/push/merge/deploy. Giữ nguyên T01–T08/Q13/Q14 theo từng evidence lịch sử và mọi Final/migration gate; xem GAP.

## Documentation Consistency Check

Kiểm tra tĩnh ID uniqueness/cross-reference, FR/NFR–Matrix equality, counts từ catalogs, source/local links tồn tại, historical/current và implementation/runtime labeling, nội dung nhạy cảm, Markdown table/UTF-8/whitespace và scope chỉ tài liệu. Kết quả: **PASS (documentation static)** trên10 Markdown; IDs TN8/MT3/FR27/NFR10/BP9/MH21/API54/BM15/TC168/GAP16 duy nhất, không dangling IDs/links;54 API entries bằng route declarations;7 models khớp catalog;37 matrix rows khớp FR/NFR; counts nhất quán, không phát hiện secret pattern/UTF-8/whitespace lỗi. `git diff --check` tracked và từng file mới qua no-index đều đạt. Source/config/dependency không đổi. Phân loại historical/current được rà lại; đây không là runtime test PASS. Checkpoint tại [PROGRESS](../docs/PROGRESS.md).

## SP2 — Technical Documentation

Cùng source baseline b35dc0e và branch docs/submission-preparation; các SP1 artifacts có sẵn chưa commit được bảo toàn. Chỉ API_CATALOG được làm rõ per-operation permissions/global500 public-teams sau đối chiếu sâu, không đổi IDs/totals; Gap Analysis/README/checkpoint cập nhật theo SP2.

- [System Architecture](technical/SYSTEM_ARCHITECTURE.md): context, stack/rationale/trade-offs, repo và E2E lifecycle.
- [Business Processes](technical/BUSINESS_PROCESSES.md):9 BP, pre/main/alternative/exception/postconditions và trace IDs.
- [Business Rules](technical/BUSINESS_RULES.md):24 rule topics, permission/transition/metadata matrices.
- [Frontend Design](technical/FRONTEND_DESIGN.md): routing/guards, state/HTTP và cross-module refresh.
- [API Design](technical/API_DESIGN.md), [OpenAPI](technical/openapi.yaml):54/54 route-method operations, payload/permissions/validation/errors/source IDs.
- [Backend Design](technical/BACKEND_DESIGN.md):bootstrap, readiness, middleware, transactions/CAS/errors/jobs.
- [Database Design](technical/DATABASE_DESIGN.md), [Data Dictionary](technical/DATA_DICTIONARY.md):7 models/110 field rows, refs/embedded/indexes/query limits.
- [Security Design](technical/SECURITY_DESIGN.md): implemented controls/token lifecycle/authorization và residual risk.
- [Integration Design](technical/INTEGRATION_DESIGN.md), [Deployment Architecture](technical/DEPLOYMENT_ARCHITECTURE.md):13 sources/Brevo/hosting/envnames và evidence boundaries.
- [System Understanding Guide](technical/SYSTEM_UNDERSTANDING_GUIDE.md):4 walkthroughs/25 defense questions và7 chương mapping tạm thời.
- [Diagram Index](diagrams/README.md):23 Mermaid sources, reuse3 architecture diagrams; purpose/source/IDs cho từng hình.
- [Documentation Validation](technical/VALIDATION.md):kết quả kiểm tĩnh và tooling/render limits.

Không application test/build/browser/DB/provider/network/migration/commit/push/merge/deploy trong SP2. Chưa official templates; chưa full OpenAPI engine validation hoặc Mermaid rendering. READY FOR SP3 chỉ nghĩa hoàn thành tài liệu nguồn để tiếp tục verification khi được yêu cầu, không release/checklist acceptance. Historical/current evidence và gate vẫn giữ nguyên.


## SP3 – Verification Checkpoint 1 (2026-12-22)

**SP3 – PARTIAL – MANUAL EVIDENCE OR VERIFICATION REQUIRED.** Source b35dc0e unchanged, same branch. [Acceptance checkpoint](verification/ACCEPTANCE_REPORT.md), [plan](verification/TEST_EXECUTION_PLAN.md), [169-case matrix](verification/TEST_EXECUTION_MATRIX.md), [evidence index](verification/EVIDENCE_INDEX.md), [defects](verification/DEFECT_REGISTER.md). Current161unique executed:150PASS/11FAIL;8manual gates BLOCKED;0NOT RUN within TC ledger. F–I/Final remain NOT RUN after required Checkpoint1 stop. Eight configuration-only retries supersede initial failures without double count; original logs retained.

Reports: [Functional](verification/FUNCTIONAL_TEST_REPORT.md), [API/Database](verification/API_DATABASE_TEST_REPORT.md), [Security](verification/SECURITY_TEST_REPORT.md), [Integration](verification/INTEGRATION_TEST_REPORT.md), [UI deferred](verification/UI_ACCESSIBILITY_REPORT.md), [Performance/Reliability](verification/PERFORMANCE_RELIABILITY_REPORT.md), [Deployment deferred](verification/DEPLOYMENT_VERIFICATION_REPORT.md).150PASS only automated fixture/unit/HTTP-double/SSR/source scope; not acceptance/E2E/realDB. GAP-17 business404 actually500 reproduced locally. No application source/test-old/config/dependency change, DB write/migration/mail delivery/live sources/build/browser/host test or commit/push/deploy. Historical/static results above retain original baseline/scope; read SP3 ledger for current execution.
