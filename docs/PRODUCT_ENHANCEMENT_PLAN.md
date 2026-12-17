# Product Review & Enhancement Plan

Ngày: 2026-12-17 · Trạng thái: **Đã triển khai gói P1 (`U01–U04 + F01`, PR #10) và gói P2 (`U05–U06 + F02–F03`, trên workspace chờ nghiệm thu UI).** `A01` chưa chọn.

## 1. Phạm vi và căn cứ

Review tĩnh toàn bộ trang đang được định tuyến trong `frontend/src/App.jsx`, layout/navbar, CSS, form và luồng lưu/đội/task; đối chiếu [API_SPEC](API_SPEC.md), [DATABASE](DATABASE.md) và gate trong [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md). Working tree sạch trước review. Người dùng xác nhận MVP đã triển khai online; chưa xác nhận mã local trùng bản online.

Không chạy app/browser, build, test hoặc DB trong lượt này. Các nhận xét về bố cục dựa trên mã JSX/Tailwind, **chưa phải kết quả đo responsive, contrast hoặc usability trên website thực tế**. Không có căn cứ kết luận thiếu chức năng MVP bắt buộc; các khoảng trống bên dưới là cải tiến trải nghiệm hoặc mở rộng tùy chọn.

## 2. Đánh giá hiện trạng

| Trang/luồng | Điểm đã có | Hạn chế và căn cứ mã nguồn |
| --- | --- | --- |
| Layout, điều hướng, 404 | Navbar có trạng thái active ở nhóm link chính; focus-visible toàn cục; container thống nhất | Navbar chỉ flex-wrap, cần kiểm tra độ dài khi đăng nhập Admin trên mobile; nhãn trộn Dashboard/Admin/Task/Leader; link 404 còn ghi “Về trang Foundation”. `Navbar.jsx`, `MainLayout.jsx`, `Placeholder.jsx` |
| Khám phá Hackathon | Bộ lọc giữ trong URL; phân trang; loading/error/retry/empty; lưới 1–3 cột | Chủ đề nhập tự do nhưng API khớp chính xác, dễ trả rỗng; card nhiều dòng ngày ngang trọng số, thiếu phân cấp CTA; chưa hiển thị rõ bộ lọc đang áp dụng. `Filters.jsx`, `HackathonCard.jsx`, `ListResults.jsx` |
| Chi tiết và Lưu | Thông tin, nguồn và link đăng ký chính thức; link ngoài có rel an toàn | SaveButton chỉ nhớ kết quả trong state cục bộ, sau reload phải bấm mới biết đã lưu (409); link đăng nhập để lưu không truyền ngữ cảnh; link về danh sách mất bộ lọc. `HackathonDetail.jsx`, `SaveButton.jsx` |
| Đăng nhập/đăng ký, Hồ sơ | Label, autocomplete, khóa submit khi bận; hướng dẫn mật khẩu; cập nhật tên | Chưa có hiện/ẩn mật khẩu; chuyển qua lại login/register không giữ state.from; lỗi form chủ yếu ở cấp tổng; Profile dùng chung vùng status cho thành công/lỗi và hiện role kỹ thuật. `AuthForm.jsx`, `Profile.jsx` |
| Đội thi | Tạo đội, chọn cuộc thi, xem đội cá nhân | Phân trang cuộc thi nằm tách khỏi select, dễ nhầm với phân trang đội; lỗi tải cuộc thi và tải đội dùng chung error; khi tải đội lỗi vẫn có thể hiện “Đang tải đội…”. Input/select cần kiểm tra tràn với tên dài. `Teams.jsx` |
| Chi tiết đội/Bảng công việc | Quyền thao tác theo Leader/assignee; tiến độ, quá hạn; cột xếp dọc dưới md | Form tạo Task dài luôn hiện cho Leader; hai route gần giống nhau, board chỉ ẩn thành viên; xóa Task/thành viên gọi ngay; lỗi tải lại sau thao tác có thể làm mất ngữ cảnh; select assignee/email dài cần kiểm tra mobile. `TeamDetail.jsx` |
| Đã lưu | Tự cập nhật status, bỏ lưu, giữ summary archived; giải thích đăng ký bên ngoài | Chưa lọc/tìm trong danh sách; busy khóa cả danh sách; bỏ lưu ngay; phản hồi thành công chủ yếu qua reload. `MyHackathons.jsx` |
| Dashboard | Count, deadline, quá hạn, Task gần đây; có retry và trạng thái rỗng | Hai cột count ngay trên mobile cần kiểm tra nhãn dài; số liệu chưa dẫn đến hành động tương ứng; danh sách tối đa 5 là hợp đồng hiện tại, không coi là lỗi. `Dashboard.jsx` |
| Admin Hackathon | CRUD/xóa mềm, confirm lưu trữ; kiểm tra quan hệ ngày; khóa fieldset khi lưu | Form dài cùng trang danh sách; mở sửa chưa có hướng dẫn focus/scroll; thông báo lỗi/thành công dùng cùng status; không có restore là giới hạn đã chốt, không phải thiếu MVP. `AdminHackathons.jsx`, `HackathonForm.jsx` |

Nền tảng đã dùng slate/indigo, nền trắng và grid responsive. Tuy nhiên độ bo góc, tiêu đề (2xl/3xl), nút (plain text/underline/filled), padding và feedback chưa nhất quán. `components/{Button,Input,Loading,EmptyState,ErrorMessage}.jsx` vẫn là TODO; component nghiệp vụ trong Team/Task cũng là skeleton, không đồng nghĩa thiếu luồng vì đang triển khai trực tiếp tại trang. Không cần refactor toàn bộ để hoàn thiện UI.

## 3. Design System tối thiểu đề xuất

Giữ React/JavaScript/Vite/Tailwind hiện tại, không thêm thư viện UI hoặc đổi font từ dịch vụ ngoài. Chuẩn hóa từng phần được chọn, tái sử dụng form/card hiện có.

| Thành phần | Quy ước đề xuất |
| --- | --- |
| Màu | Nền slate-50, surface white, chữ chính slate-900, phụ slate-600; primary indigo-700/hover indigo-800; success emerald-700, warning amber-800, danger red-700. Border slate-200 cho card, slate-400 cho control. Đo contrast trước nghiệm thu; trạng thái luôn kèm chữ |
| Chữ | Font sans hệ thống; H1 24px mobile/30px desktop, H2 20px, nội dung 16px/line-height 1.5, metadata 14px; thống nhất nhãn “Tổng quan”, “Công việc”, “Trưởng nhóm”, “Quản trị”; giữ nguyên enum API |
| Khoảng cách | Thang 4/8/12/16/24/32px; giữ max-w-5xl; gutter 16px mobile/20–24px desktop; card padding 16/24px, radius 12px; form auth giữ max-w-md |
| Nút và form | Primary/secondary/danger/text; vùng chạm mục tiêu ≥44px; nhãn luôn hiện; required/optional rõ; loading/disabled thống nhất; lỗi sát field với aria-describedby khi ánh xạ được, lỗi chung dùng alert |
| Card và trạng thái | Card thống nhất title → metadata → deadline → CTA; badge có chữ cho trạng thái; loading/error+retry/empty+CTA/success dùng cùng mẫu; giữ dữ liệu đã nhập khi request thất bại |
| Điều hướng và responsive | Điều hướng mobile gọn, không che CTA; nếu dùng menu phải có aria-expanded và hỗ trợ bàn phím; 1 cột trước, mở rộng theo sm/md/lg hiện có; min-w-0/w-full và wrap cho chuỗi dài; board mobile xếp dọc có số lượng từng cột |
| Accessibility và thời gian | Focus nhìn thấy, thứ tự tab hợp lý, trả focus sau confirm; không dùng màu làm dấu hiệu duy nhất; ngày hiển thị vi-VN theo giờ địa phương, ghi rõ ý nghĩa deadline; lưu ISO UTC như hiện tại |

## 4. Danh sách cải tiến để lựa chọn

P1: nên chọn trước minh chứng; P2: hữu ích sau P1; P3: hoãn. Giá trị là đánh giá định tính. Độ phức tạp: Thấp (cục bộ), Vừa (nhiều trang/state), Cao (backend/hợp đồng hoặc cơ chế mới); chưa phải cam kết thời gian.

| ID | Loại | Đề xuất và tiêu chí hoàn thành | Ưu tiên · giá trị · phức tạp |
| --- | --- | --- | --- |
| U01 | UI/UX Enhancement | Áp dụng token và Button/Input/feedback tối thiểu cho trang được chọn; thống nhất label Việt, heading, CTA; sửa nhãn 404. Các trạng thái default/focus/disabled/loading/error nhất quán | P1 · Cao · Vừa |
| U02 | UI/UX Enhancement | Hoàn thiện navbar/mobile, form Teams/Task và chuỗi dài. Kiểm tra 360/390/768/1280px, zoom 200%, bàn phím; không tràn ngang toàn trang hoặc che thao tác | P1 · Cao · Vừa |
| U03 | UI/UX Enhancement | Confirm trước xóa Task/thành viên/bỏ lưu, nêu rõ đối tượng; hủy không gửi request, xác nhận chỉ gửi một lần. Dùng confirm đơn giản trước, chưa cần modal framework | P1 · Cao · Thấp |
| U04 | UI/UX Enhancement | Tách loading/error cho tải đội và tải lựa chọn cuộc thi; thông báo thành công/lỗi rõ; giữ form khi request lỗi, chỉ báo busy trên đối tượng thao tác khi phù hợp. Không còn lỗi kèm loading vô hạn | P1 · Cao · Vừa |
| U05 | UI/UX Enhancement | Phân cấp card/detail theo deadline và CTA; form Task chỉ mở khi tạo/sửa, focus đến editor; board có số lượng cột và progress rõ; Admin mở sửa đến đúng form | P2 · Vừa · Vừa |
| U06 | UI/UX Enhancement | Hiện/ẩn mật khẩu bằng nút có tên truy cập; phân biệt lỗi field/tổng, success/error Hồ sơ; hướng dẫn Chủ đề phải khớp chính xác, nhóm phân trang cuộc thi cạnh select | P2 · Vừa · Thấp |
| F01 | Functional Enhancement | Đọc danh sách đã lưu một lần ở phạm vi phù hợp, đồng bộ nút Lưu giữa card/detail sau reload; giữ và tiếp tục ngữ cảnh đăng nhập để lưu, kể cả chuyển login/register. Dùng GET/POST hiện có, không gửi GET riêng cho từng card; không tự lưu nếu người dùng chưa chủ động chọn lưu | P1 · Cao · Vừa |
| F02 | Functional Enhancement | Lọc status/tìm tên ở Đã lưu và lọc người được giao/trạng thái trong board bằng dữ liệu đã tải; reset rõ, có empty riêng; không đổi sort/phân trang public hoặc query backend | P2 · Vừa · Vừa |
| F03 | Functional Enhancement | Giữ bộ lọc khi đi từ danh sách sang detail rồi quay lại; thêm CTA từ Dashboard đến Đã lưu/Đội thi bằng route hiện có. Không hứa mở riêng Task nếu chưa có cơ chế định vị | P2 · Vừa · Thấp |
| A01 | Advanced Feature | Kéo thả Task giữa cột: chỉ cân nhắc sau gate, xử lý quyền như endpoint status hiện có, rollback khi lỗi và giữ select cho mobile/bàn phím | P3 · Vừa · Cao |

UI/UX cải thiện cách trình bày và tương tác trên nghiệp vụ có sẵn; Functional bổ sung hành vi sử dụng trong phạm vi dữ liệu/endpoint hiện có; Advanced thêm cơ chế tương tác ngoài MVP. Các mục trên là lựa chọn độc lập, không phải danh sách phải làm hết.

## 5. Giới hạn nghiệp vụ và quyết định tiếp theo

- Hiện chưa có quên/đặt lại mật khẩu: hạn chế phục hồi tài khoản, nhưng cần luồng xác minh/email và quyết định bảo mật riêng; không đưa vào gói trước báo cáo. Không bổ sung endpoint/token reset theo giả định.
- Đội chỉ thêm tài khoản có sẵn; không tự thêm lời mời, rời đội, chuyển Leader hoặc xóa đội. Trạng thái đăng ký tự khai báo; archived chỉ giữ summary, không restore. Giữ các giới hạn này theo hợp đồng.
- Không đổi kiến trúc monorepo/Express/MongoDB, phiên bản đã chốt, schema/API, ownership, sessionStorage/JWT, xóa mềm hoặc cách đăng ký bên ngoài. Không đề xuất chat/AI/đăng ký tự động/cổng ban tổ chức.
- **Gói khuyến nghị để chọn:** U01–U04 + F01 trước; U05–U06/F02–F03 chỉ chọn theo nhu cầu sau đó. Hoãn A01; Phase 7 vẫn tối đa một tính năng, chỉ sau T01–T08 và yêu cầu riêng. Q13/Q14 ở [PROGRESS](PROGRESS.md) còn mở, review này không đóng gate.
- Khi được xác nhận mới chia task triển khai theo ID; chỉ kiểm tra module và hồi quy phụ thuộc trực tiếp, build cùng smoke các luồng bị ảnh hưởng, kiểm tra responsive/accessibility theo tiêu chí trên. Không chạy lại toàn hệ thống nếu không có thay đổi hoặc gate đòi hỏi. Người dùng nghiệm thu UI chi tiết trước khi thu thập minh chứng.

**Đã triển khai U01–U04 + F01 (PR #10) và U05–U06 + F02–F03 (trên workspace, chưa commit/push); bằng chứng và giới hạn tại [PROGRESS](PROGRESS.md). `A01` chưa triển khai; chưa chuyển Phase và chưa thu thập minh chứng/báo cáo/slide.**
