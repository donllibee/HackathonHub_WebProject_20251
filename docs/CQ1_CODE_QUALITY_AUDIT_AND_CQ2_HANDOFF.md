# CQ1 — Code Quality Audit and CQ2 Handoff

**CQ2 follow-up (2026-12-23):** phần audit bên dưới giữ evidence/trạng thái tại lúc CQ1 kết thúc. Trạng thái hiện hành: **CQ1-04/05/06/07/08/09/16 resolved** trong phạm vi implementation/verification đã ghi; **14 partial** (bỏ5 TODO, giữ Foundation); **01/02/03 blocked** chờ duyệt schema/API/legacy plan, **03 nay confirmed** qua controlled real-DB concurrent PATCH. **10/11/12/13/15/17/18 deferred**. Năm frontend baseline cases PASS; giới hạn browser/host và mọi gate cũ giữ nguyên. Xem [CQ2 implementation & CQ3 handoff](CQ2_IMPLEMENTATION_AND_CQ3_HANDOFF.md) để tránh dùng trạng thái NOT STARTED/OPEN lịch sử như kết luận hiện tại. CQ3 chưa bắt đầu.

Ngày: **2026-12-23**. **CQ1 COMPLETE trong phạm vi audit; CQ2/CQ3 NOT STARTED.** Branch `feature/feature-refinement`, HEAD `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6` cộng working tree chưa commit. HEAD một mình không đại diện bản được audit. Chỉ báo cáo này và checkpoint PROGRESS được sửa trong CQ1; giữ mọi thay đổi có sẵn.

## 1. Executive summary

Codebase tiếp tục phù hợp bài tập lớn: một React frontend, một Express backend/MongoDB; router theo module, domain validators, Team transaction helper, profile/security CAS và shared UI đã có giá trị thực. Không có bằng chứng cần framework migration, service/repository layer mới hoặc rewrite toàn trang.

Register có **18 mục: 12 Confirmed Issue, 4 Potential Issue, 2 Acceptable Trade-off**. Severity: **Critical 0 / High 4 / Medium 9 / Low 5**. Priority: **P0 0 / P1 8 / P2 7 / P3 3**; số này gồm hai trade-off P3, không phải 18 lỗi runtime. Severity đánh giá hậu quả; priority đánh giá thứ tự xử lý trước nghiệm thu. Finding có source fact xác nhận không đồng nghĩa impact đã được tái hiện trên DB/host.

Ưu tiên: bảo toàn dữ liệu Admin khi sync, xử lý ngày suy ra và concurrent dates theo quyết định hợp đồng; sửa lỗi 404→500 đã có HTTP evidence; chặn response tạo mã mời cũ cập nhật route đội mới; phục hồi giá trị của các test đang drift; bảo đảm provisioning/index readiness. N+1 Saved là tối ưu có bằng chứng query shape, chưa có latency benchmark.

Baseline UI3 được đối chiếu: **54/59 distinct targeted cases PASS, 5 FAIL có từ trước**, cộng dồn qua bounded runs; không phải full-suite PASS hoặc 5 lỗi ứng dụng. Frontend build PASS cuối UI3, JS542.21kB/CSS77.82kB, warning chunk>500kB; không lint script. CQ1 không chạy lại build/suite không đổi. Chưa nghiệm thu Admin live, Auth/Onboarding, toàn bộ role/state/accessibility hoặc mọi gate cũ.

## 2. Scope and coverage

Audit incremental A–I theo yêu cầu; không tái tạo inventory 54 API/7 models đã có ở SP1/SP2. Đọc sâu các vùng changed/high-risk và đối chiếu baseline các vùng còn lại. Không có nghĩa mọi dòng của mọi adapter/endpoint đã được runtime kiểm chứng.

| Nhóm | Phạm vi thực tế | Giới hạn |
| --- | --- | --- |
| A Dead code | FE import/reference scan toàn `src`; entry App/main, dynamic loading/test consumers, TODO files, CSS class động, assets, scripts và Devpost legacy | Không dùng thiếu reference làm chứng nhận xóa an toàn; chưa exhaustive unused-export/CSS AST analysis |
| B Duplication/complexity | TeamDetail/Teams/MyTasks, shared presentation/status/date utilities, controllers và Team mutation helper | Không áp complexity score hoặc coi số dòng là defect |
| C Frontend | AuthContext/client/RegistrationsContext, Task/Schedule owner+request guards, TeamDetail/Teams lifecycles, shared controls/dialogs, Saved/API presentation | Reuse UI2/UI3 browser evidence; không browser mới, không full React lifecycle/StrictMode acceptance |
| D Backend | app/routes/error handling; auth/team/task/profile/privacy/security/onboarding; sync orchestration/helpers | Targeted defensive review, không exhaustive mọi error branch |
| E Database | 7 model declarations/indexes; Registration/Schedule/Teams/MyTasks query shapes; transaction/session/CAS và Hackathon update path | Không kết nối DB, actual indexes/explain/concurrency chưa kiểm chứng mới |
| F Performance | Existing dist sizes + UI3 measurements; eager imports, N+1 và Calendar page strategy | Không Lighthouse/latency/throughput/memory profile hoặc improvement claim |
| G Security | Backend authorization/ownership/allowlists/DTO; session and late-response guards; configuration và npm advisories | Không production, credential đọc/submit, exploit, token bypass, provider test hoặc toàn lịch sử secrets scan |
| H Hygiene | Direct package/lock/installed consistency, runtime/dev usage, ignore/generated paths | Không install/upgrade/remove; transitive resolution không được chứng nhận bằng direct-version check |
| I Tests | Năm frontend failures: source + UI3/SP3 evidence; fixture drift BE còn liên quan; CQ3 gaps | Không chạy full suite để tăng counts; 4 assertions mới là handler fixture riêng, không cộng vào54/59 |

## 3. Existing evidence reused and CQ1 evidence

