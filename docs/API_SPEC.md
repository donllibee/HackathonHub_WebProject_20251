# Hợp đồng API

Nguồn: PDF trang 4, 6-10. Health, Auth, Hackathon, Team/Task và Registration/Dashboard đã triển khai/kiểm thử với Atlas thật. Tất cả đường dẫn trong bảng có prefix `/api`. Quyết định Phase 5 bên dưới đóng Q06–Q08 và Q10 cho Registration/Dashboard.

## Quy ước chung

- REST/JSON. Request JSON: `Content-Type: application/json`. Endpoint cần login: `Authorization: Bearer <token>`.
- Thành công: 200 hoặc 201 với `{ "data": ... }`. DELETE: 200 `{ "data": null }`. Lỗi: `{ "message": "..." }`, không stack trace.
- 400 dữ liệu sai, 401 thiếu/sai/hết hạn token, 403 không quyền, 404 không tồn tại, 409 xung đột, 500 lỗi server. Chuỗi message cụ thể chưa chốt.
- ID là chuỗi ObjectId, ngày ISO 8601 UTC; UI hiển thị giờ địa phương. Cách trả 400/404 cho ID sai định dạng và tài nguyên không thuộc người gọi cần chốt Q07, không suy ra từ ví dụ.
- Ngoại lệ: `GET /api/health` Public, 200 `{ "status": "ok" }` sau khi kết nối DB thành công.
- Chi tiết Foundation: health có Cache-Control: no-store; Mongoose mất kết nối trả 503 `{message:"Database chưa sẵn sàng."}`. Thiếu/sai DB khi startup thì không listen. Origin ngoài CLIENT_ORIGIN bị 403; endpoint không tồn tại 404, malformed JSON 400, body vượt 100kb trả 413, lỗi nội bộ 500; chỉ message, không stack/URI. Đây là xử lý hạ tầng Phase 1, không bổ sung API nghiệp vụ.
- Bảng dùng `data` là nội dung bên trong envelope, không phải response thô. Các record không chứa passwordHash; shape populate/tóm tắt chưa đầy đủ phải chốt trước tích hợp.

## Auth - TV2 (trang 6)

Phase 2 đã triển khai/kiểm thử bốn endpoint Auth (xem PHASE_2_TEST_REPORT), chờ người dùng nghiệm thu. Người dùng đã chốt user response {_id,name,email,role}, JWT HS256 2 giờ, name 1–100, email ≤254, password ≥8 ký tự/≤72 byte; field ngoài allowlist bị 400. Prefix/path và envelope giữ nguyên. JWT_SECRET tối thiểu 32 byte, không có endpoint nâng quyền hoặc logout server.

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| POST | /auth/register | Guest | {name,email,password} | 201 {user,token}; role=user |
| POST | /auth/login | Guest | {email,password} | 200 {user,token} |
| GET | /auth/me | Login | Không | 200 user {_id,name,email,role} |
| PATCH | /auth/me | Login | {name} | 200 user đã cập nhật |

Email lowercase, trùng 409. Password tối thiểu 8 ký tự, tối đa 72 byte cho bcrypt. Login sai trả 401 chung. Register gửi role hoặc field ngoài allowlist bị 400. User trong mọi auth response là {_id,name,email,role}, không chứa passwordHash. JWT chứa userId, hết hạn sau 2 giờ theo quyết định đã chốt, secret từ env. Middleware lấy user hiện tại từ DB. Logout ở client xóa sessionStorage, không có endpoint logout trong PDF và không thu hồi token đã phát hành.

## Hackathon - TV1 (trang 7)

