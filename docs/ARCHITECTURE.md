# Kiến trúc hệ thống

Multi-source Hackathon sync (2026-12-21): `services/hackathonSync.js` điều phối 13 adapter trong `services/sources/` (Devpost, MLH, Devfolio, Hack Club, Unstop, DoraHacks, ETHGlobal, TAIKAI, HackQuest, All Hackathons, Eventbrite, Hack2skill, HackHQ). `services/sourceSync.js` chạy tuần tự từng nguồn, validate bằng `validateInput/validateDates`, upsert theo `(source, sourceId)`/`sourceUrl`, bỏ qua bản trùng chéo (tiêu đề chuẩn hóa + start/end trong 3 ngày) và cô lập lỗi từng nguồn. `server.js` khởi động scheduler trong khối main sau khi listen: chạy nền lần đầu để auto populate và lặp lại mỗi 12 giờ, có guard chống overlap, log sanitized, dừng khi shutdown; không chặn startup, không thêm endpoint/UI/dependency/worker ngoài. Hackathon có `source`/`sourceId` optional + unique sparse index và được init cùng startup indexes; API vẫn từ chối hai field này từ client. Lỗi fetch giữ nguyên DB; lỗi từng record đếm `failed` và tiếp tục. Chi tiết tại [API_SPEC](API_SPEC.md) và [PROGRESS](PROGRESS.md).

Schedule (2026-12-19): router riêng `/api/schedule` mount trong `app.js`, thứ tự no-store → authenticate → requireOnboarding → chặn query/body → `schedule.controller`. Controller chỉ đọc Registration của `req.user._id` (không Admin bypass), query batch Hackathon theo allowlist fields rồi trả mảng đã sort; bỏ tham chiếu mất, gồm Hackathon archived; không schema/index/dependency mới. Frontend thêm route protected `/schedule` (`pages/Schedule.jsx`) cùng helpers thuần `features/schedule/calendar.js`; Navbar “Lịch”, link từ `/my-hackathons` và `/dashboard`; lịch tháng responsive (bảng ẩn trên mobile, agenda tháng luôn hiển thị). Chi tiết hợp đồng tại [API_SPEC](API_SPEC.md), kiểm chứng/giới hạn tại [PROGRESS](PROGRESS.md).

Phase 5: mount router riêng `/api/registrations`, `/api/dashboard`, tái sử dụng authenticate và helpers validation có sẵn. Registration có unique compound index; Dashboard đọc Registration/Team/Task và lọc membership hiện tại, không Admin bypass. Frontend thay placeholder `/my-hackathons`, `/dashboard`, dùng Axios/Auth/ProtectedRoute/layout; SaveButton dùng chung list/detail. Không thêm dependency hoặc endpoint ngoài contract. Kiểm tra HTTP/Atlas: `backend/npm run test:registration-dashboard`; xem [PHASE_5_TEST_REPORT](PHASE_5_TEST_REPORT.md).

Phase 4: `/api/teams` mount router Team riêng và router Task lồng theo teamId; dùng lại Auth, teamAccess không có Admin bypass. Frontend `/teams`, `/teams/:id`, `/teams/:id/board` dùng Axios/Auth/ProtectedRoute hiện có. Unique multikey index và transaction ghi Team bảo vệ race membership/Task; cần Atlas/replica set hỗ trợ transaction. Test thực: `backend/npm run test:teams`, DB riêng `hackathonhub_auth_test`, cleanup theo ID fixture. Registration/Dashboard giữ Phase 5.

Phase 3: router Hackathon riêng mount tại `/api`, dùng lại authenticate/requireAdmin; model/validation/controller hỗ trợ public list/detail và Admin CRUD mềm. Frontend `/`, `/hackathons/:id`, `/admin/hackathons` đã có màn hình thật, dùng Axios/Auth/layout hiện có; các module Phase 4/5 giữ placeholder. Seed demo và integration test ở backend/scripts. Các mô tả Foundation chưa có nghiệp vụ bên dưới là lịch sử; xem [PHASE_3_TEST_REPORT](PHASE_3_TEST_REPORT.md).

