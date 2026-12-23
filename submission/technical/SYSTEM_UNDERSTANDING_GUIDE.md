# System Understanding Guide

Current source b35dc0e; nội dung giải thích từ source/SP1/review, không báo runtime PASS. Đây là guide định hướng đọc và vấn đáp; technical docs/OpenAPI mới giữ chi tiết contract, không sao chép toàn bộ vào đây.

## System model và source of truth

HackathonHub gom cuộc thi để tìm/lưu/tracking và làm việc theo đội. Guest đọc public; User sau onboarding có workspace; Leader/member/assignee là quan hệ theo Team/Task; Admin là role danh mục và thống kê. FE giữ UI/filter/draft/session snapshot, backend quyết định quyền/input/transition, MongoDB persist records. Brevo phục vụ recovery/email-change,13 public sources cung cấp H; Vercel/Render/Atlas là documented/configured hosting, production hiện tại UNKNOWN.

Source of truth: credentials/profile/privacy→User; danh mục/dates/archive→Hackathon (có thể upstream overwrite); bookmark/tracking→Registration; membership/leader→Team; applications→TeamJoinRequest; assignee/due/status/review→Task; abuse buckets→AuthRateLimit. Calendar/progress/summary/overdue là derived, không thêm collection. UI state không tự làm evidence backend persisted hoặc acceptance.

## Walkthrough theo12câu hỏi

### Lưu cuộc thi và tracking

FR-10, FR-11; BP-01; MH-01, MH-18; API-39, API-40. Source: [registration.controller.js](../../backend/src/controllers/registration.controller.js).

1. User hành động: lưu cuộc thi và tracking.
2. React: SaveButton/RegistrationsContext.
3. HTTP: `POST /api/registrations rồi PATCH /api/registrations/{id}`.
4. Headers/params/body: Authorization Bearer, JSON hackathonId/status; ObjectId path cho update.
5. Middleware: authenticate→onboarding→Registration query guard.
6. Business logic: H exists nonarchived; owner từ phiên; unique pair; status saved/registered.
7. Data read/write: Create/update R; H projection summary cho response.
8. Response: 201/200 data R hoặc400/404/409.
9. State/UI: Apply confirmed item nếu owner/token/generation còn current; list reload.
10. Module khác: Calendar/Teams selector đọc R ở lần load; không realtime bus.
11. Failure behavior: Duplicate409 reload; error giữ feedback, không giả success.
12. Security: BM-04, BM-08, BM-14.

### Tạo đội từ cuộc thi đã lưu

FR-12; BP-04; MH-16; API-20. Source: [team.controller.js](../../backend/src/controllers/team.controller.js).

1. User hành động: tạo đội từ cuộc thi đã lưu.
2. React: Teams combobox từ shared registrations, local selected H.
3. HTTP: `POST /api/teams`.
4. Headers/params/body: Bearer; body name/hackathonId/visibility; no caller leaderId.
5. Middleware: authenticate→onboarding→query reject.
6. Business logic: Check H visible và Registration caller; leader/member caller; visibility defaultprivate.
7. Data read/write: Team.create và batch users/H summary, unique membership index.
8. Response: 201data Team;403 thiếuR,404H,409 unique.
9. State/UI: Thêm/reload đội và resetform theo handler.
10. Module khác: TeamDetail/Calendar/MyTasks dùng Team refs khi load; R không tự xóa.
11. Failure behavior: Form feedback; không đổi UI thành created khi server reject.
12. Security: BM-05, BM-06, BM-14.

### Gửi duyệt và review Task

FR-17; BP-05; MH-17, MH-20; API-33, API-34. Source: [task.controller.js](../../backend/src/controllers/task.controller.js).

1. User hành động: gửi duyệt và review task.
2. React: TeamDetail hoặc PersonalTaskItem.
3. HTTP: `PATCH nested /status, POST nested /review`.
4. Headers/params/body: Bearer; path teamId/taskId; body status hoặc decision/comment.
5. Middleware: authenticate→onboarding→teamAccess→teamMutation recheck.
6. Business logic: Assignee transition in_progress→in_review; Leader decision từ in_review/comment.
7. Data read/write: Task+Team transaction, submittedAt/review metadata theo workflow.
8. Response: 200data Task;403 actor,404 scope,409 state.
9. State/UI: Refresh local tasks/MyTasks, preserve editor/focus guards.
10. Module khác: Progress/profileStats/Calendar phản ánh lầnread sau.
11. Failure behavior: Pending disabled; showerror; failed cancel không rollbackserver guaranteed.
12. Security: BM-05, BM-06, BM-14.

