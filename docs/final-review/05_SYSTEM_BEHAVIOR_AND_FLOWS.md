# 05 — Behavior, flow và quyền

Mọi flow dưới đây là S trừ bốn fixture assertion ghi ở07. “Thành công” mô tả nhánh code, không báo test PASS. Prefix API là `/api`; JSON success `{data:...}`, error `{message:...}` (login có thêm code); health ngoại lệ `{status:'ok'}`. ID là chuỗi ObjectId khi JSON, Date là ISO UTC; UI nhóm theo local day.

Startup: chạy CLI server.js mới load dotenv → readConfig/recovery/emailChange/authSecurity → JWT secret check → connect DB → await User/Registration/Hackathon indexes → AuthRateLimit index → dummy hash → createApp → register middleware/routes → listen → start scheduler nền. Import `server.js` không chạy main block. Lỗi trước listen từ chối startup; main catch thông báo sanitized/disconnect/exit1. Lỗi listen reject; lỗi sync sau listen được cô lập, API vẫn chạy. Shutdown stop timer rồi close server/disconnect, nhưng stop không abort run đang active. Sơ đồ D05 trong diagrams.

Generic request: User action → page/feature → API wrapper → Axios thêm Bearer → Express CORS → JSON≤100kb → router → auth/onboarding/quyền nếu có → validate/controller/helper → Mongoose/DB → `{data}` → state → UI. Lỗi async chuyển Express5/error middleware hoặc router handler; Axios xử lý401 theo token request. Public Discovery không đi authenticate. Scheduler không đi HTTP routes.