Phase 2 đã có Auth backend/frontend: User/index, bcrypt 12 rounds, JWT HS256 2h (secret ≥32 byte), middleware tải user hiện tại từ DB và requireAdmin; seed Admin CLI không ghi đè email tồn tại. Axios Bearer/sessionStorage/AuthProvider/route guards/401/logout đã tích hợp; response cũ không khôi phục session sau logout. JWT không bị thu hồi bởi logout client. Auth guards không thay kiểm tra quyền backend và không cấp quyền đội cho Admin. Các phần ghi chưa Auth bên dưới mô tả mốc Phase 1 trong lịch sử, không phải trạng thái hiện tại.

Nguồn: PDF trang 2-4, 6-11. Kiến trúc đích giữ nguyên. Phase 1 Foundation đã kiểm thử kết nối Atlas thật và được người dùng nghiệm thu thành công; Auth và nghiệp vụ vẫn chưa triển khai.

```mermaid
flowchart TD
    B[Browser: React / Vite / Tailwind] -->|HTTPS REST JSON; Axios| E[Express API /api]
    E --> M[Auth / validation / resource access middleware]
    M --> C[Controllers]
    C --> O[Mongoose models]
    O --> D[(MongoDB Atlas hoặc local khi phát triển)]
```

Một repository, một backend, một database ứng dụng; dữ liệu test tách riêng. Không thêm service hoặc tầng repository không cần thiết.

## Stack đã thống nhất

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | React, JavaScript, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express, Mongoose, bcrypt, jsonwebtoken, dotenv, cors |
| Công cụ | npm, GitHub, nodemon cho backend dev |
| Database | MongoDB Atlas; có thể MongoDB local lúc phát triển |
| Hosting đích | Một host static frontend và một host Node backend, HTTPS; nhà cung cấp chưa chốt |

Backend dùng CommonJS, frontend ESM. Người dùng đã xác nhận Q02 và chọn MongoDB Atlas; bảng phiên bản cụ thể ở README và manifest/lockfile. Node 24.24.0/npm 11.21.3; Tailwind 4.3.5 qua plugin Vite. Không trộn cấu hình Tailwind 3. Auth dependencies chưa cài vì thuộc Phase 2.

## Vai trò thư mục

| Đường dẫn | Vai trò khi triển khai |
| --- | --- |
| frontend/src/pages | Màn hình theo route |
| frontend/src/components | Navbar, Loading, EmptyState, ErrorMessage, Button, Input dùng chung |
| frontend/src/layouts | MainLayout |
| frontend/src/features | Component riêng hackathons/teams/tasks/registrations/dashboard/schedule |
| frontend/src/api | Axios client tập trung baseURL, token và hàm gọi API |
| frontend/src/context | AuthContext |
| frontend/src/App.jsx, main.jsx | Route và điểm khởi động React |
| backend/src/config | Kết nối DB |
| backend/src/routes | Nhận URL, xuất router từng module |
| backend/src/middleware | Auth, requireAdmin, teamAccess/requireLeader, lỗi và validation |
| backend/src/controllers | Xử lý nghiệp vụ theo module |
| backend/src/models | Schema Mongoose của 5 collection |
| backend/src/utils | Hàm hỗ trợ dùng chung khi cần |
| backend/src/app.js | express.json, CORS, mount router /api, error middleware cuối cùng |
| backend/src/server.js | Kết nối DB thành công rồi mới listen |
| backend/scripts | Seed admin/dữ liệu demo, chưa thực thi |

TV2 sở hữu nền tảng/backend Auth và Axios/AuthContext; TV1 layout/Hackathon, TV3 Team/Task, TV4 Registration/Dashboard. TV1 tích hợp route frontend, TV2 mount router backend. Thông báo trước khi sửa file chung.

## Luồng và an toàn

Frontend gọi Axios → Express auth → kiểm tra quyền tài nguyên → validate → controller → Mongoose → DB → `{data: ...}` → cập nhật state/fetch lại. Lỗi giữ trạng thái UI cũ và hiển thị message. Ví dụ Task: `POST /api/teams/:id/tasks`, teamId từ URL, Leader từ DB; trả 201 Task.

JWT chứa userId và có hạn; middleware verify rồi lấy User hiện tại từ DB vào req.user. SessionStorage giữ token trong tab, logout xóa token, không thu hồi token đã cấp. Hai giờ chỉ là ví dụ, thời hạn thực tế cần chốt. Backend luôn kiểm tra quyền dù frontend bảo vệ route.

