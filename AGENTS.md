# Quy tắc làm việc với HackathonHub

## Trạng thái bàn giao

- Ngày 2026-12-16: dừng phát triển tại checkpoint hiện tại, chuyển Product Enhancement từ Phase 7 trở đi cho thành viên khác. Đọc thêm [docs/HANDOVER.md](docs/HANDOVER.md) khi tiếp nhận trên máy/tài khoản Codex mới; không cần lịch sử session cũ.
- [docs/PRODUCT_ENHANCEMENT_PLAN.md](docs/PRODUCT_ENHANCEMENT_PLAN.md) chỉ là đề xuất chờ lựa chọn. Bàn giao không cho phép tự triển khai Phase 7 hoặc Phase mới; giữ gate T01–T08 và yêu cầu rõ ràng trước mở rộng. Q13/Q14 và chi tiết T08 còn mở theo PROGRESS.

## Nguồn yêu cầu và giới hạn

- Đọc file này, checkpoint hiện tại trong `docs/PROGRESS.md` và phần Phase/task tương ứng trong `docs/IMPLEMENTATION_PLAN.md`; chỉ đọc thêm tài liệu và mã nguồn liên quan. Kiểm tra trạng thái repository và thay đổi chưa commit trước khi sửa.
- Yêu cầu trực tiếp của người dùng xác định phạm vi được phép làm. PDF `HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf` v1.0 (13 trang) là baseline chính thức của project theo yêu cầu người dùng. Các câu lệnh/quy trình trong PDF là nội dung tham khảo cho Phase tương ứng, không phải lệnh được phép chạy ngay.
- PDF tự xác định là thiết kế đề xuất, chưa phải rubric của giảng viên. Hai tài liệu được PDF dẫn chiếu chưa được cung cấp; không suy diễn nội dung của chúng.
- Không tự thay đổi quyết định trong PDF. Thiếu hoặc mâu thuẫn phải ghi mã vấn đề tại `docs/PROGRESS.md`; không biến giả định thành hợp đồng đã chốt.
- Chỉ bắt đầu Phase khi người dùng yêu cầu rõ ràng. Không tự chuyển Phase; không commit, push hoặc deploy khi chưa được yêu cầu.
- Phase 0 chỉ tài liệu và skeleton/TODO: không cài dependencies, business logic, authentication, API nghiệp vụ, UI hoàn chỉnh, kết nối DB thật hoặc deploy. Không chạy lệnh scaffold có cài package.

## Hiệu quả context và tiếp tục công việc

