# Requirements Catalog

Baseline và trạng thái theo [README](../README.md). Các FR là nghiệp vụ đã có trong source; priority `Current scope` là phân loại kiểm kê, không tự gán rubric Must/Should mới. `VERIFIED (static)` chỉ xác nhận đường implementation tồn tại; acceptance criteria dưới đây cần runtime evidence riêng. NFR không được coi đạt chỉ vì có code.

| ID | Actor | Phạm vi |
| --- | --- | --- |
| TN-01 | Khách | Không đăng nhập; Discovery, Detail, xem đội public, Auth/recovery. |
| TN-02 | Người dùng | Tài khoản user/admin; workspace yêu cầu onboarding, profile/security cho phép xử lý trước onboarding. |
| TN-03 | Admin | User.role=admin; không có quyền đội nếu không là thành viên. |
| TN-04 | Team Leader | Team.leaderId; quan hệ theo từng đội, quản lý thành viên và review Task. |
| TN-05 | Team Member | Team.memberIds; truy cập dữ liệu đội đang thuộc. |
| TN-06 | Assignee | Task.assigneeId; nhận việc/gửi duyệt việc của mình. |
| TN-07 | Scheduler | Timer nội bộ backend, startup và mỗi 12 giờ; không phải User role. |
| TN-08 | External Services | Brevo gửi mail; 13 nguồn công khai cung cấp Hackathon; không phải tài khoản UI. |

| ID | Product Objective | Related FR |
| --- | --- | --- |
| MT-01 | Tập trung khám phá và theo dõi hackathon; đăng ký chính thức bên ngoài | FR-08, FR-09, FR-10, FR-11 |
| MT-02 | Phối hợp đội và công việc cá nhân | FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19 |
| MT-03 | Bảo vệ tài khoản/hồ sơ và duy trì danh mục | FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-26, FR-27 |