Không render HTML không tin cậy. Link bên ngoài mở tab mới với `rel="noopener noreferrer"`. CORS chỉ origin cấu hình; `.env` không vào Git; biến VITE_* công khai. Health chỉ trả 200 sau khi DB kết nối, ngoại lệ envelope `{status:"ok"}`.

## Cấu hình và chạy ở Phase sau

Backend: PORT=5000, MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN=http://localhost:5173. Frontend: VITE_API_URL=http://localhost:5000/api. Copy `.env.example` thành `.env` riêng; seed admin cần biến riêng, tên chờ chốt.

Phase 1 đã có hai lockfile và scripts. Lần cài sau dùng npm ci ở từng thư mục. Backend: dev = nodemon src/server.js, start = node src/server.js, test = node --test. Frontend có dev/build/preview. CORS kiểm tra chính xác CLIENT_ORIGIN, Express JSON limit 100kb, lỗi parser/404/500 trả message. server.js đọc backend/.env bằng đường dẫn tuyệt đối, kiểm tra config trước khi connectDB, chỉ listen sau await kết nối. Driver serverSelectionTimeoutMS=5000. Health dùng Mongoose readyState, trả 503 nếu DB ngắt; test dùng hàm kiểm tra trạng thái được inject để không cần Atlas. Không có chế độ bỏ qua DB trong runtime.

Axios client Phase 1 chỉ có baseURL/timeout, chưa token interceptor; AuthContext/middleware auth/models nghiệp vụ giữ TODO. Foundation có nút gọi health và trạng thái chờ/đang kiểm tra/thành công/lỗi; các route nghiệp vụ chỉ placeholder. Chi tiết cấu hình Atlas và kiểm thử ở ATLAS_SETUP/PHASE_1_TEST_REPORT.

`npm run test:atlas` là kiểm tra tích hợp tùy chọn, chỉ chạy khi gọi rõ ràng: dùng .env cục bộ, ping DB, tạo HTTP server tạm ở loopback/port ngẫu nhiên, xác minh health 200/CORS rồi disconnect connection riêng để xác minh 503. Không ghi dữ liệu, không ngắt connection của backend process khác, không in lỗi driver/credential. `npm test` vẫn chạy độc lập không cần Atlas URI.

Deploy chỉ ở Phase được yêu cầu: DB demo riêng/user giới hạn quyền/network theo host → backend npm ci/npm start và secrets → frontend npm ci/npm run build, publish dist, VITE_API_URL trước build và SPA fallback → CORS/seed/test HTTPS. Không chọn host hay deploy trong Phase 0.

## AUTH Phase B — thiết kế bổ sung 2026-12-17

Tái dùng Auth/JWT/sessionStorage; authVersion thu hồi phiên sau reset, legacy version 0 được hỗ trợ. Router Auth thêm recovery controller, service email fetch Brevo, config recovery và limiter MongoDB dùng HMAC. Thiếu cấu hình recovery trả 503 chung trước lookup; không khởi tạo email ở frontend. URL `/reset-password#token=...` đọc vào bộ nhớ rồi xóa fragment, không lưu token ở storage, không consume bằng GET. Trang reset không gọi tài nguyên bên thứ ba; no-referrer qua meta frontend và no-store API. Đầy đủ DB/email/browser/E2E/regression hoãn AUTH Final theo quyết định người dùng; chưa AUTH07.

## AUTH Phase C — mở rộng Auth hiện có

Cấu hình security độc lập Brevo/recovery: HMAC secret bắt buộc khi startup; login middleware tái dùng consume MongoDB trước lookup/bcrypt. Proxy policy tập trung false/socket-only, không tự trust mọi proxy. CAS login dựa passwordHash/authVersion/loginStateVersion và lock hiện tại; reset tăng revision để không hồi sinh counters/phiên stale. Dummy bcrypt hash được chuẩn bị một lần, không tạo lại cho từng email lạ. Alert tái dùng email adapter B, claim nguyên tử trước gửi; email thiếu/lỗi không vô hiệu lock. Không đổi algorithm/lifetime/storage/RBAC hoặc module nghiệp vụ. Toàn bộ kiểm chứng DB concurrency/proxy/email vẫn hoãn AUTH Final.

