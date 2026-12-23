# API Catalog

54 HTTP method + route operations, gồm health; không cộng HEAD/OPTIONS tự sinh, alias hay internal services. Đối chiếu [app mount](../../backend/src/app.js) và toàn bộ [route modules](../../backend/src/routes/); task router mount `/teams/:id/tasks`, accountSecurity mount dưới `/auth`. Purpose/permission kế thừa review rồi kiểm tra route/middleware và handlers có thay đổi.

| API-ID | Method | Endpoint | Purpose | Authentication | Authorization | Related FR | Source Reference | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | POST | `/api/auth/forgot-password` | Yêu cầu reset | Public | N/A; quota/lock theo flow | FR-04 | [backend/src/routes/auth.routes.js](../../backend/src/routes/auth.routes.js) | VERIFIED (static) |
| API-02 | POST | `/api/auth/reset-password` | Consume reset | Public | N/A; quota/lock theo flow | FR-04 | [backend/src/routes/auth.routes.js](../../backend/src/routes/auth.routes.js) | VERIFIED (static) |
| API-03 | POST | `/api/auth/register` | Đăng ký | Public | N/A; quota/lock theo flow | FR-01 | [backend/src/routes/auth.routes.js](../../backend/src/routes/auth.routes.js) | VERIFIED (static) |
| API-04 | POST | `/api/auth/login` | Đăng nhập | Public | N/A; quota/lock theo flow | FR-02 | [backend/src/routes/auth.routes.js](../../backend/src/routes/auth.routes.js) | VERIFIED (static) |
| API-05 | GET | `/api/auth/me` | Đọc phiên | Bearer | Caller / token claim | FR-02, FR-20 | [backend/src/routes/auth.routes.js](../../backend/src/routes/auth.routes.js) | VERIFIED (static) |
| API-06 | PATCH | `/api/auth/me` | Sửa tên (compatibility) | Bearer | Caller / token claim | FR-02, FR-20 | [backend/src/routes/auth.routes.js](../../backend/src/routes/auth.routes.js) | VERIFIED (static) |
| API-07 | POST | `/api/auth/change-password` | Đổi mật khẩu | Bearer | Caller / token claim | FR-05 | [backend/src/routes/accountSecurity.routes.js](../../backend/src/routes/accountSecurity.routes.js) | VERIFIED (static) |
| API-08 | POST | `/api/auth/change-email` | Yêu cầu đổi email | Bearer | Caller / token claim | FR-06 | [backend/src/routes/accountSecurity.routes.js](../../backend/src/routes/accountSecurity.routes.js) | VERIFIED (static) |
| API-09 | POST | `/api/auth/verify-email-change` | Consume pending email | Public | N/A; quota/lock theo flow | FR-06 | [backend/src/routes/accountSecurity.routes.js](../../backend/src/routes/accountSecurity.routes.js) | VERIFIED (static) |
| API-10 | POST | `/api/auth/logout-all` | Thu hồi mọi phiên | Bearer | Caller / token claim | FR-03 | [backend/src/routes/accountSecurity.routes.js](../../backend/src/routes/accountSecurity.routes.js) | VERIFIED (static) |
| API-11 | GET | `/api/hackathons` | Danh sách | Public | Chưa archived | FR-08 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-12 | GET | `/api/hackathons/:id/public-teams` | Danh sách đội public; missing/archived H404; internal500 (CQ2 fixed GAP-17) | Public; optional Bearer | Public summaries; viewer context | FR-13 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-13 | GET | `/api/hackathons/:id` | Chi tiết | Public | Chưa archived | FR-09 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-14 | GET | `/api/admin/hackathons` | Danh sách admin | Bearer + onboarding | Admin | FR-25 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-15 | POST | `/api/hackathons` | Tạo cuộc thi | Bearer + onboarding | Admin | FR-25 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-16 | PATCH | `/api/hackathons/:id` | Sửa cuộc thi | Bearer + onboarding | Admin | FR-25 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-17 | DELETE | `/api/hackathons/:id` | Archive mềm | Bearer + onboarding | Admin | FR-25 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-18 | POST | `/api/hackathons/:id/restore` | Restore | Bearer + onboarding | Admin | FR-25 | [backend/src/routes/hackathon.routes.js](../../backend/src/routes/hackathon.routes.js) | VERIFIED (static) |
| API-19 | GET | `/api/teams` | Danh sách đội của caller | Bearer + onboarding | Caller membership | FR-12 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-20 | POST | `/api/teams` | Tạo đội | Bearer + onboarding | Caller; đã lưu/đăng ký H, unique membership | FR-12 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-21 | POST | `/api/teams/join` | Join bằng mã | Bearer + onboarding | Caller; private invite hợp lệ | FR-14 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-22 | POST | `/api/teams/:id/join-requests` | Tạo request | Bearer + onboarding | Caller đã onboarding; target Team public; chưa thuộc Team nào của H | FR-13 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-23 | GET | `/api/teams/:id` | Chi tiết đội | Bearer + onboarding | Membership | FR-12 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-24 | PATCH | `/api/teams/:id/visibility` | Đổi visibility | Bearer + onboarding | Member + Leader | FR-15 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-25 | GET | `/api/teams/:id/join-requests` | List request | Bearer + onboarding | Member + Leader | FR-13 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-26 | POST | `/api/teams/:id/join-requests/:requestId/review` | Review request | Bearer + onboarding | Member + Leader | FR-13 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-27 | GET | `/api/teams/:id/invite-code` | Trạng thái mã | Bearer + onboarding | Member + Leader | FR-14 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-28 | POST | `/api/teams/:id/invite-code` | Tạo mã mời | Bearer + onboarding | Member + Leader | FR-14 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-29 | DELETE | `/api/teams/:id/invite-code` | Thu hồi mã | Bearer + onboarding | Member + Leader | FR-14 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-30 | DELETE | `/api/teams/:id/members/:userId` | Loại thành viên | Bearer + onboarding | Member + Leader | FR-15 | [backend/src/routes/team.routes.js](../../backend/src/routes/team.routes.js) | VERIFIED (static) |
| API-31 | GET | `/api/teams/:id/tasks` | List Task | Bearer + onboarding | Member read | FR-16 | [backend/src/routes/task.routes.js](../../backend/src/routes/task.routes.js) | VERIFIED (static) |
| API-32 | POST | `/api/teams/:id/tasks` | Tạo Task | Bearer + onboarding | Member + Leader | FR-16 | [backend/src/routes/task.routes.js](../../backend/src/routes/task.routes.js) | VERIFIED (static) |
| API-33 | PATCH | `/api/teams/:id/tasks/:taskId/status` | Nhận việc/gửi duyệt | Bearer + onboarding | Member + assignee | FR-17 | [backend/src/routes/task.routes.js](../../backend/src/routes/task.routes.js) | VERIFIED (static) |
| API-34 | POST | `/api/teams/:id/tasks/:taskId/review` | Duyệt/từ chối | Bearer + onboarding | Member + Leader | FR-17 | [backend/src/routes/task.routes.js](../../backend/src/routes/task.routes.js) | VERIFIED (static) |
| API-35 | POST | `/api/teams/:id/tasks/:taskId/reopen` | Mở lại Task | Bearer + onboarding | Member + Leader | FR-17 | [backend/src/routes/task.routes.js](../../backend/src/routes/task.routes.js) | VERIFIED (static) |
| API-36 | PATCH | `/api/teams/:id/tasks/:taskId` | Sửa Task | Bearer + onboarding | Member + Leader | FR-16 | [backend/src/routes/task.routes.js](../../backend/src/routes/task.routes.js) | VERIFIED (static) |
| API-37 | DELETE | `/api/teams/:id/tasks/:taskId` | Xóa Task | Bearer + onboarding | Member + Leader | FR-16 | [backend/src/routes/task.routes.js](../../backend/src/routes/task.routes.js) | VERIFIED (static) |
| API-38 | GET | `/api/registrations` | Lượt lưu cá nhân | Bearer + onboarding | Owner | FR-11 | [backend/src/routes/registration.routes.js](../../backend/src/routes/registration.routes.js) | VERIFIED (static) |
| API-39 | POST | `/api/registrations` | Lưu cuộc thi | Bearer + onboarding | Owner | FR-10 | [backend/src/routes/registration.routes.js](../../backend/src/routes/registration.routes.js) | VERIFIED (static) |
| API-40 | PATCH | `/api/registrations/:id` | Đổi status | Bearer + onboarding | Owner | FR-11 | [backend/src/routes/registration.routes.js](../../backend/src/routes/registration.routes.js) | VERIFIED (static) |
| API-41 | DELETE | `/api/registrations/:id` | Bỏ lưu | Bearer + onboarding | Owner | FR-10 | [backend/src/routes/registration.routes.js](../../backend/src/routes/registration.routes.js) | VERIFIED (static) |
| API-42 | GET | `/api/profile/me` | Profile me | Bearer | Owner | FR-20 | [backend/src/routes/profile.routes.js](../../backend/src/routes/profile.routes.js) | VERIFIED (static) |
| API-43 | PATCH | `/api/profile/me` | Profile me | Bearer | Owner | FR-20 | [backend/src/routes/profile.routes.js](../../backend/src/routes/profile.routes.js) | VERIFIED (static) |
| API-44 | PATCH | `/api/profile/me/privacy` | Profile privacy | Bearer | Owner | FR-21 | [backend/src/routes/profile.routes.js](../../backend/src/routes/profile.routes.js) | VERIFIED (static) |
| API-45 | POST | `/api/profile/me/complete-onboarding` | Profile complete-onboarding | Bearer | Owner | FR-07 | [backend/src/routes/profile.routes.js](../../backend/src/routes/profile.routes.js) | VERIFIED (static) |
| API-46 | GET | `/api/profile/me/preview` | Profile preview | Bearer + onboarding | Owner | FR-21 | [backend/src/routes/profile.routes.js](../../backend/src/routes/profile.routes.js) | VERIFIED (static) |
| API-47 | GET | `/api/profile/me/activity` | Profile activity | Bearer + onboarding | Owner | FR-27 | [backend/src/routes/profile.routes.js](../../backend/src/routes/profile.routes.js) | VERIFIED (static) |
| API-48 | GET | `/api/users/:userId/profile` | Hồ sơ theo viewer | Bearer + onboarding | canView privacy + shared-team restrictions | FR-21 | [backend/src/routes/userProfile.routes.js](../../backend/src/routes/userProfile.routes.js) | VERIFIED (static) |
| API-49 | GET | `/api/my-tasks` | Aggregate MyTasks | Bearer + onboarding | Caller assignee + membership | FR-18 | [backend/src/routes/personalTasks.routes.js](../../backend/src/routes/personalTasks.routes.js) | VERIFIED (static) |
| API-50 | GET | `/api/schedule` | Registration calendar DTO | Bearer + onboarding | Owner | FR-19 | [backend/src/routes/schedule.routes.js](../../backend/src/routes/schedule.routes.js) | VERIFIED (static) |
| API-51 | GET | `/api/dashboard` | Thống kê cá nhân (API retained) | Bearer + onboarding | Owner | FR-22 | [backend/src/routes/dashboard.routes.js](../../backend/src/routes/dashboard.routes.js) | VERIFIED (static) |
| API-52 | GET | `/api/admin/users` | List user read-only | Bearer + onboarding | Admin | FR-24 | [backend/src/routes/adminUsers.routes.js](../../backend/src/routes/adminUsers.routes.js) | VERIFIED (static) |
| API-53 | GET | `/api/admin/statistics` | Counts hệ thống | Bearer + onboarding | Admin | FR-23 | [backend/src/routes/adminStatistics.routes.js](../../backend/src/routes/adminStatistics.routes.js) | VERIFIED (static) |
| API-54 | GET | `/api/health` | DB readiness | Public | N/A | N/A | [backend/src/app.js](../../backend/src/app.js) | VERIFIED (static) |

