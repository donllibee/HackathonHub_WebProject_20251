# Lightweight Admin Enhancement — Phase 0 Review & Planning

Ngày: 2026-12-20. Baseline: `main` / `494369a`.

**LIGHTWEIGHT ADMIN ENHANCEMENT — REVIEW COMPLETED — APPROVAL PENDING.**

## 1. Current Admin Assessment

Phạm vi được yêu cầu: review/planning, không triển khai. Git ban đầu chỉ có `docs/PROGRESS.md` modified (7 dòng checkpoint diagnosis); giữ nguyên nội dung đó. Chỉ thêm báo cáo này và checkpoint. Không thay application/schema/API/dependency/env; không commit/push/merge/deploy.

Kết luận: Admin essentials đã có nền tảng tốt để tái sử dụng. Thiếu sự phân biệt navigation và điểm vào quản trị; không cần Admin Console hoặc layout mới. “Đã có” dưới đây là kết luận từ source, không đồng nghĩa nghiệm thu runtime.

Giới hạn: Static Code Review. Có listener local 5173/5000 và Edge đang chạy, nhưng browser inventory trả `The browser access host is unavailable`, không có browser tab điều khiển được qua integration. Chưa xác minh Admin test session/credential hoặc DB đích; không điều khiển Edge để gọi API khi chưa biết có phải production DB. Không mở env/secrets, không truy cập DB, không gửi mail, không chạy browser flows/build/test/full regression. Không có kết luận PASS mới về UI, DB accuracy hoặc RBAC runtime. Gate T01–T08, Q13/Q14 và verification pending của Profile/Auth giữ nguyên; kế hoạch này không thay Phase 0–7 chính thức trong IMPLEMENTATION_PLAN.

## 2. Existing Features — bằng chứng source

| Khu vực | Hiện trạng và bằng chứng | Đánh giá |
| --- | --- | --- |
| Login / redirect | `frontend/src/features/auth/AuthForm.jsx` → authenticate rồi onboarding hoặc `safeAuthTarget(from)`; `features/auth/authValidation.js:safeAuthTarget` mặc định `/profile`. Không có default landing riêng theo role | REFINE; giữ deep link nội bộ hợp lệ và onboarding, đề xuất default Admin `/admin/dashboard` |
| Layout | `layouts/MainLayout.jsx` dùng Navbar + Outlet, max-w-6xl, mobile/desktop padding | KEEP; role navigation đủ, không cần AdminLayout riêng |
| Navigation | `components/Navbar.jsx:baseLinks` gồm discovery, teams, tasks, saved, schedule, personal dashboard. Admin nhận toàn bộ baseLinks cộng `/admin/hackathons` | REFINE; cùng danh sách links phục vụ desktop/mobile nên đổi tập trung được |
| Dashboard | `pages/Dashboard.jsx` gọi getDashboard và render saved/registered/assigned/done của cá nhân | KEEP cho User; chưa phải system dashboard |
| System statistics | `features/profile/AdminProfileOverview.jsx` fetch API chỉ cho Admin, có cancellation/session guards, retry/loading/error/zero-state; exports AdminStatistics/AdminQuickActions | Tái sử dụng, không viết lại fetch/security lifecycle |
| Statistics API | `backend/src/routes/adminStatistics.routes.js` no-store → authenticate → onboarding → requireAdmin, reject query/body. Controller `adminStatistics.controller.js:get` trả 7 countDocuments | KEEP contract; không fake zeros khi lỗi |
| Hackathon CRUD | `pages/AdminHackathons.jsx`, `HackathonForm`, `Filters`, `ListResults`, `useHackathons`; backend `hackathon.routes.js` và controller | KEEP nghiệp vụ; chỉnh UX có mục tiêu |
| Admin Profile | `pages/Profile.jsx` role branch, ProfileHeader admin badge, overview/editor; Admin privacy trong editor; thống kê và quick action nằm ở overview | KEEP editor/avatar/identity/privacy; refine overview nếu chuyển thống kê |
| Account security | `pages/AccountSecurity.jsx`, `features/profile/AccountSecurity.jsx`; `backend/src/routes/accountSecurity.routes.js` có change-password/change-email/verify-email-change/logout-all | KEEP; route riêng có authenticate, không viết lại auth hoặc thực hiện gửi mail trong review |
| Account dropdown | `components/AccountDropdown.jsx` có avatar/identity/role, Profile, Security, Logout; Navbar key theo user/session | KEEP và giữ logout/session behavior |
| FE guard | `App.jsx` bọc admin/hackathons trong ProtectedRoute role=admin; Profile và các trang cá nhân có authenticate/onboarding; Security authenticated riêng. `ProtectedRoute.jsx` có loading/retry/401 redirect/403 | Tái sử dụng; FE guard không thay thế server authorization |
| BE authorization | `middleware/auth.js` xác minh JWT, load User hiện tại, kiểm authVersion và requireAdmin từ role DB; `middleware/teamAccess.js` query membership kể cả Admin | KEEP; Admin không được bypass team/private profile policy |
| Read-only User list | Không có route Admin User list trong `App.jsx` hay API route admin/users hiện tại. `routes/userProfile.routes.js` là profile theo privacy policy, không phải quyền xem toàn bộ User | DEFER chờ phê duyệt API/quyền dữ liệu |

