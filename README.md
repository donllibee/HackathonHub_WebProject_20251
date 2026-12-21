![HackathonHub — Connect. Build. Achieve.](branding/applications/github-readme-banner.png)

# HackathonHub_WebProject_20251
A web platform for discovering hackathons, tracking registrations, managing teams and organizing project tasks.

Ứng dụng Web hỗ trợ sinh viên khám phá Hackathon, tự theo dõi đăng ký và quản lý công việc đội thi. Bài tập lớn môn Công nghệ Web và dịch vụ trực tuyến, nhóm 4 sinh viên Đại học Bách khoa Hà Nội.

## Trạng thái và baseline MVP

**Đã dừng phát triển để bàn giao ngày 2026-12-16.** Người kế thừa bắt đầu tại [HANDOVER](docs/HANDOVER.md): setup máy mới, quyền truy cập, gate còn mở và cách tiếp tục với Codex. Product Enhancement vẫn do thành viên khác tiếp nhận; owner đã chọn gói U01–U04 + F01 và gói này đang ở PR #10 (`feature/enhancements-p1`), chưa chuyển Phase 7. HEAD khi bắt đầu bàn giao là `ef53c87`; phân biệt với baseline mã MVP bên dưới.

Ngày 2026-12-16, người dùng xác nhận đã triển khai và nghiệm thu website online:

