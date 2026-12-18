# Product Review & Enhancement Plan

Ngày cập nhật: 2026-12-18 · **MERGE B — Selective Integration Completed — Review Pending.** U05/U06/F02/F03 đã được duyệt và tích hợp chọn lọc trên `feature/integrate-product-enhancements`; kiểm chứng/giới hạn ở §7. Auth/Profile giữ implementation hiện tại; A01 chưa chọn. U01–U04 + F01 đã merge PR #10.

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

**Đã triển khai U01–U04 + F01 và tích hợp chọn lọc U05/U06/F02/F03 (chỉ frontend); bằng chứng và giới hạn tại [PROGRESS](PROGRESS.md) và §7. A01 chưa triển khai; không tự đóng gate hoặc chuyển Phase.** Các khảo sát/đề xuất ở §1–6 là lịch sử tại thời điểm review, không thay thế Auth/Profile Enhancement hiện hành.

## 7. MERGE B — Selective Product Enhancement Integration (2026-12-18)

Q01–Q04 được người dùng phê duyệt: target `main`; KEEP/ADAPT U05/U06 và F02/F03 trong phạm vi source thực tế; cho phép implementation/targeted checks/build/docs, chưa commit/push/PR/merge/deploy. Quy tắc/lifecycle Task cụ thể trong yêu cầu MERGE B supersede các lựa chọn còn mở của MERGE A. Giữ [MERGE_A_REVIEW](MERGE_A_REVIEW.md) như bằng chứng review lịch sử.

- Source: `origin/frontend-nhom-2` = `152121d10488cb6dbfba0ba69c0c7eedde6dcedf`, author **Bitayto**. Target đã fetch/kiểm lại: `main` = `origin/main` = `7da56877f5fac9ad9d0a27f04a54847f98aa73f8`, không đổi từ MERGE A; merge base `7f93978`.
- Integration branch: `feature/integrate-product-enhancements`, tạo từ main đã xác minh; mang theo PROGRESS chưa commit và MERGE_A_REVIEW chưa tracked, không stash/reset/discard. HEAD chưa đổi. Chỉ selective patches và manual adaptation; không merge/cherry-pick/checkout source.

### Mapping nguồn đóng góp và implementation

Mọi logical change nguồn trong bảng xuất phát từ `152121d`/Bitayto. Đường dẫn tương đối từ `frontend/src/`; các adaptation lifecycle/focus/shared controls là phần tích hợp trên target, không quy toàn bộ mã target cho source author.

| Logical change | File hiện tại | Cách tích hợp |
| --- | --- | --- |
| U05 card hierarchy/badge/deadline/CTA | features/hackathons/HackathonCard.jsx | Selective patch; thêm min-w-0/break-words cho chuỗi dài; giữ SaveButton |
| U05 detail/metadata/CTA; F03 context | pages/HackathonDetail.jsx + features/hackathons/HackathonCard.jsx | Nhận đồng thời state.fromSearch/backTo và presentation; chỉ public list `/` + query/page, fallback `/`; external links giữ rel an toàn |
| U05 Admin focus | features/hackathons/HackathonForm.jsx | Mount scroll/title focus, reduced motion→instant, focus preventScroll; dùng Button/Input hiện tại; không đổi validation/API |
| U06 exact-match hint/summary/layout | features/hackathons/Filters.jsx | Giữ query handlers, summary wrap chuỗi dài; shared Button/Input, submit type rõ |
| U06 pagination cạnh select/total pages | pages/Teams.jsx | Giữ page/50/selection/loading/error/create handlers; Button/Input hiện tại |
| U05 Task editor/progress/counts | pages/TeamDetail.jsx | Manual trên target, giữ toàn bộ ProfileLink/conditional email/quyền/API; bar toàn bộ tasks, counts theo filtered tasks |
| F02 title/status/combined/reset/no-match | pages/MyHackathons.jsx | Local filtering trên RegistrationsContext, không sửa Context/SaveButton; reuse Button/Input/EmptyState hiện có |
| F02 title/assignee/my work/overdue/reset/no-match | pages/TeamDetail.jsx | Local filter AND, overdue loại done; không status dropdown mới/API/global state |
| F03 Dashboard count/empty CTA/hierarchy | pages/Dashboard.jsx | Route thật `/`, `/teams`, `/my-hackathons`; không thêm Task Detail hoặc hứa định vị Task |
| SKIP/REJECT | AuthForm, Login/Register/password/auth submit/redirect, legacy Profile | Không nhận bất kỳ source changes nào; Auth/Profile target và backend/security/modules liên quan nguyên vẹn |
| Docs source | PROGRESS/PRODUCT_ENHANCEMENT_PLAN | Không nhập checkpoint/claim PASS cũ; ghi tiến độ/bằng chứng thực tế mới ở đây |

