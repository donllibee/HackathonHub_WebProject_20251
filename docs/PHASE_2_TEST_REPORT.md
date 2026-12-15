# Phase 2 - Authentication & Authorization

## Checkpoint hiện tại

**Hoàn tất triển khai, kiểm thử kỹ thuật và được người dùng nghiệm thu Phase 2 thành công.** Blocker quyền Atlas đã được giải quyết. Kết quả cuối: 22/22 local tests, 25 integration checks + cleanup, browser E2E và production build PASS. Không có blocker kỹ thuật còn mở.

Nhánh feature/auth từ f2c06df (Phase 1 đã nghiệm thu). Chưa commit/push/merge/deploy. Chưa triển khai Phase 3.

- Đã viết backend User, register/login/me/update name, bcrypt 12 rounds, JWT HS256 2h, auth middleware lấy user hiện tại từ DB và requireAdmin; lỗi input 400, duplicate email 409, token/password sai 401, role sai 403. Không trả passwordHash, không tự nâng role qua request.
- Seed admin CLI qua ADMIN_NAME/ADMIN_EMAIL/ADMIN_PASSWORD. Tài khoản tồn tại bị từ chối, không overwrite hoặc promote. Không tự chạy seed lên database phát triển.
- Frontend /login,/register,/profile, AuthProvider, ProtectedRoute (admin guard cho route placeholder admin), sessionStorage/Bearer/401/logout/expiry, UI responsive và pending/error. Chống response cũ khôi phục user sau logout hoặc xóa token phiên mới.
- JWT_SECRET trống ở .env cục bộ đã được tạo ngẫu nhiên 48 byte; giữ nguyên URI và không in secret. Startup yêu cầu tối thiểu 32 byte. Không đổi secret hiện hữu hợp lệ.

## Quyết định người dùng đã chốt

Name sau trim 1–100 ký tự, email trim/lowercase tối đa 254, password ít nhất 8 Unicode code points và tối đa 72 byte UTF-8 (không trim password). Reject field lạ 400; register chỉ name/email/password, login email/password, patch chỉ name. User JSON {_id,name,email,role}; JWT chứa userId, HS256, 2h. Routes /login,/register,/profile, seed env ADMIN_NAME/ADMIN_EMAIL/ADMIN_PASSWORD. Các phần Q05/Q08 của module khác vẫn mở.

## Kiểm tra thực tế

- bcrypt 6.0.0 native hash: PASS; jsonwebtoken 9.0.3 đã cài, audit lúc install 0 vulnerabilities.
- npm test: 22/22 PASS (16 Foundation/startup + 6 Auth unit). Auth unit kiểm tra validation, serialization/default/enum, expiry/signature, RBAC, token thiếu/sai/hết hạn, lấy role DB thay vì claim và user bị xóa. Startup thiếu/short JWT_SECRET không kết nối DB.
- Frontend production build PASS cả trước và sau sửa race condition. git diff --check PASS; secret scan không tìm credential cục bộ trong file versionable; .env vẫn bị ignore.
- npm run test:atlas: PASS ping/health thật 200 và 503 khi disconnect.
- Lịch sử npm run test:auth bị chặn tạo index trên DB test; người dùng đã cấp quyền readWrite riêng hackathonhub_auth_test và chạy lại PASS 25 checks: role injection/invalid input 400, Unicode >72 byte 400, register 201/lowercase/hash, duplicate 409, sai hoặc unknown account 401, login 200/JWT 7200s, missing/malformed/expired/wrong signature token 401, me/update name, field cấm 400, User gọi test-only Admin endpoint 403, Admin seed/login/RBAC 200, không seed đè tài khoản cũ, không tin role claim, user bị xóa 401. Chạy cuối có xác nhận cleanup còn 0 owned users; không drop DB/collection.
- Browser E2E thật trên frontend :5174/backend :5002, dùng cùng production app và DB test (env override chỉ cho process, không đổi .env): guest /profile redirect Login; register và auto-login; reload giữ session; sửa profile báo thành công và đối chiếu DB thấy tên đã lưu; User bị guard 403; logout redirect Login; login sai có loading/nút disabled rồi error; login đúng; Admin thấy link và vào route quản trị placeholder. Autofill browser từng điền email User, đã nhập lại và xác minh email trước khi ghi nhận ca Admin.
- Xóa đúng 2 tài khoản browser disposable rồi reload phiên Admin: backend 401, UI xóa session và redirect Login kèm thông báo hết hạn. Đây là ca session không còn hợp lệ, không phải chờ JWT 2h thật; JWT hết hạn được kiểm tra qua unit/API. Login viewport 400px được quan sát không tràn/chồng nội dung; khôi phục desktop/đóng DevTools sau kiểm tra. Không lưu mật khẩu test vào browser.
- Có runtime.lastError từ browser profile/extension và console 401 do ca thu hồi phiên chủ động; không tuyên bố console tuyệt đối sạch hoặc đã thử profile sạch/mọi thiết bị. Hai browser fixture đã cleanup và count=0. Không ghi dữ liệu vào DB phát triển.

## Tiêu chí nghiệm thu

| Tiêu chí | Kết quả |
| --- | --- |
| Register/Login/Profile + dữ liệu thật | PASS API integration và browser, hash và không lộ hash |
| Validation/duplicate/không tự chọn role | PASS 400/409 và role user cố định |
| JWT thiếu/sai/hết hạn/user không tồn tại | PASS API/local; browser 401 redirect |
| RBAC | PASS User 403/Admin 200 trên endpoint chỉ tồn tại trong test; UI guard thực |
| Seed Admin an toàn | PASS tạo Admin mới và từ chối email tồn tại trên DB test; không chạy seed DB phát triển |
| sessionStorage/reload/logout/loading/error | PASS browser luồng thật; response race đã xử lý |
| Production build/regression | PASS build và 22 local tests sau thay đổi cuối |
| Dữ liệu/secret/phạm vi | Test riêng, cleanup owned users, không drop DB; .env ignored; chưa Phase 3 |

Người dùng đã nghiệm thu Phase 2 và cho phép commit toàn bộ thay đổi hợp lệ với message `feat: complete phase 2 authentication and authorization`, push feature/auth và tạo PR vào main. Không tự merge/deploy; chỉ tiếp tục Phase 3 khi có yêu cầu mới.

## Kiểm tra thủ công

1. Chạy backend npm run dev và frontend npm run dev, mở localhost:5173/register. Tài khoản đăng ký thủ công được lưu trong DB phát triển; dùng email của bạn, không dùng lại fixture đã dọn.
2. Register → Profile → đổi tên → reload → logout → login sai/đúng. User thường truy cập /admin/hackathons phải thấy 403; guest /profile chuyển /login.
3. Nếu cần Admin thực: tự điền ADMIN_NAME/ADMIN_EMAIL/ADMIN_PASSWORD vào .env cục bộ rồi npm run seed:admin; email phải chưa tồn tại. Không gửi credential trong chat.
4. Backend npm test, npm run test:auth; frontend npm run build. Session hết hạn phải đăng nhập lại; logout không thu hồi JWT đã cấp.
