# Tiến độ dự án

Cập nhật: 2026-12-15 (Asia/Saigon). Baseline: PDF v1.0, 13 trang; yêu cầu người dùng chỉ Phase 0.

## Trạng thái Phase

| Phase | Trạng thái | Ghi chú |
| --- | --- | --- |
| 0 Project Initialization | Hoàn thành | Đọc nguồn, chuẩn hóa 9 Markdown, tạo skeleton/env/gitignore, kiểm tra tĩnh |
| 1 Nền tảng local | Chưa bắt đầu | Chờ yêu cầu mới và chốt phiên bản |
| 2 Auth | Chưa bắt đầu | Không triển khai sớm |
| 3 Hackathon | Chưa bắt đầu | Không triển khai sớm |
| 4 Team/Task | Chưa bắt đầu | Không triển khai sớm |
| 5 Registration/Dashboard | Chưa bắt đầu | Không triển khai sớm |
| 6 Tích hợp/deploy/bàn giao | Chưa bắt đầu | Cần yêu cầu deploy rõ ràng |
| 7 Mở rộng tùy chọn | Chưa chọn | Tối đa một sau T01-T08 |

Phase 1-7 là kế hoạch đề xuất từ thứ tự tích hợp PDF, không có quyền tự thực hiện.

## Khảo sát và kết quả Phase 0

- Repository ban đầu chỉ có README (tiêu đề và mô tả tiếng Anh) cùng PDF chưa được Git theo dõi; không có mã, manifest hoặc AGENTS hiện hữu. Giữ nguyên PDF và hai dòng README ban đầu, bổ sung tài liệu phía sau.
- Đọc nội dung đủ 13 trang bằng giải nén stream PDF và bảng ToUnicode với Python standard library có sẵn; không cài công cụ. Một số ký tự trong chú thích lệnh monospace không có Unicode mapping; không dùng chúng để suy diễn yêu cầu. Không có Poppler/pdfplumber/pypdf trong môi trường, chưa render/đối chiếu ảnh trang; đây là giới hạn kiểm tra hình thức, không báo đã kiểm tra trực quan.
- Tạo AGENTS, README cập nhật, 7 file docs bắt buộc; schema/API/quyền/owner có dẫn trang PDF. Ghi rõ phần còn thiếu, không chọn thay nhóm.
- Tạo đúng cây frontend/backend trang 2, file sở hữu module trang 6-10 là TODO, thư mục rỗng có .gitkeep. Manifest chỉ metadata, chưa dependencies/scripts/version công cụ. Chưa tạo cấu hình Vite/Tailwind phụ thuộc phiên bản; chưa có lockfile.
- Env mẫu dùng giá trị rỗng cho URI/secret, không credential. Không tạo `.env` thực, không cài package, không DB/Auth/business logic/UI hoàn chỉnh/deploy; không commit/push.

## Quyết định và căn cứ

| ID | Nội dung | Căn cứ / trạng thái |
| --- | --- | --- |
| D01 | PDF là baseline project; yêu cầu hiện tại giới hạn Phase 0 | Người dùng; PDF tự nói chưa phải rubric giảng viên |
| D02 | React/JS/Vite/Tailwind; Express CommonJS/Mongoose/MongoDB, một backend | PDF trang 2-3, đã thống nhất |
| D03 | JWT sessionStorage, quyền Admin độc lập Leader/Member | PDF trang 6, 8; thời hạn JWT chưa chốt |
| D04 | Archive Hackathon; không xóa đội/tài khoản; registration thủ công | PDF trang 5, đã thống nhất |
| D05 | Schema/API giữ tên trường/path; chi tiết thiếu ghi Q, không tự lấp | Yêu cầu người dùng |
| D06 | Phase 1-7 có gate, dừng sau mỗi Phase; lộ trình 4 tuần gốc giữ riêng | Đề xuất tổ chức triển khai, không đổi phạm vi |
| D07 | File khung chỉ TODO, manifest không deps/scripts; không scaffold/cài | Giới hạn Phase 0; scripts đích ghi ở ARCHITECTURE |
| D08 | Ví dụ list {data:[...]} trang 4 là envelope minh họa; list thật {data:{items,total,page,limit}} | Hợp đồng chi tiết trang 7; cần nhóm biết để tránh dùng sai |

## Vấn đề cần thống nhất