| Flow | Actor / trigger / precondition | Thực thi theo thứ tự và DB | Response/state/alternative/error; evidence |
| --- | --- | --- | --- |
| B01 Register | Guest submit register | AuthForm → POST auth/register{name,email,password} → validate → bcrypt12 → User.create(role:user,onboarding:false) → JWT | 201 user+token → sessionStorage/AuthContext → onboarding; duplicate409/input400; auth.controller:5–9, AuthContext:72–79 |
| B02 Login | Guest credential hợp lệ | POST auth/login → IP quota/loginSecurity → đọc User/password compare/lock CAS → tokenFor | 200 user+token;401 invalid/locked,429 quota; FE safe target/onboarding; auth.controller:11–16 |
| B03 Authenticated read | User mở workspace | Axios Bearer → jwt.verify HS256 → findById User → authVersion compare → onboarding → membership/owner filter → query | 200 data;401 missing/expired/revoked,403 onboarding/role,404 hidden resource; middleware/auth:5–19, teamAccess:3–7 |
| B04 Logout/expiry | User logout hoặc exp/401 | local logout generation++ → abort profile → xóa token/user/profile; server logout-all increment authVersion | local logout không HTTP/revoke; POST auth/logout-all{} revoke mọi token cũ sau DB update; AuthContext:17,63–69; accountSecurity:86–90 |
| B05 Onboarding | new user hoàn tất profile | GET profile/me → PATCH profile/me{revision,name,profile} → CAS revision++ → POST complete{revision} → validateRequired → CAS false→true | 200 owner DTO; stale409/invalid400; completed idempotent; legacy missing completed=true; onboarding.controller:5–18 |
| B06 Recovery | Guest forgot email; config enabled | POST auth/forgot-password → guard → email quota/cooldown → tìm User → claim hashed token+expiry → Brevo | 200 generic message dù unknown/no delivery; config503,429; email failure rollback token nếu còn owner; passwordRecovery:5–38 |
| B07 Reset | token fragment từ email | ResetPassword đọc token → POST auth/reset-password{token,password} → validate → find hash+expiry → bcrypt → conditional update token/version → unset token/pending/lock, authVersion++ | 200 null → login;400 expired/used/invalid; không auto-login; recovery.controller:16–28 |
| B08 Discovery | Guest filter/page/detail | useHackathons → GET hackathons?q&topic&format&openOnly&page&limit → parseQuery/escape → find+count → sort startDate,_id | 200 items,total,page,limit; detail404 archived; UI loading/error/empty; hackathon.controller:9–21 |
| B09 Save/unsave | completed User click | RegistrationsContext capture owner/session/token → POST registrations{hackathonId} hoặc DELETE registrations/:id → H active/owner filter → create/delete → apply confirmed snapshot → reload | 201 record/200null;409 duplicate/404; response cũ không apply qua session; registration:9–25, context:33–50 |
| B10 Tracking | owner đổi status | PATCH registrations/:id{status:saved hoặc registered} → whitelist/owner → update → summary H → context apply/reload | 200 record; registered không đồng nghĩa BTC accepted;400 enum/404 ownership; registration:15–20 |
| B11 Create team | User chưa có đội H | POST teams{name,hackathonId,visibility?} → H active → create leader=caller/memberIds=[caller] → summary batch U/H | 201 team;409 unique membership nếu index ready; team:44–57 |
| B12 Invite join | Leader tạo mã / User nhập | POST teams/:id/invite-code{} → leader transaction → private check → generate hash/expiry; POST teams/join{inviteCode} → transaction find hash/private/expiry → push caller → save | 200 code chỉ lần tạo / team;410 expired,404 invalid,409 conflict; rotate/revoke làm mã cũ vô hiệu; team:253–308 |
| B13 Public request/review | User muốn vào public team / Leader duyệt | POST teams/:id/join-requests{message?} → public/current membership checks → J pending; POST review{decision} → team transaction + leader → load pending → reject hoặc add member + approve + reject requests đội khác cùng H | 201 request/200 decision DTO;409 already processed/other team; archived H không được kiểm trong branch này; team:128–243 |
| B14 Remove/visibility | Leader quản lý | PATCH visibility{visibility} → transaction; public thu hồi invite; DELETE members/:userId → cấm Leader + Task.exists(any status) → filter memberIds | 200 team/null;409 tasks/leader; task phải reassigned trước; team:60–72,311–319 |
| B15 Create/assign | Leader submit editor | POST nested tasks{title,assigneeId,dueDate,description?,status?} → whitelist → teamMutation current membership/leader → check assignee → create todo | 201 Task;400 input/assignee,403 role; edit PATCH body không nhận status; task:8–41, teamInput:9–25 |
| B16 Accept/submit | assignee click | PATCH teams/:id/tasks/:taskId/status{status} → transaction reread team → taskId+teamId filter → assignee caller → transition todo→in_progress hoặc in_progress→in_review, submittedAt set | 200 Task;409 illegal edge; FE mutation busy/refresh; task:18–41 |
| B17 Review/reopen | Leader comment/decision | POST review{decision,comment} → transaction/leader/current assignee membership → in_review→done hoặc in_progress + review metadata; POST reopen{} done→in_progress/resetReview | 200 Task;400 comment missing/409 invalid edge; Leader có thể review task của chính mình, không có rule cấm self-review; task:44–73 |
| B18 MyTasks | User mở/filter | GET my-tasks → validate query → Teams memberIds → H summaries → Task aggregate match assignee+teams, facet summary/filteredTotal/items → context DTO | 200 paged items+summary+teams+asOf; summary toàn scope trước filter; status mutation dùng B16; personalTasks:6–78 |
| B19 Calendar | User mở/chuyển tháng | loadCalendar Promise.all GET schedule,teams,my-tasks dueFrom inclusive/dueTo exclusive pages50 → detect changes/rescan tối đa1 → buildEvents dedupe → local month/day sort/render | GET schedule chỉ R/H; teams cấp H chưa save; tasks cấp assigned deadlines. Một nguồn lỗi → error toàn lịch; day/filter không HTTP. loadCalendar:6–38; calendar:46–99 |
| B20 Profile/privacy | owner save | GET profile/me → edit PATCH me hoặc me/privacy{revision,...} → validator field whitelist → findOneAndUpdate owner+revision → inc revision → owner DTO → acceptProfile guards | 200 DTO;409 stale; không sửa email/password qua endpoint này; profile.controller:3–18 |
| B21 Public/preview | logged User view người khác | GET users/:userId/profile → auth/onboarding → target projection/completed → private check → mutual teams → canView → whitelist DTO → shared activity chỉ khi opted-in+mutual | 200 safe DTO;404 generic unavailable; preview owner không mô phỏng đầy đủ người ngoài; publicProfile:7–29 |
| B22 Password/email security | User xác nhận mật khẩu | POST change-password current/new → verify→CAS hash/version++/unset; change-email→claim pending→Brevo; verify-email-change public token→conditional update email/version++→notify old email | 200null,409 concurrent/duplicate email,503 provider,400 invalid token/current password; accountSecurity:12–84 |
| B23 Admin | Admin mở/list/write | authenticate→onboarding→requireAdmin→query/list statistics hoặc H create/PATCH/archive/restore → Mongoose | counts read-only; create201, writes200; user403; dates validate snapshot, không CAS; adminStatistics:7; hackathon:23–51 |
| B24 Sync | startup/timer, không HTTP | sourceSync serial adapters → candidates → validateInput/validateDates → find source/id or URL → update all fields; otherwise dedupe cache title+date → create;11000 retry update | summary counts/logs, per-record failed/per-source error; archived không set; không xóa record biến mất; sourceSync:35–155 |

