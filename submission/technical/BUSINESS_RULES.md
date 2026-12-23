# Business Rules và Permission Matrix

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

System role chỉ user/admin; Leader/member/assignee là quan hệ theo resource. Ownership dựa phiên, không userId tùy ý. Design rationale dưới đây là phân tích hiện tại, không quyết định lịch sử được tự gán cho nhóm.

| Hành động | Guest | User | Admin | Leader | Assignee | Enforcement/condition |
| --- | --- | --- | --- | --- | --- | --- |
| Public Discovery/Detail/team summaries | Có | Có | Có | Có | Có | Public, archived H ẩn; public profile không thuộc nhóm này |
| Owner Profile/Security trước onboarding | Không | Owner | Owner | Owner | Owner | authenticate; owner=req.user, không đổi owner từ body |
| Workspace sau onboarding | Không | Có | Có | Có | Có | onboardingCompleted !==false; legacy complete |
| Read Team/Task | Không | Chỉ nếu member | Chỉ nếu member | Đội mình | Đội mình | teamAccess404 outsider kể cả Admin |
| Create Team | Không | Theo điều kiện | Theo điều kiện | Theo điều kiện | Theo điều kiện | Creator saved/registered H nonarchived, không role exception |
| Visibility/invite/remove/request review | Không | Không nếu chỉ member | Không nếu chỉ Admin | Có trong đội mình | Không | Backend Leader check |
| Create/edit/delete/reopen/review Task | Không | Không nếu chỉ member | Không nếu chỉ Admin | Có | Không nếu chỉ assignee | Assignee status tách endpoint |
| Accept/submit Task | Không | Chỉ nếu assignee | Chỉ nếu assignee | Chỉ nếu assignee | Có khi còn member | Assignee relation + valid transition |
| Admin H/counts/user list | Không | Không | Có | Chỉ nếu User.role admin | Chỉ nếu User.role admin | Backend requireAdmin+onboarding |
| Read public profile | Không | Theo privacy | Theo privacy | Theo privacy/shared team | Theo privacy/shared team | Owner exception; private/unavailable404 |

## Rule catalog

Các nhãn rule là tên mô tả, không tạo lại FR/BP/BM IDs.