## 3. UI/UX Issues

- **ADM-I01:** Navigation Admin lẫn các luồng cá nhân, trong khi “Tổng quan” dẫn đến personal Dashboard. Tách links theo role; không đổi route/API policy chỉ vì ẩn menu.
- **ADM-I02:** Thống kê hệ thống/quick action nằm trong Profile, gây khó tìm nghiệp vụ quản trị. Đề xuất chuyển sang dashboard, dùng lại component và session safeguards; Profile vẫn có thông tin cá nhân và identity rõ ràng.
- **ADM-I03:** AdminHackathons dùng nhiều button class inline trong khi form/filter đã dùng Button/Input. Chỉ thống nhất các control liên quan, giữ Indigo–Slate–White, không thêm framework/chart library.
- **ADM-I04:** Archive success và error đều đi vào cùng `message` với role=status; đề xuất phân biệt error alert và success feedback. Archive đã có window.confirm; không bắt buộc custom modal. Create/edit có validation, submit busy và cancel; không cần confirm thêm cho mọi lần lưu.
- Responsive đã có grid breakpoint/flex-wrap/min-width/word-break; chưa xác minh viewport nhỏ, bàn phím, screen reader, focus sau save/cancel, contrast hoặc drawer focus. Đây là tiêu chí kiểm chứng, chưa phải lỗi đã tái hiện.

## 4. Functional Issues & Dashboard Feasibility

| Yêu cầu | Khả năng hiện tại / đề xuất tối thiểu |
| --- | --- |
| Total Users | userCount; gồm Admin, phải ghi rõ label/diễn giải |
| Total Hackathons / Teams | hackathonCount / teamCount; dùng API cũ |
| Total Registration Records | registrationRecordCount gồm mọi status; ghi “Bản ghi theo dõi/đăng ký trong HackathonHub”, không diễn giải là BTC xác nhận |
| Hackathon status overview | visibleHackathonCount và archivedHackathonCount; chỉ là hiển thị/lưu trữ, không phải ongoing/ended. Không tự suy diễn trạng thái thời gian từ counts |
| Recent Hackathons | API list hiện sort startDate ASC rồi _id (`hackathon.controller.js:list`), parseQuery không nhận sort; không thể lấy page đầu rồi gọi “mới tạo gần đây”, cũng không sort một page để giả làm global recent. Đề xuất DEFER mục recent để không đổi contract. Nếu bắt buộc recent theo createdAt DESC cần duyệt thay đổi API tối thiểu riêng và cập nhật spec; không thêm analytics API |
| Create quick action | Có form inline tại `/admin/hackathons`; có thể thêm link `?create=true` mở form bằng URL UI đã thống nhất, không tạo endpoint mới. Chỉ triển khai sau duyệt; CTA cũ chỉ mở danh sách nên chưa là direct Create |

Hackathon Management: search tên (regex escaped BE), topic exact match, format, openOnly, page/limit đã có; limit mặc định12/max50 trong `backend/src/utils/validateHackathon.js:parseQuery`. Admin list gồm archived; UI chưa có filter archived (API cũng chưa hỗ trợ), chưa có sort mới tạo. Không đề xuất thêm hai filter này vào vòng tối thiểu. Create/edit whitelist, URL http(s), dates UTC/quan hệ ngày được kiểm BE; FE datetime-local đổi ISO, required/maxLength và date ordering. Archive mềm, hide edit/archive trên bản ghi đã archive; không cần restore/delete thật. Listing có loading/error/retry/empty/pagination, URL filters reset page khi submit. Chưa kiểm runtime race, persistence hay lỗi DB; không sửa business logic khi chưa có bằng chứng lỗi.