### Đổi email và thu hồi phiên cũ

FR-06; BP-03; MH-09, MH-07; API-08, API-09. Source: [accountSecurity.controller.js](../../backend/src/controllers/accountSecurity.controller.js).

1. User hành động: đổi email và thu hồi phiên cũ.
2. React: AccountSecurity form và VerifyEmailChange fragment parser.
3. HTTP: `POST /api/auth/change-email, POST /api/auth/verify-email-change`.
4. Headers/params/body: Request Bearer+currentPassword/newEmail; verify public token body; token không URL query.
5. Middleware: Auth/rate cho request; public verify rate/config guard.
6. Business logic: Current credential/version/email binding; hashpending+expiry; verify CAS+unique new email.
7. Data read/write: User.pending/security version updates, AuthRateLimit; Brevo verification/notification.
8. Response: 200data null+owner header khiverify;400/409/429/503 theo branch.
9. State/UI: Cleanup fragment; session cleanup chỉ đúng owner+unchanged session; feedback/login.
10. Module khác: JWT cũ rejected khi next protectedrequest; profile identity thayđổi.
11. Failure behavior: Mailfail conditionalrollback; notif failure sauverify không đảo success.
12. Security: BM-03, BM-09, BM-10, BM-12.

## Technical decisions và trade-offs

Các lý do là phân tích dựa implementation, không tự kể như lịch sử quyết định của nhóm.

| Implementation decision | Benefit | Cost/limitation | Alternative (chưa triển khai) |
| --- | --- | --- | --- |
| SPA + REST | UI/state reuse, protocol rõ | Hosting rewrite/cross-origin/token lifecycle | Server-rendered app hoặc cookie sessions; chưa triển khai |
| Mongo document+refs | Embedded profile đọc/update đơn vị nhỏ | No FK/cascade, memberships cầnindex/transaction | SQL relational constraints; không tự đổi stack |
| JWT + authVersion | Bearer hợpSPA, revocation qua version | DBlookup/request, script cùngorigin đọc storage | Cookie/opaque session+store; baseline vẫn sessionStorage |
| Context/local/URL state | Ít dependency, domain scope rõ | Invalidation thủ công, async/stale/session guards | Query cache/state library; chưa cần thay trong SP2 |
| Task state machine | Approval tách actor tránh arbitrarydone | Thêm bước/comment và metadata rules | Simple statusCRUD đánh đổi approval; chưa thay contract |
| Soft archive | Giữ refs/history cho R/Team/Task | Queries/link visibility phức tạp; join policy AUD-06 | Harddelete/cascade không MVP |
| Calendar client aggregation | Reuse3 API/scopes, no Event schema | Nhiềupages/no crosspage snapshot | Servercalendar snapshot endpoint; proposed only |
| External scheduler | Không manual admin trigger, update12h | Process-onlyguard, startup effects, inferreddates/overwrite | Dedicatedjob/distributedlock/provenance; proposed only |

## Report mapping — chưa xác nhận template

Ba template chính thức chưa được cung cấp. Tên/section chương dưới đây là **bố trí nội dung tạm thời**, không trích dẫn hoặc giả định cấu trúc chính thức; thay theo template khi có. Chỉ mapping Chương1–7, chưa viết Word; nội dung kỹ thuật có source-based draft, evidence/runtime/figures chưa đầy đủ.