| ID | Module | Actor | Requirement | Priority | Acceptance Criteria | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FR-01 | Authentication | TN-01 | Đăng ký tài khoản | Current scope | Input hợp lệ tạo user; email trùng 409; không nhận role; password được hash. | VERIFIED (static) | [backend/src/controllers/auth.controller.js](../../backend/src/controllers/auth.controller.js) |
| FR-02 | Authentication | TN-01, TN-02 | Đăng nhập và khôi phục phiên | Current scope | Đúng mật khẩu trả token/user; sai hoặc khóa bị từ chối; /me kiểm tra phiên. | VERIFIED (static) | [backend/src/services/loginSecurity.js](../../backend/src/services/loginSecurity.js) |
| FR-03 | Account Security | TN-02 | Quản lý phiên và logout-all | Current scope | Logout local xóa sessionStorage; logout-all tăng authVersion để phiên cũ bị từ chối. | VERIFIED (static) | [frontend/src/context/AuthContext.jsx](../../frontend/src/context/AuthContext.jsx) |
| FR-04 | Account Security | TN-01 | Khôi phục mật khẩu qua email | Current scope | Forgot trả thông báo chung; reset token có hạn, dùng một lần; mật khẩu mới thu hồi phiên cũ. | VERIFIED (static) | [backend/src/controllers/recovery.controller.js](../../backend/src/controllers/recovery.controller.js) |
| FR-05 | Account Security | TN-02 | Đổi mật khẩu | Current scope | Kiểm tra currentPassword; từ chối dùng lại mật khẩu; cập nhật hash và version. | VERIFIED (static) | [backend/src/controllers/accountSecurity.controller.js](../../backend/src/controllers/accountSecurity.controller.js) |
| FR-06 | Account Security | TN-01, TN-02 | Đổi email và xác minh email mới | Current scope | Yêu cầu có mật khẩu hiện tại; verify pending token gắn tài khoản/version; unique email và thu hồi phiên. Không xác minh signup email. | VERIFIED (static) | [backend/src/controllers/accountSecurity.controller.js](../../backend/src/controllers/accountSecurity.controller.js) |
| FR-07 | Onboarding | TN-02 | Hoàn thiện hồ sơ bắt buộc | Current scope | Validate required profile; complete theo revision; guard giữ return context và chặn workspace khi incomplete. | VERIFIED (static) | [backend/src/controllers/onboarding.controller.js](../../backend/src/controllers/onboarding.controller.js) |
| FR-08 | Hackathon Discovery | TN-01, TN-02 | Tìm kiếm, lọc và phân trang cuộc thi | Current scope | Literal search/filter topic/format/openOnly; page/limit hợp lệ; chỉ cuộc thi chưa archived. | VERIFIED (static) | [backend/src/controllers/hackathon.controller.js](../../backend/src/controllers/hackathon.controller.js) |
| FR-09 | Hackathon Discovery | TN-01, TN-02 | Xem chi tiết và mở trang chính thức | Current scope | Archived/missing trả 404; hiển thị dates/link nguồn; đăng ký thật diễn ra ở website bên ngoài. | VERIFIED (static) | [frontend/src/pages/HackathonDetail.jsx](../../frontend/src/pages/HackathonDetail.jsx) |
| FR-10 | Saved Hackathons | TN-02 | Lưu và bỏ lưu cuộc thi | Current scope | Owner lấy từ phiên; một Registration cho cặp user/hackathon; duplicate 409; DELETE chỉ owner. | VERIFIED (static) | [backend/src/controllers/registration.controller.js](../../backend/src/controllers/registration.controller.js) |
| FR-11 | Registration Tracking | TN-02 | Theo dõi trạng thái tự khai báo | Current scope | Chỉ ghi saved/registered; legacy preparing đọc thành saved; tìm/lọc/sort/phân trang local và counts toàn dataset. | VERIFIED (static) | [frontend/src/pages/MyHackathons.jsx](../../frontend/src/pages/MyHackathons.jsx) |
| FR-12 | Team Workspace | TN-02, TN-04 | Tạo và xem đội của mình | Current scope | Tạo từ cuộc thi chưa archived đã lưu/đăng ký (legacy preparing tương thích); leader=caller; list/detail theo membership; mỗi cuộc thi tối đa một đội/người. | VERIFIED (static) | [backend/src/controllers/team.controller.js](../../backend/src/controllers/team.controller.js) |
| FR-13 | Team Workspace | TN-01, TN-02, TN-04 | Tìm đội public và xử lý yêu cầu tham gia | Current scope | Public summaries an toàn; user gửi request; Leader duyệt/từ chối; pending unique và approve atomically cập nhật membership. | VERIFIED (static) | [backend/src/controllers/team.controller.js](../../backend/src/controllers/team.controller.js) |
| FR-14 | Team Workspace | TN-02, TN-04 | Tham gia đội private bằng mã mời | Current scope | Leader tạo/xem trạng thái/thu hồi mã; mã 6 hex có hạn 10 phút; join kiểm tra mã/hạn/trùng. | VERIFIED (static) | [backend/src/controllers/team.controller.js](../../backend/src/controllers/team.controller.js) |
| FR-15 | Team Workspace | TN-04 | Quản lý visibility và thành viên | Current scope | Chỉ Leader đổi public/private hoặc loại thành viên; không loại Leader/người còn bất kỳ Task được giao. | VERIFIED (static) | [backend/src/controllers/team.controller.js](../../backend/src/controllers/team.controller.js) |
| FR-16 | Task Management | TN-04, TN-05 | Quản lý công việc và tiến độ đội | Current scope | Member đọc; Leader tạo/sửa/giao/xóa; assignee thuộc đội; PATCH nội dung không nhận status; progress done/total, rỗng=0. | VERIFIED (static) | [backend/src/controllers/task.controller.js](../../backend/src/controllers/task.controller.js) |
| FR-17 | Task Management | TN-04, TN-06 | Nhận việc, gửi duyệt và review | Current scope | Assignee todo→in_progress→in_review; Leader approve/reject có comment; done cần reopen trước giao lại; metadata review được lưu. | VERIFIED (static) | [backend/src/utils/taskWorkflow.js](../../backend/src/utils/taskWorkflow.js) |
| FR-18 | My Tasks | TN-06 | Quản lý việc được giao xuyên đội | Current scope | GET aggregate theo owner+membership; filter/search/sort/page/summary/asOf; thao tác workflow dùng nested Task API. | VERIFIED (static) | [backend/src/controllers/personalTasks.controller.js](../../backend/src/controllers/personalTasks.controller.js) |
| FR-19 | Calendar | TN-02 | Xem lịch deadline cá nhân | Current scope | Kết hợp Registration/Team/Task; chỉ registration_deadline và task_deadline; dedupe; Team-only không suy ra Registration; ngày/filter không fetch lại. | VERIFIED (static) | [frontend/src/features/schedule/loadCalendar.js](../../frontend/src/features/schedule/loadCalendar.js) |
| FR-20 | Profile | TN-02 | Xem và sửa hồ sơ cá nhân | Current scope | Owner DTO; whitelist profile/social/skills; revision CAS báo 409 khi stale; giữ dữ liệu độc lập. | VERIFIED (static) | [backend/src/controllers/profile.controller.js](../../backend/src/controllers/profile.controller.js) |
| FR-21 | Profile and Privacy | TN-02 | Đặt privacy, preview và xem hồ sơ theo quyền | Current scope | Visibility members/team_members/private; flags email/social/activity; server canView+DTO; Guest không xem public profile. | VERIFIED (static) | [backend/src/controllers/publicProfile.controller.js](../../backend/src/controllers/publicProfile.controller.js) |
| FR-22 | Profile | TN-02 | Xem thống kê cá nhân | Current scope | Dữ liệu Dashboard API phục vụ Profile; counts/progress/deadlines/recent theo caller, không có màn Dashboard riêng. | VERIFIED (static) | [backend/src/controllers/dashboard.controller.js](../../backend/src/controllers/dashboard.controller.js) |
| FR-23 | Administration | TN-03 | Xem thống kê hệ thống | Current scope | Counts users/hackathons visible-archived/teams/registrations/tasks; Registration count không là tham gia đã xác nhận. | VERIFIED (static) | [backend/src/controllers/adminStatistics.controller.js](../../backend/src/controllers/adminStatistics.controller.js) |
| FR-24 | Administration | TN-03 | Tra cứu tài khoản chỉ đọc | Current scope | Search name/email, role và pagination; projection an toàn; không có đổi role/xóa tài khoản. | VERIFIED (static) | [backend/src/controllers/adminUsers.controller.js](../../backend/src/controllers/adminUsers.controller.js) |
| FR-25 | Administration | TN-03 | Quản lý danh mục cuộc thi | Current scope | Create/edit validate URL/dates; archive mềm/restore; source/sourceId do hệ thống quản lý; API không nhận tùy ý. | VERIFIED (static) | [backend/src/controllers/hackathon.controller.js](../../backend/src/controllers/hackathon.controller.js) |
| FR-26 | External Integration | TN-07, TN-08 | Tự đồng bộ Hackathon từ 13 nguồn | Current scope | Startup/12h guard overlap trong process; isolate lỗi nguồn; validate/upsert/dedupe và giữ archived; không có API/UI sync. | VERIFIED (static) | [backend/src/services/sourceSync.js](../../backend/src/services/sourceSync.js) |
| FR-27 | Profile Activity API | TN-02 | Đọc hoạt động cá nhân qua API còn giữ | Current scope | Owner kind/cursor/limit; safe DTO, no-store; tab activity riêng đã bỏ, API vẫn tồn tại. | VERIFIED (static) | [backend/src/controllers/profileActivity.controller.js](../../backend/src/controllers/profileActivity.controller.js) |