Changed application files: đúng 8 JSX trong bảng. Thêm `features/product/productIntegration.test.js` (test-only); sửa PRODUCT_ENHANCEMENT_PLAN/PROGRESS. MERGE_A_REVIEW từ lượt trước được bảo toàn nguyên trạng. Không shared component implementation/App.jsx/AuthContext/RegistrationsContext/backend/schema/API/dependency/lockfile/env changes.

### Task editor lifecycle

Editor chỉ mở khi Create/Edit, dùng snapshot task và key tăng mỗi lần mở. Form uncontrolled giữ nguyên key/mount khi reload cùng đội và khi filter, không clear data/editor theo revision. Cancel đóng và trả focus về trigger nếu còn, fallback Create; mở editor focus title/scroll tôn trọng reduced motion. Save lỗi giữ form/draft; save thành công chỉ đóng nếu key còn trùng. Pending ref khóa duplicate submission đồng bộ trước await, busy khóa mutation UI; Cancel hoặc chuyển editor vẫn được phép. Callback request cũ không đóng editor mới (kể cả mở lại cùng Task); route identity guard tránh cập nhật thành công/lỗi vào đội khác. Đổi đội reset editor/filter/busy và abort read cũ. Không thêm draft storage.

### Kết quả kiểm chứng thực tế

Node `24.24.0`, npm `11.21.3`, Vite `8.4.3`. **34 checks khác nhau PASS: 13 product component-handler checks + 11 FE Auth/Profile regression + 10 BE Profile/privacy regression.** Không cộng lại các test rerun. Test mới dùng hooks/API deterministic với component handlers thật, không có DOM; kiểm key/mount continuity không thay thế việc gõ draft trong browser. BE dùng mock storage, có nhóm HTTP/JWT/router thật; không là DB integration.

