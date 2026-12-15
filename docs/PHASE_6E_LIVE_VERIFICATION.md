# Phase 6E — Kiểm chứng online và đóng Q13

Ngày: 2026-12-16. Lượt này chạy sau bàn giao (PR #9) và sau khi triển khai gói U01–U04 + F01 (PR #10). Báo cáo chỉ ghi kết quả quan sát được; không thay báo cáo cũ, không tuyên bố PASS cho phần chưa đo.

## 1. Công cụ và môi trường đã dùng

| Thành phần | Phiên bản / cấu hình |
| --- | --- |
| Node / npm | 24.24.0 / 11.21.3 đúng pin, cài từ tarball nodejs.org có đối chiếu SHA-256 |
| MongoDB local | 8.0.14, cổng 27018, `--replSet rs0` (đủ điều kiện transaction của Team/Task) |
| Browser | Chromium headless do omp quản lý (khác Edge của các lượt Phase 1–6) |
| Frontend kiểm chứng | `vite build` + `vite preview` cổng 5190, trỏ `VITE_API_URL=http://localhost:5500/api` |
| Backend kiểm chứng | `npm start` cổng 5500, DB `hackathonhub_local`, `CLIENT_ORIGIN=http://localhost:5190` |

`.env` local tự sinh secret, bị ignore, đã xóa sau lượt kiểm tra. Không seed, không ghi dữ liệu vào DB online.

## 2. Kiểm chứng website đang chạy (online)

| Tiêu chí | Kết quả | Bằng chứng |
| --- | --- | --- |
| HTTPS frontend | PASS (HTTP/2 200) | `curl -I https://hackathon-hub-web-project-20251.vercel.app/` |
| HTTPS backend + health | PASS `{"status":"ok"}` | `curl https://hackathonhub-api.onrender.com/api/health` |
| SPA deep link trả shell | PASS (200 cho `/hackathons/x`) | `curl -o /dev/null -w '%{http_code}'` |
| CORS origin production | PASS (200) | `-H "Origin: https://hackathon-hub-web-project-20251.vercel.app"` |
| CORS origin lạ | Từ chối đúng (403 `Origin không được phép.`) | `-H "Origin: http://localhost:5178"` |
| Trang khám phá render + gọi API | PASS, 1 request `GET /api/hackathons` trả 200 | Browser headless, `tab.requests()` |
| Console trình duyệt | 0 error, 0 uncaught | `tab.console({level:'error'})`, `tab.errors()` |

Giới hạn quan trọng: DB production hiện trả **0 cuộc thi**, nên không thể smoke chi tiết/lưu/bỏ lưu trên môi trường online mà không tạo dữ liệu production — việc đó không được yêu cầu và không thực hiện. Các luồng cần dữ liệu được kiểm chứng trên bản production-build local ở mục 3.

## 3. Kiểm chứng luồng có dữ liệu (production build + DB thật)

| Tiêu chí | Kết quả |
| --- | --- |
| Đăng ký tài khoản qua UI | PASS, vào `/profile`, session giữ sau reload |
| Lưu cuộc thi từ card/detail | PASS, nút “Đã lưu”, reload giữ trạng thái |
| Bỏ lưu — hủy confirm | PASS, **0 request** gửi đi, item còn nguyên |
| Bỏ lưu — đồng ý | PASS, `DELETE 200`, DB còn 0 registration, empty state hiện |
| Link đăng ký ngoài | PASS: `target="_blank"`, `rel="noopener noreferrer"`, href đúng |
| Deep link + reload trang chi tiết | PASS, hiển thị lại đúng cuộc thi |
| Chỉ một lần đọc danh sách đã lưu | PASS, 1 `GET /api/registrations` trên trang danh sách (dev StrictMode gọi 2) |
| Đổi trạng thái, tạo/xóa Task, tạo đội | PASS, đối chiếu lại bằng truy vấn MongoDB sau mỗi bước |
| Console + exception | 0 error, 0 uncaught trên 9 route |
| Tràn ngang | Không gặp ở 360/390/768/1280 cho danh sách, chi tiết, đã lưu, đội, chi tiết đội, board, tổng quan, hồ sơ, 404 |

## 4. Trạng thái T08 và các Q còn mở

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| HTTPS frontend/backend | PASS | Đo ngày 2026-12-16, mục 2 |
| Kết nối DB từ backend online | PASS | Health chỉ 200 sau khi kết nối DB, có gọi API đọc thật |
| Refresh SPA deep route | PASS | Trả 200 shell, browser render đúng route |
| CORS production | PASS | Origin production 200, origin khác 403 |
| Browser khác + console (Q13) | **Đóng một phần**: Chromium headless sạch lỗi; smoke Bỏ lưu/link ngoài đã chạy trên production build local | Chưa chạy được Bỏ lưu trên DB online vì DB online rỗng |
| Node/npm thực tế Vercel/Render (Q14) | **Còn mở** | Không có quyền truy cập Vercel/Render để đọc build log/runtime. Repo đã pin `.node-version` 24.24.0 + `engines`; chưa chứng minh hosting dùng đúng patch |
| Deployed commit | **Còn mở** | Cần tài khoản Vercel/Render xem deployment; không suy ra từ URL |
| Nghiệm thu UI chi tiết | Thuộc nhóm | Browser headless không thay đánh giá thị giác của người dùng |

## 5. Việc cần quyền của chủ sở hữu

1. Mời tài khoản vào Vercel/Render (read) để đọc build log → đóng Q14 và ghi deployed commit.
2. Quyết định có seed/kiểm thử trên DB production hay dùng DB test riêng cho smoke đầy đủ.
3. Chốt rubric/deadline (Q03) trước khi hoàn thiện báo cáo/slide chính thức.
4. Review và merge PR; merge `main` sẽ kích hoạt deploy production nên chỉ thực hiện khi nhóm đồng ý.