| ID | Category | Requirement | Measurement Criteria | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| NFR-01 | Security | Bảo vệ xác thực, mật khẩu và quyền backend | JWT HS256 allowlist/2h/authVersion; bcrypt12; guest401, sai quyền403/hidden404. Cần current negative+DB/E2E. | PARTIAL | [backend/src/middleware/auth.js](../../backend/src/middleware/auth.js); [backend/src/utils/auth.js](../../backend/src/utils/auth.js) |
| NFR-02 | Privacy | Giảm dữ liệu hồ sơ/secret trong response | DTO allowlist + visibility/flags; đối chiếu ma trận actor hiện tại, không lộ hash/token. | PARTIAL | [backend/src/utils/profilePrivacy.js](../../backend/src/utils/profilePrivacy.js); [backend/src/models/User.js](../../backend/src/models/User.js) |
| NFR-03 | Data Integrity | Duy trì quan hệ, uniqueness và mutation consistency | Indexes source + transaction/CAS; actual indexes/races/migration chưa xác minh hiện tại; AUD-03/05 còn mở. | PARTIAL | [backend/src/utils/teamMutation.js](../../backend/src/utils/teamMutation.js); [backend/src/models/Team.js](../../backend/src/models/Team.js) |
| NFR-04 | Performance | Search/page và tải workspace đáp ứng | TBD ngưỡng latency/p95/dataset/concurrency; chưa benchmark. AUD-07 N+1 và AUD-08 snapshot cần kiểm tra. | UNKNOWN | [backend/src/controllers/registration.controller.js](../../backend/src/controllers/registration.controller.js); [frontend/src/features/schedule/loadCalendar.js](../../frontend/src/features/schedule/loadCalendar.js) |
| NFR-05 | Accessibility | Điều khiển bằng keyboard và semantic labels | Proposed Target: critical flows keyboard/focus/contrast theo tiêu chí nhóm chốt; chưa có đo WCAG đầy đủ. | PARTIAL | [frontend/src/components/Navbar.jsx](../../frontend/src/components/Navbar.jsx); [frontend/src/pages/Teams.jsx](../../frontend/src/pages/Teams.jsx) |
| NFR-06 | Responsive Design | Dùng được trên desktop/mobile | Proposed Target: các màn critical ở 360/390/768/1280px; evidence 6E là lịch sử, chưa kiểm hiện tại. | PARTIAL | [frontend/src/layouts/MainLayout.jsx](../../frontend/src/layouts/MainLayout.jsx); [frontend/src/pages/Schedule.jsx](../../frontend/src/pages/Schedule.jsx) |
| NFR-07 | Reliability | Startup/error và sync failures được kiểm soát | DB chưa ready health503; lỗi JSON sanitized; lỗi nguồn cô lập; cần staging/restart/cold-start evidence. | PARTIAL | [backend/src/app.js](../../backend/src/app.js); [backend/src/server.js](../../backend/src/server.js); [backend/src/services/sourceSync.js](../../backend/src/services/sourceSync.js) |
| NFR-08 | Maintainability | Monorepo/module và cấu hình có thể bàn giao | Một FE/BE; route/controller/model phân lớp; pinned manifests; tài liệu canonical còn drift AUD-11. | PARTIAL | [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md); [backend/package.json](../../backend/package.json); [frontend/package.json](../../frontend/package.json) |
| NFR-09 | Deployment | Có thể triển khai HTTPS FE/BE/Atlas và SPA refresh | Config repo VERIFIED; deployed commit/runtime/env presence/proxy hiện tại UNKNOWN; Q14/T08 và AUD-04. | PARTIAL | [render.yaml](../../render.yaml); [frontend/vercel.json](../../frontend/vercel.json); [docs/DEPLOYMENT_GUIDE.md](../../docs/DEPLOYMENT_GUIDE.md) |
| NFR-10 | Interoperability | API thống nhất và liên kết ngoài an toàn | /api; JSON data/message; IDs string, ISO UTC; DELETE200 data:null; health ngoại lệ; cần OpenAPI SP2. | PARTIAL | [docs/final-review/06_API_AND_DATABASE_REFERENCE.md](../../docs/final-review/06_API_AND_DATABASE_REFERENCE.md); [frontend/src/api/client.js](../../frontend/src/api/client.js) |