| Rule | Quy tắc | Lý do | Áp dụng | Enforcement | Data | Vi phạm/limit | Related FR/API/BM | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Phiên/token | Bearer hợp lệ, HS2562h, User tồn tại và authVersion match | Giới hạn danh tính caller | Mọi protected API | Backend auth middleware | User | 401; quota/login có code riêng | FR-02, FR-03 / API-05 / BM-01, BM-03 | [auth.js](../../backend/src/middleware/auth.js) |
| Mật khẩu | Tạo mới ASCII không space,8..72byte có chữ/số/symbol; login/current giữ legacy length-byte | Bảo vệ credential, tương thích user cũ | Register/reset/change và login | Backend validateAuth+bcrypt12; FE hỗ trợ | User.passwordHash | 400 invalid;401 login sai; không trim password | FR-01, FR-04, FR-05 / API-03, API-07 / BM-02 | [validateAuth.js](../../backend/src/utils/validateAuth.js) |
| Onboarding | Workspace bị chặn khi flag===false; legacy missing/admin theo dữ liệu coi complete | Đủ hồ sơ trước cộng tác | Sau auth trừ owner profile/security | Backend middleware + FE guard | User.profile/onboarding | 403 code ONBOARDING_REQUIRED;complete400/409 | FR-07 / API-45 / BM-07 | [onboarding.js](../../backend/src/utils/onboarding.js) |
| Đăng ký chính thức | Registration là bookmark/trạng thái tự khai báo, không official enrollment | Không suy confirmed participants từ record | Saved/admin stats/links | FE nhãn/link, backend chỉ records | Registration | Không có API auto-register bên ngoài | FR-09, FR-11, FR-23 / API-40, API-53 / BM-04 | [adminStatistics.controller.js](../../backend/src/controllers/adminStatistics.controller.js) |
| Tracking enum | Write saved/registered; read preparing normalize saved | Tương thích legacy trước migration | R DTO/Schedule/Activity | Backend schema/normalizer; FE mapping | Registration.status | 400 preparing write; migration chưa chứng minh apply | FR-11 / API-40 / BM-08 | [registrationStatus.js](../../backend/src/utils/registrationStatus.js) |
| Uniqueness bookmark | Một R/user/H, owner filter mọi mutation | Không lưu trùng và không sửa người khác | Registration create/update/delete | Backend unique index + scoped query | Registration | 409 duplicate,404 owner mismatch | FR-10 / API-39, API-41 / BM-04, BM-14 | [registration.controller.js](../../backend/src/controllers/registration.controller.js) |
| Dates/lifecycle | deadline≤start≤end khi end có; expiry deadline không tự archive/chặn mọi thao tác | Ngày hợp lệ, không đồng nhất event ended với visibility | H writes+schema; openOnly deadline>=now | Backend validators; FE label derived | Hackathon | 400; concurrent partial edits thiếuCAS AUD-03 | FR-08, FR-25 / API-16 / BM-08, BM-14 | [validateHackathon.js](../../backend/src/utils/validateHackathon.js) |
| Archive | Flag archive ẩn public/detail và chặn save/create Team; existing relationships tiếp tục | Giữ lịch sử đội/lượt lưu | Public vs owner/team/Admin | Backend filters; FE link restrictions | H/R/Team/Task | Không cascade delete; join/request không check archive AUD-06 | FR-09, FR-10, FR-12, FR-25 / API-17, API-18 / BM-14 | [hackathon.controller.js](../../backend/src/controllers/hackathon.controller.js) |
| Tạo đội | Creator có saved/registered/legacy preparing và H nonarchived; leader/member=caller | Đội gắn cuộc thi có quan tâm | POST teams, UI combobox | Backend exists queries; FE chỉ hỗ trợ selector | Team/R/H | 403 chưa lưu,404 H; không yêu cầu joiner có R | FR-12 / API-20 / BM-05 | [team.controller.js](../../backend/src/controllers/team.controller.js) |
| Membership | Mỗi user tối đa1 Team/H; outsider/Admin không member không đọc | Không chéo phạm vi cộng tác | List/detail/join/approve/tasks | Backend unique multikey+access+transaction | Team.memberIds | 409 conflict,404 hidden; indexes actual unknown | FR-12, FR-13 / API-21, API-23 / BM-05, BM-14 | [Team.js](../../backend/src/models/Team.js) |
| Leader/visibility | Leader là Team.leaderId, không User.role; public revoke invite; private dùng code | Một người điều phối mỗi đội | Visibility/invite/remove | Backend Leader checks/transaction | Team | 403 wrong Leader; không transfer/leave API | FR-14, FR-15 / API-24, API-28 / BM-06 | [team.controller.js](../../backend/src/controllers/team.controller.js) |
| Join requests | Chỉ tạo request khi public, pending unique; approve atomic add member và reject other pending same H | Giữ lịch sử xét duyệt | Request create/list/review | Backend partial index+transaction | TeamJoinRequest/Team | 409 processed/trùng membership;404 private request target | FR-13 / API-22, API-26 / BM-14 | [TeamJoinRequest.js](../../backend/src/models/TeamJoinRequest.js) |
| Invite | Private code6hex,10min, stored hash; Leader create/revoke; reuse trong hạn được | Mời không lộ membership controls | Private join | Backend normalize/hash/expiry + transaction | Team invite fields | 400 malformed,404 unknown,410 expired,409 duplicate/public | FR-14 / API-21, API-27 / BM-10 | [inviteCode.js](../../backend/src/utils/inviteCode.js) |
| Remove member | Không xóa Leader hoặc người còn bất kỳ assigned Task kể cả done | Không làm Task mồ côi | Leader remove | Backend Task.exists trong transaction | Team/Task | 409 until reassignment; không delete Team | FR-15 / API-30 / BM-14 | [team.controller.js](../../backend/src/controllers/team.controller.js) |
| Task ownership | Read=member; content write/review/reopen/delete=Leader; status=assignee+member | Tách điều phối và thực hiện | Nested Task routes | Backend teamAccess/teamMutation/controller | Task/Team | 403 wrong actor,404 team/task mismatch | FR-16, FR-17 / API-31, API-33, API-34 / BM-05, BM-06 | [task.controller.js](../../backend/src/controllers/task.controller.js) |
| Workflow | Chỉ transitions trong bảng dưới; reassignment active→todo và clear review; done cần reopen | Approval có trách nhiệm, tránh status bypass | Task mutation | Backend taskWorkflow inside transaction | Task metadata | 409 invalid transition; PATCH content không nhận status400 | FR-17 / API-33, API-34, API-35, API-36 / BM-14 | [taskWorkflow.js](../../backend/src/utils/taskWorkflow.js) |
| Overdue/progress | Task due<now và !=done; H Calendar chỉ saved+past, registered/team-only không overdue; progress round(done/total*100),rỗng0 | UI thể hiện việc chưa hoàn tất | MyTasks/Calendar/Board; không persistent overdue | FE derived; backend query/summary MyTasks | Derived only | Theo clock lúc render/request, không polling SLA | FR-18, FR-19 / API-49 / BM-04 | [Schedule.jsx](../../frontend/src/pages/Schedule.jsx) |
| Calendar aggregation | 3 sources; H dedupe id/type; saved wins; Task id/type; local month/day; only two deadlines | Một lịch cá nhân tránh lặp | Calendar loader/buildEvents | Frontend; API cung cấp scope từng nguồn | No Event collection | One rescan metadata mismatch; same-count edits không snapshot AUD-08 | FR-19 / API-19, API-49, API-50 / BM-04, BM-05 | [calendar.js](../../frontend/src/features/schedule/calendar.js) |
| Profile privacy | members/team_members/private; optional email/social/activity; owner exception, shared-team activity | Giới hạn dữ liệu theo viewer | Public/profile/team summaries | Backend canView+DTO; FE không thay policy | User/Team/Task | Uniform404 unavailable; Admin không privacy bypass | FR-21 / API-46, API-48 / BM-12 | [profilePrivacy.js](../../backend/src/utils/profilePrivacy.js) |
| Profile CAS | revision safe integer, leaf whitelist; match profileRevision rồi inc; legacy0 compatible | Không silent overwrite stale edits | Profile/privacy/onboarding | Backend conditional findOneAndUpdate | User | 409 reload,400 empty/invalid | FR-20 / API-43, API-44 / BM-14 | [profile.controller.js](../../backend/src/controllers/profile.controller.js) |
| Admin scope | H CRUD mềm/restore, counts và users read-only; không đổi role/delete User/Team | Quản trị danh mục đủ MVP | Admin routes | Backend requireAdmin+onboarding | H; safe DTO/counts | 403 nonadmin; counts không official participation | FR-23, FR-24, FR-25 / API-52, API-53 / BM-06 | [auth.js](../../backend/src/middleware/auth.js) |
| Recovery tokens | Random opaque hash trong DB, expiry+conditional consume, quota/cooldown; reset authVersion++ | Single-use và giới hạn abuse | Forgot/reset/email change | Backend services/controllers | User/AuthRateLimit | Generic forgot; invalid400;feature503;mail failure rollback conditional | FR-04, FR-06 / API-01, API-02, API-09 / BM-09, BM-10 | [passwordRecovery.js](../../backend/src/services/passwordRecovery.js) |
| Sync ownership | Update $set all normalized source fields, giữ archived nhưng không preserve curator edits | Bổ sung dữ liệu (rationale), chưa có override policy | Startup/12h sync | Backend sourceSync | Hackathon | AUD-01 overwrite còn tồn tại; không manual override field | FR-26 / N/A HTTP / BM-14 | [sourceSync.js](../../backend/src/services/sourceSync.js) |
| Unknown dates/dedupe | Missing deadline fallback start; date adjustments; normalized title và start OR end≤3days heuristic | Đáp ứng required dates nhưng uncertainty chưa lưu | Adapter mapping/sync | Backend common/sourceSync | Hackathon | AUD-02 inferred dates, possible false merge; không provenance/freshness field | FR-26 / N/A HTTP / BM-08 | [common.js](../../backend/src/services/sources/common.js) |