| Evidence | Cách sử dụng |
| --- | --- |
| [PROGRESS](PROGRESS.md), [implementation gates](IMPLEMENTATION_PLAN.md), [handover](HANDOVER.md) | Quyền/phạm vi, T01–T08/Q13/Q14/Final/migration; CQ1 không tự đóng gate |
| [Final findings AUD-01–13](final-review/10_FINDINGS_AND_REFINEMENT_ROADMAP.md), [technical/security review](final-review/07_TECHNICAL_SECURITY_REVIEW.md) | Revalidate source findings, không duplicate lỗi đã sửa hoặc lặp full inventory |
| [SP1 inventory](../submission/PROJECT_INVENTORY.md), [API catalog](../submission/catalogs/API_CATALOG.md), [SP2 documentation index](../submission/README.md) | Route/model/contract traceability; implementation hiện tại quyết định khi tài liệu cũ khác source |
| [SP3 defects](../submission/verification/DEFECT_REGISTER.md), [execution matrix](../submission/verification/TEST_EXECUTION_MATRIX.md), [evidence index](../submission/verification/EVIDENCE_INDEX.md) | Historic actual failures, TC IDs và localHTTP/doubles vs DB/E2E distinctions |
| [UI2 cleanup08](FINAL_PROJECT_VERIFICATION.md), [UI2 verification09](ui-consistency-audit/09_UI2_VERIFICATION_AND_UI3_HANDOFF.md) | Giữ drawer/join focus fixes; không đề nghị xóa cleanup đã hoàn tất |
| [UI3 cleanup10](FINAL_PROJECT_VERIFICATION.md), [verification11](ui-consistency-audit/11_UI3_VERIFICATION_AND_UI4_HANDOFF.md), [register02](ui-consistency-audit/02_UI_INCONSISTENCY_REGISTER.md) | Build,59 distinct test results, responsive regions, pending UI4 obligations |
| [Feature refinement report](../FEATURE_REFINEMENT_REPORT.md), [UI redesign report](../UI_UX_REDESIGN_REPORT.md) | Deadline/privacy contract hiện tại, isolated DB54-check evidence đã ghi và FR-05.3 blocked; không suy ra toàn bộ DB/Final đã PASS |

Kiểm chứng CQ1 mới (không application mutation):

- Static graph/reference search + manual follow-up: App/main không route Foundation;5 files TODO chỉ comment; không thấy runtime import/glob, script hoặc test consumer của6 candidates. Các alias import và CSS class ghép chuỗi là false positives đã loại.
- Hai `npm audit --json --ignore-scripts`, chạy riêng ở frontend/backend: **exit0, advisory total0** mỗi bên (info/low/moderate/high/critical đều0); backend130, frontend108 dependencies theo npm metadata. Đây là snapshot registry tại lúc chạy, không chứng nhận không có lỗ hổng chưa công bố. Không `audit fix`, install hoặc lockfile mutation.
- Hai lockfile v3: root dependency declarations và resolved direct versions khớp manifests;15 direct packages cài sẵn khớp exact versions. Runtime/dev phân loại phù hợp; nodemon có consumer qua `scripts.dev`, Tailwind qua Vite/CSS. Không package removal candidate được xác nhận.
- Đọc existing ignored dist: `index-BEGqKDFY.js` **542213 bytes**, `index-7OCOp8zj.css` **77829 bytes**; raw sizes khớp UI3. Font TTF512920+141364=654284 bytes. Không coi việc file tồn tại là build mới hoặc kết luận transfer cost/latency.
- Isolated Node `vm` fixture đọc nguyên `generateInvite` và `act` từ TeamDetail hiện tại: deferred createInvite A; đổi route identity sang B; resolve A → setter nhận code A khi route đang B. Control `act` với cùng chuyển route bỏ qua late success/revision. **4 behavioral assertions PASS**; không React render, HTTP, DB, mã mời thật hoặc credential. Tái hiện cùng source handler, chưa browser reproduction.
- Chụp SHA256257 file FE/BE ngoài env/node_modules/dist/cache trước audit để so sánh cuối. Không đọc `.env`/`.env.*`; metadata Git không thấy `.env`, logs, node_modules hoặc dist đang tracked trong các patterns đã kiểm. Không phải comprehensive secrets audit.

Output fixture được giữ ngay trong báo cáo duy nhất này:

```json
{"kind":"isolated real-handler fixture; no React DOM/DB/network","inviteLateResponseAppliedToNewRoute":true,"guardedTaskActionIgnoredLateResponse":true,"assertions":4}
```

Để tái hiện: trích nguyên thân `async function generateInvite()` trước `revokeInvite()` và `act()` trước `submitReview()`; evaluate trong Node vm với setter spies, `teamsApi.createInvite` deferred, fixture team A/B; chuyển route trước resolve. Không import server/scheduler; giữ instance setter như router reuse `TeamDetail`. Browser xác nhận riêng ở CQ3.

## 4. Prioritized findings register

Effort: **S** = hẹp một/vài file và targeted checks; **M** = nhiều đường đi/integration hoặc cần decision. Không ước lượng ngày công. Regression risk là nguy cơ của thay đổi đề xuất, khác severity của issue. Path/line dưới đây áp working tree tại ngày audit.

### CQ1-01 — Sync ghi đè curated fields

