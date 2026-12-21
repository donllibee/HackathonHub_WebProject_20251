# Đặc tả dự án

Nguồn: PDF v1.0, trang 1, 5-13. Phase 0 chuẩn hóa yêu cầu đã hoàn thành; Phase 1 Foundation đã triển khai/kiểm thử với Atlas thật và được người dùng nghiệm thu thành công. Tài liệu này mô tả yêu cầu nghiệp vụ đích, không xác nhận nghiệp vụ đã chạy.

## Mục tiêu

Bài tập lớn Công nghệ Web và dịch vụ trực tuyến của nhóm 4 sinh viên Đại học Bách khoa Hà Nội. Xây dựng ứng dụng full-stack giúp sinh viên khám phá Hackathon, tự theo dõi đăng ký và quản lý công việc đội thi. Ưu tiên chạy thật, dễ hiểu, dễ kiểm thử và triển khai online ở Phase sau.

## MVP

| Module | Chức năng và kết quả |
| --- | --- |
| Tài khoản | Register/login/logout, xem và sửa tên profile; User/Admin cấp hệ thống |
| Hackathon | Danh sách, tìm theo tên, lọc topic/format/openOnly, phân trang, chi tiết; Admin thêm/sửa/lưu trữ |
| Registration | Lưu cuộc thi, mở link chính thức, cập nhật thủ công saved/preparing/registered, bỏ lưu |
| Team | Tạo đội gắn Hackathon, Leader thêm tài khoản có sẵn qua email, xóa thành viên đủ điều kiện; xem đội của mình |
| Task | Kanban todo/in_progress/done; Leader CRUD/giao việc/deadline; Member đổi status việc của mình |
| Dashboard | Số cuộc thi lưu/đã đăng ký, Task được giao/đã done, tối đa 5 deadline và 5 Task gần đây |

Registration chỉ là khai báo của người dùng, không có xác nhận của ban tổ chức. Đội không tự đăng ký bên ngoài. MVP nhập tay dữ liệu Hackathon qua Admin; seed 8-12 cuộc thi minh họa có cả hết hạn, không gán sai thông tin sự kiện thật.

## Quy tắc nghiệp vụ cốt lõi

- Mỗi người tối đa một đội trong cùng một Hackathon; Leader nằm trong memberIds và không bị xóa. Không xóa đội/tài khoản trong MVP.
- Chỉ Leader thêm/xóa thành viên; tài khoản phải tồn tại, không trùng đội/cùng cuộc thi. Cần trao đổi đồng ý ngoài hệ thống trước khi thêm, chưa có lời mời trong app.
- Muốn xóa thành viên phải giao lại mọi Task còn gán cho họ, nếu chưa thì 409 (không chỉ Task chưa done).
- Task phải thuộc đúng đội trong URL; assignee phải là thành viên. Member không đổi title/assignee qua endpoint status.
- Tiến độ = done/tổng Task × 100%; đội không có Task hiển thị 0%. Quá hạn khi dueDate < hiện tại và status khác done.
- Hackathon archived ẩn khỏi API công khai; đăng ký/đội cũ vẫn giữ dữ liệu qua API riêng. Không lưu hoặc tạo đội mới với Hackathon archived.
- Chi tiết schema, quyền và công thức Dashboard: [DATABASE](DATABASE.md), [API_SPEC](API_SPEC.md).

## Vai trò

Guest xem Hackathon công khai và đăng ký/đăng nhập. User quản lý profile, registration của chính mình, tạo đội và xem dashboard cá nhân. Admin quản lý Hackathon, không tự có quyền đội. Leader/Member là quan hệ trong từng đội, độc lập role hệ thống. Xem ma trận quyền tại API_SPEC.

## Mở rộng và ngoài phạm vi

Chỉ cân nhắc tối đa một tính năng sau khi MVP đạt T01-T08 và có yêu cầu mới:

- Đồng bộ đa nguồn tự động (2026-12-21): scheduler chạy lúc startup và mỗi 12 giờ, không cần Admin bấm; 13 nguồn công khai có adapter riêng (Devpost, MLH, Devfolio, Hack Club, Unstop, DoraHacks, ETHGlobal, TAIKAI, HackQuest, All Hackathons, Eventbrite, Hack2skill, HackHQ); tránh trùng theo `(source, sourceId)`/`sourceUrl` và trùng chéo theo tiêu đề + ngày; lỗi mạng của một nguồn không ảnh hưởng nguồn khác và giữ dữ liệu cũ. (Các nền tảng không có API/webhook công khai ổn định nên dùng scheduler polling.)
- Kéo thả giữa 3 cột bằng PATCH status, lỗi trả lại cột cũ.
- WebSocket chỉ đồng bộ Task trong đội đã xác thực; REST ghi DB, reconnect fetch lại.

Không chat, AI, tự đăng ký website khác, cổng ban tổ chức, microservices. Không yêu cầu Docker/CI/CD, biểu đồ phức tạp hoặc thư viện notification. Cookie HttpOnly/CSRF chỉ là khả năng tương lai trong PDF, không thay sessionStorage của MVP.

## Yêu cầu chất lượng và bàn giao

UI responsive desktop/mobile, loading/empty/error, xác nhận xóa/lưu trữ. Backend validate và kiểm tra quyền, dữ liệu còn sau reload. Không lộ dữ liệu đội/người dùng khác. HTTPS khi deploy, SPA refresh hoạt động. PR nghiệp vụ có test đúng/sai, người review, cách test và không secret.

Bàn giao cuối kỳ: repo và đóng góp từng người, README/cấu hình mẫu, link FE/BE, báo cáo (mục tiêu, Use Case, kiến trúc, DB, API, UI, bảo mật, test, kết quả, hạn chế), slide/demo. Tài khoản demo cung cấp qua kênh phù hợp; repo public chỉ nếu môn yêu cầu.

Demo: Admin tạo Hackathon → User tìm/lưu/mở link → Leader tạo đội/thêm Member → tạo Task → Member đổi status → Dashboard cập nhật → minh họa HTTP request và một ca phân quyền.

PDF chưa phải rubric giảng viên. Deadline, tên nhóm viên, hậu tố học kỳ và những chi tiết hợp đồng còn thiếu được theo dõi tại [PROGRESS](PROGRESS.md); không tự bổ sung yêu cầu từ hai tài liệu tham khảo chưa được cung cấp.
