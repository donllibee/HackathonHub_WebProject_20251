# MyTasks Enhancement Plan

## 1. Current Implementation Assessment

MT0 — MYTASKS REVIEW & ENHANCEMENT PLAN COMPLETED — AWAITING IMPLEMENTATION APPROVAL.

Ngày review 2026-12-20, local `main`, HEAD `0255ac9` (`refinement plan`). Working tree sạch khi bắt đầu. Review tĩnh theo source hiện tại, kế thừa findings R0–R2 và roadmap R3. Chỉ tạo kế hoạch và checkpoint. Mọi acceptance runtime dưới đây đang PENDING. MT1–MT7 và MT Final cần yêu cầu riêng.

- `/my-tasks` nằm trong ProtectedRoute và OnboardingGuard. Trang gọi danh sách đội rồi N danh sách Task, lọc `assigneeId === user._id` tại client. Team API kiểm current membership và onboarding, có no-store. [MyTasks](../frontend/src/pages/MyTasks.jsx), [routes](../frontend/src/App.jsx), [Team routes](../backend/src/routes/team.routes.js), [teamAccess](../backend/src/middleware/teamAccess.js).
- Có progress toàn tập, bốn status và counts, status query URL, title search, team filter, overdue, reset, explicit refresh, review feedback và link Board. Render hiện tại là grid cards hai cột ở desktop. [MyTasks](../frontend/src/pages/MyTasks.jsx).
- Task có assignee/deadline bắt buộc, bốn status, submittedAt/reviewedAt/lastReviewDecision/reviewComment. Create và edit nhận status, review endpoint riêng bắt buộc comment trim 1–2000. Reject hiện trả todo. [model](../backend/src/models/Task.js), [validator](../backend/src/utils/teamInput.js), [controller](../backend/src/controllers/task.controller.js).
- Board thực thi trong TeamDetail qua prop board, dùng chung create/edit/review logic. TaskBoard/TaskCard/TaskForm trong features/tasks chỉ là TODO, chưa phải component có thể tái sử dụng. [TeamDetail](../frontend/src/pages/TeamDetail.jsx), [task skeletons](../frontend/src/features/tasks/).
- AuthContext có sessionId generation và token checks để tham khảo. MyTasks read có AbortController, mutation chỉ có busyId state và optimistic status, chưa áp dụng sessionId/token guard. [AuthContext](../frontend/src/context/AuthContext.jsx), [MyTasks](../frontend/src/pages/MyTasks.jsx).

## 2. Existing Features to Preserve

| Phân loại | Phần hiện có | Yêu cầu bảo toàn |
| --- | --- | --- |
| KEEP | React/JS/Vite/Tailwind, Express/CommonJS/Mongoose | Giữ stack, phiên bản, Indigo–Slate–White, dependencies |
| ALREADY IMPLEMENTED | Personal aggregation, status tabs/counts, progress | Scope assigned/current memberships, progress toàn tập, rỗng 0% |
| ALREADY IMPLEMENTED | Assignee nhận việc/gửi duyệt, Leader review với comment | Backend quyết định quyền, transaction retry hiện hữu |
| ALREADY IMPLEMENTED | Search title, team/overdue/status filters, reset | Literal trim/case-insensitive substring và URL status |
| ALREADY IMPLEMENTED | Feedback, deadline local-time, overdue chưa done, Board links | Giữ context, labels bằng chữ và đường điều hướng |
| KEEP | DTO/privacy guards, whitelist, ObjectId/date validation | Không nhận role/user/leader tùy ý hoặc lộ dữ liệu riêng |
| KEEP | Archive giữ workspace, membership hiện tại | Giữ assignment/removal policy và attribution hiện hữu |

Các phần trên đã tồn tại ở HEAD do các lượt phát triển trước hoàn thành. MT0 xác nhận bằng source, chưa xác minh runtime hoặc quy trách nhiệm tác giả theo lịch sử commit.

## 3. Findings

| ID / phân loại | Evidence hiện tại và ảnh hưởng | Phạm vi đề xuất |
| --- | --- | --- |
| R0-01 / FIX / P1 | Controller create nhận status bất kỳ hợp lệ, Leader edit/status đặt done trực tiếp. Không thống nhất review provenance, reopen/reassign giữ metadata cũ | MT1 kiểm mọi write path, cả create và self-assigned |
| MT0-01 / FIX | Review reject trả todo, MyTasks/Board feedback chỉ hiện rejected khi todo. Target mới yêu cầu in_progress | MT1 đổi controller, feedback, notices, contract cùng mốc |
| R0-03 / IMPROVE / P2 | team.hackathon đã có title/archived, MyTasks chỉ render tên đội | MT4 thêm context và Team Detail link. CTA create/join đội ngoài scope |
| R0-06 / FIX / P2 | Promise.all reject toàn tập, tasks=null trở thành [] nên initial error có thể đi cùng empty | MT2/3 state model loading/error/loaded-empty riêng, retry |
| R0-09 / IMPROVE / P2 | Mount/revision fetch và explicit refresh có sẵn, mutation chỉ cập nhật status local | MT2/6 page-entry fetch và refetch sau mutation, giữ guards |
| R1-02 / FIX / P2 | ProfileActivity statuses và PublicProfile sharedActivity thiếu in_review | MT1 bổ sung Chờ duyệt, giữ privacy/activity scope |
| R1-04 / DEFER / P2 | TeamDetail chứa members và task editor/board, Board route dùng cùng component | Chỉ sửa integration cần thiết. Restructure Team Detail toàn phần cần scope riêng |
| R1-05 / IMPROVE / P2 | styles.css bỏ outline/shadow text-entry, aria-invalid giữ red border kể cả focus | MT7 đánh giá control bị ảnh hưởng, cần indicator invalid-focus nhìn được. Global fix cần phê duyệt shared-consumer scope |
| R2-04 / IMPROVE / P2 | 1+N HTTP, toàn bộ task đội trước lọc cá nhân, Team summary còn tải member summaries | MT2 cân nhắc endpoint riêng. Registration N+1 ngoài scope |
| R2-05 / DEFER phần rộng / P2 | Task chỉ index teamId, Team unique (hackathonId,memberIds), startup chưa await Team.init rõ | MT2 đánh giá query, Final kiểm indexes/explain nếu được phép. Startup readiness toàn dự án cần scope riêng |
| MT0-02 / FIX | busyId state chưa khóa đồng bộ, mutation không kiểm token/generation, response có thể áp dụng sau session đổi | MT2 dùng pending ref, current-session guard cả success/catch/finally, reset state |
| MT0-03 / IMPROVE | Default sort chỉ dueDate, thiếu done-last/default grouping và tie-break; title search chưa null-safe tại HEAD | MT5 sort ổn định, search ba trường null-safe, xử lý date thiếu/không hợp lệ |
| MT0-04 / ADD | Chưa có Due Soon, sort selector, list layout, description preview, Task detail read-only chung | MT3–5 theo decisions. Ưu tiên Board làm destination chi tiết để hạn chế CRUD trùng |

