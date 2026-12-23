# Deployment — Vercel / Render / MongoDB Atlas

Cấu hình tham chiếu chuẩn bị ở Phase 6B ngày 2026-12-15. Cập nhật Phase 6D ngày 2026-12-16: người dùng xác nhận đã triển khai và nghiệm thu online; [PHASE_6C_TEST_REPORT](PHASE_6C_TEST_REPORT.md) ghi nguồn xác nhận và giới hạn. Các bước bên dưới phục vụ tái lập/vận hành, không phải log thao tác hosting đã kiểm chứng trong 6D.

URL do người dùng cung cấp: [frontend Vercel](https://hackathon-hub-web-project-20251.vercel.app/), [backend Render](https://hackathonhub-api.onrender.com). API base tương ứng `https://hackathonhub-api.onrender.com/api`; CLIENT_ORIGIN theo URL này là `https://hackathon-hub-web-project-20251.vercel.app` (không slash cuối). Chưa đối chiếu dashboard env hoặc test online lại. Repo main `743ec04` đã merge 6A/6B; chưa xác nhận deployed commit/build logs. Q13/Q14 giữ mở; không suy cấu hình dashboard thực tế từ YAML/JSON. Không tự deploy lại khi sửa tài liệu.

## Môi trường và biến

| Môi trường | Frontend/API | Database và quyền |
| --- | --- | --- |
| Development | localhost:5173 / localhost:5000/api, `.env` local ignored | `hackathonhub_dev`, user dev riêng |
| Testing | localhost hoặc hosting testing riêng; không lấy production env cho Preview | `hackathonhub_auth_test`, user chỉ readWrite DB test |
| Production | HTTPS Vercel / HTTPS Render + `/api` | `hackathonhub_prod`, user chỉ readWrite DB prod, JWT secret riêng |

Có thể tách database trên một cluster để tiết kiệm, nhưng phải tách database user/permission. Ưu tiên project/cluster riêng cho production nếu hạn mức cho phép. `NODE_ENV` không tự chọn database: tên DB nằm trong URI. Các integration scripts hiện có override sang DB test; không đưa credential prod cho chúng, không chạy test phá hủy trên prod.

| Nơi đặt | Biến | Giá trị cần điền |
| --- | --- | --- |
| Render | `NODE_ENV` | `production` |
| Render | `NODE_VERSION` | `24.24.0` |
| Render | `PORT` | Render cung cấp; không tự đặt 5000. Mặc định hosting 10000, app đọc biến này |
| Render | `MONGODB_URI` | URI Atlas thật chứa DB `hackathonhub_prod`, database user prod; giữ bí mật |
| Render | `JWT_SECRET` | Chuỗi ngẫu nhiên ít nhất 32 byte, riêng cho prod; giữ bí mật |
| Render | `AUTH_RATE_KEY_SECRET` | Secret riêng ít nhất32 byte, bắt buộc trước DB; Blueprint dùng `sync:false`, nhập qua dashboard, không ghi giá trị vào Git/log |
| Render | `AUTH_TRUST_PROXY` | `false`; chỉ thay sau kiểm chứng proxy/ingress được duyệt |
| Render | `CLIENT_ORIGIN` | Origin HTTPS cố định của Vercel, ví dụ `https://<project>.vercel.app`, không `/` cuối/path |
| Vercel, scope Production | `VITE_API_URL` | `https://<service>.onrender.com/api`, không `/` cuối; công khai |

Không đưa MONGODB_URI/JWT_SECRET/ADMIN_PASSWORD vào Vercel hoặc bất kỳ `VITE_*` nào. Không upload `.env` local. Đổi VITE_API_URL phải rebuild/redeploy frontend; đổi backend env phải restart/redeploy backend. Ví dụ `<...>` phải thay bằng giá trị thật trong dashboard, không commit giá trị nhạy cảm.

Sinh secret bằng `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` ở terminal riêng; không gửi output vào chat/log/Git. Không dùng secret development cho production.

## 1. MongoDB Atlas

1. Người dùng đăng nhập/tạo tài khoản Atlas, chọn project và Free cluster nếu còn quota, region gần Render. Chọn cluster hỗ trợ replica set/transaction cho Team/Task; không dùng MongoDB standalone.
2. Database Access: tạo user production với quyền **readWrite riêng `hackathonhub_prod`**, không cấp atlasAdmin hoặc readWriteAnyDatabase. User test chỉ có quyền DB test. Database có thể được tạo khi app ghi lần đầu.
3. Network Access: lấy **toàn bộ outbound CIDR** từ Render service → Connect → Outbound, thêm từng dải vào Atlas access list. Chúng là dải chia sẻ theo region; cập nhật khi thay region. Không cần cho phép IP của Vercel vì chỉ Render kết nối DB. Không mặc định mở `0.0.0.0/0`.
4. Connect → Drivers → Node.js: lấy URI Atlas, percent-encode username/password có ký tự đặc biệt, điền DB prod trong path; giữ options Atlas cung cấp, ví dụ dạng `mongodb+srv://<user>:<encoded-password>@<cluster>/hackathonhub_prod?retryWrites=true&w=majority`. Không thay hostname bằng ví dụ.
5. Lưu URI trong secret Render. Nếu cần bootstrap Admin sau deploy: dùng script `backend: npm run seed:admin` từ máy tin cậy với URI prod và ADMIN_NAME/EMAIL/PASSWORD chỉ trong môi trường process; đây là ghi dữ liệu có chủ đích, không phải integration test. Cần tạm allowlist IP máy đó rồi thu hồi sau. Script từ chối email đã có, không tự nâng role. Render Free không có shell; không đặt seed vào build/start command. Không seed demo/test tự động lên prod.

Tham khảo: [Atlas connection/users](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/), [network troubleshooting](https://www.mongodb.com/docs/atlas/troubleshoot-connection/), [Free limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/).

## 2. Render backend

1. Khi đã được phép deploy: kết nối GitHub repo, tạo **Web Service / Node**, branch `main`, root directory `backend`, instance **Free**, region gần Atlas. Việc Create service/Blueprint có thể bắt đầu deploy ngay, chỉ làm khi đã sẵn sàng.
2. Cấu hình thủ công theo bảng bên dưới hoặc dùng `render.yaml` ở root repo (Blueprint cũng chọn `main`). Không dùng cả hai để tạo hai service trùng nhau. File tắt auto-deploy; deploy thủ công khi được duyệt.

| Thông số | Giá trị |
| --- | --- |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` (`node src/server.js`), không dùng nodemon |
| Health check path | `/api/health` |
| Node | `NODE_VERSION=24.24.0`; kiểm tra npm build log khớp `11.21.3` |
| Auto-deploy | Off ban đầu; branch theo dõi `main` |

3. Điền đủ env trong bảng đầu guide. App mặc định listen mọi interface khi không truyền host, đọc PORT Render; không cần đổi CORS middleware hoặc bật credentials/cookie. Production từ chối origin HTTP/localhost hoặc thiếu CLIENT_ORIGIN trước khi kết nối DB.
4. Chọn một origin Vercel production ổn định và điền CLIENT_ORIGIN. Có thể lấy tên project/domain dự kiến trước, cập nhật chính xác sau khi Vercel cấp domain; health gọi không có Origin vẫn dùng được trong lúc chờ frontend. Không thêm wildcard `*.vercel.app` hoặc danh sách origins vào biến một-origin hiện tại.
5. Thêm outbound CIDR vào Atlas rồi kiểm tra deploy/log. Backend chỉ listen sau DB và `init()` của User/Registration/Hackathon/AuthRateLimit/Team/TeamJoinRequest hoàn tất. Đây là tạo index đã khai báo, không phải `syncIndexes`, drop/recreate hoặc migration. Trước restart trên DB cũ, owner kiểm actual indexes và duplicate membership/pending requests trên bản sao test; xử lý duplicate phải có kế hoạch được duyệt, không tự xóa dữ liệu để startup thành công. Index init lỗi chặn listen. Health trả 200 `{status:"ok"}` khi DB connected, 503 khi mất DB. Lỗi startup chỉ trả thông báo cấu hình tổng quát, không in URI.
6. Ghi lại URL HTTPS Render để cấu hình Vercel. Không chạy integration scripts qua service production.

Tham khảo: [Web services/PORT](https://render.com/docs/web-services), [Node version](https://render.com/docs/node-version), [health checks](https://render.com/docs/health-checks), [outbound IPs](https://render.com/docs/outbound-ip-addresses), [Blueprint fields](https://render.com/docs/blueprint-spec).

## 3. Vercel frontend

1. Khi được phép deploy: Import GitHub repo → framework **Vite**, **Root Directory `frontend`**, Production Branch **`main`** trong Git settings. Chọn Hobby nếu tài khoản/project đáp ứng điều kiện hiện hành. Import/Deploy sẽ publish site, chưa thực hiện ở Phase 6B.
2. `frontend/vercel.json` đặt install `npm ci`, build `npm run build`, output `dist`. Chỉ deploy static frontend; backend Express chạy trên Render.
3. Chọn Node **24.x** trong settings. Giữ nguyên package engines/lockfile đã chốt. **Q14:** Vercel chỉ chọn major, tự cập nhật patch/minor nên không cam kết đúng 24.24.0. Kiểm tra build log Node/npm; nếu khác bộ đã chốt, cần quyết định người dùng trước nghiệm thu hosting, không tự sửa engines/nâng package.
4. Đặt `VITE_API_URL` scope **Production** với URL Render + `/api`. Vercel đặt `VERCEL=1`; Vite config kiểm tra URL HTTPS, không credentials/query/hash/localhost và path đúng `/api`; cấu hình sai làm build thất bại.
5. SPA rewrite mọi path về `/index.html` theo hướng dẫn Vercel cho Vite; assets tồn tại vẫn do Vercel phục vụ. BrowserRouter xử lý `/dashboard`, `/teams/:id/board`, `/my-hackathons` sau refresh. API được Axios gọi trực tiếp Render; không rewrite `/api` tới backend ở Vercel.
6. Ghi domain production được cấp, đối chiếu CLIENT_ORIGIN Render chính xác. Nếu đổi domain, cập nhật origin backend trước rồi redeploy phần liên quan.
7. Preview: không gán production API/env cho scope Preview. Khi chưa có backend/DB testing riêng, không cấu hình Preview hoạt động; build bị chặn khi thiếu URL HTTPS là chủ đích. Khi cần preview thật, dùng service testing và CLIENT_ORIGIN đúng origin preview cố định. Không mở wildcard để preview truy cập prod.

Tham khảo: [Vite SPA routing](https://vercel.com/docs/frameworks/frontend/vite), [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Hobby plan](https://vercel.com/docs/plans/hobby).

## 4. Checklist sau deploy — chưa có kết quả chi tiết trong xác nhận 6C

- Mở HTTPS backend `/api/health`: 200; thử từ origin frontend: có allow-origin đúng; origin khác: 403 không allow-origin. Không coi CORS thay cho authentication.
- Mở frontend, Network request đi tới Render `/api`, không localhost/mixed content. Refresh trực tiếp `/dashboard`, `/my-hackathons`, `/teams/<id>/board`: SPA tải được, guard/401 đúng. JS/CSS assets trả đúng content type.
- Dùng tài khoản được phép, kiểm tra read-only trên prod; mọi test tạo/xóa/race dùng staging/test riêng. Không gọi scripts integration bằng prod URI. Hoàn thành Q13 browser khác/console sạch còn mở từ 6A; chưa tuyên bố T08 đạt.
- Nếu rollout lỗi, rollback frontend/backend về deployment trước tương thích; nếu env sai thì sửa env và redeploy. Không drop DB/rollback bằng seed/xóa dữ liệu. Trước thay đổi dữ liệu prod phải có bản sao lưu phù hợp.

## Gói miễn phí và chẩn đoán

Render Free ngủ sau 15 phút không có traffic, cold start khoảng một phút, 750 instance-hours/workspace/tháng; filesystem không bền vững, không có shell. Dữ liệu lưu Atlas. Cold start có thể vượt Axios timeout 10 giây: mở health chờ sẵn sàng rồi retry UI; chưa tăng timeout hoặc thêm keep-alive trong phạm vi này. Xem [Render Free](https://render.com/docs/free) để kiểm tra quota trước demo. Vercel Hobby/Atlas Free có hạn mức và điều kiện sử dụng riêng, kiểm tra dashboard trước khi chấp nhận chi phí; không chọn dịch vụ trả phí tự động.

| Triệu chứng | Kiểm tra |
| --- | --- |
| Backend không ready | DB user/password encoded, DB name, Atlas outbound CIDR, JWT >=32 bytes, CLIENT_ORIGIN, PORT; không chia sẻ URI/log có secret |
| CORS 403 | Origin Vercel chính xác, không dấu `/` cuối, không preview domain khác |
| Frontend không gọi API | VITE_API_URL Production có `/api`, rebuild sau đổi env, backend hết cold start |
| Refresh route 404 | Root frontend, vercel.json có trong main, rewrite được áp dụng |
| EBADENGINE/version khác | Q14: dừng nghiệm thu phiên bản, đối chiếu build logs và xin quyết định; không sửa lockfile tùy ý |

Khi triển khai lại, review/merge theo workflow và đối chiếu env/domain/allowlist hiện hành. 6A/6B đã merge main; không tạo lại service hoặc ghi đè env đang chạy chỉ vì làm theo checklist. Không có credential production trong tài liệu.

## AUTH Phase B — chuẩn bị trước AUTH Final (chưa triển khai production)

Recovery mặc định `PASSWORD_RECOVERY_ENABLED=false`: hai endpoint trả 503 rõ ràng, login/register vẫn dùng cấu hình cũ. Không ghi đè .env thực tế. Khi chuẩn bị development/test: cấu hình `BREVO_API_KEY`, `EMAIL_FROM_NAME` / `EMAIL_FROM_ADDRESS` dạng `tên HackathonHub và email sender đã xác minh`, `PASSWORD_RESET_ORIGIN` là origin frontend chính xác (HTTPS production, local HTTP chỉ localhost), `AUTH_RATE_KEY_SECRET` ngẫu nhiên ít nhất 32 byte. Sau khi đủ mới bật `PASSWORD_RECOVERY_ENABLED=true` và restart backend; startup validate config và init AuthRateLimit index. TTL mặc định/tối đa 15 phút; cooldown/email quota/timeout/quota IP trong backend/.env.example. Không đưa secret vào VITE_*.

Người dùng tự chuẩn bị tài khoản Brevo, domain và quyền DNS; xác minh sender SPF/DKIM, API key có quyền gửi, mailbox nhận test được phép và DB development/test có quyền riêng. Hướng dẫn chính thức: [Brevo domains](https://help.brevo.com/), [send email API](https://developers.brevo.com/reference/sendtransacemail). Không tự mua domain/nâng gói/sửa DNS. Chưa xác nhận bất kỳ điều kiện dịch vụ nào và không gửi email thử trong implementation. Chỉ AUTH Final mới xác minh delivery theo quyền riêng; mock không thay bằng chứng email thật.

SMTP không sử dụng; adapter dùng fetch HTTPS POST /emails với from/to/subject/html/text, timeout và không tự retry. Email lỗi riêng lẻ ghi cảnh báo cố định không nội dung, dọn token nếu hash còn khớp, client vẫn nhận thông điệp generic chống lộ tài khoản; 200 không chứng minh delivery. Thiếu cấu hình/disabled trả 503 cho mọi email trước lookup. Theo dõi cảnh báo và quota nhà cung cấp khi kiểm thử; không log request body/header/token/link. Webserver/frontend hosting cần giữ no-referrer và không gắn analytics trên trang reset. Fragment bị xóa ngay sau mount; reload yêu cầu mở lại link email. Reset không tự login.

Limiter B dùng socket IP, không tin X-Forwarded-For. Render proxy có thể gộp người dùng vào một quota; cần xác minh topology và chính sách IP ở C/AUTH Final trước nghiệm thu online. Không tự bật trust proxy=true. Không rollback backend sang bản không kiểm tra authVersion sau khi bật recovery; JWT cũ thiếu version chỉ hợp lệ khi User version 0. Không migration/xóa tài khoản hoặc index TTL trên User.

## AUTH Phase C — cấu hình bảo vệ và xác minh proxy

AUTH_RATE_KEY_SECRET hiện **bắt buộc** dù PASSWORD_RECOVERY_ENABLED=false: tạo secret ngẫu nhiên ≥32 byte, đồng nhất qua restart/mọi instance, lưu riêng ở backend env; không dùng JWT_SECRET thay thế. Thiếu secret/sai config từ chối startup trước DB. Index AuthRateLimit và dummy bcrypt hash init trước listen. Limiter lỗi DB trả 503, không bypass. Không sửa .env thật hoặc production trong implementation.

Các default: AUTH_LOGIN_MAX_FAILURES=5, AUTH_LOGIN_LOCK_MINUTES=5, AUTH_ALERT_COOLDOWN_MINUTES=30, AUTH_RATE_WINDOW_MINUTES=15, AUTH_LOGIN_IP_MAX=30; giữ AUTH_FORGOT_IP_MAX=5/AUTH_RESET_IP_MAX=10. Integer dương có giới hạn tập trung config/authSecurity.js. AUTH_TRUST_PROXY=false là mode duy nhất hiện được hỗ trợ; giá trị khác bị từ chối, không diễn giải env thành boolean tùy ý. Socket peer làm nguồn limiter cho cả login/recovery, header X-Forwarded-For bị bỏ qua. CORS expose Retry-After để frontend đọc quota nguồn.

Nếu email recovery chưa bật/cấu hình đầy đủ: login rate+lock vẫn hoạt động độc lập, lock transition ghi claim cooldown rồi cảnh báo cố định, không gửi/không retry; recovery giữ 503. Nếu cố bật recovery với config sai, backend từ chối startup như B. Alert dùng adapter/config Brevo đã có, không cần secret email thứ hai; cảnh báo chỉ link /forgot-password, không phát reset token. Crash sau claim/trước send có thể mất email, không rollback lock; không có durable outbox trong MVP.

Proxy Verification **PENDING**, online validation **NOT RUN**. Socket IP có thể gộp nhiều người dùng Render. AUTH Final chỉ sau khi được phép: dùng môi trường staging/test riêng, kiểm tra tài liệu/topology ingress và các đường vào backend; xác nhận proxy có ghi đè header nguồn hay không, số hop đáng tin, đường bypass và IPv4/IPv6. So sánh request từ hai nguồn và request kèm X-Forwarded-For giả qua ingress/đường trực tiếp; chỉ ghi kết quả đã che IP/secret, không log auth body/header. Chưa có bằng chứng thì giữ false; nếu cần chính sách trust CIDR/hop, cập nhật code/config và test riêng sau khi chốt bằng chứng, không bật true để thử. Không tuyên bố rate limiting production đúng trước bước này.

## Brevo migration — hướng dẫn local hiện hành (thay hướng dẫn provider B/C cũ)

Quyết định 2026-12-17: thay Resend bằng Brevo. Người dùng xác nhận đã có account/API key transactional, Gmail sender verified và đã gửi thử độc lập tới tài khoản khác; đây KHÔNG phải integration test HackathonHub. Không yêu cầu mua domain riêng cho cấu hình Gmail hiện tại. Gmail sender có thể bị Brevo thay From sang domain gửi của Brevo, có rủi ro Spam; kiểm tra From thực tế, Inbox/Spam và log delivery trong AUTH Final, không giả định verified sender bảo đảm delivery. Domain authentication là lựa chọn khi có domain riêng, không là điều kiện cấu hình Gmail hiện tại.

Tự sửa backend/.env bằng editor, không gửi key qua chat: bỏ RESEND_API_KEY và EMAIL_FROM; thêm BREVO_API_KEY (key transactional thật), EMAIL_FROM_NAME=HackathonHub, EMAIL_FROM_ADDRESS=email Gmail sender đã verified. PASSWORD_RECOVERY_ENABLED=true, PASSWORD_RESET_ORIGIN=http://localhost:5173, EMAIL_TIMEOUT_MS=5000. Giữ token TTL=15, cooldown=60, quota=3 và các default security trong backend/.env.example; AUTH_TRUST_PROXY=false.

AUTH_RATE_KEY_SECRET: tạo random ≥32 byte bằng password manager hoặc `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` trong terminal riêng, lưu vào env backend và giữ đồng nhất qua restart/instance; không chia sẻ đầu ra. Giữ JWT_SECRET riêng ≥32 byte. MONGODB_URI phải tới DB development/test và database user readWrite chỉ DB đó, tuyệt đối không production; hướng dẫn Atlas tại ATLAS_SETUP.md. PORT=5000, CLIENT_ORIGIN=http://localhost:5173; frontend/.env VITE_API_URL=http://localhost:5000/api, không VITE secret.

Kiểm tra config không in secret từ root: `node -e "require('./backend/node_modules/dotenv').config({path:'backend/.env',quiet:true}); try { require('./backend/src/config/authSecurity').readSecurity(); if(!require('./backend/src/config/recovery')()) throw Error(); console.log('Configuration valid'); } catch { console.error('Configuration missing or invalid'); process.exitCode=1; }"`. Lệnh chỉ validate, không DB/email. Sau xác nhận DB test, khởi động `npm.cmd run dev --prefix backend` và terminal khác `npm.cmd run dev --prefix frontend`; không mở thêm server nếu cổng đang có server. Chưa tự thực hiện AUTH Final hoặc gửi email trong migration.

Adapter POST https://api.brevo.com/v3/smtp/email dùng api-key, sender {name,email}, to [{email}], subject/htmlContent/textContent, timeout hiện có; response có messageId chỉ là API accepted, không chứng minh delivery. Không tự retry, không log provider body/key/link/token. Thiếu email vẫn giữ login protection, recovery disabled 503; bật config sai từ chối startup. Chính sách recovery/lock/JWT/schema không đổi.
