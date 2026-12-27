# Tiến độ dự án

## Checkpoint — GitHub light/dark theme (2026-12-27)

- Theo yêu cầu trực tiếp: pull `origin/main` lên `9185924`; thay theme Hackahub bằng color scheme GitHub Primer (light/dark) chép nguyên giá trị token, bỏ accent indigo tím và các surface lavender.
- `frontend/src/assets/brand/brand-tokens.css`: base color scales + semantic tokens `bgColor`/`fgColor`/`borderColor`/control/header/overlay/focus/underlineNav/shadow từ Primer cho cả light và dark; alias `--hh-*` giữ nguyên tên cũ. `styles.css` map palette Tailwind (`indigo`, `emerald`, `amber`, `red`, `slate`, `blue`) sang token GitHub và override `bg-white`/nền đậm cho dark; radius component 6px/card 6px/large 12px.
- Thêm `features/theme/colorMode.js`, `features/theme/ThemeToggle.jsx`: mặc định theo `prefers-color-scheme`, lưu `hackahub-color-mode`, nút chuyển ở rail desktop, mobile header/drawer và onboarding; script set `data-color-mode` sớm trong `index.html` để tránh nháy theme.
- Chuyển CSS feature/astroship sang token (discovery, hackathon detail, profile, saved, account security, onboarding, bookmark, tasks, form controls); bỏ ảnh trang trí cover profile và hero auth; thay hardcoded colors trong JSX (Schedule, MyHackathons, Foundation, AdminManagementUI, AuthBrandPanel); avatar palette sang màu GitHub; SVG/favicon đổi sang xanh GitHub.
- Kiểm tra: **123 frontend tests PASS**; `npm run build` PASS (188 modules, cảnh báo chunk>500kB cũ); `git diff --check` PASS. Chromium headless + Playwright với API mock: audit contrast 11 trang (login/register/home/detail/profile/security/saved/teams/team/tasks/schedule) + onboarding/admin ở cả light & dark **0 lỗi contrast**, screenshot không còn pixel tím, toggle đổi theme và giữ sau reload đúng, 390px không tràn ngang. Chưa chạy với backend thật; chưa commit/push/deploy.

## Checkpoint — Browser cache cho Hackathon công khai (2026-12-26)

- Pull `origin/main` lên `87c69be` (working tree sạch trước thay đổi). Thêm `features/hackathons/hackathonCache.js`: cache danh sách/chi tiết Hackathon công khai vào `localStorage` (key `hh:hackathon-cache:v1`, chuẩn hóa query key, giới hạn 20 query/500 item/1.5M ký tự, prune + retry khi quota, bỏ qua JSON hỏng/version cũ/storage bị chặn). Dùng `localStorage` chuẩn Chrome/Firefox, không lưu dữ liệu admin/cá nhân.
- `useHackathons` và `HackathonDetail` ghi cache khi tải thành công; khi lỗi mạng/timeout/5xx sẽ đọc bản cache (list exact hoặc lọc/sắp xếp/phân trang lại từ catalog; detail theo `_id`) và hiển thị `OfflineCacheNotice` kèm nút thử kết nối lại. Không fallback cho 4xx/cancel; Admin list không dùng cache. `ListResults` hiển thị notice ở chế độ công khai.
- Kiểm tra: `hackathonCache.test.js` 7 PASS (lưu/đọc, refresh detail cập nhật list, derive filter/sort/page, storage lỗi/hỏng/quota/prune, error classification); `detailSections.test.js` 5 PASS; `productIntegration.test.js` 51 PASS (thêm test offline detail fallback + retry). Tổng 63 PASS; `npm run build` PASS (190 modules, cảnh báo chunk>500kB cũ). `git diff --check` PASS. Chưa chạy browser thật Chrome/Firefox; chưa commit/push/deploy.

## Checkpoint — Hackahub theme replacement (2026-12-26)

- Theo yêu cầu trực tiếp: thay theme hiện tại bằng Hackahub (tham chiếu thiết kế gốc), thay logo. Cập nhật token màu sang nền trắng/zinc `#09090B` + xanh `#2F4BFF`/`#1E2F99`, hero tối `#09090B`, focus xanh, primary button đen; override palette Tailwind `indigo-*`/`slate-*` trong `styles.css`, cập nhật các CSS feature còn hardcode màu cũ (Discovery, Hackathon Detail, Saved, Schedule, profile/avatar mặc định). Giữ semantic success/error/warning và contrast avatar test.
- Typography: self-host WOFF2 subsets Bricolage Grotesque (600–700), Geist (400–600), Geist Mono (400–500) với Vietnamese/Latin Extended/Latin + OFL notices; bỏ Inter/Plus Jakarta cũ. Logo giữ nguyên mark 2 thanh bo + wordmark hiện có trong `BrandLogo.jsx`, SVG fallback, favicon SVG/PNG/apple-touch; cập nhật motif `connected-nodes.svg`/`hero-dark.svg`; đổi tên hiển thị HackathonHub → Hackahub trong UI, title/meta, auth copy và test navigation.
- Kiểm tra: `node --test` các suite bị ảnh hưởng (navigation, detailSections, hackathonCache, profile, productIntegration) **72 PASS**; `npm run build` PASS (187 modules, fonts WOFF2 được emit đúng; cảnh báo chunk>500kB cũ). `git diff --check` PASS. Chưa chạy browser thật/visual smoke; chưa commit/push.

## Checkpoint — Frontend native dialog replacement (2026-12-26)

- Phạm vi theo yêu cầu: thay 5 `window.confirm` tại LogoutAllSection (AccountSecurity), AdminHackathons archive/restore, Profile/PrivacyForm/Onboarding reload bỏ bản nháp. Tách presentation xác nhận bỏ lưu thành `components/ConfirmAction.jsx` (`ConfirmDialog` dùng lại tại SaveButton); dùng Button/ErrorMessage/ManagementIcon/focus utility hiện có, xác nhận nguy hiểm màu đỏ. Không đổi API/backend/quyền.
- Modal có focus ban đầu ở Hủy, Tab containment, trả focus/scroll, Escape/hủy không gọi action; khóa hủy và chặn submit trùng khi đang chạy, lỗi trong modal và thử lại. Modal portal tránh submit form cha; giữ bản nháp khi reload lỗi, giữ session guard/abort của logout-all.
- Kiểm tra: 6 test mới ConfirmAction PASS, 7 Bookmark regression PASS, 5 security + 1 dialogFocus PASS, 3 Profile/Onboarding source regression PASS (**22 PASS**). D08 cũ FAIL tại `profile-d.test.js:27`: yêu cầu `m.email ?` đã vắng trong TeamDetail ở HEAD trước thay đổi; cả assertion và TeamDetail không sửa trong lượt này. Không mở rộng sửa lỗi test cũ. Production build PASS188 modules, cảnh báo chunk>500kB cũ; scan source không còn native dialog call/alias (confirm trong VerifyEmailChange là handler cục bộ).
- Chưa kiểm tra visual/keyboard trên browser thật; unit/handler/source checks không thay nghiệm thu browser. Không audit/report riêng/commit/push/deploy/mở Phase. Chờ owner review UI; giữ gates cũ.

## Checkpoint ? MyTasks overdue summary (2026-12-26)

- Requested change only: MyTasks adds a sixth, red calendar card; desktop grid is 3 columns by 2 rows, mobile 2 columns. Clicking the card sets the existing deadline=overdue filter and resets pagination.
- personalTasks.controller.js reuses the overdue filter in a global aggregation facet before list filters/pagination; excludes done and invalid/missing deadlines, retains assignment/membership scope. API_SPEC updated for summary.overdue.
- Validation: 2 focused MyTasks handler tests, 8 task refinement tests and 1 real MongoDB integration test PASS (dedicated hackathonhub_mytasks_test DB, fixture records cleaned). Production build PASS, existing >500kB chunk warning remains; diff check PASS. No new browser visual verification.
- Preserved pre-existing dirty changes. No audit/report/commit/push/deploy/new Phase; scope complete, awaiting owner visual review.

## Checkpoint — TeamDetail management/tasks tabs (2026-12-26)

- Theo yêu cầu UI-only: `TeamDetail.jsx` giữ header/visibility chung; tab “Công việc” mặc định, query `tab=tasks|team` (thiếu/sai → tasks), giữ query khác và location.state/return link. Tablist dùng `hh-segments`/tokens hiện có, ARIA panel association/roving tabIndex/ArrowLeft–Right/Home/End. Không thêm dependency/component/CSS vì layout và handlers dùng cùng state.
- Tab Quản lý đội chứa Thành viên/join management và xóa/rời đội ở cuối; private ẩn request, mã mời giữ cả hai loại. Tab Công việc chứa pending-review notice/progress/editor/filter/board; Task Detail Modal giữ instance hiện có ngoài panel để không phá native dialog/focus/draft khi URL đổi. Cả hai panel giữ mounted, chỉ hidden: state/editor DOM draft/filter/invite/modal được giữ, query không làm đổi context/effect API. Không đổi Backend/quyền/nghiệp vụ/API; giữ toàn bộ dirty baseline các lượt trước.
- **32 focused frontend tests PASS**, gồm3 tab tests mới (default/deep link/invalid/query/state/no-extra-fetch; preserved state; keyboard), và regression Kanban/member/invite/stale/duplicate/focus. MR1.1 assertion cập nhật destructive action ra cuối panel, giữ kiểm privacy/role. Build PASS187 modules, warning chunk>500kB cũ; `git diff --check` PASS. Không chạy lại Backend/DB vì không đổi phần này.
- Native Edge fixture component/CSS/Router thật + API/auth trong bộ nhớ: quan sát1024/768/390/320px, không document overflow ở state đã xem; private một thanh/public hai card desktop, xóa đội cuối management. Đổi tab giữ draft “Kept draft” và filter “Preview”; request counters detail/tasks/invite không tăng do đổi tab; browser Back chọn lại tasks mà không fetch thêm. Đã sửa label tab nowrap sau desktop smoke. Đây không phải production/DB E2E hoặc toàn bộ nghiệm thu visual. Fixture file/server/tab đã dọn, không lưu báo cáo/ảnh mới.
- Phạm vi hoàn tất; chờ owner review visual. Không audit/report mới/commit/push/deploy/mở Phase; giữ mọi gate cũ.

## Checkpoint — Compact join management UI (2026-12-26)

- Theo yêu cầu UI-only: `TeamDetail.jsx` dùng thanh mã mời ngang cho private, không render card request; public giữ grid hai card bằng padding/border/icon và chiều cao theo hàng. Giảm padding/gap, mã–copy–tạo lại cùng flex row có wrap, bỏ ba đoạn mô tả và empty state nhiều khoảng trắng; dùng lại Button/Badge/ManagementIcon và utility CSS hiện có, không thêm stylesheet. Tạo lại mã có cảnh báo inline + xác nhận/hủy, reset theo context/success/revoke; giữ guards và handlers API.
- `productIntegration.test.js` cập nhật private/public layout, nội dung đã bỏ, confirm/cancel regeneration và stale-unmount test theo bước xác nhận. **7 focused tests PASS** (layout/regeneration/copy/request +4 lifecycle), build PASS187 modules với warning bundle>500kB cũ; `git diff --check` PASS. Chưa browser visual/responsive smoke mới; không chạy lại Backend/DB vì lượt này không đổi nghiệp vụ/API/Backend.
- Giữ toàn bộ dirty baseline từ hai lượt trước (Backend/test/API_SPEC và delete-modal fix). Chỉ sửa TeamDetail/test/checkpoint trong lượt này; không báo cáo/audit/dependency/commit/push/deploy/mở Phase. Chờ owner review visual, giữ gates cũ.

## Checkpoint — Team join management (2026-12-26)

- Theo yêu cầu thiết kế lại `TeamDetail`: tách “Quản lý tham gia đội” khỏi Thành viên, hai card dùng chung Button/Badge/EmptyState/ManagementIcon và tokens (`lg` hai cột, mobile một cột). Card mã có mô tả/trạng thái hết hạn/code/copy/tạo lại/hủy; card request có pending count/list/duyệt/từ chối hoặc empty state, private có giải thích. Bỏ presentation cũ, không thêm stylesheet/dependency; thêm hai icon vào shared map. Sửa copy retry xóa lỗi clipboard cũ; giữ route/user/session/mount/version/pending guards.
- Backend `team.controller.js`: bỏ public-only restriction của create/join invite; đổi visibility giữ mã còn hiệu lực. Request create vẫn public-only; bổ sung guard409 cho list/review private (review kiểm trong transaction); giữ request cũ, quyền Leader/member/Admin, TTL10 phút, regeneration/revoke, unique membership và transaction. Đồng bộ phần Team trong `API_SPEC.md`, không đổi endpoint/schema/index hoặc dữ liệu có sẵn. Bảo toàn toàn bộ thay đổi chưa commit của lượt sửa delete Modal.
- Kiểm tra mới: **29 focused frontend tests PASS**, **2 backend tests PASS**, gồm `team-invites.test.js` real HTTP/MongoDB8.0.40 replica set riêng `127.0.0.1:27141` (env `TEAM_INVITE_TEST_URI`, DB mới `hackathonhub_invite_test_*?replicaSet=invite`, preflight rỗng, không dotenv). Kiểm cả public/private, create/regenerate/revoke/expiry, hash không lộ, đổi visibility giữ mã, membership duplicate/rollback, Member/Admin/401/overposting, public approve/reject, private create/list/review bị chặn và request cũ giữ nguyên. Script test tự drop DB fixture; đã xác nhận không còn DB test và dừng process tạm, không production access.
- Build PASS187 modules, warning chunk>500kB có sẵn; `git diff --check` PASS. Chưa browser visual/live deployment E2E, không full-system audit/suite. Không báo cáo mới/commit/push/deploy/mở Phase; giữ gates cũ. Phạm vi source hoàn tất; owner review visual và phát hành cả Frontend/Backend khi được yêu cầu riêng.

## Checkpoint — Team delete endpoint / modal error (2026-12-26)

- Theo yêu cầu sửa lỗi, baseline sạch `main`/`6c6c0ad`. Đối chiếu `TeamDetail → teamsApi.destroy → client baseURL → DELETE /api/teams/:id → team.routes → destroy`: method/URL/mount đúng, route và controller có từ `f7d4be1` (đã nằm trong HEAD). Backend giữ nguyên membership/Leader checks và transaction xóa Team/Task/TeamJoinRequest; không sửa nghiệp vụ/dữ liệu/API.
- Kiểm tra online chỉ đọc: frontend asset `/assets/index-B6QrpNul.js` gọi `destroy → DELETE /teams/${id}`, baseURL `https://hackathonhub-api.onrender.com/api`; health200, GET Team với ID giả/không token401. Lỗi “Không tìm thấy endpoint.” là fallback404, khác “Không tìm thấy đội.”; nghi Backend deployment cũ vì `render.yaml` tắt auto-deploy. **Chưa xác nhận deployed SHA hoặc tái hiện request có auth; không kết luận chắc Backend chưa redeploy.** Đã hỏi owner SHA/Network method–URL–status, không yêu cầu token. Q14/deployed-version verification còn mở.
- Đã xác nhận và sửa lỗi UI: state `error` dùng chung làm lỗi hiện hai lần. `TeamDetail.jsx` tách `memberError` cho delete/leave/remove, reset khi mở/đóng/đổi context/retry; giữ pending/stale/focus guards. Test mới trong `productIntegration.test.js` tái hiện trước sửa (2 error components thay vì1), sau sửa PASS cả delete/leave/remove và cancel/reopen.
- Kiểm tra mới: **27 frontend +5 backend tests PASS** (26 focused product cases, dialogFocus1; team1/featureRefinement4); build PASS187 modules, warning bundle>500kB có sẵn; `git diff --check` PASS. Không browser/real-DB suite mới; tái dùng bằng chứng MR1 63 assertions ở checkpoint cũ vì Backend không đổi, không coi là kiểm tra lại deployment. Không DELETE hoặc dùng fixture trên production.
- Tiếp theo: owner đối chiếu Render deployment SHA với main đã merge chứa `f7d4be1`; nếu cũ, deploy thủ công Backend theo [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md), xác minh health/log/SHA và thử xóa chỉ trên staging/DB test riêng. Frontend cần phát hành bản sửa Modal sau review. Không commit/push/deploy/report mới hoặc mở Phase; giữ mọi gate cũ.

## Checkpoint — Save/unsave interaction (2026-12-26)

- Theo yêu cầu frontend-only: dùng chung `SaveButton`/`bookmark.css` cho Discovery, Detail và Saved; icon outline/filled Indigo, bỏ native confirm thông thường. `RegistrationsContext` quản lý optimistic state, khóa từng Hackathon, rollback, toast xuyên route và Undo; đồng bộ Saved/counters/Teams/Lịch. Modal dùng Button và `containDialogFocus` cho Đã đăng ký hoặc reference archived/mất (API không cho lưu lại), không Undo các trường hợp này. Giữ API/status/quyền/backend/dependencies; bỏ confirmation/styles/feedback lặp.
- Kiểm tra: **25/25 distinct focused frontend tests PASS** (productIntegration 10, Detail 5, Calendar 5, loader 4, dialogFocus 1); 3 provider tests chạy lại sau guard unmount và assertion rollback/offline cũng PASS. Production build PASS187 modules, còn warning bundle >500kB; test Detail có warning WebSocket24678 in-use. `git diff --check` PASS; không full-system/DB/backend tests.
- Native Edge fixture dùng component thật và API/auth trong bộ nhớ: khung desktop1440/tablet768/mobile390/320, quan sát icon/toast/modal không tràn ngang; bỏ lưu → chuyển Saved → Undo cập nhật list/counters, registered modal và lỗi API → rollback/toast. Không phải live auth/DB E2E hoặc nghiệm thu visual toàn diện. Fixture/server/tab tạm đã dọn. Không blocker implementation; chờ owner review visual. Không báo cáo riêng/commit/push/deploy/mở Phase; giữ mọi gate cũ.

## Checkpoint — Onboarding UI/UX refinement (2026-12-26)

- Theo yêu cầu frontend-only: `Onboarding.jsx` đồng bộ header/logo/security/logout, dùng chung Button/PageHeader/BrandLogo/ManagementIcon và tokens; thêm icons vào shared map, Stepper ngang có số/checkmark/đường nối và trạng thái completed/active/upcoming, căn container/heading/nút responsive. Bỏ logo lặp, nhãn “Bước X/4” và đoạn giải thích owner preview. `features/profile/onboarding.css` chỉ scope layout mới; đã kiểm references, bỏ utility styles của navigation cũ, không có stylesheet onboarding cũ riêng cần xóa. Không đổi handlers/validation/API/privacy/auth/submission/backend/dependencies.
- Kiểm tra: 20/20 frontend tests liên quan PASS (`profile-g`, `profile-polish`, `navigation`, `authValidation`); production build PASS186 modules, còn warning bundle >500kB và test Vite WebSocket24678 in-use. `git diff --check` PASS; không full-system/DB suite.
- Native Edge preview cô lập dùng component thật + API/auth trong bộ nhớ: quan sát1440/768/390/320px, document không tràn ngang; required validation, chuyển1→2→3→4, privacy selection, quay4→3 giữ dữ liệu, completion navigation PASS. Đây là fixture smoke, không phải live auth/DB E2E hay nghiệm thu giao diện đầy đủ. Preview file/server/tab đã dọn.
- Giữ thay đổi `PROGRESS.md` có sẵn trước lượt và toàn bộ gate cũ; không báo cáo mới/commit/push/deploy/mở Phase. Hoàn tất phạm vi chỉnh UI; chờ owner nghiệm thu visual chi tiết.

## Checkpoint — Báo cáo Word IT4409 theo mẫu (2026-12-25)

- Theo yêu cầu tạo báo cáo, không triển khai Phase: dùng mẫu DOCX gốc và source HEAD `f6f9c19` (Git sạch khi bắt đầu), tái sử dụng SP1–SP3/CQ2/CQ3/UI/TAP; đối chiếu delta hiện tại về leave/delete Team, bàn giao Task, privacy visibility-only, deadline, batching/index readiness. Báo cáo nêu source 56 HTTP operations so với OpenAPI cũ 54; không sửa contract/source.
- Đầu ra ngoài repo: [báo cáo Word](<../../Báo cáo Project/HackathonHub_Final_Report/HackathonHub_Final_Report.docx>) và [hướng dẫn hoàn thiện](<../../Báo cáo Project/HackathonHub_Final_Report/MANUAL_COMPLETION_GUIDE.md>). 170 trang, đủ 10 chương/7 phụ lục, 12 sơ đồ, 115 bảng, dictionary 7 model và ledger 169 TC lịch sử. Theo 87 mục cấp 2: 46 không có marker, 41 còn xác nhận; đây là mức hoàn thiện văn bản, không nghiệm thu ứng dụng.
- Kiểm tra: mở/export bằng Microsoft Word, cập nhật fields/TOC/caption, rà toàn bộ trang qua contact sheets và phóng lớn chọn lọc; kiểm XML/ZIP, giữ 7 section geometry và 33 package parts gốc (styles/numbering/header/footer/theme/customXml...), SHA256 mẫu không đổi. Đọc metadata `schema.paths` của 7 model bằng Node24.24.0, không kết nối DB. Không chạy lại application tests/build; các PASS cũ giữ rõ snapshot/phạm vi. Browser access host hiện unavailable; ảnh sạch đúng bản nộp để M05, không dùng ảnh tạo sinh.
- Còn M01–M11: danh tính/chữ ký/đóng góp/AI/biên bản, ảnh và tài liệu API đồng nhất, bằng chứng host/mail/role/state/performance, checklist/slide/video và peer review. Giữ các lỗi CQ1-01/02/03 cùng T01–T08/Q13/Q14/Final/migration gates theo evidence; không tự chốt hoặc sửa. Không app/test/config/DB change, commit/push/deploy. Chỉ thêm checkpoint này trong repo; dừng sau bàn giao hai tệp.
- Cleanup tạm: automatic approval review chặn xóa thư mục dựng riêng `../Báo cáo Project/.report-work` (`blocked by policy`); giữ nguyên, không thử cơ chế khác. Hai đầu ra đã xác minh, DOCX SHA256 `6e41267d26a27c7d1c32282a05aaeb114d4fd5d7e041df7b69ffe12182106183`; guide ghi rõ giới hạn cleanup.

## Checkpoint — Lightweight repository cleanup (2026-12-24)

- Theo yêu cầu cleanup: xóa `.vite/deps_temp_9dffbbfa/package.json` (cache tạm), `tmp/phase2-paths.txt` (danh sách đường dẫn cũ), `debug.log`. Git ban đầu sạch; kiểm tra references tracked và nội dung trước khi xóa, không có reference tới các file này. `.gitignore` thêm `.vite/` và tên archive `/HackathonHub_cleaned.zip`; `tmp/` và `*.log` đã được ignore. Các thư mục `.vite/`, `tmp/` còn rỗng: Windows từ chối xóa directory cache, automatic approval review chặn lệnh thử xóa empty directories tiếp theo; không tiếp tục xóa.
- Giữ toàn bộ `submission/`, source/branding/tests/config/deployment, required docs và evidence. Giữ `FEATURE_REFINEMENT_REPORT.md`, `UI_UX_REDESIGN_REPORT.md`, CQ1/CQ2, UI audit/verification và final-review theo references và phân loại tại `FINAL_PROJECT_VERIFICATION.md` §9. Không có báo cáo trung gian còn lại được xác nhận là dư thừa.
- Candidate chưa xóa: `HackathonHub_cleaned.zip` là snapshot cũ có nội dung khác cây hiện tại; chưa rõ có cần giữ bản bàn giao này, nên chờ quyết định riêng. Archive vẫn tracked; ignore rule không tự untrack. Giữ dependencies/build output và local state hiện có.
- Kiểm tra giới hạn ở references, danh sách file/Git diff và ignore rules; không chạy audit, refactor, build hoặc tests ứng dụng vì không đổi mã. Không commit/push/deploy hoặc mở Phase; dừng sau cleanup, các gate và giới hạn nghiệm thu trước đó giữ nguyên.

## Checkpoint — Search, form controls & status filters (2026-12-24)

- Theo yêu cầu frontend-only: kiểm kê control các pages/features; chuẩn hóa Discovery, Saved, MyTasks, Teams/TeamDetail, Schedule, Admin Hackathons/Users. Tái sử dụng Input/Button/tokens và ManagementIcon qua `components/FilterControls.jsx`, `formControls.css`: mặc định44px/radius8/padding12, white/border/placeholder, search/dropdown/reset icons, toolbar labels/gap/wrapping, segmented status presentation. Giữ URL/keyboard semantics MyTasks và các navigation tabs thật; giữ handlers/API/validation/sort/pagination. Explicit48px forms giữ nguyên, auth/password explicit50px; sửa margin mặc định Input để mt-0 trong search/combobox thực sự hoạt động. Xóa CSS Discovery/Saved/status trùng hoặc hết reference; giữ local changes trước lượt.
- Final targeted frontend tests **84/84 PASS** (product37/task8/profile4+6+7+5+5/auth2/calendar5/navigation5); build PASS185 modules, JS555.42kB/CSS77.63kB; `git diff --check` PASS. Warning bundle>500kB và Vite test WebSocket24678 in-use còn. Ca Filters ban đầu không thấy children mặc định của ResetButton trong hook harness; truyền label tường minh, regression cuối PASS, không sửa test.
- Native Edge: Discovery search Codegeist→2 kết quả/reset, focus border và desktop alignment; Saved/MyTasks/Schedule desktop; Teams form phát hiện rồi sửa và xem lại lệch8px. MyTasks390px preview đã xem segmented wrapping và single-column search/select/reset; chưa full mobile/Admin/keyboard matrix hoặc đo computed dimensions mọi control. Browser DOM host unavailable, dùng native UI; DevTools có log runtime.lastError và TaskDetailModal dueDate từ phiên trước, chưa xác minh nguyên nhân, không báo console sạch. Không submit form nghiệp vụ/ghi DB.
- Không backend/dependency/report mới/commit/push/deploy; chỉ thêm checkpoint theo AGENTS. Giữ gates cũ; dừng trong phạm vi control standardization, visual Admin và matrix còn lại chưa nghiệm thu.

## Checkpoint — Navigation link styling (2026-12-24)

- Search frontend Link/NavLink/anchor/underline/text-decoration; thêm opt-in `components/navigationLinks.css` qua styles.css: brand tokens, weight500, không default underline, hover/focus-visible/wrap. Task modal (MyTasks/Kanban), ProfileLink/public activity/social/entity, Schedule list, discovery/card/detail/source, Saved links, auth/recovery/onboarding/security/verify, EmptyState/Placeholder/account menu dùng style chung. Giữ inline prose underline qua modifier, giữ action buttons/CTA/rail styling và external icons/target/rel; đổi ↗ nội bộ thành chevron chọn lọc. Xóa local decoration/color rules trùng đã hết reference; không global anchor reset.
- Regression61/61 PASS: product37/task8/profile-polish6/detailSections5/navigation5. Navigation lần đầu chạy root sai Vite cwd → rerun từ frontend PASS5/5; không đổi test config. Build PASS184 modules, bundle>500kB/test WebSocket24678 in-use warning cũ; git diff --check PASS. Không backend/dependency/report/commit/push.
- Native Edge quan sát discovery và click tới MyTasks thành công; thao tác mở modal bị user-input guard nên dừng. Browser connector host unavailable; chưa full visual/hover/keyboard/responsive matrix cho mọi view. Không suy browser PASS từ SSR/source checks; giữ gates và local changes trước lượt.

## Checkpoint — Deadline spacing (2026-12-24)

- Targeted UI: shared DeadlineIcon/deadlinePresentation.css dùng flex align-center/gap8px; tách icon/label/timestamp/overdue Badge ở MyTasks cards, Kanban cards và shared modal. MyTasks cho timestamp xuống dòng, modal wrap; Kanban compact giữ một dòng và truncate timestamp để bảo toàn136px. Không đổi dimensions/date formatter/overdue rules/actions/backend.
- Production build PASS184 modules, warning bundle>500kB cũ; git diff --check PASS. Không browser visual mới, không report/commit/push.

## Checkpoint — Unified Task Detail Modal (2026-12-24)

- `TaskDetailModal.jsx` giờ sở hữu presentation chung: header/title/close icon, status Badge, metadata assignee/team/hackathon/deadline, overdue, formatter hiện có cho mọi timestamp, section mô tả/phản hồi và footer phải. TeamDetail/PersonalTaskDetail chỉ cấp context fields/actions và giữ nguyên lifecycle/permission/validation/mutation guards. Xóa body/header/date/feedback markup trùng và CSS context/metadata hết reference; giữ nguyên Compact Cards.
- Targeted **35/35 PASS** (product26/refinement8/dialogFocus1): modal consistency/escaped content/context links/busy, task permissions, filtered refresh, Kanban review/delete/reassign/stale/duplicate/focus. Production build PASS182 modules, JS557.87kB/CSS77.86kB; warning bundle>500kB/test WebSocket24678 in-use cũ còn. `git diff --check` PASS. Không backend/dependency/full audit/report mới.
- Responsive modal CSS600px/90dvh, metadata1–2 cột và scroll/focus utilities đã review source; chưa browser visual/keyboard E2E mới (browser host unavailable ở kiểm tra trước). Không suy browser PASS từ handler/SSR tests. Giữ gates cũ và local changes; không stage/commit/push/deploy. Chờ nghiệm thu visual trong phạm vi modal.

## Checkpoint — MyTasks compact cards/shared task modal (2026-12-24)

- Theo yêu cầu: MyTasks dùng card button196px, giữ responsive grid, chỉ title/status/team/hackathon/deadline/archived/feedback indicator; bỏ mô tả, links và actions inline. `PersonalTaskItem.jsx`, `myTasks.css`: xóa markup/CSS cũ đã hết reference.
- Tách `TaskDetailModal.jsx` + `taskDetailModal.css` dùng chung với TeamDetail: native dialog600px/90dvh, backdrop, internal scroll, focus containment. Giữ lifecycle/mutation guards riêng theo contract từng workspace; tái sử dụng Badge/Button/deadline/status/context utilities. MyTasks chỉ nhận việc/gửi duyệt trong detail, error hiển thị tại modal, busy chặn đóng; giữ refresh theo revision/filter/page/session, không reload trang. Không Backend/Database/API/dependency change.
- Targeted34/34 PASS (product26, refinement7, dialogFocus1): gồm shared Kanban behavior, MyTasks action permissions và filtered-list refresh/duplicate guard. Build PASS182 modules (JS560.05kB/CSS77.50kB); warning bundle>500kB và test WebSocket24678 in-use cũ còn. Diff whitespace check PASS. Không DB/full-system suite mới.
- Browser access host vẫn unavailable; chưa xác minh trực quan196px/responsive/modal scroll/keyboard trên browser. Giữ gate cũ và local changes có sẵn, không báo browser/E2E PASS. Không stage/commit/push/deploy/report mới; bước tiếp theo là nghiệm thu visual trong phạm vi này.

## Checkpoint — Compact Kanban Cards + Centered Task Detail (2026-12-24)

- Bổ sung theo yêu cầu: ẩn đoạn hướng dẫn deadline trong form tạo Task; bỏ aria-describedby tương ứng khi tạo, giữ validation và hướng dẫn khi sửa. Kiểm tra diff/production build PASS.