API_SPEC và DATABASE vẫn có bảng ba status và thiếu review endpoint/metadata trong phần Task. Source là cơ sở mô tả hiện trạng. Chỉ cập nhật hợp đồng triển khai sau approval, giữ baseline lịch sử rõ ràng. [API_SPEC](API_SPEC.md), [DATABASE](DATABASE.md).

## 4. Consolidated Checklist

- [x] MT0 đọc checkpoint/kế hoạch gốc, review targeted source và đối chiếu chín findings được yêu cầu.
- [x] Phân loại KEEP / ALREADY IMPLEMENTED / FIX / IMPROVE / ADD / DEFER.
- [x] MT1 source implementation hoàn thành, execution verification pending MT Final.
- [x] MT2 implementation source/API/guards/state/docs hoàn tất, execution pending Final.
- [x] MT3 header/summary/progress/tabs/toolbar/result count/list container/pagination hoàn tất source, runtime pending Final.
- [x] MT4 horizontal Task List/context/actions/read-only dialog hoàn tất source, runtime pending Final.
- [x] MT5 debounce/search/deadline filters/four sort modes/indicators/reset/page rules hoàn tất source, execution pending Final.
- [x] MT6 navigation/URL state/return context/integration consistency hoàn tất source, execution pending Final.
- [x] MT7 scoped visual/responsive/accessibility polish và consolidated checklist hoàn tất source, execution pending Final.
- [ ] MT Final execution verification sau phê duyệt riêng, ghi actual evidence và giới hạn.

## 5. Task Workflow — MT1 Implementation

Yêu cầu MT1 ngày 2026-12-20 thay metadata/reopen proposal MT0. Source đã áp dụng create todo, assignee todo→in_progress→in_review, Leader review approve→done hoặc reject→in_progress. General edit từ chối status, reassign khác người về todo/reset metadata, cùng người giữ nguyên. Done không reassign khác người. Resubmit giữ review feedback gần nhất với nhãn lần duyệt trước. Comment trim1–2000 giữ policy hiện tại. Leader self-review vẫn phải submit và comment.

Reset gồm submittedAt=null, reviewedAt=null, lastReviewDecision=null, reviewComment=''. Edit title/description/deadline giữ metadata. Transaction helper hiện hữu được giữ, active assignee kiểm current membership. Legacy done không backfill, legacy rejected todo còn đọc/nhận việc lại được.

**MT1-B01 RESOLVED** người dùng đã duyệt endpoint tối thiểu trong lượt MT1. POST `/api/teams/:id/tasks/:taskId/reopen`, body `{}`, current Leader-only, done→in_progress, current-member assignee, reset cả bốn metadata trong transaction. Board có hành động Mở lại và xác nhận reset, general edit/status tiếp tục chặn reopen.

## 6. Personal Tasks API — MT2 Implemented

Người dùng phê duyệt endpoint dedicated trong yêu cầu MT2, thay proposal MT0/PD10-A. `GET /api/my-tasks` đã triển khai auth/onboarding/no-store, session-inferred current assignee + current memberships, Admin không bypass, DTO allowlist với Team/Hackathon context kể cả archived.