## 5. Proposed Minimal Admin Structure

Dùng MainLayout hiện tại và role-based links:

| Mục | Route đề xuất / reuse |
| --- | --- |
| Dashboard | `/admin/dashboard` mới, guard Admin; không thay User `/dashboard` |
| Hackathon Management | `/admin/hackathons` hiện tại |
| User Management (Read-only) | `/admin/users` chỉ sau phê duyệt ADM05; chưa hiện menu khi chưa có chức năng |
| Admin Profile | `/profile` hiện tại, role identity/badge/editor/privacy giữ nguyên |
| Account Security / Logout | `/account/security` và action logout trong dropdown hiện tại |

Ẩn My Hackathons, My Tasks, My Teams, Personal Schedule và personal Dashboard khỏi Admin navigation. Không chặn truy cập trực tiếp những route đó hoặc thay backend quyền hiện tại. Giữ User navigation và User dashboard. Không tạo Admin Calendar, Team/Task/Registration Management, advanced analytics, audit log, moderation, role management, suspension, system settings, export, multiple admin roles hoặc permission console.

## 6. ADM01–ADM08 Backlog

Priority: P1 = cốt lõi vòng tối thiểu, P2 = polish, P3 = tùy chọn; Complexity là tương đối, không phải cam kết thời gian.

| ID | Current Status | Issue | Proposed Change | Priority | Complexity | Reusable Components | Risk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ADM01 | KEEP — layout đã có | Chưa rõ Admin context | Giữ MainLayout, title/identity rõ; layout riêng NOT REQUIRED | P1 | Thấp | MainLayout, ProfileHeader, Avatar | Ảnh hưởng shared layout nếu sửa quá rộng |
| ADM02 | REFINE | ADM-I01; default login chưa theo role | Admin links riêng + default landing; giữ safe deep link/onboarding | P1 | Thấp–vừa | Navbar, AccountDropdown, AuthForm, safeAuthTarget | Mất deep link hoặc đổi User UX |
| ADM03 | IMPLEMENT — thiếu dashboard riêng | ADM-I02; recent chưa có dữ liệu đúng nghĩa | Trang aggregate dashboard reuse stats/quick actions; recent DEFER | P1 | Vừa | AdminProfileOverview, AdminStatistics, getAdminStatistics | Sai nghĩa chỉ số, stale session, duplicate fetch |
| ADM04 | REFINE — CRUD/filter/page có sẵn | ADM-I03/I04 | Chuẩn hóa controls/feedback, direct create CTA; giữ contract/confirm hiện tại | P2 | Thấp | AdminHackathons, HackathonForm, Filters, ListResults | Hồi quy filters/form/archive |
| ADM05 | DEFER — chưa có list/API | Chưa chốt nhu cầu và quyền dữ liệu | Chỉ IMPLEMENT sau duyệt read-only proposal §9; detail NOT REQUIRED ban đầu | P3 | Vừa | Avatar, Input, Button, Loading, ErrorMessage, EmptyState, auth middleware | Mở rộng truy cập danh sách tài khoản |
| ADM06 | REFINE — profile/security đã có | Stats lấn chức năng hồ sơ | Chuyển stats/quick actions về Dashboard; giữ profile summary cá nhân, editor, badge, Security | P2 | Thấp | ProfileHeader, ProfileFields, PrivacyForm, AccountSecurity | Overview rỗng nếu chỉ bỏ component mà không thay nội dung |
| ADM07 | REFINE — design system có sẵn | Chưa browser acceptance | Polish chỉ các trang thay đổi, kiểm mobile/keyboard/feedback | P2 | Thấp–vừa | Button, Input, shared states, profile styles | Shared CSS gây hồi quy User |
| ADM08 | KEEP + targeted verification | Chưa bằng chứng runtime mới | Giữ middleware/policy; kiểm route/API mới và regression trực tiếp | P1 | Vừa | ProtectedRoute, OnboardingGuard, authenticate, requireAdmin, teamAccess | Nhầm hide nav thành RBAC; DTO lộ dữ liệu |

