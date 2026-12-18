# Kế hoạch triển khai và nghiệm thu

Nguồn: PDF trang 3, 6-13; Phase 0 và quy trình dừng do người dùng quy định. PDF có lộ trình 4 tuần, chưa đánh số Phase. Người dùng xác nhận ngày 2026-12-15: tài liệu này là kế hoạch triển khai chính thức; Phase 4 Team/Task, Phase 5 Registration/Dashboard, kiểm thử toàn hệ thống tại Phase 6. Mỗi Phase chỉ chạy khi người dùng yêu cầu rõ ràng; không tự commit/push/deploy.

## Quy trình chung

Đọc AGENTS/tài liệu → kiểm tra trạng thái → xác định phạm vi → triển khai → test đúng/sai/quyền → sửa lỗi → cập nhật tài liệu/PROGRESS → báo cáo → dừng. Chọn công cụ test phù hợp ở Phase liên quan, chưa cài framework trong Phase 0. Không commit/push/deploy tự động.

| Phase | Phạm vi / owner | Kiểm thử và tiêu chí nghiệm thu |
| --- | --- | --- |
| 0 Project Initialization | Đọc 13 trang, kiểm tra repo, 9 Markdown bắt buộc, env/gitignore, skeleton; nhóm/mentor | Đủ tài liệu/link/cấu trúc, khớp schema/API/owner PDF; ghi vấn đề; file khung không logic, không dependencies/DB/deploy; giữ PDF và nội dung README hợp lệ |
| 1 Nền tảng chạy local | TV1 frontend, TV2 backend; chốt Node/npm/Vite/Tailwind trước cài; scripts/lockfiles, React shell/routes, Express/DB/test DB/CORS/health | Hai phần chạy local, backend chỉ listen sau DB thành công; health 200 {status:ok}, frontend gọi qua Network; DB sai không mở server; env không secret; dev/build đạt. Chưa Auth/nghiệp vụ |
| 2 Tài khoản và phân quyền | TV2; User model, register/login/me/profile, auth/admin middleware, sessionStorage/logout, seed admin | Register đúng 201; duplicate email 409; không tự chọn admin; password sai 401; thiếu/hết hạn token 401; User gọi admin bị 403 (test route/middleware phù hợp); không passwordHash/log secret; reload tab giữ session, logout xóa |
| 3 Hackathon Discovery/Admin | TV1 cả FE/BE, TV4 phối hợp vị trí nút Lưu | T01/T02: tìm tên/lọc/phân trang/openOnly đúng, archived 404/ẩn public, Admin CRUD mềm, User ghi 403, ngày/URL sai 400, reload giữ DB, seed 8-12 cuộc thi, desktop/mobile/loading/empty/error |
| 4 Team và Task | TV3; TV2 review quyền, TV4 hỗ trợ test/demo | T05/T06: tạo đội/thêm tài khoản có sẵn, trùng/đội khác 409, không xóa Leader/thành viên còn Task, người ngoài/Admin không thuộc đội không đọc; Leader CRUD, Member chỉ status việc mình, assignee trong đội, taskId đội khác bị chặn; progress 0% khi rỗng, overdue đúng, reload giữ trạng thái |
| 5 Registration và Dashboard | TV4; TV1 tích hợp nút Lưu | T04/T07: lưu trùng 409, ownership, đổi status/bỏ lưu, giữ archived qua API riêng; link ngoài an toàn; số đếm/deadline/recent đúng và không lộ đội khác, tối đa 5/sort đúng, reload; loading/empty/error |
| 6 Tích hợp, triển khai và bàn giao MVP | TV4 chủ trì, TV2 DB/security, cả nhóm test/báo cáo | Local E2E 2 tài khoản trước deploy; seed Admin+3 User; T01-T08, HTTPS FE/BE/DB, SPA refresh, CORS đúng, browser khác, không console lỗi nghiêm trọng; README cài/env/link/giới hạn host, báo cáo/slide/demo. Chỉ deploy khi được yêu cầu rõ ràng |
| 7 Mở rộng tùy chọn | Tối đa một: nguồn dữ liệu/kéo thả/WebSocket; owner chốt sau | Chỉ khi T01-T08 đạt và có yêu cầu; test quyền/lỗi/khôi phục dữ liệu theo phạm vi, không làm suy giảm MVP. Có thể bỏ qua hoàn toàn |

Phase 1 có kết nối DB/health vì thuộc nền tảng PDF, nhưng **không được thực hiện trong Phase 0**. Vấn đề cần chốt được xử lý trước phần phụ thuộc; không tự lựa chọn phiên bản hoặc payload để vượt gate.

Tiến độ thực tế: Phase 1 đã hoàn tất triển khai và kiểm thử kỹ thuật, gồm clean install, backend unit/HTTP tests, Atlas ping thật, health 200/503, browser FE–BE–DB và các trạng thái UI, mobile, build/preview. Bộ phiên bản ở README; ma trận F01-F12 và bằng chứng tại [PHASE_1_TEST_REPORT](PHASE_1_TEST_REPORT.md). Người dùng đã trực tiếp nghiệm thu Phase 1 thành công; không chuyển Phase 2 khi chưa có yêu cầu mới. Tài liệu cài máy mới ở [ATLAS_SETUP](ATLAS_SETUP.md).