## Task transition và metadata

| From | To | Actor | Action / Preconditions | Metadata / Error |
| --- | --- | --- | --- | --- |
| todo | in_progress | Assignee+member | accept/status | Giữ review cũ (nếu có), không gọi resetReview |
| in_progress | in_review | Assignee+member | submit/status | submittedAt=now |
| in_review | done | Leader | approve + nonempty comment | lastReviewDecision=approved,reviewedAt=now; submittedAt giữ |
| in_review | in_progress | Leader | reject + nonempty comment | lastReviewDecision=rejected,reviewedAt=now,submittedAt=null |
| done | in_progress | Leader | reopen, assignee vẫn trong đội | reset submittedAt/reviewedAt/lastReviewDecision=null,comment empty |
| todo/in_progress/in_review | todo | Leader | assigneeId đổi sang member khác | clear toàn bộ review metadata |
| done | N/A | Leader | reassign trực tiếp | 409; reopen trước |
| bất kỳ | giữ nguyên | Leader | PATCH title/description/dueDate hoặc assignee không đổi | Không nhận body.status; giữ metadata |

Không có transition todo→done, member arbitrary status, done→todo qua status API, hay API revert in_review trực tiếp bởi assignee. Enum4 states không có nghĩa mọi cặp transition hợp lệ. Review metadata không bị xóa tất cả mỗi lần submit/reject: bảng phản ánh đúng code, không dựng clean-slate behavior mong muốn.

Registration state: create saved; PATCH saved↔registered hoặc cùng state đều là direct replacement; DELETE xóa record, không state archived. Legacy preparing chỉ read-normalized. Hackathon lifecycle: visible↔archived flag bằng Admin; deadline passage không transition DB. Recovery state: absent→pending hash+expiry→consumed/expired/superseded, không collection token riêng; expiry dựa comparison chứ không TTL xóa User.

[State diagrams](../diagrams/README.md) và [API contract](openapi.yaml) biểu diễn các nhánh trên. Mọi lời đề xuất CAS H/manual override/archive join policy/leave-transfer vẫn Proposed Improvement (AUD), chưa là rule enforce mới.24 rule topics,9 BP và27 FR có đường liên kết; chưa acceptance/runtime verification SP2.

Review JoinRequest kiểm Leader, request pending và membership uniqueness; không kiểm lại Team vẫn public hay H chưa archived. Invite join cũng không kiểm H archive; đây là implementation hiện tại liên quan AUD-06, không tự thêm policy freeze.