Ví dụ request đã loại dữ liệu thật:

```http
PATCH /api/teams/000000000000000000000001/tasks/000000000000000000000002/status
Authorization: Bearer <redacted>
Content-Type: application/json

{"status":"in_review"}
```

Success trả `{data: <Task DTO>}` gồm status/submittedAt; không có submission file hay external verification. Ví dụ conflict: `409 {"message":"Chuyển trạng thái không hợp lệ. Hãy dùng luồng nhận việc và gửi duyệt."}` từ taskWorkflow; chỉ mô tả branch, không là log runtime.

| Entity | States/transition | Actor/precondition/side effects | Invalid |
| --- | --- | --- | --- |
| Registration | initial saved; saved↔registered | owner; cập nhật updatedAt | preparing write400, other owner404 |
| Task | todo→in_progress→in_review→done; reject→in_progress; done reopen→in_progress; active reassignment→todo | assignee status; Leader review/reopen/reassign; timestamps/reset | skip/back edge409; edit status không được whitelist |
| H | persisted archived false↔true; open/closed theo deadline derived | Admin archive/restore; sync preserve archived | public archived404; lifecycle ended không là enum |
| J | initial pending→approved/rejected | Leader; approve atomic membership + other requests reject | reviewed again409; có thể tạo request mới sau reject vì unique chỉ pending |
| Invite | absent→active→expired/revoked/rotated | Leader private; expiresAt; plaintext chỉ trả lúc tạo | expired410; public409; multi-use trong thời hạn |
| Onboarding | false→true; missing coi completed | owner valid required+revision; monotonic | không endpoint true→false |
| Reset/email token | absent→pending→consumed/expired/superseded | expiry+hash+version CAS; password/email changes invalidate sessions | reused/expired400; token không lưu plaintext |

Overdue, progress, remaining time là derived; UI editor/filter/dialog là UI-only state. Không lưu “quá hạn” thành Task status. D07 chứa state diagram.

| Operation | Guest | User owner | Team member/assignee | Leader | Admin không thuộc team |
| --- | --- | --- | --- | --- | --- |
| Discovery/public teams | đọc active | đọc | đọc | đọc | đọc |
| Registration/profile/privacy | không | own read/write/delete R | không vượt owner | không vượt owner | không bypass |
| Public profile | không | canView/owner | mutual visibility | tương tự | không bypass privacy |
| Team/tasks đọc | không (public summary riêng) | chỉ membership | có | có | không |
| Create team/request/join | không | có điều kiện | unique cùng H | cùng điều kiện | như User |
| Member management/invite/request review | không | không | không | có | không |
| Task create/edit/delete/review/reopen | không | không | không trừ Leader | có | không |
| Task accept/submit | không | chỉ assignee hiện tại | assignee | chỉ nếu assignee | không |
| Admin H write/users/stats | không | không | không | không | có role admin |

Data lifecycle: User tạo khi register, không delete API; tokens hết hạn/consume qua conditional updates. H sync/Admin create, soft archive không cascade. R owner tạo/delete; J giữ lịch sử reviewed, partial unique pending. Team giữ membership/Leader, không team delete/leave/transfer. Task delete thật do Leader; member removal không cho orphan assignee bằng flow hiện tại. AuthRateLimit TTL dọn quota, không thay logical expiry check. ObjectId refs không được Mongo tự enforce; missing H được schedule bỏ qua, registration trả hackathon:null, team summary trả null; không tự garbage collect.