- [Frontend Vercel](https://hackathon-hub-web-project-20251.vercel.app/)
- [Backend Render](https://hackathonhub-api.onrender.com), API prefix `/api`, health `/api/health`.
- Database MongoDB Atlas; deployment branch `main`.

URL do người dùng cung cấp, không kiểm thử online lại trong Phase 6D. Baseline mã nguồn trước Product Enhancement: main `743ec04` (đã merge 6A/6B), chưa xác nhận trùng deployed commit. Tổng hợp T01–T08 và giới hạn tại [PHASE_6C_TEST_REPORT](docs/PHASE_6C_TEST_REPORT.md). Q13 browser/console và Q14 Node/npm hosting còn thiếu xác nhận chi tiết.

MVP hiện có Auth/Profile, Discovery/Admin, Team/Task Kanban, Registration thủ công, Dashboard và lịch cuộc thi đã theo dõi. Public: `/`, `/hackathons/:id`, `/register`, `/login`. Sau đăng nhập: `/profile`, `/teams`, `/teams/:id`, `/teams/:id/board`, `/my-hackathons`, `/schedule`, `/dashboard`. Admin: `/admin/hackathons`. Backend kiểm tra quyền; Admin không mặc nhiên có quyền đội.

Backend tự động đồng bộ Hackathon công khai từ 13 nguồn khi khởi động và mỗi 12 giờ: Devpost, Major League Hacking, Devfolio, Hack Club, Unstop, DoraHacks, ETHGlobal, TAIKAI, HackQuest, All Hackathons, Eventbrite, Hack2skill và HackHQ. Mỗi nguồn có adapter riêng, giới hạn số trang/số bản ghi, lọc sự kiện còn hiệu lực; chống trùng theo `(source, sourceId)`/`sourceUrl` và chống trùng chéo theo tiêu đề chuẩn hóa + ngày gần nhau (cửa sổ 3 ngày); lỗi một nguồn không chặn nguồn khác và giữ nguyên dữ liệu cũ. Record đồng bộ dùng `sourceUrl` nguồn và xuất hiện ở danh sách/chi tiết/lịch hiện có; API create/PATCH không nhận `source`/`sourceId`.

JWT HS256 hết hạn sau 2 giờ, lưu sessionStorage của tab; reload khôi phục qua `/api/auth/me`; logout xóa token phía client, không thu hồi token đã cấp phía server. Đăng ký cuộc thi là theo dõi thủ công, người dùng đăng ký thật tại website ban tổ chức.

Nguồn yêu cầu: [PDF v1.0, 13 trang](HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf), baseline thiết kế theo yêu cầu người dùng, chưa phải rubric giảng viên. Hai tài liệu PDF dẫn chiếu chưa được cung cấp. Hậu tố 20251/20261 cần xác nhận; giữ tên repo hiện tại.

## Tài liệu

- [Technical Handover](docs/HANDOVER.md)
- [Kiểm chứng online Phase 6E](docs/PHASE_6E_LIVE_VERIFICATION.md)
- [Báo cáo BTL (bản nháp)](docs/BAO_CAO_BTL.md)
- [Slide và kịch bản demo](docs/SLIDES_DEMO.md)
- [Đề xuất Product Enhancement](docs/PRODUCT_ENHANCEMENT_PLAN.md)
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

Frontend React + JavaScript/Vite/Tailwind/React Router/Axios; backend Node.js/Express/Mongoose/dotenv/cors, CommonJS; MongoDB Atlas theo lựa chọn người dùng. bcrypt/jsonwebtoken đã triển khai cho Auth. npm và GitHub; hosting Vercel/Render.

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
│       ├── features/{hackathons,teams,tasks,registrations,dashboard,schedule}/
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

## Chạy MVP ở local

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

Nếu `.env` chưa tồn tại, copy từng `.env.example` thành `.env` trong cùng thư mục; không ghi đè `.env` đã có. Máy khởi tạo đã có cấu hình Atlas cục bộ do người dùng tự điền, không có trong Git. Máy clone khác cần tự điền theo [ATLAS_SETUP](docs/ATLAS_SETUP.md). MVP hiện tại bắt buộc JWT_SECRET ngẫu nhiên ít nhất 32 byte; backend NODE_ENV=development, URI DB development riêng. Không dùng prod credential/data để test.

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

Mở http://localhost:5173 để xem cuộc thi và đăng nhập sử dụng các module. Backend mặc định :5000; `/api/health` chỉ trả 200 `{"status":"ok"}` khi Mongoose đang connected; mất kết nối trả 503 `{message:...}`. Thiếu/sai cấu hình hoặc kết nối DB thất bại thì không mở cổng. serverSelectionTimeoutMS=5000 giới hạn chọn server; phân giải DNS/SRV có thể mất thêm thời gian. Không log URI/secret. Frontend kết nối thất bại trước khi Atlas sẵn sàng là hành vi đúng, không có server giả.

VITE_API_URL công khai, không chứa secret. CLIENT_ORIGIN là origin chính xác, không dấu `/` cuối; mặc định http://localhost:5173. Không dùng 127.0.0.1 thay localhost mà chưa đổi origin tương ứng. Sau sửa env, khởi động lại tiến trình liên quan. Frontend strictPort để tránh tự đổi cổng gây sai CORS. Routes nghiệp vụ hiện đã triển khai và được bảo vệ theo vai trò/membership như mô tả ở trên.

```powershell
# Kiểm thử không cần Atlas URI, từ backend
npm.cmd test
# Integration test thật, chỉ ping, HTTP health và ngắt connection riêng của test
npm.cmd run test:atlas
# Build và preview, từ frontend
npm.cmd run build
npm.cmd run preview
```

Preview chạy http://localhost:4173. Nếu muốn gọi backend từ preview, tạm đổi CLIENT_ORIGIN thành http://localhost:4173 và restart backend; trả lại :5173 khi dùng dev. Backend production command là `npm start`; cấu hình hosting theo [DEPLOYMENT_GUIDE](docs/DEPLOYMENT_GUIDE.md). DevTools Network dùng kiểm tra URL/status/JSON; tổng hợp T01–T08 tại báo cáo 6C.

Bằng chứng local/build/Atlas/browser được giữ tại các báo cáo Phase 1–6B; xem tổng hợp trong báo cáo 6C. Không chạy lại tests đã PASS chỉ vì cập nhật tài liệu.

## Nhóm, kiểm thử và bàn giao

Tên thành viên chưa cung cấp. TV1 UI/Hackathon/Admin; TV2 nền tảng/DB/Auth; TV3 Team/Task; TV4 Registration/Dashboard/tích hợp/deploy. Mỗi người làm cả FE/BE và test/tài liệu module mình.

Kế hoạch tại [IMPLEMENTATION_PLAN](docs/IMPLEMENTATION_PLAN.md); kết quả T01–T08 và baseline tại [PHASE_6C_TEST_REPORT](docs/PHASE_6C_TEST_REPORT.md). T01–T07 có bằng chứng kỹ thuật, online được người dùng nghiệm thu tổng quát; chưa xác nhận chi tiết mọi gate T08.

Backend: `npm.cmd test`; integration DB test riêng: `npm.cmd run test:atlas`, `test:auth`, `test:hackathons`, `test:teams`, `test:registration-dashboard`; xuyên module: `node scripts/check-mvp-integration.js`. Không đưa prod credential cho integration scripts. Seed có chủ đích: `npm.cmd run seed:admin` (ADMIN_NAME/EMAIL/PASSWORD riêng, không promote user đã có), `npm.cmd run seed:hackathons` chỉ vào DB development đã chọn; không tự seed prod. URL minh họa không phải cuộc thi thật.

Phase 6D chỉ tài liệu và baseline. Chưa thu thập minh chứng chính thức, viết báo cáo BTL, slide hoặc chuẩn bị demo; chưa bắt đầu Product Enhancement. Không tự commit/push/deploy hoặc thay đổi gate mở rộng MVP. Tài khoản demo/secret không ghi vào Git.