- **Data integrity; Confirmed Issue; High / P1.** [sourceSync.js:65–99](../backend/src/services/sourceSync.js#L65), `syncSource`: update existing/duplicate-race đều `$set: doc` gồm title/description/dates/URLs; chỉ archived được bỏ khỏi payload. Revalidate **AUD-01**; historical payload fixture có tại final-review.
- Cause/impact: không có manual/upstream field ownership; Admin sửa có thể mất tại startup/12h. High vì mất nội dung curator; P1 vì cần chốt policy trước nghiệm thu, chưa evidence sự cố production để P0.
- Action: chốt PD01, bảo vệ field đã sửa theo policy được duyệt; không tự thêm metadata/schema. **M; risk High** do source/manual merge. Verify Admin-edit→sync, repeat/race sync, untouched field refresh, archived unchanged trên DB riêng; API/UI/edit regression.

### CQ1-02 — Ngày suy ra được trình bày như ngày thực

- **Domain correctness; Confirmed Issue; High / P1.** [common.js:87–98](../backend/src/services/sources/common.js#L87), `makeDateFields`: deadline thiếu→start; deadline muộn đẩy start; end sớm đẩy end. MLH/Eventbrite/HackClub/AllHackathons/DoraHacks còn lấy start làm deadline; Hack2skill/Unstop còn dựng start từ deadline. **AUD-02** tồn tại.
- Cause/impact: schema cần dates nhưng ingestion che uncertainty; openOnly/deadline/calendar có thể dẫn người dùng hiểu sai hạn. High vì ảnh hưởng quyết định đăng ký; P1 cần PD02 và nguồn có authority, không đổi sang ngày giả khác để hết lỗi.
- Action: chọn reject/skip record thiếu ngày hoặc provenance/label theo hợp đồng được duyệt. **M; risk High** do API/schema/filter/display. Verify missing/reversed/date-only/timezone fixtures từng mapper bị ảnh hưởng, API validation, openOnly/Saved/Schedule và DB compatibility; không auto migrate data.

### CQ1-03 — Concurrent partial dates chưa có conflict control

- **Concurrency; Potential Issue; High / P1.** [hackathon.controller.js:27–36](../backend/src/controllers/hackathon.controller.js#L27), [Hackathon.js:20–24](../backend/src/models/Hackathon.js#L20): snapshot validate+save modified paths, versionKey false; sync updateOne có thể xen kẽ. **AUD-03** chưa có real-DB reproduction.
- Suspected cause/impact: hai PATCH hợp lệ theo snapshot có thể hợp nhất deadline/start/end sai invariant. High nếu xảy ra là data correctness; P1 ưu tiên proof trước lựa chọn CAS, không coi theoretical race là production defect đã đo.
- Action: tái hiện parallel patches và sync/edit ở replica-set test DB; chỉ sau proof/PD03 chọn conflict409/reload hoặc atomic invariant strategy. **M; risk High**; verify final invariant, no lost fields, archive và unchanged-update cases.

### CQ1-04 — Blueprint thiếu required auth configuration

- **Deployment/config; Confirmed Issue; High / P1.** [render.yaml:12–22](../render.yaml#L12) thiếu `AUTH_RATE_KEY_SECRET`; [authSecurity.js:6–11](../backend/src/config/authSecurity.js#L6) bắt buộc≥32bytes, [server.js:12](../backend/src/server.js#L12) đọc trước connect. **AUD-04** tồn tại.
- Cause/impact: blueprint chưa theo prerequisite mới; fresh deployment chỉ theo blueprint fail trước DB. High availability cho fresh instance; P1 thay đổi hẹp trước readiness, không bằng chứng host hiện tại thiếu biến hoặc đang outage.
- Action: khi CQ2 được duyệt, thêm provisioning placeholder/checklist phù hợp existing env example; không secret value. **S; risk Low**. Verify injected missing/present/invalid config trước DB, host-owner presence-only evidence; không tự deploy.

### CQ1-05 — Public recruitment missing resource trả sai500

- **API/errors; Confirmed Issue; Medium / P1.** [team.controller.js:79–82](../backend/src/controllers/team.controller.js#L79) throw404; [hackathon.routes.js:6](../backend/src/routes/hackathon.routes.js#L6) không local business-error adapter như team.routes; [error.js:10–16](../backend/src/middleware/error.js#L10) chỉ map400/403, rơi500. **GAP-17 / BUG-SP3-01 / TC-169**, [HTTP artifact](../submission/evidence/api-database/public-teams.json) tái hiện bằng model double.
- Cause/impact: domain controller được dùng qua router có error policy khác. Client retry/feedback sai cho valid-ID missing/archived Hackathon; Medium vì không data corruption/auth bypass, P1 vì confirmed contract defect dễ sửa.
- Action: xử lý expected safe404 tại boundary thích hợp; không forward arbitrary internal error.message hoặc đổi global403 CORS semantics bừa. **S; risk Medium** nếu sửa global handler. Verify guest/auth missing, archived, invalid ID400, active empty200, DB failure500 sanitized, CORS403; archived case phải có DB fixture CQ3.

### CQ1-06 — Team invitation response thiếu route guard

- **Frontend async/stability; Confirmed Issue; Medium / P1.** [TeamDetail.jsx:136–159](../frontend/src/pages/TeamDetail.jsx#L136) `generateInvite/revokeInvite` áp state sau await; route reset ở48–55 không invalidate các handlers này. `act` ở109–120 đã có route identity guard. App reuse TeamDetail cho `teams/:id`; không key theo id. New isolated fixture ở§3 xác nhận generateInvite A→B stale setter.
- Cause/impact: invitation/visibility/join-review handlers phát triển tách khỏi protected action path. Code đội A có thể hiện/copy trên trang B, busy/error cũ có thể ảnh hưởng route mới. Không chứng minh cross-user access/backend bypass. Medium vì misleading invite/workspace state; P1 vì có reproduction và local guard sẵn để reuse.
- Action: guard success/error/finally theo route+session/mount generation, reset busy tương ứng; kiểm thêm `toggleVisibility`172–184 và `handleJoinRequest`186–199, chưa gọi hai path này reproduced. **S–M; risk Medium**. Verify deferred success/failure A→B→A, logout/login, double-submit, unmount; Task editor hiện có, visibility/invite revoke/join review không mất behavior. Không cần generic mutation framework.

### CQ1-07 — Test drift làm chặn kiểm chứng behavior tiếp theo

- **Testing/maintainability; Confirmed Issue; Medium / P1.** [five-case analysis §8](#8-baseline-test-failure-analysis): stale Saved UI/fixture và source-string lifecycle expectations;3 Calendar cases theo design cũ. **GAP-03/05, BUG-SP3-02/05/06**. Current source assertions vẫn tồn tại; reuse actual UI3/SP3 FAIL evidence.
- Cause/impact: test phụ thuộc tên control/source strings hoặc API seam đã thay, dừng trước mutation/security assertions phía sau; không kết luận app logic sai từ các FAIL này. Medium do mất regression signal; P1 cần restore trust trước acceptance/refactor.
- Action: maintain tests theo approved current contract, behavioral cases thay source-shape khi có giá trị; giữ negative/permission/cancellation assertions và failure history. **M; risk Medium** vì sửa sai expectation có thể che regression. Verify toàn case được chạy đến downstream assertions,5 dispositions rõ, no skip/weakening; backend fixture debt kiểm riêng, không cộng vào5.

### CQ1-08 — Chưa await invariant Team indexes trước listen

- **Database readiness; Confirmed Issue (omission); Medium / P1.** [server.js:8–16](../backend/src/server.js#L8) await User/Registration/Hackathon/AuthRateLimit, thiếu Team/TeamJoinRequest; [Team indexes](../backend/src/models/Team.js#L11), [pending request index](../backend/src/models/TeamJoinRequest.js#L12). **AUD-05**; chưa chứng minh actual DB thiếu index hoặc duplicate xảy ra.
- Cause/impact: initialization list theo module cũ; cold DB có thể nhận traffic trước unique invariants ready. Medium vì hậu quả còn phụ thuộc môi trường; P1 vì invariant readiness là prerequisite nghiệm thu/race tests, nâng thứ tự so với historical P2 có chủ đích.
- Action: explicit startup readiness hoặc migration/preflight policy, không drop/recreate index tự động. **S–M; risk Medium** (existing duplicates có thể chặn startup). Verify fresh DB waits+index failure prevents listen, actual index specs, create/join/request races và legacy duplicate report trên test DB.

### CQ1-09 — Registration list1+N Hackathon queries

- **Database/performance; Confirmed Issue; Medium / P2.** [registration.controller.js:5–8](../backend/src/controllers/registration.controller.js#L5): mỗi record gọi findById trong Promise.all. **AUD-07** tồn tại; request query count là1+N trước auth, không N+1 trong Team summaries/MyTasks đã batch.
- Cause/impact: serializer trộn fetch từng item; pool/roundtrips tăng theo Saved items, client pagination12 không giảm backend fetch. Medium scaling cost có source proof; P2 vì chưa đo latency và phải giữ null/archived DTO.
- Action: batch IDs+Map trong list, reuse [Schedule batch pattern](../backend/src/controllers/schedule.controller.js#L15); create/update vẫn có nhu cầu single record. **S; risk Medium**. Verify list0/1/N chỉ1/2 domain reads, order/status legacy/null/archived/ownership/DTO identical; representative latency comparison nếu triển khai, không bắt thêm pagination API.

### CQ1-10 — Calendar offset pages không phải snapshot

- **Consistency; Potential Issue; Medium / P2.** [loadCalendar.js:5–38](../frontend/src/features/schedule/loadCalendar.js#L5): total/length/duplicate checks và bounded rescan có thật; same-count edits giữa pages vẫn có thể vượt checks. **AUD-08**; không DB race reproduction mới.
- Suspected cause/impact: mỗi page asOf/query thời điểm khác, không snapshot token; lịch có thể mix versions hoặc bỏ data khi concurrent changes. Medium transient correctness; P2 vì hiện guard đã tốt và cần chứng minh trước đổi API.
- Action: kiểm same-count insert/delete/date moves trước; chỉ xem cursor/snapshot nếu đạt failure evidence/contract approval. **M; risk High** khi đổi loader/API. Verify >50 tasks, dedupe, changed total, second failure, cancel/account switch, same-count mutations và no partial publish.

### CQ1-11 — Proxy identity/quota chưa được kiểm chứng

- **Security availability/config; Potential Issue; Medium / P2.** [authSecurity.js:8–11](../backend/src/config/authSecurity.js#L8), [recoveryRate.js](../backend/src/middleware/recoveryRate.js): trustProxy false và socket peer bucket. **AUD-12**; topology/edge rules unknown.
- Suspected impact: reverse proxy có thể gom legitimate users vào quota chung; không kết luận bypass hay outage. Medium nếu tạo false429; P2 phụ thuộc host-owner evidence, không đổi trust proxy theo suy đoán.
- Action: xác minh ingress và trusted hops trước cấu hình hẹp. **M; risk High** nếu trusting spoofed headers. Verify legitimate distinct clients/quota và untrusted forwarded headers ở staging được phép; không flood/production abuse test.

### CQ1-12 — Sync vận hành khó cô lập và shutdown chưa drain

- **Operations/resource lifecycle; Confirmed Issue; Medium / P2.** [server.js:25–34](../backend/src/server.js#L25), [sourceSync.js:129–151](../backend/src/services/sourceSync.js#L129): executable startup luôn sync, stop chỉ clear timer/stopped flag, không await active run; [Hackathon model](../backend/src/models/Hackathon.js) không persisted freshness. **AUD-13**; process overlap guard/unref đã có.
- Cause/impact: timer lifecycle không biểu đạt enabled/drain/last-success; dev restart có thể tự ghi DB, close có thể ngắt ingestion và không phân biệt stale source. Medium operational risk, P2 vì không measured incident/multiinstance requirement.
- Action: chọn PD07; control flag và drain active run là scope nhỏ trước dashboard/freshness schema mới. **M; risk Medium**. Verify disabled/startup/interval/overlap/per-source failure/stop while fetching/writing; không thêm distributed scheduler cho MVP một process.

### CQ1-13 — Archived Hackathon acquisition policy còn mở

- **Domain/authorization policy; Potential Issue; Medium / P2.** [team.controller.js:create](../backend/src/controllers/team.controller.js#L45) check active H; createJoinRequest132+, review194+, joinByInviteCode290+ không cùng archive gate. **AUD-06**, PD04 chưa chốt.
- Cause/impact: soft archive visibility và quyền tiếp nhận member chưa có policy chung; có thể thêm người qua API sau archive dù public discovery ẩn. Membership/Leader authorization hiện vẫn có; chưa đủ cơ sở gọi security bypass.
- Action: chốt keep working/freeze acquisition, rồi đổi đúng path được chọn. **S–M; risk Medium**. Verify archive trước/sau invite/request/approve/join, existing team/task access giữ đúng quyết định, guest/outsider/Admin-no-membership denied.

### CQ1-14 — Foundation và5 TODO skeleton không có consumer hiện tại

- **Dead code/hygiene; Confirmed Issue (obsolete artifacts); Low / P2.** [Foundation.jsx:4](../frontend/src/pages/Foundation.jsx#L4); features/teams `TeamForm.jsx`, `MemberList.jsx`; features/tasks `TaskBoard.jsx`, `TaskCard.jsx`, `TaskForm.jsx` đều chỉ1 comment TODO Phase4. App/main runtime, imports/dynamic-load patterns, configs/scripts/tests search không có consumer; architecture mô tả skeleton lịch sử.
- Cause/impact: initialization leftovers gây hiểu nhầm rằng feature chưa làm; không chứng minh bundle tăng vì không reachable. Low maintainability; P2 tùy thời gian vì diff nhỏ, không phải release blocker.
- Action: candidate xóa5 placeholders; Foundation chỉ xóa sau xác nhận không cần dev health screen. **S; risk Low** sau check references/owner intent tại CQ2. Verify current runtime/test/config consumers một lần trước delete, build+affected tests; không xóa historical evidence/docs/assets theo tên giống nhau.

### CQ1-15 — Saved optional metadata không có trong DTO

- **API/presentation consistency; Confirmed Issue; Low / P3.** [MyHackathons.jsx:120](../frontend/src/pages/MyHackathons.jsx#L120) đọc topic/format; Registration projection ở[controller:6](../backend/src/controllers/registration.controller.js#L6) không trả. **AUD-09** tồn tại.
- Cause/impact: optional UI được viết cho DTO rộng hơn; row luôn vắng với API hiện tại. Low vì conditional hợp lệ, không phải bắt buộc thiếu dữ liệu; P3 không nên mở API chỉ để xóa conditional.
- Action: defer, hoặc chọn bổ sung summary fields/bỏ expectation sau decision. **S; risk Low–Medium** do DTO change. Verify field contract+card missing/present states nếu được chọn; không fabricate topic/format.

### CQ1-16 — Canonical API document còn chỉ dẫn endpoint đã bỏ

- **Documentation/contract maintainability; Confirmed Issue; Low / P2.** [API_SPEC.md:82–85](API_SPEC.md#L82) vẫn bảng add-member email; đoạn Team Email Contract/PROFILE G còn mô tả lookup/add-member. [team.routes.js:9–18](../backend/src/routes/team.routes.js#L9) dùng invite/join-request, không POST members; SP2 catalog/OpenAPI đã mô tả source mới. **AUD-11 partially mitigated**, chưa fully resolved.
- Cause/impact: addenda cập nhật không nhất quán; implementer/test maintainer dễ gọi handler đã bỏ. Low vì runtime đúng và có reference mới; P2 là documentation edit hẹp đáng làm trước bàn giao.
- Action: canonical current section/link tới SP2; gắn nhãn phần lịch sử rõ, không sửa hợp đồng nghiệp vụ. **S; risk Low**. Verify method/path/body/role crosscheck với routes/OpenAPI và links; không rewrite toàn bộ lịch sử Phase.

### CQ1-17 — Eager bundle lớn hơn warning mặc định

- **Performance; Acceptable Trade-off; Low / P3.** [App.jsx:3–24](../frontend/src/App.jsx#L3) import pages tĩnh, existing built JS542213 bytes/UI3 gzip161.71kB; frontend direct deps đều có consumer. Warning500kB là tool threshold, chưa có approved NFR/slow-device measurement.
- Cause/impact: một module graph cho mọi role; có thể tăng parse/load ban đầu nhưng chưa xác nhận user-visible bottleneck. Low/P3 do chưa measured budget failure.
- Action: giữ nguyên CQ2 tối thiểu; đo entry transfer/parse/navigation trước optional route splitting. **M nếu chọn; risk Medium** do loading/error/deep links/guards. Verify cold/warm load cùng thiết bị/network, four-width states, direct refresh và auth route boundary; không gọi giảm byte là improvement người dùng khi chưa đo.

### CQ1-18 — Feature presentation/modal ownership tách biệt có lý do

- **Architecture/reuse; Acceptable Trade-off; Low / P3.** TeamDetail502 lines/Teams361/MyTasks266 là scope local line counts, không complexity score. Shared Button/Input/Badge/PageHeader/status/deadline format đã dùng; SavedIcon/TaskIcon/ManagementIcon còn path gần giống, native dialogs có busy/restore/fallback policies khác.
- Cause/impact: feature orchestration và semantics thực sự khác; local duplication tăng việc edit nhưng generic Card/Dialog/mutation abstraction hiện sẽ rủi ro hơn lợi ích đã chứng minh. Low/P3, không mandatory refactor.
- Action: chỉ extract invitation panel/hook khi CQ1-06 cần, giữ props/domain handlers rõ; common icon path chỉ khi identical geometry/meaning+consumers được kiểm. **M nếu chọn; risk Medium**. Verify keyboard/StrictMode/role/busy/cancel/removed-trigger và Task/Saved layout. Không gom date semantics, status/business validators FE/BE thành abstraction mới chỉ vì tương tự.

## 5. Dead-code and dependency removal disposition

| Candidate | Kết luận/evidence | CQ2 disposition |
| --- | --- | --- |
| 5 one-comment skeletons, Foundation screen | CQ1-14; source graph+runtime entry+dynamic/config/script/test follow-up đều không thấy consumer | Optional safe-cleanup shortlist, recheck before deletion; Foundation owner/dev intent cần xác nhận |
| `devpostSync.js` | `services/sources/devpost.js` import fetch/map helpers; tests còn dùng | **Retain**; scheduler cũ không còn entrypoint không có nghĩa cả module unused |
| `usePersonalData.js` | ProfileStatistics import+call getDashboard; Calendar thôi dùng không có nghĩa dead | **Retain** |
| `.sh-tone-*`, `.sh-deadline-*`, `.task-deadline--*`, `.task-status-icon--*` | MyHackathons/PersonalTaskItem template strings tạo class; variants từ domain maps | **Retain**; literal string scan cho false positives |
| Aliased status imports | `taskStatuses as statuses`, `taskStatusMeta as statusMeta`, `registrationStatuses as statuses` dùng alias trong JSX | **Retain**; không unused import finding nào được xác nhận qua scan này |
| Brand SVG/fonts/favicon/OFL | BrandLogo/AuthBrandPanel, CSS URL connected-nodes, @font-face và index/public BASE_URL consumers | **Retain**; master/mirror/licensing không phải duplicate rác |
| Dependencies/dev tooling | 15 direct packages có code/config/CSS/npm-script consumers; runtime/dev split hợp lý, lock/direct installed khớp | **No confirmed removable package**; no upgrade, lock regen hoặc unused-package tool install |
| Script suites/seeds/migrations | Không route import là bình thường; CLI consumers qua npm/docs/manual Final gates | **Retain**; không chạy seed/migration/sync để kiểm usage |
| Dist/node_modules/temp reports | Existing `.gitignore` loại outputs/tooling/env; untracked docs/submission là user work | Không xóa; không dùng hygiene làm lý do discard dirty baseline |
| Logs/comments | Source scan không thấy FE console/debugger/rawHTML/eval; BE logs quan sát là operational/generic sanitized messages. TODO Phase4 thuộc CQ1-14 | Không xóa operational logs; không chứng nhận exhaustive log/secret safety từ search |

## 6. Architecture and maintainability disposition

Giữ controller trực tiếp cho CRUD đơn giản; service layer hiện có hợp lý cho email/login/sync. `teamMutation` reread membership/Leader trong transaction, touch Team để serialize conflicting mutations và `finally endSession`; không bóc transaction thành nhiều independent writes. Task status/review/reassign/legacy deadline là domain rules, không generic CRUD.

Frontend owner/session/request guards ở MyTasks/Schedule/Registrations và token-at-request trong Axios là reusable patterns đáng giữ. Hooks abort/listener/timer cleanup nhìn chung có ở inspected paths. TeamDetail invitation/visibility/request actions không theo cùng guard là CQ1-06; invite status catch rỗng ở74 còn làm status unavailable trông giống inactive. Gộp error-state handling vào cùng scope nhỏ khi sửa lifecycle, không tạo finding riêng để tăng số lượng.

Trùng FE/BE validation không tự động là duplication sai: backend phải enforce dù FE validate UX. Task/Registration statuses và dates khác domain không gom chung. Existing UI2/UI3 đã bỏ caps/overrides/old controls; không đề nghị lại các cleanup đã làm. Near-colors/icon/modal sharing giữ CQ1-18 cho đến có equivalence/regression evidence.

## 7. Performance and security assessment

**Performance:** chỉ CQ1-09 có query-count defect rõ và cách batch hiện có. Sync load toàn active H mỗi source và linear title comparisons là scaling concern chưa đo; giữ cùng CQ1-12/PD07, không thêm index/cache theo phỏng đoán. Task aggregation đã membership-first/facet và batch team/H; không report lại fan-out cũ đã sửa. Offset skip và Task index suitability cần representative `explain`, actual cardinality/query targets ở CQ3 trước đổi index. Không có profiling xác nhận unnecessary re-render hoặc memory leak; countdown interval có cleanup, clipboard timeout ngắn không đủ bằng chứng leak nghiêm trọng để refactor riêng.

Fonts654284 raw bytes/TTF có lịch sử tooling WOFF2 unavailable; giữ license/glyph Vietnamese. Không cài package hoặc đổi font format trong audit; cold/warm font loading/CLS/accessibility measurement trước optional conversion. Không speculative memo/useMemo/cache/lazy-loading recommendation mặc định.

**Defensive security boundaries đối chiếu source:**

- Auth middleware verify established JWT library/algorithm allowlist+expiry, reread User/authVersion; requireAdmin theo DB role. Không nghiên cứu/đánh giá độ khó hoặc điểm yếu toán học của primitive mật mã.
- teamAccess membership filter và Task resource+team scoping; mutation reread quyền trong transaction. Admin không bypass membership. Public profile route cần auth; privacy visibility+shared membership, response allowlist và email owner-only sau FR được giữ.
- Input whitelist/ObjectId/date/type checks, escape search regex, duplicate409 ở module boundaries; CQ1-05 là thiếu mapped business404, không phải stack/secret disclosure đã phát hiện.
- Password bcrypt/length-byte validation, security CAS/revision, recovery/email pending binding/single-use conditions có trong inspected code. Source không thay real DB races/provider delivery verification.
- React text rendering/URL validation, không thấy `dangerouslySetInnerHTML` trong inspected source scan. Bearer sessionStorage là baseline; không tự chuyển cookie hoặc thêm CSRF workflow không phù hợp cơ chế hiện có. CORS exact origin là boundary phụ, không thay authorization.
- Axios late401 guard so token-at-request; generation guards ở security/Profile/Saved/Schedule/MyTasks đáng giữ. TeamDetail issue là stale client workspace; không khẳng định backend cấp quyền trái phép.
- npm audit snapshot0 advisories ở cả hai lock trees. Actual host proxy/rate quotas, mailbox, deployedSHA, edge protection/signup abuse limits và toàn lịch sử secrets chưa xác minh; không gán confirmed security vulnerability cho điều chưa có evidence.

Không phát hiện Critical/P0 mới trong phạm vi đã đọc/kiểm; đây không phải security certification hoặc penetration-test PASS.

## 8. Baseline test failure analysis

Năm **frontend** cases dưới đây đều OPEN/test drift; expected/actual lấy actual SP3/UI3 logs và đối chiếu assertion/source hiện tại. Calendar3FAIL còn tái hiện độc lập trên pre-UI3 snapshot theo11. Không rerun tests đã biết cùng điều kiện chỉ để lặp log. Không đổi test trong CQ1.

| Case/file/symbol | Expected của test → actual/evidence | Cause, risk và recommended disposition |
| --- | --- | --- |
| **B1 / TC-124** `features/product/productIntegration.test.js:249`, MB-T06 title/status combine and reset; mutation/remove retain shared reload behavior | Test254 cần Saved `/schedule` link → không có; SP3 frontend.tap và UI3 bounded runs FAIL ở assertion này | **Confirmed test drift**, không runtime navigation defect. Current page dùng context `loaded/owner/updateStatus/remove`; fixture251 không cung cấp đủ, vẫn mock registrationsApi; selectors placeholder/select/reset259 cũ cũng lệch segmented status/button flow. Rủi ro: filtering, status/remove/reload assertions255–259 chưa chạy. Maintain fixture+controls theo contract, kiểm 0/1/N pages, combined filters/reset/owner/cancel/errors/double-submit/context reload thật; không chỉ xóa assertion link để PASS |
| **B2 / TC-144** `features/profile/profile-g.test.js:50`, G-T03/G-T04/G-T05 source lifecycle |58 cần `!user || user.onboardingCompleted === false`;59 cần old deps literal → hiện owner=`user && user.onboardingCompleted !== false ? id:session : ''`, effect deps owner/revision/savedPage | **Confirmed source-test drift**; predicate tương đương cho eligibility, không chứng minh runtime bug/coverage đủ. Line59 là downstream stale assertion nữa. Verify no request incomplete/guest, reload completed/legacy/Admin, new session identity, pre-mutation list invalidation and delayed responses; giữ wizard CAS/monotonic completion assertions52–56 |
| **B3 / TC-157** `features/schedule/calendar.test.js:30`, buildEvents creates deadline/start/end… |40–41 cần6 deadline/start/end events và old keys/type → current buildEvents chỉ valid `registration_deadline`, thêm task deadlines qua current contract | **Confirmed test drift**, approved deadline-only change được PROGRESS checkpoint20/12 ghi rõ. Risk: invalid/missing references/status normalization/sorting và task merging chưa được case cũ kiểm đến. Thay expected theo business decision, giữ negative cases+UTC/local behavior; bổ sung tasks, same-H Saved+Team dedupe và four task statuses |
| **B4 / TC-158** cùng file53, event grouping/month filtering local day |58 cần `2026-12-31` và `2027-01-02` do start event → actual chỉ registration deadline31/12 | **Confirmed test drift**, không timezone bug đã chứng minh. Risk: assertions sau58 không execute. Dùng hai current deadline types qua timezone/month/year boundaries, local grouping/empty ranges; không sửa timezone/business data để khớp old start event |
| **B5 / TC-160** cùng file74, protected route/navigation/API |87 cần `usePersonalData(getSchedule)` source → Schedule import/call `loadCalendar`; later EmptyState/source assertions có thể stale | **Confirmed source-test drift**, không guard failure. Existing App/Nav/API checks trước đó không chứng minh E2E. Test current3-source loader, >50 paged tasks, bounded rescan/error/cancel/session, protected guest/incomplete/Admin/member and route reachability; không hạ security assertions |

Path prefix trên là `frontend/src/`. Evidence: [SP3 matrix TC-124/144/157/158/160](../submission/verification/TEST_EXECUTION_MATRIX.md), [SP3 original FE TAP](../submission/evidence/automated-tests/frontend.tap), [UI3 verification11](ui-consistency-audit/11_UI3_VERIFICATION_AND_UI4_HANDOFF.md). Line numbers trong historic inventory có thể khác working tree; symbols/current lines trong bảng là chuẩn audit.

**Backend baseline tách riêng:** BUG-SP3-03 foundation fixtures thiếu mandatory auth rate config/seam; BUG-SP3-04 D05 còn Registration prerequisite chưa mock và source/add handler cũ, G-T04 còn gọi removed `team.controller.add`. Current files vẫn mang assumptions này; không tuyên bố đã reproduce lại hoặc chỉ có5 failures toàn repository. FR report có26/28 backend targeted và4 new PASS;54 isolated DB/API checks sau FR có giá trị cho scope ghi trong report, không đóng tất cả enhancement races/index/host gates. CQ2 test maintenance phải sửa fixture để test current invite/request privacy rule, không resurrect add-email endpoint hoặc bỏ negative assertions.

## 9. Historical disposition, trade-offs and deferred work

| Historical item | Current CQ1 disposition |
| --- | --- |
| AUD-01/02/03/04/05/06/07/08/09/12/13 | CQ1-01/02/03/04/08/13/09/10/15/11/12 tương ứng; không duplicate IDs như lỗi mới độc lập |
| AUD-10 mobile focus | UI2 fixed+local member verified, retained UI3; **không re-report unresolved implementation defect**. Backdrop/resize/removed-trigger/other roles vẫn CQ3 coverage gap |
| AUD-11 docs drift | SP2 current catalog/OpenAPI giảm ambiguity nhưng API_SPEC add-email còn; CQ1-16 scoped follow-up |
| R2 Registration stale mutation/list race, MyTasks fan-out | Guards và aggregate endpoint hiện có; không mở lại thiếu evidence mới |
| UI1/UI2/UI3 colors/caps/Task sizes/modal fixes | Reuse accepted implementation; preserved desktop equal Task rows/footer/mobile natural height, Saved container grid. Không reopen visual design |

Defer CQ1-15/17/18 trừ khi người dùng chọn riêng. Không tự thêm source14, chat/AI/WebSocket, team leave/transfer/delete hoặc FR-05.3 account deletion. Không thêm cache/memoization/index chỉ vì query trông lớn; không full controller/service abstraction, universal Card/Dialog, validator package hay formatter consolidation khác semantics. No dependency upgrade/removal được evidence hỗ trợ hiện tại.

## 10. CQ2 minimal implementation proposal — chưa được phê duyệt/thực hiện

Các mục là **candidates for approval**, không phải approved changes. Thứ tự dưới đây giữ gate yêu cầu rõ; quyết định PD01–04/07 chỉ chặn nhánh phụ thuộc. Independent fixes/test maintenance có thể thực hiện trong CQ2 sau yêu cầu mới mà không chờ policy sync.

| Group / order | Finding IDs / affected files | Benefit, dependency, regression risk | Required verification / acceptance |
| --- | --- | --- | --- |
| **1 Safe cleanup**, optional cuối | CQ1-14,16;5 TODO files, Foundation candidate; API_SPEC current/history links | Ít misleading artifact/docs. Recheck current consumers; Foundation dev intent; không dùng xóa file để có performance claim. Low | Imports/config/test refs resolve; existing feature UI unchanged; build; canonical route/role/body links đúng; không source/report user work bị xóa |
| **2 Targeted refactoring**, kèm defect #3 | CQ1-06; TeamDetail invitation handlers, có thể panel/hook riêng nếu cần; current API client giữ nguyên | Reuse route/session guards, giảm path bất nhất; không dependency vào universal dialogs. Medium | Deferred success/error/finally across A→B→A/session/unmount/double-submit; no stale code/notice/busy, current team APIs unchanged; Task editor/board/invite/review roles retained |
| **3 Confirmed defect/readiness fixes**, independent đầu | CQ1-05/06/04/08; public-team error boundary, TeamDetail, render provisioning, server init seam | Restore404, lifecycle isolation, fresh deployment/index readiness. Không cần PD01/02. Risk Medium; config Low | Targeted HTTP/unit/handler cases ở mỗi finding; real testDB actual indexes/races, error prevents listen; no production writes/deploy. Exact API envelope/status, no stack exposure; lawful host evidence presence-only |
| **3b Domain/data-integrity**, decision-gated | CQ1-01/02/03; sourceSync, affected adapters/common, H update path; schema/API/UI chỉ nếu policy được duyệt | Mandatory disposition trước chốt correctness; PD01–03, race proof/replica-set fixtures trước implementation. High | Admin override survives per policy; source dates authority/uncertainty explicit; final dates invariant under parallel PATCH/sync; archive untouched; no migration hoặc payload changes ngoài approved contract |
| **4 Evidence-based performance**, optional sau correctness | CQ1-09; Registration list serializer/query; Schedule batch là reference | Remove1+N using batch, không API pagination/caching/dependency. Medium; DTO contract phải giữ | Domain reads1 khi0 items,2 khiN>0; DTO/order/null/archived/status/owner parity; saved/discovery/status/remove regression+real DB sample; same-scenario before/after query/latency logs, không claim unmeasured gain |
| **4b Optional operational hardening** | CQ1-12; scheduler/server controls/drain | PD07, current deployment assumptions; Medium | Disabled means no ingestion writes; startup/interval/overlap/failure/drain bounded; preserve source isolation. Freshness UI/distributed locks ngoài minimal scope |
| **5 Test maintenance**, đi cùng #3 rồi final | CQ1-07;5 FE cases và backend foundation/profile-d/profile-g fixtures liên quan | Restore meaningful signal, current behavior seams; không sửa assertions chỉ để green. Medium | All intended assertions reached, valid/invalid/security/cancellation checks retained; each old failure explicitly resolved/disposed; no skip, blanket snapshot update hoặc broad test-double weakening |

**Recommended minimal approval bundle:** independent CQ1-05/06/04/08 + CQ1-07 và documentation CQ1-16. Nên chốt PD01–03 trong cùng preparation để xử lý CQ1-01/02/03 trước final correctness acceptance; unresolved decision phải giữ OPEN, không đổi thành low-priority cosmetic cleanup. Có thể thêm CQ1-09 nếu thời gian cho DB comparison. CQ1-10/11/13 là evidence/policy tasks trước coding; không automatic API/proxy/archive change. CQ1-14 optional; CQ1-15/17/18 defer.

Không commit/push/deploy hoặc chạy CQ2/CQ3 dựa riêng vào roadmap này.

## 11. CQ3 verification handoff — gồm toàn bộ UI4 obligations

**UI4 không chạy thành phase riêng.** Checklist bên dưới tiếp nhận phần pending từ11/register02/UI2, không thay bằng source review/SSR. CQ3 chỉ bắt đầu khi có yêu cầu; reuse evidence chỉ khi code/config/data/test conditions còn phù hợp, ưu tiên changed areas và gaps.

| Gate | CQ3 phải xác nhận | Evidence/limit đang có |
| --- | --- | --- |
| Build/tests | Final frontend build sau chosen CQ2; affected FE/BE suites + direct regressions, no lint claim nếu chưa có script;5 baseline cases disposition và downstream coverage, BE fixtures riêng | UI3 build179 modules PASS;54/59 distinct targeted,5 baseline FAIL; không current full-suite PASS |
| Functional regression | Discovery/filter/detail/save, Saved counts/status/remove/12-per-page/clamp, Teams invite/public requests/Leader board, Task review/reassign/reopen/deadline legacy, Profile/privacy/Security/Schedule | UI3 read-only member regions+SSR; FR54 isolated DB checks chỉ scope đã báo, không full end-to-end acceptance |
| Authentication/authorization | Guest/member/Leader/Admin/outsider/incomplete/legacy; owner-vs-other privacy+email; missing/expired/revoked token, onboarding CAS/conflict, logout→new user deferred responses, server ownership từng resource | Preserve JWT/authVersion/transaction/CAS boundary; no credential/auth workaround; two legitimate accounts+disposable fixtures cho writes |
| API/errors | `/api`, data/message envelopes, ID/date/DELETE200 null, health exception; CQ1-05 missing/archived/invalid/error mapping, no stack/secret | SP2 OpenAPI/catalog và current API_SPEC; docs drift CQ1-16 cần reconcile |
| Database/integrity | Dedicated explicitly named replica-set testDB, actual invariant indexes, migrations disposition, unique races+rollback/session cleanup, H parallel date/sync/manual overrides, archive membership policy | Không lấy mocks thay required DB integration; no production/implicit-DB fixtures. Existing REG dry-run/migration gate vẫn mở |
| Performance | Chỉ khi optimization được chọn: same fixture/device/network before-after query count+payload+latency; bundle transfer/parse/font/CLS nếu có code-splitting/font work | Raw sizes hiện có, không accepted NFR target hoặc runtime bottleneck measurement; không cần unrelated broad benchmark |
| **Admin live (UI4)** | Dashboard/users/hackathons search/table/pagination/editor/validation/archive-confirm-cancel/loading/empty/error/busy, legitimate Admin session | UI3 chỉ member403 mobile; Admin source/SSR không thay live verification |
| **Auth/Onboarding (UI4)** | Guest/incomplete register/login/recovery/onboarding steps/resume/conflict/cancel; account Security password/email/logout-all; email token invalid/expired/used/success/error/retry/delivery | UI2 Login field measurements4 widths là historical; provider/safe mailbox and token flows pending, FR-05.3 giữ blocked |
| **Roles/states (UI4)** | Leader editor/review/member-request/busy/double-submit/confirm-cancel; recruitment nonmember input/error/success; Saved toast/error/empty/long/missing; Profile edit/privacy conflict/Security editors; denied/missing/error/retry | Existing member read-only matrix và Leader mobile open/cancel không save chỉ chứng minh những bước đó |
| **Responsive/visual (UI4)** | **1440/1024/768/390px** theo affected pages/roles; tablet density cuối; long Vietnamese/optional fields/local dates, no document overflow; browser khác theo gate cũ; user detailed visual acceptance | Reuse11 per-page regions, không blanket all-viewports PASS. Admin/Auth/Onboarding và rộng hơn state matrix chưa có |
| **Task/Card consistency (UI4)** | Desktop Personal Task equal rows+footer alignment, reserved title/description/metadata/review/full content access; mobile natural height, Kanban content-driven; Saved560/820/1080 container grid+footer; shell/Detail preserved | UI3 measured Task311/footer233 desktop, Saved386/footer224 trong dataset; đây là observed fixtures, không universal fixed-height contract |
| **Accessibility (UI4)** | Keyboard entry/Tab/ShiftTab/Escape/close/restore+removed trigger/drawer backdrop/resize; modal busy policies, combobox/status tabs;200% zoom, forced colors, reduced motion, contrast, screen reader labels/status/error/focus, mobile virtual keyboard | UI2 native drawer/join fixes retained. No full WCAG/contrast/keyboard certification; dùng actual browser/assistive tooling |
| Hosting/acceptance | Deployed SHA/runtime/env presence/CORS/HTTPS/SPA refresh/DB/console provenance, proxy ingress+mailbox evidence; close T08 chi tiết và remaining module Finals theo approval | Historical6E không chứng minh dirty source deployed. `runtime.lastError` chưa truy nguồn, không console-clean PASS |

Giữ T01–T08, Q13/Q14, mọi Profile/Auth/Admin/MyTasks/Calendar/REG/brand/SH/product Final và SP3 remaining gates theo PROGRESS; chỉ mark accepted với evidence tương ứng. No rubric/template assumptions: thiếu tài liệu giảng viên vẫn phải ghi giới hạn. Bug fix tests PASS không thay user acceptance hoặc host evidence.

## 12. Limitations, blockers and resume

- Không blocker để hoàn tất **audit**. Blockers cho dependent fixes/acceptance: PD01–03 field/date/conflict decisions, PD04 archive acquisition, PD07 sync ops; host topology/deployedSHA/config presence; safe mailbox và agreed NFR targets/rubric.
- CQ1 không thiết lập DB environment mới; existing FR local replica-set/check54 là historical evidence, chưa chứng minh environment đang sẵn cho races/index tests của CQ2/CQ3. Thiếu environment evidence không phải lý do chạy thử vào URI/production có sẵn.
- Không fresh build/full tests/browser/DB/provider/source-adapter live runs; không claim toàn bộ13 adapters freshness/completeness, transitive dependency safety, zero secrets hoặc all endpoint branch coverage. Dynamic references/unused exports/CSS được review bounded, không exhaustive analyzer.
- Không source/test/config/schema/dependency edits, packages install, destructive action, reset/stash/discard, commit/push/deploy. Không thực thi Phase7/CQ2/CQ3 hoặc thay quyết định baseline.
- Resume: đọc checkpoint CQ1 đầu PROGRESS và kiểm Git dirty state thực tế; dùng ID/register và CQ2 bundle§10 để chọn scope mới, không audit lại baseline đã có evidence hợp lệ. UI4 obligations chuyển thẳng CQ3§11.

Final preservation comparison: **257/257 FE/BE files giữ nguyên SHA256,0 changed/added/deleted** trong snapshot ngoài env/node_modules/dist/cache. Local report links, register counts, UTF-8 và whitespace được kiểm trước bàn giao; checkpoint PROGRESS ghi kết quả cuối. Chỉ đóng CQ1, không đóng application acceptance.