Quyết định Phase 3 do người dùng xác nhận (2026-12-15), thay thế các ghi chú chưa chốt của mục Hackathon bên dưới: page mặc định 1; limit mặc định 12, tối đa 50; số nguyên dương, vượt giới hạn/sai định dạng trả 400. openOnly chỉ nhận `true`/`false`, true lọc registrationDeadline >= now. Sort startDate tăng dần rồi _id tăng dần. Admin list dùng cùng query và `{items,total,page,limit}`, gồm active/archived. Query lạ hoặc lặp trả 400; topic khớp chính xác, q tìm chuỗi literal không phân biệt hoa thường. ID sai định dạng 400, không tồn tại 404; DELETE lặp lại 200; PATCH archived 404, không có restore endpoint.

POST yêu cầu title/organizer/topic/location/description/format/registrationDeadline/startDate/registrationUrl. Giới hạn title/organizer/location 200, topic 100, description 10000, URL 2048 ký tự sau trim. endDate/sourceUrl tùy chọn và nhận null để xóa. PATCH chỉ nhận các trường POST trên cùng endDate/sourceUrl, phải có ít nhất một trường; không nhận archived hoặc field lạ. Ngày là ISO 8601 có timezone, phải hợp lệ và thỏa registrationDeadline <= startDate <= endDate (nếu có), kể cả khi PATCH một phần. URL chỉ HTTP/HTTPS. Response là record Hackathon gồm _id, các trường model, archived, createdAt, updatedAt; không populate thêm. Các quyết định này chỉ đóng phần Hackathon của Q05/Q07/Q08; Q06 và các module khác giữ nguyên.

| Method | Path | Quyền | Input | Thành công: data |
| --- | --- | --- | --- | --- |
| GET | /hackathons | Public | Query q,topic,format,openOnly,page,limit | 200 {items,total,page,limit} |
| GET | /hackathons/:id | Public | id | 200 record; không tồn tại/archived 404 |
| GET | /admin/hackathons | Admin | Cùng query public | 200 {items,total,page,limit}, active và archived |
| POST | /hackathons | Admin | Trường Hackathon được phép | 201 record |
| PATCH | /hackathons/:id | Admin | Trường được phép sửa | 200 record |
| DELETE | /hackathons/:id | Admin | id | 200 null; archived=true |

q tìm theo tên, escape regex; topic/format lọc; openOnly là hạn đăng ký còn hiệu lực. List công khai ẩn archived. Quy tắc phân trang/boolean/sort đã chốt ở đầu mục. Trường Hackathon ở DATABASE; PATCH validate cả quan hệ ngày sau cập nhật, không nhận trường tùy ý. Không có endpoint phục hồi archived hoặc chi tiết admin riêng; màn hình Admin sửa từ record trong admin list.

Ví dụ response list theo hợp đồng phân trang chi tiết trang 7 (trang 4 chỉ minh họa envelope):

```json
{"data":{"items":[],"total":0,"page":1,"limit":12}}
```

`page:1` đã được xác nhận là default trong Phase 3; trước đó chỉ là ví dụ PDF. Phần minh họa `{data:[...]}` ở trang 4 không thay shape phân trang cụ thể.

## Team - TV3 (trang 8)

Chốt Phase 4 ngày 2026-12-15: name trim 1–100; body/query lạ 400. ID sai 400; không tồn tại/không thuộc đội 404 (Admin cũng vậy); Member thiếu quyền thao tác 403. GET list trả mảng, sort createdAt giảm rồi _id giảm. Team record giữ `_id,name,hackathonId,leaderId,memberIds,createdAt,updatedAt`, thêm `hackathon` summary `{_id,title,archived,registrationDeadline,startDate,registrationUrl}` và `members` `{_id,name,email}`; không `__v`. Không thêm endpoint detail Hackathon archived; summary đủ cho Team. Q06–Q08 của Registration giữ đến Phase 5.

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| POST | /teams | Login | {name,hackathonId} | 201 team; leaderId=req.user, memberIds=[Leader] |
| GET | /teams | Login | Không | 200 đội của mình kèm Hackathon tóm tắt |
| GET | /teams/:id | Member/Leader | Không | 200 đội, thành viên {_id,name,email} |
| POST | /teams/:id/members | Leader | {email} | 200 team |
| DELETE | /teams/:id/members/:userId | Leader | Không | 200 null |

