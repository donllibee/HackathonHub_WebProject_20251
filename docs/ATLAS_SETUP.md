# Cấu hình MongoDB Atlas để hoàn tất Phase 1

Người dùng tự thao tác Atlas và tự điền thông tin nhạy cảm vào `backend/.env`. Không gửi URI/mật khẩu trong chat, screenshot hoặc Git. Máy hiện tại đã kiểm thử kết nối Atlas thành công và được người dùng nghiệm thu Phase 1; hướng dẫn này dùng khi clone máy khác hoặc đổi cấu hình.

## 1. Chuẩn bị Atlas

1. Đăng nhập [MongoDB Atlas](https://cloud.mongodb.com/), chọn/tạo project HackathonHub.
2. Chọn/tạo cluster phù hợp tài khoản và hạn mức. Nếu dùng lựa chọn miễn phí, xác nhận đúng tier và chi phí trước khi tạo; không cần mua dịch vụ cho Foundation. Chờ cluster sẵn sàng.
3. Trong Database Access/Security → Database Users, tạo **database user** dùng password. Đây là tài khoản DB, khác tài khoản đăng nhập Atlas. Giữ password riêng. Cấp `readWrite` chỉ cho database `hackathonhub_dev`, giới hạn cluster cần dùng nếu giao diện hỗ trợ; không cấp quyền quản trị toàn hệ thống.
4. Trong Network Access/IP Access List, thêm **IP công khai hiện tại** của máy chạy backend (Add Current IP Address). Mỗi thành viên làm tương tự cho máy của mình; nếu IP thay đổi cần cập nhật. Không cần mở mọi IP để làm Foundation.
5. Chọn cluster → Connect → Drivers → Node.js, lấy connection string được Atlas cung cấp. Mongoose dùng driver nội bộ, không cần cài package `mongodb` riêng.

## 2. Điền cấu hình cục bộ

Máy khởi tạo đã có `backend/.env` từ template với MONGODB_URI trống. Nếu clone máy khác, copy `.env.example` thành `.env` nếu file chưa có; không ghi đè cấu hình cũ.

Mở file bằng editor, thay username/password/cluster theo Atlas và chỉ định database `hackathonhub_dev`. Giữ các query parameter Atlas cung cấp; nếu thêm `authSource=admin`, ghép bằng `&` khi đã có query. Nếu password có ký tự đặc biệt, percent-encode thành phần password trong URI; không encode cả URI.

Ví dụ cấu trúc, **không phải credential thật hoặc chuỗi dùng được ngay**:

```dotenv
PORT=5000
MONGODB_URI=mongodb+srv://<db-user>:<encoded-password>@<cluster-host>/hackathonhub_dev?retryWrites=true&w=majority&authSource=admin
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=
```

Không để nguyên dấu `<...>`. Không đặt URI/secret trong frontend; `frontend/.env` chỉ có `VITE_API_URL=http://localhost:5000/api`. JWT_SECRET chưa dùng ở Phase 1, để trống. Database test thật sau này phải tách riêng (ví dụ `hackathonhub_test`); test hiện tại không dùng Atlas, không tạo collection hoặc seed.

## 3. Xác minh sau cấu hình

Sau khi lưu file, báo **“Đã cấu hình backend/.env, tiếp tục kiểm thử Phase 1”**; không cần gửi giá trị. Agent sẽ chỉ chạy kết nối qua app, không in nội dung `.env`.

Hoặc tự chạy từ thư mục repo:

```powershell
# Terminal 1
cd backend
npm.cmd run dev
```

Kỳ vọng chỉ thấy dòng Backend đang chạy sau khi DB connected. Nếu thiếu/sai URI hoặc Atlas không truy cập được, không mở cổng và chỉ báo lỗi cấu hình chung, không log secret.

```powershell
# Terminal 2 từ thư mục repo
cd frontend
npm.cmd run dev
```

Mở http://localhost:5173, bấm Kiểm tra kết nối. DevTools Network phải thấy GET http://localhost:5000/api/health, 200 `{"status":"ok"}`, không envelope data. Backend có thể kiểm tra riêng bằng:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

Nếu frontend đang chạy sẵn, không mở tiến trình thứ hai ở cùng port. Sau sửa frontend env cần restart Vite; sau sửa backend env cần restart backend/nodemon (`rs` ở terminal đang chạy hoặc Ctrl+C rồi chạy lại). Nếu terminal chưa nhận Node, đóng mở lại VS Code/terminal. Dùng npm.cmd nếu PowerShell chặn npm.ps1; không đổi execution policy.

## 4. Nếu chưa kết nối được

Lịch sử: lần cấu hình đầu nhận AUTHENTICATION_FAILED (MongoServerError 8000), URI còn dấu `<`/`>`. Người dùng đã tự sửa và kiểm tra hiện tại kết nối/ping/health thành công. Nếu gặp lại, kiểm tra database user/password và placeholder/encoding; không gửi URI hoặc password trong chat.

- Kiểm tra cluster đã sẵn sàng, đúng database user/password, quyền database và IP access list.
- Kiểm tra URI còn placeholder không, tên DB đúng, password đã encode đúng, có authSource phù hợp và giữ query Atlas cung cấp.
- Kiểm tra DNS/mạng/VPN/firewall cho outbound Atlas theo hướng dẫn chính thức; không tắt kiểm tra TLS.
- Nếu Network báo CORS, dùng đúng localhost:5173 và CLIENT_ORIGIN không path/dấu `/` cuối. Preview :4173 cần origin riêng khi kiểm thử, sau đó trả lại origin dev.
- Khi báo lỗi chỉ gửi thông báo đã che thông tin nhạy cảm; không gửi URI hoặc password.

Nguồn chính thức: [Kết nối cluster](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/), [Database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/), [IP access list](https://www.mongodb.com/docs/atlas/security/add-ip-address-to-list/).
