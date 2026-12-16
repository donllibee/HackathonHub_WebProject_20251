# Technical Handover — HackathonHub

Ngày bàn giao: 2026-12-16. Dừng phát triển tại checkpoint hiện tại; chuyển Product Enhancement từ Phase 7 trở đi cho thành viên kế thừa. Đây là tài liệu bắt đầu, không phải xác nhận hoàn tất mọi gate Phase 6 hoặc lệnh triển khai Phase 7.

## 1. Baseline và trạng thái Git

- Khi bắt đầu bàn giao: `main`, HEAD `ef53c87` (`docs: add product enhancement plan`), working tree sạch; tracking `origin/main` không báo ahead/behind. Không fetch trong lượt này nên chưa xác minh remote mới nhất.
- Origin: `git@github.com:donllibee/HackathonHub_WebProject_20251.git`.
- Baseline mã MVP: `743ec04` (đã merge 6A/6B). HEAD có tài liệu bổ sung; chưa xác nhận deployed commit trùng baseline hay HEAD. Không tạo tag/release.
- Người dùng đã xác nhận triển khai/nghiệm thu online tổng quát: [Vercel](https://hackathon-hub-web-project-20251.vercel.app/) và [Render](https://hackathonhub-api.onrender.com). Không kiểm thử online lại trong bàn giao.
- Lượt bàn giao chỉ thay đổi `docs/HANDOVER.md`, `README.md`, `AGENTS.md`, `docs/PROGRESS.md`; được người dùng yêu cầu commit/push qua nhánh `docs/technical-handover`, không push thẳng main. Người nhận cần checkout nhánh bàn giao nếu PR chưa merge; không nhận thay đổi chưa được push.

MVP đã có Auth/Profile; khám phá, lọc và quản trị Hackathon/xóa mềm; Team và quản lý thành viên; Task Kanban/quyền Leader–assignee/tiến độ/quá hạn; lưu và tự khai báo trạng thái đăng ký; Dashboard. Đăng ký thật vẫn tại website ban tổ chức. Không có chat/AI, khôi phục mật khẩu, chuyển Leader, xóa đội hoặc restore Hackathon. Component TODO không tự đồng nghĩa thiếu chức năng: một số luồng nằm trực tiếp trong trang.

T01–T07 có bằng chứng kỹ thuật đã ghi nhận; ma trận, nguồn xác nhận và giới hạn tại [PHASE_6C_TEST_REPORT](PHASE_6C_TEST_REPORT.md). Không chạy lại toàn bộ test chỉ để bàn giao tài liệu.

## 2. Bắt đầu trên máy mới

### Clone và runtime

Cần Git, editor và quyền đọc repository; SSH cần key của chính người nhận được GitHub chấp nhận. Có thể dùng HTTPS thay SSH nếu phù hợp quyền tài khoản.

```powershell
git clone git@github.com:donllibee/HackathonHub_WebProject_20251.git
cd HackathonHub_WebProject_20251
git status -sb
git log -1 --oneline
```

Đối chiếu commit nhận được với baseline và checkpoint mới nhất. Không reset về `743ec04` vì sẽ bỏ tài liệu bổ sung. Chủ sở hữu cần cung cấp commit bàn giao sau khi tự review/commit/push.

Cài **Node 24.24.0, npm 11.21.3** đúng hai package.json và `.node-version`, từ nguồn chính thức hoặc trình quản lý phiên bản đáng tin cậy. Không phụ thuộc đường dẫn Node portable của máy cũ. Mở lại terminal sau thay PATH. Nếu npm đi kèm khác phiên bản, trong môi trường Node vừa chọn chạy `npm.cmd install --global npm@11.21.3`, rồi kiểm tra lại. Nếu không lấy được đúng phiên bản, ghi blocker vào PROGRESS và hỏi người phụ trách; không tự đổi manifest/lockfile.

```powershell
node --version
npm.cmd --version
# Kỳ vọng v24.24.0 và 11.21.3 trước khi tiếp tục
cd backend
npm.cmd ci
cd ../frontend
npm.cmd ci
cd ..
```

Chạy `npm ci` riêng hai thư mục, không cài ở root và không thay bằng `npm install` để cập nhật dependency. PowerShell dùng `npm.cmd` để tránh npm.ps1 bị execution policy chặn; macOS/Linux dùng `npm`. Stack và bảng phiên bản đầy đủ tại [README](../README.md).

### Env và Atlas

Từ root, chỉ copy khi file chưa tồn tại:

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Điền bằng editor, không gửi giá trị qua chat/log/Git:

| File | Cấu hình local |
| --- | --- |
| backend/.env | `NODE_ENV=development`, `PORT=5000`, `CLIENT_ORIGIN=http://localhost:5173`; `MONGODB_URI` tới DB development; `JWT_SECRET` ngẫu nhiên ít nhất 32 byte; ADMIN_* chỉ dùng khi chủ động seed |
| frontend/.env | `VITE_API_URL=http://localhost:5000/api`; mọi VITE_* đều công khai |

Theo bước tạo cluster/database user/IP allowlist/URI trong [ATLAS_SETUP](ATLAS_SETUP.md). **Tài liệu đó ghi lịch sử Phase 1: đoạn “JWT_SECRET chưa dùng/để trống”, giao diện Foundation và yêu cầu tiếp tục Phase 1 không áp dụng cho MVP hiện tại.** Dùng template env hiện tại và cấu hình JWT ở trên.

Atlas phải hỗ trợ transaction/replica set cho Team/Task. Tạo database user riêng, `readWrite` chỉ DB development (ví dụ `hackathonhub_dev`), thêm IP công khai của máy backend; chỉ định tên DB trong URI, encode riêng password nếu có ký tự đặc biệt. Atlas account và database user là hai loại tài khoản khác nhau. Không cần MongoDB local hay cài driver riêng. Không tự seed production; dữ liệu mẫu/Admin không đi kèm clone. Khi cần seed development, xem lệnh và giới hạn ở README, dùng thông tin riêng ngoài Git.

### Chạy và xác minh setup

Hai terminal riêng, bắt đầu từ root:

```powershell
# Terminal 1
cd backend
npm.cmd run dev
```

```powershell
# Terminal 2
cd frontend
npm.cmd run dev
```

Mở `http://localhost:5173`. Từ terminal khác, `Invoke-RestMethod http://localhost:5000/api/health` kỳ vọng `{"status":"ok"}` khi DB connected. Đăng ký tài khoản development và smoke đăng nhập/trang khám phá; DB mới có thể chưa có cuộc thi. Đây là bước xác minh cần chạy trên máy người nhận, chưa được thực hiện lại trong lượt bàn giao.

Backend chỉ listen sau khi kết nối/index sẵn sàng. Nếu lỗi: kiểm tra runtime, URI/database user/IP/DNS, cổng 5000/5173 và origin chính xác; không tắt TLS. Frontend strictPort không tự đổi cổng. Restart tiến trình sau đổi env; `localhost` và `127.0.0.1` là origin khác nhau. Preview :4173 cần CLIENT_ORIGIN tương ứng, xem README. Không mở nhiều server trùng port. Build và kiểm thử khi được yêu cầu theo module/gate trong [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md), không mặc định chạy toàn bộ integration khi chỉ setup.

## 3. Quyền truy cập và tách môi trường

| Quyền cần bàn giao | Cách dùng |
| --- | --- |
| GitHub | Read để clone; collaborator/write để tạo branch/PR khi được giao; reviewer khác trước merge, không push thẳng main |
| MongoDB Atlas | Thành viên project với quyền tối thiểu cần thiết để quản lý DB user/network; DB user riêng từng môi trường, không dùng Atlas login làm credential ứng dụng |
| Vercel / Render | Mời tài khoản riêng vào project/service để xem deployment commit, logs/runtime/env; quyền deploy chỉ khi được giao rõ ràng |
| Domain/DNS nếu có | Chỉ cấp khi có việc liên quan; hiện chưa ghi nhận custom domain cần chuyển |
| Tài liệu/BTL và người phụ trách | Chốt thành viên nhận việc, rubric/deadline và nơi lưu ảnh/log/slide; tên thành viên hiện chưa có trong tài liệu |

Không cần chia sẻ tài khoản ChatGPT hoặc lịch sử session. Người nhận dùng Codex trên tài khoản riêng với checkout repo; tự thiết lập quyền công cụ cần dùng. Không chuyển token, SSH private key hoặc credential tài khoản cá nhân của người bàn giao.

- **Development:** backend local, DB/user dev, JWT secret dev và origin local.
- **Test/Preview:** DB/user test riêng (ví dụ `hackathonhub_test`), backend riêng, JWT secret riêng; Vercel Preview trỏ backend test. Không để preview hoặc integration script dùng prod. Kiểm tra DB đích và cơ chế cleanup từng script trước chạy.
- **Production:** DB/user prod, secret prod, `NODE_ENV=production`, CLIENT_ORIGIN HTTPS chính xác; frontend chỉ giữ API URL công khai. Giữ dữ liệu thật; không chạy fixture/seed/test phá dữ liệu. Tham khảo [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md), không tự deploy từ hướng dẫn này.

Ưu tiên project/cluster tách biệt khi có thể; tối thiểu DB và user phải tách với quyền giới hạn đúng DB. Chuyển secret qua password manager/kênh riêng được nhóm chấp thuận; lưu local .env hoặc secret settings hosting, không đưa vào Git, báo cáo, slide, ảnh hay prompt. Cấp credential mới cho người nhận và thu hồi quyền cũ theo trách nhiệm; rotate nếu nghi lộ. Khi đổi JWT secret, token cũ sẽ mất hiệu lực. Không đưa secret vào VITE_*; che URI/token trong logs và minh chứng.

## 4. Tiếp tục với Codex mà không cần session cũ

1. Đọc [AGENTS](../AGENTS.md), checkpoint đầu [PROGRESS](PROGRESS.md), tài liệu này và Phase/task tương ứng trong [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md); kiểm tra Git thực tế trước sửa.
2. Đọc [PRODUCT_ENHANCEMENT_PLAN](PRODUCT_ENHANCEMENT_PLAN.md) cho lựa chọn cải tiến. Chỉ mở [API_SPEC](API_SPEC.md), [DATABASE](DATABASE.md), [ARCHITECTURE](ARCHITECTURE.md), [TEAM_ASSIGNMENT](TEAM_ASSIGNMENT.md) và mã liên quan khi task cần. PDF vẫn là baseline, không tự chốt yêu cầu còn thiếu.
3. Người phụ trách chọn ID/phạm vi, người nhận và gate trước khi giao triển khai. Không coi bàn giao là cho phép Phase 7, commit/push/deploy hoặc làm tất cả đề xuất.
4. Sau task: test theo ảnh hưởng và gate, cập nhật checkpoint ngắn, ghi bằng chứng/giới hạn/blocker; giữ lịch sử bên dưới. Không biến kết quả cũ thành PASS của môi trường mới.

Prompt khởi động gợi ý (thay phần trong ngoặc trước khi giao):

> Đọc AGENTS.md, checkpoint docs/PROGRESS.md và docs/HANDOVER.md; kiểm tra trạng thái Git. Tôi giao [ID/task, Phase, phạm vi cụ thể]. Đối chiếu phần liên quan của IMPLEMENTATION_PLAN và PRODUCT_ENHANCEMENT_PLAN; giữ API/DB và giới hạn MVP. Chỉ làm phạm vi được giao, kiểm thử theo ảnh hưởng, cập nhật checkpoint. Không tự commit/push/deploy/chuyển Phase. Nếu gate hoặc quyết định còn thiếu, ghi blocker và tiếp tục phần độc lập.

## 5. Đề xuất và việc còn lại

Chi tiết tiêu chí, độ phức tạp và Design System chỉ giữ tại [PRODUCT_ENHANCEMENT_PLAN](PRODUCT_ENHANCEMENT_PLAN.md); bảng này là chỉ mục, cập nhật trạng thái 2026-12-16 (U01–U04 + F01 đã triển khai, phần còn lại chưa chọn):

| ID | Đề xuất |
| --- | --- |
| U01 | Chuẩn hóa token, control, feedback và nhãn |
| U02 | Mobile/navbar/form, chuỗi dài và accessibility |
| U03 | Xác nhận trước xóa Task/thành viên/bỏ lưu |
| U04 | Tách loading/error, giữ form và phản hồi thao tác |
| U05 | Phân cấp card/detail, editor Task/Admin và board |
| U06 | Hiện mật khẩu, lỗi field/Hồ sơ, hướng dẫn bộ lọc |
| F01 | Đồng bộ trạng thái Lưu, giữ ngữ cảnh đăng nhập |
| F02 | Lọc dữ liệu đã tải ở Đã lưu/board |
| F03 | Giữ bộ lọc khi quay lại, CTA từ Dashboard |
| A01 | Kéo thả Task, giữ quyền/rollback/select thay thế |

Gói khuyến nghị cũ U01–U04 + F01 đã được owner chọn và triển khai ở PR #10; các ID còn lại vẫn là đề xuất. Phase 7 trong kế hoạch chính thức là mở rộng tùy chọn **tối đa một tính năng, chỉ sau T01–T08 đạt và có yêu cầu riêng**; có thể bỏ qua. Không có Phase 8+ được phê duyệt trong kế hoạch hiện tại. Nếu nhóm muốn ánh xạ Product Enhancement sang Phase 7 hoặc Phase mới, phải chốt phạm vi/kế hoạch rõ ràng, không tự đánh số lại hay coi danh sách trên là hợp đồng.

| Việc mở | Trạng thái mới nhất (2026-12-16) |
| --- | --- |
| Q13 browser/console | **Đóng một phần**: Chromium headless khác Edge của các Phase trước, 0 error/0 uncaught trên 9 route; đã smoke Bỏ lưu (hủy/đồng ý) và link ngoài (`target=_blank`, `rel="noopener noreferrer"`). Bằng chứng [6E](PHASE_6E_LIVE_VERIFICATION.md). Chưa chạy Bỏ lưu trên DB online vì DB production rỗng |
| Q14 runtime hosting | **Còn mở**: chưa có quyền Vercel/Render để đọc build log/runtime. Giảm thiểu: `.node-version` 24.24.0 + `engines` trong hai package.json; cần chủ sở hữu mời tài khoản read |
| T08 / nghiệm thu | **Đo được một phần**: HTTPS FE/BE, health 200, CORS đúng (origin lạ 403), SPA deep link 200, console sạch — xem [6E](PHASE_6E_LIVE_VERIFICATION.md). Deployed commit và nghiệm thu UI chi tiết vẫn thuộc người dùng |
| Minh chứng / BTL | Đã có bản nháp kỹ thuật [BAO_CAO_BTL](BAO_CAO_BTL.md) dựa trên mã nguồn và báo cáo Phase; chưa đối chiếu rubric (Q03), chưa thu bộ ảnh/log chính thức |
| Slide / demo | Đã có dàn slide 12 mục và kịch bản demo 10 phút kèm phương án dự phòng: [SLIDES_DEMO](SLIDES_DEMO.md); chưa duyệt nội dung với nhóm |
| Quyết định tổ chức | Còn mở: owner nhận bàn giao, deadline/rubric, hậu tố 20251/20261, tên thành viên; hai tài liệu PDF dẫn chiếu chưa được cung cấp |
| Gói U01–U04 + F01 | **Đã triển khai** trên `feature/enhancements-p1` (PR #10), kiểm chứng trên production build + DB thật; chờ review/merge (merge `main` = deploy production) |

Thứ tự đề nghị: bàn giao quyền và commit tài liệu → xác minh setup máy mới → bổ sung nghiệm thu còn thiếu → chọn phạm vi cải tiến nếu cần → nghiệm thu phần thay đổi → minh chứng/BTL/slide/demo. Đây là đề nghị, không thay gate hay cấp quyền hành động.

## 6. Kiểm tra và giới hạn bàn giao

Đã đối chiếu setup với hai package.json, scripts, env.example và tài liệu cấu hình; kiểm tra link nội bộ, UTF-8, Git diff/whitespace và dấu hiệu credential trong các tài liệu thay đổi. Không đọc/in .env thật, không cài dependencies, chạy app/build/DB/browser hoặc toàn bộ tests; chưa chứng minh setup sạch trên máy mới hay runtime online. Trạng thái Git ở mục 1 là snapshot trước sửa tài liệu; xem `git status` hiện tại trước bàn giao thực tế.