Provider hiện hành: Brevo (migration từ Resend 2026-12-17); sender object name/email, header api-key và messageId response. Gmail sender verified do người dùng xác nhận, không bắt buộc domain riêng trong cấu hình này; accepted không đồng nghĩa delivered, verification còn pending. Chi tiết local mới tại DEPLOYMENT_GUIDE mục Brevo migration, thay mọi yêu cầu domain/DNS bắt buộc trong hướng dẫn lịch sử.

ADJ01–ADJ04: services/passwordRecovery.js là service chung cấp token/quota/cooldown/email cho forgot và lock transition; template security alert cũ đã loại bỏ. Automatic skip link còn hiệu lực; thất bại email restore snapshot token bằng CAS. LoginSecurity trả kết quả locked từ DB và controller phát code ổn định, frontend dùng message server không đếm failed attempts. Password creation/reset strict ASCII composition, login giữ validator legacy; không normalize/paste filtering/IME conversion. Manual acceptance desktop/mobile trước điều chỉnh được người dùng xác nhận, hành vi mới cần nghiệm thu targeted.


## PROFILE A — Shared Profile Foundation (2026-12-17)

Mount router /api/profile riêng, reuse authenticate; controller dùng utils/profile (validation, explicit projection/DTO, revision filter). User thêm embedded fields/profileRevision, atomic updates không chạm authVersion/security. Auth name patch atomic tăng profileRevision nhưng DTO Auth cũ không đổi.

/profile giữ route hiện có; shared shell User/Admin,2 mục Tổng quan/Thông tin cá nhân, Admin badge, chưa overview/system counts. Avatar shared local initials+8 màu; helper avatar/profileValidation, parity unit tests FE/BE, không provider/dependency/env mới. Profile draft và saved riêng; no auto-save,409 giữ draft và confirm trước bỏ draft để reload. Navbar name/avatar dùng AuthContext.

AuthContext tải Own Profile một lần theo session (Navbar không tự fetch), abort request cũ, token+userId+session generation guard; revision cũ không ghi đè response mới. Đồng bộ name/avatarColor sau save, JWT/sessionStorage chỉ token như cũ; lỗi extras không phá session hợp lệ. Không full Profile persistence. Database/browser/integration acceptance hoãn Final; module/unit/build không là bằng chứng race DB hoặc UX end-to-end.

A không public route/API/privacy enforcement ngoài own API, Team/Task/Dashboard giữ nguyên. D mới tích hợp avatar/link ở đội/công việc và policy public; E admin overview; C completion/statistics; F account security. B storage Deferred. Release sau Final, không tự chuyển phase.


## PROFILE C — Statistics, Activity, Completion (2026-12-17)

Dashboard controller thêm counts theo membership, giữ deadline/recent DTO và sort/limit. Registration deadline aggregate và Task lists bounded ở DB; không tải mọi record chỉ để count. Không đổi Dashboard UI, không tách service nếu chưa có reuse thực tế.

Profile router thêm GET /me/activity sau authenticate/no-store; middleware vẫn từ chối query cho /me cũ. profileActivity.controller dùng utils/profileActivity parse cursor/filter/page/DTO; Registration/Team paginate+populate summary, Task lấy membership Team hiện tại rồi query bounded. Không schema/index/collection mới, không event log hay counter.

Frontend tận dụng getDashboard + usePersonalData hiện có trong ProfileStatistics; api/profile.js thêm activity loader. ProfileActivity lazy mount khi mở tab, category có keyed list để reset pagination/abort, busy-ref chặn request trùng, append dedupe và retry giữ records. Profile.jsx key theo owner/session khi mount các phần dữ liệu; không trộn response giữa account/category. ProfileCompletion dùng pure profileCompletion.js, chỉ nhận saved Profile từ AuthContext; draft/hủy/lưu fail/đổi màu không tăng completion, save response cập nhật tự nhiên. Không tính formula ở backend hoặc persistence mới.

