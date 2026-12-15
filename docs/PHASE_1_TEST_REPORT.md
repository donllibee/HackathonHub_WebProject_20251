# Kiểm thử Phase 1 - Project Foundation

Ngày: 2026-12-15, Asia/Saigon. Nhánh: `setup/phase-1`. Trạng thái: **hoàn tất triển khai, kiểm thử kỹ thuật và được người dùng nghiệm thu Phase 1 thành công**. Không thực hiện Phase 2. Lỗi xác thực Atlas ở lượt trước đã được người dùng sửa trong .env cục bộ; kết quả cuối ở phần nghiệm thu bên dưới.

## Lần kiểm tra Atlas đầu tiên (lịch sử lỗi đã khắc phục)

- Đã chạy npm start và thử lại ngoài sandbox với quyền mạng. Config PORT/CLIENT_ORIGIN/URI scheme validate đạt; frontend :5173 trả HTTP 200.
- Kết nối thực tới Atlas bị từ chối xác thực: MongoServerError, code 8000, phân loại AUTHENTICATION_FAILED. URI có dấu góc `<` hoặc `>` theo kiểm tra boolean, có thể còn dấu đánh dấu placeholder hoặc ký tự password chưa encode. Không in URI/host/user/password; không sửa thông tin đăng nhập thay người dùng.
- Backend không mở cổng hoặc báo health ok khi kết nối thất bại. HTTP health chưa truy cập được, đúng quy tắc startup. Đã dừng tiến trình backend kiểm tra; frontend dev vẫn chạy.
- Cần kiểm tra database user/password (khác tài khoản Atlas), loại bỏ placeholder hoặc encode đúng ký tự password thật, lưu backend/.env rồi tiếp tục nghiệm thu. Chưa đánh dấu Phase 1 hoàn thành, chưa chạy ca thành công FE–BE–DB thật hoặc Phase 2.

## Môi trường và cài đặt

- Git 2.55.0.windows.3. Node 24.24.0 portable Windows x64 từ nodejs.org; SHA-256 archive trùng SHASUMS256 chính thức. npm/npx 11.21.3. Đã thêm đường dẫn cài vào PATH người dùng; terminal cũ cần mở lại.
- Hai `npm.cmd install --no-fund` thành công, tạo lockfile thật. `npm.cmd ls --depth=0` đúng tất cả phiên bản trực tiếp trong manifest, không lỗi dependency.
- npm audit tại thời điểm install: frontend 0, backend 0 vulnerabilities. Đây là kết quả tại thời điểm kiểm tra, không bảo đảm cho mọi lần cài sau.
- npm thông báo có bản major mới nhưng không nâng ngoài phiên bản đã chốt. nodemon chốt patch 3.1.11 trong dòng 3.x; không thêm framework test, Auth hoặc package nghiệp vụ.
- Đã thực hiện lại `npm.cmd ci --no-fund` thật ở cả backend/frontend, exit 0; kiểm tra hash nội bộ xác nhận lockfile và .env không thay đổi. npm audit sau clean install tiếp tục 0 vulnerabilities cả hai. Backend npm test và frontend build sau clean install đều đạt. Không dùng npm install thay cho kiểm tra khả năng tái lập từ lockfile.

## Backend - PASS 15/15

Chạy `cd backend` rồi `npm.cmd test` (node --test), không yêu cầu `.env` có URI thật:

1. Config mặc định hợp lệ, nhận scheme Atlas; Phase 1 không cần JWT_SECRET.
2. Từ chối URI thiếu/sai scheme, port sai, origin sai/path/trailing slash.
3. Health 200 đúng `{status:"ok"}`, no-store, không x-powered-by khi **inject trạng thái connected trong test**.
4. Trạng thái chuyển connected → disconnected thì health trả 503, không báo ok.
5. Mongoose disconnected thực mặc định trả 503.
6. CORS đúng origin và preflight hoạt động.
7. CORS chặn origin khác, không có allow-origin cho origin đó.
8. Unknown endpoint 404 JSON; Auth/Hackathon chưa tồn tại.
9. Malformed JSON 400, payload quá 100kb trả 413.
10. Lỗi bất ngờ trả 500 generic, không lộ message nội bộ.
11. Startup đợi connect resolve mới tạo app/listen (**test doubles**).
12. Connect reject thì không tạo app/listen.
13. Config sai thì không thử kết nối DB.
14. CLI thật với URI trống thoát code 1, không log stack hoặc dòng server đã chạy.
15. Mongoose driver thật kết nối tới port local đóng thất bại và thoát code 1, không log URI/test password.

