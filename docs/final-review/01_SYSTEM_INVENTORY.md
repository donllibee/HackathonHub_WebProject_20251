# 01 — Inventory và baseline implementation

```text
frontend/ src/main.jsx → App.jsx
  pages/             màn hình và orchestration UI
  components/        controls, guards, brand, navigation
  context/           AuthContext
  features/          profile/auth/tasks/calendar/registration helpers + UI
  api/               Axios client và module API wrappers
  public/            assets công khai; cấu hình SPA vercel.json
backend/ src/server.js → app.js
  config/ middleware/ routes/ controllers/ models/ utils/
  services/          login, recovery, email, sourceSync
    sources/         13 adapter nguồn công khai
  scripts/           seed/migration/integration checks, có thể ghi DB
  test/              node:test với fixtures/stubs
branding/            master logo/fonts/tokens/guidelines, không là app server
docs/                specification, kế hoạch và bằng chứng lịch sử
render.yaml          blueprint API; frontend/vercel.json là SPA rewrite
```

Stack khai báo tại hai package.json: Node24.24.0/npm11.21.3; React19.3.1/ReactDOM, Router7.18.7, Axios1.22.0 chạy browser; Vite8.4.3, Tailwind4.3.5/plugin phục vụ build/styles. Server dùng Express5.3.0, Mongoose9.13.5, bcrypt6.0.0, jsonwebtoken9.0.3, dotenv18.0.10, cors2.8.6; nodemon chỉ dev. Node local đọc được v24.24.0, không đo npm/hosting trong lượt này. Đây là phiên bản manifest, không là kết luận về advisories hoặc installed dependency tree.

React hợp lý cho nhiều workspace tương tác; Router giữ route/query; Axios thống nhất Bearer/error/timeout. Mongoose phù hợp embedded profile và documents Team/Task; transaction cần replica set. bcrypt/JWT dùng thư viện sẵn, không tự xây mật mã. Stack không cần thay đổi để giải quyết findings.

| Actor | Bản chất và phạm vi |
| --- | --- |
| Guest | Discovery/detail, auth/recovery, danh sách public teams |
| Authenticated user | Profile/security; các workspace sau onboarding |
| Admin | User.role=admin, quản lý Hackathon/xem danh sách user và thống kê |
| Team Leader/Member | Quan hệ leaderId/memberIds trên từng Team; không phải User.role |
| Assignee | Task.assigneeId, nhận việc/gửi duyệt; Leader cũng có thể được giao |
| Scheduler | Timer trong cùng process backend; không có tài khoản riêng |
| External service | Brevo và 13 nguồn; cung cấp email/data, không truy cập UI như user |

Mọi dòng IMPLEMENTED bên dưới là S, runtime hiện tại N. Model viết tắt U=User,H=Hackathon,R=Registration,T=Team,J=TeamJoinRequest,K=Task,A=AuthRateLimit. Backend path có prefix `/api`.

