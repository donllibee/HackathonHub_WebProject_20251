# HackathonHub_WebProject_20251
A web platform for discovering hackathons, tracking registrations, managing teams and organizing project tasks.

Ứng dụng Web hỗ trợ sinh viên khám phá Hackathon, tự theo dõi đăng ký và quản lý công việc đội thi. Bài tập lớn môn Công nghệ Web và dịch vụ trực tuyến, nhóm 4 sinh viên Đại học Bách khoa Hà Nội.

## Trạng thái

**Phase 3 đã triển khai và kiểm thử kỹ thuật trên feature/hackathons, chờ người dùng nghiệm thu.** Có danh sách/tìm kiếm/lọc/phân trang, chi tiết và Admin thêm/sửa/lưu trữ. 26 local tests, 53 HTTP/Atlas checks, 25 Auth regression checks, browser và build đạt. Xem [báo cáo Phase 3](docs/PHASE_3_TEST_REPORT.md). Không tự chuyển Phase 4 hoặc commit/push/deploy. Phase 2 đã được người dùng nghiệm thu; [báo cáo Phase 2](docs/PHASE_2_TEST_REPORT.md).

Hackathon: `/` (Public), `/hackathons/:id` (Public), `/admin/hackathons` (Admin). Backend có sáu endpoint theo [API_SPEC](docs/API_SPEC.md). Chạy từ backend: `npm.cmd run seed:hackathons` tạo tối đa 10 cuộc thi minh họa (có hết hạn) trong DB cấu hình cục bộ; chạy lại bỏ qua sourceUrl đã có, không ghi đè/khôi phục record. URL example.org chỉ minh họa, không phải sự kiện thật. Không seed tài khoản/mật khẩu demo vào Git.

Kiểm tra Phase 3: `npm.cmd test` và `npm.cmd run test:hackathons` ở backend, `npm.cmd run build` ở frontend. Integration dùng database riêng `hackathonhub_auth_test` đã dùng Phase 2, cần readWrite; script tạo fixtures riêng và chỉ cleanup ID tự tạo, không drop DB. Hướng dẫn nghiệm thu UI và giới hạn ở báo cáo Phase 3. Các đoạn Foundation bên dưới mô tả lịch sử Phase 1; Auth/Hackathon hiện đã có, Team/Task/Registration/Dashboard vẫn placeholder.

Auth: `/register`, `/login`, `/profile`; đăng ký tạo User, đăng nhập lưu token trong sessionStorage của tab, reload khôi phục qua `/api/auth/me`; logout xóa token. JWT HS256 hết hạn sau 2 giờ; logout không thu hồi token đã cấp. Backend luôn quyết định quyền bằng role hiện tại trong DB, Admin không mặc nhiên có quyền đội.

Backend đã cài bcrypt 6.0.0 và jsonwebtoken 9.0.3. Điền JWT_SECRET ngẫu nhiên ≥32 byte vào backend/.env (máy hiện tại đã tạo cục bộ nếu trước đó trống); không chia sẻ secret. `npm.cmd run seed:admin` cần ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD trong .env cục bộ, chỉ tạo Admin mới, từ chối email đã có. Không tự động chạy seed và không có endpoint tự nâng quyền.

Kiểm tra Auth: từ backend chạy `npm.cmd test` (không cần DB) và `npm.cmd run test:auth` (Atlas, cần quyền database test riêng). Integration dùng email ngẫu nhiên, chỉ cleanup user do test tạo, không drop DB. Sau khi có quyền test DB, chạy lại integration trước khi nghiệm thu. Không gửi password/URI/token trong báo lỗi.

**Phase 0 hoàn thành. Phase 1 đã hoàn tất triển khai, kiểm thử kỹ thuật và được người dùng nghiệm thu thành công.** Frontend gọi Health API thành công với MongoDB Atlas thật; đã kiểm tra loading/success/error, mobile, CORS, clean install, build và lỗi DB. Chưa Auth/API nghiệp vụ hoặc deploy. Xem [tiến độ](docs/PROGRESS.md), [kết quả kiểm thử Phase 1](docs/PHASE_1_TEST_REPORT.md) và [hướng dẫn Atlas](docs/ATLAS_SETUP.md).

