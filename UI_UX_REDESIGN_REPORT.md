# Hackathon Hub — UI/UX redesign

## Detail V2 — thay thế thiết kế Detail trước (2026-12-23)

- Thay toàn bộ kiến trúc Detail: breadcrumb → header indigo với title/organizer/date range/metadata/status/bookmark → grid nội dung 2:1 và action panel → tuyển đội cuối trang. Overview và timeline chung cột chính, không ép chiều cao khi mô tả ngắn; mobile một cột. Bỏ section “Khác”, bỏ location trùng format. Không có trường ảnh/prize/team size có cấu trúc nên không thêm summary rỗng, ảnh giả hoặc parser mô tả.
- Timeline dọc chỉ có label, marker, ngày/giờ địa phương và trạng thái từng mốc; timestamp giữ nguyên. Action panel chứa website chính thức và nguồn, vẫn truy cập website khi đóng đăng ký. Một bookmark duy nhất ở header, tái sử dụng SaveButton/context hiện có.
- Tuyển đội luôn có vị trí cuối trang, tải theo yêu cầu lần đầu để giữ số request; cùng một nút chuyển sang refresh, không toggle ẩn và không mất control focus do unmount. Giữ membership/pending/rejected/guest và request handlers cũ. Empty state có icon, một hàng gọn.
- File V2: `pages/HackathonDetail.jsx`; mới `features/hackathons/DetailSections.jsx`, `hackathonDetail.css`, `detailSections.test.js`; xóa CSS Detail lỗi thời khỏi `discovery.css`; cập nhật đúng các ca Detail trong `features/product/productIntegration.test.js`. Báo cáo/checkpoint và ảnh bên dưới; không sửa trang khác, backend, schema, API hoặc dependency.
- Build PASS (175 modules, JS545.12kB; warning >500kB). **8 ca liên quan PASS**: 5 ca SSR/presentation (4 PASS lượt đầu, ca timestamp sửa kỳ vọng React `dateTime` và rerun PASS), 3 ca handler gồm back/query/error, lazy load/refresh/retry, permissions/messages/failed join request. Không gọi đây là DB/E2E suite. `git diff --check` PASS.
- Browser thật qua native Edge: Codegeist 2026 ở **1440/1024/768/390px**; timeline/CTA được xem qua scroll, chưa thấy overflow trong phần kiểm tra. YAI: long title + organizer, closed registration/ongoing, bookmark saved, public team/member + Mở đội. Minh họa04 có sẵn trong DB: open/upcoming và mô tả130 ký tự, so với Codegeist23 ký tự; không tạo hoặc thay dữ liệu trong ứng dụng. Codegeist có empty teams; refresh/retry được kiểm thử handler. Không ghi dữ liệu tài khoản/đội trong browser.
- Ảnh: [Codegeist trước](docs/ui-redesign/detail-v2/codegeist-before.jpg), [sau](docs/ui-redesign/detail-v2/codegeist-after.jpg); [1440](docs/ui-redesign/detail-v2/codegeist-1440.jpg), [1024](docs/ui-redesign/detail-v2/codegeist-1024.jpg), [768](docs/ui-redesign/detail-v2/codegeist-768.jpg); mobile [header](docs/ui-redesign/detail-v2/codegeist-390-header.jpg), [timeline](docs/ui-redesign/detail-v2/codegeist-390-timeline.jpg), [CTA](docs/ui-redesign/detail-v2/codegeist-390-actions.jpg); [tiêu đề dài](docs/ui-redesign/detail-v2/long-title-1440.jpg), [public team](docs/ui-redesign/detail-v2/public-team.jpg), [open registration](docs/ui-redesign/detail-v2/open-registration.jpg). Ảnh native gồm browser/DevTools; khung nhìn bị giới hạn chiều cao bởi dock, đã cuộn kiểm tra nội dung.
- Giới hạn: chưa có case mô tả rất dài trên browser, keyboard/contrast audit đầy đủ hoặc mutation E2E. Console có `runtime.lastError: Could not establish connection` (chưa truy nguồn); không tuyên bố console sạch hoặc WCAG compliance. Browser host vẫn unavailable nhưng đã mở được DevTools native ở lượt này. Giữ mọi gate cũ; không commit/push/deploy.

## Lượt redesign ba trang trước V2

Ngày 2026-12-23. **Đã triển khai; nghiệm thu responsive và chức năng đầy đủ còn pending.** Giữ các thay đổi chưa commit có sẵn trên `feature/feature-refinement`. Không thêm dependency, đổi backend/API hoặc commit/push/deploy.

## Thay đổi

