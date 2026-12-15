# Phase 6A — Integration Testing & Security Review

Ngày 2026-12-15 (Asia/Saigon). Nhánh `feature/mvp-integration`, tạo từ main đã fetch/fast-forward `8cc9137` (merge Phase 5). Working tree sạch trước làm. Chỉ Phase 6A; chưa deploy/Phase 6B/báo cáo BTL/commit/push.

## Bằng chứng và kết quả

| Phạm vi | Expected / bước thực hiện | Actual |
| --- | --- | --- |
| T01–T03 | 3 User + 1 Admin fixture; đăng ký/login HTTP thật, Admin tạo cuộc thi, guest tìm/xem, User ghi bị 403 | PASS trong 49 HTTP/Atlas checks mới |
| T04–T07 xuyên module | Member lưu/preparing, Leader tạo đội/thêm Member/giao Task quá hạn; Dashboard 1 saved/1 assigned/0 done; Member done → 1 done, loại khỏi deadline | PASS; Task persisted được đọc trực tiếp Atlas |
| Thu hồi membership | Task còn tồn tại chặn xóa thành viên 409; giao lại rồi xóa → Member đọc đội 404, Dashboard assigned=0 | PASS, dùng cùng token trước/sau thu hồi quyền |
| Archive và ownership | Admin/người ngoài không đọc đội hoặc sửa lượt lưu của Member; archive qua API → public 404 nhưng Team/Registration summary còn; registered và bỏ lưu cập nhật Dashboard | PASS |
| Auth/CORS/input | Guest các endpoint riêng 401; sửa role 400, query userId 400; Origin khác 403, preflight origin đúng 204 và allow-origin chính xác | PASS |
| Browser 2 tài khoản | Edge native :5180 → backend :5006 → Atlas test; Member login/board, overdue, done → progress 100%; Dashboard counts 0/0/1/1, recent done, không deadline; reload giữ dữ liệu; logout/login Leader đọc cùng đội | PASS; Leader thấy Task done/progress 100% và controls Leader; Member chỉ thấy đổi status |
| Production build | `frontend: npm.cmd run build` | PASS, Vite 8.4.3, 109 modules |
| Dependency advisory | `backend: npm.cmd audit --omit=dev --json`; `frontend: npm.cmd audit --json` | 0 vulnerabilities được registry báo tại thời điểm chạy; không thay package/lockfile |
| Thông tin nhạy cảm | So khớp các giá trị URI/JWT_SECRET/ADMIN_PASSWORD cục bộ có giá trị trong file tracked và build assets; kiểm tra env tracked | 112 file, 0 matches; chỉ .env.example/config được tracked, không .env thật |

49 là số request/preflight có assertion, không phải 49 kịch bản độc lập. Tái chạy từ `backend`: `node scripts/check-mvp-integration.js` (Node theo README). Script dùng `hackathonhub_auth_test`, random credentials/token process riêng, API app thật trên loopback/cổng ngẫu nhiên, chỉ cleanup IDs/email fixture, không drop DB. PASS cleanup User/Team; cleanup Task/Registration/Hackathon thực thi không lỗi. Browser dùng fixture riêng, cleanup theo IDs/email; User/Team/Task/Registration còn 0, Hackathon fixture đã xóa. Harness chứa credential browser tạm đã xóa; không lưu tài khoản demo trong Git.

## Tận dụng bằng chứng Phase 1–5

- [Phase 1](PHASE_1_TEST_REPORT.md): startup/health/DB failure, CORS, payload/error handling, clean install và SPA fallback. Đọc kết quả nghiệm thu cuối; các lỗi Atlas/giới hạn đầu báo cáo là lịch sử.
- [Phase 2](PHASE_2_TEST_REPORT.md): 25 Auth integration checks, token expired/signature/role DB/user bị xóa, bcrypt/password boundaries, profile/logout/session/race; không đổi Auth nên không chạy lại nguyên bộ.
- [Phase 3](PHASE_3_TEST_REPORT.md): 53 Hackathon HTTP/Atlas checks, query/filter/pagination/escaped regex, Admin CRUD/validation/archive, browser mobile/loading/empty/error.
- Phase 4 không có TEST_REPORT riêng: dùng checkpoint Phase 4 trong [PROGRESS](PROGRESS.md), script `check-teams.js` (47 checks + hai race) và `team.test.js`; membership, phân quyền Task, transaction/index đã có bằng chứng. Không tạo báo cáo Phase 4 thay thế.
- [Phase 5](PHASE_5_TEST_REPORT.md): 55 Registration/Dashboard checks + duplicate race, sorting/limit/tie deadlines/recent, archived summaries; browser loading/empty/error/Offline/retry. Không thay nguồn/cấu hình/dependencies nên không chạy lại các bộ module/local đã PASS. Test xuyên module mới bổ sung các chỗ nối và quyền thay đổi theo trạng thái.

## Security review và giới hạn

Đã đọc routes/middleware/controllers liên quan: JWT chỉ HS256 và có hạn, user/role lấy từ DB; passwordHash select:false/serialization; whitelist body, ID/date/status checks; ownership Registration và membership/Leader/assignee Task phía backend; Admin không bypass đội; transaction kiểm tra lại membership và index unique. Regex tìm tên được escape; lỗi generic không trả stack/URI; link ngoài HTTP(S), target blank kèm noopener/noreferrer; không dangerouslySetInnerHTML; token theo baseline sessionStorage, 401 có kiểm tra token request để tránh xóa phiên mới. Không phát hiện lỗi thực tế cần sửa mã ứng dụng trong phạm vi đã kiểm tra.

Không coi đây là chứng nhận không còn lỗ hổng. Chưa kiểm tra tải lớn, mọi race/thiết bị/browser; backend audit chỉ production dependencies. Logout phía client xóa sessionStorage theo baseline, chưa có server token revocation. Không đổi thiết kế này trong Phase 6A.

Browser connector báo host unavailable, fallback Edge native thành công. Profile thường có eJOY chèn DOM; không kết luận console sạch hoặc cross-browser. Sau khi thấy Leader done, công cụ phát hiện input của người dùng: đọc lại xác nhận state rồi dừng điều khiển; tab test có thể còn mở, fixture và backend đã vô hiệu hóa/dọn. Không chạy lại mobile/Offline đã có bằng chứng; UI Bỏ lưu/link ngoài vẫn chưa có thao tác browser mới (API bỏ lưu và cấu trúc link đã kiểm tra). Đây là giới hạn nghiệm thu UI, không báo PASS cho thao tác chưa chạy.

Không còn blocker API/Atlas/build. Q13: gate browser khác/console sạch của Phase 6 còn mở, cần hoàn thành trước kết luận toàn Phase 6; không tự chuyển sang 6B. Chưa làm T08/HTTPS/hosting, seed tài khoản demo bền vững, báo cáo/slide BTL hoặc review bởi thành viên khác. Chỉ dùng Admin + 3 User fixture tạm cho integration, không seed vào DB ứng dụng.