Tất cả đang mở; không ngăn hoàn thành tài liệu Phase 0. Chốt trước phần triển khai phụ thuộc và cập nhật đồng bộ các tài liệu.

| ID | Nội dung chưa rõ / thiếu | Người phối hợp / trước khi |
| --- | --- | --- |
| Q01 | Tên 4 thành viên, URL repo/quyền collaborator; hậu tố học kỳ 20251 hay 20261 | Cả nhóm; giữ tên hiện tại, trước bàn giao |
| Q02 | Node LTS/npm/Vite/Tailwind và phiên bản package cụ thể tương thích; cách cài Tailwind | TV1/TV2; trước Phase 1 cài dependencies |
| Q03 | Deadline/rubric thật, ngày bắt đầu kế hoạch 4 tuần; hai tài liệu tham khảo chưa cung cấp | Cả nhóm/giảng viên; trước chốt lịch/bàn giao |
| Q04 | Tài khoản DB/test DB, host FE/BE, hạn mức/network; nguồn dữ liệu mở rộng và chọn tối đa một tính năng | TV2/TV4 và nhóm; DB trước Phase 1, hosting trước deploy, mở rộng sau MVP |
| Q05 | Required/default/nullable và độ dài từng field; allowlist PATCH chính xác; default Task status; validation ngày/giới hạn text; có cho Task deadline quá khứ không | Owner model + TV2; trước model/API tương ứng |
| Q06 | Public archived detail 404 nhưng dữ liệu cũ phải xem qua API riêng: chỉ summary ở registration/team đã đủ hay cần full detail? Admin detail/khôi phục archive chưa có endpoint | TV1/TV3/TV4; trước tích hợp archived, không tự thêm endpoint |
| Q07 | page mặc định, sort, parse openOnly, mốc hạn bằng now; query admin/list shape; policy ID sai và 403/404 tài nguyên không thuộc mình; DELETE lặp lại | TV1/TV2 + owner; trước từng API |
| Q08 | Shape user register/login, record/populate/summary; phần tử upcomingDeadlines/recentTasks; JWT expiry thực tế; tên biến seed admin, route UI Auth; cách xử lý field cấm | TV2 + owner; trước Auth/API/UI phụ thuộc |
| Q09 | Quy tắc một đội/người/cuộc thi kiểm tra backend có race; mức bảo đảm concurrency trong MVP và giải pháp trước mở rộng | TV2/TV3; trước nghiệm thu cạnh tranh đồng thời, không tự thêm transaction |
| Q10 | upcomingDeadlines chỉ nói hạn cuộc thi chưa qua, Task chưa done: Task quá hạn có vào không? Tie-break sort/round progress chưa chốt | TV3/TV4; trước Dashboard |

## Kiểm tra nghiệm thu Phase 0

- Kiểm tra đủ 9 Markdown bắt buộc và các thư mục PDF; package.json parse được, không dependencies/scripts.
- Kiểm tra link Markdown nội bộ trỏ file tồn tại; các file source chỉ comment TODO, không import/require/listen/connect/API thực thi.
- Kiểm tra git diff --check và diff README; PDF không sửa. .gitignore che env thật và thư mục generated, vẫn theo dõi env.example/.gitkeep.
- Đối chiếu đủ 26 endpoint theo bảng PDF: Auth 4, Hackathon 6, Team 5, Task 5, Registration 4, Dashboard 1, health 1; không đếm biến thể query thành endpoint.
- Chưa chạy build/unit/integration/E2E/T01-T08 vì chưa có ứng dụng hoặc dependencies. Không dùng kết quả kiểm tra tĩnh thay cho nghiệm thu chức năng.

Kết quả thực tế: PASS đủ 9 Markdown, 14 link nội bộ, 2 manifest JSON hợp lệ, 45 file source chỉ comment TODO và các thư mục theo PDF; 25 endpoint nghiệp vụ + health = 26. `git diff --check` không báo lỗi. Đã kiểm tra `.env`/node_modules/dist bị ignore, `.env.example` và `.gitkeep` không bị ignore. Không có lockfile hoặc `.env` thực. Kiểm tra nội dung file mới không có whitespace cuối dòng. Tổng cộng 63 file mới và 1 README bổ sung (không tính PDF có sẵn). File trích xuất tạm đã được dọn, PDF nguồn giữ nguyên. Phase 0 hoàn thành; dừng, không chuyển Phase 1.