C chỉ hiển thị stats/completion/activity cho Personal Profile; Admin giữ shell2 tab từ A, chờ E. Components có loading/error/retry riêng, lỗi Dashboard/Activity không làm mất editor. DB integration/race/UI acceptance/async end-to-end hoãn Final; module/unit/build là bằng chứng kỹ thuật, không xác nhận dữ liệu DB thật.


## PROFILE D — Privacy policy & collaboration (2026-12-17)

`utils/profilePrivacy.js` là helper nhỏ: fallback/visibility/field-level/public allowlist/Team summary/strict privacy validation. Authentication middleware giữ nguyên; Team resource authorization chạy trước summary; public controller query current mutual membership, serialize rồi chỉ query shared Task count/list khi flag và membership cho phép. Không RBAC bypass/cache quyền mới. `userProfile.routes` mount /api/users; profile router thêm PATCH /me/privacy và GET /me/preview, dùng no-store/authentication hiện có. Preview cố định ngữ cảnh thành viên không chung đội, chỉ authenticated owner; không client-defined viewer. Team list/detail/create/add dùng cùng serializer và batch User/Hackathon projections. Task API chỉ IDs nên không sửa module; Add Member exact email và mutation authorization giữ nguyên.

Frontend: protected PublicProfile và /profile/preview; ProfileLink dùng shared Avatar tại Team member/leader/board assignee. Email optional ở member display/confirm/assignee select; IDs vẫn key/value. PrivacyForm giữ draft riêng, save/cancel/409/busy feedback; saved revision trong AuthContext là nguồn chung, privacy save đồng bộ revision editor. AvailabilityBadge dùng chung, enum parity BE/FE, không ảnh hưởng completion. role/experience labels tách helper dùng cả owner/public. Public async response được key theo route/session/owner và kiểm token+generation+abort; không persistence public data. Personal thêm tab Quyền riêng tư; Admin quản lý privacy của mình, không thêm Admin overview. B/E/F/Final không tự mở.

## PROFILE E — Admin Profile & aggregate statistics (2026-12-17)

`adminStatistics.routes.js` mount riêng `/api/admin/statistics`: no-store → authenticate → requireAdmin → reject GET body/query → adminStatistics controller. Tận dụng User/Hackathon/Team/Registration/Task Models và7 countDocuments độc lập song song, DTO7 aggregate counts rõ ràng; query fail qua error handler chung500. Không schema/index/dependency/env/counter/analytics/cache mới, không thay API quản lý Hackathon. Admin statistics authorization độc lập với privacy và resource membership; không đổi policy/User Summary/PublicDTO hoặc cấp quyền xem bản ghi khác.

`/profile` giữ Shared Header/Avatar/owner editor. Personal composition A/C/D giữ nguyên; Admin có2 tab, PrivacyForm D nằm trong khu vực Thông tin cá nhân, Overview dùng `AdminProfileOverview.jsx`. Component này giữ fetch state riêng, render4 main cards+3 secondary values và CTA thật `/admin/hackathons`; api/admin.js dùng Axios client hiện có. Loading/error/retry/zero-data độc lập với editor; quick action không phụ thuộc stats thành công. API chỉ gọi trong mounted Admin Overview, stable effect key và abort/token/session-generation/result key chặn response cũ; không sessionStorage persistence/global store. Không sửa AuthContext/Navbar/name-avatar sync/profile revision, không Personal Completion/Activity trong Admin Overview. Q07 Approved; Q06 pending trước F; B Deferred, F/Final chưa mở. Bằng chứng và giới hạn tại PROFILE plan §24.


## PROFILE F — Account Security (2026-12-18)

Auth router adds accountSecurity.routes: no-store/query guard, existing authenticate for password/email-request/logout, shared HMAC limiter adapter guard before controllers; token verify is guest-accessible POST with source limit. accountSecurity controller uses existing validateAuth/bcrypt, accountSecurity utils for existing version-zero CAS/field unsets/token digest; no new versioning system. User optional hidden pending/cooldown state + sparse tokenHash index. Recovery claim/rollback bind canonical email, reset also cancels pending. No change JWT/AuthContext/Profile Revision/privacy/resource authorization. loginAlertAttemptedAt retained to preserve alert cooldown; email verify/logout preserve lock/failed state.

