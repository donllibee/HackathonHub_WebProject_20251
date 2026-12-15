# Phase 5 — Registration & Dashboard

Ngày 2026-12-15 (Asia/Saigon). Nhánh `feature/registration-dashboard`, nền main `6f2889b` đã merge PR #4 Team/Task; working tree sạch trước triển khai. Không commit/push/deploy/chuyển Phase 6. Q06–Q08 kỹ thuật được chốt theo ủy quyền; Q10 người dùng xác nhận gồm Task quá hạn chưa done. Contract chi tiết tại [API_SPEC](API_SPEC.md).

## Kết quả thực tế

| Kiểm tra | Dữ liệu/bước và expected | Actual |
| --- | --- | --- |
| T04 HTTP/DB | User/owner, User khác, Admin, guest; lưu/default saved, trùng 409, ownership 404, status 3 giá trị, bỏ lưu 200/null và lặp 404; invalid/overposting/query/ID 400 | PASS trong 55 HTTP/Atlas checks; unique race hai POST cùng user/cuộc thi cho đúng 201 + 409; DB xác nhận status và deletion |
| Archived | Lưu rồi archive bằng fixture; public detail 404, summary vẫn có qua registrations; update status được, không lưu mới archived; cuộc thi hết hạn chưa archived vẫn lưu được | PASS HTTP/Atlas; browser thấy “Đã lưu trữ”, title/deadline/link và status |
| T07 HTTP/DB | 9 registrations, 8 Task trong đội hiện tại (1 done), fixture Task sai đội/sai assignee; counts 9/1/8/1; guest 401/Admin không bypass; reload cùng kết quả | PASS; recent <=5 đúng updatedAt giảm/_id tăng; không lộ Task ngoài phạm vi |
| Deadline merge | Cuộc thi registered/archived/hết hạn bị loại; Task done bị loại, quá hạn chưa done có mặt; gộp Task/Hackathon rồi sort/limit 5, tie type/_id | PASS cả danh sách chỉ Task, chỉ Hackathon và hỗn hợp có cùng deadline; so sánh ID mong đợi |
| Local/regression | `backend: npm test` | 27/27 PASS; sửa test Foundation lỗi thời coi registrations là endpoint chưa triển khai |
| Startup | Chờ DB và index Registration trước listen, lỗi config/DB không mở cổng | 16 Foundation tests PASS lại sau thay đổi startup; bổ sung assertion chờ index vào test hiện hữu rồi chạy riêng test đó PASS. Probe startServer thật trên Atlas test: health 200, unique index tồn tại PASS |
| Production | `frontend: npm run build` | PASS, Vite 8.4.3, 109 modules |
| Browser smoke | Edge InPrivate, frontend :5177/backend :5005, Atlas test; guest `/my-hackathons` → login; login fixture → empty; list Lưu → busy/Đã lưu; đổi registered → reload | PASS; status cũng được truy vấn DB trực tiếp xác nhận |
| Browser Dashboard | Count 1/1/1/0, Task quá hạn trong deadline/recent; Làm mới/loading; sau reset fixtures, counts 0 và hai danh sách rỗng | PASS |
| Browser lỗi mạng | DevTools Offline → tải lại từng màn hình qua navigation/Làm mới → error/Thử lại; No throttling → retry | PASS cả Registration/Dashboard; đã trả Network bình thường và đóng InPrivate |

Script tái chạy: `cd backend` → `npm run test:registration-dashboard`. Dùng `hackathonhub_auth_test`, credential từ `.env` cục bộ; chỉ cleanup ID/user/team fixture tự tạo, không drop DB. Script assert envelope và không trả passwordHash/__v/stack. 55 là số HTTP checks/race được đếm, các assertion nội dung được chạy thêm trong cùng script; không gọi đó là 55 test case độc lập.

Không thay dependency/lockfile/.env. Browser server riêng trì hoãn 1,2 giây để quan sát loading; không đưa trì hoãn vào app. Fixtures browser/integration đã dọn và server test đã dừng; probe sau cleanup xác nhận User/Hackathon/Registration/Task/Team của browser còn 0. Script/metadata browser tạm được xóa trước bàn giao. Không chạy lại toàn hệ thống hoặc toàn bộ integration Auth/Team không bị thay đổi; giữ bằng chứng Phase trước. Test build hoàn thành trước các thay đổi cuối chỉ ở backend/tests/tài liệu.

Kiểm tra cuối: diff whitespace PASS; 24 file thay đổi/mới đọc UTF-8 hợp lệ, 18 link tài liệu nội bộ hợp lệ; không chứa giá trị secret cấu hình trong source hoặc production assets. Không còn listener test :5005/:5177.

## Nghiệm thu

1. Chạy backend/frontend với cấu hình hiện có, đăng nhập User; bấm Lưu ở list/detail, mở **Đã lưu**, chọn saved/preparing/registered, reload kiểm tra; bấm Bỏ lưu rồi xem lại Dashboard.
2. Xác nhận đăng ký tại link ngoài là thao tác thủ công, link mở tab mới; summary cuộc thi archived vẫn đọc được trong **Đã lưu**. An toàn link được kiểm tra qua schema URL HTTP(S) hiện hữu và thuộc tính target/rel trong mã; không gửi đăng ký tới website bên ngoài khi smoke.
3. Vào **Dashboard** với User có Task: số đếm, overdue, link đội và recent phù hợp. User khác/Admin chỉ thấy dữ liệu của mình; quyền backend đã kiểm chứng bằng HTTP/Atlas.

Không còn blocker Phase 5. UI chi tiết/mobile và thao tác Bỏ lưu bằng browser dành cho người dùng nghiệm thu (API DELETE đã PASS). Chưa kết luận E2E toàn hệ thống/T08/deployment; các phần này thuộc Phase 6 khi được yêu cầu.