Quyền cuối cùng do backend quyết định: teamAccess xác định membership; teamMutation đọc lại trong transaction, Leader/assignee check ở controllers; Admin không bypass đội. Public-teams trả DTO giới hạn, optional auth sai/hết hạn fallback Guest. Preview là owner; không mô phỏng mọi viewer.

Validation/convention: whitelist body/query theo controller; ObjectId, text/enum/ISO date/range; regex search literal; unique conflict 409. GET thường200, create201, mutation200; DELETE200 `{data:null}`; JSON `{data:...}` / `{message:...}`, health200 `{status:"ok"}` hoặc503. Không khẳng định mọi API có đủ mọi error status; exhaustive errors/OpenAPI thuộc SP2.

Các nhóm cần giữ khi viết OpenAPI: Discovery/Admin page/limit và dates/URL; MyTasks q/status/teamId/deadline/dueFrom/dueTo/sort/page/limit, summary/asOf; Profile revision/privacy và activity kind/cursor; Registration saved/registered (legacy read normalization); Team visibility/invite/join requests; Task content PATCH tách status/review/reopen. Xem [contract hiện gần nhất](../../docs/final-review/06_API_AND_DATABASE_REFERENCE.md) để tránh chép lại hợp đồng cũ.

Drift đã xác định: API_SPEC phần lịch sử còn thêm member bằng email và bảng quyền Leader đổi status rộng hơn source; source hiện dùng invite/request + assignee workflow. Sau baseline review, POST /teams thêm điều kiện Registration, không thêm endpoint. UI activity/dashboard đã bỏ nhưng API vẫn dùng/giữ tương thích. Không cập nhật API_SPEC ở SP1, ghi GAP-02.

Internal services không tính vào54: sourceSync/hackathonSync scheduler, 13 source adapters và Brevo email adapter; không có endpoint trigger sync/migration. Chưa gọi API hoặc dịch vụ ngoài trong SP1.

## SP2 contract clarification — cùng baseline b35dc0e

SP2 đối chiếu lại router/controller/error handler, không đổi54 API-ID/route hoặc source: làm rõ quyền riêng create/list/review JoinRequest và read/write Task; public-teams missing/archived H throw404 nhưng global handler trả500 (GAP-17), chưa HTTP reproduction. Current chi tiết tại [API Design](../technical/API_DESIGN.md) và [OpenAPI](../technical/openapi.yaml). Giữ các ghi chú SP1 phía trên như lịch sử kiểm kê; không coi lỗi này đã sửa.

CQ2 follow-up (2026-12-23): API-12 now maps expected missing/archived404 at its route boundary; internal500/CORS403 and public/private visibility remain intact. HTTP/model-double and isolated MongoDB verification: [CQ2 report](../../docs/CQ2_IMPLEMENTATION_AND_CQ3_HANDOFF.md). SP1/SP2 statements above describe their historical snapshots.