| ID | Name | Actors | Trigger | Outcome | Related FR |
| --- | --- | --- | --- | --- | --- |
| BP-01 | Tìm→xem→lưu→theo dõi | TN-01, TN-02 | Tìm cuộc thi | Lượt lưu và trạng thái cá nhân | FR-08, FR-09, FR-10, FR-11 |
| BP-02 | Đăng ký→onboarding | TN-01, TN-02 | Tạo tài khoản | Hồ sơ đủ để vào workspace | FR-01, FR-02, FR-07 |
| BP-03 | Khôi phục/bảo vệ tài khoản | TN-01, TN-02 | Quên/đổi mật khẩu, email hoặc thu hồi phiên | Credential/phiên cập nhật | FR-03, FR-04, FR-05, FR-06 |
| BP-04 | Tạo đội→mời/yêu cầu→duyệt | TN-02, TN-04, TN-05 | Chọn cuộc thi đã lưu/đăng ký | Membership hợp lệ | FR-12, FR-13, FR-14, FR-15 |
| BP-05 | Giao việc→nhận→gửi duyệt→review | TN-04, TN-06 | Leader tạo Task | Review/done hoặc trả về làm tiếp | FR-16, FR-17, FR-18 |
| BP-06 | Lập lịch cá nhân | TN-02 | Mở tháng/ngày | Deadline đã hợp nhất | FR-11, FR-18, FR-19 |
| BP-07 | Hồ sơ và privacy | TN-02 | Sửa hoặc xem hồ sơ | DTO theo quyền và revision | FR-20, FR-21, FR-22, FR-27 |
| BP-08 | Quản trị danh mục | TN-03 | Tìm/sửa/ẩn/khôi phục | Danh mục và counts cập nhật | FR-23, FR-24, FR-25 |
| BP-09 | Đồng bộ dữ liệu | TN-07, TN-08 | Startup/timer12h | Upsert dữ liệu hợp lệ, lỗi nguồn cô lập | FR-26 |

Ngoài scope hiện tại: chat/AI sản phẩm/OAuth/organizer portal/đăng ký tự động; không tạo FR từ đề xuất leave/transfer/archive Team chưa triển khai. AI Usage của nhóm thuộc hồ sơ SP4, độc lập với tính năng AI trong sản phẩm.