- Khám phá: search riêng hàng đầu, bộ lọc gọn phía dưới, đường dẫn Đã lưu tập trung. Thẻ có vùng nhận diện từ chủ đề thật, tiêu đề phủ liên kết toàn thẻ, organizer/location, trạng thái vòng đời tách trạng thái đăng ký, deadline tiếng Việt; giờ chính xác qua tooltip. Bookmark độc lập với vùng link, hỗ trợ lưu/bỏ lưu qua context/API hiện có, xác nhận bỏ lưu và chống gửi lặp. Không đổi query, pagination hoặc thứ tự kết quả: ưu tiên cuộc thi mở cần thay đổi sort API nên chưa áp dụng.
- Chi tiết: back navigation nhẹ, metadata ở header, timeline và CTA có thứ bậc. Website vẫn mở được khi đóng đăng ký. Mô tả dài dùng nội dung/sidebar; mô tả ngắn dùng một cột với timeline ngang trên desktop để giảm khoảng trống. Giữ nguồn và luồng đội tuyển thành viên.
- Bảo mật: settings rows cho email/mật khẩu; chỉ mở một inline editor khi được chọn. Tái sử dụng toàn bộ validation, requirements/strength, password visibility, email verification và session guard. Focus vào trường đầu khi mở, trả về trigger khi hủy; không đóng form qua trigger trong lúc gửi. Logout vẫn gồm cả phiên hiện tại.
- Xóa tài khoản: **BLOCKED FR-05.3** theo checkpoint hiện có; chưa có workflow backend/policy đã duyệt. Không tạo nút xóa giả hoặc tự chọn cascade policy.

## File của lượt này

- `frontend/src/pages/Hackathons.jsx`, `HackathonDetail.jsx`.
- `frontend/src/features/hackathons/Filters.jsx`, `HackathonCard.jsx`, `discovery.css`, `presentation.js` (mới).
- `frontend/src/features/registrations/SaveButton.jsx` (compact mode; consumers cũ giữ kiểu hiển thị).
- `frontend/src/features/profile/AccountSecurity.jsx`.
- `frontend/src/features/product/productIntegration.test.js` (cập nhật hợp đồng một link/thẻ và test bookmark).
- Báo cáo này, checkpoint `docs/PROGRESS.md`, ảnh `docs/ui-redesign/`.

## Kiểm tra thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| `npm --prefix frontend run build` | PASS; chunk JS khoảng 542 kB vẫn có warning >500 kB |
| `profile-f.test.js` | 5/5 PASS: validation, email token/session cleanup, password controls và source contracts |
| `productIntegration.test.js` lượt đầu | 10/12 PASS; kỳ vọng hai link/card lỗi do thay đổi thiết kế, đã cập nhật và chạy lại PASS; Saved `/schedule` expectation vẫn FAIL như checkpoint cũ |
| Targeted rerun bookmark + card/detail + filters | 3/3 PASS; gồm guest return query, duplicate submit, cancel unsave, failed unsave feedback, query/page/back/error navigation, trim/reset filters |
| `git diff --check` | PASS sau sửa trailing whitespace |
| Browser desktop | Đã xem ba trang trên ứng dụng localhost hiện chạy, dùng dữ liệu thật; xem long title/organizer, trạng thái closed+ongoing, CTA website, bookmark, mở/hủy email editor |
| 1440/1024/768/390 px | Chưa xác minh chính xác; browser access host unavailable. Native Edge quan sát được desktop nhưng thử F12/Ctrl+Shift+I không mở được công cụ viewport |

Không có lint/typecheck script trong frontend JavaScript. Test component dùng doubles không thay thế DB/E2E. Không gửi email, đổi mật khẩu, logout hoặc thay đổi dữ liệu tài khoản đang đăng nhập trong browser. Không chạy lại DB suites vì không đổi backend/contract; kết quả DB cũ không được tính là verification của lượt này.

## Ảnh

- [Khám phá trước](docs/ui-redesign/discovery-before.png), [Khám phá sau](docs/ui-redesign/discovery-after.png).
- [Chi tiết sau](docs/ui-redesign/detail-after.png), [Bảo mật sau](docs/ui-redesign/security-after.png).

Ảnh native gồm chrome trình duyệt; một số ảnh có sidebar hover hoặc thông báo ứng dụng khác che một phần. Không có ảnh trước riêng của detail/security. Không suy ra mobile/keyboard/contrast PASS từ các ảnh desktop.

## Còn mở

Nghiệm thu đủ bốn viewport, keyboard/focus trên browser, contrast, loading/error/empty, Network request counts, save/unsave với DB và email/session end-to-end. Test Saved cũ còn FAIL; không chỉnh scope đó. FR-05.3 cần policy và yêu cầu triển khai riêng. Giữ T01–T08/Q13/Q14 và mọi Final/migration gate cũ; chưa tuyên bố WCAG compliance hoặc toàn bộ quality gate hoàn tất.
