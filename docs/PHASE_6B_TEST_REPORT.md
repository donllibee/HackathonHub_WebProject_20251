# Phase 6B — Deployment Preparation

2026-12-15 (Asia/Saigon). Nhánh `feature/deployment-preparation` từ main đã fetch/sync `8cc9137`; working tree sạch trước làm. Chỉ chuẩn bị Vercel frontend / Render backend / Atlas, deployment branch main. Không tạo tài khoản/service, commit/push/deploy hoặc báo cáo BTL.

## Thay đổi

- `frontend/vercel.json`: Vite install/build/output và SPA rewrite; `render.yaml`: Node Free, main, backend root, production install/start/health/env, auto-deploy off.
- Vite kiểm tra API HTTPS `/api` khi VERCEL=1, chặn localhost/credential/query/hash; local build vẫn theo cấu hình development hiện có.
- Backend production yêu cầu CLIENT_ORIGIN HTTPS công khai rõ ràng; giữ PORT động, CORS một origin và health phụ thuộc DB hiện có. Hai `.env.example` bổ sung hướng dẫn, không thay `.env` thật.
- [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md): env matrix, DB/users/network tách biệt, từng bước hosting, cold start/version limits, smoke và rollback sau deploy.

## Kết quả thực tế

| Kiểm tra | Expected | Actual |
| --- | --- | --- |
| Foundation bị ảnh hưởng | Config production/PORT=10000, reject origin thiếu/HTTP/localhost; CORS/health/startup/error regression | `node --test test/foundation.test.js`: 17/17 PASS; có DB readiness doubles, CLI lỗi dùng driver thật tới cổng local đóng; không gọi Atlas prod |
| Build production | VERCEL=1 + VITE_API_URL HTTPS placeholder không chứa secret | PASS, 109 modules; URL `.invalid` chỉ dùng để kiểm tra build, không phải backend thật |
| API URL build lỗi | VERCEL=1 + http://localhost:5000/api | Exit 1 đúng guard; không coi là lỗi chưa sửa |
| Bundle/config JSON | vercel.json parse, output/rewrite; JS chứa API HTTPS đã cấp, không localhost API | PASS assertions local |
| Production preview | `/`, `/dashboard`, `/my-hackathons`, `/teams/example/board` trả SPA; JS asset trả JavaScript | PASS 4 routes + asset, preview cổng riêng đã đóng; không thay thế kiểm chứng Vercel rewrite hoặc browser render |
| Git/secret hygiene | Không .env thật/lockfile/dependency thay đổi, whitespace hợp lệ | PASS diff check; scan 13 file thay đổi/build không chứa giá trị URI/JWT_SECRET/ADMIN_PASSWORD cục bộ; links Markdown nội bộ hợp lệ |

Tận dụng Phase 6A tại commit `ad146bd` của nhánh `feature/mvp-integration`: báo cáo ghi 49 HTTP/Atlas checks T01–T07 và browser hai tài khoản PASS. Nhánh đó chưa merge vào main tại thời điểm fetch; không tự merge/copy script/report sang đây. Không chạy lại Auth/Team/Registration/Dashboard hoặc test DB thật vì không đổi nghiệp vụ/model/DB connection; regression chỉ vùng config/CORS/health/startup bị ảnh hưởng. Bằng chứng cũ không được gán thành lượt chạy mới.

## Giới hạn và blocker

- Chưa deploy: chưa xác nhận Linux build bcrypt/npm ci trên Render, Node/npm thực tế hosting, Atlas user/allowlist prod, health/HTTPS/CORS online, Vercel deep-link/assets hay T08. Render YAML đối chiếu tài liệu chính thức thủ công; chưa validation bằng Render API/CLI. Python local không có PyYAML, không cài dependency mới để parse YAML.
- **Q14:** Vercel chỉ chọn Node major và tự cập nhật patch/minor; chưa bảo đảm bộ exact Node 24.24.0/npm 11.21.3 đã chốt. Giữ manifest/lockfile; cần đối chiếu build logs và quyết định người dùng nếu khác trước nghiệm thu hosting.
- **Q13 từ 6A:** browser khác/console sạch còn mở. Render cold start có thể vượt timeout Axios 10 giây; guide hướng dẫn chờ health/retry, không đổi logic ứng dụng.
- Người dùng cần review/merge theo workflow (kể cả 6A nếu muốn đưa bằng chứng vào main), cấp hosting/domain/Atlas URI + JWT riêng prod và cho phép deploy ở lượt sau. Không có blocker cho phần chuẩn bị local; không kết luận toàn Phase 6 hoàn tất. Dừng sau 6B.
