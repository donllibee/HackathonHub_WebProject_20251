# Authentication & Account Security Enhancement — Kế hoạch triển khai

Ngày: 2026-12-17. Trạng thái: **AUTH-Q01/Q02/Q04 đã được duyệt; implementation A/B/C completed, verification pending. Dừng trước AUTH Final; xem checklist §12.**

## 1. Phạm vi và bằng chứng khảo sát

Yêu cầu trực tiếp trong tệp đính kèm, mục 8: lượt này chỉ phân tích/lập kế hoạch, tạo tài liệu và checkpoint. Không viết mã chức năng, cài dependency, chạy DB, gửi email, commit/push/merge/deploy. Kế hoạch này bổ sung [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md), không đổi số Phase hoặc đóng gate T01–T08/Q13/Q14. Password recovery và lockout là yêu cầu mở rộng trực tiếp mới, chưa phải hợp đồng baseline trong PDF.

- Đã `git fetch origin` thành công; working tree ban đầu sạch, `main` và `origin/main` cùng `7f93978` (merge PR #10). Đã tạo `feature/auth-enhancement` từ đó. Tại thời điểm fetch không có commit mới hơn trên main; không khẳng định trạng thái remote sau thời điểm khảo sát.
- PR #10 đưa U01–U04 + F01 vào main. Không có commit sau PR #10 trên main tại thời điểm khảo sát. Nhánh remote `frontend-nhom-2` có commit `152121d` ngoài main, sửa 12 file cho U05/U06/F02/F03; chỉ đọc, chưa merge/cherry-pick.
- `frontend/src/features/auth/AuthForm.jsx`: login/register chung, loading/server error, HTML validation, tự đăng nhập sau register; giữ `state.from` giữa hai form và redirect về đường dẫn nội bộ. Chưa có confirm, strength, recovery hay field errors trên main.
- `AuthContext.jsx`, `api/client.js`: Axios Bearer, sessionStorage, JWT hết hạn/401 và logout; interceptor hiện chỉ loại login/register khỏi xử lý 401 toàn cục. Phải bổ sung ngoại lệ recovery nếu các endpoint mới trả 401; đề xuất dưới dùng 400 cho reset token lỗi.
- `backend/src/controllers/auth.controller.js`, `utils/validateAuth.js`: whitelist, email trim/lowercase ≤254, name trim 1–100, password không trim, ít nhất 8 Unicode code point và tối đa 72 byte UTF-8; bcrypt 12 rounds. Login sai 401 chung, có compare với hash thay thế cho email không tồn tại, nhưng nhánh này đang tạo hash mới nên thời gian xử lý chưa đồng đều.
- `models/User.js`: name/email/passwordHash/role và timestamps; hash select:false, publicUser allowlist. Chưa có reset token, session version hoặc login counters.
- `utils/auth.js`, `middleware/auth.js`: HS256 2h, tải user hiện tại từ DB ở mỗi request; logout client chưa thu hồi JWT. Chưa có rate limiting hoặc trust proxy trong `app.js`.
- Căn cứ: [PROJECT_SPEC](PROJECT_SPEC.md), [ARCHITECTURE](ARCHITECTURE.md), [DATABASE](DATABASE.md), [API_SPEC](API_SPEC.md), [PRODUCT_ENHANCEMENT_PLAN](PRODUCT_ENHANCEMENT_PLAN.md), [HANDOVER](HANDOVER.md), phần Phase 2/gate tại kế hoạch chính và mã nguồn nêu trên. Markdown đã đủ mô tả baseline Auth, chưa cần mở lại PDF.

## 2. Phối hợp U05–U06 và phạm vi xung đột

| Vị trí | Bằng chứng trên `origin/frontend-nhom-2@152121d` | Cách xử lý trước triển khai |
| --- | --- | --- |
| AuthForm.jsx | U06 thêm show/hide bằng nút type=button, aria-label/pressed; fieldErrors, email/name/password validation và noValidate | AUTH02/AUTH05 trùng trực tiếp. Quyết định mới của người dùng: trực tiếp đảm nhiệm toàn bộ Auth UI/UX, không chờ U06. Đã triển khai trên baseline main, không merge/cherry-pick nhánh kia; owner nhánh U06 cần giữ bản Auth này khi tích hợp |
| Password validation | U06 dùng password.length < 8 và TextEncoder kiểm tra 72 byte | Sửa cách đếm sang Array.from giống backend; kiểm tra emoji/Unicode. Không đổi policy |
| Profile/Filters/Team/Hackathon/Dashboard | Nhánh kia thay UI và nội dung ở các trang này | Không sửa các trang đó trong AUTH; regression chỉ ở đường đi bị ảnh hưởng |
| PROGRESS/PRODUCT_ENHANCEMENT_PLAN | Cả hai luồng cùng cập nhật tài liệu | Thêm checkpoint theo trạng thái merge thực tế; giữ lịch sử của thành viên khác |
| App.jsx/app.js/.env.example | Có thể cần sửa ở B/C | Báo trước khi sửa, giới hạn route/config Auth; đối chiếu main lần nữa |

Tính khả thi: A không cần API/schema/dependency mới; B cần cấu hình gửi email và môi trường test riêng; C cần counters nguyên tử và xác minh proxy thực tế. Không triển khai lại AuthProvider hoặc thay quyền User/Admin/Leader/Member.

## 3. Thiết kế UI/UX — AUTH01–AUTH05

- Giữ indigo/slate, nền sáng và component Button/Input/ErrorMessage/Loading sẵn có. Desktop có hai vùng trong max-width layout hiện tại: thông điệp “Cùng đội ngũ biến ý tưởng thành sản phẩm” và form; form vẫn khoảng max-w-md. Mobile một cột ưu tiên form, hình trang trí thu gọn. Minh họa công nghệ/nhóm bằng SVG hình học nội bộ, không cần ảnh hoặc thư viện icon mới.
- Logo/tên HackathonHub, tiêu đề rõ, mô tả ngắn và một CTA chính. Register có họ tên/email/mật khẩu/xác nhận; login có email/mật khẩu; link chuyển form giữ state.from. Chỉ thêm link Quên mật khẩu khi Phase B có route hoạt động.
- PasswordField dùng Input, mặc định ẩn, nút mắt type=button với tên tiếng Việt và aria-pressed, hoạt động bằng bàn phím; trạng thái riêng cho từng field. Tách từ logic U06 nếu giúp tái sử dụng cho confirm/reset, không tạo hệ form abstraction mới.
- Validation trên blur và khi submit; khi sửa field lỗi thì cập nhật phản hồi. Label gắn id, aria-invalid/describedby; focus field lỗi đầu tiên, lỗi tổng role=alert; success role=status. Busy ngăn submit lặp bằng guard đồng bộ, disable CTA và aria-busy; giữ dữ liệu khi lỗi mạng để người dùng chủ động thử lại. Không retry POST Auth tự động.
- Strength chỉ tư vấn: bốn mức Yếu/Trung bình/Mạnh/Rất mạnh, thanh kèm chữ và gợi ý. Đánh giá độ dài, chuỗi lặp/liên tiếp, mẫu phổ biến và phần trùng tên/email; không cộng điểm chỉ vì đủ loại ký tự. Ví dụ mật khẩu phổ biến có thêm ký hiệu vẫn bị hạ mức. Đây là ước lượng, không tuyên bố bảo đảm an toàn; không gửi mật khẩu đến dịch vụ ngoài.
- Policy bắt buộc giữ nguyên backend: ≥8 code point, ≤72 byte; không trim/normalize password. Confirm phải trùng hoàn toàn, không gửi lên API hoặc lưu DB. Name/email dùng cùng giới hạn/normalization backend. Strength yếu nhưng đúng policy vẫn được submit.
- Focus-visible, contrast chữ thường ≥4.5:1, nút đủ dễ chạm, không dùng màu đơn độc; kiểm tra zoom 200%, bàn phím, reduced-motion; hiệu ứng nhẹ và không cản thao tác. Giao diện tiếng Việt thống nhất.
- Thành công login/register vẫn chuyển trang ngay như hiện tại; phản hồi đích qua router state nếu cần, không trì hoãn redirect để hiển thị toast. Giữ kiểm tra đích nội bộ an toàn, kiểm thử cả đường dẫn bất thường.

## 4. Đề xuất hợp đồng Phase B — AUTH06

**Mọi chi tiết dưới đây chờ nghiệm thu, chưa thay contract đang có.** Trước viết mã B phải cập nhật API_SPEC, DATABASE, ARCHITECTURE và env/deployment guide đồng nhất.

| Method/path (prefix /api) | Input whitelist | Kết quả đề xuất |
| --- | --- | --- |
| POST /auth/forgot-password | {email} | 200 {data:{message}} với cùng thông điệp “Nếu email đã được đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.” cho email hợp lệ, dù có tài khoản hay không |
| POST /auth/reset-password | {token,password} | 200 {data:null}; 400 {message} chung khi token sai/hết hạn/đã dùng; không phát JWT |

Input sai kiểu/format/field lạ: 400; giới hạn nguồn request: 429 + Retry-After; sự cố hạ tầng chung: 503 khi không thể xử lý cho mọi tài khoản. Không lộ trạng thái nhà cung cấp email theo email tồn tại. Giữ endpoint register/login/me và envelope cũ. Không cần endpoint kiểm tra token riêng: trang reset chỉ biết token hợp lệ khi submit.

Frontend thêm `/forgot-password`, `/reset-password`. Link email đề xuất dùng `/reset-password#token=...` để giảm token xuất hiện trong request/access log; đọc vào state bộ nhớ rồi replace URL xóa fragment. Không lưu token vào browser storage; refresh sau khi xóa fragment yêu cầu mở lại link. Không tải analytics/tài nguyên bên thứ ba trên trang này, áp dụng Referrer-Policy no-referrer. Mở link GET không tiêu thụ token (tránh email scanner); chỉ POST thành công mới tiêu thụ. Token thiếu/lỗi/hết hạn dùng thông báo chung và link xin lại. Reset thành công xóa phiên của tab hiện tại, quay login bằng mật khẩu mới; không tự đăng nhập.

### Schema User và session invalidation

| Field đề xuất | Ý nghĩa và tương thích |
| --- | --- |
| passwordResetTokenHash | SHA-256 của randomBytes(32), select:false; không lưu token thô |
| passwordResetExpiresAt | Date, TTL đề xuất 15 phút; điều kiện expiresAt > now được kiểm tra khi ghi |
| passwordResetRequestedAt | Date phục vụ cooldown gửi lại; không trả API |
| authVersion | Number default 0; JWT mới mang claim authVersion; tăng sau reset |

Không đặt TTL index lên User vì sẽ xóa tài khoản. Token cũ mất hiệu lực khi phát token mới. Reset hash bcrypt trước, sau đó dùng một findOneAndUpdate có điều kiện hash+expiry+authVersion, đồng thời thay hash, tăng version và unset token: chỉ một request cạnh tranh được thành công. Request cấp link mới và reset cũng phải dùng điều kiện nguyên tử để không ghi đè token mới. Email gửi lỗi chỉ dọn token nếu hash vẫn đúng token của lần gửi đó.

Middleware so sánh version từ JWT với DB. Tài khoản cũ thiếu authVersion được hiểu là 0; JWT cũ thiếu claim chỉ được coi là 0 nếu DB còn version 0. Sau reset version >0 thì tất cả JWT cũ bị từ chối ngay, kể cả tab/thiết bị khác. Không đổi role, HS256, thời hạn 2h hoặc sessionStorage. Cần triển khai backend tương thích trước khi cấp token mới; không rollback sang middleware không kiểm tra version sau khi bật recovery.

### Email service và vận hành

Đề xuất **Brevo REST API qua HTTPS**, dùng fetch sẵn có trong Node nên chưa cần SDK. Render Free chặn SMTP 25/465/587 và yêu cầu dùng REST API: [Render outbound connections](https://render.com/docs/outbound-connections). Brevo có free tier phù hợp quy mô BTL; hạn mức/giá cần kiểm tra lại khi triển khai: [Email API](https://developers.brevo.com/reference/sendtransacemail), [Pricing](https://www.brevo.com/pricing/). Không coi free tier là cam kết hoạt động lâu dài.

Email mang tên HackathonHub, nội dung HTML đơn giản kèm bản text: nút đặt lại, hạn 15 phút, bỏ qua nếu không yêu cầu, không gửi mật khẩu. Link chỉ xây từ origin cấu hình, không lấy Host header hoặc URL từ body. Escape dữ liệu động; token/link không xuất hiện trong log/error/response API.

Người dùng cần tự chuẩn bị tài khoản dịch vụ, quyền gửi từ domain hợp lệ và DNS xác minh SPF/DKIM theo [Brevo domains](https://help.brevo.com/), tạo API key giới hạn quyền gửi, thêm env riêng trên Render và mailbox test được phép. Không tự tạo tài khoản/mua domain/nâng gói. Nếu chưa có domain/quyền gửi, có thể làm adapter và kiểm thử lỗi bằng transport test nhưng nghiệm thu email end-to-end bị chặn cho tới khi có cấu hình thật; không báo PASS bằng mock.

MVP dùng gửi trực tiếp có timeout, không thêm queue service. Giữ response generic khi gửi thất bại riêng cho tài khoản, ghi metric/error đã che thông tin. Cooldown và giới hạn được đặt trước gửi. Không giả định Promise nền sẽ chạy xong trên host; không retry vô hạn, không log payload. Nếu cần bảo đảm giao email/retry bền vững, phải duyệt thêm outbox sau, chưa nằm trong MVP này.

## 5. Đề xuất Phase C — AUTH07

- Chính sách chờ duyệt: 5 lần sai liên tiếp dẫn tới khóa mật khẩu 5 phút ngay ở lần sai thứ 5; thành công/reset xóa counter và lock. Hết thời gian thì lần thử tiếp theo bắt đầu chu kỳ mới. Trong lúc khóa không kéo dài hạn bằng request mới. Recovery vẫn hoạt động.
- Thêm User.loginFailedAttempts (default 0), loginLockedUntil, loginLockEventId (nội bộ/select:false). Update có điều kiện nguyên tử hoặc update pipeline ở MongoDB; chỉ một request chuyển sang lock và được quyền gửi cảnh báo. Kết quả bcrypt phải gắn với passwordHash/authVersion đã đọc: reset/đăng nhập thành công cạnh tranh không được ghi counter hoặc cấp phiên dựa trên hash cũ. Không read-modify-save counter.
- Lỗi credentials và account đang khóa trả 401 cùng thông điệp chung, có gợi ý thử lại sau hoặc Quên mật khẩu cho mọi trường hợp; không trả số lần còn lại/thời gian khóa riêng theo email. 429 dành cho nguồn request, không riêng email tồn tại. Dùng dummy hash được chuẩn bị một lần, tránh tạo bcrypt hash mới mỗi email lạ; kiểm thử phân bố thời gian, không tuyên bố thời gian tuyệt đối bằng nhau.
- Đề xuất nguồn request: login 30 request/15 phút/IP; forgot 5/15 phút/IP; reset 10/15 phút/IP. Forgot thêm cooldown 60 giây và tối đa 3 email/giờ/địa chỉ đã chuẩn hóa; tài khoản tồn tại và không tồn tại đều tính giới hạn. Đây là giá trị ban đầu để duyệt và điều chỉnh theo mạng trường/NAT.
- Dùng collection AuthRateLimit nhỏ trên MongoDB cho bucket IP/email, key HMAC có secret riêng để không lưu email/IP thô; count/expiresAt và unique key, increment/khởi tạo nguyên tử xử lý duplicate race. TTL chỉ dọn bucket, logic luôn tự kiểm tra hạn. Không dùng in-memory như cơ chế duy nhất vì restart/multiple instance có thể vượt hạn. Collection này là dữ liệu bảo mật vận hành, không đổi 5 collection nghiệp vụ.
- Giới hạn nguồn đặt trước bcrypt/DB lookup tốn kém. Render proxy phải được xác minh topology và header được ghi đè; không bật trust proxy=true hoặc tin X-Forwarded-For tùy ý. Cấu hình allowlist/hop chỉ khi bảo đảm mọi đường vào có cùng đặc tính; nếu chưa xác minh thì chưa nghiệm thu chống giả IP. Tham khảo [Express behind proxies](https://expressjs.com/guide/behind-proxies/).
- Gửi một email cảnh báo khi chuyển sang lock, nội dung khuyên dùng Quên mật khẩu, link chỉ tới trang forgot không chứa token. Thêm cooldown cảnh báo đề xuất 30 phút/tài khoản để tránh email lặp qua nhiều chu kỳ. Lưu dấu gửi/claim nguyên tử; gửi lỗi không rollback khóa. Không tự retry cảnh báo mỗi lần login. Reset thành công mở khóa, thu hồi token reset và mọi JWT cũ.
- Rủi ro còn lại: người khác có thể cố ý gây khóa khi biết email, NAT có thể ảnh hưởng nhiều sinh viên, nhiều IP vẫn có thể vượt rate nguồn. Giảm bằng khóa ngắn không gia hạn, recovery độc lập, quota email và phản hồi chung. Không tuyên bố loại bỏ hoàn toàn DoS/enumeration; register 409 hiện có vẫn giữ baseline.

## 6. Environment Variables đề xuất

Chưa sửa .env.example ở lượt này. Chỉ backend nhận secret; frontend giữ VITE_API_URL, không thêm VITE secret.

| Biến | Giá trị/mục đích đề xuất |
| --- | --- |
| BREVO_API_KEY / EMAIL_FROM | Secret và sender đã xác minh; không có default giả |
| PASSWORD_RESET_ORIGIN | Origin frontend được allowlist, HTTPS production; local chỉ khi test |
| PASSWORD_RESET_TTL_MINUTES | 15 |
| PASSWORD_RESET_COOLDOWN_SECONDS / PASSWORD_RESET_EMAIL_MAX_PER_HOUR | 60 / 3 |
| EMAIL_TIMEOUT_MS | 5000, xác minh phù hợp timeout Axios 10s hiện có |
| AUTH_LOGIN_MAX_FAILURES / AUTH_LOGIN_LOCK_MINUTES | 5 / 5 |
| AUTH_ALERT_COOLDOWN_MINUTES | 30 |
| AUTH_RATE_WINDOW_MINUTES | 15 |
| AUTH_LOGIN_IP_MAX / AUTH_FORGOT_IP_MAX / AUTH_RESET_IP_MAX | 30 / 5 / 10 |
| AUTH_RATE_KEY_SECRET | Secret độc lập dùng HMAC bucket |
| AUTH_TRUST_PROXY | Chỉ định sau xác minh đường proxy; không default tin mọi proxy |

Validate config tập trung khi startup: integer dương và có giới hạn hợp lý, origin cố định, secret bắt buộc khi bật recovery/security. Không rải magic number. Không in config nhạy cảm; không đọc/đổi production DB trong quá trình này.

## 7. Phân chia task và file dự kiến

| Giai đoạn | Task | File dự kiến và điều kiện hoàn tất |
| --- | --- | --- |
| A: AUTH01–AUTH05 | A1 đồng bộ U06/owner; A2 layout; A3 PasswordField/confirm/strength; A4 validation/feedback; A5 kiểm thử | Sửa features/auth/AuthForm.jsx, có thể pages/Login.jsx/Register.jsx; thêm features/auth/{PasswordField,PasswordStrength}.jsx và auth validation helper/test nếu cần; tái dùng components hiện có. Không sửa API/schema. Nghiệm thu UI và redirect trước dừng |
| B: AUTH06 | B1 chốt contract/schema/session/env; B2 email+token/reset nguyên tử; B3 trang recovery; B4 kiểm thử DB/email/E2E | Backend models/User.js, utils/auth.js, utils/validateAuth.js hoặc validator recovery riêng, controllers/auth.controller.js, routes/auth.routes.js, middleware/auth.js; thêm service email/template và recovery tests/script. Frontend thêm pages/ForgotPassword.jsx/ResetPassword.jsx, App.jsx, AuthForm.jsx; chỉ sửa AuthContext/client nếu cần cho phiên/401. backend/.env.example và docs liên quan. Dừng nghiệm thu B |
| C: AUTH07 | C1 config/proxy/rate store; C2 counters/lock/alert; C3 race+regression recovery | User.js, auth controller/middleware, app.js/config, thêm models/AuthRateLimit.js, middleware rate limit, tests/script; .env.example và docs. Nghiệm thu concurrency/DB/proxy/email trước dừng |

Mỗi Phase cập nhật PROGRESS và mục liên quan trong kế hoạch này. API_SPEC/DATABASE/ARCHITECTURE cập nhật trước mã B/C; IMPLEMENTATION_PLAN thêm tham chiếu khi kế hoạch được duyệt; DEPLOYMENT_GUIDE/README cập nhật setup thực tế khi triển khai. PRODUCT_ENHANCEMENT_PLAN chỉ cần đối chiếu trạng thái U06 sau merge. Không sửa hàng loạt tài liệu ngay lúc các đề xuất chưa được duyệt.

## 8. Kế hoạch kiểm thử và tiêu chí nghiệm thu

Chỉ development/test DB có tên và quyền riêng, mailbox được cho phép; không dùng production URI hoặc dữ liệu người dùng. Lưu expected/actual, số ca và giới hạn tại checkpoint/report hiện có khi thực thi; các ca dưới đây **chưa chạy**.

| Phase | Kiểm tra bắt buộc |
| --- | --- |
| A | Login/register đúng trên backend+DB test thật, duplicate email/server 400/401/409, mất mạng/timeout/retry thủ công; field bắt buộc/email/name, 7/8 code point, 72/73 byte, emoji, password giữ khoảng trắng; confirm sai không gửi request, confirm không có trong payload; strength mẫu phổ biến/lặp/chuỗi dài và mức yếu vẫn submit nếu hợp lệ; show/hide độc lập mặc định ẩn; double-click/Enter chỉ một POST khi pending; state.from qua hai form và register/login, fallback đích sai; không lộ secret trong console/storage ngoài JWT sessionStorage theo baseline |
| A UI | Smoke 360/390/768/1280px, không tràn; keyboard/tab/Enter/focus-visible/first error, label và thông báo đọc được, contrast, zoom 200%, reduced-motion; loading/disabled/error/success. Người dùng nghiệm thu hình thức chi tiết |
| B | HTTP+DB thật: forgot email có/không tồn tại cùng status/body, input sai/field lạ; token chỉ lưu hash, hạn 15 phút, gửi lại vô hiệu token cũ; token lỗi/hết hạn/đã dùng, password sai policy không tiêu thụ token; hai reset đồng thời chỉ một thành công; cấp lại link cạnh tranh reset; email thật vào mailbox test đúng link/hạn/branding; GET scanner không tiêu thụ; email timeout/lỗi không lộ account/token; thiếu token và resend UI; login mật khẩu mới thành công/cũ thất bại; JWT từ trước reset ở nhiều tab bị 401, JWT legacy version 0 hoạt động trước reset và bị chặn sau reset; không tự login sau reset |
| C | DB thật: lần sai 1–4, lần 5 khóa, password đúng trong lúc khóa bị chặn, hết hạn thử lại, success/reset xóa counter; concurrency nhiều login sai/chính xác/reset không mất update hoặc cấp JWT từ password cũ; restart/two app instance vẫn giữ limit; quota IP/email và Retry-After; email alert chỉ một lần mỗi transition và đúng cooldown, gửi thất bại vẫn khóa; unknown/locked account phản hồi chung; X-Forwarded-For giả không đổi limiter key trên đường triển khai đã xác minh; recovery còn dùng được khi khóa |
| B/C regression | Auth unit/HTTP integration và authorization trực tiếp qua authenticate/requireAdmin: User/Admin, missing/expired/stale JWT, không lộ hash/counters; smoke một route có ownership để bảo đảm không đổi quyền. Production build trước nghiệm thu mỗi Phase có sửa frontend. Không chạy lại toàn bộ module không bị ảnh hưởng; gate T01–T08 cũ vẫn giữ |

Kiểm tra thời gian bằng clock kiểm soát ở unit, đồng thời kiểm chứng query expiry/counter/race trên MongoDB thật; mock email chỉ bổ sung ca lỗi, không thay email thực. Không dùng brute force vào host production để nghiệm thu rate limit. Nếu thiếu DB/email/proxy evidence thì ghi BLOCKED, không báo PASS hoặc tự chuyển Phase.

## 9. Quyết định cần nghiệm thu trước phần phụ thuộc

- AUTH-Q01: Duyệt UI split layout và phối hợp U06 trước A; xác định bản U06 đã merge hay thống nhất owner AuthForm tại thời điểm bắt đầu.
- AUTH-Q02: Duyệt hai endpoint, token 15 phút/single-use/hash, link fragment, reset không tự login và authVersion tương thích JWT cũ trước B.
- AUTH-Q03: Chọn Brevo và cung cấp cấu hình/domain/mailbox test hợp lệ trước nghiệm thu gửi email thật; chưa biết người dùng có domain/quyền DNS hay không.
- AUTH-Q04: Duyệt ngưỡng lock/rate/cooldown, MongoDB rate store và chính sách proxy trước C. Mặc định đề xuất chưa trở thành policy đã chốt.

Lượt này dừng sau tài liệu. Người dùng nghiệm thu kế hoạch và yêu cầu rõ ràng AUTH Phase A mới bắt đầu mã; xong mỗi Phase tiếp tục dừng chờ xác nhận Phase kế tiếp. Không commit/push/merge/deploy nếu chưa có yêu cầu riêng.

## 10. Kết quả thực thi AUTH Phase A — 2026-12-17

Mục này thay thế giới hạn “chỉ lập kế hoạch” của lượt khảo sát và yêu cầu chờ U06 ở mục 1/9; các đề xuất Phase B/C vẫn chưa được duyệt. AUTH-Q01 đóng theo yêu cầu trực tiếp: người dùng đảm nhiệm Auth UI/UX. Không kết luận toàn bộ U06 hoàn thành.

- AUTH01: đã làm split desktop indigo/slate, minh họa hình học nội bộ, nội dung tiếng Việt, một cột trên mobile; dùng Button/Input/ErrorMessage/Loading sẵn có.
- AUTH02: PasswordField tái sử dụng, icon mắt, mặc định ẩn, trạng thái độc lập, type=button/aria-label/pressed; không remount input khi đổi type.
- AUTH03: PasswordStrength tư vấn 4 mức, độ dài/code point, mẫu phổ biến/chuỗi liên tiếp/lặp/thông tin cá nhân; không áp đặt policy mới hoặc gọi dịch vụ ngoài. Đây là heuristic nhẹ, không phải entropy estimator đầy đủ.
- AUTH04: confirm trùng chính xác; validation cập nhật khi sửa trường lỗi, chỉ payload allowlist name/email/password được gửi.
- AUTH05: blur/submit, inline errors và focus trường lỗi đầu tiên; giới hạn Unicode/byte giống backend; busy + ref guard chống submit lặp; lỗi mạng giữ dữ liệu, retry thủ công; success trước redirect. Không thay Context, API, sessionStorage hoặc quyền; redirect bổ sung chặn backslash/control/space để tránh browser chuẩn hóa sang đích ngoài.
- File: sửa `frontend/src/features/auth/AuthForm.jsx`; thêm `PasswordField.jsx`, `PasswordStrength.jsx`, `authValidation.js`, `authValidation.test.js` cùng thư mục; hai tài liệu kế hoạch/checkpoint. Không đổi dependency/lockfile/backend/shared files.
- PASS: 4/4 nhóm frontend unit (Unicode 7/8, byte 72/73, khoảng trắng, required/name/email/confirm, strength/policy, redirect); backend Auth unit 6/6 (có mock DB, không phải integration); build Vite 8.4.3/Node 24.24.0, 118 modules, không warning build. Diff whitespace đạt.
- Browser: connector không khả dụng; Edge native mở được `/register` trên server có sẵn `localhost:5173`, cây accessibility có label/field/toggle/strength/CTA đúng. Chưa xác minh submit: click CTA ngoài window bounds; tiếp theo tool báo user input nên dừng điều khiển. Không sửa/dừng server của người dùng.
- NOT RUN/BLOCKED: đăng ký/login với DB thật, luồng Lưu/state.from end-to-end, payload Network, double submit thực tế, network failure/retry, toggle/keyboard/contrast, kích thước 360/390/768/1280, zoom 200%, reduced-motion và console. Chưa xác nhận URI hiện có là development/test, không kết nối DB đó và không dùng production. Máy chưa tìm thấy MongoDB local trong PATH/Program Files; không cài thêm runtime.
- Nghiệm thu local: xác nhận backend dùng DB development/test riêng trước thao tác có ghi; chạy frontend hiện có ở 5173 hoặc `npm.cmd run dev` khi chưa có server. Mở `/register` và `/login`, thử required/Unicode/confirm/show-hide; DevTools Network xác nhận dữ liệu sai không POST, payload không confirm, pending chỉ một POST. Từ guest bấm Lưu, đổi login/register rồi xác thực và kiểm tra quay đúng cuộc thi; thử lỗi mạng rồi gửi lại. Kiểm tra viewport 360/390/768/1280, bàn phím, 200% zoom, reduced-motion/contrast và console. Lệnh tự động: `node --test frontend/src/features/auth/authValidation.test.js`, `node --test backend/test/auth.test.js`, `npm.cmd run build --prefix frontend`.
- Chưa nghiệm thu đủ Phase A; chờ kiểm thử còn thiếu và người dùng duyệt. Không tự bắt đầu B/C, commit/push/merge/deploy. AuthForm và tài liệu vẫn có nguy cơ conflict với nhánh U06; giữ implementation Phase A khi phối hợp tích hợp, không ghi đè công việc ngoài Auth của thành viên khác.
## 11. AUTH Phase B — implementation và quy trình cập nhật 2026-12-17

**Quyết định trực tiếp mới thay thế gate nghiệm thu từng Phase:** được triển khai B khi A chưa nghiệm thu. Hoàn tất implementation từng Phase, chỉ kiểm tra kỹ thuật tối thiểu; đầy đủ DB/email/browser/responsive/regression/E2E chuyển AUTH Final sau C. B kết thúc vẫn dừng, C cần yêu cầu riêng. AUTH-Q02 được duyệt; AUTH-Q03 đã chọn Brevo nhưng tài khoản/key/sender/domain/DNS/mailbox chưa xác nhận. AUTH-Q04 chưa duyệt.

AUTH06 đã triển khai frontend/backend, chưa nghiệm thu. Trang `/forgot-password`, `/reset-password`, link Login hoạt động theo route mới; tái dùng PasswordField/Strength/validation, loading/disabled/ref guard, email generic, retry thủ công, confirm không gửi API. Fragment đọc vào state bộ nhớ và replace URL, không browser storage; thiếu/sai token chặn form, invalid/expired/used thông báo chung và link xin lại. Reset thành công logout tab, hiển thị success + link Login, không cấp JWT. Strength UI bỏ cả hai đoạn hướng dẫn theo yêu cầu, giữ bar/nhãn và nguyên logic/policy; lỗi validation cụ thể vẫn hiển thị.

Backend: controller recovery riêng, token randomBytes(32)/SHA-256/15 phút, bcrypt 12, conditional update token+expiry+version; cấp lại kiểm tra version/cooldown, không ghi đè reset đã thắng; reset unset token và tăng authVersion. JWT mới mang version; JWT legacy thiếu claim được hiểu 0 khi DB còn 0. User public allowlist/serialization không lộ nội bộ. AuthRateLimit MongoDB atomic increment + duplicate retry/HMAC/fixed-window/TTL cleanup; index init khi recovery bật. Recovery config mặc định tắt/503, bật mà thiếu/sai cấu hình từ chối startup. Không dependency mới, không migration hoặc chạm .env thật.

Điều chỉnh thứ tự kế hoạch: chuyển store/limiter recovery từ C sang B theo yêu cầu bảo vệ email ngay B. Chỉ forgot/reset dùng limiter: IP socket 5/10 request mỗi 15 phút; email 3/giờ và cooldown 60 giây cho cả unknown/known, email limit trả generic 200. Fixed window có thể burst ở ranh giới; cooldown timestamp nguyên tử trên User bảo đảm gửi known account cách ít nhất 60s. Socket IP không tin header, có thể gộp người dùng sau Render; topology và policy Phase C chưa chốt. Login limiter/lockout/alert chưa làm.

File thêm: backend `config/recovery.js`, `models/AuthRateLimit.js`, `middleware/recoveryRate.js`, `controllers/recovery.controller.js`, `services/email.js`; frontend `features/auth/RecoveryForm.jsx`, `pages/ForgotPassword.jsx`, `pages/ResetPassword.jsx`. Sửa User/auth utils/auth middleware/auth routes/app/server, backend/.env.example, App.jsx/index.html/AuthForm/PasswordStrength; cập nhật API_SPEC/DATABASE/ARCHITECTURE/DEPLOYMENT_GUIDE/PROGRESS và kế hoạch này. Các file Phase A tiếp tục được bảo toàn. Shared App.jsx/app.js/env template đã thông báo trước sửa.

Kiểm tra kỹ thuật thực tế: node --check cho config/controller/rate/email/User/server; assertion config disabled/missing và load createApp không DB/network đạt; Vite production build 121 modules dưới Node 24.24.0 đạt, không warning build; diff whitespace đạt. Không chạy lại test Phase A hoặc full suite. Chưa chạy kiểm tra DB/index/race, HTTP recovery thật, email hoặc browser; không suy ra PASS từ build/load.

AUTH Final còn tồn: toàn bộ ma trận §8 (A/B/C khi C được phép) và các ca chưa chạy §10; đặc biệt request invalid/no POST/payload confirm/pending/network retry, Save→login/register→redirect, JWT storage/logout/expiration/RBAC; UI viewport 360/390/768/1280/keyboard/contrast/zoom200%/reduced-motion/console; MongoDB test thật cấp lại/reset cạnh tranh/cooldown/rate TTL/index/restart/multiple instance, boundary password/Unicode, legacy JWT/version/multi-tab, GET scanner không consume, token expired/invalid/used, email config missing/API failure/timeout/cleanup, deliverability/branding/link fragment/referrer, password cũ/mới và regression ownership. Không mock thay DB/email thật.

Trước AUTH Final cần: xác nhận URI và quyền DB test riêng; Brevo account/key có quyền gửi, verified sender/domain/DNS và mailbox test được phép; frontend origin local và môi trường browser, quyền kiểm thử email thật, xác minh proxy/IP và quota nhà cung cấp. Email Delivery Verification **NOT RUN/BLOCKED bởi cấu hình chưa xác nhận**. Không xin secret qua chat. B implementation sẵn sàng làm nền cho C khi người dùng yêu cầu và giải quyết AUTH-Q04; chưa tuyên bố A/B nghiệm thu.

## 12. AUTH Phase C — implementation completed, verification pending

Ngày 2026-12-17: người dùng duyệt AUTH-Q04 và AUTH07; A/B không cần nghiệm thu trước C. C đã triển khai, chưa AUTH Final. Mục này cập nhật trạng thái và thay thế các ghi chú “Q04 chưa duyệt/C chưa bắt đầu” trong lịch sử.

- Login 30/15 phút/socket IP tái dùng consume/AuthRateLimit HMAC+TTL B, trước validate/lookup/bcrypt. Recovery giữ 5/10/15 phút, quota email/cooldown cũ. Config security độc lập email, HMAC secret ≥32 byte bắt buộc, startup validate và luôn init rate index; DB limiter lỗi trả 503. Fixed window có thể burst ở ranh giới; không tuyên bố loại bỏ DoS/enumeration.
- Sai lần 5 khóa 5 phút; đúng mật khẩu trong khóa vẫn 401 chung, request không kéo dài hạn. Hết hạn chu kỳ mới, thành công xóa counter/lock. CAS passwordHash+authVersion+loginStateVersion (legacy missing=0), retry tối đa 8 rồi 401 chung khi contention. Revision là bổ sung kỹ thuật để chặn lost update/stale writes; chưa có bằng chứng concurrency trên DB thật.
- Reset atomic tăng authVersion/revision, xóa failed/lock/event; giữ timestamp cảnh báo để không bypass cooldown. Login đọc hash/version cũ không được ghi đè reset đã thắng; JWT phát trước reset hoặc từ snapshot cũ sẽ bị middleware từ chối sau reset. Lock tự nó không tăng authVersion, không thu hồi JWT hợp lệ/RBAC.
- EventId và timestamp claim alert ghi cùng transition lock; cooldown 30 phút/tài khoản, không gửi lặp trong khóa. Tái dùng email service Brevo (HTML/text, link forgot từ cấu hình, không tự token). Email tắt/lỗi vẫn giữ lock/claim, chỉ warning cố định, không retry. Crash sau claim có thể mất delivery, chấp nhận at-most-once attempt; không có queue/outbox. Dummy bcrypt hash init một lần thay hash mới mỗi unknown email; không cam kết thời gian tuyệt đối bằng nhau.
- Frontend chỉ bổ sung phản hồi 429/Retry-After cho quota nguồn, giữ email/dữ liệu, không auto retry, không countdown/account lock metadata; các form A/B giữ nguyên. CORS expose Retry-After. AUTH_TRUST_PROXY=false tập trung, chỉ mode false được chấp nhận; socket IP bảo thủ, chưa xác minh Render. Không suy đoán topology hoặc đổi production.
- File mới C: backend/src/config/authSecurity.js, backend/src/services/loginSecurity.js. File sửa C: auth controller, recovery controller, User model, recoveryRate middleware, auth router, app.js/server.js, config/recovery.js, services/email.js, backend/.env.example; frontend AuthForm.jsx; API_SPEC/DATABASE/ARCHITECTURE/DEPLOYMENT_GUIDE/PROGRESS và kế hoạch này. Không dependency/lockfile/.env thật, không module nghiệp vụ khác. File chung app.js/.env.example đã thông báo trước sửa.
- Kiểm tra tối thiểu **PASS**: node --check 11 module JS backend bị ảnh hưởng; module load app/service, assertion default/config invalid/HMAC missing/proxy true rejected, serialization nội bộ và template alert; production build 121 modules dưới Node 24.24.0, không warning build; whitespace. Chỉ assertion không DB/network/email, không chạy lại suite A/B hoặc toàn dự án.
- **Verification Pending / NOT RUN:** DB integration/concurrency, HTTP login/lock/recovery thật, deliverability, browser/E2E/responsive/full regression/proxy/deployment. **BLOCKED:** email delivery và kiểm thử DB thực tế cho tới khi môi trường/quyền test được xác nhận; proxy cần bằng chứng staging/hosting. Chưa nghiệm thu Authentication Enhancement.

### AUTH Final — checklist thống nhất AUTH01–AUTH07 (chưa thực hiện lượt này)

- [ ] UI Login/Register, split desktop/mobile; show/hide độc lập và mặc định ẩn; strength 4 mức gọn, logic mẫu phổ biến/lặp/liên tiếp/personal, yếu nhưng đúng policy vẫn submit; confirm không gửi backend; inline blur/submit/required/email/name, Unicode 7/8 code point, byte 72/73, khoảng trắng; focus lỗi, loading/disabled/success/server/network/manual retry/double-submit.
- [ ] Login/register thật và tự login sau register; logout/sessionStorage/JWT expiration, state.from qua chuyển form, safe redirect bất thường, Lưu Hackathon→login/register→đúng cuộc thi; User/Admin và ownership regression, không lộ hash/internal fields/log secret.
- [ ] Viewport 360/390/768/1280, overflow, label/aria/screen reader/keyboard/focus-visible, contrast, zoom200%, reduced-motion và console; người dùng duyệt hình thức chi tiết.
- [ ] Forgot known/unknown generic, config missing/disabled 503, quota IP/email/cooldown/429+Retry-After từ cross-origin; reset fragment xóa URL/no storage/referrer, reload/missing/invalid/expired/used link, GET scanner không consume, gửi lại vô hiệu link cũ; bcrypt/password mới-cũ; reset không tự login/logout tab, JWT legacy 0/new version/multi-tab bị thu hồi đúng.
- [ ] MongoDB test thật token single-use, concurrent reset chỉ một thắng, forgot/reset race, conditional email cleanup không xóa token mới; index TTL chỉ bucket và không xóa User; counters qua restart/two instances, fixed-window boundary/expiry và HMAC không raw IP/email.
- [ ] Login sai 1–4, lần 5 khóa ngay, password đúng bị chặn trong khóa, request sau không gia hạn, hết 5 phút chu kỳ mới, success clear counter; lock không thu hồi JWT đang hợp lệ. Unknown/wrong/locked responses chung; IP quota 30/15 phút trước bcrypt; invalid input không vượt quota.
- [ ] Concurrency MongoDB thật: nhiều fail/success/lock expiry/reset, revision CAS/legacy fields/bounded contention, password/hash/version cũ không ghi đè reset; reset xóa lock/counter và authVersion thu hồi JWT; recovery truy cập được trong khóa, không tạo flow riêng.
- [ ] Alert đúng một attempt khi transition, 30 phút cooldown qua nhiều chu kỳ/reset/multiple instance; link forgot không token; config tắt/lỗi/timeout/crash không rollback khóa và không retry liên tục; reset email+alert HTML/text/branding/link/TTL/delivery thật tới mailbox được phép, API key không xuất log.
- [ ] Render proxy staging: topology/ingress/header rewrite/bypass/IPv4/IPv6, hai nguồn và header giả, xác định source bucket; chưa bằng chứng giữ false; không đánh PASS production từ local. Startup secret/config/index failures và limiter DB outage fail closed.
- [ ] Build cuối sau sửa lỗi; regression Auth/Authorization và module phụ thuộc thực sự bị ảnh hưởng, không lặp kiểm tra đã PASS nếu không có thay đổi/điều kiện mới; ghi expected/actual/evidence/NOT RUN/BLOCKED rõ ràng.

Điều kiện bắt đầu AUTH Final: yêu cầu rõ ràng của người dùng; DB development/test riêng và quyền giới hạn, không production; Brevo key/quyền gửi, sender domain DNS đã xác minh, mailbox kiểm thử được phép và quyền gửi test thật; frontend origin/backend env (AUTH_RATE_KEY_SECRET đồng nhất, các policy mặc định, AUTH_TRUST_PROXY=false), môi trường browser và staging/proxy evidence/hosting quyền cần thiết. Không yêu cầu secret qua chat. Có thể làm phần độc lập khi một phần còn BLOCKED, nhưng không tuyên bố nghiệm thu toàn bộ. Implementation A/B/C sẵn sàng chuyển sang công việc AUTH Final khi được yêu cầu; dừng hiện tại, không tự test toàn diện/commit/push/merge/deploy.

## 13. Provider migration — Brevo (quyết định hiện hành)

2026-12-17: provider cũ là Resend; thay bằng Brevo theo người dùng. Các tham chiếu provider trong kế hoạch/kiến trúc/hướng dẫn đã cập nhật; yêu cầu mua/verified domain và DNS trước đây không còn là điều kiện cho Gmail sender hiện tại. Người dùng xác nhận account/key transactional/Gmail sender verified/gửi độc lập tới tài khoản khác thành công; HackathonHub Email Integration Verification vẫn PENDING/NOT RUN. Brevo có thể rewrite From khi Gmail sender, email có thể vào Spam. Không thay template, token/lock/quota/JWT/schema/UI.

Sửa services/email.js, config/recovery.js, server.js diagnostic, backend/.env.example và tài liệu liên quan. BREVO_API_KEY, EMAIL_FROM_NAME, EMAIL_FROM_ADDRESS thay config cũ; không .env thật/dependency. Kiểm tra syntax/module/config và mock payload cả hai template/accepted-messageId/HTTP error/provider invalid response/bad JSON/network/timeout đạt, không gửi email thật. Không còn Resend reference runtime. Hướng dẫn local hiện hành tại DEPLOYMENT_GUIDE mục Brevo migration.

Checklist AUTH Final §12 áp dụng Brevo: chuẩn bị DB test riêng, key transactional, Gmail sender verified/mailbox được phép/origin/env/browser/proxy; domain riêng không bắt buộc theo cấu hình hiện tại. Cần kiểm tra delivery thật của reset+alert/From/Spam và giữ phân biệt accepted vs delivered; chưa chạy DB/browser/regression/Final. Dừng chờ người dùng cấu hình môi trường, không commit/push/merge/deploy.

## 14. AUTH Final — essential verification 2026-12-17

Branch feature/auth-enhancement, baseline 7f93978. Người dùng xác nhận URI hiện có được phép test và mailbox được phép nhận đúng 1 recovery + 1 alert. Thực tế kết nối DB riêng `hackathonhub_auth_final_test` bằng URI hiện có, không DB production. Fixture account và rate bucket theo ID của lượt này đã cleanup; không xóa dữ liệu khác. HTTP backend bind ephemeral localhost. Không đổi policy hoặc .env thật, không commit/push/deploy.

Bằng chứng chạy: `node --test backend/test/auth.test.js backend/test/auth-enhancement.test.js` **10/10 PASS**, frontend authValidation **4/4 PASS**; `node backend/scripts/check-auth-final.js` **21 checks PASS**, `node backend/scripts/check-auth-final-races.js` **3 checks PASS**. Tổng **38 checks PASS, 0 FAIL** (không cộng syntax/build thành test case). Backend syntax 36 module, app load/config qua test trước và startup app+DB/index thật trong integration; frontend production build 121 modules PASS, không warning. Scanner so sánh secret/URI cấu hình thật với file thay đổi/nonignored: 0 match; frontend env không có tên biến secret backend; runtime không còn Resend. Không chạy toàn dự án.

| Nhóm | Kết quả thực tế | Phần còn thiếu |
| --- | --- | --- |
| T01 Login/Register | PASS HTTP register/login/me/public allowlist, backend/unit Unicode và frontend validation helper | NOT RUN browser invalid-no-request/confirm payload/sessionStorage/redirect |
| T02 Recovery E2E | PASS forgot known/unknown generic, Brevo accepted, token từ template đúng origin, API reset/password mới-cũ | NOT RUN browser mở link/nhập form; PENDING Inbox/Spam/From/Reply-to chi tiết |
| T03 Token | PASS hash-only, 15 phút, invalid/expired/used rejected, concurrent single success, response data:null không JWT | Không tuyên bố browser reset flow đã chạy |
| T04 Session | PASS legacy document/JWT trước reset, JWT cũ/legacy bị thu hồi, phiên mới hoạt động, account khác không ảnh hưởng | — |
| T05 Lockout | PASS lần 5/5 phút, đúng password bị chặn, không gia hạn, JWT hiện hành giữ, fixture expiry và success clear | — |
| T06 Recovery locked | PASS forgot/reset trong khóa, mở khóa, clear counter, old JWT revoked, password mới hoạt động | — |
| T07 Rate | PASS real MongoDB quotas login30/forgot5/reset10/email3/cooldown1, HMAC opaque; unit 429/Retry-After/fail-closed | NOT RUN restart/two backend instances; không coi calls dùng chung DB là multi-instance verification |
| T08 Alert | PASS 1 accepted alert ở transition, user xác nhận nhận email, repeats/cooldown không gửi thêm, provider-failure mock với lock DB thật không gỡ khóa | Metadata inbox/from/reply-to còn PENDING cùng email recovery |
| T09 Consistency | PASS hai reset chỉ một thắng, 5 concurrent failures lên lock nhất quán, giữ login trước CAS rồi reset thắng → stale login trả null, provider attempt không lặp | Không stress/load test |
| T10 UI/UX | BLOCKED browser automation host unavailable trong lượt này; không giả báo smoke PASS | Desktop/mobile, password toggles, strength/confirm/error/loading/pending/keyboard/overflow manual |
| T11 Regression | PASS unit Auth/RBAC + real protected /auth/me và token isolation | NOT RUN ProtectedRoute/logout/Save→login→return/dashboard UI |
| T12 Build | PASS production build, syntax/config/modules/env checks và secret scan | Render proxy PENDING ngoài local acceptance |

Theo nhóm: **7 nhóm PASS** phần thiết yếu (T03/04/05/06/08/09/12); **4 nhóm có PASS nhưng còn NOT RUN/PENDING** (T01/02/07/11); **1 nhóm BLOCKED** (T10). Không chuyển các nhóm partial thành PASS toàn nhóm. Không có FAIL phát hiện trong các test đã chạy. Chưa đủ bằng chứng mọi P0/UI E2E để nghiệm thu toàn bộ hoặc release.

Email evidence: đúng 2 request thật tới Brevo API được accepted (1 alert, 1 reset), người dùng trả lời “Có” khi được hỏi đã nhận cả hai. Đây là user-confirmed receipt, không chỉ messageId. Không có xác nhận cụ thể Inbox hay Spam/From/Reply-to nên các metadata vẫn pending; không lưu message ID/token/link/password/mailbox vào báo cáo. Template/token đọc trong bộ nhớ test để chạy HTTP reset, không dùng log hoặc truy cập mailbox. Sau cleanup, link fixture không còn hữu hiệu; không gửi thêm email để lặp luồng. Provider lỗi/cooldown được mock hoặc fixture, không email thừa.

File thêm AUTH Final: `backend/test/auth-enhancement.test.js`, `backend/scripts/check-auth-final.js`, `backend/scripts/check-auth-final-races.js`; sửa docs kế hoạch/checkpoint. Không có bug runtime tái hiện cần sửa trong các ca đã chạy. Script live yêu cầu AUTH_FINAL_SEND_EMAILS=true và AUTH_FINAL_MAILBOX cấu hình ngoài mã mới được chạy, tránh vô tình gửi lại; mailbox không hardcode. Chỉ chạy các script sau khi xác nhận DB dev/test và quyền gửi mail, không coi chúng là unit suite tự động. Script race chỉ dùng provider mock, không gửi thật.

Manual acceptance còn lại (không cần nhiều browser): 1280px và 390px trên local dùng DB test; Login/Register/Forgot/Reset, show-hide độc lập/tab/Enter, strength cập nhật chỉ bar+level, confirm sai/invalid không POST, payload không confirm, pending không duplicate, lỗi mạng giữ input và retry; guest bấm Lưu→đổi login/register→quay cuộc thi, reload session, logout/ProtectedRoute, một trang dashboard. Khi cần reset UI mới, người dùng tự dùng tài khoản test riêng và cho phép thêm mail trong lượt sau; không dùng lại link fixture đã cleanup. Xác nhận inbox/spam/from/reply-to và template bằng hai email vừa nhận mà không chia sẻ token/link. AUTH Final chưa hoàn tất; proxy false giữ nguyên, Render verification vẫn PENDING đến deployment được phép.

## 15. AUTH Final Adjustment — ADJ01–ADJ04 (2026-12-17)

Người dùng xác nhận manual acceptance trước điều chỉnh toàn bộ desktop/mobile thành công, hai email đã nhận. Kết quả 38 PASS/0 FAIL là checkpoint lịch sử trước đổi policy; không suy ra các hành vi mới đã được kiểm thử bằng kết quả cũ. Render proxy vẫn PENDING.

Implementation completed: ADJ01 automatic recovery ở lock transition dùng service chung passwordRecovery, token hash/random/15phút/single-use/authVersion giữ nguyên; quota/cooldown trước token, alert cooldown vẫn30phút; không thay existing link còn hiệu lực, provider lỗi restore snapshot có điều kiện để giữ link cũ mà không ghi đè reset; bỏ securityAlertEmail template. ADJ02 codes INVALID_CREDENTIALS/ACCOUNT_LOCKED/ACCOUNT_LOCKED_RECOVERY_ACCEPTED, accepted marker theo event nội bộ; không khẳng định email gửi khi config thiếu/quota/cooldown/lỗi. Đây là policy enumeration risk được người dùng chấp thuận; provider accepted chưa là delivery. ADJ03 printable ASCII !–~, 8–72, letter+digit+special, không whitespace/Unicode/normalize; create/reset/seed-admin bắt buộc, login giữ giới hạn Unicode cũ và không hồi tố. Strength chỉ bar/level, policy-invalid bị mức yếu; confirm giữ exact match. ADJ04 bỏ link request-new, vẫn error+Login→Forgot.

File thay đổi lượt này: backend services/passwordRecovery.js (mới), loginSecurity.js/email.js, auth/recovery controllers, models/User.js, utils/validateAuth.js; frontend authValidation.js/RecoveryForm.jsx và authValidation.test.js; backend auth unit fixtures/adapter test, scripts/check-auth-adjustments.js mới, auth-final runners và check-mvp-integration fixture password tạo mới. Các docs API_SPEC/DATABASE/ARCHITECTURE/PROGRESS/kế hoạch cập nhật. Không .env/dependency/module nghiệp vụ thay đổi.

Targeted results: frontend AT03 parity matrix **1/1 unit PASS** (valid, 8/72, thiếu từng nhóm, Vietnamese/emoji/space/73bytes, confirm sai và legacy login); backend Auth+adapter/guard regression **10/10 PASS**; real DB `hackathonhub_auth_adjustment_test` **8 nhóm PASS**: legacy Unicode login; 5th lock/auto once/active lock/no extension + messages; reset unlock/revoke/next login; preserve existing link; provider failure lock/fallback/no token; quota/cooldown không tạo token. Email adapter mock, **0 email thật**, fixture/bucket do lượt này tạo đã cleanup. Backend changed syntax và production build121 modules PASS, whitespace đạt. Không chạy toàn bộ AUTH Final/load/stress.

AT01/AT02/AT03: PASS theo unit+HTTP/DB cases trên. AT04: source xác nhận đã bỏ link; browser interaction NOT RUN. AT05: PASS regression unit Auth/RBAC/protected me/reset/session/build, register policy được kiểm tra parity/unit; không tuyên bố browser register/E2E đã chạy lại. Lỗi regression do policy/template mới gây fixture cũ không phù hợp đã sửa trong tests/scripts; không thay tài khoản thật hoặc hash legacy.

Manual còn lại local: kích hoạt lock bằng tài khoản test, nhận recovery trực tiếp (bạn tự xác minh delivery); thử 1–4 invalid/fifth/active lock và fallback khi config/quota chặn; reset mở khóa/login mới/logout phiên cũ; IME/paste Vietnamese/space hiển thị inline mà không thay input, password manager/paste ASCII hợp lệ; confirm sai chặn submit; Reset expired/missing giữ lỗi+Login, không request-new; desktop/mobile smoke nhanh. Không tự gửi email thật. Marker accepted không bảo đảm delivery, crash sau claim có thể mất email; enumeration risk đã nêu. Sẵn sàng review/commit khi người dùng yêu cầu, chưa tự commit hoặc release; chỉ sau targeted manual acceptance và kế hoạch proxy deployment mới kết luận production-ready.

## 16. Password Validation UX

Đã thêm PasswordRequirements dùng chung Register/Reset, sáu điều kiện từ helper passwordRequirements (min8/max72/letter/digit/special/printable không space), neutral khi rỗng và ✓/✕ có text screen-reader khi nhập. Helper là nguồn chung cho checklist/validation/strength eligibility; không thay policy backend. Các ký tự ngoài phạm vi không được lọc/trim/normalize, paste/IME giữ input và phản hồi lỗi. Register/Reset dùng lỗi ngắn “Vui lòng đáp ứng đầy đủ các yêu cầu mật khẩu.”, aria-describedby liên kết checklist; Login giữ legacy min8/byte limit hiện hành với message thân thiện, không checklist/strength. Strength bar/level vẫn riêng.

File: thêm frontend/src/features/auth/PasswordRequirements.jsx; sửa authValidation.js/AuthForm.jsx/RecoveryForm.jsx/authValidation.test.js và checkpoint. PASS 2 nhóm unit (policy parity backend/legacy/confirm/strength + independent checklist states); production build122 modules PASS. Không DB/email/full AUTH Final. Desktop/mobile/browser chưa chạy lại: nghiệm thu checklist rỗng/typing/xóa/paste, ký tự dấu/space/73ký tự, tất cả rule xanh khi hợp lệ; form gọn/không overflow, Login không checklist/technical message. Không commit/push/merge/deploy; Render proxy PENDING.


## 17. PROFILE F interoperability — 2026-12-18

PROFILE-Q06 approved; account security implementation and actual targeted evidence at [PROFILE §25](PROFILE_ENHANCEMENT_PLAN.md#25-profile-f--account-security-implementation-2026-12-18). Auth register/reset/new-password policy unchanged, legacy current-password validation preserved; same bcrypt12/JWT HS256/authVersion/loginStateVersion, HMAC bucket collection and Brevo adapter. Added password-change/email-change/verification/logout-all endpoints, not a new Authentication Enhancement phase or AUTH Final rerun.

Required interactions only: recovery claim+rollback include canonical email to prevent issuing for stale old address; Reset unsets pending email and obsolete accepted-event marker, preserves loginAlertAttemptedAt cooldown. Password change clears reset/pending/failure/lock and increments versions atomically with hash+auth/login-state CAS. Email verification changes canonical email/inc versions/unsets reset+pending, preserves failed/locked state. Logout-all inc versions/unsets pending, preserves reset/lock/password/email. Login CAS sees security version changes and cannot continue with stale hash/version. Email config transport validation shared but recovery enable semantics unchanged; email-change feature independent and unavailable503 does not block CP/logout. No trust-proxy or rate relaxation.

Q06 supersedes earlier Profile notification-marker proposal: old-email notice best-effort after commit, no marker/queue/outbox/automatic retry. Mail failure never rolls back canonical email, crash gap accepted, provider acceptance not delivery proof.0 actual mail sends and no production/test DB connections this turn.

Targeted regression PASS10 existing backend groups (auth.test6/auth-enhancement4),2 frontend policy/checklist groups; F adds15 backend unit/mock/HTTP groups and5 frontend helper/SSR/source groups plus2 D/E source regressions. Build142 modules/syntax14 files PASS. Storage/mail mocks do not prove DB races/index correctness/real delivery or browser UX. PROFILE Final still needs permitted test DB security races/single-use/uniqueness/session revocation and browser/mail acceptance; historic Render socket-only proxy verification/MVP gates remain pending. No full AUTH Final/application suite/load testing/commit/push/deploy.


## 18. PROFILE G — Registration and onboarding interoperability (2026-12-18)

Approved G01–G12 extends identity with normalized onboardingCompleted in register/login/me and OwnerDTO. Register explicitly creates false and still uses existing bcrypt/password validation/authenticated response; login priority sends incomplete account to /onboarding before business redirect. Legacy missing flag is true for hydrated/lean/Admin seeds; no JWT claim or bulk migration. Generic auth/profile/role inputs cannot set state. AuthContext authenticates once, returns trusted identity to AuthForm, preserves true against stale same-account auth refresh and syncs trusted Profile completion DTO. Known post-registration session-storage failure shows login recovery and disables resubmit, not auto-login/password persistence.

Onboarding guard returns403 code ONBOARDING_REQUIRED instead of401 and stays outside auth/security/recovery/verify endpoints. /account/security authenticated incomplete access allowed; protected business routes require completed state. Completion CAS changes only onboarding flag/profileRevision, preserves authVersion/loginStateVersion/hash/email/locks/reset/pending/role. F security component relocated unchanged, token verification fragment/no-referrer/manual confirmation behavior remains. G does not change login/recovery/rate/Brevo/hash/JWT policies. Direct Auth/Profile/F/Team regressions and G tests PASS per [PROFILE §26](PROFILE_ENHANCEMENT_PLAN.md#26-profile-g--onboarding-profile-ux--account-navigation-2026-12-18); real register/login/session race/browser/DB tests deferred to Final on allowed test DB, not a rerun of full AUTH Final.
