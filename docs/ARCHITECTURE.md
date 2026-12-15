# Kiến trúc hệ thống

Nguồn: PDF trang 2-4, 6-11. Mô tả thiết kế đích; Phase 0 chưa có ứng dụng chạy được.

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

Backend dùng CommonJS. Phiên bản Node LTS/npm/Vite/Tailwind và các package chưa chốt (Q02). Không có dependencies hoặc lockfile ở Phase 0.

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

Sau khi chốt phiên bản ở Phase 1 mới cài, tạo lockfile và cấu hình Tailwind theo đúng phiên bản. Lần cài sau dùng npm ci ở từng thư mục. Backend đích: `dev = nodemon src/server.js`, `start = node src/server.js`; frontend đích có dev/build. Phase 0 chưa khai báo script thực thi để tránh hiểu nhầm skeleton chạy được.

Deploy chỉ ở Phase được yêu cầu: DB demo riêng/user giới hạn quyền/network theo host → backend npm ci/npm start và secrets → frontend npm ci/npm run build, publish dist, VITE_API_URL trước build và SPA fallback → CORS/seed/test HTTPS. Không chọn host hay deploy trong Phase 0.
