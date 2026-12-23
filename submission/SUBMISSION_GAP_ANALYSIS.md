# Submission Gap Analysis

## SP3 Checkpoint 1 – 2026-12-22, source b35dc0e

**PARTIAL – MANUAL EVIDENCE OR VERIFICATION REQUIRED.** [Current report](verification/ACCEPTANCE_REPORT.md), [evidence](verification/EVIDENCE_INDEX.md). No gap closed at this checkpoint. Earlier SP1/SP2 tables remain historical snapshots; current overlay:

| Gap | Current result | Still required |
| --- | --- | --- |
| GAP-03 | Current25file execution; CalendarTC-157/158/160 FAIL drift; productIntegration current run withTC-124 FAIL | Authorized fixture/test updates; targeted reruns; downstream blocked assertions |
| GAP-04 | Schema/mock selected assertions; no DB writes | Verified dedicated DB/actual indexes/transactions/races/REG migration evidence |
| GAP-05 | Current selected auth/privacy/RBAC/provider-fixture tests | RealDB/securityE2E/races/mailbox/proxy; fixture failures remain |
| GAP-06 | No current screenshots/browser at checkpoint | Desktop/mobile2pairs, states/keyboard/dialog/contrast; AUD-10 |
| GAP-07 | Proposed dataset/concurrency/duration/p95 target recorded, no measurement | Approved target and safe runtime metrics/Lighthouse |
| GAP-08 | Blueprint rate-secret prerequisite gap unchanged, no host calls | Current deployedSHA/runtime/env-presence/proxy/HTTPS/health evidence; AUD-04 |
| GAP-09 | SP2 static docs reused; I deferred | Full validator/Mermaid rendering when tooling available, actual export evidence |
| GAP-10 | Sync/parser/error/overlap fixture suites PASS | No live13adapter claim; AUD-01/02/13 risks remain; policy/realDB/operational evidence |
| GAP-17 | TC-169 confirms HTTP500 vs business404 with isolated model double | Source fix scope and affected retest; real archivedDB fixture remains blocked |

Checkpoint stop follows SP3 execution instruction: dedicated testDB not verified (URI has implicit DB), mailbox/host evidence/approved performance criteria pending. No source/config/dependency changes or auto SP4.

## Cập nhật SP2 — 2026-12-22, source b35dc0e