Không có DB giả trong app production; chỉ dependency injection trong test. Ca success này **không chứng minh Atlas connected**. Ca lỗi driver chỉ dùng localhost, không kết nối cluster ngoài hoặc đọc dữ liệu.

## Frontend - PASS các kiểm tra hiện có

- `npm.cmd run build`: Vite 8.4.3 build thành công, CSS/JS trong dist. Có React Router/Axios và Tailwind 4 qua plugin Vite.
- `npm.cmd run dev`: chạy localhost:5173; `npm.cmd run preview`: chạy localhost:4173.
- HTTP smoke: 200/HTML có root tại dev `/`, `/teams`, `/teams/sample/board`; preview `/`, `/dashboard`. Xác minh server SPA fallback, chưa thay cho kiểm tra mọi route render trong browser.
- Edge desktop: quan sát trang Foundation, typography/card/nút/trạng thái ban đầu và nhấn nút khi backend chưa chạy hiển thị thông báo chưa xác nhận kết nối. Không báo thành công giả khi Atlas chưa cấu hình.
- Kiểm tra điều hướng/refresh bằng UI bị dừng khi công cụ phát hiện thao tác của người dùng trong cửa sổ. Không tiếp tục can thiệp cửa sổ; route fallback đã kiểm tra qua HTTP. Chưa kiểm tra browser mobile/DevTools console đầy đủ.

Lượt nghiệm thu cuối đã bổ sung các ca còn thiếu:

- Desktop: quan sát success thực, Network thấy Axios XHR GET http://localhost:5000/api/health trả 200. Không hardcode success; code kiểm tra status HTTP và response.status=ok.
- Điều hướng /teams và refresh trực tiếp trong browser giữ đúng trang placeholder; không có nghiệp vụ Team. Các route khác vẫn placeholder theo App.jsx, không được coi là nghiệp vụ đã triển khai.
- Cửa sổ Edge kiểm thử riêng, device emulation Responsive 400 × 901: navbar wrap, nội dung/card/nút và footer hiển thị vừa viewport, không chồng lấp.
- Mô phỏng 3G: quan sát rõ status “Đang kiểm tra kết nối…” và nút disabled “Đang kiểm tra…”, sau đó response thật 200 và UI success.
- Mô phỏng Offline: XHR health thất bại, UI hiển thị thông báo chưa xác nhận kết nối. Trả No throttling và bấm lại: XHR 200, UI phục hồi success. Không sửa .env hoặc hardcode response để chạy các ca UI.
- Đã khôi phục No throttling, tắt mobile emulation và đóng DevTools ở cửa sổ kiểm thử. Browser profile có `Unchecked runtime.lastError: Could not establish connection. Receiving end does not exist.`; mã app không gọi chrome/runtime. Đây là thông báo liên quan extension/profile, vẫn ghi nhận giới hạn chưa kiểm tra trên browser profile sạch. ERR_INTERNET_DISCONNECTED trong ca Offline là lỗi chủ động tạo, không phải lỗi build hoặc DB.
- Sau clean install/build: HTTP smoke 10 URL (5 dev, 5 preview), gồm deep route và route lạ trả SPA root; JS/CSS production assets trả 200. Không coi HTTP fallback 200 là đã render mọi route trong browser.

## Atlas và Backend thật - PASS

- npm start thực sự kết nối Atlas rồi mới log backend listen :5000. Mongoose connection + command ping đạt ok=1, không ghi dữ liệu.
- Health trên backend chạy thật: 200 đúng `{status:"ok"}`, no-store; origin :5173 có allow-origin đúng. Origin :4173 bị 403 và không có allow-origin; preflight :5173 trả 204. Endpoint không tồn tại trả JSON 404.
- Sau clean install, npm run dev qua nodemon 3.1.11 khởi động và kết nối Atlas thành công; frontend dev cũng chạy lại thành công. npm start và npm run dev đều đã được thực thi, không chỉ kiểm tra nội dung scripts.
- Thêm `npm run test:atlas` → `scripts/check-atlas.js`, chạy exit 0: ping Atlas thật, HTTP health 200/CORS qua server test loopback/port ngẫu nhiên; disconnect Mongoose connection riêng của script rồi health trả 503 đúng message. Backend chính vẫn trả 200 sau test. Không gọi CRUD, seed hoặc ngắt kết nối của backend chính.
- npm test 15/15 sau clean install vẫn chứng minh cấu hình thiếu/sai không connect/listen; driver tới localhost đóng thất bại thì CLI thoát 1, không log URI/credential. Lỗi xác thực Atlas thật ở lượt trước cũng đã chứng minh connect reject thì không listen.

## Vệ sinh repository