Kiểm tra Hackathon còn hiển thị khi tạo. Một đội/người/cuộc thi. Thêm email chính xác tài khoản có sẵn, không có 404; trùng thành viên hoặc đội khác cùng cuộc thi 409. Không xóa Leader. Thành viên còn Task gán phải giao lại trước, nếu chưa 409. Không có PATCH/DELETE đội trong baseline. Admin không bypass teamAccess.

## Task - TV3 (trang 9)

Chốt Phase 4: title trim 1–200; description tùy chọn mặc định rỗng, tối đa 10000; assigneeId/dueDate bắt buộc, dueDate ISO 8601 có timezone và ngày tồn tại, cho phép quá khứ; status mặc định todo. PATCH không rỗng, whitelist đúng trường bảng; không nhận teamId. GET mảng sort createdAt tăng rồi _id tăng. Record giữ ID gốc, timestamps, không __v. DELETE tài nguyên không còn 404. Progress làm tròn số nguyên ở UI, 0% khi rỗng; overdue khi chưa done và dueDate < now.

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| GET | /teams/:id/tasks | Member/Leader | Không | 200 danh sách Task đội |
| POST | /teams/:id/tasks | Leader | {title,description,assigneeId,dueDate,status} | 201 task |
| PATCH | /teams/:id/tasks/:taskId | Leader | Trường Task được phép | 200 task |
| PATCH | /teams/:id/tasks/:taskId/status | Leader hoặc người được giao | {status} | 200 task |
| DELETE | /teams/:id/tasks/:taskId | Leader | Không | 200 null |

teamId từ URL; mọi thao tác taskId tìm theo cả `_id` và `teamId`. assigneeId phải thuộc đội, status todo/in_progress/done. Endpoint status chỉ nhận status; Member không đổi title/assignee. Deadline và required/default theo quyết định Phase 4 ở trên. Không thêm endpoint Task toàn cục.

## Registration và Dashboard - TV4 (trang 10)

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| POST | /registrations | Login | {hackathonId} | 201 registration; userId=req.user, status=saved |
| GET | /registrations | Login | Không | 200 danh sách của mình kèm Hackathon tóm tắt, cả archived |
| PATCH | /registrations/:id | Chủ sở hữu | {status} | 200 registration |
| DELETE | /registrations/:id | Chủ sở hữu | Không | 200 null |
| GET | /dashboard | Login | Không | 200 {savedCount,registeredCount,assignedCount,doneCount,upcomingDeadlines,recentTasks} |

Chỉ lưu Hackathon chưa archived, trùng 409; status saved/preparing/registered. Không nhận userId từ body, không đọc/sửa registration người khác.

Dashboard chỉ từ registration của mình và Task được giao thuộc đội hiện tại mà mình là thành viên:

- savedCount: tổng registration đã lưu (mọi status).
- registeredCount: số registration status=registered.
- assignedCount: tổng Task được giao trong phạm vi trên; doneCount: số trong đó đã done.
- upcomingDeadlines: hạn đăng ký >= now của cuộc thi đã lưu chưa registered, không archived; và deadline Task chưa done, gồm Task quá hạn theo xác nhận người dùng ngày 2026-12-15 (Q10). Sắp tăng dần, tối đa 5.
- recentTasks: tối đa 5 Task được giao, updatedAt giảm dần.

Chốt kỹ thuật Phase 5 ngày 2026-12-15 theo ủy quyền người dùng (Q06–Q08):

