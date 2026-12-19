# Báo cáo bài tập lớn — HackathonHub

Ngày: 2026-12-16. **Bản nháp kỹ thuật**, chưa đối chiếu rubric của giảng viên: rubric, deadline và cách trình bày chính thức chưa được cung cấp (Q03). Nội dung dưới đây lấy từ mã nguồn, API/DB contract và các báo cáo kiểm thử trong repo; không tự thêm số liệu chưa đo.

## 1. Tổng quan

HackathonHub là website giúp sinh viên tìm cuộc thi hackathon, lưu cuộc thi quan tâm, lập đội thi và quản lý công việc nhóm. Đăng ký dự thi thật vẫn thực hiện tại website của ban tổ chức; hệ thống chỉ ghi nhận trạng thái tự khai báo.

| Hạng mục | Lựa chọn |
| --- | --- |
| Kiến trúc | Một repo, một backend Express, một database MongoDB; frontend SPA |
| Frontend | React 19.3.1, Vite 8.4.3, Tailwind 4.3.5, React Router, Axios |
| Backend | Node 24.24.0, Express 5.3.0, Mongoose 9.13.5, bcrypt, jsonwebtoken, cors |
| Database | MongoDB Atlas (production) / MongoDB local khi phát triển; cần replica set cho transaction |
| Hosting | Frontend Vercel, backend Render, DB Atlas |
| Xác thực | JWT HS256 (2h) lưu sessionStorage, bcrypt 12 rounds |

## 2. Chức năng theo vai trò

| Vai trò | Chức năng |
| --- | --- |
| Khách (chưa đăng nhập) | Xem danh sách/tìm kiếm/lọc/phân trang hackathon, xem chi tiết, mở link đăng ký chính thức; bị chuyển tới đăng nhập khi cần lưu |
| Thành viên | Đăng ký/đăng nhập, cập nhật hồ sơ; lưu cuộc thi và tự khai báo trạng thái; tạo đội, tham gia đội có sẵn, xem tiến độ; tạo đội/Lưu; xem Task được giao và đổi trạng thái Task của mình; Dashboard tổng hợp |
| Trưởng nhóm | Tạo/sửa/xóa Task, giao Task cho thành viên, thêm/xóa thành viên, đổi trạng thái mọi Task của đội; không có quyền đội với tư cách Admin |
| Admin | CRUD hackathon và lưu trữ mềm; không tự có quyền trong đội thi |

Giới hạn MVP (giữ theo contract): không chat/AI, không quên mật khẩu, không chuyển trưởng nhóm hay xóa đội, không phục hồi hackathon đã lưu trữ, không tự động đăng ký ở website ban tổ chức.

## 3. Kiến trúc

```mermaid
flowchart TD
    B["Browser: React SPA (Vite, Tailwind)"] -->|"HTTPS REST JSON; Axios + Bearer JWT"| A["Express /api"]
    A --> M["Middleware: authenticate, requireAdmin, teamAccess, validation, error"]
    M --> C["Controllers theo module"]
    C --> O["Mongoose models"]
    O --> D[("MongoDB: users, hackathons, teams, tasks, registrations")]
```

- `server.js` chỉ `listen` sau khi kết nối DB và index sẵn sàng; `/api/health` trả 503 khi DB ngắt.
- Router tách theo module (`auth`, `hackathons`, `teams` + `tasks`, `registrations`, `schedule`, `dashboard`).
- Frontend gọi API qua một Axios client (baseURL, token, xử lý 401); route bảo vệ bằng `ProtectedRoute`, quyền thật luôn kiểm ở backend.

## 4. Cơ sở dữ liệu

Năm collection, chi tiết trường/ràng buộc tại [DATABASE](DATABASE.md):

```mermaid
erDiagram
    USERS ||--o{ REGISTRATIONS : "userId"
    HACKATHONS ||--o{ REGISTRATIONS : "hackathonId"
    USERS }o--o{ TEAMS : "memberIds"
    HACKATHONS ||--o{ TEAMS : "hackathonId"
    TEAMS ||--o{ TASKS : "teamId"
    USERS ||--o{ TASKS : "assigneeId"
```

Điểm thiết kế đáng nêu khi bảo vệ:

- **Unique index** `users(email)` và `registrations(userId,hackathonId)`; index multikey `teams(hackathonId,memberIds)` bảo đảm một người chỉ thuộc một đội trong một cuộc thi (409 khi trùng).
- **Transaction + version Team** serialize thay đổi thành viên/Task, tránh race khi hai người thao tác cùng đội; cần replica set.
- **Xóa mềm** hackathon (`archived`) để không mất registration/đội cũ; không xóa đội/tài khoản.
- Ngày lưu ISO 8601 UTC, hiển thị theo giờ địa phương `vi-VN`.

## 5. API

27 endpoint (26 nghiệp vụ + health), chi tiết tại [API_SPEC](API_SPEC.md):

