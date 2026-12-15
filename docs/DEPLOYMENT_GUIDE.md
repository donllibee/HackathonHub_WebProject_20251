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
5. Thêm outbound CIDR vào Atlas rồi kiểm tra deploy/log. Backend chỉ listen sau DB và index User/Registration sẵn sàng; các model khác giữ cơ chế Mongoose hiện hữu. Health trả 200 `{status:"ok"}` khi DB connected, 503 khi mất DB. Lỗi startup chỉ trả thông báo cấu hình tổng quát, không in URI.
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