## 7. Reusable Components

- Shell: MainLayout, Navbar (cùng links cho rail/mobile), AccountDropdown, Avatar, ProfileHeader/badge.
- Dashboard: AdminProfileOverview fetch/cancel/session lifecycle, exports AdminStatistics và AdminQuickActions; `api/admin.js`. Giữ no-store, lỗi thật/retry, zero thật và giải thích số liệu. Chỉ điều chỉnh vị trí/bố cục/labels cần thiết.
- Hackathons: AdminHackathons, useHackathons, Filters, ListResults, HackathonForm và `api/hackathons.js`; không tạo bản sao CRUD.
- Forms/states: Button/buttonClassName, Input, Loading, ErrorMessage, EmptyState; ProfileFields, PrivacyForm và AccountSecurity giữ hành vi hiện có.
- Backend: authenticate/requireAdmin/onboarding, error handler, validators; không tái sử dụng public profile endpoint để bypass privacy.

## 8. Implementation Roadmap — đề xuất, chưa được phép bắt đầu

### Phase A — Layout, Navigation & Dashboard

- Objective/scope: shell hiện có, Admin links và default redirect, dashboard aggregate, direct create CTA. Bỏ recent trong vòng đầu; không đổi User Dashboard.
- Files/modules dự kiến: Navbar, AuthForm/authValidation, App.jsx (thông báo trước sửa file chung), trang AdminDashboard mới, AdminProfileOverview/QuickActions; AdminHackathons nếu hỗ trợ `create=true`.
- API/DB impact: dùng statistics và list/CRUD hiện tại; không schema/API change.
- Security: giữ onboarding, safe deep links, Admin FE guard, server middleware và session cancellation.
- Acceptance: Admin login thường vào dashboard; deep link hợp lệ giữ nguyên, User default không đổi; desktop/mobile Admin menu đúng; 4 totals và visibility counts đúng nghĩa, loading/error/retry/zero đầy đủ; Create mở form thật, không giả dữ liệu.
- Targeted verification: redirect/role/session tests của auth/profile/product bị ảnh hưởng; dashboard component states; smoke Admin/User navigation và create-entry, frontend build. Khi nghiệm thu counts phải đối chiếu DB test được xác nhận; không coi mock là DB accuracy proof.

### Phase B — Hackathon UX & optional User list

- Objective/scope: polish feedback/controls và giữ CRUD hiện tại; ADM05 chỉ mở nếu được duyệt, có thể bỏ hoàn toàn khỏi vòng này.
- Files/modules: AdminHackathons và components trực tiếp; nếu duyệt ADM05 thêm AdminUsers page, API client và backend router/controller riêng, mount trong app.js (thông báo trước), API_SPEC cập nhật contract đã duyệt.
- API/DB: Hackathon không đổi; User list là API mới đọc User model, không schema change, không thêm dependency.
- Security: DTO allowlist và admin authorization trước query; bounded pagination/search; không account write actions.
- Acceptance: create/edit/archive/search/filter/page giữ hành vi, confirmation đúng, success/error rõ; optional list chỉ có trường đã duyệt, loading/empty/error/retry và pagination, User/anonymous không truy cập được.
- Targeted verification: hackathon module tests cho phần đổi; optional list HTTP authorization/input/DTO tests + DB integration trên test DB cho projection/search/pagination, frontend build và browser smoke. Không chạy toàn hệ thống.

### Phase C — Profile Refinement & UI Polish

- Có thể gộp vào A để tránh tạm thời thiếu Profile overview. Chỉ chuyển stats sau khi dashboard hoạt động; profile overview thay bằng summary identity/personal information sẵn có.
- Files/modules: Profile.jsx, AdminProfileOverview, ProfileUI/shared styles chỉ khi cần; không sửa auth/security internals.
- API/DB: không thay đổi. Security: giữ privacy, revision/conflict và session safeguards; không test email bằng mail thật trong scope này.
- Acceptance: identity/avatar/Admin badge/editor/privacy và Security entry giữ nguyên, không duplicate system panels; User profile không đổi; mobile 360px/desktop, keyboard focus, labels/error announcements rõ, reduced-motion được tôn trọng.
- Targeted verification: profile role/editor/privacy tests trực tiếp bị ảnh hưởng, browser profile/security navigation smoke (không submit security action), frontend build nếu code đổi.