| Nhóm | Endpoint chính |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PATCH /api/auth/me` |
| Hackathon | `GET /api/hackathons`, `GET /api/hackathons/:id`; Admin: `GET /api/admin/hackathons`, `POST /api/hackathons`, `PATCH /api/hackathons/:id`, `DELETE /api/hackathons/:id` |
| Team | `GET/POST /api/teams`, `GET /api/teams/:id`, `POST /api/teams/:id/members`, `DELETE /api/teams/:id/members/:userId` |
| Task | `GET/POST /api/teams/:id/tasks`, `PATCH /api/teams/:id/tasks/:taskId`, `PATCH .../status`, `DELETE .../:taskId` |
| Registration | `GET/POST /api/registrations`, `PATCH/DELETE /api/registrations/:id` |
| Schedule | `GET /api/schedule` (lịch các cuộc thi đang theo dõi) |
| Dashboard | `GET /api/dashboard` |
| Health | `GET /api/health` (ngoại lệ envelope) |

Quy ước: prefix `/api`, thành công `{data: ...}`, lỗi `{message: ...}`, ID ObjectId dạng chuỗi, DELETE thành công `200 {data:null}`.

## 6. Bảo mật đã triển khai

- Validate input và whitelist trường cập nhật; escape regex khi tìm kiếm; duplicate key trả 409.
- Quyền quyết định ở backend: kiểm ownership/membership từng tài nguyên; Admin không mặc nhiên có quyền đội; không tin `userId`/`leaderId`/`role` từ body.
- bcrypt 12 rounds (tối thiểu 8 ký tự, ≤72 byte); JWT có hạn, không log token/secret; `.env` ngoài Git; `VITE_*` được coi là công khai.
- Không render HTML không tin cậy; link ngoài mở tab mới với `rel="noopener noreferrer"`; CORS chỉ origin cấu hình; JSON limit 100kb.

## 7. Phân công

Theo [TEAM_ASSIGNMENT](TEAM_ASSIGNMENT.md), bốn thành viên TV1–TV4 (tên thật chưa được cung cấp):

| Thành viên | Module chính |
| --- | --- |
| TV1 | Frontend shell/layout, Hackathon discovery + Admin CRUD, seed dữ liệu mẫu |
| TV2 | Backend nền tảng/DB, Auth + middleware, Axios/AuthContext, bảo mật |
| TV3 | Team và Task (API/UI), quyền Leader–assignee, Kanban, tiến độ/quá hạn |
| TV4 | Registration/Dashboard, tích hợp, E2E, deploy, README/báo cáo |

## 8. Kết quả kiểm thử

Tổng hợp theo báo cáo từng Phase, giữ nguyên thời điểm và giới hạn của mỗi lượt:

| ID | Kết quả | Bằng chứng |
| --- | --- | --- |
| T01/T02 Discovery, Admin | PASS kỹ thuật | [Phase 3](PHASE_3_TEST_REPORT.md) — 53 HTTP/Atlas checks + browser |
| T03 Auth | PASS kỹ thuật | [Phase 2](PHASE_2_TEST_REPORT.md) — 25 integration checks + browser |
| T04/T07 Registration, Dashboard | PASS kỹ thuật | [Phase 5](PHASE_5_TEST_REPORT.md) — 55 checks + browser |
| T05/T06 Team, Task | PASS kỹ thuật | [PROGRESS](PROGRESS.md) checkpoint Phase 4 — 47 checks + 2 race |
| Tích hợp liên module | PASS kỹ thuật | [6A](PHASE_6A_TEST_REPORT.md) — 49 checks + browser hai tài khoản |
| Build/deploy cấu hình | PASS kỹ thuật | [6B](PHASE_6B_TEST_REPORT.md) — 17 Foundation tests + production build |
| T08 online | Một phần | [6E](PHASE_6E_LIVE_VERIFICATION.md) — HTTPS/health/CORS/SPA/console PASS; deployed commit và Q14 còn mở |
| Gói U01–U04 + F01 | PASS trên production build + DB thật | [PROGRESS](PROGRESS.md) checkpoint hiện tại |

## 9. Giới hạn và việc còn lại

- Deployed commit và phiên bản Node/npm thực tế trên Vercel/Render chưa xác minh được (thiếu quyền hosting) — Q14.
- DB production đang rỗng; smoke đầy đủ chạy trên DB local replica set riêng.
- Chưa đo contrast tỉ lệ chuẩn, zoom 200%, Safari/thiết bị thật.
- Chưa chốt rubric/deadline/hậu tố học kỳ và tên thành viên (Q01/Q03).
- Chưa thu thập bộ ảnh/log minh chứng chính thức và chưa duyệt nội dung slide.

## 10. Tài liệu tham khảo trong repo

[README](../README.md) · [PROJECT_SPEC](PROJECT_SPEC.md) · [ARCHITECTURE](ARCHITECTURE.md) · [DATABASE](DATABASE.md) · [API_SPEC](API_SPEC.md) · [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md) · [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md) · [HANDOVER](HANDOVER.md) · [SLIDES_DEMO](SLIDES_DEMO.md)
