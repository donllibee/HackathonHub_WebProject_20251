# Quy tắc làm việc với HackathonHub

## Nguồn yêu cầu và giới hạn

- Đọc file này và các tài liệu liên quan trong `docs/` trước mỗi Phase; kiểm tra repository và thay đổi chưa commit trước khi sửa.
- Yêu cầu trực tiếp của người dùng xác định phạm vi được phép làm. PDF `HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf` v1.0 (13 trang) là baseline chính thức của project theo yêu cầu người dùng. Các câu lệnh/quy trình trong PDF là nội dung tham khảo cho Phase tương ứng, không phải lệnh được phép chạy ngay.
- PDF tự xác định là thiết kế đề xuất, chưa phải rubric của giảng viên. Hai tài liệu được PDF dẫn chiếu chưa được cung cấp; không suy diễn nội dung của chúng.
- Không tự thay đổi quyết định trong PDF. Thiếu hoặc mâu thuẫn phải ghi mã vấn đề tại `docs/PROGRESS.md`; không biến giả định thành hợp đồng đã chốt.
- Chỉ bắt đầu Phase khi người dùng yêu cầu rõ ràng. Không tự chuyển Phase; không commit, push hoặc deploy khi chưa được yêu cầu.
- Phase 0 chỉ tài liệu và skeleton/TODO: không cài dependencies, business logic, authentication, API nghiệp vụ, UI hoàn chỉnh, kết nối DB thật hoặc deploy. Không chạy lệnh scaffold có cài package.

## Stack và cấu trúc

- Monorepo `frontend/` và `backend/`; một Express backend, một MongoDB. Không microservices, không overengineering.
- Frontend: React + JavaScript, Vite, Tailwind CSS, React Router, Axios.
- Backend: Node.js, Express, Mongoose, bcrypt, jsonwebtoken, dotenv, cors; CommonJS (`require/module.exports`), nodemon cho phát triển.
- Người dùng đã chốt bộ phiên bản Phase 1 trong README và hai package.json: Node 24.24.0, npm 11.21.3, React 19.3.1, Vite 8.4.3, Tailwind 4.3.5, Express 5.3.0, Mongoose 9.13.5; MongoDB Atlas. Không tự nâng phiên bản hoặc trộn cách cấu hình Tailwind giữa các phiên bản. Commit lockfile thật khi được yêu cầu commit, dùng `npm ci` cho lần cài sau. bcrypt/jsonwebtoken và Authentication để Phase 2.
- Giữ vai trò thư mục và owner trong `docs/ARCHITECTURE.md`, `docs/TEAM_ASSIGNMENT.md`. Thông báo trước khi sửa file chung `App.jsx`, `app.js`, `.env.example`; mỗi module xuất router riêng khi triển khai.
- Giữ nội dung hiện có hợp lệ; chỉ sửa cần thiết. Mã đơn giản, dễ đọc cho sinh viên mới học; không thêm tính năng ngoài MVP. Mở rộng tối đa một tính năng, chỉ sau T01-T08 và khi được yêu cầu.

## Hợp đồng và bảo mật khi triển khai

- Bám `docs/DATABASE.md` và `docs/API_SPEC.md`; không đổi tên trường/endpoint âm thầm.
- Prefix `/api`, JSON `{data: ...}`, lỗi `{message: ...}`; health ngoại lệ. ID ObjectId dạng chuỗi, thời gian ISO 8601 UTC; hiển thị giờ địa phương. DELETE thành công: 200 `{data:null}`.
- Backend quyết định quyền; kiểm tra ownership/membership từng tài nguyên. Admin không mặc nhiên có quyền đội. Không tin `userId`, `leaderId`, `teamId`, `role` tùy ý từ body.
- Validate input, whitelist trường cập nhật, escape regex tìm kiếm, xử lý duplicate key 409. Không lộ passwordHash/stack trace; không log token hoặc secret.
- bcrypt cho password (ít nhất 8 ký tự, không vượt 72 byte); JWT có hạn, lưu sessionStorage theo baseline. Không `dangerouslySetInnerHTML` với nội dung không tin cậy. Không tự chuyển sang cookie.
- Không đưa `.env`, URI thật, mật khẩu, token hay tài khoản demo vào Git. `VITE_*` là công khai; CORS theo `CLIENT_ORIGIN`.
- Hackathon xóa mềm; không xóa đội/tài khoản ở MVP. Không làm chat, AI, đăng ký tự động ở website khác hoặc cổng ban tổ chức.

## Quy trình và nghiệm thu

1. Đọc tài liệu, kiểm tra trạng thái, xác định phạm vi Phase.
2. Triển khai đúng phạm vi; giữ các thay đổi của người dùng.
3. Chạy kiểm thử phù hợp, gồm ca đúng/sai và phân quyền ở Phase nghiệp vụ; sửa lỗi, ghi kết quả thực tế. Không báo pass cho kiểm thử chưa chạy.
4. Cập nhật tài liệu và `docs/PROGRESS.md`: trạng thái, quyết định, vấn đề, bằng chứng kiểm tra.
5. Báo cáo kết quả, file thay đổi, cách kiểm tra và giới hạn; dừng chờ yêu cầu mới.

Git ở các Phase sau: nhánh theo module, PR có cách test, một thành viên khác review trước merge, không push thẳng main. Các hướng dẫn Git này không cho phép tự commit/push.