### Phase Final — Targeted RBAC, Integration & Acceptance

- Objective/scope: xác nhận thay đổi Admin đã duyệt; không tự mở AUTH/Profile Final hoặc đóng MVP gates cũ.
- Files/modules: test/acceptance evidence của các module đã đổi, PROGRESS; không dự kiến API/schema change.
- Security/acceptance: anonymous401/User403/Admin200 với statistics/optional users và Hackathon write; request invalid400, DTO đúng, no-store; stale/revoked sessions không hiện dữ liệu cũ; Admin ngoài đội không được đọc Team/Task, public profile vẫn theo privacy. Menu ẩn không đổi quyền direct routes.
- Verification: HTTP auth thật và DB test integration với bộ dữ liệu được xác nhận; counts/search/page/archive persistence; browser smoke Admin login/dashboard/create-edit-archive/profile/security/logout và User navigation bị ảnh hưởng; frontend build và required checks của phạm vi được duyệt. Dùng evidence PASS cũ nếu điều kiện/mã liên quan không đổi; full regression chỉ khi có yêu cầu hoặc phạm vi tác động chứng minh cần. Không production DB/mail/deploy nếu chưa có yêu cầu riêng.

## 9. Risks & Security Considerations

Đề xuất ADM05 nếu cần: `GET /api/admin/users?q=&page=1&limit=12` (chưa là contract). Response theo envelope `{data:{items,total,page,limit}}`, item allowlist `_id,name,role,createdAt,avatarColor` (avatarColor ánh xạ `profile.avatarColor`, Avatar initials; không upload ảnh). Sort createdAt DESC/_id DESC ổn định. Đề xuất q tìm name, trim/max100/escape regex; page số nguyên dương, limit1–50 và offset safe integer; reject query lạ/array/object/body. Email mặc định KHÔNG trả và KHÔNG search; chỉ thêm nếu có nhu cầu quản trị rõ được duyệt. Không detail riêng trong MVP.

Middleware no-store → authenticate → onboarding → requireAdmin trước mọi read/count; projection DB và response DTO allowlist riêng, không serialize User document. Không passwordHash/reset tokens/email-change state/authVersion/rate-limit/login records/security metadata hoặc profile riêng tư. Response lỗi sanitized, không log token/PII. Có thể dùng các pattern pagination/validator hiện hữu, không ép abstraction chung mới. Danh sách tài khoản vẫn là quyền mới dù read-only; count API hiện tại không cấp quyền này. Chốt danh sách gồm cả Admin hay chỉ role=user trước triển khai; khuyến nghị gồm hai role và hiển thị rõ role, không cho chỉnh sửa.

Counts là các query độc lập, không snapshot nhất quán tuyệt đối. Legacy archived thiếu field có thể thuộc total nhưng không thuộc visible/archived; giữ semantics API đã ghi trong API_SPEC, không tự migrate. UI phải giữ giải thích. Review không phát hiện blocker bắt buộc thay auth/schema; không phải chứng nhận không có lỗ hổng.

## 10. Decisions Requiring Approval

| Mã | Quyết định cần chốt trước implementation | Khuyến nghị |
| --- | --- | --- |
| ADM-Q01 | Mở Phase A và menu/landing Admin `/admin/dashboard`, giữ direct-route policies cũ | Duyệt A; reuse MainLayout, không layout mới |
| ADM-Q02 | Định nghĩa status overview và recent | Dùng visible/archived; DEFER recent để giữ API. Nếu recent bắt buộc, duyệt createdAt sort contract riêng trước code |
| ADM-Q03 | Có cần danh sách User và quyền dữ liệu hay không | DEFER; nếu duyệt, chốt DTO, q/name, no email, cả User/Admin và pagination như §9; không detail/write actions |
| ADM-Q04 | Chuyển stats/quick action khỏi Profile và gộp profile polish vào A | Duyệt chuyển, giữ overview identity/personal summary cùng editor/security hiện tại |
| ADM-Q05 | Phạm vi nghiệm thu và môi trường test | Xác nhận local non-production test DB + Admin/User fixtures trước runtime/DB acceptance; giữ các gates pending cũ |

Dừng tại review. Các đề xuất route/query/API ở trên không phải thay đổi hợp đồng đã áp dụng hoặc sự cho phép tự mở Phase tiếp theo.
