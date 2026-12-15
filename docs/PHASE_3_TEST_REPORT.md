# Kiểm thử và nghiệm thu Phase 3

Ngày 2026-12-15 (Asia/Saigon), nhánh `feature/hackathons`. Hoàn tất kỹ thuật, chờ người dùng nghiệm thu. Chỉ Hackathon Discovery/Admin; không triển khai Phase 4/5, commit/push/deploy. Giữ thay đổi AGENTS/PROGRESS từ task trước.

## Kết quả và phạm vi

- Backend: Hackathon schema/validation, sáu endpoint theo API_SPEC, public ẩn archived, tìm tên literal, topic/format/openOnly, phân trang/sort, Admin tạo/sửa/xóa mềm; tái sử dụng Auth/RBAC và error handler.
- Frontend: `/`, `/hackathons/:id`, `/admin/hackathons`; dùng Axios client/AuthProvider/layout/guards sẵn có. Form thêm/sửa dùng chung, xác nhận lưu trữ; loading/empty/error/retry, hủy request cũ, hiển thị ngày địa phương, nội dung dạng text và link HTTP/HTTPS mở tab mới với noopener/noreferrer. Không có nút Lưu nghiệp vụ trước Phase 5.
- Người dùng đã xác nhận Q05/Q07 trước triển khai; quyết định chi tiết ở API_SPEC/DATABASE, D12 trong PROGRESS. Không tự thêm detail/restore archived.
- Seed: 10 cuộc thi minh họa có ba hết hạn, đủ online/offline/hybrid và ba chủ đề. Đã chạy `npm.cmd run seed:hackathons` vào DB ứng dụng: tạo 10, không ghi đè record sẵn có. URL example.org là dữ liệu minh họa, không phải cổng đăng ký sự kiện thật.

## Bằng chứng kiểm tra thực tế

| Kiểm tra | Thực hiện và kỳ vọng | Kết quả |
| --- | --- | --- |
| Local regression | `cd backend`, `npm.cmd test`: Foundation/Auth + input/model/query Hackathon; chạy không cần Atlas | 26/26 PASS |
| T01 API | `npm.cmd run test:hackathons`: 10 fixtures trong `hackathonhub_auth_test`, public tổng 10; page 2 limit 3 khớp thứ tự; Web/online 4; openOnly 7; literal `.*[x]` chỉ 1; empty 0 | PASS trong 53 HTTP/Atlas checks |
| T02 API | Guest ghi/list admin 401; User 403; expired token 401; Admin tạo 201/sửa 200; sai URL/ngày/enum/whitelist/query 400; ID sai 400, thiếu 404; PATCH kiểm tra ngày cùng record hiện có | PASS trong 53 checks |
| Archive/DB | DELETE 200 data:null, lặp lại 200; public detail/PATCH archived 404; public còn 9, admin vẫn 10 có một archived; dữ liệu tồn tại thật trong Atlas | PASS trong 53 checks |
| Auth regression | `npm.cmd run test:auth`, DB test riêng; đăng ký/login/profile/JWT/RBAC/seed admin, cleanup fixture | 25/25 PASS |
| T01 browser | Edge public list dữ liệu Atlas, tìm `minh họa` + Web + openOnly ra 04/07/10; empty có thông báo; limit=3 chuyển trang 2 ra 04/05/06; detail/reload hiển thị dữ liệu và ngày địa phương | PASS |
| T02 browser | InPrivate với Admin fixture mới: thêm một cuộc thi, sửa title; đổi deadline sang 2028 bị báo quan hệ ngày sai, sửa về 2027 lưu thành công; reload giữ title; lưu trữ có confirm, public q cùng title trả 0 | PASS |
| Browser quyền | Logout rồi mở admin chuyển `/login`; đăng nhập User fixture rồi mở admin hiển thị 403 | PASS |
| Responsive và trạng thái | Edge InPrivate responsive width 400: navbar/bộ lọc/thẻ xuống một cột; 3G tìm kiếm thấy loading rồi 7 kết quả; Offline thấy lỗi và nút retry; No throttling + retry về 10 | PASS |
| Browser persistence | Đọc record UI tạo trực tiếp trong Atlas: title Updated, archived=true; ngày UI 01/01/2027 10:00 và 02/01/2027 10:00 thành UTC 03:00 tương ứng | PASS |
| Seed lặp | Chạy lại seed trên DB test đã có 10 fixtures, không tạo trùng/ghi đè/restore | PASS, tạo 0 |
| Build | `cd frontend`, `npm.cmd run build` sau chỉnh responsive | PASS, 101 modules |
| Tài liệu và diff | Kiểm tra UTF-8/ký tự thay thế, literal URI/JWT nhạy cảm trong 29 file thay đổi/mới; 28 link Markdown nội bộ; `git diff --check` | PASS; .env/lockfiles không thay đổi |
| Cleanup | Integration xóa chỉ IDs tự tạo; browser xóa 2 User, 1 Hackathon qua UI và 10 seed fixtures thuộc lượt test; không drop database, không sửa dữ liệu sẵn có | PASS, 0 fixtures thuộc lượt test còn lại; :5003/:5175 đã dừng |

Lượt local đầu có một test Foundation cũ đòi `/api/hackathons` 404. Đã sửa test để tiếp tục kiểm tra endpoint chưa có `/api/teams`; chạy lại toàn bộ đạt 26/26. Không coi lần lỗi là PASS.

Atlas cần chạy ngoài sandbox mạng hạn chế; lần chạy được cấp quyền đã hoàn tất. Browser connector không khả dụng, native Edge ban đầu lỗi continuation đã phục hồi bằng reset. Profile thường có extension chèn DOM và `runtime.lastError`; đã kiểm tra lại mobile/trạng thái mạng trong InPrivate không có extension. Không thay đổi cấu hình bảo mật trình duyệt hoặc hệ thống.

## Cách người dùng nghiệm thu

1. Chạy backend/frontend theo README với `.env` hiện có; không ghi đè credential. Đã có 10 seed demo trong DB ứng dụng. Nếu cần trên máy/DB mới, chạy `npm.cmd run seed:hackathons` ở backend.
2. Mở `/`: tìm tên, nhập topic chính xác như Web, chọn hình thức, bật còn hạn; đổi bộ lọc phải về trang đầu. Dùng `/?limit=3` để kiểm tra nút trang trước/sau; refresh giữ query. Mở chi tiết kiểm tra mô tả/ngày/link chính thức.
3. Đăng nhập Admin do nhóm quản lý, mở `/admin/hackathons`: thêm dữ liệu hợp lệ, thử ngày/URL sai, sửa và refresh. Lưu trữ có xác nhận, record vẫn nằm trong admin list, biến mất khỏi public và public detail trả 404. Không phục hồi archived qua PATCH.
4. Guest vào Admin phải chuyển login, User vào Admin nhận 403; kiểm tra trực tiếp API vẫn 401/403. Thử mobile 400px, q không khớp, 3G/Offline và retry; trả về No throttling sau test.
5. Chạy ba lệnh test/build ở trên và đối chiếu báo cáo. Tài khoản browser test đã xóa; không có mật khẩu/tài khoản demo để trong Git. Chỉ người dùng xác nhận nghiệm thu và cho phép hành động Git/Phase tiếp theo.

Giới hạn: chưa deploy, chưa thực hiện review bởi thành viên khác, chưa kiểm tra mọi browser; link demo chỉ kiểm tra cấu trúc/an toàn hiển thị, không xác minh đăng ký ở website khác. Không tuyên bố hoàn thành T01-T08 toàn MVP. Không còn blocker triển khai Phase 3.