## Gate MVP giữ nguyên PDF trang 12

Cập nhật trạng thái 2026-12-16: 6A/6B đã merge main; người dùng xác nhận triển khai/nghiệm thu online và cung cấp URL. Phase 6D chỉ ghi baseline mã nguồn `743ec04` và tài liệu; ma trận T01–T08, nguồn xác nhận và Q13/Q14 còn mở tại [PHASE_6C_TEST_REPORT](PHASE_6C_TEST_REPORT.md). Chưa làm báo cáo BTL/slide/demo hoặc Product Enhancement. Không đổi số Phase/gate; các đoạn trạng thái Phase 1–5 bên dưới là lịch sử tại thời điểm triển khai.

Phase 5 đã được người dùng yêu cầu và triển khai trên `feature/registration-dashboard` từ main `6f2889b` (merge PR #4 Phase 4). T04/T07: 55 HTTP/Atlas checks, duplicate race, local/regression, build và browser smoke PASS; chi tiết/giới hạn tại [PHASE_5_TEST_REPORT](PHASE_5_TEST_REPORT.md). Chờ nghiệm thu Phase 5, chưa chuyển Phase 6. Phase 4 giữ bằng chứng T05/T06 47 HTTP/Atlas + hai race, 27 local/regression, build/browser smoke PASS; checkpoint [PROGRESS](PROGRESS.md). Các trạng thái Phase trước dưới đây là lịch sử.

Phase 3 đã triển khai và kiểm tra T01/T02 trên `feature/hackathons`: 26 local tests, 53 HTTP/Atlas checks, hồi quy 25 Auth checks, browser public/Admin/mobile/loading/empty/error và production build đạt. Đang chờ người dùng nghiệm thu; bằng chứng và cách kiểm tra tại [PHASE_3_TEST_REPORT](PHASE_3_TEST_REPORT.md). Không chuyển Phase 4, commit/push/deploy khi chưa có yêu cầu.

Phase 2 đã hoàn tất và được người dùng nghiệm thu trên feature/auth; 22 local tests, 25 integration checks và browser E2E/build đạt. Chi tiết và giới hạn kiểm thử tại [PHASE_2_TEST_REPORT](PHASE_2_TEST_REPORT.md). Không triển khai Phase 3 khi chưa có yêu cầu mới.

| ID | Kịch bản | Kết quả |
| --- | --- | --- |
| T01 | Guest tìm Hackathon | Lọc đúng, detail/link ngoài hoạt động |
| T02 | Admin quản lý | Thêm/sửa/lưu trữ, User ghi 403 |
| T03 | Auth | Register/login/logout, token thiếu/hết hạn 401 |
| T04 | Registration | Lưu/status/bỏ lưu, không trùng, không truy cập người khác |
| T05 | Team | Leader thêm người, Member thấy, người ngoài bị từ chối |
| T06 | Task | CRUD đúng quyền, assignee trong đội, Member chỉ status của mình |
| T07 | Dashboard | Count/deadline đúng, dữ liệu giữ sau reload |
| T08 | Deployment | Online FE/BE/DB, refresh route, không lỗi console nghiêm trọng |

T01–T07 có bằng chứng kỹ thuật ở các báo cáo module/6A; T08 có xác nhận online tổng quát từ người dùng, chưa đủ kết quả chi tiết mọi gate. Không suy ra toàn bộ T01–T08 hoàn tất từ xác nhận chung. Mỗi test Phase phải lưu bước thực hiện, dữ liệu/role, expected/actual và kết quả. Chốt deadline/rubric giảng viên trước khi gắn lịch; đối chiếu kế hoạch 4 tuần ở TEAM_ASSIGNMENT.

Definition of Done PR nghiệp vụ: chạy thật API/DB, UI loading/error/empty, validate/quyền backend, test ca đúng/sai, không secret, review khác người và mô tả cách test. Phase 0 nghiệm thu bằng tài liệu/skeleton, không giả lập tiêu chí chạy ứng dụng.


## Profile Enhancement — PROFILE G (approved 2026-12-18)

Người dùng yêu cầu riêng PROFILE G trước PROFILE Final, không đánh số lại Phase0–7/MVP gates. G01–G12 approved, ADJ-P01–06: Required Profile Onboarding (PRO09 thay Completion Indicator), registration/login identity+guards+completion CAS, shared privacy cards/switches, avatar account dropdown và /account/security riêng. Giữ Legacy/Admin missing-field compatibility và các invariants A–F; B Deferred/PRO21 ngoài scope. Implementation và targeted evidence tại [PROFILE plan §26](PROFILE_ENHANCEMENT_PLAN.md#26-profile-g--onboarding-profile-ux--account-navigation-2026-12-18). DB/races/browser/delivery/PG01–PG07 tại Final chưa chạy; Final chỉ bắt đầu khi yêu cầu rõ sau G, không tự commit/push/merge/deploy.