config/email extracts existing Brevo transport validation from recovery, config/emailChange uses it independently of recovery flag; disabled/invalid mail feature503 while CP/logout remain available. Email service adapter unchanged, only verification and old-email notification templates added. Old notification is postcommit best-effort, no marker/outbox/retry; sanitized warnings only. No real email/DB/.env edits. app exposes verified-owner ID response header solely for matching-session cleanup, no token/version/metadata; success envelope null.

Shared AccountSecurity on /profile Security tab contains three independent sections with busy-ref/abort/token-generation guards. Reuse PasswordField/Requirements/Strength/auth validation; no credential persistence. User5 tabs/Admin3 tabs, admin Privacy remains in Information. VerifyEmailChange public route reads fragment once/clears URL/no-referrer/manual confirmation, API verifies before ownership header; matching same-account/session logs out, another account unchanged. Fixed allowlisted login success feedback, no auto-login. No session/device subsystem, no new dependency. Files/test/limits/gaps in PROFILE plan §25; Final and release remain pending.


## PROFILE G — Onboarding and account navigation (2026-12-18)

utils/onboarding.completed normalizes only explicit false; User has undefined default, register writes false, Auth/Owner serializers return boolean. `requireOnboarding` is a small resource boundary after authenticate and before business/RBAC for Team/Task/Registration/Dashboard/Public Profile/own activity-preview/Admin business APIs. Core profile/privacy, account security and token verification stay allowed. Public target incomplete is unavailable and exact Add Member rejects before membership mutation. New controller POST /profile/me/complete-onboarding reads persisted fields/validates all core fields + existing profile/privacy constraints; only false+revision CAS sets true/inc revision, idempotent retry returns current DTO. No Security state/version changes.

App routes separate authenticated /onboarding outside MainLayout, authenticated /account/security outside onboarding guard, guest-aware public browsing and onboarding-gated protected business routes. AuthContext receives normalized state, accepts trusted completion/profile DTOs and preserves completed state against stale auth refresh in the same session. AuthForm uses onboarding priority then safe intended target; known registration/session-storage failure points to login and prevents duplicate creation attempts. No password Router State/extra storage or auto-login duplicate flow.

ProfileFields extracted from existing editor and reused by Wizard personal/professional/connections groups; helpers profileForm/onboarding reuse current validators. Shared PrivacyControls drives native selectable radio cards/switches for Profile/Admin/Wizard. Wizard saves steps using own APIs, sequential revisions for step3, draft/session guards/error409 reload, data-derived resume (sufficient core resumes connections), owner review and backend completion only. No wizard framework/store/progress percentage. Superseded ProfileCompletion/helper/test removed; Personal Statistics remain.

Navbar replaces separate account name/profile/logout with AccountDropdown avatar trigger and identity header/links/logout panel; business links stay outside. Disclosure supports hover mouse and click pin/toggle, touch click, outside/blur/route close, Escape return focus/ArrowDown and native Tab, effect cleanup, session-keyed instance. No identity store/per-avatar API. AccountSecurity page reuses unchanged F section component, back target Onboarding for incomplete else Profile. MainLayout welcome only after trusted completion navigation. No existing security deep-link contract to migrate. Test evidence and Final PG01–PG07 pending at PROFILE plan §26; no DB/interactive/browser acceptance inferred from SSR/source tests.

G background consumer: RegistrationsProvider global bỏ fetch khi incomplete, dependencies owner/onboarding/session/reload thay vì cả identity object; completion transition kích hoạt fetch, profile name/avatar edits không tạo request business dư trong Wizard.

### User navigation refinement (2026-12-20)

User/guest navigation uses HACKATHON (Discovery `/`, Saved `/my-hackathons`) and WORKSPACE (Teams `/teams`, Tasks `/my-tasks`, Schedule `/schedule`), shared by desktop rail and mobile drawer. User auth fallback and onboarding fallback go to `/`; valid safe intended destinations retain priority. Admin auth fallback and all logo variants go to `/admin/dashboard` for Admin. Protected/onboarding-gated legacy `/dashboard` uses a replace redirect to `/`. User Dashboard page and its local icons/cards are removed; shared `getDashboard`, `usePersonalData`, Profile Statistics and backend `/api/dashboard` remain. Dashboard shortcuts are available through existing pages, task completion statistics through Profile and deadlines through Schedule; no new business features or backend changes.