- Registration trả `_id,userId,hackathonId,status,createdAt,updatedAt,hackathon`; không `__v`. `hackathon` summary `{_id,title,archived,registrationDeadline,startDate,registrationUrl}` giống Team; null nếu reference bị mất. Summary đủ giữ dữ liệu cũ qua GET /registrations, không thêm endpoint archived detail/restore. Archived vẫn đổi status/bỏ lưu được; cuộc thi hết hạn chưa archived vẫn được lưu. Status tự khai báo, không đăng ký tự động bên ngoài.
- List trả mảng, sort createdAt giảm rồi _id giảm. Chỉ nhận đúng body trong bảng; field/query lạ, thiếu field, sai enum/ID trả 400. ID hợp lệ không tồn tại/không sở hữu trả 404 kể cả Admin; DELETE lặp lại 404. Trùng `(userId,hackathonId)` trả 409 bằng unique index, kể cả request đồng thời.
- Deadline Hackathon `{type:'hackathon',_id,title,dueDate}` với `_id` cuộc thi; Task `{type:'task',_id,title,dueDate,teamId}`. Sort dueDate tăng, tie type tăng rồi _id tăng; lấy 5 sau khi gộp.
- recentTasks `{_id,teamId,title,status,dueDate,updatedAt,team:{_id,name}}`; sort updatedAt giảm, tie _id tăng; tối đa 5. Không trả mô tả, thành viên hay email đội. Count và cả hai danh sách chỉ gồm Task assignee hiện tại trong đội có user ở memberIds; Admin không bypass. Không nhận query cho Dashboard; trả Cache-Control no-store.
- UI giữ `/my-hackathons`, `/dashboard`; nút Lưu ở list/detail, link ngoài HTTP(S) từ Hackathon đã validate và dùng target=_blank/rel=noopener noreferrer. Thời gian hiển thị địa phương.

## Ma trận quyền

| Thao tác | Guest | User đã login | Admin | Leader của đội | Member của đội |
| --- | --- | --- | --- | --- | --- |
| Xem Hackathon public | Có | Có | Có | Có | Có |
| Ghi/list admin Hackathon | Không | Không | Có | Chỉ khi role admin | Chỉ khi role admin |
| Profile/registration/dashboard | Không | Chỉ của mình | Chỉ của mình | Chỉ của mình | Chỉ của mình |
| Tạo đội | Không | Có, đủ điều kiện | Có, cùng điều kiện | Có, cùng điều kiện | Có, cùng điều kiện |
| Xem đội/Task | Không | Phải thuộc đội | Phải thuộc đội | Có | Có |
| Thêm/xóa thành viên | Không | Phải là Leader | Phải là Leader | Có, đủ điều kiện | Không |
| Tạo/sửa/xóa Task | Không | Phải là Leader | Phải là Leader | Có | Không |
| Đổi status Task | Không | Theo quan hệ đội | Theo quan hệ đội | Mọi Task đội | Chỉ Task được giao |

Leader/Member là quyền trong từng đội, không phải giá trị của users.role. Người ngoài đội không đọc/sửa được kể cả Admin.

## Kiểm thử hợp đồng ở Phase sau

Kiểm tra status/envelope, ID/ngày, input sai/whitelist, missing/expired token, User gọi admin 403, ownership/membership/cross-team taskId, duplicate 409 và không lộ passwordHash. GET health ngoại lệ. Kế hoạch chi tiết và gate T01-T08 tại IMPLEMENTATION_PLAN. Phase 0 chỉ kiểm tra tài liệu, không gọi API giả để báo thành công.

## AUTH Phase B — hợp đồng recovery (2026-12-17)