| Report Chapter | Section | Technical Document | Diagram | Related Catalog | Missing Evidence |
| --- | --- | --- | --- | --- | --- |
| Chương1 (mapping tạm) | Bài toán, mục tiêu, actors, scope | ../PROJECT_INVENTORY.md | ../diagrams/architecture/01-context.mmd | REQUIREMENTS.md | Template/rubric, tên nhóm và bối cảnh do nhóm xác nhận |
| Chương2 (mapping tạm) | Requirements, use cases, businessprocess/rules | BUSINESS_PROCESSES.md; BUSINESS_RULES.md | ../diagrams/use-case/01-use-cases.mmd; activity5; state3 | REQUIREMENTS.md; TRACEABILITY_MATRIX.md | Official requirement priority và acceptance evidence |
| Chương3 (mapping tạm) | Systemarchitecture/stack/boundaries | SYSTEM_ARCHITECTURE.md | ../diagrams/architecture/02-logical.mmd; 03-data-flow | PROJECT_INVENTORY.md | Diagramrender/readability; nhóm xác nhận design rationale |
| Chương4 (mapping tạm) | Frontend/routing/state/HTTP/UI | FRONTEND_DESIGN.md | sequence login/save/calendar | SCREEN_CATALOG.md | Desktop/mobile screenshots, keyboard/accessibility states |
| Chương5 (mapping tạm) | Backend/API/security/requestlifecycle | BACKEND_DESIGN.md; API_DESIGN.md; SECURITY_DESIGN.md; openapi.yaml | 8 sequence; taskstate | API_CATALOG.md; SECURITY_CATALOG.md | HTTPnegative/privacy/security/runtime/APIvalidator fullengine |
| Chương6 (mapping tạm) | Database/dictionary/integrity/query | DATABASE_DESIGN.md; DATA_DICTIONARY.md | ../diagrams/data-model/01-conceptual.mmd; 02-documents | DATA_MODEL_CATALOG.md | ActualDB/indexes/transactions/races/migration proof |
| Chương7 (mapping tạm) | Integration/deploy/limits/testing discussion | INTEGRATION_DESIGN.md; DEPLOYMENT_ARCHITECTURE.md | deployment + syncsequence | TEST_INVENTORY.md; SUBMISSION_GAP_ANALYSIS.md | Hosting/email/performance/currentE2E/results/AI+contribution từSP4 |

## 25 câu hỏi vấn đáp

