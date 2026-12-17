# Kiến trúc hệ thống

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
| frontend/src/features | Component riêng hackathons/teams/tasks/registrations/dashboard |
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