- `.env` cục bộ có cấu hình do người dùng tự điền, được giữ nguyên. `.env`, node_modules/dist bị ignore, không nằm trong danh sách file versionable. Kiểm tra nội bộ không tìm thấy URI/credential backend thực trong file có thể đưa vào Git hoặc frontend dist; không in giá trị trong quá trình kiểm tra.
- Kiểm tra cuối: manifest/lockfile pin đúng toàn bộ direct dependencies; cú pháp mọi file backend src hợp lệ bằng node --check; links Markdown nội bộ tồn tại; git diff --check không lỗi whitespace (Git chỉ thông báo LF/CRLF).
- Nhánh setup/phase-1; giữ thay đổi PROGRESS từ lượt kiểm tra trước. Không commit/push/merge/deploy.
- Các model/controller/router Auth/nghiệp vụ, AuthContext, teamAccess giữ TODO. Chỉ health runtime, không CRUD hoặc seed.
- Đã dừng preview :4173 sau HTTP smoke; frontend dev :5173 và backend dev/nodemon :5000 đang được giữ chạy để người dùng trực tiếp nghiệm thu.

## Tiêu chí nghiệm thu kỹ thuật cuối Phase 1

| Gate | Trạng thái |
| --- | --- |
| F01 môi trường | PASS Node 24.24.0, npm/npx 11.21.3, Git 2.55.0.windows.3 |
| F02 dependencies/lockfile | PASS npm ci cả hai, đúng direct versions, lock và env giữ nguyên |
| F03 frontend dev/Tailwind | PASS React/Vite dev, CSS qua Tailwind 4, desktop và mobile 400px |
| F04 routes | PASS browser /teams và refresh, HTTP SPA fallback; các route nghiệp vụ chỉ placeholder |
| F05 backend scripts | PASS npm start và npm run dev/nodemon với Atlas thật |
| F06 DB/health | PASS ping thật, health đúng 200, ngắt connection riêng trả 503 |
| F07 cấu hình/DB lỗi | PASS 15 unit/HTTP/CLI tests, driver local failure và lỗi Atlas xác thực lượt trước không listen |
| F08 FE–BE/CORS | PASS Axios/browser/Network với Atlas thật; CORS đúng origin, reject origin khác, preflight; UI loading/success/error/retry |
| F09 lỗi | PASS 400/403/404/413/500/503 theo Foundation, không lộ stack/secret |
| F10 build/preview | PASS production build sau clean install, preview HTTP fallback và JS/CSS assets |
| F11 phạm vi/secrets | PASS giữ đúng Phase 1, env ignored, không actual credential trong versionable files/build |
| F12 tài liệu | PASS README, architecture/API/DB, hướng dẫn Atlas, báo cáo và tiến độ cập nhật |

Không còn blocker kỹ thuật Foundation. **Người dùng đã trực tiếp nghiệm thu Phase 1 thành công**, cho phép commit/push nhánh setup/phase-1 và tạo PR vào main; không tự merge hoặc chuyển Phase 2. Chưa kiểm tra toàn bộ trình duyệt/thiết bị thật hoặc profile sạch; không báo PASS cho các kiểm tra đó. T01-T08 nghiệp vụ toàn dự án chưa chạy, không thuộc tiêu chí hoàn thành Foundation.


## Danh s?ch file thay ??i to?n Phase 1

Danh s?ch so v?i HEAD hi?n t?i, g?m c? ph?n Foundation t? c?c l??t tr??c. Thay ??i PROGRESS ch?a commit t? l??t tr??c ???c gi? l?i. .env c?c b? b? ignore v? kh?ng n?m trong danh s?ch n?y.

- `.gitignore`
- `.node-version`
- `AGENTS.md`
- `README.md`
- `backend/.env.example`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/scripts/check-atlas.js`
- `backend/src/app.js`
- `backend/src/config/db.js`
- `backend/src/config/env.js`
- `backend/src/middleware/error.js`
- `backend/src/server.js`
- `backend/test/foundation.test.js`
- `docs/API_SPEC.md`
- `docs/ARCHITECTURE.md`
- `docs/ATLAS_SETUP.md`
- `docs/DATABASE.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `docs/PHASE_1_TEST_REPORT.md`
- `docs/PROGRESS.md`
- `docs/PROJECT_SPEC.md`
- `frontend/index.html`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.jsx`
- `frontend/src/api/client.js`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/layouts/MainLayout.jsx`
- `frontend/src/main.jsx`
- `frontend/src/pages/Foundation.jsx`
- `frontend/src/pages/Placeholder.jsx`
- `frontend/src/styles.css`
- `frontend/vite.config.js`
