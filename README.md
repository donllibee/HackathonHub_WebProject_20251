# HackathonHub_WebProject_20251
A web platform for discovering hackathons, tracking registrations, managing teams and organizing project tasks.

Ứng dụng Web hỗ trợ sinh viên khám phá Hackathon, tự theo dõi đăng ký và quản lý công việc đội thi. Bài tập lớn môn Công nghệ Web và dịch vụ trực tuyến, nhóm 4 sinh viên Đại học Bách khoa Hà Nội.

## Trạng thái

**Phase 0 hoàn thành: tài liệu và skeleton. Ứng dụng chưa chạy được.** Chưa cài dependencies, chưa Auth/API/UI nghiệp vụ, chưa kết nối DB hoặc deploy. Chỉ bắt đầu Phase 1 khi người dùng yêu cầu mới. Xem [tiến độ và các điểm cần chốt](docs/PROGRESS.md).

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

## Phạm vi và stack

MVP: Auth/Profile, Hackathon Discovery/Admin, Registration thủ công, Team, Task Kanban và Dashboard. Admin không mặc nhiên có quyền đội. Ngoài MVP tối đa một mở rộng sau nghiệm thu; không chat/AI/đăng ký tự động website ngoài/microservices.

Frontend React + JavaScript/Vite/Tailwind/React Router/Axios; backend Node.js/Express/Mongoose/bcrypt/jsonwebtoken/dotenv/cors, CommonJS; MongoDB Atlas hoặc local lúc phát triển. npm và GitHub. Node LTS/npm/Vite/Tailwind và phiên bản package **chưa chốt**; hosting chưa chốt. Không coi manifest khung là cấu hình đã sẵn sàng cài.

## Cấu trúc

```text
HackathonHub_WebProject_20251/
├── AGENTS.md
├── README.md
├── HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf
├── .gitignore
├── docs/
│   ├── PROJECT_SPEC.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_SPEC.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── TEAM_ASSIGNMENT.md
│   └── PROGRESS.md
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       ├── features/{hackathons,teams,tasks,registrations,dashboard}/
│       ├── api/
│       └── context/
└── backend/
    ├── .env.example
    ├── package.json
    ├── scripts/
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

## Chuẩn bị chạy ở Phase sau

Chưa chạy `npm install`, `npm ci` hoặc scaffold lại vào thư mục hiện có. Hiện manifest chỉ định danh project, không có dependencies/scripts/lockfile; chạy file JavaScript TODO sẽ không khởi động ứng dụng.

Khi Phase 1 được yêu cầu: chốt Node LTS/npm và các phiên bản tương thích, ghi phiên bản cụ thể tại đây; cấu hình Vite/Tailwind đúng bản, cài và tạo lockfile thật. Sau đó lần cài tiếp dùng npm ci tại từng thư mục. Backend đích có npm run dev/npm start; frontend npm run dev/npm run build. Không tạo lockfile giả ở Phase 0.

Copy từng `.env.example` thành `.env` riêng ở giai đoạn chạy, điền MongoDB URI/JWT secret cục bộ, không commit. Mặc định FE :5173, BE :5000, `/api/health` chỉ trả ok sau DB thành công. VITE_API_URL là URL công khai, không chứa secret. Xem ARCHITECTURE cho cấu hình đích.

## Nhóm, kiểm thử và bàn giao

Tên thành viên chưa cung cấp. TV1 UI/Hackathon/Admin; TV2 nền tảng/DB/Auth; TV3 Team/Task; TV4 Registration/Dashboard/tích hợp/deploy. Mỗi người làm cả FE/BE và test/tài liệu module mình.

Phase 0 kiểm tra tĩnh tài liệu/skeleton; T01-T08 chưa chạy. Kế hoạch các Phase, test và gate ở IMPLEMENTATION_PLAN; bằng chứng tại PROGRESS. Không tự commit/push/deploy. Demo URL chưa có; tài khoản demo sẽ cung cấp riêng qua kênh phù hợp, không ghi mật khẩu vào repo.