Các bảng GAP-01–16 bên dưới giữ snapshot SP1. Trạng thái current cần đọc cùng cập nhật này: đã có12 technical Markdown chính, OpenAPI54/54, Data Dictionary110 fields/7 models,9 BP/24 rule topics,23 Mermaid sources, guide25 questions và mapping7 chương tạm thời; xem [technical index](README.md#sp2--technical-documentation).

- GAP-02/09: phần canonical current contract/architecture/business/data/security/integration/deployment đã có draft theo source tại technical/; docs legacy không bị ghi đè. OpenAPI ghi per-operation permissions và actual error branches, không áp hợp đồng cũ member-email/status tùy ý. Chưa có full OpenAPI validator/Mermaid renderer; custom structural/static validation được ghi riêng trong [VALIDATION](technical/VALIDATION.md).
- GAP-04/05/08/10: phần giải thích schema/index declarations/CAS/security/email/sync/hosting đã bổ sung; actual DB/index/race/migration/email/deployedSHA/proxy evidence vẫn UNKNOWN/NOT RUN. Không đóng AUD findings hoặc acceptance gates từ tài liệu.
- GAP-01/03/06/07/11–16: vẫn mở theo scope; không template/rubric chính thức, không sửa test Calendar, chưa screenshot/measure/runtime, chưa team contribution/AI declaration/Word/PPT. Mapping Chương1–7 chỉ đề xuất tổ chức nội dung chờ template.

| Item | Submission Requirement | Existing Artifact | Current Status | Missing Evidence | Next Action | Target Phase |
| --- | --- | --- | --- | --- | --- | --- |
| GAP-17 | Actual API error handling khớp report/OpenAPI | public-teams mount trong hackathon.routes; team.controller throw404; global error handler không preserve404 | VERIFIED static behavior; source chưa sửa | Current HTTP reproduction cho missing/archived H; quyết định sửa ngoài Documentation Only | OpenAPI hiện mô tả500; SP3 tái hiện trên môi trường an toàn, chỉ sửa nếu có scope riêng | SP3 |


Checklist **tạm thời**, theo các nhóm yêu cầu trong prompt SP1. Ba file IT4409_Template_bao_cao_Project.docx, IT4409_Nhom_xx_Checklist_Template.xlsx, IT4409_Template_trinh_bay_Project.pptx chưa được cung cấp trong repository/attachment của lượt này. Chưa xác minh tên/thứ tự/độ đầy đủ checklist chính thức; không suy rubric từ PDF thiết kế v1.0. Gap của hồ sơ không tự cấp phép phát triển thêm tính năng.

| Item | Submission Requirement | Existing Artifact | Current Status | Missing Evidence | Next Action | Target Phase |
| --- | --- | --- | --- | --- | --- | --- |
| GAP-01 | Template/rubric môn học | Không tìm thấy ba template trong repo hoặc attachment được cung cấp | UNKNOWN — checklist tạm thời | DOCX/XLSX/PPTX gốc, rubric/deadline chính thức | Cần thành viên cung cấp; SP Final xác minh tên/thứ tự/checklist sau khi đọc template | SP2 / SP5 / SP6 / SP Final |
| GAP-02 | Functional Requirements, Actors, Business Processes và current API | Catalog SP1 + docs spec/review | PARTIAL — cần cập nhật tài liệu | API_SPEC/PROJECT_SPEC/README còn baseline cũ; POST /teams thêm Registration condition | Tái sử dụng catalog; SP2 viết canonical contract/OpenAPI, nêu source truth; SP5 narrative/use cases | SP2 / SP5 |
| GAP-03 | Testing — Calendar/test drift | calendar.test.js và implementation deadline-only | PARTIAL — cần cập nhật test khi được phép | Expectation cũ start/end; productIntegration mới chưa có run evidence tương ứng | Ghi giới hạn; xin scope SP3 riêng nếu phải sửa test/source; không sửa trong SP1 | SP3 |
| GAP-04 | Database và Data Integrity | 7 schema + DATABASE + historical DB reports | PARTIAL — cần kiểm thử/thu minh chứng | Actual collections/indexes/transactions/races hiện tại; AUD-03/05/08; migration REG chưa chứng minh apply | SP2 ERD/dictionary theo source; SP3 test DB riêng, migration chỉ khi được phép đúng đích | SP2 / SP3 |
| GAP-05 | Security và Account Recovery/Email | Security catalog + Auth/Profile plan | PARTIAL — cần kiểm thử | Current ownership/privacy/RBAC/CAS/lockout/email delivery/races; signup email không có verification flow | Tái sử dụng controls; SP3 negative/DB/E2E và mailbox test được phép; không tự mở signup verification | SP2 / SP3 |
| GAP-06 | UI Screens, Responsive, Accessibility và Evidence | 21 màn source + branding + lịch sử 6E | PARTIAL — cần thu minh chứng | Desktop/mobile/current keyboard/focus/contrast; Teams combobox/join dialog mới; AUD-10 | SP3 screenshot/state evidence critical flows, 404 và các quyền; không suy PASS từ SSR/source | SP3 |
| GAP-07 | Non-functional Performance/Reliability | NFR catalog và AUD-07/08/13 | UNKNOWN — chưa đo | Ngưỡng latency/p95/dataset/concurrency được duyệt; freshness/snapshot/cold-start thực tế | SP3 đề xuất rồi chốt phép đo; không tạo số liệu hoặc đổi sản phẩm vì form báo cáo | SP3 |
| GAP-08 | Deployment/External Services | render.yaml, vercel.json, DEPLOYMENT_GUIDE, 6E history | PARTIAL — config có, production UNKNOWN | Deployed SHA, host logs/runtime versions/env presence/proxy; AUD-04 AUTH_RATE_KEY_SECRET không có trong blueprint; Q14/T08 | Chủ host cung cấp evidence đã che secret; SP2 ghi provision cần thiết, SP3 verify staging được phép; không deploy | SP2 / SP3 |
| GAP-09 | Architecture/Web API/Database technical documentation | ARCHITECTURE, API_SPEC, DATABASE, final-review diagrams | PARTIAL — tái sử dụng + cần tạo mới | OpenAPI đầy đủ errors/body/query; diagram render, ERD/dictionary/canonical versions | SP2 tạo artifacts từ catalog và render diagram; không sao chép toàn bộ docs cũ | SP2 |
| GAP-10 | External Integration — source provenance và ops | 13 adapters + sync report/AUD-01/02/13 | PARTIAL — source có, runtime chưa xác minh | Upstream overwrite Admin edits; inferred dates; heuristic dedupe; no persisted freshness; process-only overlap guard | SP2 mô tả giới hạn; SP3 fixtures/live read-only khi được phép; quyết định sản phẩm tách scope phát triển | SP2 / SP3 |
| GAP-11 | Team Contribution | TEAM_ASSIGNMENT TV1–TV4; Git history | DOCUMENTED — phân công dự kiến | Tên/MSSV/vai trò thực tế, bảng đóng góp được nhóm xác nhận, PR/review/commit provenance | Cần từng thành viên cung cấp và xác nhận; không suy phần trăm đóng góp từ commits/AI | SP4 |
| GAP-12 | AI Usage | Lịch sử ghi Codex hỗ trợ, chưa có AI declaration chuẩn môn | UNKNOWN | Công cụ/model/phạm vi sử dụng, tác giả kiểm chứng, prompt/output chọn lọc được phép, cách trích dẫn | SP4 nhóm cung cấp nhật ký/khai báo theo template; không bịa session/model hay authorship | SP4 |
| GAP-13 | Final Word report | BAO_CAO_BTL.md + final-review knowledge base + SP1 | PARTIAL — cần tạo tài liệu mới theo template | DOCX theo mẫu; tên nhóm/thành viên; requirements/tests/figures/refs được duyệt | SP5 tổng hợp và kiểm format sau SP2–SP4; SP1 không tạo Word | SP5 |
| GAP-14 | Presentation, Demo và vấn đáp | SLIDES_DEMO.md + final-review defense notes + brand kit | PARTIAL — cần tạo mới/thu evidence | PPTX mẫu, thời lượng/rubric; demo dataset/script/role flows và phân vai | SP6 chuẩn bị slide/demo/rehearsal theo evidence đã xác minh; không thực hiện ở SP1 | SP6 |
| GAP-15 | Official Checklist & Submission Consistency | SP1 catalogs + provisional checklist | PARTIAL — cần đối chiếu cuối | Workbook checklist đúng mẫu, links/assets/source version và hồ sơ Word/PPT nhất quán | SP Final đối chiếu từng item chính thức, đóng gaps có evidence; không gắn Ready for submission từ SP1 | SP Final |
| GAP-16 | Những chức năng ngoài sản phẩm | Không có chat/AI feature/OAuth/organizer portal/auto-registration/team lifecycle mới | NOT APPLICABLE — ngoài scope được phép | Không cần evidence feature không thuộc scope; phải xem rubric nếu sau này yêu cầu khác | Giải thích scope trong báo cáo, không tự mở Phase phát triển | SP5 / SP Final |

## Nguồn để xử lý tiếp

- [Requirements](catalogs/REQUIREMENTS.md), [Screen Catalog](catalogs/SCREEN_CATALOG.md), [Test Inventory](catalogs/TEST_INVENTORY.md), [Traceability](catalogs/TRACEABILITY_MATRIX.md).
- [13 findings AUD](../docs/final-review/10_FINDINGS_AND_REFINEMENT_ROADMAP.md): reuse findings, không kiểm chứng hoặc sửa mới. Các AUD chưa được giải quyết không có nghĩa SP1 inventory thất bại, nhưng ngăn kết luận release/acceptance đã đạt.
- [Historical gates](../docs/PHASE_6C_TEST_REPORT.md), [6E](../docs/PHASE_6E_LIVE_VERIFICATION.md), [Progress](../docs/PROGRESS.md): Q13 có evidence đóng ở6E ngày16/12 trên môi trường lúc đó; các checkpoint sau vẫn giữ gate/chưa có current release acceptance. Q14/deployed SHA/T08 chi tiết và Final/migration gates không được tự đóng.

Thành viên cần cung cấp: ba template + rubric/deadline; tên/MSSV/đóng góp được xác nhận; AI usage; host deployed SHA/log/version/env presence đã che values; test DB/mailbox được phép; người nghiệm thu UI/demo. Không yêu cầu gửi password/token/URI thật vào tài liệu.

Không có blocker ngăn hoàn thành kiểm kê SP1 theo fallback của yêu cầu. GAP-01 ngăn xác nhận alignment chính thức; GAP-03–08 ngăn runtime/release acceptance. SP2 trở đi chỉ bắt đầu khi được yêu cầu.