- Theo yêu cầu trực tiếp, tiếp tục trên thay đổi Kanban chưa commit có sẵn. `TeamDetail.jsx` + `features/tasks/kanban.css`: cả bốn trạng thái dùng button card cao136px, title hai dòng/assignee/avatar/deadline/overdue/feedback indicator; bỏ preview mô tả, nội dung feedback, menu và actions trên card. Giữ grid desktop4/tablet2/mobile1.
- Một native dialog ở giữa, tối đa600px/90dvh, backdrop tối và cuộn nội bộ; View/Edit/Review/Delete cùng dialog, thêm confirmation mode cho reopen/reassignment thay `window.confirm`. Tái sử dụng form/shared components/Avatar/ProfileLink/deadline formatter/`containDialogFocus`; giữ quyền, required review comment, deadline validation, former assignee, drafts khi lỗi, editor key và context/session/mount/pending guards. Có focus trap/Escape/restore/fallback; khóa đóng/chuyển mode khi mutation đang chạy. Không đổi Backend/API/Database/MyTasks/dependency.
- Targeted regression cuối **32/32 PASS**: productIntegration25 (Kanban/member/editor/lifecycle), task refinement6, dialogFocus1. Bổ sung kiểm tra single dialog/compact summary/full escaped detail/role actions, delete confirmation lỗi–duplicate–stale và reassignment cancel–retry/draft. Production build PASS180 modules, JS560.14kB/CSS78.87kB; warning bundle>500kB và test Vite WebSocket24678 in-use vẫn còn. `git diff --check` PASS; không DB/full-system suite mới.
- Browser/visual **CHƯA XÁC MINH**: browser access host unavailable; native Edge tới localhost chuyển login (không có session). Preview tạm dùng component thật/API trong bộ nhớ đã chuẩn bị nhưng chưa mở được do native input guard phát hiện người dùng đang thao tác; đã dừng/xóa preview và đóng tab smoke. Chưa có DOM metrics/screenshot/responsive136px/600px/internal-scroll hoặc keyboard browser PASS; handler tests không thay thế nghiệm thu này.
- Giữ toàn bộ gate T01–T08/Q13/Q14/Final cũ và thay đổi có sẵn; không stage/commit/push/deploy, không mở Phase mới. Bước tiếp theo chỉ nghiệm thu visual/browser trong phạm vi redesign khi có phiên kiểm tra phù hợp.

## Checkpoint — Kanban Board UI Polish (2026-12-23)

- Theo yêu cầu thay thế pending-review-only: chuẩn hóa cả bốn trạng thái trong `TeamDetail.jsx` + CSS scoped `features/tasks/kanban.css`: header/menu Sửa–Xóa chỉ Leader, title/description preview hai dòng và disclosure đầy đủ, avatar32px, deadline formatter/Badge hiện có, feedback compact approved/rejected có thể mở đầy đủ, footer44px/min-height320px và chiều cao tự nhiên khi cần. Giữ lưới desktop4/tablet2/mobile1, không sửa MyTasks/backend/API/dependency hoặc team/reassignment/former/deadline rules.
- Chuyển review inline thành nút “Duyệt Task” và native dialog: title/assignee, approve/reject (“Yêu cầu sửa”, trả về Đang thực hiện), comment bắt buộc, busy/error/cancel, giữ nháp khi lỗi; dùng `containDialogFocus`, focus restoration và context/session/mount/pending guards. Menu disclosure dùng Tab/arrow/Home/End/Escape, đóng khi focus rời; giữ xác nhận xóa/mở lại.
- Targeted regression **41/41 PASS** (`productIntegration.test.js`34, task refinement6, dialogFocus1), gồm5 ca Kanban mới: approve/reject/blank comment/failure draft/duplicate, stale success/error khi đổi route/session/user/unmount, cancel/focus, đủ4 status/Leader–Member–outside Admin/former/long escaped content/claim/submit/reopen/delete confirmation, menu keyboard. Production build PASS180 modules, JS558.59kB/CSS79.44kB; warning bundle>500kB cũ, test Vite WebSocket24678 in-use warning. `git diff --check` kiểm tra trước bàn giao; không full-system/DB suite mới.
- Browser **PARTIAL**: connector host unavailable. Edge sau đó có phiên Leader thật, đã quan sát4 status và mở/đóng Review Dialog, không gửi mutation thật. Preview tạm dùng component thật + API trong bộ nhớ: xem layout1440/1024 và long title/description/feedback/former; DOM metrics không horizontal overflow (document≤viewport). Harness ban đầu thiếu scope brand tokens, đã sửa trước DOM metrics1440 cuối; không xem lại đầy đủ màu sau sửa. Người dùng đang thao tác, native input guard nhiều lần báo user input detected nên dừng; **768/390, full menu/dialog keyboard trên browser và mutation E2E chưa xác minh**, không suy PASS từ handler tests. Có screenshot trong tool output; không report/artifact mới. Server/file preview tạm đã dừng/xóa; tab preview có thể còn mở do tránh can thiệp người dùng.
- Source trong phạm vi hoàn tất; còn nghiệm thu browser/visual nêu trên. Baseline sạch `8b4eb7d`, giữ mọi gate T01–T08/Q13/Q14/Final cũ. Không commit/stage/push/deploy; dừng chờ yêu cầu tiếp theo.

## Checkpoint — MR1.1 Team Member Management UI Polish (2026-12-23)