AUTH-Q02 đã được phê duyệt; AUTH06 đang triển khai, kiểm thử đầy đủ hoãn AUTH Final.
POST `/api/auth/forgot-password` nhận whitelist `{email}`, 200 `{data:{message:"Nếu email đã được đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu."}}` cho mọi email hợp lệ. POST `/api/auth/reset-password` nhận `{token,password}`, 200 `{data:null}`, không cấp JWT; token sai/hết hạn/đã dùng trả 400 chung. Input sai/field lạ 400; recovery chưa bật/thiếu cấu hình 503 chung trước lookup tài khoản; rate nguồn 429 + Retry-After. Thất bại gửi email riêng lẻ vẫn phản hồi forgot chung, chỉ ghi cảnh báo cố định không payload.
Token random 32 byte/hex, lưu SHA-256, hạn 15 phút, single-use, cấp lại vô hiệu link cũ. Reset nguyên tử đổi hash/tăng authVersion/unset token, không đổi password trước xác minh. JWT mới có authVersion; legacy thiếu claim chỉ hợp lệ nếu DB version=0. Logout client không thu hồi JWT; reset thu hồi mọi JWT cũ.
Recovery bảo vệ ngay B: forgot 5/15 phút/socket IP và 3/giờ/email, cooldown 60s/email; reset 10/15 phút/socket IP. Email quota/cooldown áp dụng cả tài khoản không tồn tại và trả 200 chung khi bị hạn chế. Store MongoDB HMAC key, TTL chỉ dọn bucket. Chưa tin proxy header: socket IP có thể gộp người dùng Render; xử lý proxy/IP thực tế còn chờ Phase C/AUTH Final.

## AUTH Phase C — hợp đồng AUTH07 được duyệt 2026-12-17

Login 30 request/15 phút/nguồn trả 429 + Retry-After trước bcrypt; 401 chung cho unknown/password sai/đang khóa hoặc trạng thái cạnh tranh không còn hợp lệ. Không trả số lần còn lại/thời điểm khóa. Lần sai thứ 5 khóa mật khẩu 5 phút; request trong khóa không gia hạn, hết hạn bắt đầu chu kỳ mới, success/reset xóa counter/lock. JWT đang hợp lệ không bị thu hồi do lock; reset vẫn tăng authVersion. Recovery giữ contract B và độc lập khóa login. Cảnh báo một lần khi transition lock, cooldown 30 phút, link forgot không token; gửi lỗi/thiếu email không rollback khóa hoặc retry. Cấu hình bảo vệ bắt buộc HMAC secret riêng ≥32 byte, không phụ thuộc Brevo; thiếu cấu hình từ chối startup, lỗi limiter trả 503 không bypass. Proxy false mặc định, socket peer bảo thủ; production IP verification chưa chạy.

## ADJ01–ADJ04 — chính sách hiện hành 2026-12-17

Thay các quy tắc trước xung đột: login 401 `{code,message}` với INVALID_CREDENTIALS → “Email hoặc mật khẩu không chính xác.” (unknown cũng vậy); ACCOUNT_LOCKED_RECOVERY_ACCEPTED → “Tài khoản đã bị khóa tạm thời. Vui lòng kiểm tra email để đặt lại mật khẩu.” chỉ sau provider accepted; ACCOUNT_LOCKED → “Tài khoản đã bị khóa tạm thời. Vui lòng thử lại sau hoặc sử dụng chức năng Quên mật khẩu.” khi không có bằng chứng accepted cho đợt khóa hiện tại. 429/Retry-After không đổi. Phân biệt locked/unknown là thay đổi chính sách do người dùng yêu cầu, tăng rủi ro Account Enumeration; không trả counter/thời điểm khóa.

Create/reset/seed-admin password: 8–72 byte Printable ASCII không khoảng trắng (`!` đến `~`), có chữ ASCII, số và ký tự đặc biệt; không trim/normalize. Login giữ policy cũ ≥8 Unicode code point/≤72 byte, không hồi tố. Confirm chỉ frontend và khớp chính xác. Reset invalid link điều hướng qua Login→Forgot, không còn link “Yêu cầu liên kết mới”.

Lần sai thứ 5: khóa5phút và dùng recovery service/template chung thay alert cũ; quota email3/giờ/cooldown60s/alert cooldown30phút vẫn áp dụng. Chỉ lock transition thắng CAS được attempt; active lock không gửi lại. Automatic không thay link hiện còn hiệu lực. Provider lỗi không gỡ khóa; token cũ được restore có điều kiện hash/version để không ghi đè reset/token mới. Provider accepted không cam kết delivery. Forgot API generic giữ nguyên, không có flow thứ hai.