Contract MT2 được mở rộng tối thiểu ở MT5 bằng deadline enum và priority sort, giữ q/status/teamId/overdue/dueFrom/dueTo/page/limit. Default20/max50, sort priority/due_asc/due_desc/updated_desc với _id tie-break. Calendar date range vẫn lower-inclusive/upper-exclusive, một/both bounds, validate from<to. Query unknown/duplicate/type-invalid400, conflict deadline/overdue hoặc none/range400. Details canonical tại [API_SPEC](API_SPEC.md#personal-tasks--mt2-2026-12-20).

Response `{data:{items,total,page,limit,summary,teams,asOf}}`. Summary gồm total/todo/in_progress/in_review/done/completionRate và tính trên toàn membership-assigned scope trước filters/range/page. Total pagination chỉ filtered results, teams options toàn current memberships. Team và Hackathon projections nhỏ, Task aggregation base scope và ba facet summary/count/items, filter/sort trước pagination. Không client fan-out hoặc N+1 metadata, số reads không tăng theo số đội. Không snapshot guarantee giữa các queries/pages.

Frontend có personal API client, thay read fan-out, giữ UI và mutations MT1, thêm shared pagination tối thiểu. Server summary thay page-derived counts. Session-key remount reset private state, token/sessionId/AbortController/request sequence/latest key bảo vệ reads và mutation responses. Mutation ref ngăn duplicate, success invalidate reads cũ rồi fetch mới, clamp page khi total giảm. Initial loading/error/empty/no-match và background stale/error riêng, stale actions bị khóa. Page-entry mount và explicit refresh phản ánh external changes. Calendar/Schedule chưa đổi, future range consumer phải lấy đủ mọi trang và xử lý concurrent dataset changes.

Static index assessment tại [DATABASE](DATABASE.md#mt2-personal-read-query), không schema/index changes hoặc measured performance claims.

## 7. Information Architecture — MT3 Implemented

Thứ tự hiện tại là Header → 5 Summary Cards → Personal Progress → Status Tabs → Search/Filter Toolbar → Filtered Result Count → Existing Task List → Pagination.

- Header cố định “Công việc”, mô tả “Theo dõi và quản lý công việc được giao cho bạn.” và một nút Làm mới. Bỏ metadata header biến đổi theo status cùng các quick links đầu trang.
- Năm white cards độc lập total/todo/in_progress/in_review/done dùng trực tiếp server summary. Labels và accent status tái sử dụng taskStatus.js, tổng dùng Indigo. Icon SVG nhỏ aria-hidden, numeric tabular-nums, min-w-0/break-words. Grid2 cột mobile, md3, xl5, không fixed card width.
- Personal Progress dùng summary.completionRate và done/total, text count+percent, role progressbar/name/min/max/now/value text. Server total0 hiển thị0% thật. Initial loading/error hoặc summary missing/invalid không hiện zero giả, có retry khi summary chưa khả dụng.
- Status tabs Tất cả và bốn status dùng URL status làm nguồn duy nhất. Active underline/background Indigo, focus-visible, tablist/tab/tabpanel và aria-selected/controls/labelledby. Roving tabindex, Left/Right quay vòng, Home/End và native Enter/Space, wrap mobile. Chọn tab giữ search/team/overdue/default sort, reset page1 qua lifecycle MT2.
- Toolbar tái sử dụng Input, Input as select, Button, overdue checkbox hiện có. Đặt lại xóa search/team/overdue, reset page1 và giữ status tab. Không thêm sort/Due Soon controls. Nút reset disabled khi bộ lọc phụ rỗng, không xóa status qua reset no-match.
- Filtered result count lấy data.total, current page count lấy items.length và summary total chỉ từ summary.total. Pagination giữ ManagementPagination và page correction MT2.
- Task Item/card/actions/feedback/Board links và read/mutation lifecycle giữ nguyên nội dung source trong lượt MT3. No assigned tasks và no-match đặt sau toolbar/result count, summary0 vẫn có layout đầy đủ. Refresh giữ dữ liệu trước cùng feedback stale/loading/error MT2.

MT4 đã được yêu cầu và triển khai Task List/details theo checkpoint riêng bên dưới. MT5 phụ trách Due Soon và controls/sort enhancements khi được yêu cầu.

## 8. Implementation Phases MT0–MT7

| Phase | Deliverables và static gate | Execution |
| --- | --- | --- |
| MT0 | Assessment, findings, kế hoạch, decision checklist và checkpoint | Hoàn thành review tĩnh |
| MT1 | Transition invariant mọi write path, metadata, Board feedback/notices, Profile labels, contract docs | Chờ approval, kiểm source/diff/contract |
| MT2 | Fetching A/B được chọn, session guards/lock, cancel, refresh, API docs nếu B | Chờ contract và phase approval, static review |
| MT3 | Header/summary/progress/tabs/toolbar/result count/existing list/pagination | Source implemented, Final verification pending |
| MT4 | Horizontal Task List/contextual assignee actions/read-only detail dialog, preview/feedback/Board links | Source implemented, Final verification pending |
| MT5 | Search/debounce, deadline enum, priority/due_asc/due_desc/updated_desc, reset giữ tab | Source implemented, execution pending Final |
| MT6 | URL filters/validated return context/contextual links, freshness/Profile/Calendar compatibility review | Source implemented, Final verification pending |
| MT7 | Responsive/long content/keyboard/focus/busy/accessible states | Shared-control impact review, static review |
| MT Final | Checklist section12 và evidence thực chạy | Chỉ khi user phê duyệt execution |

Thứ tự MT1→MT2→MT3→MT4→MT5→MT6→MT7→MT Final, mỗi phase cần yêu cầu riêng. MT2 phải dựng query semantics đã chốt để MT5 không đổi contract âm thầm. Không tự bắt đầu phase kế tiếp.

## 9. Dependencies và Files Dự Kiến

- MT1 dự kiến sửa backend controllers/task.controller.js, utils/teamInput.js và Task-specific transition helper nếu tái sử dụng cần thiết, frontend pages/TeamDetail.jsx, pages/MyTasks.jsx, features/profile/ProfileActivity.jsx, pages/PublicProfile.jsx, docs/API_SPEC.md và docs/DATABASE.md để phản ánh status/metadata hiện hữu và semantics đã duyệt.
- MT2-B dự kiến thêm personal read router/controller/validator và frontend api/myTasks.js, sửa backend/src/app.js để mount. Phải thông báo trước khi sửa app.js. MT2-A dùng api/teams.js hiện có. Cả hai sửa MyTasks và chỉ tách hook khi thực sự giúp tái sử dụng nguồn sau này.
- MT3–7 chủ yếu MyTasks và component task list thật nếu có consumer rõ. Reuse Button/Input(as select)/Loading/ErrorMessage/EmptyState và ManagementPagination khi phù hợp. Badge/dialog hiện là pattern inline ở consumers, chưa có shared Badge/Select/Dialog riêng trong components inventory.
- MT7 global styles.css chỉ sau MT-D05 với regression scope shared inputs, giữ border-based focus design. Native dialog hiện hữu ở HackathonEditor chỉ tham khảo nếu quyết định detail modal, chưa yêu cầu tạo modal mới.
- Tests tương lai dùng backend/test/team.test.js và backend/scripts/check-mvp-integration.js làm điểm khảo sát tái sử dụng khi Final được phép. Fixtures chỉ dedicated test DB có transaction support.
- [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md) giữ kế hoạch gốc, [PRODUCT_REFINEMENT_PLAN](PRODUCT_REFINEMENT_PLAN.md) PD01/02/10/12 và WP01/02/03/05/09/10/11 là dependency liên quan. MT scope hiện tại độc lập permission triển khai roadmap toàn bộ. Gates T01–T08/Q13/Q14 và pending acceptance trước đó tiếp tục theo PROGRESS.

## 10. Security & Data Integrity

Backend authoritative cho membership, assignment và Leader, mọi mutation taskId đồng thời scoped teamId. Không tin teamId/userId/role từ client. Giữ transaction touch/retry, validate assignment trước save, tránh metadata từ review trước gắn cho assignee mới. Same-user session mới cũng phải khác generation, guard token+sessionId/user ở read/mutation success/error/finally và dùng synchronous pending ref.

Projection explicit cho endpoint mới, no-store, input bounded, escaped regex, description render text, không dangerouslySetInnerHTML. Backend chỉ dùng current memberships ở read, mọi mutation recheck trong transaction. Việc membership đổi giữa các request được phản ánh khi fetch lại, chưa hứa atomic snapshot xuyên pagination. Không nới quyền Admin, privacy public activity hoặc policy remove cả done.

## 11. Out of Scope

Personal standalone CRUD, Kanban thứ hai, priority schema, subtasks/dependencies/attachments/time tracking, comments system mới, notifications/realtime, membership lifecycle/Leader transfer, Unified Calendar UI, Admin redesign, migration stack, archive join policy và historical attribution policy. Không triển khai CTA tạo/join từ Discovery hay Registration batching trong MyTasks scope. Không tự thêm index hàng loạt, deploy/config changes hoặc backfill dữ liệu.

## 12. Final Verification Plan

Tất cả mục dưới đây PENDING — NOT EXECUTED. Execution chỉ sau MT Final approval, không dùng production DB.

| Nhóm | Cases bắt buộc và evidence |
| --- | --- |
| Workflow | Create thiếu/todo/illegal status, mọi edit/status shortcut, todo→in_progress→in_review→done, reject→in_progress→resubmit, same-status theo policy, comment thiếu/rỗng/2000/2001, metadata/reopen/reassign/legacy done |
| Permissions | Leader/member/self-assigned, non-assignee, outsider/Admin ngoài đội, taskId đội khác, fake userId/role, removed membership, duplicate clicks và stale state409 |
| Real DB | Persisted readback sau transitions, transaction retries và concurrent review/reassign/remove, assignee membership nhất quán. Không dùng mock thay DB gate |
| Personal API | Auth/onboarding/no-store cả errors, allowlist query/DTO, unknown/duplicate/invalid params, team ngoài scope, current assignee/current memberships, archived/missing references, bounded results |
| Dataset | Search/filter/sort trên dữ liệu vượt nhiều trang, total và summary không lệ thuộc page/filter, range nhiều trang đủ Calendar source, stable ties với _id, page reset/out-of-range |
| Dates | now đúng bằng dueDate chưa overdue, <now overdue nếu chưa done, due soon inclusive-now/inclusive-72h, UTC offsets/local display/DST, range [from,to), null/invalid legacy date fallback, done luôn không overdue |
| UI states | Loading/failed/empty/no-match/retry/refresh error giữ stale có nhãn, mutation failure và successful refetch, pending disable/ref lock, long title/description/context/feedback |
| Integration | Board/Detail đúng team, Profile in_review label, reentry/reassign/delete/membership loss sau refresh, archived workspace còn mở, session A response chậm sau session B và same-user relogin |
| Accessibility | Desktop/tablet/mobile wrap/overflow, keyboard order/focus/labels, invalid-focus và forced colors, screen-reader status/error/progress, disabled/pending actions |
| Build/startup | Frontend build, backend startup trên test config, targeted Team/Task/Profile/session regressions và checks bắt buộc bị ảnh hưởng |
| Performance | Cùng dataset/user/memberships trước và sau, HTTP request count/response bytes và DB query count/explain/index inventory khi được phép. Baseline 1+N từ source chưa là phép đo latency |

MT-D04 được yêu cầu MT5 chốt một instant asOf mỗi response, overdue dueDate<asOf và status!=done, due soon status!=done với asOf≤dueDate≤asOf+72h, bao gồm upper boundary. Quy tắc này thay proposal half-open MT0. Default active có deadline tăng dần rồi active thiếu deadline rồi done. due_asc/due_desc xếp date hợp lệ trước missing, updated_desc giảm dần updatedAt, mọi sort có _id tie-break. Không biến date thiếu thành epoch1970. Dữ liệu date thiếu là defensive legacy support, không nới required schema.

## 13. Approval Checklist

Tất cả decisions dưới đây chờ duyệt, target workflow trong request đã là đầu vào cho kế hoạch.

- [ ] MT-D01 phê duyệt MT1 và áp invariant cho create/edit/status/review, giữ Leader self-review có submit/comment bắt buộc, labels bốn trạng thái.
- [x] MT-D02 metadata được yêu cầu MT1 thay thế, resubmit giữ last review, reassign khác người reset, done cần reopen trước. Reopen target in_progress, endpoint tối thiểu đã duyệt/triển khai trong MT1.
- [x] MT-D03 endpoint B đã được phê duyệt trong MT2, contract thực thi section6/API_SPEC thay proposal MT0 và PD10-A trong phạm vi MyTasks.
- [x] MT-D04 user chốt MT5 due soon72 giờ inclusive hai biên, bốn sorting modes/default priority, missing-last, debounce300ms và reset giữ tab.
- [ ] MT-D05 duyệt list/summary/layout, chi tiết dẫn Board, Team Detail link, scoped accessibility. Global invalid-focus cần scope shared regression rõ.
- [x] MT-D06 page-entry fetch + explicit refresh + mutation invalidation và current-session guards được yêu cầu/triển khai MT2 trong phạm vi MyTasks.
- [ ] Yêu cầu riêng từng MT1–MT7. MT0 completion chưa cấp quyền sửa application source.
- [ ] Phê duyệt MT Final execution và test DB phù hợp khi đến bước verification, giữ các gate còn mở trước đó.

MT0 — MYTASKS REVIEW & ENHANCEMENT PLAN COMPLETED — AWAITING IMPLEMENTATION APPROVAL.


### MT1 Static Acceptance (2026-12-20)

- Static source assessment AC01–AC12 đã xử lý theo source/contract/diff, gồm Reopen được duyệt trong lượt. Runtime/DB/UI verification toàn bộ vẫn PENDING, chưa có runtime PASS.
- Files application gồm backend controllers/task.controller.js, utils/teamInput.js, utils/taskWorkflow.js, routes/task.routes.js, frontend api/teams.js, pages/MyTasks.jsx, pages/TeamDetail.jsx, pages/PublicProfile.jsx, features/profile/ProfileActivity.jsx và features/tasks/taskStatus.js. API_SPEC/DATABASE/plan/checkpoint được cập nhật tương ứng.
- Pending Final cases gồm create mọi status, general edit status400, same-status409, assignee/non-assignee/Leader/Admin/outsider, reject-resubmit feedback cũ, repeated review409, reassign khác/cùng/done, legacy done/rejected todo, active orphan assignee, rollback/concurrency, Profile labels/colors và keyboard/pending feedback. Reopen cases gồm Leader/non-Leader/Admin ngoài đội, body sai, taskId khác đội, repeated request409, current assignee mất membership, reset metadata, reopen→submit→approve và concurrent reopen/reassign/review.
- Nhánh thực tế main, giữ nguyên theo chỉ dẫn giữ branch hiện tại. Hai docs changes MT0 được bảo toàn. Chưa execution test/build/browser/DB.

MT1 — TASK WORKFLOW CORRECTNESS IMPLEMENTED — FINAL VERIFICATION PENDING. MT2 chưa bắt đầu.

### MT2 Static Acceptance (2026-12-20)

MT2 — PERSONAL TASKS API & DATA FETCHING IMPLEMENTED — FINAL VERIFICATION PENDING.

- Branch feature/mytasks-enhancement mới từ HEAD0255ac9 và toàn bộ local MT0/MT1 được giữ. New files backend utils/personalTaskQuery.js, controllers/personalTasks.controller.js, routes/personalTasks.routes.js và frontend api/myTasks.js. Modified backend app.js mount route, frontend MyTasks.jsx, api/teams.js optional signal, docs API_SPEC/DATABASE/plan/PROGRESS.
- AC01–16 được đánh giá source/contract/diff, runtime chưa xác minh. Findings R0-06 initial error/empty, R2-04 MyTasks fan-out, MT0-02 session/duplicate/stale responses và R0-09 MyTasks freshness đã xử lý trong scope. Performance measurement và R2-05 index/runtime readiness vẫn pending. Không sửa global Auth/Registrations/Schedule hoặc MT1 backend mutations.
- Final cần auth/onboarding/Admin/membership/cross-team projection, teamId uppercase, unknown/duplicate/array query, regex metachar/Unicode/trim/length, combined filters, same timestamps/tie-break, date offsets/calendar invalid/inclusive-exclusive/overdue done, >50 items nhiều trang/range completeness, summary toàn scope, team options ngoài page, empty team/task/no-match, archived/missing refs và orphan tasks.
- Final cần UserA→B và same-user relogin deferred reads/mutations, unmount/query cancellation, response đảo thứ tự, filtered task rời page sau mutation, total giảm làm invalid page, failed refresh giữ stale có nhãn/khóa actions, retry/empty refresh/page entry, MT1 regression và build/startup/real DB/explain/request-count/payload comparisons. Mọi execution chỉ sau Final approval, test fixtures không production.
- Chưa có blocker MT2 đã biết. MT3 cần yêu cầu riêng.

### MT3 Static Acceptance (2026-12-20)

MT3 — INFORMATION ARCHITECTURE & UI LAYOUT IMPLEMENTED — FINAL VERIFICATION PENDING.

- Files lượt MT3 gồm frontend/src/pages/MyTasks.jsx, docs/MYTASKS_ENHANCEMENT_PLAN.md và docs/PROGRESS.md. Giữ branch feature/mytasks-enhancement/HEAD0255ac9 và toàn bộ local MT0–MT2. Reuse Button/Input/Loading/ErrorMessage/EmptyState/ManagementPagination, taskStatuses/taskStatusMeta, tham khảo white summary-card pattern AdminProfileOverview. Không thêm component abstraction/dependency/shared style.
- AC01–04 source có đủ hierarchy/header/server cards/progress. AC05–08 URL status đơn nguồn, tabs/focus/keyboard, filter preservation/reset và toolbar. AC09–11 đúng ba loại counts, shared pagination/correction và MT2 loading/error/session/mutation lifecycle. AC12 có responsive classes, khả năng hiển thị thực tế còn chờ Final. AC13 Task Item/workflow giữ nguyên, AC14 lượt MT3 không sửa Backend/API/Database, AC15 static source/diff và git diff --check hoàn tất.
- Final cần kiểm mobile/tablet/desktop với 5 cards2/3/5 cột, long labels/huge counts/team names/search strings, wrap tabs/toolbar và overflow; text contrast/focus và forced colors; screen reader summary/progress0/100, tab aria/name/selection/panel, Arrow/Home/End/Tab/Enter/Space.
- Final cần server summary không đổi theo filter/page, summary missing/invalid không giả0, initial loading/error/empty/no-match, background refresh stale giữ layout, reset giữ tab/search-team-overdue clearing/page1, tab giữ filter/URL/back-forward, filtered total khác items.length, mutation rời page/page correction, duplicate requests/session stale/cancellation regression MT1–MT2. Test/build/browser/DB chưa chạy, runtime/responsive chưa PASS. Chưa có blocker MT3 đã biết, dừng trước MT4.

### MT4 Static Acceptance (2026-12-20)

MT4 — TASK LIST & CONTEXTUAL ACTIONS IMPLEMENTED — FINAL VERIFICATION PENDING.

- Task List một cột các horizontal cards, main content + deadline/action column ở lg, stacked ở mobile. Title nổi bật, status badge shared, context Team/Hackathon + archived label, description/feedback line-clamp2, min-w-0/break-words, white border surface. Giữ IA/summary/progress/tabs/toolbar/result count/pagination MT3.
- PersonalTaskItem.jsx cung cấp card và PersonalTaskDetail, dùng chung local presentation helpers TaskStatus/TaskContext/Deadline/ReviewFeedback/BoardLink cho hai consumers. Tái sử dụng Button/buttonClassName/Link và taskStatus config, native dialog lifecycle theo HackathonEditor vì chưa có generic shared Dialog/Badge. Date formatting hiện hữu là toLocaleString('vi-VN'), thêm local validDate guard dùng chung card/dialog, chưa có shared date utility phù hợp trong source đã tra.
- Todo chỉ Nhận việc, in_progress chỉ Gửi duyệt, in_review text Chờ duyệt, done chỉ secondary actions. Callbacks dùng updateStatus MT2 nguyên trạng, pending chỉ card đúng task, global duplicate lock/disabled và session/error/refetch vẫn giữ. Board links lấy teamId từ DTO, validate ObjectId shape, ẩn khi stale/loading để không điều hướng từ snapshot chưa xác nhận. Backend kiểm quyền hiện hữu khi vào Board.
- Deadline là local time, <now và status!=done mới quá hạn, null/missing/invalid không thành epoch hoặc overdue. Card có nhãn deadline chưa có/chưa khả dụng, dialog chỉ hiển thị date fields hợp lệ. Review comment được giữ nguyên text, preview2 dòng/full dialog, nhãn previous review khi in_review. Không suy ra approved cho legacy done thiếu metadata.
- Read-only dialog hiển thị full title/status/context/description/comment và valid submittedAt/reviewedAt/createdAt/updatedAt/lastReviewDecision. Không fetch chi tiết hay mutation bên trong. Actions chỉ Đóng/Board. showModal cung cấp top-layer/background inert, heading focus, Escape qua onCancel, body scroll lock+padding compensation, content scroll90dvh/sticky header/footer. Cleanup close/restore scroll/focus về trigger còn enabled hoặc header Công việc. StrictMode effect replay không restore focus khi dialog đã mở lại.
- MyTasks chỉ lưu detailId, derive object từ current authorized result, render dialog khi session còn hợp lệ và result không loading/stale/missing summary. Refresh/query/mutation invalidation hoặc mất task trong current items đóng dialog và clear ID, không tự mở lại snapshot. Session-key remount MT2 xóa selection, không clone Task state/cache private detail.
- Files lượt MT4 chỉ frontend/src/pages/MyTasks.jsx, frontend/src/features/tasks/PersonalTaskItem.jsx mới, docs/MYTASKS_ENHANCEMENT_PLAN.md và docs/PROGRESS.md. Không đổi Backend/API/DB/shared global styles/dependencies. Giữ branch feature/mytasks-enhancement HEAD0255ac9 và local MT0–MT3.
- AC01–03 layout/context/previews, AC04–07 date/done-overdue/review semantics, AC08–10 scoped actions/pending, AC11–13 detail lifecycle/current-result/Board IDs, AC14 responsive/a11y classes, AC15–17 scope/source/diff review đã đánh giá tĩnh. Thực tế runtime/responsive/accessibility chưa kiểm chứng, chưa PASS.
- MT Final cần desktop/tablet/mobile/zoom/long unbroken title/team/hackathon/10000-char description/2000-char feedback, empty/null/malformed deadline và exact-now boundary, legacy done thiếu review, rejected todo legacy/rejected in_progress/resubmitted in_review/approved done, archived/missing hackathon refs; actions và pending đúng task/duplicate/error/session guard/refetch/page correction.
- MT Final cần native dialog Tab/ShiftTab containment/heading initial focus/Escape/Close/scroll lock+restore/sticky footer/body background inert/screen-reader name, StrictMode replay và rapid open-close, trigger biến mất fallback focus, stale refresh failure/query/page/mutation/task removal/session A→B/same-user relogin đóng dialog, Board navigation đúng teamId/card/dialog không fetch mới. Task permissions/real DB/build vẫn theo Final scope trước đó. Test/build/browser/DB chưa chạy trong MT4, chưa blocker đã biết, dừng trước MT5.

### MT5 Static Acceptance (2026-12-20)

MT5 — SEARCH, FILTER & SORTING IMPLEMENTED — FINAL VERIFICATION PENDING.

| Phân loại | Current implementation check và thay đổi |
| --- | --- |
| KEEP | Auth/onboarding/no-store/current-assignee+membership, projection/summary/pagination, session/request/mutation/dialog lifecycle MT1–MT4 |
| ALREADY IMPLEMENTED | Literal regex escape + case-insensitive title/team/hackathon search, trim/type/length200, exact status/team ID, full-team options, range [from,to), server filters trước pagination |
| FIX | due_asc từng xếp null trước Date, nay valid date trước missing ở cả hai hướng. Priority group/sort đầy đủ thay default chỉ due_asc |
| IMPROVE | Raw search và effective query debounce300ms, page reset cùng effective query, timer cleanup/reset/unmount/session guard. Cards/dialog dùng server asOf để tránh client-clock skew |
| ADD | Deadline enum overdue/due_soon/none, All=omit, 4-option Deadline Select, Sort Select bốn modes, Due Soon amber indicator có text |

- API extension tối thiểu GET /api/my-tasks nhận deadline overdue/due_soon/none, thêm sort priority và chọn priority làm default. overdue legacy vẫn true/false, true map overdue. deadline+overdue (kể cảfalse) trả400, none+date bound trả400. Other deadline+range lấy intersection. Response DTO/summary giữ nguyên, computed keys chỉ trong items aggregation rồi projection bỏ, không N+1 mới.
- Boundary UTC là dueDate<asOf overdue, asOf<=dueDate<=asOf+72h due soon, date valid xa hơn normal, null/missing none, done completed. Backend một now dùng cho filters/priority/asOf, frontend Deadline helper dùng asOf cho cả card/dialog. Malformed non-null date neutral/unavailable, không gán no-deadline giả, sorting vẫn đưa sau valid dates. Schema vẫn required dueDate, none là defensive legacy support.
- Priority groups overdue/active future/active thiếu valid deadline/done. Dated groups deadline tăng, missing/done updatedAt giảm, _id tăng cuối mọi mode. due_asc/due_desc missing-last, updated_desc giảm. Filter/count/items trước pagination, summary vẫn base scope. Team/status/filter changes và page navigation giữ query hiện tại, mutation fetch/correction MT2 giữ nguyên. Reset clear raw/effective search + timer/team/deadline/sort priority/page1, giữ status tab.
- Files MT5 gồm backend utils/personalTaskQuery.js, controllers/personalTasks.controller.js, frontend pages/MyTasks.jsx, features/tasks/PersonalTaskItem.jsx, docs/API_SPEC.md/MYTASKS_ENHANCEMENT_PLAN.md/PROGRESS.md. Không schema/index/dependency/Team Task mutation API changes. Branch feature/mytasks-enhancement/HEAD0255ac9, giữ local MT0–MT4.
- AC01–04 source search/debounce/status/team, AC05–08 filters72h/done/indicators, AC09–12 four sorts/default computed grouping/before-page/tie-break, AC13–16 reset/pagination/summary/count, AC17–20 states/session/mutation/Calendar/schema, AC21–22 docs/static diff/contract review đã đối chiếu. Runtime vẫn PENDING, chưa measured performance.
- Limitation là asOf snapshot, indicator và filter nhất quán theo lần fetch nhưng không tự chuyển nhóm khi thời gian trôi, cần explicit refresh/page-entry; không polling. Concurrent changes giữa pages vẫn có giới hạn offset pagination đã ghi MT2. Malformed legacy Date cần real DB fixtures khi Final, chưa tạo dữ liệu hoặc sửa record.
- MT Final cases gồm literal metachar/case/Unicode/trim/empty/length200/201, debounce typing nhanh/pause/clear trước300ms/unmount/session/tab/team/deadline/sort đổi lúc timer pending, reset không resurrect keyword và không requests mỗi keystroke; filters exact/cross-team/option page-independent và invalid enum/duplicate/type.
- MT Final kiểm dueDate asOf−1ms/asOf/asOf+72h/asOf+72h+1ms/offset/DST/client clock skew, done và in_review ở các biên, none null/missing/invalid distinction, overdue alias true/false/conflict400, dueSoon∩range exclusive upper, none∩range400. Sort groups với nhiều pages/same dates/same updatedAt/_id ties/null/missing/invalid, sort page1, reset giữ tab, summary độc lập và total đúng, no-match/stale retry/mutation correction/dialog session regressions MT1–MT4. Frontend build/backend startup/real DB/explain/request count/payload vẫn chờ Final approval.
- Static source/diff/contract + git diff --check hoàn tất. Chưa tests/build/browser/DB, chưa runtime PASS, chưa blocker đã biết. Dừng trước MT6.

### MT6 Static Acceptance (2026-12-20)

MT6 — CROSS-MODULE INTEGRATION IMPLEMENTED — FINAL VERIFICATION PENDING.

| Phân loại | Integration point / kết quả |
| --- | --- |
| KEEP | Personal Tasks read API auth/onboarding/no-store, assignee+current memberships, archive context và mutation workflow/metadata MT1 |
| ALREADY IMPLEMENTED | MyTasks mount/explicit/mutation fetch, page correction/items+summary+teams+asOf, stale/detail/session guards; backend phản ánh supported create/edit/reassign/review/reopen/delete khi fetch lại |
| ALREADY IMPLEMENTED | Dashboard dùng assignee+current team IDs cho assignedCount/doneCount, Math.round(done/assigned*100), rỗng0, giống summary MyTasks. ProfileStatistics tiếp tục Dashboard API, không thay API/duplicate calculation |
| ALREADY IMPLEMENTED | ProfileActivity tasks dùng assignee+current memberships, cursor updatedAt/_id, Task status labels dùng shared config từ MT1. PublicProfile shared status mapping giữ privacy/mutual-team scope, dataset khác personal summary |
| IMPROVE | Card/dialog context liên kết Team Detail và public Hackathon Detail chỉ khi archived=false; Board link giữ DTO teamId. Archived/missing Hackathon chỉ text, không khóa Workspace |
| ADD | myTasksNavigation.js parse/normalize/build URL filters và validated MyTasks return target dùng ở ba modules, không navigation framework/global refactor |
| FIX | Filters ngoài status trước đây local, nay committed status/q/teamId/deadline/sort/page chỉ từ URL. Browser history/explicit return khôi phục committed filters, không hai nguồn effective state |
| DEFER | Schedule UI/Task events/Calendar collection, membership lifecycle và global navigation/Auth/Profile refactor, offset snapshot consistency khi dữ liệu đổi |

- URL query allowlist là status/q/teamId/deadline/sort/page. Exact enum, ObjectId lowercase, q trim/truncate200, single-value keys (duplicates fallback default), positive safe page với offset20 an toàn. Invalid/unknown/default params normalize và replace URL canonical, không gửi invalid query backend. Omit defaults, page1/sort priority/empty filters. Không task content/token/auth state trong URL. URL teamId chỉ là filter, không authorization.
- Raw search draft là state tạm của input, committed q chỉ từ URL. Debounce300ms replace current history entry, cleanup/reset hủy timer. Filter/tab/page changes push entries cho Back/Forward, giữ committed filters còn lại. POP khôi phục query input từ URL, loại raw draft cũ. RequestKey chỉ theo canonical API params/revision nên normalize raw URL không tạo request vòng lặp. Reset giữ status, clear q/teamId/deadline/sort/page. Page correction sau fetch cập nhật URL page hợp lệ.
- Card/dialog Team/Hackathon/Board links gửi location.state.fromMyTasks chỉ gồm canonical MyTasks path/search. Team Detail/Board có back Công việc khi target valid, giữ state qua hai view. Hackathon Detail có back Công việc cả success/error (kể cả404 do archive sau fetch). Target chỉ exact /my-tasks và normalized params, external/protocol-relative/backslash/hash/control forms bị từ chối. Direct entries vẫn back Đội thi/Discovery theo behavior hiện hữu khi không có valid context.
- Freshness là remount fetch khi quay lại MyTasks hoặc explicit refresh. Supported operations mới được phản ánh sau successful fetch ở scope hiện tại, không polling/realtime. Invalid team filter sau mất membership cho empty scoped result/options mới, chưa tự nới filter sang đội khác. Dialog chỉ current result và đóng/clear khi request/session/query không còn hợp lệ. URL filter metadata có thể còn khi session đổi, private result/selection bị reset theo generation, không cache task session cũ.
- Profile consistency evidence ở backend controllers/dashboard.controller.js (scope/count/rounding), profileActivity.controller.js (scope/cursor), frontend features/profile/ProfileStatistics.jsx và ProfileActivity.jsx/shared taskStatus. Profile mount/manual refresh riêng, không hứa đồng bộ giữa responses lấy ở thời điểm khác nhau. Profile activity là current records, không review event history, public activity chỉ mutual/privacy-approved scope.
- Calendar consumer tương lai gọi GET /api/my-tasks với dueFrom/dueTo, sort cố định (ví dụ due_asc), limit50/page1, lấy đủ mọi pages theo total/limit và kiểm error trước dùng dataset. Date range [from,to), UTC/current assignee+membership/archive/enum conflicts giữ MT2–MT5, không lấy summary hoặc page hiện tại làm toàn events. Offset pages khi concurrent writes có thể duplicate/omit, dedup ID chưa bảo đảm đủ, cần restart/refetch range khi phát hiện thay đổi. Chưa thêm Task Events hoặc sửa Schedule UI/API.
- Files MT6 gồm frontend features/tasks/myTasksNavigation.js mới, pages/MyTasks.jsx, features/tasks/PersonalTaskItem.jsx, pages/TeamDetail.jsx, pages/HackathonDetail.jsx, docs/MYTASKS_ENHANCEMENT_PLAN.md và PROGRESS.md. Không Backend/API/schema/index/Privacy changes. Không sửa shared App/AuthContext. Branch feature/mytasks-enhancement/HEAD0255ac9, giữ MT0–MT5.
- AC01–06 navigation/availability/URL/history/return validation, AC07–11 successful refresh/task scope/review/summary/archive, AC12–14 Profile semantics/mappings/Calendar range, AC15–18 guards/privacy/MT1–MT5/schema, AC19 static source/diff/contract review đã đối chiếu. Runtime PENDING, chưa PASS hoặc measured performance.
- MT Final cần invalid enum/duplicate/page overflow/ObjectId/unknown/canonical URL, full filter combination/Back/Forward/reload/debounce/reset/search draft khi POP/filter changes, no duplicate API fetch khi normalize, URL return từ card/dialog qua Board↔Detail và Hackathon success/error/archived404, forged external targets/direct-entry fallback, updated/deleted/reassigned task/current membership refresh/page correction/summary/asOf/dialog close, A→B/same-user relogin/stale response.
- Final cần đối chiếu cùng user/dataset/same-time counts MyTasks/Profile, in_review/activity cursor labels và privacy regression, archived workspace actions, Calendar range nhiều trang với dates equal bounds/ties/conflicts/concurrent changes. Limitations gồm snapshot/offset và availability có thể đổi sau response, route fetch authority xử lý404 thay vì giả resource còn tồn tại. Các pending keyboard/mobile/modal/real DB/build gates trước tiếp tục tại Final. Không test/build/browser/DB trong MT6, chưa blocker đã biết, dừng trước MT7.

### MT7 Static Acceptance (2026-12-20)

MT7 — UI/UX POLISH, RESPONSIVE & ACCESSIBILITY IMPLEMENTED — FINAL VERIFICATION PENDING.

| Phân loại | Targeted UI assessment |
| --- | --- |
| KEEP | IA8 sections, white surfaces, shared Button/Input/Loading/ErrorMessage/EmptyState/ManagementPagination/status config và date/deadline helpers |
| ALREADY IMPLEMENTED | Summary server counts/progress semantics, tab keyboard/ARIA, form labels,44px Button targets, responsive2/3/5 cards, stacked→horizontal task layout, text status/overdue/dueSoon, modal title/Escape/focus/scroll lock/inert |
| FIX | Dialog nội dung dài nay có scroll body min-h-0 riêng, header/footer shrink-0; title rất dài scroll giới hạn max-h28; close button không bị co |
| POLISH | MyTasks max-width1440px để đọc trên1920px, min-w-0, card/detail overflow-wrap:anywhere, Board link wrap, scoped controls min-height44px/disabled feedback/invalid focused dashed main border/forced-colors Highlight |
| REMOVE REDUNDANCY | Bỏ nút Đóng footer trùng header, giữ close luôn ngoài body scroll. Result count tắt live announcement lúc loading/stale để giảm đọc số liệu cũ khi refresh |

Files MT7 chỉ MyTasks.jsx, PersonalTaskItem.jsx, myTasks.css mới (import từ MyTasks, selectors scope .mytasks), plan/checkpoint. Không sửa shared Input/Button/global styles, backend/API/DB hoặc dependencies. Scoped invalid-focus là dashed main border, không outer ring/double border. Controls hiện tại không tạo validation errors mới, CSS chuẩn bị cho aria-invalid khi có. Giữ status/query/debounce/session/request/mutation/return/dialog selection semantics MT1–MT6.

Static AC01–04 hierarchy/spacing/cards/progress/tabs/toolbar, AC05 scoped focus/disabled/error styles, AC06–08 card density/actions/wrap, AC09 dialog lifecycle giữ nguyên với body scroll, AC10 states/live-region, AC11 responsive classes, AC12–14 keyboard/text-status/component reuse, AC15 redundant close cleanup, AC16–18 dependency/backend/behavior scope, AC19–20 source/diff/checklist đã đối chiếu. Chưa runtime/responsive/accessibility PASS hoặc WCAG compliance. Chưa blocker đã biết. Dừng trước MT Final, cần yêu cầu execution riêng.

### Consolidated MT Final Verification Checklist — MT1–MT7

Tất cả mục dưới đây PENDING, chỉ chuẩn bị checklist. Các chi tiết theo từng phase ở trên là evidence/edge-case reference, không tạo yêu cầu chạy lại checks đã PASS khi nguồn/điều kiện không đổi. Fixtures phải dùng dedicated test DB có transactions, chưa dùng production.

- [ ] Backend/API/Database — auth/onboarding/no-store, query allowlist/types/duplicates/enums/page-safe-offset/limit20-max50/ID casing/search length200/201/literal regex metachar/Unicode, exact team/status/current assignee+memberships/Admin không bypass, DTO projection/sensitive exclusions, batch context/missing refs/archived, summary base-scope vs filtered total, range UTC [from,to), overdue legacy/conflicts400, deadline none null/missing vs malformed. DB persistence/index inventory/explain chỉ trên test dataset, không tự thêm index/migration.
- [ ] Task Workflow & Permissions — create todo only, edit status400, assignee todo→in_progress→in_review, Leader approve→done/reject→in_progress/comment1–2000, self-assigned đầy đủ workflow, outsiders/non-assignee/cross-team/Admin authorization. Reopen done→in_progress/reset/current assignee/repeated409, reassign khác→todo/reset/done409/cùng người giữ, edit metadata unchanged, reject/resubmit previous feedback, legacy done/rejected todo, transaction concurrent review/reassign/remove/reopen và rollback không partial writes.
- [ ] Security & Session Isolation — A→B/same-user relogin/deferred reads+mutations/stale401, abort unmount/query/session, latest request thắng, no private result/detail cache, dialog đóng khi stale/scope/task/session thay đổi, forged teamId/return external/protocol-relative/backslash/control/hash targets, direct entry safe fallback. Privacy/public activity/mutual scope regression giữ existing contracts.
- [ ] Frontend Functional Behavior — initial loading/error không fake0/empty, valid0/summary missing-invalid, no-assigned vs no-match, refresh giữ stale/error có nhãn và khóa actions, retry, pending đúng task/ref duplicate lock, mutation refetch summary/items/total/teams/page correction. Debounce300ms typing/pause/clear/reset/unmount/POP/timer pending, reset giữ status, filter changes/page navigation/summary độc lập, count total khác items.length, dialog không fetch mới. Sort priority4 groups/date asc/desc missing-last/updated-desc/_id ties qua nhiều trang. Boundaries asOf−1/asOf/asOf+72h/asOf+72h+1ms/done/in_review/DST/offset/client clock skew, snapshot đến refresh.
- [ ] Cross-module Integration — MyTasks→Board/Detail/Hackathon đúng IDs từ card/dialog, Board↔Detail giữ return context, archived không public link và vẫn workspace, resource archive/delete sau response có error/back phù hợp, URL normalization/reload/Back/Forward và no loops/duplicate fetch. Supported create/edit/deadline/reassign/review/reopen/delete/membership changes phản ánh sau page-entry/explicit fetch. Profile equivalent counts/rounding với same-time data, activity labels4 statuses/cursor scope khác summary. Future Calendar consumer lấy đủ pages range, xử lý error/concurrent offset changes, không dùng current page/summary thay events; chưa Schedule UI changes.
- [ ] Responsive & Accessibility —1920/1440/1024/768/390/320px và zoom200%; grids/toolbar/tab wraps/action targets/pagination/no page overflow, long unbroken title/team/hackathon/description10000/review2000/large counts, dialog title/body/footer mobile scroll và close access. Tab/ShiftTab/Arrow/Home/End/Enter/Space, active/focus/error-invalid/disabled/forced-colors/high-contrast/reduced-motion, text+color status, progress0/100/name/value, live announcements khi search/background refresh. Native modal initial heading focus/containment/Escape/close/restore trigger hoặc header fallback/body inert/scroll-padding restore/StrictMode/rapid open-close, screen-reader name/sections. Contrast/computed styles/touch/screen reader kiểm thực tế, chưa chứng nhận WCAG.
- [ ] Performance & Release Readiness — frontend build/backend startup, targeted regressions affected Team/Task/Profile/navigation/session, real DB integration/concurrency. Cùng dataset/conditions đo HTTP request count/payload/query count/explain/large membership and facet workload trước-sau, chưa latency/performance claim. Tổng hợp actual results/limitations, giữ pending T01–T08/Q13/Q14 và acceptance trước theo PROGRESS. MT Final approval chưa cho phép commit/push/merge/deploy.

### MT Final.A execution checkpoint (2026-12-20)

Partial verification, 45 real HTTP+DB cases PASS and1 existing validator test PASS, 0 FAIL/BLOCKED,5 mandatory NOT RUN gate groups. Dedicated DB verified and owned fixtures cleaned, independent readback four collections0. Harness issues corrected, no application defect confirmed. Evidence/results/limitations/G01–G05 at báo cáo verification đã xóa theo yêu cầu dọn dữ liệu kiểm thử. Final.B–D not started, no overall VERIFIED claim.

### MT Final.A.1 execution checkpoint (2026-12-20)

MT FINAL.A.1 — REMAINING BACKEND VERIFICATION PASSED — READY FOR FINAL.B.

Gate A/G01 review boundaries12 cases, Gate B/G02 supported legacy4 cases, Gate C/G04 date/query combinations19 cases,35 unique REAL HTTP+DB PASS. Prior46 PASS preserved without rerun, cumulative81 PASS (80 HTTP+DB +1 validator). One optional-field harness assertion corrected, only affected B04 rerun, no application defect/source change. Dedicated DB confirmed, run-owned cleanup and independent users/teams/hackathons/tasks readback all0. Evidence tables/first attempt/targeted rerun at MYTASKS_FINAL_VERIFICATION and A1 JSON files. G03 full authorization/cross-user/cross-team/session/security NOT RUN owned Final.C, G05 bootstrap/config/build/release NOT RUN owned Final.D. Final.B not started, no overall VERIFIED claim.