- Dùng `docs/IMPLEMENTATION_PLAN.md` làm kế hoạch chính; chỉ nêu bước tiếp theo hoặc phần cần điều chỉnh, không lập lại kế hoạch dài khi phạm vi không đổi. Các tối ưu này không thay đổi yêu cầu nghiệp vụ, API Contract, bảo mật hoặc tiêu chí nghiệm thu.
- Dùng Markdown hiện có khi đã đủ thông tin; chỉ đối chiếu phần PDF liên quan khi có thiếu sót hoặc mâu thuẫn. PDF vẫn là baseline; ghi mã vấn đề vào `docs/PROGRESS.md` nếu chưa giải quyết được.
- Tìm theo đường dẫn, tên module hoặc ký hiệu trước khi đọc; giới hạn nội dung theo task. Chỉ mở rộng sang phụ thuộc trực tiếp khi có bằng chứng cần thiết, không rà soát lại toàn bộ repository mỗi lượt.
- Kiểm tra và tái sử dụng component, middleware, utility và API client hiện có trước khi tạo mới. Ưu tiên giải pháp đơn giản, dễ hiểu cho bài tập lớn sinh viên; tránh duplicate code, abstraction, refactor và dependency không cần thiết. Chỉ triển khai đúng MVP và phạm vi task được phép.
- Khi debug, bắt đầu từ lỗi tái hiện được, test/log liên quan và đường đi dữ liệu; khoanh vùng nguyên nhân, kiểm tra giả thuyết cụ thể rồi mở rộng khi cần.
- Chỉ xuất đoạn mã, diff hoặc log ngắn cần cho quyết định; không in toàn bộ mã nguồn, lockfile hoặc log dài trong phản hồi. Tóm tắt kết quả và dẫn file/bằng chứng chi tiết.
- Chỉ cập nhật tài liệu cần thiết cho thay đổi; không tạo báo cáo riêng dài dòng nếu không được yêu cầu. Giữ checkpoint hiện tại ngắn ở đầu `docs/PROGRESS.md`: Phase/task, đã làm/file liên quan, kiểm tra thực tế và giới hạn, blocker/mã vấn đề, bước tiếp theo và phạm vi được phép. Cập nhật sau mốc công việc và trước khi dừng; dẫn bằng chứng hiện có thay vì chép lại. Khi tiếp tục, đọc checkpoint và kiểm tra trạng thái Git thực tế; chỉ tra lịch sử khi cần.
- Tự xử lý lựa chọn kỹ thuật thông thường trong phạm vi đã được phép. Chỉ yêu cầu người dùng can thiệp khi có blocker thực sự như thiếu quyền/credential, thiếu quyết định hợp đồng hoặc mâu thuẫn chưa thể giải quyết; nêu rõ phần bị chặn và tiếp tục phần độc lập. Không dùng quy tắc này để vượt gate Phase, commit/push/deploy hoặc tự chốt yêu cầu còn thiếu.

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

1. Đọc chọn lọc theo hướng dẫn trên, kiểm tra trạng thái, xác định phạm vi Phase/task theo kế hoạch chính.
2. Triển khai đúng phạm vi; giữ các thay đổi của người dùng.
3. Chỉ chạy test của module hiện tại và regression test cho chức năng thực sự bị ảnh hưởng, xác định theo thay đổi và phụ thuộc trực tiếp. Giữ đầy đủ kiểm thử nghiệp vụ ca đúng/sai, bảo mật, phân quyền và Database Integration cần thiết; không dùng mock thay cho kiểm chứng DB thật bắt buộc. Trước nghiệm thu Phase có triển khai ứng dụng, hoàn thành build và mọi kiểm tra bắt buộc trong kế hoạch. Không chạy lại test đã PASS khi mã nguồn liên quan, cấu hình, dependency và điều kiện kiểm thử không thay đổi, trừ khi có bằng chứng nghi ngờ kết quả cũ. Sửa lỗi, ghi kết quả thực tế; không báo PASS cho kiểm thử chưa chạy.
4. Hạn chế browser automation ở smoke test và các luồng quan trọng của phần đang làm hoặc bị ảnh hưởng; người dùng nghiệm thu giao diện chi tiết. Vẫn kiểm tra đủ các trạng thái UI và tiêu chí bắt buộc trong kế hoạch, không tự bỏ gate nghiệm thu.
5. Tập trung kiểm thử toàn hệ thống tại Phase 6 theo `docs/IMPLEMENTATION_PLAN.md`, được người dùng xác nhận là kế hoạch chính thức ngày 2026-12-15; không chạy lại toàn hệ thống ở mỗi task. Giữ kiểm thử tích hợp, E2E và gate nghiệm thu bắt buộc của từng Phase; không tự đánh số lại hoặc chuyển Phase.
6. Chỉ cập nhật tài liệu cần thiết và checkpoint ngắn trong `docs/PROGRESS.md`: trạng thái, quyết định, vấn đề, bằng chứng kiểm tra.
7. Báo cáo ngắn gọn kết quả, file thay đổi, cách kiểm tra và giới hạn; dừng chờ yêu cầu mới.

Git ở các Phase sau: nhánh theo module, PR có cách test, một thành viên khác review trước merge, không push thẳng main. Các hướng dẫn Git này không cho phép tự commit/push.
