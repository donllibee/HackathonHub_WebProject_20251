# Slide và kịch bản demo

Ngày: 2026-12-16. Khung nội dung để nhóm chỉnh theo rubric thực tế (Q03 chưa có). Mọi số liệu phải khớp báo cáo kỹ thuật trong repo; không thêm ảnh/nhãn chưa chụp.

## 1. Dàn slide đề xuất (12 slide, 10–12 phút)

| # | Tiêu đề | Nội dung chính | Nguồn trong repo |
| --- | --- | --- | --- |
| 1 | HackathonHub | Bài toán: sinh viên rải thông tin cuộc thi ở nhiều nơi, khó theo dõi hạn và việc nhóm | [PROJECT_SPEC](PROJECT_SPEC.md) |
| 2 | Phạm vi MVP | 4 nhóm chức năng: khám phá/quản trị, xác thực, đội–việc, lưu–dashboard; giới hạn có chủ đích | [README](../README.md) |
| 3 | Kiến trúc | Sơ đồ SPA → Express `/api` → MongoDB; JWT + middleware quyền | [ARCHITECTURE](ARCHITECTURE.md) |
| 4 | Công nghệ | React/Vite/Tailwind, Express/Mongoose, JWT/bcrypt, Vercel/Render/Atlas | README bảng phiên bản |
| 5 | Thiết kế DB | 5 collection, ER diagram, 4 quyết định: unique index, transaction, xóa mềm, ISO UTC | [DATABASE](DATABASE.md) |
| 6 | API | 26 endpoint, quy ước `{data}`/`{message}`, phân quyền theo tài nguyên | [API_SPEC](API_SPEC.md) |
| 7 | Bảo mật | Whitelist input, ownership/membership, bcrypt 12, JWT 2h, CORS, không render HTML lạ | [BAO_CAO_BTL](BAO_CAO_BTL.md) §6 |
| 8 | Khó khăn & cách xử lý | Race tạo đội/giao Task → unique index + transaction + version; CORS/origin; SPA deep link | PROGRESS checkpoint Phase 4 |
| 9 | Kiểm thử | Ma trận T01–T08, số check theo từng Phase, giới hạn từng lượt | [BAO_CAO_BTL](BAO_CAO_BTL.md) §8 |
| 10 | Kết quả online | HTTPS, health, CORS, SPA refresh, console sạch; phần còn mở (Q14) | [6E](PHASE_6E_LIVE_VERIFICATION.md) |
| 11 | Cải tiến đã làm | U01–U04 + F01: design token, mobile, confirm, tách lỗi, đồng bộ trạng thái Lưu | [PRODUCT_ENHANCEMENT_PLAN](PRODUCT_ENHANCEMENT_PLAN.md) |
| 12 | Kết luận & hướng phát triển | Việc còn lại: quên mật khẩu, lọc nâng cao, kéo thả Task, minh chứng/rubric | [HANDOVER](HANDOVER.md) §5 |

## 2. Kịch bản demo (10 phút)

Chuẩn bị trước: hai tài khoản demo (một Trưởng nhóm, một Thành viên) và một tài khoản Admin, **tạo ngoài Git**, lưu trong password manager nhóm. Dữ liệu demo: 2–3 cuộc thi còn hạn, 1 cuộc thi đã hết hạn, 1 đội có 3 Task ở ba trạng thái.

| Thời lượng | Việc làm | Điểm cần nói |
| --- | --- | --- |
| 0:00–1:00 | Mở trang chủ khi chưa đăng nhập, gõ tìm kiếm, đổi bộ lọc, phân trang | Bộ lọc giữ trong URL nên chia sẻ/refresh được |
| 1:00–2:00 | Mở chi tiết: thông tin, hạn đăng ký, nút đăng ký chính thức | Hệ thống không đăng ký hộ; link ngoài mở tab mới an toàn |
| 2:00–3:00 | Bấm “Đăng nhập để lưu” → đăng nhập → quay lại đúng trang | Ngữ cảnh được giữ, không mất chỗ đang xem |
| 3:00–4:00 | Lưu cuộc thi, F5, mở lại card + chi tiết | Trạng thái Lưu đọc một lần, đồng bộ giữa card và chi tiết |
| 4:00–5:00 | Trang Đã lưu: đổi trạng thái, thử Bỏ lưu rồi **Hủy** ở hộp xác nhận | Hủy không gửi request; chỉ thao tác đã xác nhận mới thực thi |
| 5:00–7:00 | Đăng nhập Trưởng nhóm: tạo Task, giao thành viên, đổi trạng thái, xem tiến độ và quá hạn | Kanban theo trạng thái; tiến độ tính từ Task done |
| 7:00–8:00 | Đăng nhập Thành viên: chỉ đổi được Task của mình, không thấy nút xóa | Phân quyền kiểm ở backend, không chỉ ẩn nút |
| 8:00–9:00 | Dashboard: số liệu, deadline cần chú ý, Task gần đây | Số liệu lấy từ bạn là thành viên đội hiện tại |
| 9:00–10:00 | Admin: sửa một cuộc thi, lưu trữ; mở tab ẩn danh xác nhận cuộc thi đã ẩn | Xóa mềm giữ dữ liệu đội/registration cũ |

## 3. Phương án dự phòng

1. Mạng/hosting lỗi: chạy local theo [HANDOVER](HANDOVER.md) §2 (backend + Atlas/local replica set, frontend dev), demo trên `localhost`.
2. Không tạo được tài khoản mới do email: dùng tài khoản demo đã chuẩn bị; mật khẩu nằm ngoài repo.
3. DB online rỗng: dùng bộ dữ liệu demo local đã seed (`npm run seed:hackathons`) thay vì seed production.
4. Ảnh chụp dự phòng: chụp từ bản local đúng luồng, che mọi token/URI/secret trước khi đưa vào slide.

## 4. Việc phải chốt trước khi bảo vệ

- Rubric/deadline thật và thời lượng trình bày (Q03).
- Tên thành viên, người trình bày từng phần (Q01/TEAM_ASSIGNMENT).
- Bộ ảnh/log minh chứng chính thức theo yêu cầu của giảng viên.