- Hoàn tất presentation trên `fix/team-member-ui`, baseline sạch `a417d7d` (PR #32 đã merge, MR1 `0bbffb8`, refinement `00cfa27`). `TeamDetail.jsx`: count, grid 2 cột từ768px/1 cột mobile, thẻ bằng kích thước, tên/email phân cấp, Badge vai trò + “Bạn”, destructive outline/ghost và dialog/picker compact. Theo yêu cầu bổ sung, bỏ underline mặc định ở assignee trong thẻ Task; giữ profile navigation. Tái dùng Avatar44px/ProfileLink qua opt-in appearance và thêm hai variant vào Button; mặc định các consumer khác giữ nguyên. Không đổi handlers/quyền/privacy/reassignment/former/deadline/lifecycle/focus guards/backend/API/dependencies.
- Targeted frontend **41/41 distinct PASS**: productIntegration29, profile-polish6, profile-f5, dialogFocus1; hai test MR1.1 bổ sung xác minh nội dung dài/escape/email tùy quyền, role actions/profile destinations và variants/focus/density/disabled. Build PASS179 modules, warning bundle>500kB cũ; `git diff --check` PASS. Không chạy lại DB/full system; không thực hiện leave/remove/delete thật.
- Native Edge: live ordinary-member TeamDetail/leave dialog/reassignment picker, Shift+Tab/Tab wrap cả hai mép, Escape trả focus trigger đã quan sát. Preview tạm từ component thật + CSS build:1024/768/390px, Leader/Member, tên/email dài, remove/delete/error dialogs; document width bằng viewport, cards lần lượt465×150/337×150/308×150 (Member390:308×138). Browser connector host unavailable; responsive role/error matrix là presentation fixture, không phải mutation E2E. Preview/server/tab đã dọn, không lưu artifact/report mới. Screenshots chỉ trong tool output.
- Stage đúng MR1.1 theo yêu cầu; không commit/push/merge. Không blocker source còn biết; owner nghiệm thu visual chi tiết và các gate cũ giữ nguyên. Dừng sau MR1.1.

## Checkpoint — MR1 semantic merge resolution (2026-12-23)

- **MR1 RESOLVED LOCALLY — staged, uncommitted; UI smoke PARTIAL/BLOCKED.** `feature/feature-refinement`, working tree sạch trước fetch; HEAD/origin feature `00cfa27`, origin/main `d168905`, merge base `b35dc0e`, MAIN additions `4dbb346/f7d4be1/d5bcacc` khớp request. Đã merge `origin/main --no-commit --no-ff`; không commit/push/hoàn tất PR #32, không merge main.
- Bốn conflict: `task.controller.js` kết hợp deadline/legacy policy với nullable assignee/reassignment/reopen-to-Leader; `PersonalTaskItem.jsx` giữ nguyên byte từ FEATURE, không BoardLink; `PublicProfile.jsx` giữ Badge/privacy và chuyển activity link về `/teams/:id`; `TeamDetail.jsx` giữ lifecycle route/user/session/mount/invite-version/clipboard/duplicate guards và shared UI/deadline/editor/review, tích hợp leave/remove/delete/reassign/former display/picker. `/teams/:id/board` là alias đầy đủ theo MAIN, không ẩn phần thành viên.
- Semantic fixes: completed/former Task không tự gửi assignee mới khi sửa; confirm member action gắn context và kiểm tra trước execution/success/error/finally/navigation; reset dialog/reassign/picker theo context; native modal dùng `containDialogFocus`, cancel focus restoration, busy Escape guard, picker keyboard. Đã review auto-merge Task/Team models, Team routes/controller/transaction utility, API client/routes, Calendar, personal DTO/public privacy; giữ MAIN ZIP (511 entries, không sensitive filename match), không thực thi archive. Canonical [API_SPEC](API_SPEC.md) và [DATABASE](DATABASE.md) ghi delta MAIN; catalog/submission cũ vẫn là snapshot lịch sử.
- Targeted verification incremental: **frontend49/49 distinct PASS**, backend27/27 PASS; gồm productIntegration28 (thêm6 MR1), task card6, dialogFocus1, Calendar5, loader4, profile-f5. Calendar assertion `/board` cũ đã sửa thành route team theo MAIN, giữ đầy đủ assertions khác; không còn test failure cuối. Production build PASS179 modules, JS552.49kB/CSS78.48kB; warning chunk>500kB cũ. Backend syntax checks và git diff/index whitespace, conflict markers/unmerged entries kiểm tra trước bàn giao; không full-system rerun hoặc claim lint.
- [check-mr1.js](../backend/scripts/check-mr1.js): **63 real MongoDB8.0.40 replica-set/HTTP assertions PASS**, loopback riêng `127.0.0.1:27139`, DB rỗng `hackathonhub_mr1_test_*?replicaSet=mr1` được kiểm trước import models; không dotenv/scheduler/provider/production. Kiểm leave/remove/delete, default/custom reassignment/reset review, completed former/reopen, membership/Leader/Admin/overposting, legacy deadline repair, DTO/privacy, transaction rollback và concurrent leave/status. Chạy bằng `MR1_TEST_URI` trỏ DB mới đúng guard rồi `node scripts/check-mr1.js`; optional `MR1_BROWSER_STATE` chỉ giữ fixture tạm đến newline. DB fixture đã drop, credential JSON đã xóa, API/Vite/MongoDB tạm đã dừng; giữ nguyên process dev5173 của người dùng, không xóa thư mục tooling cũ.
- **MR1-UI01:** browser connector báo host unavailable; Edge native chỉ tới local login, `set_value` bị guard “user input was detected” cả sau refresh nên dừng input, chưa đăng nhập/thực hiện mutation UI. Modal/picker keyboard/focus/permission/race/duplicate assertions PASS trong handler/utility fixtures, không thay thế rendered browser/mobile acceptance. Cần owner smoke UI ở phiên an toàn trước xác nhận nghiệm thu; không có source conflict blocker còn biết.
- Bước tiếp theo: review staged merge và UI smoke, chỉ commit/push/PR khi có yêu cầu riêng. Không CQ2.1, Phase mới, dependency upgrade, migration hoặc production data change; giữ CQ1-01/02/03, T01–T08/Q13/Q14 và mọi Final gate cũ.

## Checkpoint — CQ3 Lite final verification (2026-12-23)

- **CQ3 LITE CONCLUDED — automated verification/cleanup PASS; final acceptance PARTIAL/BLOCKED.** Final report: [FINAL_PROJECT_VERIFICATION](FINAL_PROJECT_VERIFICATION.md). Preserved dirty baseline; no application/schema/API/dependency edits. CQ2.1 explicitly deferred; CQ1-01/02/03 remain unresolved, concurrent-date defect confirmed.
- Fresh full existing Node suites: frontend78/78, backend116/116 PASS; production build PASS with existing >500kB warning. Five former frontend failures remain PASS. No lint script. Reuse unchanged CQ2 real-DB53 assertions (includes expected unfixed-race reproduction), Saved reads1/2/6→1/2/2.
- Existing legitimate member tab enabled read-only Saved/Teams/TeamDetail/Tasks/Calendar/Profile/Security smoke; Task1440/1024/768/390 observed. No business mutation or fake authentication. Admin/token/provider/complete role-state/accessibility/host gates remain blocked/unexecuted; no full acceptance.
- Consolidated UI conclusions, deleted superseded UI06/07/08/10 and CQ3-only raw reference output; redirected6 retained documents and clarified3 broken historical links. Keep DB verifier scripts, permanent tests, CQ1/CQ2/registers/screenshots/submission evidence. Post-cleanup build PASS179 modules/JS543.79kB/CSS77.82kB; diff/new-text whitespace,247 file hashes,763 relative import/CSS literals (2 source-string false positives reviewed),99 Markdown/2498 local targets and14 submission/canonical sentinels checked. Evidence: [repository checks](../submission/evidence/cq3/repository-checks.json). No executable removal; no redundant suite rerun.
- Prior automatic approval review blocked MongoDB TEMP deletion (`blocked by policy`); not retried. No process/server/DB fixture started by CQ3. Next action: owner reviews final report and supplies safe sessions/disposable fixtures/mailbox/host/course evidence for a separately authorized acceptance task. Existing T01–T08/Q13/Q14/Final/migration/FR-05.3 gates remain. **Stop development after CQ3; no commit/push/deploy, not submission-complete or deployment-certified.**

## Checkpoint - CQ2 Cleanup, Refactoring and Optimization (2026-12-23)

- **CQ2 independent implementation COMPLETE; policy fixes BLOCKED; CQ3 NOT STARTED.** `feature/feature-refinement`/HEAD `b35dc0e` + preserved dirty baseline. Báo cáo duy nhất: [CQ2 implementation / CQ3 handoff](CQ2_IMPLEMENTATION_AND_CQ3_HANDOFF.md). Status18: resolved04/05/06/07/08/09/16; partial14; blocked01/02/03; deferred10/11/12/13/15/17/18.
- Đã sửa public-team404, TeamDetail route/user/session/mount/invite-version guards và busy/clipboard lifecycle; provisioning secret placeholder, chờ6 model indexes trước listen; Saved batch queries. Bỏ5 TODO-only skeleton, giữ Foundation; canonical API/deployment/owner docs và finding follow-ups đã đồng bộ. So với dirty snapshot: **19 sửa/4 thêm/5 xóa**, giữ mọi thay đổi cũ ngoài phạm vi.
- Kiểm tra cuối theo phạm vi: frontend68/68 + affected11/11 (thêm1, tổng69 distinct PASS); backend46/46 PASS; frontend build PASS179 modules/JS543.79kB/CSS77.82kB, warning chunk>500kB cũ. Cả5 baseline frontend failures PASS với downstream assertions; backend foundation/D/G fixture debt đã sửa. Không backend build/lint scripts, không claim lint/full-suite toàn hệ thống.
- Isolated real MongoDB8.0.40 replica set loopback: **53 assertions** (gồm expected reproduction của lỗi chưa sửa), actual unique indexes/duplicate failures/ownership/API/DTO; Saved0/1/5 reads **1/2/6 → 1/2/2**, không claim latency. **CQ1-03 now CONFIRMED:** hai valid partial PATCH qua snapshot có thể lưu deadline>start. DB fixture đã drop, process tạm đã dừng; không production/migration/schema/dependency thay đổi.
- Người dùng chỉ duyệt **thiết kế schema/API/legacy plan, chưa triển khai** PD01–03; đề xuất cụ thể ở report, overwrite/inferred-date/concurrent-date risks còn mở. Native Edge local guest Saved/Calendar giữ login gate; không có phiên đăng nhập sẵn nên authenticated TeamDetail/mutation smoke BLOCKED. Full visual/roles/states/accessibility/UI4 và host/proxy/mailbox/race gates chuyển CQ3, không suy PASS từ handler/DB tests.
- Bước tiếp theo chính xác: review/duyệt thiết kế và các lựa chọn legacy/date/revision trong report trước dependent implementation; CQ3 cần yêu cầu riêng và safe sessions/fixtures. Xóa tooling MongoDB trong TEMP bị automatic approval review chặn (`blocked by policy`); đường dẫn/giới hạn ở report, DB/process đã dọn/dừng. Giữ T01–T08/Q13/Q14/mọi Final/migration/FR-05.3. Không commit/push/deploy; dừng sau CQ2.


## Checkpoint — CQ1 Global Code Quality Audit (2026-12-23)

- **CQ1 COMPLETE — audit/documentation only**, `feature/feature-refinement`/HEAD `b35dc0e` + dirty baseline. Báo cáo duy nhất: [CQ1 audit & CQ2 handoff](CQ1_CODE_QUALITY_AUDIT_AND_CQ2_HANDOFF.md), coverage A–I incremental, reuse UI2/UI3/final-review/SP1–SP3. Register18:12 Confirmed/4 Potential/2 Acceptable; Critical0/High4/Medium9/Low5; P0=0/P1=8/P2=7/P3=3 (gồm trade-offs).
- Xác nhận còn sync overwrite/inferred dates, fresh blueprint prerequisite, index readiness omission, N+1 Saved, sync lifecycle và GAP-17; API_SPEC add-email drift chỉ còn một phần sau SP2. New isolated real-handler fixture4 behavioral assertions PASS: `TeamDetail.generateInvite` áp response A khi route đã B; `act` bỏ late response đúng. Không React DOM/DB/network reproduction; các handler liên quan còn cần CQ3. AUD-10 drawer đã sửa UI2, không mở lại.
- Hai `npm audit --json --ignore-scripts` exit0/0 advisories;15 direct manifests/lock v3/installed versions khớp. Static refs thấy5 TODO skeleton + Foundation removal candidates; loại false positives alias/CSS động, giữ Devpost/usePersonalData/brand assets/deps có consumer. Existing dist raw JS542213/CSS77829 bytes khớp UI3; không build/suite/browser/DB/provider lại. 54/59 targeted là evidence bounded UI3;5 frontend failures còn OPEN drift, downstream Saved/context/Calendar assertions cần maintenance; không full-suite PASS.
- Scope preservation **257/257 FE/BE file SHA256 giữ nguyên**,0 changed/added/deleted trong snapshot ngoài env/node_modules/dist/cache; không đọc `.env` thật. Report links/counts/UTF-8/whitespace và diff checkpoint được kiểm. Chỉ thêm báo cáo audit + checkpoint CQ1, giữ mọi local changes cũ; không application/test/config/schema/dependency edits, install/commit/push/deploy.
- Bước tiếp theo chính xác: người dùng chọn CQ2 bundle tại§10; independent fixes05/06/04/08 + test debt07/docs16 được đề xuất, policy sync/date/conflict01–03 phải chốt trước dependent fixes. Không blocker hoàn tất audit; actual DB/index/race/proxy/mailbox/host/NFR/rubric/policy còn giới hạn acceptance. **UI4 chuyển toàn bộ sang CQ3§11**, không chạy riêng. CQ2/CQ3 NOT STARTED; giữ T01–T08/Q13/Q14/mọi Final/migration/FR-05.3 và chờ yêu cầu mới.

## Checkpoint — UI3 Global UI Refactoring (2026-12-23)

- Triển khai yêu cầu UI3 trên `feature/feature-refinement`, giữ dirty baseline. Hoàn tất implementation trong phạm vi đã kiểm chứng: PageHeader các nhóm trang, controls/Badge/feedback, Saved/Team/board/profile surfaces; giữ shell/hero, Saved container queries, task desktop equal rows/mobile natural height, Kanban content-driven.29 source +2 test files sửa, không thêm/xóa source. File list/cleanup: [10](FINAL_PROJECT_VERIFICATION.md).
- Build cuối PASS179 modules, JS542.21kB/CSS77.82kB; warning chunk>500kB cũ. Các bounded run:52/54 distinct PASS,2 FAIL baseline UI2; Calendar bổ sung2/5 PASS,3 FAIL tái hiện trên snapshot trước UI3 → tổng54/59 PASS,5 baseline FAIL. Không lint script; không đổi assertion nghiệp vụ/skip test. Kết quả/giới hạn: [11](ui-consistency-audit/11_UI3_VERIFICATION_AND_UI4_HANDOFF.md).
- Native Edge: Discovery, Saved, MyTasks, Teams, member TeamDetail/board, Profile, Security, Schedule và recruitment đã xem1440/1024/768/390 theo vùng ghi tại11. MyTasks cuối44px controls,4 desktop card311px/footer233; Saved desktop card386px/footer224; không document overflow ở các phép đo đã ghi. Leader mobile mở/hủy Task editor không lưu; Privacy desktop/mobile và403 member mobile đã xem. Admin live, Auth/Onboarding/token, rộng hơn về state/accessibility/keyboard còn pending. Browser host unavailable/reset đã phục hồi; không báo console sạch.
- Register02 đã cập nhật; UI3 hoàn tất trong verified scope, chưa nghiệm thu visual toàn diện. CQ1/CQ2 debt gồm baseline test drift, icon/near-colors, modal extraction và bundle; không triển khai. Giữ T01–T08/Q13/Q14/Final/migration/FR-05.3. Không backend/DB/API/dependency, credential/auth workaround, application mutation, commit/push/deploy. Dừng sau UI3; UI4/CQ1 cần yêu cầu mới.

## Checkpoint — UI2 Design System & UI Code Cleanup (2026-12-23)

- Yêu cầu trực tiếp UI2 đã triển khai trên `feature/feature-refinement`, giữ mọi thay đổi chưa commit trước lượt. **Implementation hoàn tất trong phạm vi foundation; nghiệm thu visual toàn bộ còn pending.** Tokens sản phẩm/density44–48–50/heading liên tục, shared Button/Input/Badge/PageHeader, CSS Security riêng, ErrorMessage dùng lại; không đổi shell/brand master/API/auth/quyền/backend/DB/dependency.24 file frontend source/test thay đổi so với dirty baseline (18 sửa,6 thêm), không xóa file; chi tiết [07](FINAL_PROJECT_VERIFICATION.md), cleanup [08](FINAL_PROJECT_VERIFICATION.md).
- UI-01 drawer sửa native modal/focus/scroll/Tab; UI-02 ban đầu chưa kiểm chứng, đã tái hiện Shift+Tab thoát ra form tạo đội rồi sửa native modal, giữ busy policy. Member local: entry/Tab edges/Escape/restore/background exclusion; drawer navigation tới MyTasks và join mobile đã kiểm tra không submit. UI-03 không sửa suy đoán. Discovery control44px; Detail title28→30.88→32.83→36; Login field50/submit48 ở390/768/1024/1440, không document overflow. Task desktop4 card311px/footer offset233px, hai hàng giữ thẳng; Security xem1440/390. Bằng chứng/giới hạn [09](ui-consistency-audit/09_UI2_VERIFICATION_AND_UI3_HANDOFF.md), register02 cập nhật.
- Build cuối PASS179 modules, JS546.89kB/CSS79.47kB; warning chunk>500kB cũ. Các bounded run sau triển khai có51/53 ca distinct PASS;2 FAIL baseline cũ: Saved `/schedule` và source expectation RegistrationsContext. Run cuối navigation/focus/product20/21 PASS với Saved FAIL cũ; không full-suite PASS. Không lint script; diff whitespace PASS. Vite HMR port/cache OneDrive và browser runtime.lastError được ghi riêng, không báo console sạch.
- Còn lại: Admin/guest/Leader live, drawer backdrop/resize/removed-trigger, các form/token/editor/mutation states, MyTasks mobile đầy đủ, zoom/forced colors/screen reader/contrast/reduced-motion matrix và người dùng nghiệm thu visual chi tiết. Browser host unavailable; native Edge có lỗi reset ở các call dài, khôi phục bằng call ngắn; screenshots trong tool output, không lưu ảnh mới thành file. Không đọc/submit credential, không join thật hoặc ghi DB.
- Giữ T01–T08/Q13/Q14/Final/migration/FR-05.3 và các thay đổi cũ. UI3 handoff đã chuẩn bị nhưng **chưa bắt đầu UI3/CQ1/CQ2**; chờ yêu cầu/duyệt tiếp. Không commit/push/merge/deploy.

## Checkpoint — Task Card size consistency (2026-12-23)

- Yêu cầu mới thay ưu tiên chiều cao tự nhiên của lượt trước: `.task-list` dùng grid-auto-rows1fr đồng bộ các hàng, card flex dọc/footer margin-top auto; giới hạn title2/description2/metadata1/review1 dòng, dành các vùng nội dung nhỏ để thẳng hàng. Actions dùng hai ô cố định, không thêm nút giả. Mobile cho phép chiều cao tự nhiên. Phản hồi duyệt rút gọn, giữ đầy đủ trong detail. File: `PersonalTaskItem.jsx`, `myTasks.css`, `refinement.test.js`.
- Native Edge localhost: đã xem desktop hai hàng todo/in_review/done, overdue/due-soon, có/không review và nút chính; divider/deadline/detail actions thẳng hàng; detail vẫn hiển thị đầy đủ phản hồi. Tool nhiều lần báo user input detected nên dừng điều khiển, chưa kiểm tra lại tablet/mobile và dữ liệu dài trực quan trong lượt này. Ảnh nằm trong tool output, không lưu file riêng.
- Targeted tests6/6 và build PASS (warning bundle >500kB); không lint script. Không backend/DB/API/dependency changes, không commit/push/deploy. Giữ mọi thay đổi cũ và gate nghiệm thu hiện có; chờ yêu cầu tiếp theo.

## Checkpoint — Task Card redesign (2026-12-23)

- Theo yêu cầu trực tiếp: thay card Công việc bằng header (icon/title/status), body (description/team/hackathon/review), footer (deadline/actions); bỏ cột phải và viền trái màu. Metadata link có hover/focus, deadline giờ địa phương `HH:mm · DD/MM/YYYY`, giữ ngưỡng 72 giờ/status/API/mutation guards. Lưới auto-fit hai cột khi đủ rộng, align-start không ép chiều cao. Source: `PersonalTaskItem.jsx`, `myTasks.css`, `MyTasks.jsx`; mở rộng test hiện có `refinement.test.js`.
- Build PASS175 modules (chunk545.30kB, warning >500kB); targeted regression5/5 PASS gồm long/escaped content, missing dates, deadline boundary, busy/disabled, navigation/archive/status actions. Không có lint script trong package.json. Diff whitespace được kiểm tra riêng.
- Native Edge localhost đang chạy: ảnh trước/sau trong tool output; xem1440/1024/768/390px bằng DevTools, mobile tên hackathon dài wrap, không thấy chồng lấn/overflow ở phần đã xem; details mở/đóng Escape và focus phục hồi. Task thật todo/in_review/done, overdue/due-soon; dữ liệu dài/missing/in-progress/busy kiểm tra SSR, chưa toàn bộ visual matrix hoặc mutation E2E/authorization DB mới. Trang này chỉ lấy task đã giao cho người đăng nhập; không thêm luồng claim task chưa được giao. Console có runtime.lastError chưa truy nguồn, không báo sạch console. Không lưu screenshot thành file riêng.
- Giữ toàn bộ local changes; không backend/DB/dependency/commit/push/deploy. Phạm vi source hoàn tất, nghiệm thu visual chi tiết và các gate cũ giữ nguyên; chờ yêu cầu tiếp theo.

## Checkpoint - Account Security navigation (2026-12-23)

- User-requested UI adjustment: removed the profile backlink from Account Security for completed profiles; retained the onboarding continuation link for incomplete profiles. Updated `frontend/src/pages/AccountSecurity.jsx` and the existing G-T06/G-T09 expectation.
- Verification: targeted G-T06/G-T09 PASS; frontend build PASS (existing chunk >500kB warning). No browser verification. Preserved prior local changes; no commit/push/deploy. Scope complete; awaiting next request, existing gates unchanged.

## Checkpoint hiện tại — Hackathon Detail V2 (2026-12-23)

- Thay thiết kế Detail bị từ chối bằng header nhận diện indigo, breadcrumb, overview/timeline dọc cột chính và action panel riêng, tuyển đội ở cuối. Bỏ “Khác” riêng/trùng format/location; giữ duy nhất bookmark header và toàn bộ route/API/auth/permissions/join flow. Tải đội theo yêu cầu, nút giữ vị trí và chuyển thành refresh, không toggle ẩn. Source mới `DetailSections.jsx`/`hackathonDetail.css`; `HackathonDetail.jsx`, dọn CSS Detail cũ khỏi `discovery.css`; tests/bằng chứng tại [UI_UX_REDESIGN_REPORT §Detail V2](../UI_UX_REDESIGN_REPORT.md).
- Build PASS175 modules/JS545.12kB (warning >500kB);8 ca targeted PASS (5 SSR/presentation qua lượt đầu+retry,3 handler/back/error/recruitment). Diff whitespace PASS. Không backend/schema/dependency change, không DB writes hoặc full suite. Giữ local changes cũ.
- Native Edge: Codegeist1440/1024/768/390px, cuộn timeline/CTA; YAI long title/organizer, ongoing+closed/saved, public team/member; Minh họa04 open/upcoming/mô tả130 ký tự có sẵn. Có ảnh trước/sau và từng viewport. Chưa thấy overflow trong phần đã xem; chưa full keyboard/contrast/mô tả rất dài/mutation E2E. Browser host unavailable nhưng DevTools native đã dùng được; console runtime.lastError chưa truy nguồn, không báo sạch console/WCAG PASS.
- Conditional summary/additional sections bỏ qua khi schema không có dữ liệu riêng; không parse prize từ mô tả hoặc tạo nội dung/ảnh giả. Mọi gate T01–T08/Q13/Q14/Final/migration và FR-05.3 cũ giữ nguyên; không commit/push/merge/deploy. Dừng sau phạm vi Detail V2, người dùng nghiệm thu visual chi tiết.

## Checkpoint hiện tại — Premium UI/UX redesign (2026-12-23)

- Triển khai yêu cầu đính kèm trên `feature/feature-refinement`, giữ toàn bộ local changes trước lượt. Khám phá: search/filter toolbar, thẻ có nhận diện/topic, stretched link, bookmark lưu/bỏ lưu có xác nhận, ngày tiếng Việt và trạng thái vòng đời riêng. Chi tiết: CTA/timeline sidebar, layout compact cho mô tả ngắn. Bảo mật: settings rows và inline editors theo yêu cầu, giữ validation/session/email flow. File và bằng chứng tại [UI_UX_REDESIGN_REPORT](../UI_UX_REDESIGN_REPORT.md).
- Build PASS (JS ~542kB, warning >500kB); security regression5/5 PASS; product regression ban đầu10/12 PASS, cập nhật kỳ vọng link/card và targeted rerun3/3 PASS gồm bookmark mới. Saved `/schedule` expectation vẫn FAIL cũ; không báo full suite PASS. Diff whitespace PASS. Không backend/contract/dependency change hoặc DB suite mới.
- Đã xem ba trang desktop qua native Edge trên localhost đang chạy; có screenshot trước/sau Khám phá và sau Detail/Security, mở/hủy email editor. Browser host unavailable; native DevTools không mở được qua các phím thử, chưa kiểm chứng chính xác1440/1024/768/390, đầy đủ keyboard/contrast/states/Network/E2E. Chưa đạt full quality gate.
- FR-05.3 xóa tài khoản tiếp tục BLOCKED theo quyết định trước; chưa có policy/workflow backend được duyệt, không nút giả/cascade. Cần hoàn thành responsive/functional acceptance và policy riêng nếu triển khai xóa. Giữ mọi gate cũ; không commit/push/merge/deploy.

## Checkpoint hiện tại — Feature Refinement & UI/UX (2026-12-23)

- Branch `feature/feature-refinement` từ `docs/submission-preparation`/`b35dc0e`; giữ `submission/` và PROGRESS chưa commit có sẵn. Triển khai yêu cầu đính kèm FR-01–07; **FR-05.3 chờ quyết định theo lựa chọn người dùng**, không xóa tài khoản/dữ liệu thật. Báo cáo duy nhất: [FEATURE_REFINEMENT_REPORT](../FEATURE_REFINEMENT_REPORT.md).
- Task: bỏ Board link trên card/dialog; bắt buộc deadline FE/API, bỏ filter none, sửa hiển thị/form legacy null; legacy update/status/review/reopen trả400 yêu cầu bổ sung hạn. Card hierarchy/semantic border/hover/focus và mô tả đầy đủ qua dialog/disclosure. Privacy chỉ còn visibility; community links allowlist theo quyền xem, email chỉ owner, activity/statistics theo membership thực; giữ field/cờ cũ, sửa onboarding validation tương thích. Bảo mật bỏ mô tả phiên, nhóm form; Khám phá/Detail nâng layout/search/card/skeleton/error/empty/sidebar, giữ API/CTA nghiệp vụ.
- Build frontend PASS (chunk539.14kB >500kB); syntax/diff checks PASS; test mới4 backend +3 frontend PASS. Targeted regression cuối backend26PASS/2FAIL trên28ca, thêm24ca team/security/stats/schedule PASS ở lượt đầu; frontend29PASS/2FAIL trên31ca. Bốn FAIL là drift cũ đã có SP3 (Registration fixture, removed add handler, Saved UI, RegistrationsContext source expectation); không đóng finding hoặc báo toàn suite PASS.
- Tự dựng MongoDB8.0.40 portable/replica set loopback27128, test DB mới có tên riêng; script `backend/scripts/check-feature-refinement.js` **54 DB/API checks PASS**, gồm legacy/authorization/privacy/CAS/membership/workflow. Không dùng `.env`/Atlas; DB fixtures được dọn sau chạy, tooling/process tạm dọn trước dừng. Không migration/dependency/schema/index ứng dụng mới.
- Browser host unavailable; Windows Edge liên tục phát hiện người dùng đang thao tác, không thực hiện input tiếp; chưa screenshots/visual/mobile/tablet/keyboard/Network. UI FR-03/05.1/06/07 mới hoàn tất implementation, nghiệm thu còn pending. FR-05.3 giữ pending; không tự mở rộng policy. Giữ mọi T01–T08/Q13/Q14/REGmigration/Final cũ; không commit/push/merge/deploy.

## Checkpoint hiện tại — SP3 Verification, Checkpoint 1 (2026-12-22)

- **SP3 — PARTIAL — MANUAL EVIDENCE OR VERIFICATION REQUIRED.** A–E phần khả thi đã chạy trên `docs/submission-preparation`, source HEAD `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6` không đổi; bảo toàn SP1/SP2/docs chưa commit. Không mở scope sửa source/test cũ.
- Reuse25test files/160named cases:150PASS/10FAIL sau8config-only targeted retries (giữ original log); thêmTC-169 public-teams FAIL →169planned/161unique executed/150PASS/11FAIL/8BLOCKED/0NOT RUN trong TC ledger;12DB suites BLOCKED không cộng TC. [Evidence](../submission/verification/EVIDENCE_INDEX.md), [matrix](../submission/verification/TEST_EXECUTION_MATRIX.md), [acceptance checkpoint](../submission/verification/ACCEPTANCE_REPORT.md). PASS chỉ unit/doubles/localHTTP/SSR/source, không DB/E2E acceptance.
- GAP-17 tái hiện controller404→globalHTTP500 bằng active-match-null model double; Calendar3FAIL/GAP-03 confirmed drift, Saved/source-string/removed-add/Registration/config fixtures có drift. [Defects](../submission/verification/DEFECT_REGISTER.md). Không sửa lỗi để nâng PASS; không đóng AUD/GAP.
- Blocker: chưa verified dedicated DB (URI implicit DB), mailbox/host/deployedSHA/proxy/approved NFR target. Không kết nối DB thật thành công/write/migration/provider delivery/live source/build/browser/host check; existing CLI failure test chỉ dùng empty URI/closed loopback port. Persistent fixtures0, không còn process SP3. Dừng Checkpoint1 theo prompt: F–I/Final NOT RUN; không tự SP4.
- Static consistency PASS:169ID/counts,37requirement rows,415local links trong verification reports, metadata/evidence/table/UTF8/script syntax/narrow secret scan; [artifact](../submission/evidence/automated-tests/consistency.json). Application diff rỗng và git diff --check đạt; không suy runtime/acceptance PASS từ static checks.
- Bước tiếp: cấu hình testDB riêng rõ tên/replica-set và fixture scope, test mailbox/host evidence che values, duyệt performance proposal; scope sửa GAP-17/test drift cần yêu cầu riêng. Giữ T01–T08/Q13/Q14/REGmigration và mọi Final/gate cũ; không install/commit/push/merge/deploy.


## Checkpoint hiện tại — SP2 Technical Documentation (2026-12-22)

- **SP2 — TECHNICAL DOCUMENTATION COMPLETED — READY FOR SP3.** Documentation Only; tiếp tục `docs/submission-preparation`, source HEAD `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, bảo toàn SP1/local docs chưa commit. Không fetch/source change hoặc mở Phase sản phẩm.
- Tạo12 technical Markdown chính + [OpenAPI](../submission/technical/openapi.yaml), [validation](../submission/technical/VALIDATION.md),23 Mermaid sources + [diagram index](../submission/diagrams/README.md); mục lục [submission/README](../submission/README.md). Coverage9BP/24rule topics, permission/Task transition matrices,7models/110dictionary rows,4walkthroughs/25questions, mapping7chương tạm thời. Reuse SP1, final-review và3architecture diagrams; deep-verify validators/controllers/DTO/errors/CAS/security/sync/FEstate/envconfig cần cho contract.
- OpenAPI54/54 bằng API catalog/route declarations,103reusable schemas,551local $ref resolve; IDs/links/encoding/tables/whitespace/scope static checks PASS. Mermaid basic structure/sequenceblocks đã kiểm, chưa engine parse/render; OpenAPI JSON-compatible YAML1.2 parse/custom checks, không có full validator sẵn và không cài dependency. Kết quả/giới hạn tại VALIDATION; không runtime PASS.
- Chỉ cập nhật SP1 README/GAP/API_CATALOG có liên quan, không đổi IDs/totals: per-operation permissions và **GAP-17** public-teams missing/archived H throw404 đi global500, static confirmed/chưa HTTP reproduction/chưa sửa. Các docs cũ giữ lịch sử; Task4states, REG2statuses, Boardvariant, Teamcreate cần Registration được mô tả source-current.
- Thiếu templates/rubric chính thức; Chương1–7 mới mapping nội dung. Current DB/indexes/races/REGmigration/email/proxy/hosting/deployedSHA/NFR/UI/E2E và mọi Final/gate giữ evidence cũ; AUD findings không tự đóng. Không application test/build/browser/benchmark/DB/network/provider/migration/commit/push/merge/deploy. Dừng sau SP2, SP3 chỉ khi được yêu cầu.


## Checkpoint hiện tại — SP1 Project Inventory & Traceability (2026-12-22)

- **SP1 — PROJECT INVENTORY & TRACEABILITY COMPLETED — READY FOR SP2.** Documentation Only theo yêu cầu trực tiếp; branch `docs/submission-preparation` từ `main` `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, working tree ban đầu sạch; local main/origin/main cùng SHA theo refs sẵn có (không fetch).
- Tạo [submission/README](../submission/README.md) và9 Markdown liên kết: inventory, requirements/screens/API/data/security/tests/traceability và gap analysis. Reuse R0–R3 baseline1647431, ưu tiên final-review base623a5ff; xác minh incremental Teams/controller/TeamDetail/productIntegration delta, current routes/guards/models/manifests và test declarations.27 FR,10 NFR,21 screens,54 API operations gồm health,7 inferred collections,15 controls,160 named automated cases +8 manual gates;12 script suites không cộng TC.37/37 FR/NFR có artifact reference, không phải acceptance coverage.
- Ba template môn chưa được cung cấp; GAP-01 dùng fallback checklist đúng phạm vi SP1. GAP-02–16 giữ API/spec drift, Calendar test expectation cũ, current DB/indexes/races/REG migration/email/proxy/deployment/NFR/UI evidence, contribution/AI/report/slide còn thiếu. Không sửa ứng dụng hoặc đóng findings/gates. Historical PASS tách riêng, current168 TC NOT RUN trong SP1; Q13 có evidence6E lịch sử, Q14/deployed SHA/T08 chi tiết và các Final/migration gate vẫn theo evidence cũ.
- Documentation Consistency Check PASS (static):10 Markdown, ID uniqueness/cross-reference/links,37 matrix rows, counts và54 API route-method declarations/7 model names khớp; sensitive-pattern/UTF-8/table/whitespace/scope checks không phát hiện lỗi; git diff --check gồm untracked qua no-index đạt. Không application test/build/browser/benchmark/DB/email/provider/network/migration. Không commit/push/merge/deploy. Dừng sau SP1; SP2 chỉ khi được yêu cầu.

## Checkpoint hiện tại — Bỏ liên kết Bảng công việc trên thẻ đội (2026-12-22)

- Theo yêu cầu trực tiếp: `frontend/src/pages/Teams.jsx` bỏ lựa chọn “Bảng công việc” và liên kết `/teams/:id/board` trên các thẻ ở tab Đội thi; giữ “Chi tiết đội” để truy cập công việc đã tích hợp. Không đổi route tương thích hay chức năng trong Chi tiết đội.
- Frontend `npm.cmd run build` PASS (cảnh báo bundle >500 kB); rà soát diff và `git diff --check`. Chưa kiểm tra browser. Giữ thay đổi tài liệu audit có sẵn, mọi gate cũ; không mở Phase mới, commit/push/deploy. Dừng chờ yêu cầu mới.

## Checkpoint hiện tại — Comprehensive Product & System Audit (2026-12-22)

- **COMPREHENSIVE PRODUCT & SYSTEM AUDIT — PARTIAL — REMAINING REVIEW REQUIRED.** Review-only theo yêu cầu trực tiếp R0–R7, baseline `main`/`623a5ffa3543a326ef88970ff7da9be0f83a9a79`, working tree sạch lúc bắt đầu. Tạo [final-review/README](final-review/README.md): 11 phần review, evidence index, navigation và 17 Mermaid source; không sửa application/config/schema/API/UI/dependencies.
- Inventory source: 54 route-method operations gồm health, 7 models, 13 source adapters; phân biệt implementation/static/runtime/historical/proposed. [Findings](final-review/10_FINDINGS_AND_REFINEMENT_ROADMAP.md): 13 mục loại trùng (P0=0/P1=4/P2=8/P3=1), ưu tiên sync overwrite Admin, ngày suy ra, concurrent dates và provisioning secret. Đây là mã AUD-01–13, không thay ID/gate cũ; Product Decisions chưa được phê duyệt triển khai.
- Kiểm chứng mới: Node v24.24.0, 4/4 assertion fixture cô lập cho sync payload/archive omission/date fallback/title-date dedupe; không DB/network/scheduler. Link/text checks và `git diff --check` hoàn thành. Không chạy lại toàn suite/build/browser/DB/email, không đọc `.env` thật hoặc truy cập production; không báo PASS runtime hiện tại. Mermaid chưa render.
- Còn lại: [07 remaining review](final-review/07_TECHNICAL_SECURITY_REVIEW.md) — safe test DB/actual indexes/races, current E2E/mobile/accessibility/email/hosting/proxy, parser biên/live từng nguồn, exhaustive API error branches. Giữ T01–T08/Q13/Q14 và mọi Final/migration gate. Dừng bàn giao tài liệu; không implementation/commit/push/merge/deploy, không tự mở Phase mới.

## Checkpoint hiện tại — Multi-source Hackathon Sync (2026-12-21)

- Yêu cầu trực tiếp: khảo sát danh sách nguồn hackathon người dùng cung cấp và chỉ tích hợp các nguồn có hackathon thật, dữ liệu công khai ổn định.
- Đã thêm 13 adapter trong `backend/src/services/sources/` (Devpost, MLH, Devfolio, Hack Club, Unstop, DoraHacks, ETHGlobal, TAIKAI, HackQuest, All Hackathons, Eventbrite, Hack2skill, HackHQ), điều phối bởi `backend/src/services/hackathonSync.js` + `sourceSync.js`; `server.js` dùng scheduler mới (startup + mỗi 12 giờ, guard overlap, dừng khi shutdown, lỗi từng nguồn cô lập). Giữ `devpostSync.js` và test cũ; thêm `backend/test/hackathonSync.test.js`.
- Chống trùng: unique `(source, sourceId)`, cập nhật theo `(source, sourceId)`/`sourceUrl` cùng nguồn, bỏ qua bản trùng chéo theo tiêu đề chuẩn hóa (bỏ dấu/case/ký tự đặc biệt) + start/end trong 3 ngày; giữ nguyên `archived`.
- Nguồn loại trừ sau khảo sát: Hackathon Atlas (robots chặn ClaudeBot), Hackathon Radar/HackList/Ignita/Oppen/HackRadar/Maptheory (aggregator trùng nguồn hoặc client-only/robots chặn API), Luma/Meetup/Kaggle (không phải danh sách hackathon phù hợp/không có API public phù hợp), HackCulture/DevAlpha/HackathonsNearMe (không khả dụng), vietnamhackathons.com (0 sự kiện hiện tại), HackerEarth (API cộng đồng trả dữ liệu 2019), AngelHack/Hackathon.com (sự kiện hiện có đã kết thúc tại 2026-12-21).
- Kiểm chứng: `node --test test/hackathonSync.test.js test/devpostSync.test.js test/hackathon.test.js` 26 PASS. Dry-run live tất cả nguồn (không ghi DB) + validate + mô phỏng chống trùng chéo: 379 record unique hợp lệ (Devpost 139, MLH 23, Devfolio 21, Hack Club 11, Unstop 93, DoraHacks 3, ETHGlobal 4, TAIKAI 1, HackQuest 3, All Hackathons 6, Eventbrite 3, Hack2skill 4, HackHQ 68); 0 invalid, 23 bản trùng chéo bị bỏ. `require('./src/server')` load thành công. Chưa ghi DB/Atlas thật, chưa chạy scheduler trong server thật/browser. Commit/push lên `main` theo yêu cầu người dùng để Render tự deploy và khởi động lại scheduler; trạng thái deploy/DB thật chưa được xác minh trong session này.

## Checkpoint — Devpost Auto Sync (2026-12-21)

- Sync với `origin/main` `7e28bc5` (đã gồm PR #25 branding; PR #26 `them-frontend` vẫn mở, không gộp) và tạo nhánh `feature/devpost-sync`. Quyết định kiến trúc từ người dùng: Devpost không có webhook công khai nên dùng scheduler tự động 12 giờ (không cần Admin bấm); thêm `source`/`sourceId` + unique sparse index; map ngày kết thúc submission Devpost thành `registrationDeadline`/`startDate`/`endDate`; lấy open+upcoming tối đa 5 trang, bỏ record `invite_only`/không hợp lệ.
- Backend: `services/devpostSync.js` fetch `https://devpost.com/api/hackathons` (per_page 40, tối đa 5 trang, timeout 15s), parse 4 dạng `submission_period_dates`, strip HTML, suy ra format online/offline/hybrid, validate bằng `validateInput`/`validateDates`, upsert theo `(source, sourceId)` hoặc `sourceUrl`, giữ nguyên `archived`/ID, retry race `11000` thành update, lỗi fetch dừng trước khi ghi DB. `Hackathon` thêm `source`/`sourceId` optional + unique sparse index và được init cùng startup indexes. `server.js` khởi động scheduler sau khi listen: chạy nền lần đầu (auto populate) + lặp mỗi 12 giờ, guard chống overlap, log sanitized, dừng khi shutdown. Không thêm endpoint HTTP/UI/dependency; API create/PATCH vẫn từ chối `source`/`sourceId`.
- Dữ liệu đồng bộ tự xuất hiện ở Discovery/Admin/Calendar/Detail hiện có; Detail dùng link “Nguồn thông tin” từ `sourceUrl`. Không đổi frontend.
- Kiểm chứng: `node --test test/devpostSync.test.js test/hackathon.test.js` 11 PASS (parse/map/pagination/upsert/skip/failed/unique index/scheduler concurrency+failure). Gọi live Devpost API không ghi DB: 151 record, 139 map+validate hợp lệ, 12 `invite_only` skipped, 0 failed. Chưa chạy DB/Atlas thật, scheduler trong server thật hoặc browser/UI; chưa commit/push/deploy.
- 2026-12-21 follow-up UI/data fix: badge “Đang mở đăng ký/Đã hết hạn đăng ký” luôn nằm bên phải (flex không wrap, badge `shrink-0`, title/topic tự wrap) ở HackathonCard và HackathonDetail; description Devpost chỉ còn `Giải thưởng: ...` hoặc fallback, không lặp BTC/chủ đề/hình thức/địa điểm/ngày/URL; sync lần sau tự cập nhật record cũ theo `sourceId`.

## Checkpoint — Complete Brand Identity Integration (2026-12-21)

**BI INTEGRATION — COMPLETE BRAND IDENTITY APPLIED — FINAL VERIFICATION PENDING.** Branch `feature/brand-identity`; giữ toàn bộ local changes và master `branding/`. Scope A–K theo yêu cầu trực tiếp; mapping/file list/checklist tại [BRAND_INTEGRATION_PLAN](BRAND_INTEGRATION_PLAN.md).

- Tích hợp SVG logo/mark qua shared BrandLogo cho sidebar/mobile/auth/onboarding/verification; favicon SVG/PNG/Apple qua BASE_URL. AuthBrandPanel reuse dark logo + hero + tagline, bỏ gradient/decor cũ; mobile ưu tiên form. Thêm cue active navigation; giữ routes/drawer/hover/focus/avatar/quyền.
- Inter UI400–700 và Plus Jakarta Sans headings600–700 self-host, font-display swap, đủ glyph tiếng Việt, giữ OFL; font dẫn xuất TTF654,284 bytes vì tooling hiện có thiếu Brotli/WOFF2, không cài dependency. 101 scoped tokens mirror từ master, `.hh-brand` ở html, Tailwind4 namespace; giữ màu semantic/Calendar và input focus rules. Đồng bộ Button/Input/Card/heading qua shared CSS, bỏ override primary dư; profile cover/Discovery accent nhỏ. Full-page session Loading có mark; local loading giữ status text. Empty artwork chọn lọc Saved/Teams/MyTasks/Calendar/search; CTA/reset/error/loading branches giữ nguyên. README dùng banner tương đối.
- Static parse24 JSX/3 CSS,120 relative imports và CSS URLs resolve;10 master copies/viewBox/PNG/font axes/glyph/licenses/token consistency đạt. So sánh business/state/handler prefix của8 module với HEAD không đổi; không sửa backend/API/AuthContext/status mappings/calendar loader/aggregation/routes/dependencies. `git diff --check` hoàn thành; không tests/build/browser/Database theo yêu cầu, không xác nhận runtime/visual/accessibility PASS.
- Không blocker source; WOFF2, build/assets deployment base, font swap/overflow/responsive/keyboard/contrast/Network và runtime còn BI Final. Giữ T01–T08/Q13/Q14 và mọi Final/migration gate cũ. Không commit/push/merge/deploy; dừng trước BI Final.

## Checkpoint — Complete Brand Identity Kit (2026-12-20)

**HACKATHONHUB COMPLETE BRAND IDENTITY KIT — COMPLETED — PRODUCT INTEGRATION PENDING.** BI1–BI Final được người dùng yêu cầu thực hiện liên tục; branch `feature/brand-identity` từ `main`, giữ toàn bộ local frontend changes có sẵn.

- Tạo `branding/`: MODULAR HUB, H mark hai module/path master, logo variants, app/favicon 16–512px, KV light/dark 16:9/4:5/1:1/abstract, reusable motifs, iconography reuse, scoped CSS/JSON/Tailwind 4 reference, website/GitHub/presentation/report/social applications; board SVG/PNG/PDF và guidelines Markdown/PDF 14 trang. Tổng 74 SVG +57 PNG +2 PDF; font originals và OFL đi kèm. File map/cách dùng: [Brand Kit](../branding/README.md).
- Generator chạy thành công; SVG parse/viewBox/render, PNG decode/alpha logo, PDF 14/1 trang, JSON, glyph tiếng Việt và no-byte-duplicate checks đạt. 13 cặp contrast ≥4.5:1; bằng chứng [quality-review](../branding/quality-review.json), [manifest](../branding/asset-manifest.json). Đã xem artwork/contact sheets, board, đủ14 trang PDF qua contact sheet và trang chọn full-size; kiểm tra favicon native16/32/48. Seam kém chi tiết ở16px, silhouette H còn rõ.
- Chỉ thêm brand kit và checkpoint; không sửa/import frontend/backend/config/dependencies ứng dụng. Tooling Python cài ngoài repo. Không tests/build/browser/DB của ứng dụng vì không có tích hợp; không suy ra runtime/UI/accessibility hay hoàn thành gate cũ. `git diff --check` và kiểm tra file/link kit thực hiện trước bàn giao.
- Không blocker tạo assets. Giới hạn: RGB/chưa CMYK hoặc printer proof; SVG/PDF outline chữ, đọc/copy qua Markdown; chưa PPTX/DOCX hoặc trademark clearance. Tích hợp logo/favicon/banner/font/token cần yêu cầu riêng; giữ T01–T08 và các Final pending cũ. Không commit/push/merge/deploy; dừng sau BI Final.


## Checkpoint — Global Pagination Standardization (2026-12-20)

**GLOBAL PAGINATION STANDARDIZATION — COMPLETED — FINAL VERIFICATION PENDING.**

- Chuẩn hóa ManagementPagination trong components/AdminManagementUI.jsx: chỉ nhận page/totalPages/onPrevious/onNext/loading/disabled/label để render; full-width flex wrap/justify-between, border #E2E8F0/pt20px, Trang X / Y bên trái, shared outline Button44px/gap8px bên phải. Không fetching/filter/sort riêng, không controls thừa, không thêm CSS/dependency.
- Đồng bộ đủ5 luồng existing: Discovery và Admin Hackathons qua features/hackathons/ListResults.jsx; Saved qua pages/MyHackathons.jsx; MyTasks.jsx; AdminUsers.jsx. Xóa pagination markup riêng của public Discovery, page metadata trùng và nút Về trang đầu; trường hợp query vượt trang vẫn có đường phục hồi về1 qua Trang trước, không tự request thêm. Không tìm thấy paginated UI khác qua source search; Calendar “+N sự kiện” không là pagination nên giữ nguyên.
- Parent tính pages từ dataset/response cũ; total0 ẩn navigation, total>0 chỉ1 trang hiện1/1 và disable cả hai ở trang1 (supersede quy tắc Saved ẩn single-page trước đó). Chưa có metadata hợp lệ thì component không render. Giữ page sizes/client-vs-server/search/filter/sort/counts/API/auth/session/URL handlers và correction MyTasks/Saved; loading/stale guard truyền cho controls từ state hiện có. Không sửa card/layout ngoài pagination.
- Chỉ sửa5 source files kể trên và checkpoint; giữ local changes cũ trên feature/saved-hackathons-enhancement. Static consumer/import/contract/empty/loading/boundary review và git diff --check hoàn thành. Không tests/build/browser/Database, không xác nhận visual/runtime PASS. Cần kiểm Final:0/1/nhiều trang, query vượt trang/recovery, mutation correction, loading/error, mobile/keyboard, Network không duplicate và mọi gate cũ. Không commit/push/merge/deploy.


## Checkpoint — Saved Hackathons: bỏ disclaimer, grid 4 cột (2026-12-20)

- MyHackathons.jsx bỏ hoàn toàn disclaimer, không thay thông báo khác; giữ status/actions/link chính thức và 12 mục/trang. savedHackathons.css bỏ selector không dùng, padding/card gap/grid gap16px; giữ palette/design, grid stretch cùng hàng, flex column/footer margin-top:auto và wrap title/badges/actions.
- Container queries theo vùng nội dung thực tế: 1 cột <560px, 2 từ560px, 3 từ820px, 4 từ1080px. MainLayout hiện max-w-6xl/padding40px → content tối đa khoảng1112px, nên breakpoint4 cột khả dụng; container đo vùng còn lại sau layout/sidebar, không dựa viewport. Không sửa layout chung hoặc giới hạn chiều rộng riêng cho grid.
- Chỉ sửa hai file frontend trên và checkpoint, giữ mọi local changes. Static review + git diff --check hoàn thành; không tests/build/browser/Database, chưa xác nhận visual/runtime. Các ngưỡng/grid/disclaimer cũ trong plan được supersede bởi yêu cầu này; mọi gate SH Final và gate cũ giữ nguyên. Không commit/push/merge/deploy.


## Checkpoint — Saved Hackathons Pagination Refinement (2026-12-20)

**SH PAGINATION REFINEMENT — COMPLETED — FINAL VERIFICATION PENDING.**

- Branch `feature/saved-hackathons-enhancement`, giữ local changes. MyHackathons.jsx tái sử dụng ManagementPagination của MyTasks/Admin Discovery: client-side 12 mục/trang, mặc định1, range sau filter, navigation dưới grid, ẩn khi <=1 trang, disabled ở hai đầu. Không đổi card/CSS/context/API/DB.
- Dataset → status/search/deadline → sort → slice → render; metrics/tab counts toàn dataset. Local page state theo existing local search/filter/sort, giữ status query hiện có; đổi filter về1 ngay trước slicing. Mutation giữ trang hợp lệ hoặc clamp trang gần nhất và lưu clamp; chuyển trang không HTTP.
- Chỉ sửa MyHackathons.jsx và hai tài liệu trong lượt này. Static review pipeline/page-state/loading/error/mutation/shared-component và git diff --check hoàn thành; không tests/build/browser/DB theo yêu cầu. Runtime/mobile/keyboard/Network còn pending; checklist tại [SAVED_HACKATHONS_ENHANCEMENT_PLAN](SAVED_HACKATHONS_ENHANCEMENT_PLAN.md).
- Không blocker source được phát hiện; giữ mọi gate/giới hạn cũ, dừng trước SH Final. Không commit/push/merge/deploy.


## Checkpoint — Saved Hackathons UI Refinement (2026-12-20)

**SH UI REFINEMENT — COMPLETED — FINAL VERIFICATION PENDING.**

- Tạo đúng branch `feature/saved-hackathons-enhancement` từ branch cũ có hậu tố m, giữ toàn bộ local changes. Chỉ sửa MyHackathons.jsx, thêm savedHackathons.css và cập nhật plan/checkpoint trong lượt này; không sửa logic/context/API/DB hoặc module khác.
- Metrics nền trắng/icon màu, segmented status control, toolbar gọn/search icon, event card header + bookmark bỏ lưu có confirm, deadline block theo status/overdue và local DD/MM/YYYY · HH:mm, footer phân cấp actions. Ghi chú đăng ký một lần; feedback nhỏ ngoài document flow, có nút đóng, success tự ẩn3500ms. Reuse shared controls/SVG; không có Toast infrastructure nên không tạo global system.
- Grid theo available content width: 1/2/3 cột tại <720/720/1120px; wrap title/badges/actions, focus và disabled giữ nguyên. Chi tiết/file list/checklist tại [SAVED_HACKATHONS_ENHANCEMENT_PLAN](SAVED_HACKATHONS_ENHANCEMENT_PLAN.md).
- Static review handler/business-condition preservation, imports/styles và git diff --check hoàn thành; không tests/build/browser/Database theo yêu cầu, không xác nhận runtime/visual PASS. Topic/format vẫn thiếu trong existing API summary; dùng metadata có thật. Không blocker source được phát hiện; giữ các gate cũ, dừng trước SH Final. Không commit/push/merge/deploy.


## Checkpoint — Saved Hackathons Enhancement (2026-12-20)

**SH IMPLEMENTATION — COMPLETED — FINAL VERIFICATION PENDING.**

- Hoàn thiện MyHackathons: header, 4 metrics toàn dataset, 3 status tabs, literal search/deadline filter/deterministic sort, reset giữ tab, result count, card/status+overdue/countdown và responsive loading/refresh/error/retry/empty states. Overdue chỉ saved + valid deadline < now.
- RegistrationsContext giữ snapshot refresh, cập nhật mutation đã xác nhận và route-entry refresh, chặn response cũ bằng owner/token/session/sequence. SaveButton dùng context, không giữ local saved override. Không đổi API/schema/dependency/Archive/Team/Task; giữ compatibility/migration REG hiện có.
- Branch `feature/saved-hackathons-enhancementm`, working tree sạch trước lượt. Static review và git diff --check hoàn thành; không tests/build/browser/DB theo yêu cầu. Files/checklist tại [SAVED_HACKATHONS_ENHANCEMENT_PLAN](SAVED_HACKATHONS_ENHANCEMENT_PLAN.md).
- Giới hạn: API summary thiếu topic/format; warning/countdown theo render; runtime/UI/session races/DB còn pending SH Final. Không blocker source được phát hiện; giữ các gate cũ. Dừng trước SH Final, không commit/push/merge/deploy.


## Checkpoint — Personal Profile: bỏ tab Hoạt động (2026-12-20)

- Hoàn thành refinement theo yêu cầu, không mở Phase mới. `Profile.jsx` bỏ navigation/nội dung Activity; xóa `ProfileActivity.jsx` cùng state, pagination/fetching riêng và helper `getProfileActivity` không còn consumer. Không còn tham chiếu `/profile/me/activity` trong frontend source.
- `App.jsx` chuyển `/profile/activity` về `/profile` bằng replace; query/hash/location state cũ không được dùng chọn tab nên mở Tổng quan khi truy cập. Tab state ngoài overview/edit/privacy fallback Tổng quan. `profile.css` cân đều ba tab trên desktop, mỗi tab một hàng trên mobile.
- Giữ Tổng quan, editor, Statistics, Privacy/Public Profile (gồm showActivity), Security và Onboarding; không đổi backend Activity API/data, DB schema, API contract hoặc business logic. Test loader bỏ module đã xóa.
- Static review consumer/import/dead code và `git diff --check` đạt; `node --test src/features/profile/profile-polish.test.js` 5/5 PASS; frontend `npm.cmd run build` PASS (cảnh báo bundle >500 kB). Chưa chạy browser/Network hoặc DB; không suy ra nghiệm thu runtime từ static review. Không có blocker trong phạm vi source; gate PROFILE Final/CAL Final và các gate cũ giữ nguyên.
- Dừng sau refinement; không thêm dependency, commit/push/merge/deploy. Chờ yêu cầu mới.

## Checkpoint — Bỏ icon tick và cảnh báo trong Lịch (2026-12-20)

- Schedule.jsx bỏ tick/! khỏi compact events theo yêu cầu; giữ màu nền, accessible labels, status/overdue badges trong sự kiện ngày và các chức năng khác. Static review + git diff --check hoàn tất; không tests/build/browser/DB hoặc commit/push/merge/deploy. Dừng trước CAL Final.


## Checkpoint — Bỏ nút Quản lý đã lưu khỏi Lịch (2026-12-20)

- Schedule.jsx bỏ link Quản lý đã lưu ở header theo yêu cầu; giữ nguồn Saved Hackathons và mọi chức năng Calendar khác. Branch feature/calendar-enhancement, bảo toàn local changes.
- Static diff review + git diff --check hoàn tất; không tests/build/browser/DB hoặc commit/push/merge/deploy. Dừng trước CAL Final.


## Checkpoint — Calendar overdue & labels (2026-12-20)

- Branch feature/calendar-enhancement, bảo toàn local changes. Schedule.jsx bỏ hoàn toàn badge Đã lưu trữ từ Calendar; metadata archived vẫn phục vụ chặn public detail link, không đổi Archive Policy.
- Static trace xác nhận shared registrationStatuses đã đúng saved=Đã lưu, registered=Đã đăng ký; nhãn Đã lưu trữ trước đó đến từ Hackathon archived metadata, không phải mapping saved. Task giữ taskStatuses độc lập, không gán Registration Status.
- Existing isOverdue/eventSurface đã đúng: saved deadline<now → nền #FEE2E2 + badge Quá hạn tại Selected Day; saved future và Team-only → #F1F5F9; registered → #DCFCE7 bất kể deadline; accent Indigo cố định. Không xác nhận defect màu nền bằng static source; không đổi logic đang đúng hoặc tự suy diễn lỗi runtime. Derived overdue cập nhật khi render, không polling; dữ liệu/clock/runtime còn cần CAL Final.
- Chỉ sửa Schedule.jsx và checkpoint này; layout/filter/selected-day/fetch/session giữ nguyên. Static review + git diff --check hoàn tất; không tests/build/browser/DB hoặc commit/push/merge/deploy. Dừng trước CAL Final.

## CAL2-R — Final Calendar Visual Refinement (2026-12-20)

**CAL2-R — FINAL CALENDAR VISUAL REFINEMENT COMPLETED — FINAL VERIFICATION PENDING.** Branch feature/calendar-enhancement; bảo toàn local changes.

- Design specification hiện hành supersede màu group-background cũ: accent3px cố định Hackathon #4F46E5 / Task #D97706. Compact event nền Neutral #F1F5F9/text #475569 khi Hackathon saved chưa quá hạn hoặc Team-only; Green #DCFCE7/#166534 cho registered và Task chưa quá hạn/done; Red #FEE2E2/#B91C1C chỉ saved past hoặc Task past khác done. Deadline so sánh timestamp < Date.now tại render, không persistence/polling. Team-only không suy diễn registration.
- Month giữ24px/ellipsis/time/title/icons, tối đa3 +N/selected day/fixed grid; legend hai nhóm Phân loại (accent swatches) và Tình trạng (neutral/green/red swatches đúng màu), không status enumeration.
- Selected Day Agenda reuse chuyển timeline trắng/dividers/min64px: time column4rem, content accent+title/link+secondary Hackathon · Hạn đăng ký hoặc Công việc · team, status column wrap; mobile hai cột rồi status dưới content. Không row background theo deadline, không giới hạn events/ngày. Badge palette Calendar giữ saved/todo Slate, in_progress Blue, in_review Violet, registered/done Emerald và overdue Red bổ sung. Task không archived badge, giữ metadata/navigation restriction.
- Source chỉ Schedule.jsx; docs plan/PROGRESS. Giữ ba sources/dedup/range/paging/session/cancellation/loading/error/retry/filter/day/Today/overflow/REG/auth/navigation; selected day/filter không trong requestKey, không fetch vì đổi chúng. Không Backend/API/DB/dependency/shared Design System changes.
- Static source/classification/render diff review + git diff --check hoàn tất. Không tests/build/browser/DB/migration. Final pending: full matrix saved future/past, registered future/past, Team-only past, 4 Task statuses future/past; fixed accent vs backgrounds, badge palette, legend matches; compact3/+N, unlimited timeline/date/filter/empty/error, mobile long content/status wrap/focus/labels, no request on day/filter và các integration/pagination/session/DB/build gates hiện có.
- Remaining: visual/mobile/runtime chưa kiểm chứng, REG migration chưa chạy, offset snapshot và MyTasks gates giữ nguyên. Dừng trước CAL Final; không commit/push/merge/deploy.

## CAL2-R refinement — Compact Calendar & Selected Day (2026-12-20)

**CAL2-R — COMPACT CALENDAR & SELECTED DAY EVENTS COMPLETED — FINAL VERIFICATION PENDING.** Branch feature/calendar-enhancement; giữ toàn bộ local changes.

- Schedule.jsx: Month grid dùng EventChip24px một dòng/time/title ellipsis, Indigo/Amber, status icons với accessible full label; không team/full badge. Mỗi ô fixed h40, tối đa3 events theo filter; +N chọn ngày/scroll/focus section ngày, không nested controls.
- selectedDate mặc định hôm nay, chuyển tháng chọn ngày1, Today reset đúng hôm nay; filter giữ ngày, chọn ngày không vào requestKey nên không HTTP. Today circle riêng, selected nền #EEF2FF + Indigo inset border. Mobile native date input giới hạn tháng hiện tại thay month agenda fallback; desktop có nút chọn ngày keyboard/focus.
- Sự kiện trong ngày thay hoàn toàn month agenda: heading/ngày/count, toàn bộ sorted events từ byDay, horizontal rows reuse Agenda/StatusBadges, đủ status/team/navigation/overdue. Phân biệt empty day/no-match; loading/error vẫn return trước render data. Không cắt số events ở danh sách ngày.
- Archived Task badge root cause: shared renderer dùng archived metadata của Hackathon cha. Chỉ render badge archived cho category hackathon; giữ Task metadata/navigation/auth/archive policy, không xem archived là Task status.
- Giữ loader/date range/all-pages/session/cancellation/three sources/dedup/filter/REG/overdue. Source chỉ Schedule.jsx, docs plan/PROGRESS; không Backend/DB/API/dependencies changes. Static source/diff review + git diff --check; không tests/build/browser/DB/migration.
- Final checklist bổ sung: 0/1/3/4/nhiều events/cùng giờ/long title, N theo từng filter; day selection/today/month boundaries/filter persistence/no HTTP; +N scroll/focus/keyboard và không nested links; mobile date input chọn mọi ngày trong tháng + full list; archived Task không badge ở cả hai view; empty/no-match/loading/error và fixed grid height thực tế. Thay checklist month agenda bằng selected-day list; các integration/build/session/DB gates cũ vẫn pending.
- Remaining: runtime/mobile/focus/visual chưa xác minh; offset pagination limitation, REG migration và MyTasks gates giữ nguyên. Dừng trước CAL Final, không commit/push/merge/deploy.

## CAL2-R — 2026-12-20

**CAL2-R — CALENDAR REFINEMENT COMPLETED — FINAL VERIFICATION PENDING.** Branch feature/calendar-enhancement; local changes giữ nguyên.

- Approved scope thay Calendar scope cũ: chỉ registration_deadline/task_deadline, hai nhóm Hackathon/Công việc, ba filters, hai Registration statuses và bốn Task statuses. Bỏ start/end khỏi aggregation/rendering Calendar, giữ Schema/Team DTO và ba data sources. Team-only không có Registration status/badge.
- Schedule reuse EventChip/Agenda/StatusBadges: Indigo Hackathon, Amber Task, viền trái3px; badge palette riêng Calendar saved/todo Slate, in_progress Blue, in_review Violet, registered/done Emerald. Legend chỉ deadline/Task/overdue trước Month View, timezone note cuối. Task team context có cả Month/Agenda.
- Overdue derived tại render: Hackathon chỉ saved và deadline quá khứ; Team-only/registered không suy diễn overdue. Task past deadline và khác done. Red badge bổ sung, giữ nền theo nhóm. Không polling/persistence.
- Giữ layout/month navigation/mobile agenda, frontend filter không request và giữ qua tháng, count/no-match, links public non-archived và Task Board/MyTasks, loading/error/retry/session/cancellation/all-pages/range/dedup. Không Task workflow/DB/API/shared Design System change.
- Source chỉ Schedule.jsx/calendar.js; docs plan/PROGRESS. Static review + git diff --check hoàn tất, không tests/build/browser/DB/migration. Final cần cập nhật expectations test Calendar cũ (còn start/end), xác minh hai loại/key/dedup/Team-only/status/overdue palettes/legend/order/filter Network/long titles/keyboard/mobile, cùng các paging/session/realDB/build gates CAL Final. Các yêu cầu start/end/bốn màu trong checklist lịch sử bị supersede bởi scope này.
- Remaining: offset snapshot limitation, REG migration chưa chạy, runtime/UI/DB/build pending; gate MyTasks cũ giữ nguyên. Dừng trước CAL Final, không commit/push/merge/deploy.

## REG — Registration Status Simplification (2026-12-20)

**REG — REGISTRATION STATUS SIMPLIFICATION COMPLETED — MIGRATION AND RUNTIME VERIFICATION PENDING.** Branch feature/calendar-enhancement, HEAD85a575c; bảo toàn CAL0–CAL2/local changes.

- Schema/validation chỉ saved/registered; shared read compatibility preparing→saved tại Registration/Schedule/Profile DTO. UI shared mapping hai trạng thái Slate/Emerald; bỏ preparing option/filter/badge/legend. Discovery/Detail shared SaveButton, Statistics counts/Dashboard logic đã tương thích, không đổi Task Workflow/auth/membership/archive.
- Migration manual idempotent có dry-run/explicit target+confirm/count/report, không startup hook. Quy trình và compatibility tại [DATABASE](DATABASE.md#reg--registration-status-simplification-2026-12-20). Chưa chạy DB/migration/tests/build/browser.
- Cập nhật test expectations/harness (chưa chạy), static source/consumer review + git diff --check hoàn tất. Chưa biết số legacy records; old writers/concurrent data/runtime/UI còn pending. CAL Final checklist giữ nguyên, dừng trước CAL2-R; không commit/push/merge/deploy.

## CAL2 — 2026-12-20

**CAL2 — CALENDAR UI INTEGRATION COMPLETED — FINAL VERIFICATION PENDING.**

- Schedule.jsx reuse EventChip/Agenda/Button và shared taskStatusMeta: Amber registration, Indigo start, Slate end, Emerald Task; legend/labels/status/archived và Quá hạn chỉ với Task chưa done. Done vẫn hiển thị. Overdue dùng local clock tại render, không polling.
- Filter all/hackathon/task chỉ lọc dataset client, không nằm trong requestKey/effect dependencies; giữ khi đổi tháng. Grid/agenda/count dùng cùng filtered events; phân biệt tháng rỗng với không phù hợp filter. Giữ month controls khi rỗng.
- Public Hackathon href giữ nguyên, archived không public detail; Board đội link từ current Team context, Task dùng Board/MyTasks href CAL1. Giữ fetching/error/retry/session guards và cancellation. Titles wrap anywhere, filters wrap/native buttons aria-pressed/focus, mobile agenda giữ nguyên.
- Chỉ source Schedule.jsx và docs plan/PROGRESS trong CAL2. Static review + git diff --check hoàn tất; không tests/build/browser/DB, không API/dependency/workflow changes. Không commit/push/merge/deploy. Dừng trước CAL Final.
- Final bổ sung: Network xác nhận filter không request và giữ filter qua month; bốn màu/legend/labels đồng nhất grid-agenda; 4 task statuses/done-past không overdue/active-past overdue; archived Board vs public detail; empty/no-match/error; keyboard/focus/mobile/long unbroken titles. Các checklist API/realDB/pagination/race/build CAL Final hiện có vẫn bắt buộc; offset limitation và MyTasks merge gate giữ nguyên.


## Checkpoint hiện tại — CAL1 Calendar Data Integration (2026-12-20)

- **CAL1 — CALENDAR DATA INTEGRATION COMPLETED — RUNTIME VERIFICATION PENDING.** Branch mới feature/calendar-enhancement từ HEAD `85a575c682883537900f2c85fa0168882185607f`; MyTasks API/client/page đã có trong baseline, giữ local docs/deletions, không reset/stash/merge.
- CAL-B01 RESOLVED (source): Team batch Hackathon projection thêm optional endDate theo phê duyệt; không N+1/schema/index/auth/detail/archive policy changes. Thiếu ngày bỏ event.
- Schedule/calendar.js + loader mới loadCalendar.js tích hợp saved/current Teams/all pages MyTasks local month range; Map dedup/context/status, session/token/abort/sequence/key guards, bounded rescan/error/retry. Không publish partial/stale batch, không đổi MyTasks workflow.
- [CALENDAR_ENHANCEMENT_PLAN](CALENDAR_ENHANCEMENT_PLAN.md) checklist CAL1 và API_SPEC cập nhật. Static source/contract/diff + git diff --check hoàn tất; không tests/build/browser/Database, runtime pending CAL Final. Offset snapshot limitation, MyTasks manual merge gate và gate cũ giữ nguyên.
- Dừng trước CAL2 filters/màu/legend/context links/copy-count/responsive. Không commit/push/merge/deploy.


## Checkpoint hiện tại — CAL0 Lightweight Calendar Review (2026-12-20)

- **CAL0 — LIGHTWEIGHT CALENDAR REVIEW COMPLETED.** Branch `feature/mytasks-enhancement`, HEAD `85a575c682883537900f2c85fa0168882185607f`; giữ thay đổi docs MyTasks/PROGRESS và bốn artifacts đã xóa trước lượt, không fetch remote.
- Tạo [CALENDAR_ENHANCEMENT_PLAN](CALENDAR_ENHANCEMENT_PLAN.md): targeted KEEP/FIX/ADD, saved/current Teams/MyTasks sources, normalization/dedup, local month range + all-pages/session guards, navigation/archive, files/checklists CAL1–CAL2/Final.
- **CAL-B01 OPEN:** Team summary thiếu endDate; public detail không đọc archived, nên chưa đủ ba mốc cho Team-only archived. Cần chọn bổ sung field existing Team DTO hoặc chấp nhận available-milestone limitation trước phần phụ thuộc; chưa đổi contract/backend.
- Chỉ static source/contract và Git review, chỉ sửa hai tài liệu Calendar/PROGRESS. Không tests/build/browser/Database hoặc application source changes; MyTasks manual merge gate và T01–T08/Q13/Q14/pending cũ giữ nguyên, không báo runtime PASS.
- Dừng trước CAL1; chỉ tiếp tục khi có yêu cầu rõ ràng. Không commit/push/merge/deploy.

## Checkpoint hiện tại — Dọn artifacts kiểm thử MyTasks

- Theo yêu cầu người dùng, xóa docs/MYTASKS_FINAL_A_RESULTS.json, MYTASKS_FINAL_A1_RESULTS.json, MYTASKS_FINAL_A1_RERUN_RESULTS.json và MYTASKS_FINAL_VERIFICATION.md. Những tên file này trong checkpoint lịch sử là tham chiếu lịch sử, artifacts đã được xóa.
- Giữ MYTASKS_ENHANCEMENT_PLAN.md là kế hoạch dự án, giữ test harness là mã kiểm thử có thể tái sử dụng và toàn bộ application source. Gỡ link Markdown tới report đã xóa trong plan.
- Read-only connection xác nhận hackathonhub_mytasks_test, users/teams/hackathons/tasks đều0 records. Không còn fixtures cần xóa, không drop database hoặc tác động dữ liệu khác. Trạng thái merge gate trước vẫn manual verification required, việc dọn artifacts không đóng gate.


## Checkpoint hiện tại — Minimum Merge Gate Closure (2026-12-20)

- MINIMUM MERGE GATE — MANUAL VERIFICATION REQUIRED. Branch feature/mytasks-enhancement HEAD0255ac9, tracked/untracked intended changes vẫn còn. Previous81 PASS và MG01/02/05/09/10 PASS giữ evidence cũ, không rerun.
- Một lần recheck browser host vẫn unavailable/browsers=[], chưa Console/Network/control delayed-response instrumentation. Theo request không thử nhiều alternatives. MG03/MG07 BLOCKED, MG04/MG06/MG08 NOT RUN đầy đủ, subset trước giữ nguyên, chưa race PASS.
- MYTASKS_FINAL_VERIFICATION thêm bảng cumulative10 gates + manual steps/expected cho Console/Network, delayed read/mutation A→B, history/error/retry, filtered return/archived workspace, Board CRUD/reassign/reject/reopen. Chưa application defect/fix/source change.
- Fresh read-only DB readback xác nhận hackathonhub_mytasks_test users/teams/hackathons/tasks0. Không fixtures/writes/server setup mới, chỉ report/checkpoint thay đổi. git diff --check hoàn tất, không build/test rerun hoặc commit/push/merge/deploy. Dừng chờ manual evidence hoặc browser instrumentation khả dụng.


## Checkpoint hiện tại — Minimum Merge Gate (2026-12-20)

- MINIMUM MERGE GATE — PARTIAL — NOT YET MERGE READY. feature/mytasks-enhancement HEAD0255ac9; fetch origin completed, origin/main sameHEAD, ahead/behind0/0, merge-tree clean. Local MT0–MT7/Final evidence preserved.
- MG01 startup real test DB/health200/missing mandatory env rejection PASS, MG02 production build PASS with JS520.64kB chunk warning. MG05 UI todo→in_progress→in_review→approve done + MyTasks1/23 progress4% PASS. MG09 compatibility/MG10 hygiene PASS.
- Native Edge UI login/summary/detail/tabs/search/reset/page/filter/sort/basic nav and A→B empty state observed. MG03/MG07 BLOCKED remaining Console/Network/delayed session evidence because browser access host unavailable; MG04/MG06/MG08 NOT RUN as full gates, partial subcase evidence + manual checklist at MYTASKS_FINAL_VERIFICATION.
- Dedicated hackathonhub_mytasks_test confirmed before writes, unique run fixtures cleaned by IDs, readback4 collections0; test tab/5017+5177 processes closed, existing5173 server preserved. No app defect confirmed/source fix or suite rerun. git diff --check clean, no secrets/artifacts identified by targeted hygiene scan.
- Only report/checkpoint changed. render.yaml main autoDeployTrigger off, actual backend/frontend hosting auto-deploy UNKNOWN. Remaining gates require completion before merge-ready conclusion, no commit/push/merge/deploy.


## Checkpoint hiện tại — MT Final.A.1 (2026-12-20)

- MT FINAL.A.1 — REMAINING BACKEND VERIFICATION PASSED — READY FOR FINAL.B. feature/mytasks-enhancement HEAD0255ac9, giữ local changes.
- 35 unique HTTP+realDB PASS mới (A12/B4/C19),0 final FAIL/BLOCKED/NOT RUN trong scope A.1. Previous46 PASS không rerun, cumulative81 PASS (80 HTTP+DB,1 validator). First attempt34/35 rồi targeted B04 PASS, harness optional reviewedAt null/omitted assertion corrected, no application defect/source changes.
- Shared check-mytasks runner thêm stage/single-case modes, supplemental verify-mytasks-remaining.js, evidence A1_RESULTS/A1_RERUN_RESULTS. Original Final.A evidence giữ nguyên. Dedicated hackathonhub_mytasks_test asserted before writes, owned-ID cleanup4 models và independent readback users/teams/hackathons/tasks đều0, không persistent env/email/secrets/production writes.
- Report MYTASKS_FINAL_VERIFICATION và plan ghi expected/actual/evidence/cleanup/deferrals. G03 full authorization/cross-user/cross-team/session/security matrix pending Final.C, G05 startup/config/build/release pending Final.D, đều NOT RUN. Git diff --check hoàn tất. Dừng trước Final.B, chưa overall VERIFIED/commit/push/merge/deploy.


## Checkpoint hiện tại — MT Final.A (2026-12-20)

- MT FINAL.A — PARTIAL VERIFICATION — REMAINING GATES DOCUMENTED. feature/mytasks-enhancement HEAD0255ac9, giữ local MT0–MT7.
- 45 real HTTP+DB cases PASS,1 existing validator unit PASS,0 FAIL/BLOCKED,5 mandatory NOT RUN gate groups G01–G05. Evidence/expected/actual/status tại MYTASKS_FINAL_VERIFICATION.md và MYTASKS_FINAL_A_RESULTS.json, runner backend/scripts/check-mytasks.js.
- Dedicated database hackathonhub_mytasks_test xác nhận trước writes, initial0 collections. Owned-ID cleanup sau mỗi lượt, independent readback users/teams/hackathons/tasks đều0. Không persistent env/email/production data/deploy. No app defect confirmed,3 initial harness failures corrected; rerun43/43 rồi expanded assertions45/45 PASS.
- Remaining Final.A gates gồm review limits/full legacy/full authorization matrix/extra Calendar validation/bootstrap readiness. Final.B–D chưa chạy, chưa overall VERIFIED. Git diff --check hoàn tất, không commit/push/merge/deploy.


## Checkpoint hiện tại — MT7 UI/UX Polish (2026-12-20)

- MT7 — UI/UX POLISH, RESPONSIVE & ACCESSIBILITY IMPLEMENTED — FINAL VERIFICATION PENDING. Branch feature/mytasks-enhancement, HEAD0255ac9, giữ local MT0–MT6.
- MyTasks max-width1440/min-w-0, scoped myTasks.css cho44px text controls/disabled/main-border invalid-focus dashed/forced-colors; không global focus reset. PersonalTaskItem/detail wrap-anywhere, Board link wrap, dialog flex header/footer + independently scrolling body/title, close không co, bỏ duplicate footer Close. Result count giảm stale/loading live announcements.
- Files lượt MT7 chỉ MyTasks.jsx/PersonalTaskItem.jsx/myTasks.css mới/plan/checkpoint. Giữ lifecycle/URL/debounce/guards/mutations/summary/navigation MT1–MT6, không Backend/API/DB/dependency changes.
- AC01–20 static assessment và consolidated MT1–MT7 checklist7 nhóm tại MYTASKS_ENHANCEMENT_PLAN. Static source/diff/git diff --check hoàn tất. Không tests/build/browser/DB, runtime/responsive/a11y/contrast/WCAG chưa PASS. Chưa blocker đã biết.
- Dừng trước MT Final. Execution cần yêu cầu riêng, các gate/pending cũ tiếp tục theo checkpoint tương ứng. Không commit/push/merge/deploy.


## Checkpoint hiện tại — MT6 Cross-module Integration (2026-12-20)

- MT6 — CROSS-MODULE INTEGRATION IMPLEMENTED — FINAL VERIFICATION PENDING. Branch feature/mytasks-enhancement, HEAD `0255ac9`, bảo toàn local MT0–MT5.
- MyTasks committed status/q/teamId/deadline/sort/page từ URL canonical, safe enums/ID/page/duplicates/defaults, raw input draft debounce300ms replace, filters/page history push, POP restore, reset giữ status. Helper myTasksNavigation dùng chung parse/build và validated return target exact /my-tasks.
- Card/dialog context liên kết Team Detail/Board và Hackathon khi archived=false, archived/missing chỉ text. Team/Hackathon destination back Công việc theo validated location state, Team view switches giữ context, direct entry giữ fallback cũ. MyTasks remount/explicit fetch phản ánh supported changes/items+summary+teams+asOf/page correction, giữ session/request/mutation/dialog protections.
- Profile Dashboard counts/completion và Activity task scope/mappings đã consistent theo static source, không thay API/privacy. Calendar range/paging reuse được ghi tại plan, không sửa Schedule. Không Backend/API/DB/schema/index changes.
- Files MT6 chỉ MyTasks/PersonalTaskItem/TeamDetail/HackathonDetail, helper mới myTasksNavigation, plan/checkpoint. AC01–19/Final cases/limitations tại plan MT6. Static source/diff/contract + git diff --check hoàn tất, không test/build/browser/DB/runtime PASS.
- Limitations snapshot/offset pagination/concurrent resource availability còn pending Final. Chưa blocker đã biết, dừng trước MT7. Không commit/push/merge/deploy, các gate/pending cũ tiếp tục theo checkpoint tương ứng.


## Checkpoint hiện tại — MT5 Search, Filter & Sorting (2026-12-20)

- MT5 — SEARCH, FILTER & SORTING IMPLEMENTED — FINAL VERIFICATION PENDING. Branch feature/mytasks-enhancement, HEAD `0255ac9`, giữ local MT0–MT4.
- Giữ literal3-field search/exact status+team/backend membership/summary/pagination. MyTasks thêm effective-query debounce300ms, cancel timer khi reset/unmount, reset page cùng effective query. Toolbar Deadline All/overdue/due_soon/none và Sort priority/due_asc/due_desc/updated_desc, reset giữ status tab và xóa filters phụ về defaults.
- PersonalTasks query/controller mở rộng deadline enum + priority default, giữ overdue legacy/range. Conflicting deadline+overdue hoặc none+range400, còn lại intersect. Due Soon inclusive [asOf,asOf+72h], overdue <asOf, done loại cả hai. Sort computed keys trước pagination/projection, missing-last cho date sorts, missing/done updatedAt giảm trong priority, _id tie-break. Không schema/index/DTO changes.
- PersonalTaskItem/dialog dùng chung deadlineKind theo response asOf, Red/Amber/neutral text, không giả dueDate, không polling. Limitation snapshot đến lần refresh, malformed legacy date cần Final real DB cases. Giữ mutations/guards/dialog lifecycle MT1–MT4.
- Chỉ sửa2 backend personal-read files, MyTasks/PersonalTaskItem, API_SPEC/plan/checkpoint. AC01–22 và Final cases tại plan mục MT5. Static source/diff/contract + git diff --check hoàn tất, chưa test/build/browser/DB/runtime PASS/performance measurement.
- Chưa blocker đã biết, dừng trước MT6. Không commit/push/merge/deploy, các gate/pending cũ tiếp tục theo checkpoint tương ứng.


## Checkpoint hiện tại — MT4 Task List & Contextual Actions (2026-12-20)

- MT4 — TASK LIST & CONTEXTUAL ACTIONS IMPLEMENTED — FINAL VERIFICATION PENDING. Branch feature/mytasks-enhancement, HEAD `0255ac9`, bảo toàn local MT0–MT3.
- MyTasks dùng PersonalTaskItem mới, horizontal cards desktop/stack mobile, Task Status shared, Team/Hackathon/archived context, description/feedback preview2 dòng, valid deadline local/overdue text, assignee actions và Board links. Giữ updateStatus/session/request/refetch/pagination/MT3 IA.
- Read-only PersonalTaskDetail dùng DTO hiện có, full content/valid review metadata, native dialog theo existing HackathonEditor pattern, focus/Escape/restore/scroll lock/background inert. Chỉ lưu detailId, derive current result, đóng/clear khi refresh/query/mutation/task scope/session đổi, Board link chỉ DTO teamId hợp lệ và current data.
- Files MT4 chỉ MyTasks.jsx, features/tasks/PersonalTaskItem.jsx mới, MYTASKS_ENHANCEMENT_PLAN và checkpoint. Static source/diff/contract review và git diff --check hoàn tất. Không test/build/browser/DB, runtime/responsive/a11y chưa PASS, không sửa Backend/API/Database.
- AC01–17/Final cases tại plan mục MT4, pending dialog keyboard/focus/StrictMode/long content/mobile, stale/session removal và MT1–MT3 regression. Chưa blocker/DTO limitation đã biết, dừng trước MT5. Không commit/push/merge/deploy, các gate/pending cũ tiếp tục theo checkpoint tương ứng.


## Checkpoint hiện tại — MT3 Information Architecture (2026-12-20)

- MT3 — INFORMATION ARCHITECTURE & UI LAYOUT IMPLEMENTED — FINAL VERIFICATION PENDING. Branch feature/mytasks-enhancement, HEAD `0255ac9`, giữ toàn bộ local MT0–MT2.
- MyTasks.jsx tổ chức Header Công việc → 5 server-summary cards → accessible Personal Progress → status tabs → existing toolbar → filtered result count → existing Task List → shared pagination. White cards grid2/md3/xl5, colors/labels từ shared taskStatus, invalid/missing summary có retry thay zero giả. Status URL đơn nguồn, active Indigo, roving tabs với Arrow/Home/End/native keys. Reset chỉ xóa filters phụ và page, giữ tab.
- Task Item và request/mutation lifecycle MT2 được so sánh giữ nguyên block source khi chỉnh layout. Giữ actions/review feedback/Board links/session guards/cancel/refetch/page correction. Backend/API/DB và global styles không có sửa đổi lượt MT3.
- Chỉ sửa frontend/src/pages/MyTasks.jsx, MYTASKS_ENHANCEMENT_PLAN và checkpoint này. Static source/diff review, git diff --check hoàn tất. Test/build/browser/DB chưa chạy, runtime/responsive/accessibility thực tế pending Final.
- Final cases/AC01–15 tại MYTASKS_ENHANCEMENT_PLAN mục MT3. Chưa blocker đã biết, dừng trước MT4. Không commit/push/merge/deploy, các gate/pending cũ tiếp tục theo checkpoint tương ứng.


## Checkpoint hiện tại — MT2 Personal Tasks API (2026-12-20)

- MT2 — PERSONAL TASKS API & DATA FETCHING IMPLEMENTED — FINAL VERIFICATION PENDING. Branch mới feature/mytasks-enhancement từ main HEAD `0255ac9`, giữ toàn bộ local MT0/MT1. Không commit/push/merge/deploy.
- Thêm personalTasks router/controller + personalTaskQuery, mount app.js, GET /api/my-tasks auth/onboarding/no-store/current-assignee+membership, allowlist query/DTO. Batch Team/Hackathon context, Task aggregation summary/count/items, filters/sort trước pagination20/max50, range dueFrom inclusive/dueTo exclusive. Archived workspace giữ context. Không schema/index changes.
- MyTasks dùng api/myTasks.js thay fan-out, server summary/progress/counts và shared pagination, giữ layout/mutations/Board links MT1. Session remount/token+sessionId/abort/request sequence/latest key guards, duplicate mutation ref, success refetch items/summary/page và clamp page. Initial error không hiện empty, refresh stale/error có nhãn và khóa actions. teamsApi.status thêm optional signal tương thích callers cũ.
- API_SPEC/DATABASE/MYTASKS_ENHANCEMENT_PLAN ghi actual contract/index candidates/AC01–16/Final cases. Static source/diff/contract và git diff --check hoàn tất, execution test/build/browser/DB chưa chạy theo scope. Chưa measured performance, actual indexes/explain chưa kiểm.
- Dừng trước MT3. Final pending session deferred responses, scope/DTO/query/range/paging/summary, mutation page invalidation/empty/error states, archived/missing refs, real DB và MT1 regression, build/startup/request count/payload. Các gate/pending trước đó giữ theo checkpoint tương ứng.


## Checkpoint hiện tại — MT1 Task Workflow (2026-12-20)

- MT1 — TASK WORKFLOW CORRECTNESS IMPLEMENTED — FINAL VERIFICATION PENDING. Actual branch main, HEAD `0255ac9`, giữ branch và hai docs changes MT0 đã có. Chưa commit/push/merge/deploy.
- Backend task controller/validator + taskWorkflow helper chặn create/edit/status bypass, chỉ assignee nhận việc/gửi duyệt, Leader approve/reject (reject→in_progress), reassign khác người reset todo/metadata, done cần reopen trước. Giữ transaction touch/retry và current membership. MT1-B01 RESOLVED, user duyệt POST /api/teams/:id/tasks/:taskId/reopen body {}, Leader-only done→in_progress/reset metadata, đã triển khai router/controller/client/Board action.
- MyTasks/TeamDetail/Board/ProfileActivity/PublicProfile dùng taskStatus shared labels/colors; feedback reject/resubmit ghi rõ lần duyệt trước, editor bỏ status, reassign có xác nhận reset, MyTasks dùng ref khóa duplicate và response Task authoritative. Schema/index/migration/legacy records giữ nguyên, đọc legacy done/rejected todo, không backfill.
- API_SPEC/DATABASE/MYTASKS_ENHANCEMENT_PLAN ghi transitions/permissions/metadata/errors/compatibility/AC01–12 và Final cases. Static source/diff/contract review và git diff --check hoàn tất. Runtime/test/build/browser/DB chưa chạy theo scope MT1, mọi runtime acceptance pending.
- Dừng trước MT2, không còn blocker MT1 đã biết. Final cần permissions/cross-team/transition matrix, comment boundaries, legacy/reassign/reopen/concurrency rollback/metadata và UI regressions. Các gate/pending acceptance trước đó tiếp tục theo checkpoint cũ.


## Checkpoint hiện tại — MT0 MyTasks Review (2026-12-20)

- MT0 — MYTASKS REVIEW & ENHANCEMENT PLAN COMPLETED — AWAITING IMPLEMENTATION APPROVAL. Local main, HEAD `0255ac9`, working tree sạch đầu lượt.
- Tạo [MYTASKS_ENHANCEMENT_PLAN](MYTASKS_ENHANCEMENT_PLAN.md) đủ 13 sections, assessment source, mapping chín findings R0/R1/R2, checklist MT0–MT7/Final, workflow/API/UI proposals và sáu MT decisions chờ duyệt. Giữ features đã có, gate T01–T08/Q13/Q14 và các pending acceptance cũ.
- MT0-01 reject hiện về todo khác target in_progress; MT0-02 mutation thiếu session-generation guard/ref lock; MT0-03 sort/search gaps; MT0-04 list/detail/filter additions. R0-01 còn create/edit/status bypass review. API mới, metadata reset/reopen/reassign và boundary Due Soon cần duyệt trước code.
- Kiểm tra source/contract/diff/relative evidence links, chỉ docs. Runtime chưa kiểm chứng, không test/build/browser/DB. Dừng trước MT1, bước tiếp theo là chọn MT-D01–06 và yêu cầu phase cụ thể theo plan.

## Checkpoint hiện tại — Phase R3 Refinement Roadmap (2026-12-20)

- PHASE R3 — CONSOLIDATED PRODUCT REFINEMENT ROADMAP COMPLETED — AWAITING PRODUCT DECISIONS AND IMPLEMENTATION APPROVAL. Local `main`, HEAD `1647431`; giữ local review/checkpoint R0–R2.
- Tạo [PRODUCT_REFINEMENT_PLAN](PRODUCT_REFINEMENT_PLAN.md) đủ14 sections, map23 findings vào14 WP + WP15 optional, giữ original IDs/priority/effort/evidence/limitations. Có12 PD chưa duyệt, proposal architecture/integration/dependencies/API-DB impact/scope/approval checklist và P0–P5 + Final.
- Đề xuất đưa WP09/accessibility, WP12-A/bootstrap và WP14-A/current docs lên P0, WP08/context ở P1; lifecycle/Calendar/API mới cần quyết định riêng. Static gates implementation và execution tập trung Final theo yêu cầu R3; phase IDs khác severity và kế hoạch gốc, từng phase cần yêu cầu rõ ràng.
- PROJECT_REVIEW chỉ append completion summary/link roadmap, đã xác minh hash prefix bảo toàn R0–R2. Kiểm tra đủ mapping23/PD12/WP15/sections14, relative evidence paths và Git whitespace. Chỉ docs; không application/config/dependency/API/schema changes, không test/build/browser/DB/email/production/commit/push/merge/deploy.
- Các gate T01–T08/Q13/Q14/Auth/Profile/Admin/Navigation/proxy chưa đóng. Dừng chờ product decisions/scope/implementation approval, chưa bắt đầu implementation.


## Checkpoint hiện tại — Phase R2 Technical Review (2026-12-20)

- PHASE R2 — ARCHITECTURE, CODE QUALITY, SECURITY & PERFORMANCE REVIEW COMPLETED — AWAITING REVIEW. Static review local `main`, HEAD `1647431`; giữ PROJECT_REVIEW untracked và PROGRESS modified từ R0/R1.
- Bổ sung13 mục R2 vào [PROJECT_REVIEW](PROJECT_REVIEW.md) sau nội dung R0/R1. Đối chiếu architecture/API/database/deployment docs với routes/guards/context/controllers/models/validators/security/config và hot paths liên quan.
- 8 findings mới: R2-01 P1 Registration save response thiếu session guard, R2-03 P1 Render blueprint thiếu AUTH_RATE_KEY_SECRET bắt buộc. P2 R2-02 concurrent Hackathon dates, R2-04 fan-out/N+1, R2-05 query/index/readiness, R2-06 contract drift, R2-08 socket quota sau proxy. P3 R2-07 skeleton/unused page. Phân biệt source gaps và conditional risks, chưa tái hiện races hoặc xác minh actual deployed config/indexes.
- Giữ strengths backend scope/DTO/validation, Team transaction, Profile/security CAS và Auth client guards. Tham chiếu R0/R1 khi trùng. Chỉ docs review/checkpoint; không sửa application/API/schema/dependency, không chạy test/build/browser/DB/email/production, không đọc secret/generated artifacts, không commit/push/merge/deploy.
- Kiểm tra evidence paths, đủ13 R2 sections và Git whitespace. Các gate Auth/Profile/Navigation/manual/DB/proxy/Q13/Q14/T08 trước đó còn theo PROGRESS. Dừng chờ review/phê duyệt trước R3, chưa triển khai recommendation.


## Checkpoint hiện tại — Phase R1 UI/UX Review (2026-12-20)

- PHASE R1 — UI/UX, INFORMATION ARCHITECTURE & USER JOURNEY REVIEW COMPLETED — AWAITING REVIEW. Static source review trên local `main`, HEAD `1647431`; đầu lượt có PROJECT_REVIEW untracked và PROGRESS modified từ R0.
- Bổ sung 12 mục R1 vào [PROJECT_REVIEW](PROJECT_REVIEW.md), giữ nguyên bytes phần R0 đã có. Reviewed core Hackathon/Workspace, Auth/recovery/onboarding, User/Public/Admin Profile, Security và Admin Dashboard/management, shared controls/layout/navigation.
- 6 findings mới: R1-01 P1 mobile drawer thiếu focus/background management; R1-02 P2 Profile thiếu in_review label; R1-03 P2 Public Profile back mất context đội/board; R1-04 P2 Detail/Board lặp task UI; R1-05 P2 invalid field focus indicator; R1-06 P3 Discovery state/pagination UI chưa thống nhất. Tham chiếu R0-03/04/07/08/09, chưa triển khai proposal nào.
- Strengths gồm theme/components, role actions, labels/status bằng chữ, agenda mobile, dialog native và tables có named scroll region. Schedule có chú thích giờ địa phương ở source hiện tại. Responsive/contrast/computed focus/touch/screen-reader đều MANUAL VERIFICATION REQUIRED.
- Chỉ đọc source/docs cần thiết, kiểm tra evidence paths, đủ12 R1 sections và Git whitespace. Không chạy test/build/app/browser/DB, không thay source/API/schema/dependency, không commit/push/merge/deploy. Các gate và manual acceptance trước đó giữ theo checkpoint tương ứng. Dừng chờ review/phê duyệt trước R2.


## Checkpoint hiện tại — Phase R0 Product Review (2026-12-20)

- PHASE R0 — PRODUCT, BUSINESS LOGIC & FEATURE INTEGRATION REVIEW COMPLETED — AWAITING REVIEW. Static review trên local `main`, HEAD `1647431`, working tree ban đầu sạch; không fetch remote.
- Tạo [PROJECT_REVIEW](PROJECT_REVIEW.md) đủ 15 mục, feature inventory, 10 integration relationships, BS01–BS15 và 9 findings có evidence/impact/priority/effort/dependencies. Reviewed Hackathon/Tracking/Team/Task/Schedule và supporting Auth/Profile/Admin theo source hiện tại.
- P1 R0-01: Leader edit/status có đường đưa Task sang done thiếu review metadata/comment. P1 R0-02 kế thừa ADM-C2-P01: public profile policy áp dụng Admin nhưng thiếu owner privacy UI. P2 gồm context tạo đội/login, phạm vi Schedule, offboarding, MyTasks error states và snapshot freshness. R0-08 là CTA Discovery lặp P3. Đề xuất thiết kế được đánh dấu, chưa đổi hợp đồng.
- Chỉ đọc source/docs/config liên quan, kiểm tra đường dẫn và Git diff whitespace. Không chạy app/test/build/browser, không kết nối/ghi DB, không sửa application/dependency/schema/API, không commit/push/merge/deploy. Không có runtime/E2E PASS mới; các gate/manual acceptance/Q13/Q14 trước đó giữ nguyên.
- Files chỉ `docs/PROJECT_REVIEW.md` mới và checkpoint này. Dừng chờ review/phê duyệt; chưa mở R1 hoặc triển khai recommendation.


## Checkpoint - User Navigation Refinement (2026-12-20)

- USER NAVIGATION REFINEMENT - MANUAL VERIFICATION PENDING. NAV01-05 implemented on `feature/user-navigation-refinement`, branched from synchronized main `c7170ef`; initial working tree clean. No commit/push/merge/deploy performed (main fast-forward only).
- Navbar desktop/mobile share HACKATHON: Discovery, Saved; WORKSPACE: Teams, Tasks, Schedule. Existing URLs/icons/rail width/design preserved; group headings, 24px group gap/4px item gap, user redundant titles removed. Admin items/styles retained; role-aware logo destinations in all variants.
- App.jsx legacy protected/onboarding-gated `/dashboard` replace-redirects `/`; AuthForm user fallback `/`, Admin `/admin/dashboard`; safeAuthTarget/onboarding fallback `/`, intended safe deep links preserved. MyHackathons/MyTasks back links go to Discovery. Deleted only pages/Dashboard.jsx (including its local cards/icons); getDashboard API client, usePersonalData, ProfileStatistics, AdminDashboard/AdminStatistics and all backend APIs retained. Existing Saved/Tasks/Teams/Schedule/Profile cover shortcuts, deadlines and completion statistics; no schema/data/dependency/backend changes.
- Files: Navbar/App/AuthForm/authValidation/onboarding/MyHackathons/MyTasks; Dashboard deletion; navigation.test.js new; authValidation/profile-g/productIntegration tests updated (obsolete Dashboard test removed); ARCHITECTURE routing note and this checkpoint.
- Targeted Node tests: 25 distinct tests PASS (authValidation 2, profile-g 7, productIntegration 12, navigation 4); navigation rerun after Admin title preservation PASS. Navigation tests include real React Router SSR desktop/open drawer, ordering, active routes, role logos, safe helper runtime; route/guard/auth wiring checks are source contracts, not browser runtime. Initial navigation assertions mistakenly counted logo links; corrected selectors to count navigation items. Existing Vite HMR port warning during concurrent existing tests did not prevent 21/21 PASS.
- Production build executed once PASS (156 modules); existing bundle-size warning remains at 501.31kB. git diff --check PASS. Browser inventory: browser access host unavailable (native apps available, no browser surface); no interactive browser checks claimed. DB verification unnecessary: no backend/data logic changed.
- NAV-T01/02/06/08/09 SSR evidence; NAV-T03/04 helper + source evidence; NAV-T05 source only; NAV-T07 browser access to five functional pages pending; NAV-T10 build/source PASS. Manual remaining: User/Admin login redirects, safe deep-link login and mandatory onboarding completion, legacy redirect/back history, all role logo variants, five page navigation, mobile drawer/touch/Escape/keyboard focus, desktop expand/focus/hover/active appearance, Admin dashboard/navigation smoke. Stop here; no new Phase authorized.


## Checkpoint hiện tại — Admin Final.1 DB Integration (2026-12-20)

- DATABASE INTEGRATION VERIFIED — MANUAL BROWSER ACCEPTANCE PENDING; feature/admin-enhancement. Đã xác minh explicit dbName=hackathonhub_admin_test và connectionStatus scoped find/insert/update/remove trước fixtures; không thao tác Production DB, không in URI/credentials, không sửa .env. Mongoose autoIndex/autoCreate=false, không drop DB/collection; temporary JWT/config trong process, recovery/email-change tắt; 0 email thật.
- `node backend/scripts/check-admin-integration.js`: 46 counted checks trong5 nhóm DB01–05 PASS, MongoDB/Express HTTP/JWT thật, không storage mocks. DB01 đối chiếu7 counts với DB và delta fixtures (gồm6 chỉ số yêu cầu). DB02 create/edit/archive/edit archived/restore/repeated restore, dates và document IDs giữ nguyên, related Team/Task/Registration vẫn tồn tại, public detail/archive404→restore200, không duplicate. DB03 Admin200/User403/Guest401, DTO exact allowlist, role/page/stable sort và totals với users thật. DB04 title/topic substring/case/trim/literal regex/search+archive+page/count/visibility và name-email Unicode substring; location/organization search không tồn tại, không thêm. DB05 partial name/avatar PATCH revision2→3, stale409; so sánh raw User trước/sau loại trừ đúng name/avatarColor/profileRevision/updatedAt, mọi dữ liệu còn lại (email/role/profile/privacy/security) giữ nguyên.
- Fixtures tối thiểu:3 User,2 Hackathon (1 qua Create API),1 Team,1 Task,1 Registration; suffix random và preallocated IDs. Cleanup theo exact owned _id qua5 models, count0 verified; không sửa/xóa dữ liệu có sẵn, không xóa DB/collections. Script mới backend/scripts/check-admin-integration.js tái sử dụng models/app/conventions hiện có, credential/env chỉ đọc trong process; không thêm dependency/backend logic/schema/API change.
- Không bug fix application, không security finding mới; ADM-C2-P01 privacy UI risk giữ nguyên. Chỉ thêm script + checkpoint trong Final.1; không chạy lại56 tests/chart SSR/build/browser/load tests. Git diff --check kiểm ở cuối. Browser1440/390 và input computed focus/modal keyboard/navigation/visual/manual flows từ Final vẫn pending; chưa tuyên bố toàn bộ enhancement READY FOR MERGE. Không commit/push/merge/deploy; dừng Final.1.


## Checkpoint hiện tại — Admin Final Verification (2026-12-20)

- FINAL VERIFICATION PARTIAL — MANUAL VERIFICATION PENDING trên feature/admin-enhancement, chưa READY FOR MERGE. Giữ local changes, không commit/push/merge/deploy. DB test chưa được xác nhận (đã hỏi tên DB/env variable, không đọc URI/.env); browser inventory báo access host unavailable. 0 DB connections/fixtures/writes, 0 email thật; storage/mail mocks không là DB/E2E proof.
- Thực chạy Node24.24.0: 56 test cases riêng biệt, kết quả cuối56 PASS (gồm runtime HTTP/validators/hook handlers/SSR và source-contract checks, không gọi toàn bộ là runtime). 68 executions do initial FE4 assertions cũ fail rồi sửa/rerun và bổ sung expired/Archive HTTP. BE29: node --test --test-concurrency=1 test/auth.test.js test/hackathon.test.js test/profile-e.test.js test/profile-f.test.js; BE2 mới test/admin-final.test.js (HTTP app thật + JWT, mocked storage; matrix6 endpoints Guest401/User403/invalid-expired401, AdminUsers DTO/projection/search/query, archived edit/mass-assignment rejection/Archive/Restore/idempotent/ID/missing/query; literal search cases). FE25: authValidation, productIntegration, profile-e, profile-f; rerun profile-e/f10 PASS sau cập nhật kỳ vọng đã lỗi thời.
- Bug P2 fixed: donut center dùng visible+archived để khớp dataset phân bổ (legacy hackathonCount có thể khác); SSR zero/one-group/rounding/invalid/missing và legacy-total mismatch PASS. Sửa profile-e/f tests theo approved QuickActions/technical text/Privacy removal; không phục hồi UI đã bỏ. Files Final: AdminProfileOverview.jsx, profile-e.test.js, profile-f.test.js, backend/test/admin-final.test.js mới và checkpoint.
- AT01/02 PARTIAL: auth validators/JWT middleware + product/source checks; chưa browser login/refresh/logout/mobile/onboarding. AT03 PARTIAL: statistics HTTP mock + chart SSR, chưa DB accuracy/visual. AT04/05 PARTIAL: existing form/filter hook tests PASS; native modal/focus/tab/pagination E2E chưa chạy. AT06/07/08 PARTIAL: HTTP authorization/DTO/input/Archive/Restore mock PASS; DB persistence/concurrency/relations/sort/search accuracy/full mutation matrix chưa chứng minh. AT09 PARTIAL: BE title/topic literals/filter composition và personal/task hook tests; no new team/location/organization search. AT10 PARTIAL: source shows partial name/color PATCH excludes privacy; actual DB preservation/profile UI pending. AT11 PARTIAL: BE15 security mock + FE5 security helper/SSR/source, no mail delivery/browser. AT12 PARTIAL: password controls SSR, CSS scoped review; computed focus/keyboard pending. AT13 BLOCKED browser. AT14 PARTIAL product13 + auth2 FE and backend6 auth; full user browser flows pending. AT15 PASS build157 modules and syntax6 changed BE files; app boot/listen exercised by HTTP tests with explicit config/no DB. No configured lint/type script. Warning JS bundle509.60kB (>500), P3 deferred. AT16 PARTIAL diff/check/path review and targeted credential-pattern scan clean, no env/model/package/lock/generated tracked change; remaining acceptance blocks merge.
- Security finding ADM-C2-P01 remains: Admin Public Profile policy still applies, but Admin has no privacy UI control; no automatic visibility/default change. No proven new authorization/DTO defect from tests; this is not an exhaustive security clearance. Existing Q13/Q14/T08/Profile/Auth Final gaps remain.
- Manual/DB checklist: confirmed dedicated test DB + identifiable fixtures/precise cleanup; actual counts/search/page/sort/DTO and concurrent archived edit/restore with dates/Registration/Team/Task preserved; profile partial save retains portfolio/privacy/security data. Browser1440/390: Admin/User login/refresh/direct routes, navigation/dropdown, chart states, tables/tabs/reset, modal keyboard/escape/pending/error/submit, profile/cancel/conflict/security and input focus/error/disabled. No fixtures were created, so cleanup not applicable. Stop pending environment/manual acceptance; no C.6 features.


## Checkpoint hiện tại — Admin Management C.5 (2026-12-20)

- PHASE C.5 — ADMIN MANAGEMENT PAGES UI ENHANCEMENT COMPLETED — FINAL VERIFICATION PENDING, feature/admin-enhancement; bảo toàn local A–C.4. Không commit/push/merge/deploy.
- Hackathons: header responsive + Plus primary action; archive tabs underline/Indigo active, toolbar search icon/reset secondary và wrap; rounded table/row-hover, deadline/calendar, Emerald visible/Slate archived, icon+label Sửa Indigo/Lưu trữ Amber/Khôi phục Emerald. Giữ query/partial search/tab/page/CRUD/confirm/pending workflows.
- Users: mô tả ngắn, search icon/placeholder, role filter/reset icon, table header/row-hover/secondary email/long-content handling, Avatar/badges/read-only giữ nguyên. Hai trang đồng bộ result count/shared states/pagination. Không có Pagination component sẵn: gom UI pagination hiện tại thành ManagementPagination dùng riêng Admin, callbacks query giữ nguyên; icon SVG cùng pattern hiện có, không library.
- Modal: sticky header/clear close, padding/spacing, responsive grid và sticky Save/Cancel footer; reuse HackathonForm/editor, giữ fields/validation/API/error retention/duplicate guard/focus/Escape/pending. Không thay User styling hoặc global CSS; shared Filters/ListResults chỉ opt-in admin render.
- Files C.5: pages/AdminHackathons.jsx, pages/AdminUsers.jsx, features/hackathons/Filters.jsx, ListResults.jsx, HackathonForm.jsx, HackathonEditor.jsx; components/AdminManagementUI.jsx mới; checkpoint. Reuse Button/Input/Avatar/Loading/ErrorMessage/EmptyState/form/hooks/API. Không backend/API/schema/dependency hoặc requests mới.
- Chỉ source consistency/Git diff, không test/build/browser/DB/report. Final cần kiểm desktop/tablet/mobile wrap/overflow/long names/email, input border/buttons/tabs focus, modal sticky footer+keyboard/error/pending, pagination/search/reset/tab preservation và User shared-consumer regression. Không blocker hay thiếu chức năng Phase trước phát hiện trong phạm vi đọc; dừng C.5, không tự mở Final.


## Checkpoint hiện tại — Admin Dashboard C.4 (2026-12-20)

- PHASE C.4 — ADMIN DASHBOARD UI ENHANCEMENT COMPLETED — FINAL VERIFICATION PENDING trên feature/admin-enhancement; giữ toàn bộ local changes, không commit/push/deploy.
- AdminDashboard.jsx: title/badge cùng hàng có wrap, greeting giữ nguyên, mô tả ngắn theo yêu cầu. AdminProfileOverview.jsx: dashboard-only render 4 white cards độc lập, grid1/2/4, icon SVG cũ với Indigo/Amber/Emerald/Blue accents, số lớn và card đồng đều; bỏ outer card/nested cards trong dashboard branch, non-dashboard consumers giữ render cũ.
- Phân bổ Hackathon dùng CSS conic-gradient Emerald/Slate, center hiển thị hackathonCount API; legend accessible bằng text count+percent, chart decorative aria-hidden (total đã có card thống kê). % dùng visible+archived, làm tròn1 chữ số và complementary sum100 khi có dữ liệu; zero denominator neutral ring/0% và empty message, không fake data. Validate6 counts nonnegative safe integers và safe sum; missing/invalid dùng ErrorMessage/retry, giữ Loading/API error/fetch/cancellation/session guards hiện có. Không thêm requests/library/backend/API/schema hoặc đổi trang khác.
- Files C.4 chỉ 2 frontend files trên và checkpoint. Chỉ source consistency/Git diff; không test/build/browser/DB. Final cần kiểm 0/1 nhóm/rounding/invalid/missing/API errors, actual legacy total khác sum2 nhóm (giữ API semantics), responsive/keyboard/screen-reader/forced-colors và consumer regression. Không blocker đã biết; dừng C.4, không mở Final.


## Checkpoint hiện tại — C.3 Input & Search (2026-12-20)

- PHASE C.3 — INPUT UI POLISH & GLOBAL SEARCH CONSISTENCY IMPLEMENTED — FINAL VERIFICATION PENDING; feature/admin-enhancement, giữ local changes. Không commit/push/merge/deploy.
- ADJ11: styles.css scoped text-entry input/select/textarea focus bỏ outline/shadow ngoài, border Indigo; aria-invalid đỏ, forced-colors border Highlight. Override shared Input/password/profile/inline Tailwind focus bằng selector hẹp, không reset button/link/tab/checkbox/radio focus; disabled styling/validation/behavior giữ nguyên.
- ADJ12 inventory: Discovery/Admin Hackathon title+topic, AdminUsers name/email BE; MyHackathons title và MyTasks/TeamDetail task title FE đã trim/null-safe/lowercase includes. Topic chuyển exact sang escaped regex+i trước pagination trong validateHackathon.js; q/topic empty/whitespace và AdminUsers q empty không giới hạn. Không có Team-name/location/organization search input để đổi; không tạo search mới. Giữ exact enum(role/status/format), ID và authentication/member email lookup. Filters.jsx bỏ helper exact topic; API_SPEC cập nhật semantics, không schema/dependency/env change.
- Files C.3: frontend styles.css, features/hackathons/Filters.jsx; backend utils/validateHackathon.js, controllers/adminUsers.controller.js; API_SPEC và checkpoint. Chỉ source/Git diff, không runtime test/build/browser/DB/report. Final cần cập nhật expectations topic exact/empty-query cũ, kiểm search case/substring/Unicode/metachar/null/empty+combined filters/page/auth, focus/error/disabled/password toggle/forced-colors và keyboard indicators ngoài input. Không blocker đã biết; dừng C.3, không mở Final.


## Checkpoint hiện tại — Admin C.2 (2026-12-20)

- PHASE C.2 — ADMIN REFINEMENT & GLOBAL SEARCH ENHANCEMENT IMPLEMENTED — FINAL VERIFICATION PENDING trên feature/admin-enhancement. Giữ local A–C.1; không commit/push/merge/deploy.
- ADJ01–02: AdminProfileOverview bỏ 2 đoạn giải thích và toàn bộ quick-actions component/imports; giữ statistics fetch/cards/visibility/loading/error. ADJ03: HackathonEditor mới dùng native modal dialog (backdrop/top-layer/focus containment, focus đầu/restore trigger, scroll lock/width compensation, Escape/close bị chặn khi pending); reuse HackathonForm với modal/onBusyChange, giữ input khi lỗi/duplicate guard/save-success mới đóng.
- ADJ04–07: AdminHackathons có URL tabs all/archived=false/true, giữ search/filter và reset page khi đổi tab; Filters admin giữ tab khi submit/reset, reset secondary+icon. Backend validateHackathon/controller/routes thêm archived filter trước pagination, edit archived giữ archive state, POST /api/hackathons/:id/restore Admin-only atomic/idempotent set false, không đổi event dates/relations. API client/API_SPEC cập nhật; không schema/dependency/env change.
- ADJ08 inventory: Admin Hackathon/Discovery q-title và AdminUsers q-name/email đã escaped regex+i contains BE; MyHackathons đã null-safe lowercase includes FE; MyTasks/TeamDetail task search giữ trim/includes và thêm null-safe title. Teams không có search input (form tạo đội), member-email lookup/auth/email và topic/role/status/ID exact filters giữ nguyên. Không tạo search mới, không lọc page cục bộ thay dataset; search form submit reset page, các FE task/personal lists không pagination. Không yêu cầu accent-insensitive/fuzzy.
- ADJ09–10: Profile.jsx bỏ Admin Privacy details và mô tả đầu trang; partial name/avatarColor+revision PATCH không gửi/reset privacy hay portfolio data. RISK ADM-C2-P01: Admin vẫn có public profile theo visibility đang lưu, kể cả dữ liệu portfolio cũ; bỏ UI khiến Admin không còn điều chỉnh privacy từ trang này. Không đổi defaults/policy/public visibility, không tự public hóa; risk được ghi theo yêu cầu.
- Files C.2: AdminProfileOverview.jsx, Profile.jsx, AdminHackathons.jsx, HackathonForm.jsx, HackathonEditor.jsx mới, Filters.jsx, api/hackathons.js, MyTasks.jsx, TeamDetail.jsx; backend validateHackathon.js/hackathon.controller.js/hackathon.routes.js; API_SPEC và checkpoint. Reuse shared Button/Input/ListResults/window.confirm, form/API/auth/onboarding/Admin middleware.
- Chỉ source consistency/Git diff; không test/build/browser/DB/report. Final pending: modal focus/Tab/Escape/pending/error retention/mobile/scroll/focus return; tabs+search+reset+pagination/counts; literal metachar/Unicode/case/empty/null search và ownership; restore401/403/400/404/idempotency/concurrency/relations/Discovery; archived edit không restore, privacy preservation, dashboard/profile/User regression. Kết quả cũ liên quan phải re-verify nếu dùng nghiệm thu; không tuyên bố PASS mới. Recent tiếp tục DEFERRED; không blocker implementation đã biết, dừng C.2 không mở Final.


## Checkpoint hiện tại — Admin Profile C.1 (2026-12-20)

- ADMIN PROFILE REFINEMENT — IMPLEMENTATION COMPLETED — FINAL VERIFICATION PENDING, feature/admin-enhancement. Giữ Phase A–C/local changes; không commit/push/merge/deploy.
- Profile.jsx: Admin single-page không tabs/portfolio/preview header; reuse save/cancel/validation/revision/session/error/success workflow. Admin payload chỉ revision + name/avatarColor nếu đổi; không gửi hoặc xóa các profile fields ẩn. Không thay User/Public UI hoặc API. ProfileFields.jsx thêm group=admin opt-in: identity avatar/name/badge/email/palette, form name editable và email/role/createdAt read-only; không headline/bio/organization/major/location/skills/role chuyên môn/experience/availability/social UI. Ngày tạo đã có trong ownerDto.
- Giữ PrivacyForm trong details thu gọn: publicProfile controller/privacy policy áp dụng cả Admin, không có exemption role. Giữ defaults/visibility/revision/privacy save, không thêm Security/Logout shortcut hoặc đổi Avatar Menu. Chỉ sửa 2 frontend files trên và checkpoint; không backend/schema/dependency/env change.
- Chỉ xem source/Git diff, không test/build/browser/DB. Final cần kiểm partial PATCH bảo toàn toàn bộ dữ liệu ẩn, name/color validation/save/cancel/conflict, privacy save/revision phối hợp, session/pending/error/success, responsive/keyboard và User/Public regression trực tiếp. Không blocker đã biết; dừng C.1, không tự mở Final.


## Checkpoint hiện tại — Admin Enhancement Phase C (2026-12-20)

- PHASE C IMPLEMENTATION COMPLETED — FINAL VERIFICATION PENDING trên feature/admin-enhancement; giữ Phase A/B/local changes, không commit/push/merge/deploy.
- ADM06: Profile.jsx bỏ import/mount AdminProfileOverview (không gọi Statistics API từ Profile), thay bằng personal summary name/email/role/headline/organization/major/location/bio; giữ avatar/color/editor/privacy/save/validation/revision/loading/pending/error. ProfileHeader có personalOnly opt-in từ owner Admin, không hiện collaboration role/availability tại identity header; User/Public Profile giữ mặc định cũ. Không thêm portfolio/skills/activity/completion cho Admin; editor hiện có giữ nguyên.
- ADM07 source polish: AdminProfileOverview dashboard giữ API/fetch/session guards, thêm CSS import rõ ràng, card shadow, metric wrapping và grid2 cho visibility counts. AdminHackathons/AdminUsers thêm keyboard-focusable horizontal table regions; AccountDropdown label Hồ sơ cá nhân riêng Admin. Account Security/navigation/shared controls đã phù hợp, giữ nguyên logic/layout. Files Phase C: Profile.jsx, ProfileUI.jsx, AdminProfileOverview.jsx, AdminHackathons.jsx, AdminUsers.jsx, AccountDropdown.jsx và checkpoint này.
- Chỉ source consistency/Git diff; không test/build/browser/DB và không report/test files. Final cần kiểm Profile không request statistics, Dashboard vẫn tải đúng, editor/avatar/privacy/revision/security không hồi quy; User/Public Profile giữ nguyên; desktop/mobile/keyboard/focus/table overflow/cards/menu. Recent vẫn DEFERRED, không mở nghiệp vụ/API/backend/schema/dependency/env; không blocker đã biết. Dừng Phase C, Phase Final chỉ khi yêu cầu riêng; gates pending cũ giữ nguyên.


## Checkpoint hiện tại — Admin Enhancement Phase B (2026-12-20)

- PHASE B IMPLEMENTATION COMPLETED — FINAL VERIFICATION PENDING trên feature/admin-enhancement; giữ Phase A/local docs, không commit/push/merge/deploy.
- ADM04: AdminHackathons header/table/responsive overflow/deadline/status badges/shared buttons/error-success/pending feedback; giữ Filters/ListResults/query/CRUD/window.confirm, thêm ref guard chống submit trùng ở archive và HackathonForm. Không thêm archived filter vì API hiện không hỗ trợ; giữ openOnly hiện có.
- ADM05: /admin/users trong Admin guard + Navbar, AdminUsers dùng Avatar initials/default color, shared forms/states/buttons; URL search name/email, role filter, server pagination/counts, stable sort mới nhất. API client admin.js; backend app.js mount adminUsers.routes.js/controller với authenticate/onboarding/requireAdmin/no-store, bounded validation, escaped search và projection + DTO allowlist. Email chỉ Admin endpoint; không lấy profile/avatar riêng tư, không User detail/write/schema/dependency/env change. API_SPEC đã cập nhật.
- Chỉ source consistency/Git diff, không test/build/browser/DB, không test files/report. Final cần kiểm auth401/403/200/revoked, invalid queries/body, regex literal/injection, DTO/privacy/no-store, DB search/role/sort/pagination/counts, async session cancellation, CRUD/form/archive pending và responsive/keyboard. Recent tiếp tục DEFERRED, Phase C chưa mở; không blocker đã biết, gates cũ giữ nguyên.


## Checkpoint hiện tại — Admin Enhancement Phase A (2026-12-20)

- PHASE A IMPLEMENTATION COMPLETED — FINAL VERIFICATION PENDING; feature/admin-enhancement từ main 494369a. Giữ local docs changes; không commit/push/merge/deploy.
- Admin navigation riêng desktop/mobile; /admin/dashboard có Admin guard; login default theo role, giữ deep link/onboarding/User fallback. Files: Navbar.jsx, App.jsx, AuthForm.jsx, authValidation.js, AdminDashboard.jsx, AdminProfileOverview.jsx.
- Reuse MainLayout, statistics API/fetch session guards/states/QuickActions; 4 main cards, visible/archived overview, badge/greeting và action quản lý CRUD hiện có. Profile giữ bố cục cho Phase C. Recent DEFERRED do API sort startDate ASC; User Management ngoài scope. Không đổi backend/API/schema/dependency/env.
- Chỉ xem diff/source consistency, không test/build/browser/DB theo yêu cầu. Final cần kiểm redirect/deep link/onboarding, Admin/User guards/navigation, counts/session/loading/error/zero/retry, responsive/accessibility và CRUD entry. Gates cũ giữ nguyên; không blocker đã biết, dừng Phase A.
## Checkpoint hiện tại — Lightweight Admin Enhancement Phase 0 (2026-12-20)

- REVIEW COMPLETED — APPROVAL PENDING trên main `494369a`; chỉ review/planning theo yêu cầu. Báo cáo/bằng chứng source, ADM01–08, roadmap và ADM-Q01–05 tại [ADMIN_ENHANCEMENT_REVIEW](ADMIN_ENHANCEMENT_REVIEW.md). Giữ thay đổi diagnosis có sẵn trong file này.
- Đề xuất reuse MainLayout/statistics/CRUD/Profile/Security, tách navigation/landing/dashboard Admin; recent và read-only User list DEFER chờ quyết định API/quyền dữ liệu. Chưa thay application/schema/API/dependency/env, không commit/push/merge/deploy.
- Static Code Review; browser access host unavailable, chưa xác minh Admin test session/DB đích. Không DB/email/browser flows/build/test/full regression; không kết luận PASS runtime hoặc đóng T01–T08/Q13/Q14/Profile/Auth pending gates.
- Bước tiếp theo: chờ lựa chọn ADM-Q01–05 và yêu cầu Phase cụ thể; không tự triển khai A/B/C/Final.


## Checkpoint hiện tại — Render startup diagnosis (2026-12-20)

- Diagnosis-only trên main `494369a`, Git ban đầu sạch. Đọc startup/config/models trực tiếp, render.yaml và deployment guide; không sửa application/env/secrets/hosting, không commit/push/deploy hoặc mở Phase.
- RENDER-D01: `AUTH_RATE_KEY_SECRET` bắt buộc >=32 byte dù recovery tắt (`config/authSecurity.js:7`), nhưng render.yaml chưa khai báo; HIGHLY LIKELY nếu Render còn env baseline, chưa CONFIRMED vì chưa xem Render Environment/deployed SHA. Proxy chỉ chấp nhận unset/empty/`false`. Recovery bật với mail config sai chặn startup; email-change config sai trả null, không chặn startup. Catch server.js:36–40 che lỗi gốc; dùng exitCode=1, không gọi process.exit(1).
- Local `.env` kiểm tra chỉ xuất trạng thái: base/security/recovery VALID; email-change NOT APPLICABLE; URI chỉ kiểm tra prefix, Brevo key chỉ PRESENT, chưa kiểm chứng credentials/quyền/delivery. 47 assertions inline Node24.24.0 PASS: validators, optional mail, startup order và injected failures connect/index/hash/app/listen; DB/email/network operations mocked, 0 DB connections/0 emails. Không full suite/build/production request.
- Đối chiếu tài liệu Render chính thức về PORT/NODE_ENV/Node/outbound CIDR. Chưa xác nhận Render env, actual deployed SHA, Atlas permissions/index/data hoặc proxy topology. Báo cáo/bảng env và hướng sửa tối thiểu trong phản hồi diagnosis; bước tiếp theo chỉ kiểm tra cấu hình Render bằng trạng thái đã che giá trị. Không tự sửa/restart/deploy; gates hiện có giữ nguyên.

## Repository cleanup and local recovery checkpoint (2026-12-20)

- Cleanup worktree C:/Projects/HackathonHub_RepoFix; fix/remove-nested-repository from main 68ab070. Index removal of accidental Gitlink plus root-only ignore rule; no application changes. Commit pending.
- User approved recovery. Verified backup of 13 tracked and 6 untracked files, binary patches, metadata, comparison evidence and local historical checkpoint: C:/Projects/HackathonHub_Backups/20261220_004257. Copies and ZIP trial extraction hashes match. Backup branch: backup/schedule-local-20261220_004257 at 8369b03.
- Reconciled each verified redundant file individually; original repository now main=origin/main 68ab070, clean. Old feature/integrate-schedule-calendar retained at 8369b03; incorrect origin/main upstream unset. Four local environment files preserved by hash. No new local-only application change found.
- Targeted Git/index/ignore/diff/whitespace checks verified; no fresh functional acceptance, tests/build/DB/email/deploy. Main still contains Gitlink until cleanup is committed/reviewed/merged. Full recovery report in backup/RECOVERY_REPORT.md. No commit/push/PR/merge commit/rebase/stash/reset/branch or worktree deletion. Existing acceptance gates remain unchanged.

### Checkpoint hiện tại — Sửa conflict sau PR #15 (2026-12-20)

- Người dùng cho phép khắc phục lỗi sau khi Accept Both/merge lịch vào main. Nhánh `fix/schedule-calendar-merge` từ `origin/main` `2d7b29f`; worktree riêng, bảo toàn toàn bộ thay đổi chưa commit trên `feature/integrate-schedule-calendar` ở workspace gốc.
- Bỏ JSX cũ bị ghép vào Dashboard/MyHackathons gây lỗi parse; giữ UI mới của main, URL filters, MyTasks và thêm link lịch. Navbar bỏ menu legacy dư thừa, thêm `/schedule` cùng icon vào baseLinks dùng chung sidebar/mobile. Hợp nhất assertion Dashboard, kiểm tra link lịch MyHackathons và ranh giới ProtectedRoute/OnboardingGuard. Không sửa App/backend/API/schema/dependency/env.
- Kiểm chứng trên baseline main mới: Node24.24.0, frontend `node --test --test-concurrency=1 src/features/schedule/calendar.test.js src/features/product/productIntegration.test.js` 18 PASS; `npm.cmd run build` 153 modules PASS; `git diff --check` PASS. Chưa chạy browser/DB thật; backend không thay đổi trong bản sửa nên không chạy lại test backend.
- Đã commit bản sửa `116defb`, push `fix/schedule-calendar-merge` và tạo [PR #16](https://github.com/donllibee/HackathonHub_WebProject_20251/pull/16) vào main; GitHub hiển thị Open và 2/2 checks successful tại thời điểm tạo. Cần thành viên khác review trước merge theo AGENTS.md; chưa merge main hoặc deploy. Workspace gốc giữ nguyên, worktree bản sửa tại `%TEMP%/hackathonhub-schedule-merge-fix`.

## Checkpoint trước — Lịch cuộc thi đã theo dõi (2026-12-19)

- 2026-12-19: người dùng yêu cầu clone `donllibee/HackathonHub_WebProject_20251` và hoàn thiện lịch cuộc thi để người dùng đã đăng nhập thấy các cuộc thi đang theo dõi trên calendar. Clone bằng tài khoản `gh` tại nhánh `main` `93f2754`; làm trực tiếp working tree, chưa commit/push/deploy.
- Backend: thêm `GET /api/schedule` (`routes/schedule.routes.js`, `controllers/schedule.controller.js`, mount trong `app.js`): no-store → authenticate → requireOnboarding → chặn query/body; chỉ đọc Registration của `req.user._id` (Admin không bypass), batch Hackathon allowlist `_id title archived registrationDeadline startDate endDate registrationUrl`, bỏ tham chiếu mất, gồm archived, sort startDate/_id. Không đổi schema/DB/dependency/endpoint cũ.
- Frontend: thêm `getSchedule` trong `api/registrations.js`, helpers thuần `features/schedule/calendar.js`, page `pages/Schedule.jsx`, route `/schedule` trong ProtectedRoute + OnboardingGuard, nav “Lịch”, link từ `/my-hackathons` và `/dashboard`. Lịch tháng bắt đầu Thứ 2, điều hướng tháng/Hôm nay, agenda sự kiện trong tháng, legend trạng thái/loại mốc; cuộc thi archived có nhãn và không link detail; mobile ẩn bảng, hiển thị agenda.
- Kiểm chứng: `node --test backend/test/schedule.test.js` 4 PASS (mock storage; HTTP/JWT thật cho 401/403/400/200/no-store); frontend `node --test --test-concurrency=1 src/features/schedule/calendar.test.js src/features/product/productIntegration.test.js` 18 PASS; regression `profile-d/profile-g` 9 PASS; `npm run build` 152 modules PASS. Môi trường có Node 24.23.0 (pin 24.24.0) và `npm ci` theo lockfile. Smoke headless Chrome với mock API: 42 ô lịch, 7 sự kiện Tháng 12/2026, chuyển Tháng 1/2027/11/2026/Hôm nay đúng, 390px không tràn ngang và bảng ẩn/agenda hiện.
- Giới hạn: chưa chạy DB/Atlas thật hoặc browser E2E với backend/DB thật; `backend/test/foundation.test.js` có lỗi pre-existing về thứ tự kiểm tra `AUTH_RATE_KEY_SECRET` (từ commit `1cb5252`), không liên quan thay đổi này. Dừng chờ review/yêu cầu mới.

## Checkpoint trước — MERGE B: Selective Integration Completed — Review Pending

- 2026-12-18: Q01–Q04 approved; fetch xác nhận main/origin/main vẫn `7da56877f5fac9ad9d0a27f04a54847f98aa73f8`, source `152121d10488cb6dbfba0ba69c0c7eedde6dcedf`/Bitayto. Tạo `feature/integrate-product-enhancements` từ main, bảo toàn tài liệu MERGE A chưa commit; selective patch/manual adaptation, không merge/cherry-pick/commit/push/PR/deploy.
- Tích hợp U05/U06/F02/F03 tại8 JSX (Filters/HackathonCard/HackathonForm/Dashboard/HackathonDetail/MyHackathons/TeamDetail/Teams); mapping nguồn/file/adaptation tại [PRODUCT_ENHANCEMENT_PLAN §7](PRODUCT_ENHANCEMENT_PLAN.md#7-merge-b--selective-product-enhancement-integration-2026-12-18). Bỏ toàn Auth/Profile legacy, giữ ProfileLink/Avatar/conditional email/privacy/quyền/abort; không backend/API/Context/shared implementation/schema/dependency/env/storage changes.
- Team editor key theo lần mở, snapshot/default fields giữ mount khi status refresh/filter; lỗi giữ draft, success chỉ đóng key tương ứng, Cancel trả focus; pending ref ngăn duplicate, guard route/request cũ, reduced-motion scroll. Global progress/filtered column counts; chỉ local filters, không status dropdown mới.
- PASS34 checks khác nhau:13 product handlers/hooks/API deterministic (test mới features/product/productIntegration.test.js),11 FE Auth/Profile regression,10 BE D privacy/HTTP với storage mock; build150 modules PASS Node24.24.0/Vite8.4.3; whitespace/scope checks. Không dùng mocks thay DB proof; không full suite/AUTH Final/PROFILE Final.
- Edge native smoke với read-only local fixture: public card/detail/query/page/back/refresh/direct error,390/1280 layout, input focus, guest Save→Login/Register confirm/checklist. Connector browser host unavailable; authenticated Task editor/Teams/Đã lưu/Dashboard/Admin/Onboarding/Profile/Security DOM/DB E2E và phần keyboard/mobile còn NOT RUN. Chi tiết MB-T01–09 và giới hạn tại §7; tab/server test đã đóng, không DB/email/production/.env thật.
- Không known implementation blocker; review/UI/DB verification pending, không release-ready claim; Auth/Profile Final/Q13/Q14/T08/gaps trước giữ nguyên. Dừng chờ review/yêu cầu mới; chưa commit/push/PR/merge/deploy. Suggested commit/provenance ở §7, MERGE_A_REVIEW giữ nguyên.

### Checkpoint trước — MERGE A: Branch Review Completed — Integration Approval Pending

- 2026-12-18: working tree ban đầu sạch trên `main` `7da5687`; fetch main/frontend-nhom-2 thành công, source đúng `152121d10488cb6dbfba0ba69c0c7eedde6dcedf`. Chỉ review và ghi hai Markdown; không application code/checkout source/integration/commit/push/deploy.
- Báo cáo [MERGE_A_REVIEW](MERGE_A_REVIEW.md): source-only 1 commit/12 file (+242/−74), main-only4 commits; merge base với main `7f93978`. Three-way trivial analysis dự báo conflicts PROGRESS/AuthForm/Profile/TeamDetail; không thực hiện merge/ORT. Auth/Profile legacy bỏ qua; giữ ProfileLink/avatar/conditional email khi adapt TeamDetail; đề xuất manual integration + selective patch, F02/F03 chờ duyệt.
- **MERGE-A-Q01:** yêu cầu ghi target frontend-nhom-2 trùng source; đã hỏi xác nhận. Nếu giữ literal thì no-op/base=source SHA; phân tích Auth/Profile dùng main có điều kiện, chưa coi là target được duyệt. Q02/Q03 về logical scope/editor lifecycle/F02/F03 trong report.
- Đã kiểm Git refs/history/diff chọn lọc và phụ thuộc trực tiếp; không app/build/tests/browser/DB/email, không lấy build lịch sử source làm PASS hiện tại. Các gaps Auth/Profile Final/Q13/Q14/T08 giữ nguyên. Dừng chờ target/scope approval và yêu cầu MERGE B rõ; không tự tích hợp.

### Checkpoint trước — PROFILE: Điều chỉnh liên kết và owner preview

- 2026-12-18: theo yêu cầu trực tiếp4 mục; giữ mọi thay đổi chưa commit trên feature/profile-enhancement. URL HTTPS chấp nhận domain gốc/subdomain đúng ranh giới GitHub/LinkedIn/Facebook ở FE+BE; bỏ hai ghi chú được chỉ định; PrivacyForm mô tả owner view. SVG social icons, Portfolio globe, không dependency mới.
- Preview chỉ dùng authenticated owner, xem được mọi visibility và email/socialLinks của mình; người khác giữ policy. File: profileValidation.js, utils/profile.js, ProfileFields/ProfileUI/PrivacyForm/PublicProfile, publicProfile.controller/profilePrivacy, tests và API_SPEC/PROFILE plan §28.
- PASS35 targeted checks (URL parity/deceptive hosts/owner visibility/other-viewer regression + SSR/source); frontend build150 modules PASS; whitespace PASS. Storage mock/unit, chưa browser/DB thật. Vite SSR cảnh báo port24678 đang dùng nhưng test/build đạt; chi tiết lệnh tại PROFILE plan §28.
- G.1 browser acceptance/Final và các gaps trước giữ nguyên; không mở Phase/Final, không commit/push/deploy. Dừng chờ nghiệm thu giao diện/yêu cầu mới.

### Checkpoint trước — PROFILE G.1: Implementation Completed — Verification Pending

- 2026-12-18: branch `feature/profile-enhancement`, HEAD/baseline `f361028`; người dùng yêu cầu POL01–POL12. Giữ toàn bộ Planning/A–G chưa commit; G implementation tồn tại nhưng verification còn pending. Final chưa mở/B Deferred.
- POL01–POL12 triển khai: shared Header/Portfolio/Skills/Links/details + profile CSS tokens/card/tabs/metric/responsive; Personal bố cục chính/phụ, Admin7 counts/CTA thật, Public read-only/omitted fields/no placeholders. Form heading/grid/error descriptors/Avatar8 màu, Privacy preview outline/saved semantics, Activity segmented/load-more busy, refresh ghost. Xóa CTA Cập nhật giới thiệu; Bio vẫn editable qua Thông tin cá nhân. Không Completion Card/Security Tab.
- 17 files G.1 và evidence tại [PROFILE plan §27](PROFILE_ENHANCEMENT_PLAN.md#27-profile-g1--comprehensive-profile-uiux-polish-2026-12-18). Shared Button thêm ghost/anchor styling/focus44px/aria-busy; sửa busy-disabled prop overwrite tối thiểu, EmptyState thêm optional className. Không backend/API/schema/AuthContext/validation/business/privacy/onboarding/security/env/dependency changes trong G.1.
- PASS29 frontend checks:17 Profile/D/E/G +5 polish SSR +7 F/Auth helper regression; build150 modules PASS Node24.24.0/Vite8.4.3; import/export/UTF-8/whitespace checks. Source/SSR xác minh Bio escaped/newline, DTO omitted/no fake0,7 Admin values, revision/session/guards và form reuse; không interactive/DB proof.
- Browser inventory báo `browser access host is unavailable` (browsers=[]); không có browser native đang chạy. Screenshots và viewport1440/1280/768/390/320, zoom/contrast/keyboard/touch/save/409/pagination thực tế NOT RUN/PENDING. Shared Button visual compatibility cần browser acceptance; không known implementation blocker. Gaps A–G/DB/races/mail/proxy và Q13/Q14/T08 giữ nguyên.
- Dừng chờ yêu cầu mới. PROFILE Final cần yêu cầu rõ, test DB/mail conditions được xác nhận và browser acceptance; không tự mở Final/commit/push/merge/deploy. Không release-readiness claim.

### Checkpoint trước — PROFILE G: Implementation Completed — Verification Pending

- 2026-12-18: feature/profile-enhancement, HEAD/baseline f361028; G01–G12 approved, ADJ-P01–06 triển khai; giữ Planning/A–F ngoài superseded completion UI/test được duyệt. PRO09 thành Required Profile Onboarding; B Deferred/PRO21 ngoài scope/Final chưa mở.
- New register explicit onboardingCompleted=false; legacy/hydrated/lean/seed Admin missing=true. Auth/Owner additive normalized flag, không JWT/Public/Team metadata. AuthContext + register/login ưu tiên wizard/safe redirect, không stale downgrade completed. Wizard4 bước layout riêng/reuse ProfileFields + PrivacyControls, required core/optional links, per-step persisted revision (step3 tuần tự),409 giữ draft/reload, completion server persisted validate/CAS/idempotent chỉ flag+revision.
- Front/back business guards403 ONBOARDING_REQUIRED, không401/logout; profile/privacy/security/recovery/verify vẫn allowed. Target incomplete public404/Add Member reject; không đổi existing membership/privacy/RBAC. Resume dựa core đã lưu (đủ core quay lại step3/review), không progress field/browser draft persistence; completed không regate khi edit sau.
- Xóa completion card/helper/tests không còn consumer, giữ Personal Statistics. Shared Privacy cards/switches/dirty/save/cancel/saved preview. Navbar Avatar-only account trigger + disclosure identity/role/no-email/Profile/Security/current logout; hover/click/touch/keyboard/outside/route/source cleanup. /account/security auth-only reuse F, Profile còn User4/Admin2 tabs; incomplete back về onboarding.
- PASS60 backend groups (7 G+53 regression trực tiếp),24 frontend (7 G+17 regression). HTTP/JWT/bcrypt thật nhưng storage/transactions/mail mock; SSR/source guards không interactive proof. Final HTTP case mở rộng mutation+profile/privacy allowlist PASS riêng (không đếm lại nhóm). Build148 modules PASS; syntax/module/UTF-8/links ghi tại [PROFILE §26](PROFILE_ENHANCEMENT_PLAN.md#26-profile-g--onboarding-profile-ux--account-navigation-2026-12-18). Source/tests mô tả đầy đủ ở đó; Implementation Plan/API_SPEC/DATABASE/ARCHITECTURE/AUTH plan cập nhật.
- DB persistence/atomicity/races/browser hover-touch-keyboard/real refresh-login-resume/mobile/accessibility, F delivery/proxy và gaps A–F NOT RUN. Không E2E/DB/browser acceptance claim; không known implementation/guard/Auth regression/Security blocker. Không DB thật/production/email/.env/dependency/commit/push/merge/deploy. Final PG01–PG07 bổ sung nhưng chưa chạy; cần yêu cầu riêng/test DB/mail permission/browser acceptance, không tự đóng Q13/Q14/T08.

### Checkpoint trước — PROFILE F: Implementation Completed — Verification Pending

- 2026-12-18: feature/profile-enhancement, HEAD/baseline f361028; giữ Planning/A/C/D/E chưa commit. Q06 APPROVED, PRO10/11/20 triển khai. B Deferred, PRO21 ngoài scope, Final chưa mở.
- CP reuse policy/bcrypt12 + CAS hash/authVersion/loginStateVersion, revoke JWT/reset/pending, clear failed/lock; CE request password+quota/cooldown/hash TTL15/claim/rollback, verify explicit POST CAS unique email +versions/reset/pending cleanup, giữ lock/failed; old-email notification best-effort, không marker/queue/retry. Logout-all revokeJWT/pending, giữ reset/password/email/lock. Profile/privacy/role/User-ID relationships/revision không đổi.
- Shared AccountSecurity3 sections/User5 tabs/Admin3 tabs, Password controls reuse, confirm/logout/login feedback. Public verify route fragment-memory/replace/no-referrer/explicit-confirm, verified-owner response header +session guards tránh logout account khác. HMAC limiter dùng lại/socket-only/429/503; config email-change độc lập recovery, chỉ3 env template mới, không sửa .env thật.
- PASS15 nhóm F backend (14+1 mới),5 F frontend,12 Auth regression (10 BE+2 FE),2 D/E source regression. HTTP/JWT/bcrypt thật + storage/mail mocks; syntax14 BE/app-server load và build142 modules PASS. Files/contracts/commands tại [PROFILE plan §25](PROFILE_ENHANCEMENT_PLAN.md#25-profile-f--account-security-implementation-2026-12-18); API_SPEC/DATABASE/ARCHITECTURE/AUTH plan/env.example cập nhật.
- F09 DB integration/atomicity/unique/single-use/race NOT RUN: chưa có Profile test DB phù hợp được xác nhận, không kết nối URI/.env/production. Browser/mobile/accessibility/async session/delivery/proxy và gaps A–E còn pending.0 email thật; mock/SSR không là E2E security proof, chưa release-ready; không full app/AUTH Final/load test/commit/push/merge/deploy.
- Không blocker implementation/Security Issue đã biết; notification có thể mất nếu crash sau commit, timeout có thể làm link đã gửi không còn hợp lệ do rollback; giữ alert cooldown và lock ở email verify/logout. Dừng chờ yêu cầu; Final cần yêu cầu rõ/test DB/mail permission/browser acceptance, không tự đóng Q13/Q14/T08.

### Checkpoint trước — PROFILE E: Implementation Completed — Verification Pending

- 2026-12-17: feature/profile-enhancement, HEAD/baseline f361028; giữ Planning/A/C/D chưa commit. Q07 APPROVED, PRO17–19 triển khai; B Deferred, Q06 pending trước F; F/Final chưa mở.
- /profile chọn Personal/Admin theo role; Admin2 tab Tổng quan/Thông tin cá nhân, Privacy D trong khu vực editor. Dùng lại Header/Avatar/badge/form/revision/AuthContext/Navbar; User4 tab/completion/activity giữ nguyên. Admin Overview có4 cards chính+3 chỉ số phụ và Quick Action thật /admin/hackathons, không placeholder/security tabs.
- GET /api/admin/statistics: authenticate+requireAdmin trước7 countDocuments song song, DTO đúng7 integer counts/no-store, reject query/body, lỗi500 sanitized không fake0. Visible/archived đúng boolean false/true như ứng dụng hiện tại (legacy missing chỉ nằm total). Không đổi business API/schema/env/dependency/privacy/Team rights; query độc lập không snapshot tuyệt đối.
- PASS:4 nhóm BE E (unit + HTTP app/JWT thật, storage mock);5 nhóm FE E (SSR loading/error/retry-control/zero7values/CTA + source role/session/revision guards);1 regression D trực tiếp route/revision. Syntax3 BE/app-router load PASS; build137 modules PASS. Chi tiết/files/commands tại [PROFILE plan §24](PROFILE_ENHANCEMENT_PLAN.md#24-profile-e--implementation-2026-12-17), API_SPEC/ARCHITECTURE; DATABASE không đổi ở E.
- E09 DB integration/accuracy/races/browser interactive và gaps A/C/D vẫn NOT RUN/Verification Pending; mock/SSR không là bằng chứng end-to-end hoặc manual acceptance. Không kết nối DB/production/email, không full suite/AUTH Final/load test/commit/push/merge/deploy. Không blocker implementation/Admin Authorization Issue đã biết; chưa release-ready, không tự đóng Q13/Q14/T08.
- Dừng chờ yêu cầu tiếp theo; F cần yêu cầu rõ và Q06 phê duyệt, Final cần yêu cầu riêng. Không tự mở lại B hoặc bắt đầu F/Final.

### Checkpoint trước — PROFILE D: Implementation Completed — Verification Pending

- 2026-12-17: feature/profile-enhancement, HEAD/baseline f361028; giữ Planning/A/C chưa commit. Q04 APPROVED đầy đủ; PRO12–16 triển khai. B Deferred; E/F/Final chưa mở, Q06/Q07 còn chờ duyệt.
- Public authenticated route/API + allowlist/no-store/visibility matrix (không Admin bypass), field flags omit, current mutual teams tối đa10/hasMore, shared Task counts/5 summaries chỉ đội chung. Own preview cố định ngữ cảnh thành viên đã đăng nhập không chung đội, chỉ tài khoản đang đăng nhập; không arbitrary viewer.
- Privacy tab owner/Admin, strict PATCH + atomic dotted CAS chung revision/legacy0, draft/save/cancel/409; đồng bộ revision editor. Team list/detail/create/add batch privacy-aware summaries, email optional/owner exception; Avatar/ProfileLink tại member/leader/board assignee. Giữ add-by-email/leader/Task IDs & mutations. Availability enum/default/legacy/editor/badge; completion không đổi.
- PASS:10 backend D +14 regression trực tiếp,2 frontend D +7 regression; HTTP routing/JWT thật nhưng User storage mock, không DB proof. SSR badge4 labels/empty-invalid-prototype + shared Avatar fallback PASS; syntax10 BE files/app-router load PASS; production build135 modules. Chi tiết/file/commands/contracts tại [PROFILE plan §23](PROFILE_ENHANCEMENT_PLAN.md#23-profile-d--implementation-2026-12-17), API_SPEC/DATABASE/ARCHITECTURE.
- D09 DB integration/race NOT RUN: chưa có môi trường Profile test riêng xác nhận phù hợp trong lượt D, không kết nối URI/.env hoặc production. Browser interactive desktop/mobile/add-member/kanban/form/async session acceptance NOT RUN; authorization end-to-end chưa được xác minh. Hoãn các kiểm tra này tới Final khi được yêu cầu; không AUTH Final/full app/load tests/email/dependency/env/commit/push/merge/deploy.
- Không blocker implementation/privacy leak đã biết; Verification Pending, chưa release-ready; dữ liệu đã nhận không thu hồi được, query membership theo request không transaction snapshot. Tiếp theo dừng chờ yêu cầu; E chỉ mở khi yêu cầu rõ và duyệt Q07, F cần Q06; không tự mở Final hoặc tự đóng Q13/Q14/T08.

### Checkpoint trước — PROFILE C: Implementation Completed — Verification Pending

- 2026-12-17: feature/profile-enhancement, HEAD/baseline f361028, giữ toàn bộ A/Planning chưa commit. Q05 APPROVED; PRO07–09 triển khai, B storage Deferred, không mở D/E/F/Final. Q06/Q07 còn chờ duyệt.
- Dashboard additive teamCount/ledTeamCount/completionRate, giữ count semantics/deadline/recent DTO/sort/max5; countDocuments và bounded queries, membership không admin bypass. Own Activity GET /api/profile/me/activity với kind/limit/cursor strict, updatedAt/_id giảm, limit+1, owner/membership mỗi page và DTO allowlist/no-store. Không schema/index/counter/event collection mới; DATABASE giữ nguyên A.
- Personal Overview thêm statistics và completion(saved state100%, không avatar/email/privacy/availability); tab Hoạt động3 category lazy/load-more/dedupe/abort/retry, độc lập error/loading. Admin giữ2 tab nền tảng A, không personal activity dashboard. Editor/Avatar/AuthContext/Navbar logic A giữ nguyên.
- PASS:10 targeted C unit/contract checks (6 backend,4 frontend), syntax4 backend files và app/activity/dashboard module load không DB/network; frontend production build130 modules; rà29 file UTF-8/whitespace và36 link nội bộ PASS. Không chạy lại A suite/AUTH Final/full regression; kiểm route query compatibility trực tiếp. Mock query không là bằng chứng DB accuracy/races; DB integration/browser/UI acceptance/async session/pagination thực và toàn bộ Final hoãn theo yêu cầu.
- File/contract tại PROFILE_ENHANCEMENT_PLAN §22, API_SPEC và ARCHITECTURE. Không blocker implementation đã biết; release readiness/production/MVP gates vẫn pending, không env/dependency/.env/DB thật/email/upload/commit/push/merge/deploy. D chỉ bắt đầu khi người dùng yêu cầu rõ và xác nhận phần contract privacy/access matrix/Team email còn phụ thuộc; không tự áp dụng policy toàn hệ thống từ foundation A.

### Checkpoint trước — PROFILE A: Implementation Completed — Verification Pending

- 2026-12-17: branch feature/profile-enhancement, HEAD/baseline f361028, giữ tài liệu Planning chưa commit. Q01/Q02/Q03/Q04/Q08 đã duyệt; PRO01–06 triển khai: shared shell2 tab, fields/chuyên môn/skills/social links, Avatar initials8 màu, Navbar identity. B storage Deferred, C PRO07–09; không tự chuyển phase/release.
- Backend: User embedded profile/privacy(default team_members/false)/profileRevision, utils/profile validation+DTO+CAs, profile controller/router và mount app.js; GET/PATCH own no-store, allowlist/dotted atomic set+inc, legacy missing revision0/409. Auth name PATCH atomic inc revision, Auth DTO/JWT/policy/middleware giữ nguyên. Team/Task/Dashboard không đổi; chưa privacy enforcement toàn hệ thống.
- Frontend: Profile.jsx draft/save/cancel/409, Avatar shared/helper palette/Unicode, profileValidation helper parity, api/profile.js; AuthContext dedupe theo session/abort/token+userId+generation/revision guard, Navbar name/màu; không full Profile storage hoặc request mỗi Avatar. Chi tiết/file tại PROFILE_ENHANCEMENT_PLAN §21, contract A trong API_SPEC/DATABASE/ARCHITECTURE.
- Kiểm tra PASS:16 targeted checks (7 BE Profile +3 FE Profile +6 Auth regression unit),8 cặp màu contrast≥4.5:1; syntax6 backend files và app/router load không DB/network; production build126 modules; rà20 file UTF-8/whitespace và36 link Markdown nội bộ PASS. CAS/revision/Auth compatibility kiểm bằng mock, không là bằng chứng DB race. Không chạy full suite/AUTH Final/DB integration/browser/E2E; UI acceptance/async sync thực/reload dữ liệu/race DB hoãn PROFILE Final theo yêu cầu.
- Không blocker implementation đã biết; verification/release pending, Q13/Q14/T08 không tự PASS. Không dependency/env change, DB thật/email/upload/commit/push/merge/deploy. Tiếp theo: nghiệm thu A khi được yêu cầu; PROFILE C chỉ mở với yêu cầu rõ và duyệt Q05 thống kê/hoạt động. Q06 trước F, Q07 trước E.

### Checkpoint trước — PROFILE-Q03 Simplified Avatar

- Q03 APPROVED: PRO02 initials+8 màu/default indigo tại A (Profile/Navbar); D Team/Task/Public theo privacy; E Admin reuse. B storage Deferred/Future Enhancement, không upload/API ảnh/dependency/env. PRO09 chuyển C với trọng số100% mới, không avatar/privacy/availability.
- Đã cập nhật PROFILE_ENHANCEMENT_PLAN; chỉ hai Markdown, giữ thay đổi Planning chưa commit trên feature/profile-enhancement. A chưa có implementation; prompt A riêng/các quyết định nền tảng còn lại chưa được cung cấp. API_SPEC/DATABASE chính thức sẽ cập nhật theo implementation A thực tế; không tự chốt yêu cầu còn mở, bắt đầu C, commit/push/merge/deploy.

### Checkpoint trước — PROFILE Planning

- 2026-12-17: working tree sạch trên `main`; fetch origin xong, main/origin/main 0 ahead/0 behind tại `f3610285522f6a607ad996133a8745a7a689370b` (PR #11, Auth commit `1cb5252` đã là ancestor). Không cần fast-forward; tạo `feature/profile-enhancement` từ main mới nhất, không dùng baseline Auth cũ.
- **Planning Completed — Decisions Pending**: tạo [PROFILE_ENHANCEMENT_PLAN](PROFILE_ENHANCEMENT_PLAN.md), audit source thực, PRO01–PRO20, ba view dùng chung User/Auth/design system, embedded profile/privacy, API/authorization/avatar/statistics/security và mốc A–F + Final. Chỉ hai Markdown; không chính thức hóa API_SPEC/DATABASE/ARCHITECTURE, không application code/schema/dependency/env thật.
- PROFILE-Q01–Q08 mở tại kế hoạch §18: layout, fields, provider/cost, privacy và email Team hiện hữu, statistics/completion, email verification, Admin scope, ordering/release và quan hệ gate MVP còn mở. Khuyến nghị private mặc định và Cloudinary authenticated qua backend; đây là đề xuất chưa duyệt. Xác nhận Auth hoàn thành của người dùng và Git merge không tự đóng các kiểm chứng manual/proxy còn ghi pending trong lịch sử.
- Kiểm tra Planning PASS: Git baseline/ancestor/sync, 2 Markdown UTF-8, 34 link nội bộ tồn tại, whitespace, đủ20 mục/PRO01–20/Q01–08 và chỉ hai docs thay đổi. Nguồn chính thức Cloudinary/Render đã đọc, chưa xác minh account/quota vận hành. Không chạy app/build/test/DB/browser, không gửi email/upload/commit/push/merge/deploy. Q13/Q14/T08 không tự đóng.
- Tiếp theo: duyệt Q01/Q02/Q04 phần nền tảng/Q08 và yêu cầu rõ PROFILE A; Q03/Q05/Q06/Q07 chốt trước phần phụ thuộc. Chưa được bắt đầu A hoặc Final; dừng sau Planning.

### Checkpoint trước — Password Validation UX

- Nhánh feature/auth-enhancement; giữ toàn bộ thay đổi chưa commit. Thêm PasswordRequirements dùng chung Register/Reset, helper chung với validation/strength; sáu rule min8/max72/letter/digit/special/allowed chars, neutral/✓/✕ độc lập, không chỉ màu. Login không checklist/strength, message ngắn giữ legacy policy.
- File và chi tiết AUTH_ENHANCEMENT_PLAN §16; không backend/policy/input mutation, DB/email/full suite. 2 nhóm unit PASS, build122 modules PASS. Browser desktop/mobile NOT RUN, cần manual checklist typing/xóa/paste/IME và layout; Render proxy PENDING.
- Dừng chờ nghiệm thu; không commit/push/merge/deploy.

### Checkpoint trước — AUTH Final Adjustment ADJ01–ADJ04

- Branch feature/auth-enhancement, baseline7f93978; người dùng xác nhận manual desktop/mobile trước điều chỉnh PASS và hai email nhận được. Render proxy PENDING. Giữ mọi thay đổi chưa commit, không commit/push/merge/deploy/.env change.
- Đã triển khai ADJ01 shared automatic recovery thay alert, skip existing valid link và quota/cooldown trước token, CAS rollback khi gửi lỗi; ADJ02 backend login error codes/messages theo trạng thái DB; ADJ03 ASCII letter+digit+special8–72 cho create/reset, legacy login không hồi tố; ADJ04 bỏ link “Yêu cầu liên kết mới”. Enumeration risk theo yêu cầu đã ghi API docs; internal accepted marker mới không public.
- Targeted PASS: 1 frontend parity unit +10 backend Auth/adapter/guard unit +8 nhóm DB HTTP adjustment thật; syntax/build121 modules/whitespace PASS. 0 email thật; fixtures/buckets test cleanup. Không lặp toàn bộ AUTH Final. Danh sách file/bằng chứng/các giới hạn tại AUTH_ENHANCEMENT_PLAN §15.
- Còn manual local cho automatic recovery delivery, messages/fallback, IME/paste/password manager, reset expired/removed link và smoke desktop/mobile sau điều chỉnh. AT04 browser NOT RUN; không dùng xác nhận manual trước đây để tự nghiệm thu hành vi mới.
- Tiếp theo: dừng chờ người dùng nghiệm thu targeted; sẵn sàng review/commit khi được yêu cầu, không tự release; proxy verification và production-ready vẫn pending.

### Checkpoint trước — AUTH Final: 38 checks PASS, nghiệm thu còn phần thủ công

- 2026-12-17: branch feature/auth-enhancement, baseline 7f93978; người dùng xác nhận URI dev/test và mailbox cho 1 recovery+1 alert. Chạy DB riêng hackathonhub_auth_final_test, fixture/bucket của lượt này đã cleanup; không production/commit/push/deploy/.env change.
- PASS: 14 unit Auth/validation/provider/rate mock + 21 HTTP/DB real checks + 3 DB race/provider-failure checks = 38; 0 FAIL. Reset single-use/expiry/hash, JWT legacy/invalidation/isolation, lock5/5min/expiry/reset unlock, quotas HMAC, concurrent fail/reset và stale login không ghi đè reset đều đã chạy. Syntax 36 backend module/build121 modules/secret scan0 match đạt. Không test toàn dự án.
- Brevo accepted đúng 2 email, người dùng xác nhận đã nhận; Inbox/Spam/From/Reply-to chi tiết vẫn PENDING. Không log/lưu token/link/password/mailbox. Không gửi thêm; link fixture đã vô hiệu sau cleanup.
- T01–T12 bảng/bằng chứng tại [AUTH_ENHANCEMENT_PLAN §14](AUTH_ENHANCEMENT_PLAN.md#14-auth-final--essential-verification-2026-12-17): 7 nhóm PASS, 4 nhóm partial (browser/multi-instance chưa chạy), T10 BLOCKED do browser host unavailable. Render proxy PENDING. Chưa đủ P0/UI E2E để nghiệm thu toàn bộ/release.
- File thêm: backend/test/auth-enhancement.test.js, scripts/check-auth-final.js và check-auth-final-races.js; chỉ cập nhật hai docs, không bug runtime tái hiện cần sửa. Live script có opt-in và mailbox env, không chạy lại nếu chưa được phép thêm email.
- Tiếp theo: người dùng smoke desktop/mobile 1280/390, invalid/no POST/payload/confirm/toggle/strength/keyboard/loading/network; Save→login/register→redirect/sessionStorage/logout/ProtectedRoute/dashboard và xác nhận email metadata theo checklist §14. Chờ nghiệm thu, không tự deploy; Q13/Q14/gate MVP không đóng tự động.

### Checkpoint trước — Email migration Brevo: Implementation Completed, Verification Pending

- Nhánh feature/auth-enhancement, baseline 7f93978; bảo toàn A/B/C. Đã đổi adapter/config/env mẫu sang Brevo, giữ interface/template/security; không sửa .env thật hoặc gửi email. File và hướng dẫn tại AUTH_ENHANCEMENT_PLAN §13 / DEPLOYMENT_GUIDE mục Brevo migration.
- Người dùng xác nhận Brevo account/key transactional/Gmail sender verified và thử gửi độc lập thành công; chưa là Integration Testing HackathonHub. Không bắt buộc mua domain, lưu ý From rewrite/Spam.
- PASS kỹ thuật: syntax config/adapter/server; mock payload hai template, messageId/HTTP/provider/JSON/network/timeout và validation; rà runtime không còn Resend reference. Không DB/browser/delivery/full regression/build UI (không đổi frontend).
- Tiếp theo: người dùng cấu hình BREVO_API_KEY/EMAIL_FROM_NAME/EMAIL_FROM_ADDRESS và DB test riêng theo hướng dẫn; AUTH Final/delivery/proxy vẫn PENDING/NOT RUN. Không commit/push/merge/deploy; dừng chờ cấu hình, không hỏi secret qua chat.

### Checkpoint trước — AUTH Phase C: Implementation Completed, Verification Pending

- 2026-12-17: người dùng duyệt AUTH-Q04/AUTH07, chỉ kiểm tra kỹ thuật tối thiểu; hoãn DB/concurrency/email/browser/E2E/full regression đến AUTH Final. Branch `feature/auth-enhancement`, HEAD baseline `7f93978`; giữ thay đổi A/B chưa commit, không merge/cherry-pick/reset/commit/push/deploy.
- Đã triển khai: login 30/15 phút nguồn dùng chung MongoDB HMAC limiter; sai lần 5 khóa 5 phút, success/reset clear counter/lock, CAS revision chống stale update; alert claim nguyên tử/cooldown 30 phút, email thiếu/lỗi không gỡ khóa/retry; reset vẫn thu hồi JWT qua authVersion, khóa đơn thuần không thu hồi JWT. Frontend phản hồi 401 chung/429 nguồn, expose Retry-After; schema/API/env/docs đồng nhất. File/chi tiết tại [kế hoạch §12](AUTH_ENHANCEMENT_PLAN.md#12-auth-phase-c--implementation-completed-verification-pending).
- Kỹ thuật PASS: syntax 11 module backend, config defaults/reject invalid/missing HMAC/proxy true, app/service load, serialization/template assertions không DB/network; frontend build 121 modules, whitespace. Không chạy suite cũ/full hoặc DB/email/browser/online.
- HMAC secret giờ bắt buộc độc lập Resend; thiếu config từ chối startup, limiter DB lỗi 503. AUTH_TRUST_PROXY=false/socket-only (mode duy nhất), production IP verification PENDING, socket peer có thể gộp người dùng Render. Email delivery NOT RUN/BLOCKED (chưa xác nhận key/domain/mailbox), DB integration/concurrency NOT RUN; không coi implementation là bằng chứng race PASS. At-most-once alert attempt có thể mất delivery nếu crash sau claim.
- Checklist AUTH Final thống nhất A+B+C và điều kiện DB test/Resend/DNS/mailbox/origin/env/browser/staging proxy đã ghi tại kế hoạch §12. Q13/Q14/gate MVP và conflict tiềm năng AuthForm/docs với U06 giữ nguyên.
- Tiếp theo: dừng chờ yêu cầu AUTH Final; không tự nghiệm thu tổng thể. Chuẩn bị cấu hình riêng, không cung cấp secret qua chat; implementation sẵn sàng bắt đầu Final nhưng xác minh/delivery/proxy còn pending/blocked.

### Checkpoint trước — AUTH Phase B: implementation xong, kiểm thử đầy đủ hoãn AUTH Final

- 2026-12-17: người dùng cho phép B trước nghiệm thu A; chỉ kiểm tra kỹ thuật tối thiểu từng Phase, dồn DB/email/browser/responsive/regression/E2E đến AUTH Final sau C. C vẫn cần yêu cầu riêng. Branch `feature/auth-enhancement`, HEAD baseline `7f93978`, giữ mọi thay đổi chưa commit A/Planning; không merge/cherry-pick/commit/push/deploy.
- AUTH06: hai trang/routes recovery và link Login, fragment token bộ nhớ/xóa URL, success/logout tab; token hash một lần/15 phút, reset atomic + authVersion thu hồi JWT cũ, legacy version 0; email fetch Resend, recovery config + MongoDB quota/IP/email/cooldown ngay B. Strength UI bỏ hai đoạn hướng dẫn, giữ logic/policy. API/schema/docs cập nhật trước mã; danh sách file và chi tiết tại [kế hoạch §11](AUTH_ENHANCEMENT_PLAN.md#11-auth-phase-b--implementation-và-quy-trình-cập-nhật-2026-12-17).
- Kỹ thuật đạt: syntax sáu module, config missing/disabled assertion, app module load không DB/network; production build 121 modules, whitespace. Không chạy lại test A/full regression, không DB/browser/email/deploy. Mọi ma trận kiểm thử tồn A+B giữ tại kế hoạch §8/10/11 cho AUTH Final; chưa nghiệm thu PASS.
- AUTH-Q02 duyệt; Q03 chọn Resend nhưng cấu hình/delivery chưa xác nhận (NOT RUN/BLOCKED); Q04 chưa duyệt. Chuẩn bị DB test riêng, Resend key/sender/domain/DNS/mailbox được phép và origin trước Final, không gửi secret qua chat. Limiter đang dùng socket IP có thể gộp người dùng Render; xác minh proxy ở C/Final. Recovery mặc định disabled trả 503, bật thiếu config từ chối startup; .env thực tế không sửa.
- Tiếp theo: dừng chờ yêu cầu AUTH Phase C và quyết định AUTH-Q04. Không yêu cầu nghiệm thu A/B trước C theo quy trình mới, không tự chuyển. Q13/Q14/gate MVP và nguy cơ conflict AuthForm/docs với U06 giữ nguyên.

### Checkpoint trước — AUTH Phase A: đã triển khai, còn nghiệm thu

- 2026-12-17: người dùng duyệt kế hoạch/AUTH-Q01 và AUTH01–AUTH05, trực tiếp đảm nhiệm phần Auth giao U06, không chờ merge. Nhánh `feature/auth-enhancement`; fetch xác nhận origin/main vẫn `7f93978`. Giữ tài liệu chưa commit từ Planning; không merge/cherry-pick/commit/push/deploy.
- Đã làm: AuthForm split desktop/mobile, PasswordField hiện/ẩn riêng, PasswordStrength tư vấn, confirm, inline blur/submit/Unicode-byte validation, focus lỗi, pending guard và feedback; giữ Context/API/backend/JWT/sessionStorage, tăng an toàn redirect. File và chi tiết tại [AUTH_ENHANCEMENT_PLAN §10](AUTH_ENHANCEMENT_PLAN.md#10-kết-quả-thực-thi-auth-phase-a--2026-12-17).
- PASS: frontend unit 4/4 nhóm, backend Auth unit 6/6 (mock DB), production build 118 modules trên Node 24.24.0/Vite 8.4.3; whitespace. Không thay dependency/schema/env/backend.
- Browser chỉ xác minh trang register local render và nhãn qua Edge native. CTA ngoài vùng nhìn; sau đó công cụ báo user input nên dừng. Connector browser không khả dụng. Responsive/zoom/contrast/toggle/network/redirect E2E và DB integration chưa chạy, không báo PASS. URI hiện tại chưa xác nhận dev/test nên không kết nối; không dùng DB production.
- AUTH-Q01 đóng; AUTH-Q02–Q04 và Q13/Q14/gate MVP giữ nguyên. Có conflict tiềm năng AuthForm/tài liệu với U06; không kết luận U06 ngoài Auth đã hoàn thành.
- Tiếp theo: nghiệm thu thủ công và hoàn tất kiểm thử còn thiếu theo kế hoạch §10 trên DB test riêng. Chờ người dùng nghiệm thu A; chưa sẵn sàng kết luận hoàn tất gate A hoặc tự chuyển B/C.

### Checkpoint trước — Authentication Enhancement: chỉ phân tích và lập kế hoạch

- Phạm vi 2026-12-17: theo mục 8 yêu cầu người dùng, chỉ khảo sát và tạo [AUTH_ENHANCEMENT_PLAN](AUTH_ENHANCEMENT_PLAN.md); chưa viết mã chức năng hoặc cho phép AUTH Phase A/B/C.
- Git: working tree ban đầu sạch; fetch origin thành công, main = origin/main `7f93978` (merge PR #10); đã tạo `feature/auth-enhancement`. Không có commit sau PR #10 trên main tại thời điểm fetch. Không commit/push/merge/deploy.
- Đã khảo sát Auth frontend/backend và tài liệu liên quan. `origin/frontend-nhom-2@152121d` đã có show/hide + inline validation trong AuthForm (U06), chưa vào main; có nguy cơ conflict trực tiếp. Kế hoạch ưu tiên tái sử dụng/đồng bộ U06 trước A, ghi rõ lệch đếm Unicode giữa U06 và backend.
- Đề xuất: A UI/UX/confirm/strength/validation; B recovery qua Resend HTTPS, token hash một lần/15 phút, authVersion thu hồi phiên; C rate store MongoDB/counter nguyên tử/khóa 5 lần sai trong 5 phút và email cảnh báo. Tất cả chi tiết API/schema/env/policy mới chờ nghiệm thu tại kế hoạch, chưa sửa contract baseline.
- Vấn đề mở AUTH-Q01–Q04: phối hợp U06/UI, hợp đồng recovery/session, email/domain/mailbox test, ngưỡng rate/lock/proxy. Q13/Q14 và gate MVP cũ không thay đổi.
- Kiểm tra lượt này: đọc mã và diff nhánh, đối chiếu tài liệu; kiểm tra Markdown/link nội bộ và whitespace. Không chạy app/test/build/DB/browser hoặc gửi email vì chỉ thay tài liệu; chưa xác minh email service/proxy thực tế.
- Tiếp theo: người dùng nghiệm thu kế hoạch và xác nhận rõ AUTH Phase A. Không tự chuyển giai đoạn; cấu hình email và quyết định B/C chỉ chặn phần phụ thuộc, chưa cần cung cấp secret trong chat.

### Checkpoint trước — Product Enhancement gói U01–U04 + F01

- Phạm vi 2026-12-16: người dùng chọn gói khuyến nghị U01–U04 + F01 trong [PRODUCT_ENHANCEMENT_PLAN](PRODUCT_ENHANCEMENT_PLAN.md). Nhánh `feature/enhancements-p1` từ `main` `ef53c87`, rebase lên `ac67766` (merge PR #9 bàn giao); chỉ frontend, không đổi backend/schema/API/env/dependency; người dùng yêu cầu commit/push và mở PR, không deploy hoặc chuyển Phase.
- Đã làm: `components/{Button,Input,Loading,EmptyState,ErrorMessage}.jsx` hết TODO và dùng ở trang bị sửa; nhãn tiếng Việt thống nhất (nav “Tổng quan”, “Quản trị”, “Trưởng nhóm”), 404 trỏ về danh sách; navbar wrap gọn cho mobile; form Teams/Task chuyển sang grid `min-w-0`, select `truncate`; confirm trước khi xóa Task/xóa thành viên/bỏ lưu; Teams tách lỗi danh sách đội và lỗi lựa chọn cuộc thi, Hồ sơ tách success/error, Đã lưu có thông báo sau thao tác; `features/registrations/RegistrationsContext.jsx` đọc danh sách đã lưu một lần và SaveButton lấy trạng thái từ đó (sống qua reload), giữ `state.from` khi chuyển login↔register.
- Công cụ: cài Node 24.24.0 + npm 11.21.3 đúng pin (tarball nodejs.org, đối chiếu SHA-256) và MongoDB 8.0.14 (`--replSet rs0`, cổng 27018) để chạy backend thật `:5500` + frontend `:5190`; `.env` local tự sinh, bị ignore và đã xóa sau kiểm tra.
- Kiểm tra production build + preview `:5190` trên backend/DB thật (DB `hackathonhub_local`): PASS build 113 modules; đăng ký tài khoản mới qua UI → quay lại đúng `/hackathons/:id` (giữ `state.from` cả nhánh login→register); lưu cuộc thi → “Đã lưu”, reload giữ trạng thái, DB có registration `saved`; danh sách chỉ 1 `GET /api/registrations` (dev StrictMode gọi 2 lần, production 1 lần); bỏ lưu: hủy → 0 request, đồng ý → `DELETE 200`, DB còn 0 registration; đổi trạng thái → DB `preparing`; tạo đội + Task → Task `done` cho tiến độ 100% → hủy xóa không gửi request, đồng ý xóa `DELETE 200`, DB còn 0 Task; Tổng quan hiển thị số thật; 0 uncaught/0 console error; không tràn ngang ở 360/390/768/1280 cho danh sách, chi tiết, Đã lưu, đội, chi tiết đội, board, Tổng quan, Hồ sơ, 404.
- Giới hạn: kiểm chứng trên MongoDB local chứ không phải Atlas (Atlas online trả 403 cho origin `localhost`); chưa đo contrast, zoom 200% hoặc thử Safari/thiết bị thật. Dữ liệu E2E nằm trong DB local, không ảnh hưởng dữ liệu dự án; script kiểm tra tạm đã xóa.
- Blocker: không có. Nghiệm thu UI chi tiết vẫn thuộc người dùng.
- Ghi chú: `main` đã công bố dừng phát triển để bàn giao (PR #9) và coi đề xuất này là chờ chọn; người dùng/owner trực tiếp chọn và yêu cầu triển khai gói này trong session hiện tại, không chuyển Phase 7 và không mở Phase mới.
- Bổ sung cùng lượt (2026-12-16): kiểm chứng online thật — HTTPS FE/BE, health 200, CORS production 200 / origin lạ 403, SPA deep link 200, console 0 error trên site đang chạy; smoke Bỏ lưu (hủy → 0 request, đồng ý → `DELETE 200`) và link ngoài (`target=_blank`, `rel="noopener noreferrer"`) trên production build + DB thật. Ghi tại [6E](PHASE_6E_LIVE_VERIFICATION.md). Q13 đóng một phần (chưa Bỏ lưu trên DB online vì DB production rỗng); Q14 vẫn mở vì thiếu quyền Vercel/Render đọc build log; deployed commit chưa xác minh.
- Kiểm tra runtime pinned: backend `npm test` **28/28 PASS** dưới Node 24.24.0 + npm 11.21.3 (máy trước đó chỉ có Node 22.23.2); frontend build/preview cũng chạy dưới đúng bộ này.
- Tài liệu bàn giao hoàn thiện: [BAO_CAO_BTL](BAO_CAO_BTL.md) (bản nháp kỹ thuật, chưa có rubric Q03), [SLIDES_DEMO](SLIDES_DEMO.md) (dàn slide + kịch bản demo 10 phút + dự phòng), cập nhật bảng việc mở trong [HANDOVER](HANDOVER.md) §5 và link ở README. Chưa thu bộ ảnh/log minh chứng chính thức, chưa duyệt slide với nhóm.
- Tiếp theo: PR #10 chờ review/merge (merge `main` = deploy production, cần nhóm đồng ý); còn mở Q14, deployed commit, nghiệm thu UI chi tiết, rubric/deadline (Q03); chưa làm U05–U06/F02–F03/A01.

### Checkpoint trước — Technical Handover, dừng phát triển

- Phạm vi 2026-12-16: dừng tại checkpoint, chuyển Product Enhancement từ Phase 7 trở đi cho thành viên khác; chỉ bàn giao tài liệu, chưa cấp quyền triển khai Phase mới.
- Git trước sửa: sạch trên `main`, HEAD `ef53c87`, tracking origin/main không ahead/behind theo ref local; không fetch. Baseline mã MVP `743ec04`, chưa xác nhận deployed commit. Người dùng đã yêu cầu commit/push tài liệu qua nhánh `docs/technical-handover`; không merge hoặc deploy.
- Đã làm: [HANDOVER](HANDOVER.md) là điểm bắt đầu trên máy/tài khoản Codex khác; setup/runtime/env/Atlas, quyền và tách môi trường, chỉ mục đề xuất U01–U06/F01–F03/A01, việc nghiệm thu/BTL/slide/demo. README và AGENTS dẫn tới bàn giao; giữ kế hoạch chính thức và các gate.
- Kiểm tra: đối chiếu manifests/scripts/env templates/config; 49 link nội bộ không hỏng, bốn file UTF-8 hợp lệ, diff whitespace không lỗi; không thấy dấu hiệu credential theo mẫu trong tài liệu thay đổi. Không cài/chạy app/build/DB/browser/test; setup máy mới và online chưa được kiểm chứng lại. Chỉ sửa bốn file Markdown, không business code/commit/push/deploy.
- Blocker/gate: Q13 browser/console, Q14 runtime hosting và chi tiết T08 còn mở; chưa hoàn tất mọi gate Phase 6. Các đề xuất chưa được lựa chọn; Phase 7 tối đa một mở rộng sau T01–T08 và yêu cầu rõ ràng, chưa có Phase 8+ được phê duyệt.
- Tiếp theo: review nhánh/PR bàn giao trước merge, mời quyền riêng và chỉ định người nhận; người nhận xác minh setup, bổ sung nghiệm thu còn thiếu, chỉ thực hiện ID/phạm vi được giao. Minh chứng chính thức, báo cáo BTL, slide/demo vẫn chưa làm; dừng phát triển tại đây.

### Checkpoint trước — Product Review & Enhancement Planning

- Phạm vi 2026-12-16: review và lập kế hoạch theo yêu cầu người dùng; chỉ tài liệu, chưa triển khai hoặc chuyển Phase. Git sạch trước review.
- Đã làm: [PRODUCT_ENHANCEMENT_PLAN](PRODUCT_ENHANCEMENT_PLAN.md), đánh giá các trang đang định tuyến, Design System tối thiểu, phân loại UI/UX / Functional / Advanced, ưu tiên và tiêu chí hoàn thành. Khuyến nghị U01–U04 + F01, chờ người dùng lựa chọn.
- Kiểm tra: đọc tĩnh routes/layout/CSS, trang và component liên quan; đối chiếu API/DATABASE và kế hoạch. Không chạy app/browser/test/build/DB; không cài dependencies, sửa mã nguồn, commit/push/deploy. Responsive/contrast/usability chưa kiểm chứng trực quan; chưa xác nhận mã local trùng online.
- Blocker: không có cho lập kế hoạch; Q13/Q14 giữ mở như checkpoint trước, không phát sinh quyết định hợp đồng mới.
- Tiếp theo: chờ chọn ID/gói và xác nhận phạm vi triển khai; chưa thu thập minh chứng, viết báo cáo BTL/slide hoặc làm Advanced Feature.

### Checkpoint trước — Phase 6D Tài liệu và baseline MVP

- Phạm vi 2026-12-16: main đã fetch/sync `743ec04` (merge PR #7, gồm PR #6); working tree sạch, tạo `docs/mvp-delivery`. Chỉ tài liệu, không business code/test lại/commit/push/deploy hoặc Phase tiếp theo.
- Người dùng xác nhận đã triển khai và nghiệm thu online; cung cấp [frontend](https://hackathon-hub-web-project-20251.vercel.app/) / [backend](https://hackathonhub-api.onrender.com). Chưa có deployed commit hoặc kết quả chi tiết từng gate; không tự gán PASS online.
- Đã làm: [PHASE_6C_TEST_REPORT](PHASE_6C_TEST_REPORT.md) ghi xác nhận + ma trận T01–T08, README sửa placeholder/trạng thái cũ/routes/JWT/commands/link, DEPLOYMENT_GUIDE phân biệt cấu hình tham chiếu với hosting thực tế, kế hoạch cập nhật trạng thái. Baseline mã nguồn `743ec04`, chưa xác nhận trùng online; chưa tag/commit.
- Q13/Q14 giữ mở: thiếu browser/console và Node/npm hosting thực tế; nghiệm thu tổng quát không tự đóng hai vấn đề. Không blocker cho ghi nhận baseline tài liệu; chưa xác nhận đầy đủ T08 hoặc hoàn tất bàn giao toàn Phase 6.
- Kiểm tra 6D: đối chiếu routes/startup/config/manifests/Vercel/Render với docs; chỉ kiểm tra tài liệu/Git, không chạy lại app/build/DB/browser. Giữ báo cáo cũ theo thời điểm. Kiểm tra tĩnh: 5 Markdown UTF-8 hợp lệ, 43 link nội bộ tồn tại, diff whitespace PASS, chỉ Markdown thay đổi và một checkpoint hiện tại.
- Tiếp theo: người dùng bổ sung chi tiết nếu muốn đóng Q13/Q14, nghiệm thu tài liệu. Chưa thu thập minh chứng chính thức, viết báo cáo BTL/slide/demo hoặc triển khai Product Enhancement; dừng sau 6D.


### Checkpoint trước — Phase 6B Deployment Preparation

- Phạm vi 2026-12-15: fetch/sync main `8cc9137`, working tree sạch; tạo `feature/deployment-preparation`. Chỉ chuẩn bị Vercel/Render/Atlas, deploy branch main; không tài khoản hosting/deploy/commit/push/báo cáo BTL.
- Đã làm: vercel.json SPA/build; render.yaml Free/main/backend/health/env/manual deploy; production guards CLIENT_ORIGIN/API HTTPS; hai env.example; [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md), [PHASE_6B_TEST_REPORT](PHASE_6B_TEST_REPORT.md). Không đổi .env/dependencies/lockfiles/nghiệp vụ.
- Kiểm tra: 17 Foundation tests PASS; production build 109 modules PASS; Vercel localhost API bị chặn đúng; bundle API/config JSON PASS; preview 4 SPA routes + JS asset PASS, đã đóng. Không chạy lại T01–T07/DB integration không bị ảnh hưởng. Render YAML đối chiếu docs thủ công, chưa platform validation/online. Scan 13 file thay đổi/build không thấy configured secret; links/whitespace PASS.
- Bằng chứng 6A: đọc report tại `feature/mvp-integration` commit `ad146bd` (49 HTTP/Atlas + browser hai tài khoản), chưa merge vào main; không tự merge. Q13 browser khác/console sạch giữ mở.
- Q14: Vercel chỉ pin Node major, chưa bảo đảm exact patch/npm theo bộ đã chốt; cần xem build logs/quyết định nếu khác. Cần user tự cấu hình Atlas prod/user/allowlist, hosting env/domain và review/merge trước deploy. Không blocker chuẩn bị local; chưa đạt T08/hoàn tất Phase 6. Dừng sau 6B.
### Checkpoint trước — Phase 6A Integration & Security Review

- Phạm vi 2026-12-15: Phase 6A được yêu cầu; fetch origin, fast-forward main tới `8cc9137`, tạo `feature/mvp-integration` từ working tree sạch. Không commit/push/deploy/Phase 6B/báo cáo BTL.
- Đã làm: script `backend/scripts/check-mvp-integration.js`, đối chiếu báo cáo Phase 1–3/5 và checkpoint Phase 4 (không có report riêng), review authentication/authorization/ownership/validation/CORS/secrets. Không phát hiện lỗi ứng dụng cần sửa; không đổi mã app/env/dependency/lockfile.
- Kiểm tra mới: 49 HTTP/Atlas checks xuyên T01–T07 PASS; browser 2 tài khoản Member done → board 100% → Dashboard/reload → Leader thấy cùng trạng thái PASS; production build PASS. npm audit frontend all/backend prod: 0 advisory; scan 112 files/build không chứa configured secret. Xem [PHASE_6A_TEST_REPORT](PHASE_6A_TEST_REPORT.md) cho ma trận/bằng chứng tái sử dụng/giới hạn.
- Dữ liệu: test DB riêng, cleanup fixtures theo ID/email; harness browser tạm đã xóa. Browser dừng sau khi phát hiện input người dùng, tab test có thể còn mở; không điều khiển tiếp cửa sổ đang dùng.
- Q13: chưa xác nhận browser khác/console sạch theo gate Phase 6; UI Bỏ lưu/link ngoài chưa thao tác browser mới. Không còn blocker API/DB/build; chưa kết luận toàn Phase 6 hoàn tất. Tiếp theo: nghiệm thu Phase 6A và hoàn thành gate browser còn mở trong phạm vi được phép; chỉ sang 6B khi người dùng yêu cầu.


### Checkpoint trước — Phase 5 Registration & Dashboard: hoàn tất kỹ thuật, chờ nghiệm thu

- Phạm vi (2026-12-15): toàn bộ Phase 5 theo yêu cầu hiện tại. Git sạch trên `main` tại `6f2889b` (merge PR #4 Team/Task); tạo `feature/registration-dashboard` từ nền này. Checkpoint Phase 4 “chờ nghiệm thu” bên dưới là lịch sử trước merge. Không commit/push/deploy/chuyển Phase 6.
- Đã làm: Registration schema/index + 4 API, Dashboard API, `/my-hackathons`, `/dashboard`, SaveButton list/detail. Tái sử dụng Auth, helper validation, Team/Task/Hackathon, Axios, ProtectedRoute/layout; không dependency mới. Đã thông báo sửa chung app.js/App.jsx. Startup chờ unique index Registration trước listen.
- Quyết định: đóng Q06–Q08 phần Registration/Dashboard theo ủy quyền kỹ thuật (summary archived, record/list/deadline/recent shape, validation, ownership 404, DELETE lặp 404); [API_SPEC](API_SPEC.md) và [DATABASE](DATABASE.md). Q10 đóng theo trả lời người dùng: gồm Task quá hạn chưa done; sort/tie-break ghi rõ trong API_SPEC.
- Kiểm tra: 55 HTTP/Atlas checks T04/T07 + duplicate race PASS, 27 local/regression PASS; 16 Foundation tests PASS lại sau thay đổi startup; production build PASS. Browser Edge InPrivate: guest redirect, lưu, đổi status/reload, summary archived, Dashboard counts/overdue/recent, loading/empty/error/Offline/retry PASS. Chi tiết/giới hạn/cách nghiệm thu tại [PHASE_5_TEST_REPORT](PHASE_5_TEST_REPORT.md).
- Dữ liệu/môi trường: chỉ fixtures riêng trong `hackathonhub_auth_test`, đã cleanup, xác nhận 0 browser fixtures; startup Atlas thật/health 200/unique index PASS. Server :5005/:5177 và cửa sổ InPrivate test đã đóng, Network trả No throttling. Không đổi .env/lockfile, không ghi credential vào Git.
- Blocker: không còn quyết định nghiệp vụ/contract mở cho Phase 5. Tiếp theo: người dùng nghiệm thu hai màn hình và luồng bỏ lưu/link ngoài; UI chi tiết/mobile, E2E toàn hệ thống/deploy chưa thuộc kết luận Phase 5. Dừng trong phạm vi Phase 5.
- Rà soát cuối: whitespace, UTF-8/secret trên 24 file thay đổi/mới và source/build, 18 link tài liệu nội bộ PASS; script/metadata smoke tạm đã xóa.

### Checkpoint trước — Phase 4 Team & Task

- Phạm vi (2026-12-15): người dùng hủy Registration trong lượt này, xác nhận `IMPLEMENTATION_PLAN.md` là kế hoạch chính thức và cho phép toàn bộ Phase 4 Team/Task. Nhánh `feature/teams-tasks`; giữ thay đổi PROGRESS từ task trước. Không commit/push/deploy/chuyển Phase.
- Đã làm: models/router/controller Team/Task, middleware membership, unique index một đội/người/cuộc thi, transaction serialize thay đổi thành viên/Task; UI danh sách/tạo đội, thành viên, Task CRUD/status/board/progress/overdue. Tái sử dụng Auth/Axios/ProtectedRoute/layout, không thêm dependency. Điểm tích hợp `app.js`/`App.jsx` đã thông báo trước sửa.
- Chốt Q05/Q07/Q08/Q09 phần Team/Task theo trả lời người dùng: name 1–100, title 1–200, description mặc định rỗng/tối đa 10000, assignee/deadline required, cho quá khứ, status todo, 400/403/404, summary/timestamps, progress làm tròn; ghi tại API_SPEC/DATABASE. Q06–Q08 Registration vẫn mở để Phase 5. Q11/Q12 đóng: dùng số Phase trong kế hoạch chính thức (toàn hệ thống Phase 6).
- Kiểm tra: 26 regression Auth/Hackathon/Foundation PASS; 1 test validation Task PASS; production build PASS. `npm run test:teams` tại backend: 47 kiểm tra T05/T06 HTTP/Atlas thật PASS và hai race PASS (unique tạo đội, giao Task/xóa thành viên); cleanup giới hạn fixture PASS. Diff whitespace PASS. Script/metadata smoke tạm đã xóa; không credential trong mã nguồn, không đổi .env/lockfile.
- Browser smoke Edge native PASS: guest /teams → login; đăng nhập → đội/detail; hiển thị overdue; chuyển Task done; reload giữ done/progress 100%; mở /teams/:id/board. Chưa kiểm tra UI chi tiết/mobile hoặc toàn bộ CRUD qua browser; người dùng nghiệm thu UI. Connector browser không khả dụng, dùng skill computer-use; fixture test riêng, đã dọn cả lần xung đột cổng :5000, không chạm server có sẵn. Server smoke :5004/:5176 đã dừng.
- Tiếp theo: nghiệm thu /teams bằng Leader/Member/người ngoài; tạo đội, thêm tài khoản có sẵn, giao/sửa Task, Member chỉ đổi status việc mình, giao lại trước xóa thành viên; reload kiểm tra lưu DB. Chưa chuyển Phase 5; không còn blocker contract Phase 4, yêu cầu môi trường Atlas/replica set hỗ trợ transaction.

### Checkpoint trước — Phase 3 chờ nghiệm thu

- Workflow Lean (2026-12-15): chỉ cập nhật `AGENTS.md` và checkpoint này; đọc chọn lọc/tái sử dụng/MVP, test theo ảnh hưởng, giữ nghiệp vụ/bảo mật/phân quyền/DB Integration, browser smoke và luồng quan trọng, tài liệu/phản hồi ngắn. Đã rà soát nội dung và whitespace; không chạy lại test ứng dụng vì không đổi mã nguồn, không triển khai Phase mới.
- Q11 — Mốc kiểm thử toàn hệ thống: người dùng yêu cầu tập trung tại Phase 9, nhưng `IMPLEMENTATION_PLAN.md` hiện chỉ có Phase 0–7 (tích hợp/E2E ở Phase 6). Chưa có ánh xạ Phase 9; giữ các gate bắt buộc hiện tại, chỉ làm rõ ánh xạ khi cập nhật kế hoạch được yêu cầu. Không chặn cập nhật workflow này.
- Cập nhật: 2026-12-15 (Asia/Saigon). Người dùng cho phép toàn bộ Phase 3; nhánh `feature/hackathons`, giữ thay đổi AGENTS/PROGRESS từ task trước. Không commit/push/deploy hoặc chuyển Phase.
- Đã làm: sáu API Hackathon/model/validation, UI public list/detail/Admin CRUD mềm, seed 10 cuộc thi minh họa và script HTTP/Atlas. Tái sử dụng Auth/RBAC/Axios/layout. Không triển khai nút Lưu (Phase 5).
- Quyết định: người dùng đã xác nhận bộ quy tắc Q05/Q07 Hackathon trong chat; ghi tại [API_SPEC](API_SPEC.md) và [DATABASE](DATABASE.md). Phần liên quan module khác của các Q vẫn mở; không thêm endpoint archived detail/restore (Q06).
- Kiểm tra: 26/26 local tests, 53 HTTP/Atlas Hackathon checks, 25 Auth regression checks và production build PASS. Browser public/Admin CRUD, guest redirect/User 403, reload, mobile 400px, loading 3G/empty/Offline/retry PASS; chi tiết và giới hạn tại [PHASE_3_TEST_REPORT](PHASE_3_TEST_REPORT.md).
- Dữ liệu: đã seed 10 cuộc thi minh họa vào DB ứng dụng, không ghi đè dữ liệu sẵn có. Fixtures integration/browser trong DB test đã cleanup theo ID (0 còn lại), server test :5003/:5175 đã dừng. Không đổi .env/dependencies/lockfiles.
- Blocker: không còn blocker Phase 3. Browser connector lỗi đã xử lý bằng Edge native/InPrivate; profile thường có lỗi extension, không dùng để kết luận lỗi ứng dụng.
- Kiểm tra cuối: diff whitespace, UTF-8/literal nhạy cảm ở 29 file thay đổi/mới và 28 link tài liệu nội bộ PASS; đã xóa script/metadata browser tạm có credential test, không ghi credential vào Git.
- Tiếp theo: người dùng nghiệm thu theo báo cáo; không chuyển Phase 4, commit/push/deploy khi chưa có yêu cầu mới.

Quy ước checkpoint: cập nhật mục hiện tại sau mốc công việc/trước khi dừng, chỉ ghi trạng thái, file liên quan, kiểm tra thực tế/giới hạn, blocker và bước tiếp theo; dẫn báo cáo thay vì lặp chi tiết. Khi tiếp tục, đọc mục này và phần kế hoạch liên quan, kiểm tra Git thực tế; chỉ đọc lịch sử bên dưới khi cần đối chiếu. Quyền thực hiện luôn theo yêu cầu hiện hành của người dùng.

## Kiểm tra môi trường phát triển bổ sung (lịch sử trước Phase 1)

Kiểm tra ngày 2026-12-15 theo yêu cầu riêng của người dùng; không bắt đầu Phase 1.

- Windows x64, PowerShell 5.1.26100.10248; Git 2.55.0.windows.3 và VS Code 1.150.0 có trong PATH. VS Code trả phiên bản nhưng có cảnh báo Crashpad access denied trong môi trường kiểm tra; chưa kiểm tra thao tác GUI.
- Không tìm thấy node/npm/npx trong PATH; không thấy Node ở các vị trí cài phổ biến đã kiểm tra (Program Files/nodejs, local Programs/nodejs, Volta, nvm). Kết luận terminal hiện tại chưa sẵn sàng chạy Node/npm, không khẳng định máy hoàn toàn không có bản cài ở vị trí khác.
- Không tìm thấy mongod/mongosh trong PATH hoặc thư mục Program Files/MongoDB. MongoDB local không bắt buộc nếu nhóm chọn Atlas; chưa xác minh tài khoản, mạng hoặc kết nối DB.
- Hai package.json parse hợp lệ; không scripts/dependencies/node_modules/package-lock.json, env.example tồn tại, đúng giới hạn Phase 0. Chưa thể chạy dev/build/test ứng dụng.
- Git working tree sạch trước khi ghi bổ sung kết quả này; nhánh main theo dõi origin/main. Không fetch nên chưa xác minh trạng thái remote thực tế.
- AGENTS.md và PROGRESS.md đọc UTF-8 hợp lệ, không có ký tự thay thế; hiển thị sai dấu khi Get-Content mặc định không chứng minh file hỏng.
- Chưa cài đặt hoặc thay đổi PATH/execution policy; chưa chọn phiên bản thay nhóm. Cần chốt Q02 rồi chuẩn bị Node/npm trước khi chạy Phase 1; không cần MongoDB local nếu dùng Atlas. Không commit/push/deploy.

Cập nhật: 2026-12-15 (Asia/Saigon). Baseline: PDF v1.0, 13 trang. Người dùng đã cho phép Phase 1, cài công cụ/dependencies và kiểm thử local; yêu cầu dừng chờ khi cần cấu hình Atlas thật.

## Trạng thái Phase

| Phase | Trạng thái | Ghi chú |
| --- | --- | --- |
| 0 Project Initialization | Hoàn thành | Đọc nguồn, chuẩn hóa 9 Markdown, tạo skeleton/env/gitignore, kiểm tra tĩnh |
| 1 Nền tảng local | Hoàn thành - người dùng đã nghiệm thu | Atlas/health/UI thật, npm ci/build/15 test và test:atlas đạt; không tự chuyển Phase 2 |
| 2 Auth | Hoàn thành - người dùng đã nghiệm thu | 22 local tests, 25 Atlas integration checks và browser E2E đạt; không chuyển Phase 3 |
| 3 Hackathon | Có bằng chứng kỹ thuật; MVP online được nghiệm thu tổng quát | 26 local tests, 53 HTTP/Atlas checks, 25 Auth regression checks, browser/build PASS; xem báo cáo Phase 3 |
| 4 Team/Task | Đã merge PR #4 vào main | Nền Phase 5 theo yêu cầu hiện tại; T05/T06: 47 HTTP/Atlas + 2 race, 27 local/regression, build/browser smoke PASS |
| 5 Registration/Dashboard | Có bằng chứng kỹ thuật; MVP online được nghiệm thu tổng quát | T04/T07, build/browser smoke PASS; xem PHASE_5_TEST_REPORT |
| 6 Tích hợp/deploy/bàn giao | 6A/6B đã merge; 6C nghiệm thu tổng quát; 6D baseline tài liệu | Q13/Q14 và chi tiết T08 còn mở; báo cáo BTL/slide/demo chưa làm |
| 7 Mở rộng tùy chọn | Chưa chọn | Tối đa một sau T01-T08 |
| Enhancement P1 (U01–U04, F01) | Đã triển khai trên `feature/enhancements-p1`, đã push + mở PR, chờ nghiệm thu UI | Chỉ frontend; không deploy |

## Checkpoint Phase 2

Người dùng đã nghiệm thu Phase 2 thành công, cho phép commit với message `feat: complete phase 2 authentication and authorization`, push feature/auth và tạo PR vào main. Rà soát .gitignore, staged diff và credential trước commit. Không tự merge/deploy hoặc Phase 3; kết quả Git workflow báo lại trong chat. Các ghi chú chờ nghiệm thu/cấp quyền bên dưới là lịch sử checkpoint.

Checkpoint cuối: quyền test DB đã được cấp, 25 Auth integration checks PASS (validation/register/login/profile/JWT/RBAC/admin seed), cleanup chỉ user tự tạo. Browser E2E PASS trên frontend :5174/backend :5002 dùng hackathonhub_auth_test: guest redirect, register, reload/session, lưu profile, logout, login sai/đúng, User 403, Admin vào route khung, session bị thu hồi nhận 401/redirect, mobile 400px. Đã xác minh profile lưu thật và xóa đúng 2 browser fixtures, còn 0. Không sửa/xóa dữ liệu có sẵn, không drop database. Timed expiry 2h kiểm tra bằng JWT expired ở API/unit, không chờ 2h trong browser. Nội dung checkpoint bên dưới là lịch sử triển khai; blocker quyền đã giải quyết. Báo cáo cuối tại PHASE_2_TEST_REPORT.md, không commit/push/merge/deploy hoặc Phase 3.

Kiểm tra cuối sau cleanup: 22/22 local tests và 25 integration checks + cleanup PASS; build PASS; diff/credential scan cả source và frontend dist, document links PASS. Đã dừng hai server E2E :5174/:5002 và dọn metadata test cục bộ; không lưu test password vào browser hoặc tài liệu.

- Backend: User/schema/index email, bcrypt 12 rounds, JWT HS256 2h, auth/me/register/login, whitelist validation, RBAC, safe admin seed đã viết. Không tự nâng quyền tài khoản có sẵn. Chưa nghiệm thu.
- Frontend: Login/Register/Profile, AuthProvider, sessionStorage, Axios Bearer/401, expiry/logout, ProtectedRoute và Admin guard, navbar đã viết; production build PASS. Chưa kiểm tra browser.
- Q05/Q08 Auth đã được người dùng xác nhận: name 1–100, email ≤254, password ≥8 ký tự/≤72 byte; JWT secret ≥32 byte; response user {_id,name,email,role}; field lạ 400; /login,/register,/profile; ADMIN_NAME/ADMIN_EMAIL/ADMIN_PASSWORD.
- Blocker: Atlas ping PASS nhưng tạo index User trên database test bị từ chối (MongoServerError 8000). Đã yêu cầu readWrite riêng hackathonhub_auth_test; test chỉ cleanup các ID tự tạo, không drop DB hoặc xóa dữ liệu có sẵn. Chưa báo PASS integration Auth.
- Đã tách scripts/check-auth.js khỏi auto-discovery node --test; npm run test:auth gọi rõ ràng. Không commit/push hoặc Phase 3.
- Checkpoint kiểm thử: 22/22 local tests PASS; Atlas health integration PASS; frontend build sau sửa race PASS; secret scan/diff check PASS. JWT_SECRET trống đã được sinh cục bộ, không in hoặc ghi Git, URI giữ nguyên. Đã sửa race response cũ sau logout/đổi phiên. Chi tiết tiếp tục trong PHASE_2_TEST_REPORT.md; browser/integration ghi DB test vẫn chưa nghiệm thu. Đang chờ người dùng cấp quyền readWrite riêng hackathonhub_auth_test để tiếp tục.
Các đoạn checkpoint Phase 2 ở trên là lịch sử; trạng thái hiện tại theo bảng Phase và checkpoint đầu file. Phase 5 đã được phép theo yêu cầu hiện tại; Phase 6–7 chưa bắt đầu.

## Kết quả Phase 1 đến điểm dừng cấu hình Atlas

- Nhánh `setup/phase-1` đã tạo, bảo toàn 12 dòng PROGRESS chưa commit từ lượt trước; không commit/push/merge/deploy.
- Node portable 24.24.0 Windows x64 đã tải từ nodejs.org, đối chiếu SHA-256, cài LocalAppData/Programs/HackathonHub và thêm PATH người dùng. npm/npx 11.21.3; không cần UAC. Terminal/VS Code cũ có thể cần mở lại; dùng npm.cmd trên PowerShell.
- Frontend React 19.3.1, Vite 8.4.3, Tailwind 4.3.5, plugin-react 6.3.1, Router DOM 7.18.7, Axios 1.22.0. Backend Express 5.3.0, Mongoose 9.13.5, dotenv 18.0.10, cors 2.8.6, nodemon 3.1.11. Manifest pin direct versions, lockfiles thật; npm ls đúng; audit install cả hai 0 vulnerabilities tại thời điểm kiểm tra.
- UI Foundation/layout/routes placeholder, nút health với idle/loading/success/error; Axios chưa token. Backend env validation, CORS đúng origin, JSON/errors, chỉ listen sau DB connected; GET /api/health 200 đúng contract hoặc 503 khi DB disconnected. Không có bypass DB ở runtime.
- `npm test`: 15/15 đạt, success health dùng test double được ghi rõ; driver failure thật tới localhost không lộ URI/password. Frontend build/dev/preview đạt; HTTP SPA fallback 5 URL đạt. Edge desktop hiển thị đúng và nút khi backend chưa sẵn sàng báo chưa kết nối. Browser navigation bị dừng vì có thao tác người dùng; chưa kiểm tra mobile/console đầy đủ.
- Đã tạo `.env` cục bộ từ template với URI/secret trống; không đọc/ghi credential thật. Hai env bị ignore. Không Auth/API nghiệp vụ/model/seed/deploy. README và architecture/API cập nhật phần Foundation; hướng dẫn tại [ATLAS_SETUP](ATLAS_SETUP.md), bằng chứng tại [PHASE_1_TEST_REPORT](PHASE_1_TEST_REPORT.md).
- Lịch sử: lần thử cấu hình Atlas đầu bị từ chối xác thực (MongoServerError 8000), backend không listen. Người dùng đã tự sửa .env; không sửa credential thay người dùng hoặc in URI/host/user/password.
- Lượt kiểm thử cuối: Atlas kết nối và ping thật thành công; npm start và npm run dev đều chỉ listen sau DB connected. Health 200 đúng contract, CORS/preflight đúng. `npm run test:atlas` đạt ping/health 200 rồi 503 sau disconnect connection riêng; backend chính vẫn healthy. Không ghi dữ liệu hoặc triển khai model/seed/nghiệp vụ.
- npm ci thực ở cả hai thư mục giữ nguyên lockfile/.env; audit 0 vulnerabilities tại lần kiểm tra. 15/15 backend test sau clean install đạt; production build đạt. Dev/preview HTTP fallback 10 URL + production assets đạt.
- Browser desktop/Network thấy Axios health 200; /teams navigation/refresh đúng placeholder. Viewport mobile 400×901 hiển thị đúng. 3G hiện loading/nút disabled rồi success; Offline hiện error; khôi phục No throttling và retry success. Đã trả UI về desktop/No throttling. DevTools có runtime.lastError liên quan extension/profile; chưa kiểm tra profile sạch, không báo console tuyệt đối sạch. Không blocker Foundation còn tồn tại.
- **Phase 1 hoàn tất triển khai, kiểm thử kỹ thuật F01-F12 và được người dùng trực tiếp nghiệm thu thành công.** Chi tiết tại [PHASE_1_TEST_REPORT](PHASE_1_TEST_REPORT.md). Người dùng đã cho phép Git workflow bên dưới; không tự merge/deploy hoặc chuyển Phase 2.

## Git workflow sau nghiệm thu Phase 1

Người dùng đã nghiệm thu Phase 1 và cho phép commit với message `feat: initialize full-stack project foundation`, push nhánh `setup/phase-1` và tạo Pull Request vào `main` nếu có quyền. Không tự merge PR, không triển khai Phase 2. Rà soát staged diff và thông tin nhạy cảm trước commit; kết quả commit/push/PR báo lại trong chat.

## Khảo sát và kết quả Phase 0

- Repository ban đầu chỉ có README (tiêu đề và mô tả tiếng Anh) cùng PDF chưa được Git theo dõi; không có mã, manifest hoặc AGENTS hiện hữu. Giữ nguyên PDF và hai dòng README ban đầu, bổ sung tài liệu phía sau.
- Đọc nội dung đủ 13 trang bằng giải nén stream PDF và bảng ToUnicode với Python standard library có sẵn; không cài công cụ. Một số ký tự trong chú thích lệnh monospace không có Unicode mapping; không dùng chúng để suy diễn yêu cầu. Không có Poppler/pdfplumber/pypdf trong môi trường, chưa render/đối chiếu ảnh trang; đây là giới hạn kiểm tra hình thức, không báo đã kiểm tra trực quan.
- Tạo AGENTS, README cập nhật, 7 file docs bắt buộc; schema/API/quyền/owner có dẫn trang PDF. Ghi rõ phần còn thiếu, không chọn thay nhóm.
- Tạo đúng cây frontend/backend trang 2, file sở hữu module trang 6-10 là TODO, thư mục rỗng có .gitkeep. Manifest chỉ metadata, chưa dependencies/scripts/version công cụ. Chưa tạo cấu hình Vite/Tailwind phụ thuộc phiên bản; chưa có lockfile.
- Env mẫu dùng giá trị rỗng cho URI/secret, không credential. Không tạo `.env` thực, không cài package, không DB/Auth/business logic/UI hoàn chỉnh/deploy; không commit/push.

## Quyết định và căn cứ

| ID | Nội dung | Căn cứ / trạng thái |
| --- | --- | --- |
| D01 | PDF là baseline project; yêu cầu hiện tại giới hạn Phase 0 | Người dùng; PDF tự nói chưa phải rubric giảng viên |
| D02 | React/JS/Vite/Tailwind; Express CommonJS/Mongoose/MongoDB, một backend | PDF trang 2-3, đã thống nhất |
| D03 | JWT sessionStorage, quyền Admin độc lập Leader/Member | PDF trang 6, 8; thời hạn JWT chưa chốt |
| D04 | Archive Hackathon; không xóa đội/tài khoản; registration thủ công | PDF trang 5, đã thống nhất |
| D05 | Schema/API giữ tên trường/path; chi tiết thiếu ghi Q, không tự lấp | Yêu cầu người dùng |
| D06 | Phase 1-7 có gate, dừng sau mỗi Phase; lộ trình 4 tuần gốc giữ riêng | Đề xuất tổ chức triển khai, không đổi phạm vi |
| D07 | File khung chỉ TODO, manifest không deps/scripts; không scaffold/cài | Giới hạn Phase 0; scripts đích ghi ở ARCHITECTURE |
| D08 | Ví dụ list {data:[...]} trang 4 là envelope minh họa; list thật {data:{items,total,page,limit}} | Hợp đồng chi tiết trang 7; cần nhóm biết để tránh dùng sai |
| D09 | Người dùng chốt bộ phiên bản Phase 1, cho phép cài và chọn MongoDB Atlas | Đã xác nhận; phiên bản thực tế ở README/lockfiles |
| D10 | Health 503 khi DB disconnected, JSON limit 100kb/413; lỗi startup generic không log URI | Quyết định hạ tầng Phase 1, không đổi endpoint nghiệp vụ |
| D11 | test:atlas là integration check gọi tường minh, chỉ ping và kiểm tra health 200/503 với connection riêng; npm test không cần Atlas | Đã thực thi đạt, không ghi dữ liệu |
| D12 | Q05/Q07 Hackathon đã được người dùng chốt: required/limits/optional null, whitelist PATCH, pagination/query/sort, ID 400, archive idempotent/PATCH archived 404; admin list cùng shape public, record đầy đủ | Chat Phase 3 ngày 2026-12-15; chi tiết API_SPEC/DATABASE. Các phần của Q thuộc module khác vẫn mở |

## Vấn đề cần thống nhất

Các mục chưa ghi đã chốt vẫn mở. Phần Hackathon của Q05/Q07 và record/admin list shape đã đóng theo D12; Auth theo checkpoint Phase 2. Các dòng Q dưới đây tiếp tục áp dụng cho phần còn lại, không yêu cầu chốt lại quyết định đã xác nhận. Chốt trước phần triển khai phụ thuộc và cập nhật đồng bộ tài liệu.

| ID | Nội dung chưa rõ / thiếu | Người phối hợp / trước khi |
| --- | --- | --- |
| Q01 | Tên 4 thành viên, URL repo/quyền collaborator; hậu tố học kỳ 20251 hay 20261 | Cả nhóm; giữ tên hiện tại, trước bàn giao |
| Q02 | Đã chốt và cài bộ phiên bản ở README; Tailwind 4 qua Vite plugin, hai lockfiles thật | Đóng cho Phase 1; không tự nâng major |
| Q03 | Deadline/rubric thật, ngày bắt đầu kế hoạch 4 tuần; hai tài liệu tham khảo chưa cung cấp | Cả nhóm/giảng viên; trước chốt lịch/bàn giao |
| Q04 | Atlas cục bộ đã cấu hình và kiểm tra thành công; credential do người dùng quản lý. Host FE/BE, DB test nghiệp vụ, hạn mức và nguồn/tính năng mở rộng vẫn chưa chốt | Không chặn Foundation; chốt DB test trước kiểm thử nghiệp vụ, hosting trước deploy |
| Q05 | Required/default/nullable và độ dài từng field; allowlist PATCH chính xác; default Task status; validation ngày/giới hạn text; có cho Task deadline quá khứ không | Owner model + TV2; trước model/API tương ứng |
| Q06 | Đóng Phase 5: summary Team/Registration đủ xem dữ liệu cũ; public archived detail vẫn 404, không thêm full detail/restore | Theo ủy quyền kỹ thuật người dùng; API_SPEC |
| Q07 | Đóng phần Registration/Dashboard Phase 5: ID sai 400; không sở hữu/không tồn tại 404 kể cả Admin; DELETE lặp 404; list/tie-break và now theo API_SPEC | Phần Auth/Hackathon/Team đã chốt ở các Phase trước |
| Q08 | Đóng phần Registration/Dashboard Phase 5: record/summary/deadline/recent shape, whitelist body/query theo API_SPEC | Phần Auth/Hackathon/Team giữ quyết định trước |
| Q09 | Quy tắc một đội/người/cuộc thi kiểm tra backend có race; mức bảo đảm concurrency trong MVP và giải pháp trước mở rộng | TV2/TV3; trước nghiệm thu cạnh tranh đồng thời, không tự thêm transaction |
| Q10 | Đóng: người dùng xác nhận gồm Task quá hạn chưa done (2026-12-15); deadline dueDate tăng/type tăng/_id tăng, recent updatedAt giảm/_id tăng; progress làm tròn theo Phase 4 | Chat Phase 5; API_SPEC |

## Kiểm tra nghiệm thu Phase 0

- Kiểm tra đủ 9 Markdown bắt buộc và các thư mục PDF; package.json parse được, không dependencies/scripts.
- Kiểm tra link Markdown nội bộ trỏ file tồn tại; các file source chỉ comment TODO, không import/require/listen/connect/API thực thi.
- Kiểm tra git diff --check và diff README; PDF không sửa. .gitignore che env thật và thư mục generated, vẫn theo dõi env.example/.gitkeep.
- Đối chiếu đủ 26 endpoint theo bảng PDF: Auth 4, Hackathon 6, Team 5, Task 5, Registration 4, Dashboard 1, health 1; không đếm biến thể query thành endpoint.
- Chưa chạy build/unit/integration/E2E/T01-T08 vì chưa có ứng dụng hoặc dependencies. Không dùng kết quả kiểm tra tĩnh thay cho nghiệm thu chức năng.

Kết quả thực tế: PASS đủ 9 Markdown, 14 link nội bộ, 2 manifest JSON hợp lệ, 45 file source chỉ comment TODO và các thư mục theo PDF; 25 endpoint nghiệp vụ + health = 26. `git diff --check` không báo lỗi. Đã kiểm tra `.env`/node_modules/dist bị ignore, `.env.example` và `.gitkeep` không bị ignore. Không có lockfile hoặc `.env` thực. Kiểm tra nội dung file mới không có whitespace cuối dòng. Tổng cộng 63 file mới và 1 README bổ sung (không tính PDF có sẵn). File trích xuất tạm đã được dọn, PDF nguồn giữ nguyên. Phase 0 hoàn thành; dừng, không chuyển Phase 1.