Nguồn yêu cầu: [PDF v1.0, 13 trang](HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf). PDF là baseline project theo yêu cầu người dùng, chưa phải rubric chính thức của giảng viên. Hai tài liệu được PDF dẫn chiếu chưa được cung cấp. Hậu tố 20251/20261 cần xác nhận; giữ tên repository hiện tại.

## Tài liệu

- [Quy tắc Codex](AGENTS.md)
- [Yêu cầu và phạm vi MVP](docs/PROJECT_SPEC.md)
- [Kiến trúc](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [API contract và phân quyền](docs/API_SPEC.md)
- [Kế hoạch Phase và nghiệm thu](docs/IMPLEMENTATION_PLAN.md)
- [Phân công và lộ trình 4 tuần](docs/TEAM_ASSIGNMENT.md)
- [Tiến độ, quyết định và vấn đề](docs/PROGRESS.md)
- [Chuẩn bị deployment Vercel / Render / Atlas](docs/DEPLOYMENT_GUIDE.md)

## Phạm vi và stack

MVP: Auth/Profile, Hackathon Discovery/Admin, Registration thủ công, Team, Task Kanban và Dashboard. Admin không mặc nhiên có quyền đội. Ngoài MVP tối đa một mở rộng sau nghiệm thu; không chat/AI/đăng ký tự động website ngoài/microservices.

Frontend React + JavaScript/Vite/Tailwind/React Router/Axios; backend Node.js/Express/Mongoose/dotenv/cors, CommonJS; MongoDB Atlas theo lựa chọn người dùng. bcrypt/jsonwebtoken chỉ dành cho Phase 2. npm và GitHub; hosting chưa chốt.

| Công cụ/package | Phiên bản đã chốt |
| --- | --- |
| Node.js / npm | 24.24.0 / 11.21.3 |
| React / React DOM | 19.3.1 |
| Vite / plugin-react | 8.4.3 / 6.3.1 |
| Tailwind CSS / plugin Vite | 4.3.5 |
| React Router DOM / Axios | 7.18.7 / 1.22.0 |
| Express / Mongoose | 5.3.0 / 9.13.5 |
| dotenv / cors / nodemon | 18.0.10 / 2.8.6 / 3.1.11 |

Hai manifest pin phiên bản trực tiếp và có package-lock.json. Backend CommonJS; frontend ESM. Tailwind 4 dùng @tailwindcss/vite và `@import "tailwindcss"`, không cần cấu hình Tailwind 3.

## Cấu trúc

```text
HackathonHub_WebProject_20251/
├── AGENTS.md
├── README.md
├── HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf
├── .gitignore
├── .node-version
├── docs/
│   ├── PROJECT_SPEC.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_SPEC.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── TEAM_ASSIGNMENT.md
│   └── PROGRESS.md
│   # Hướng dẫn bổ sung: ATLAS_SETUP.md, PHASE_1_TEST_REPORT.md
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── styles.css
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       ├── features/{hackathons,teams,tasks,registrations,dashboard}/
│       ├── api/
│       └── context/
└── backend/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── test/foundation.test.js
    ├── scripts/check-atlas.js
    └── src/
        ├── app.js
        ├── server.js
        ├── config/
        ├── models/
        ├── middleware/
        ├── routes/
        ├── controllers/
        └── utils/
```

## Chạy Foundation ở local

Yêu cầu Node/npm theo bảng trên. Máy khởi tạo đã cài Node portable tại `%LOCALAPPDATA%\Programs\HackathonHub\node-v24.24.0-win-x64` và thêm vào PATH người dùng. Đóng mở lại toàn bộ VS Code/terminal nếu terminal cũ chưa nhận PATH. Dùng `npm.cmd` trên PowerShell để tránh vấn đề execution policy của npm.ps1; không cần đổi policy.

Sau khi clone, chạy tại thư mục repo (máy khởi tạo hiện đã cài dependencies):

```powershell
node --version
npm.cmd --version
cd backend
npm.cmd ci
cd ../frontend
npm.cmd ci
```

Nếu `.env` chưa tồn tại, copy từng `.env.example` thành `.env` trong cùng thư mục; không ghi đè `.env` đã có. Máy khởi tạo đã có cấu hình Atlas cục bộ do người dùng tự điền, không có trong Git. Máy clone khác cần tự điền theo [ATLAS_SETUP](docs/ATLAS_SETUP.md). Phase 1 không yêu cầu JWT_SECRET.

Hai terminal từ thư mục repo:

```powershell
# Terminal backend: chỉ khởi động được khi Atlas URI đúng và kết nối thành công
cd backend
npm.cmd run dev
```

```powershell
# Terminal frontend
cd frontend
npm.cmd run dev
```

Mở http://localhost:5173 và bấm **Kiểm tra kết nối**. Backend mặc định :5000; `/api/health` chỉ trả 200 `{"status":"ok"}` khi Mongoose đang connected; mất kết nối trả 503 `{message:...}`. Thiếu/sai cấu hình hoặc kết nối DB thất bại thì không mở cổng. serverSelectionTimeoutMS=5000 giới hạn chọn server; phân giải DNS/SRV có thể mất thêm thời gian. Không log URI/secret. Frontend kết nối thất bại trước khi Atlas sẵn sàng là hành vi đúng, không có server giả.

VITE_API_URL công khai, không chứa secret. CLIENT_ORIGIN là origin chính xác, không dấu `/` cuối; mặc định http://localhost:5173. Không dùng 127.0.0.1 thay localhost mà chưa đổi origin tương ứng. Sau sửa env, khởi động lại tiến trình liên quan. Frontend strictPort để tránh tự đổi cổng gây sai CORS. Routes nghiệp vụ chỉ là placeholder, không được bảo vệ Auth ở Phase 1 và không có dữ liệu nghiệp vụ.

```powershell
# Kiểm thử không cần Atlas URI, từ backend
npm.cmd test
# Integration test thật, chỉ ping, HTTP health và ngắt connection riêng của test
npm.cmd run test:atlas
# Build và preview, từ frontend
npm.cmd run build
npm.cmd run preview
```

Preview chạy http://localhost:4173. Nếu muốn gọi backend từ preview, tạm đổi CLIENT_ORIGIN thành http://localhost:4173 và restart backend; trả lại :5173 khi dùng dev. Backend production command là `npm.cmd start`, chưa deploy. DevTools Network dùng để kiểm tra URL/status/JSON; T01-T08 nghiệp vụ chưa chạy.

Nghiệm thu hiện tại: npm ci cả hai thư mục giữ nguyên lockfile/.env; 15/15 backend tests đạt; test:atlas đạt ping thật, health 200/CORS và 503 sau ngắt connection riêng. Browser kiểm tra desktop, mobile 400px, loading trên 3G, Offline báo lỗi và phục hồi về success; route /teams refresh đúng. Dev/preview HTTP fallback và assets production đạt. DevTools có runtime.lastError liên quan browser extension/profile và lỗi mạng chủ động tạo khi Offline; không dùng chúng để tuyên bố console tuyệt đối không lỗi. Không có blocker Foundation còn mở. Người dùng đã xác nhận nghiệm thu Phase 1; chỉ bắt đầu Phase 2 khi có yêu cầu mới.

## Nhóm, kiểm thử và bàn giao

Tên thành viên chưa cung cấp. TV1 UI/Hackathon/Admin; TV2 nền tảng/DB/Auth; TV3 Team/Task; TV4 Registration/Dashboard/tích hợp/deploy. Mỗi người làm cả FE/BE và test/tài liệu module mình.

Kế hoạch các Phase/test/gate ở IMPLEMENTATION_PLAN; bằng chứng tại PROGRESS và PHASE_1_TEST_REPORT. T01-T08 nghiệp vụ chưa chạy. Không tự commit/push/deploy. Demo URL chưa có; tài khoản demo sẽ cung cấp riêng qua kênh phù hợp, không ghi mật khẩu vào repo.