| ID / module | Feature và actor | FE route | API chính | Model | Status / evidence |
| --- | --- | --- | --- | --- | --- |
| F01 Auth | register/login/me, Guest/User | /register,/login | /auth/register,/login,/me | U,A | IMPLEMENTED; auth.controller:5–23, AuthContext:44–79 |
| F02 Session | logout local/expiry/all, User | account dropdown,/account/security | POST /auth/logout-all | U,A | IMPLEMENTED; AuthContext:17–69; accountSecurity:86 |
| F03 Recovery | forgot/reset, Guest | /forgot-password,/reset-password | POST /auth/forgot-password,/reset-password | U,A | IMPLEMENTED, delivery config dependent; recovery.controller:11–28 |
| F04 Security | đổi password/email/xác minh, User | /account/security,/verify-email-change | /auth/change-password,/change-email,/verify-email-change | U,A | IMPLEMENTED; accountSecurity.controller:19–84 |
| F05 Onboarding | hoàn thiện và complete, User mới | /onboarding | POST /profile/me/complete-onboarding | U | IMPLEMENTED; onboarding.controller:5 |
| F06 Discovery | literal search/filter/page, Guest/User | / | GET /hackathons | H | IMPLEMENTED; hackathon.controller:9, validateHackathon:32 |
| F07 Detail | thông tin/link ngoài/public teams | /hackathons/:id | GET /hackathons/:id,/public-teams | H,T,J,U | IMPLEMENTED; team.controller:75 |
| F08 Saved | save/status/unsave/metrics/filter, User | /my-hackathons | /registrations,/:id | R,H | IMPLEMENTED; registration.controller:5–25, RegistrationsContext:18–50 |
| F09 Team | tạo/list/detail, User/member | /teams,/:id | /teams,/:id | T,H,U | IMPLEMENTED; team.controller:23–57 |
| F10 Membership | public request/review; private invite | detail,/teams | /teams/join,/:id/join-requests,/:id/invite-code | T,J,U | IMPLEMENTED; team.controller:128–308 |
| F11 Team control | visibility/remove member, Leader | /teams/:id | PATCH visibility; DELETE members/:userId | T,K | IMPLEMENTED; team.controller:60,311 |
| F12 Board | create/edit/assign/delete, Leader | /teams/:id/board | /teams/:id/tasks | T,K | IMPLEMENTED; task.controller:8–41,76 |
| F13 Workflow | accept/submit/review/reopen | Board | /tasks/:taskId/status,/review,/reopen (nested) | T,K | IMPLEMENTED; taskWorkflow:11–33 |
| F14 MyTasks | cross-team assigned work, User | /my-tasks | GET /my-tasks; same nested status API | K,T,H | IMPLEMENTED; personalTasks.controller:6–78 |
| F15 Calendar | registration/task deadlines, User | /schedule | GET /schedule,/teams,/my-tasks pages | R,H,T,K | IMPLEMENTED; loadCalendar:28; calendar:46 |
| F16 Profile | overview/edit/stats/privacy, User | /profile | /profile/me,/me/privacy; dashboard API | U,R,T,K | IMPLEMENTED; Profile.jsx, profile.controller:3–18 |
| F17 Public profile | members/team visibility, logged user | /users/:userId,/profile/preview | /users/:userId/profile,/profile/me/preview | U,T,K | IMPLEMENTED; publicProfile.controller:7–29; **không public cho Guest** |
| F18 Admin | Dashboard/list users, Admin | /admin/dashboard,/admin/users | /admin/statistics,/admin/users | U,H,T,R,K | IMPLEMENTED read-only users; admin controllers |
| F19 Admin H | create/edit/archive/restore, Admin | /admin/hackathons | /hackathons writes,/:id/restore | H | IMPLEMENTED; hackathon.controller:23–51 |
| F20 Sync | startup/12h, Scheduler | không có trang/API sync | internal service | H | IMPLEMENTED; server:25–31, sourceSync:108–151 |
| F21 Brand | logo/fonts/tokens/shared UI | toàn app | không | — | IMPLEMENTED; main/styles/BrandLogo; visual N |
| F22 Activity riêng | tab hoạt động cá nhân | /profile/activity redirect | GET /profile/me/activity còn tồn tại | U,T,K,R | API ONLY cho màn hình riêng; UI REMOVED, App:45 |
| F23 Dashboard cũ | trang tổng quan cá nhân | /dashboard redirect / | GET /dashboard còn phục vụ dữ liệu | R,T,K,H | UI REMOVED; API IMPLEMENTED, App:54 |
| F24 Team lifecycle | leave/transfer/archive team | không | không route tương ứng | — | DOCUMENTED ONLY ở đề xuất review; không coi là bug mặc định |
| F25 Registration preparing | status cũ | đã bỏ | write từ chối; read normalize | R | REMOVED ở contract mới; migration chưa chứng minh chạy |

Không thấy route OAuth, chat, AI, đăng ký chính thức tự động, organizer portal, account delete hoặc admin đổi role. Đây là ngoài scope, không tự thêm vào backlog Must Fix.

Adapter inventory từ `services/sources/index.js:3–16`: Devpost, MLH, Devfolio, Hack Club, Unstop, DoraHacks, ETHGlobal, TAIKAI, HackQuest, All Hackathons, Eventbrite, Hack2skill, HackHQ. Adapter Devpost gọi parser cũ devpostSync, các adapter khác dùng common fetch/parse/date helpers. Nguồn kiểu API JSON, HTML/JSON-LD, embedded Next data và GitHub JSON; parser chi tiết/live freshness vẫn cần kiểm chứng từng nguồn. Không có webhook hoặc scheduler service riêng.

Evidence links và vị trí source theo module: [EVIDENCE_INDEX](EVIDENCE_INDEX.md). Source inventory này thay mô tả MVP lịch sử cho mục đích review, không sửa hợp đồng gốc.