| Nhóm | Đã chạy | Giới hạn |
| --- | --- | --- |
| MB-T01 Discovery | Component query trim/reset/page, card hai links/context, detail badge/safe fallback/error-back; Edge fixture card/detail/query page2→detail→refresh→back, direct missing detail fallback; focus-visible input | Fixture không kiểm search/seed/DB thật; public sort/phân trang backend giữ nguyên |
| MB-T02 Admin | Component edit defaults, focus/reduced-motion arguments, date validation/no request, failure, save payload/id/null optional URL, cancel | Admin browser keyboard/mobile/save với backend thật NOT RUN |
| MB-T03 Teams | Component pages1/2/total51, disabled first/last, options load/failure | Native select retained uncontrolled; selection/page-create với DOM và backend thật NOT RUN |
| MB-T04 Task | Component create/edit/cancel/save/fail/duplicate/pending/key; same-task cancel/reopen old response, status refresh/filter giữ form, failed refresh, route stale result/abort, assignee+overdue/no-match/reset, global progress/filtered counts, focus motion args | Không gõ draft DOM/E2E; create/edit/status/delete/membership/quyền với DB thật và mobile Task UI NOT RUN |
| MB-T05 Profile integration | Component member/assignee ProfileLink props/AvatarColor, omitted email không undefined, member UI giới hạn;10 BE D tests gồm DTO/privacy/access matrix/HTTP routing (storage mock) | PublicProfile click/Avatar/hidden email trong authenticated browser và DB thật NOT RUN; API/privacy code không đổi |
| MB-T06 Đã lưu | Component title/status AND/no-match/reset, status/remove gọi đúng API + shared reload; không sửa SaveButton/Context | Persistence/SaveButton multi-view synchronization và pending interactions bằng DOM/DB NOT RUN |
| MB-T07 Dashboard | Component zero counts/existing CTA routes/empty/loading/error | Authenticated browser và DB statistics accuracy NOT RUN; backend không đổi |
| MB-T08 Auth/Profile | Existing authValidation2 + Profile D2/G7 PASS; diff xác nhận toàn bộ protected modules không sửa; Edge guest Save→Login→Register hiển thị confirm/checklist đúng | Login thành công/register/onboarding/Personal/Public/Admin/security E2E NOT RUN; không rerun AUTH/PROFILE Final |
| MB-T09 Build/responsive | Production build150 modules PASS; Edge native screenshots Discovery/Detail ở390×601 và1280×601, không thấy overflow tại nội dung đã xem; tab focus input hiện rõ | Chưa full responsive/keyboard/zoom/touch/Busy/accessibility cho Teams/Task/Đã lưu/Dashboard/Admin; screenshot/fixture không là nghiệm thu toàn UI |

Lệnh đã chạy từ `frontend`: `node --test --test-concurrency=1 src/features/product/productIntegration.test.js src/features/auth/authValidation.test.js src/features/profile/profile-d.test.js src/features/profile/profile-g.test.js` (22 PASS trước thêm2 product cases); sau thay đổi liên quan chỉ rerun `node --test --test-concurrency=1 src/features/product/productIntegration.test.js` (13 PASS). Từ root: `node --test backend/test/profile-d.test.js` (10 PASS). `npm run build` sau thay đổi cuối PASS150 modules,706ms; không lấy build làm browser/DB proof. Whitespace/scope checks PASS.

Browser connector inventory báo host unavailable; dùng native Edge bằng skill [computer-use](<C:/Users/nguye/.codex/plugins/cache/openai-bundled/computer-use/26.1212.42035/skills/computer-use/SKILL.md>). Frontend test server5190 và read-only HTTP fixture5191 chỉ bind127.0.0.1; VITE_API_URL override trong process, không sửa .env, không backend/DB/production/email. Fixture2 cuộc thi open/closed chỉ để render/navigation; không mô phỏng kết quả Auth/DB thật. Tab test và hai server đã đóng. Console có `runtime.lastError` dạng extension messaging và404 của missing-detail test; không thấy React application exception trong luồng đã xem, không claim console toàn app sạch.

Context giữ được khi card→detail→back và refresh trong cùng history entry đã quan sát; direct detail không có state về `/`. SaveButton/Auth chỉ lưu đích route hiện có, không bảo đảm fromSearch đi qua mọi login/onboarding/history transition; browser back/forward đầy đủ sau Auth chưa test. Không thêm storage để mở rộng contract.

### Trạng thái bàn giao

**MERGE B — Selective Integration Completed — Review Pending.** Không implementation blocker đã biết; verification gaps trong bảng cần nghiệm thu tiếp. Chưa đủ bằng chứng DB/E2E/UI để release-ready; Auth/Profile Final/Q13/Q14/T08 và các gap lịch sử giữ nguyên. Chưa commit/push/tạo PR/merge/deploy; source commit không trở thành ancestor target qua selective patch. Khi được yêu cầu commit/PR, ghi provenance `152121d`/Bitayto và mapping ở bảng; suggested commit: `feat(frontend): selectively integrate U05 U06 F02 F03 enhancements`.
