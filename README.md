![HackathonHub — Connect. Build. Achieve.](branding/applications/github-readme-banner.png)

# Hackathon Hub

A web platform for discovering hackathons, tracking registrations, managing teams and organizing project tasks.

Ứng dụng hỗ trợ sinh viên khám phá Hackathon, theo dõi đăng ký và phối hợp công việc đội thi. Bài tập lớn môn **Công nghệ Web và dịch vụ trực tuyến**, nhóm 4 sinh viên Đại học Bách khoa Hà Nội.

## Live demo

- **Website:** [Hackathon Hub trên Vercel](https://hackathon-hub-web-project-20251.vercel.app/)
- **Backend:** [API trên Render](https://hackathonhub-api.onrender.com/api/health), prefix `/api`.
- **Database:** MongoDB Atlas.

Website và endpoint health đều trả HTTP 200 khi kiểm tra ngày **2026-12-24**. Kiểm tra này chỉ xác nhận khả năng truy cập; chưa xác minh deployed commit, cấu hình hosting hoặc toàn bộ luồng online khớp mã hiện tại. Render free có thể cần thời gian khởi động khi không hoạt động.

## Chức năng đã triển khai

- **Khám phá:** tìm kiếm, lọc, phân trang, chi tiết cuộc thi, hạn đăng ký, liên kết nguồn và website ban tổ chức. Backend có 13 adapter nguồn công khai, đồng bộ khi khởi động và mỗi 12 giờ, chống trùng và cô lập lỗi từng nguồn; không bảo đảm mọi nguồn luôn truy cập được. Frontend lưu danh sách/chi tiết Hackathon công khai vào `localStorage` và tự hiển thị bản lưu kèm thông báo khi API không phản hồi (lỗi mạng/timeout/5xx).
- **Tài khoản và hồ sơ:** đăng ký/đăng nhập, onboarding, sửa hồ sơ, kỹ năng/liên kết và quyền hiển thị với thành viên hoặc đồng đội. Đổi mật khẩu, đăng xuất mọi phiên; khôi phục mật khẩu và xác minh đổi email cần cấu hình Brevo riêng.
- **Cuộc thi đã lưu:** theo dõi trạng thái đăng ký thủ công, lọc và bỏ lưu. Người dùng đăng ký dự thi thật tại website ban tổ chức.
- **Đội thi:** tạo đội, danh sách thành viên, tuyển thành viên công khai, yêu cầu tham gia và mã mời; Leader duyệt yêu cầu và quản lý thành viên theo quyền.
- **Công việc:** Kanban theo đội, giao việc, deadline, tiến độ và luồng `todo → in_progress → in_review → done` có duyệt/từ chối của Leader. My Tasks tổng hợp công việc được giao cùng tìm kiếm, lọc và phân trang.
- **Lịch:** tổng hợp hạn đăng ký và hạn công việc từ dữ liệu của người dùng, kèm bộ lọc và các chế độ xem lịch.
- **Quản trị:** thống kê, tìm kiếm người dùng, tạo/sửa/lưu trữ/khôi phục cuộc thi. Admin không mặc nhiên có quyền truy cập đội.

Các màn chính: `/`, `/hackathons/:id`, `/profile`, `/account/security`, `/teams`, `/teams/:id`, `/my-tasks`, `/my-hackathons`, `/schedule` và `/admin/*`. `/dashboard` hiện chuyển về trang khám phá; không có Dashboard cá nhân riêng. Backend quyết định quyền theo tài khoản, ownership và membership.

## Giao diện

Ảnh có sẵn được chụp trong lượt UI ngày 2026-12-23; một số chi tiết control đã được điều chỉnh sau đó, nên đây là minh họa, không phải xác nhận giao diện deployed hiện tại.

| Khám phá | Chi tiết Hackathon |
| --- | --- |
| ![Danh sách và bộ lọc Hackathon](docs/ui-redesign/discovery-after.png) | ![Chi tiết Hackathon và timeline](docs/ui-redesign/detail-v2/codegeist-after.jpg) |

[Xem thêm giao diện bảo mật](docs/ui-redesign/security-after.png) · [Chi tiết trên mobile](docs/ui-redesign/detail-v2/codegeist-390-header.jpg)

## Công nghệ và kiến trúc

Monorepo gồm một React SPA, một Express REST API và một MongoDB. Frontend gọi API bằng Axios; backend xác thực JWT và kiểm tra quyền trước khi đọc/ghi dữ liệu qua Mongoose. Bộ đồng bộ nguồn và dịch vụ email chạy ở backend.

```text
React SPA (Vercel) ── HTTPS /api ── Express (Render) ── MongoDB Atlas
                                      ├── Nguồn Hackathon công khai
                                      └── Brevo (tùy cấu hình)
```

| Thành phần | Phiên bản pin trong manifest |
| --- | --- |
| Node.js / npm | 24.24.0 / 11.21.3 |
| React / React DOM | 19.3.1 |
| Vite / plugin-react | 8.4.3 / 6.3.1 |
| Tailwind CSS / plugin Vite | 4.3.5 |
| React Router DOM / Axios | 7.18.7 / 1.22.0 |
| Express / Mongoose | 5.3.0 / 9.13.5 |
| bcrypt / jsonwebtoken | 6.0.0 / 9.0.3 |

Frontend dùng JavaScript/ESM, Tailwind 4 qua `@tailwindcss/vite`; backend dùng CommonJS, dotenv và cors. Hai module có lockfile riêng. JWT HS256 có hạn 2 giờ, lưu trong `sessionStorage`; backend kiểm tra `authVersion` để vô hiệu hóa phiên qua các luồng bảo mật. Đăng xuất tab thông thường xóa token phía client.

## Cấu trúc dự án

```text
HackathonHub_WebProject_20251/
├── frontend/          # React SPA; src/{pages,features,components,api,context,layouts}
├── backend/           # Express; src/{routes,controllers,models,middleware,services,config,utils}
│   ├── test/          # Node test runner
│   └── scripts/       # Seed và kiểm thử tích hợp
├── branding/          # Logo, nhận diện và tài nguyên trình bày
├── docs/              # Yêu cầu, API/DB, triển khai, checkpoint và bằng chứng
├── submission/        # Catalog, thiết kế, sơ đồ và hồ sơ kiểm chứng
├── render.yaml        # Render backend blueprint
└── .node-version      # Node runtime đã chọn
```

Frontend tests nằm cạnh module trong `frontend/src/**/*.test.js`. Cấu hình Vercel tại [`frontend/vercel.json`](frontend/vercel.json).

## Chạy local

Cài Node.js **24.24.0** và npm **11.21.3**, clone repository và mở terminal ở thư mục gốc. Các lệnh dưới dùng PowerShell; có thể dùng `npm` thay `npm.cmd` trên hệ điều hành khác.

```powershell
node --version
npm.cmd --version
cd backend
npm.cmd ci
cd ../frontend
npm.cmd ci
cd ..
# Chỉ copy nếu chưa có .env; không ghi đè cấu hình đang dùng.
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Điền các biến bắt buộc trước khi chạy. Dùng Atlas development database/user riêng theo [hướng dẫn Atlas](docs/ATLAS_SETUP.md); các luồng transaction cần MongoDB replica set, không dùng standalone MongoDB cho nghiệm thu tích hợp.

| File | Biến | Thiết lập |
| --- | --- | --- |
| `frontend/.env` | `VITE_API_URL` | `http://localhost:5000/api`; giá trị công khai trong browser bundle |
| `backend/.env` | `MONGODB_URI` | URI database development riêng, chỉ lưu cục bộ |
| `backend/.env` | `JWT_SECRET`, `AUTH_RATE_KEY_SECRET` | Hai secret ngẫu nhiên độc lập, mỗi secret ít nhất 32 byte; đều bắt buộc |
| `backend/.env` | `PORT`, `NODE_ENV` | `5000`, `development` |
| `backend/.env` | `CLIENT_ORIGIN` | `http://localhost:5173`, không path hoặc dấu `/` cuối |
| `backend/.env` | `AUTH_TRUST_PROXY` | Giữ `false`; cấu hình hiện tại chỉ hỗ trợ giá trị này |
| `backend/.env` | `PASSWORD_RECOVERY_ENABLED`, `EMAIL_CHANGE_ENABLED` | Mặc định `false`; bật riêng khi có Brevo/sender/origin hợp lệ |

Danh sách đầy đủ và các giới hạn rate/TTL có trong [`backend/.env.example`](backend/.env.example) và [`frontend/.env.example`](frontend/.env.example). Email cần `BREVO_API_KEY`, sender đã xác minh, `EMAIL_FROM_ADDRESS` và origin tương ứng `PASSWORD_RESET_ORIGIN`/`EMAIL_CHANGE_ORIGIN`. Các biến `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` chỉ phục vụ seed admin có chủ đích. Không đưa `.env`, tài khoản demo, URI thật hoặc secret vào Git; không đặt secret trong `VITE_*`.

Chạy hai terminal riêng từ thư mục gốc:

```powershell
# Terminal 1
cd backend
npm.cmd run dev
```

```powershell
# Terminal 2
cd frontend
npm.cmd run dev
```

Mở **http://localhost:5173**. Backend mặc định **http://localhost:5000**; chỉ listen sau khi kết nối DB và khởi tạo indexes thành công. `/api/health` trả 200 khi DB connected, 503 khi mất kết nối. Khởi động server cũng kích hoạt đồng bộ nguồn vào database đã chọn. Sau khi đổi env cần restart tiến trình liên quan.

Seed tùy chọn từ `backend/`: `npm.cmd run seed:admin`, `npm.cmd run seed:hackathons`. Chỉ dùng database development đã chọn; không tự seed production hoặc dùng dữ liệu mẫu như cuộc thi thật.

## Kiểm thử và build

Các lệnh được đối chiếu với scripts/test files; lượt cập nhật README này không cài dependencies, chạy lại tests hoặc build.

| Thư mục | Lệnh | Mục đích |
| --- | --- | --- |
| `backend/` | `npm.cmd test` | Bộ `node:test` hiện có |
| `backend/` | `npm.cmd run test:atlas` | Kiểm tra kết nối Atlas và health |
| `backend/` | `npm.cmd run test:auth` | Tích hợp Auth với DB thật |
| `backend/` | `npm.cmd run test:hackathons` | Tích hợp Hackathon |
| `backend/` | `npm.cmd run test:teams` | Tích hợp Team/Task |
| `backend/` | `npm.cmd run test:registration-dashboard` | Tích hợp Registration/Dashboard API |
| `backend/` | `node scripts/check-mvp-integration.js` | Tích hợp xuyên module |
| `frontend/` | `node --test src/components/navigation.test.js` | Ví dụ chạy một frontend test file bằng Node |
| `frontend/` | `npm.cmd run build` | Tạo production bundle trong `dist/` |
| `frontend/` | `npm.cmd run preview` | Xem bundle đã build tại `http://localhost:4173` |

Frontend chưa có script `npm test` hoặc lint; chạy các file `.test.js` cần thiết bằng Node từ `frontend/`. Integration scripts có thể tạo/xóa fixtures: đọc điều kiện từng script và chỉ dùng database test riêng, không dùng production. Preview cần đổi `CLIENT_ORIGIN` sang `http://localhost:4173` và restart backend; trả lại origin khi chạy dev.

Bằng chứng đã ghi: [CQ3 Lite ngày 2026-12-23](docs/FINAL_PROJECT_VERIFICATION.md) có automated tests/build trong phạm vi báo cáo; [checkpoint ngày 2026-12-24](docs/PROGRESS.md) ghi 84/84 targeted frontend tests và build PASS sau chuẩn hóa controls. Đây là kết quả của các lượt đã ghi, không thay thế nghiệm thu DB/E2E/online đầy đủ hoặc kết quả chạy mới.

## Triển khai

Vercel dùng root `frontend`, `npm ci`, `npm run build`, output `dist` và SPA rewrites trong `frontend/vercel.json`; đặt `VITE_API_URL` thành HTTPS backend URL kết thúc bằng `/api`. Render dùng root `backend`, `npm ci --omit=dev`, `npm start`, health `/api/health` theo [`render.yaml`](render.yaml). Render cấp `PORT`; cấu hình backend secrets, `CLIENT_ORIGIN` HTTPS và Atlas access riêng trên host. Blueprint tắt auto-deploy; trạng thái host thực tế chưa được xác minh. Chi tiết tại [DEPLOYMENT_GUIDE](docs/DEPLOYMENT_GUIDE.md).

## Tài liệu dự án

- [Hồ sơ submission](submission/README.md): catalogs, thiết kế kỹ thuật, sơ đồ, kiểm chứng và evidence.
- [Yêu cầu MVP](docs/PROJECT_SPEC.md) · [PDF baseline](HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf) · [Kế hoạch triển khai](docs/IMPLEMENTATION_PLAN.md).
- [Kiến trúc](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [API và phân quyền](docs/API_SPEC.md).
- [Kết quả tổng hợp và giới hạn CQ3](docs/FINAL_PROJECT_VERIFICATION.md) · [Ma trận nghiệm thu](submission/verification/ACCEPTANCE_REPORT.md) · [Tiến độ hiện tại](docs/PROGRESS.md).
- [Báo cáo BTL bản nháp](docs/BAO_CAO_BTL.md) · [Slide/kịch bản demo](docs/SLIDES_DEMO.md) · [Bàn giao kỹ thuật](docs/HANDOVER.md).

Các tài liệu có ngày/baseline khác nhau; dùng checkpoint hiện tại và source để phân biệt trạng thái mới với lịch sử. PDF là baseline thiết kế của nhóm, chưa phải rubric chính thức của giảng viên.

## Thành viên

Tên và mã số sinh viên chưa được cung cấp trong [phân công nhóm](docs/TEAM_ASSIGNMENT.md); cần bổ sung trước khi nộp chính thức.

| Thành viên | Phụ trách theo phân công |
| --- | --- |
| TV1 | Frontend shell, Hackathon Discovery/Admin |
| TV2 | Backend nền tảng, database, Auth/Profile và bảo mật |
| TV3 | Team, Task và Kanban |
| TV4 | Registration, Dashboard API, tích hợp, kiểm thử và triển khai |

## Giới hạn đã biết

- Chưa xác nhận nghiệm thu đầy đủ T01–T08, browser/keyboard/responsive, email provider và hosting runtime/proxy; HTTP 200 không chứng minh hoàn tất các gate này.
- Đồng bộ nguồn còn có thể ghi đè trường Admin chỉnh sửa; một số ngày suy luận thiếu provenance rõ ràng. Concurrent partial PATCH ngày có thể tạo dữ liệu ngày không hợp lệ; các sửa đổi policy/schema/migration liên quan còn chờ quyết định. Chi tiết tại [CQ3 §8](docs/FINAL_PROJECT_VERIFICATION.md#8-known-limitations-and-remaining-blockers).
- Production bundle còn cảnh báo JavaScript chunk trên 500 kB; chưa khẳng định tối ưu hiệu năng hoặc đạt WCAG đầy đủ.
- Xóa tài khoản chưa triển khai (FR-05.3 đang chờ policy); khôi phục mật khẩu/đổi email phụ thuộc cấu hình provider. Không có chat, AI hoặc tự đăng ký tại website ban tổ chức.