| Câu hỏi | Trả lời ngắn | Source |
| --- | --- | --- |
| Vì sao dùng SPA và API riêng? | React giữ UI/state, Express authority bảo mật/data; reuse UI nhanh nhưng deep link cần hosting rewrite và client snapshot có thể stale. | [main.jsx](../../frontend/src/main.jsx) |
| Request chạy ở client và server khác nhau thế nào? | FE event/state/Axios chạy browser; CORS/auth/controller/Mongoose chạy Node; browser không kết nối Atlas trực tiếp. | [app.js](../../backend/src/app.js) |
| Tại sao route guard chưa bảo vệ dữ liệu? | User có thể gọi HTTP ngoài UI; backend verify JWT/user/version và scope resource trước query mới là authority. | [auth.js](../../backend/src/middleware/auth.js) |
| Context thay Redux/React Query thế nào? | Auth/Registration contexts chia shared state có generation/refresh; pages giữ local/URL state; chưa automatic cache invalidation/realtime. | [RegistrationsContext.jsx](../../frontend/src/features/registrations/RegistrationsContext.jsx) |
| 401 có luôn xóa phiên đang dùng không? | Chỉ nếu token request vẫn trùng sessionStorage và không login/register; tránh401 của request cũ xóa phiên mới. | [client.js](../../frontend/src/api/client.js) |
| URL và component state chia trách nhiệm ra sao? | Discovery/MyTasks giữ filter/page trong URL để reload/deeplink; Saved local filter/sort/page; Calendar selected day/category không request. | [MyTasks.jsx](../../frontend/src/pages/MyTasks.jsx) |
| Đã có full service layer chưa? | Không: controllers gọi model trực tiếp; services cho login/recovery/email/sync, utils cho validation/workflow/transaction. | [registration.controller.js](../../backend/src/controllers/registration.controller.js) |
| POST action review có phải HTTP sai không? | Đây là action state transition có validation/side effects; contract dùng POST/review/reopen, không tự đổi thành CRUD/PATCH chung. | [task.routes.js](../../backend/src/routes/task.routes.js) |
| Status enum4 nghĩa là đổi tùy ý4trạng thái? | Không, todo→in_progress→in_review; Leader approve/reject/reopen, assignee chỉ accept/submit; invalid transition409. | [taskWorkflow.js](../../backend/src/utils/taskWorkflow.js) |
| Leader có thể tự nhận Task của người khác không? | Không qua status API; Leader phải đồng thời assignee của Task. Muốn đổi người dùng content PATCH với membership và reset workflow rules. | [task.controller.js](../../backend/src/controllers/task.controller.js) |
| Giao lại Task done thế nào? | Direct reassignment409; Leader reopen done→in_progress clearreview, rồi đổi assignee→todo. | [task.controller.js](../../backend/src/controllers/task.controller.js) |
| Tạo đội cần gì và join có giống vậy không? | Creator cần R saved/registered/legacy preparing và Hnonarchived; join/request dùng code/public membership checks, không Registration exists check tương tự. | [team.controller.js](../../backend/src/controllers/team.controller.js) |
| Một người có nhiều đội trong cùng H được không? | Không theo unique(H,memberIds) multikey + join/approve checks; actual index readiness chưa verified. | [Team.js](../../backend/src/models/Team.js) |
| Xóa member còn Task done có được không? | Không, Task.exists không lọc status; mọi assigned Task chặn remove tới khi giao lại theo workflow. | [team.controller.js](../../backend/src/controllers/team.controller.js) |
| Vì sao dùng transaction và touch Team? | Các membership/task writes chia cùng Team doc/version, tạo conflict để retry và kiểm quyền mới; cần replica set; createTeam không transaction toàn bộ. | [teamMutation.js](../../backend/src/utils/teamMutation.js) |
| Revision profile khác __v thế nào? | profileRevision app CAS match rồi dotted set/inc; legacy0compatible. __v Team được touch thủ công; không global Mongoose optimisticConcurrency. | [profile.controller.js](../../backend/src/controllers/profile.controller.js) |
| Ref ObjectId có FK/cascade không? | Không; validators/controllers kiểm exist/scope, populate/query join logic. Dangling H được xử lý null/drop tùy DTO; không auto cleanup. | [schedule.controller.js](../../backend/src/controllers/schedule.controller.js) |
| Index khai báo đã chắc tồn tại DB? | Chưa; schema.index chỉ declaration, startup explicit await một sốmodels; Team/JoinRequest actual readiness AUD-05 cần DB evidence. | [server.js](../../backend/src/server.js) |
| JWT stateless sao mỗi request còn đọc User? | Signature/exp xác nhận token, User lookup/authVersion cho account existence/revocation; đổi credential/logout-all tăngversion. | [auth.js](../../backend/src/middleware/auth.js) |
| Logout có vô hiệu hóa token bị sao chép không? | Local logout chỉ xóa tab storage/state; token cũ còn tới expiry trừ authVersion đổi qua logout-all/reset/change/verify. | [AuthContext.jsx](../../frontend/src/context/AuthContext.jsx) |
| Recovery trả200 có chắc email delivered? | Không: generic response tránh enumeration, quota/unknown/provider error có thể không gửi; messageId chỉ provider acceptance, inbox cần SP3. | [passwordRecovery.js](../../backend/src/services/passwordRecovery.js) |
| Profile public có ai xem cũng được không? | Endpoint yêu cầu Bearer+onboarding, canView visibility+sharedteams; owner exception, flags quyết định email/social/activity; Admin không bypass. | [publicProfile.controller.js](../../backend/src/controllers/publicProfile.controller.js) |
| Calendar có Event collection hoặc snapshot nhất quán không? | Không: frontend combine3 APIs, dedupe2deadline types. Offset rescan phát hiện metadata mismatch nhưng same-count edits có thể lọt; asOf không snapshot token. | [loadCalendar.js](../../frontend/src/features/schedule/loadCalendar.js) |
| Sync có bảo toàn Admin edits và official dates không? | Chỉ giữ archived; source fields $set có thể overwrite edits. Missing dates được suy ra, không dateConfidence; AUD-01/02 chưa fix. | [sourceSync.js](../../backend/src/services/sourceSync.js) |
| Có thể khẳng định production từ render.yaml không? | Không: đó là repo config, blueprint off và thiếu AUTH_RATE_KEY_SECRET provisioning; cần host deployedSHA/runtime/env-presence/HTTPS/CORS evidence. | [render.yaml](../../render.yaml) |

Liên kết tài liệu trong mapping: [system](SYSTEM_ARCHITECTURE.md), [processes](BUSINESS_PROCESSES.md), [rules](BUSINESS_RULES.md), [frontend](FRONTEND_DESIGN.md), [backend](BACKEND_DESIGN.md), [API](API_DESIGN.md), [OpenAPI](openapi.yaml), [database](DATABASE_DESIGN.md), [dictionary](DATA_DICTIONARY.md), [security](SECURITY_DESIGN.md), [integration](INTEGRATION_DESIGN.md), [deployment](DEPLOYMENT_ARCHITECTURE.md), [diagram index](../diagrams/README.md), [SP1 catalogs](../README.md), [gaps](../SUBMISSION_GAP_ANALYSIS.md).

SP3 ưu tiên critical flows trên testDB/mailbox được phép, current ownership/privacy/Taskworkflow/races/Calendarpaging, screenshots/mobile/keyboard, hosting/envpresence/runtime và NFR đo lường đã chốt. Source implementation không thay results; SP4 mới thu team contribution/AIusage, SP5/6 mới Word/PPT. Không tự chuyển bước từ guide này.
