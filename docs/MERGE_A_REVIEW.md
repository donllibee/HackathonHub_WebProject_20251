# MERGE A — Branch Review & Conflict Analysis

Ngày review: 2026-12-18. **Branch Review Completed — Integration Approval Pending.** Chỉ phân tích Git/source và ghi tài liệu; chưa thực hiện tích hợp.

## 1. Baseline và điểm cần xác nhận

| Mục | Kết quả đã kiểm tra |
| --- | --- |
| Source | `origin/frontend-nhom-2`, `152121d10488cb6dbfba0ba69c0c7eedde6dcedf` |
| Target ghi trong yêu cầu | `frontend-nhom-2`, hiện remote cũng tại `152121d10488cb6dbfba0ba69c0c7eedde6dcedf` |
| Baseline phân tích Auth/Profile hiện tại | `main` = `origin/main` = `7da56877f5fac9ad9d0a27f04a54847f98aa73f8` |
| Common ancestor nếu target là main | `7f939782e88745b81d0799c2184f854f0154ea64` |
| Nếu giữ nguyên target đã ghi | Source = target; merge base chính là source SHA, không có thay đổi để tích hợp |
| Working tree ban đầu | Sạch; branch `main`; không checkout source |
| Fetch | `git fetch origin main frontend-nhom-2` thành công; source SHA khớp |
| PR | Chưa xác minh PR của source; URL compare không xác định một PR ID |

**MERGE-A-Q01:** target ghi trùng source, mâu thuẫn với mục tiêu bảo toàn Auth/Profile Enhancement. Đã hỏi người dùng xác nhận; mọi phân tích xung đột bên dưới áp dụng có điều kiện cho target `main`. Chưa được coi main là target đã duyệt.

## 2. Lịch sử và phạm vi thực tế

- Source-only: đúng một commit `152121d` — “them frontend cho UC5 6 va F02 F03”, author Bitayto, 2026-12-17. Parent/common ancestor là `7f93978` (PR #10).
- Main-only: `1cb5252` Auth Enhancement → `f361028` merge PR #11 → `1ab9eff` Profile Enhancement → `7da5687` merge PR #12. Hai phía lần lượt 4 và 1 commit riêng.
- Base→source: 12 file sửa, +242/−74; 10 application frontend files, 2 Markdown. Không thêm/xóa/đổi tên file; không backend/API client/route/config/env/dependency/lockfile/test changes.
- Base→main: 115 file, +4564/−121. Đã đọc diff liên quan Auth/Profile/TeamDetail và phụ thuộc trực tiếp, không audit toàn bộ 115 file.
- Cả hai phía sửa: `docs/PROGRESS.md`, `frontend/src/features/auth/AuthForm.jsx`, `frontend/src/pages/Profile.jsx`, `frontend/src/pages/TeamDetail.jsx`.
- Tám file còn lại source sửa nhưng main giữ nguyên so với base: PRODUCT_ENHANCEMENT_PLAN, Filters, HackathonCard, HackathonForm, Dashboard, HackathonDetail, MyHackathons, Teams.

Nguồn diff chính: `git diff 7f93978 152121d -- <path>` và `git diff 7f93978 main -- <path>`. Không dùng riêng tip-to-tip diff để quy thay đổi main thành xóa của source.

## 3. Findings và logical conflicts

1. **Cao — không thay AuthForm bằng source.** Source `AuthForm.jsx:19–51` dùng policy cũ chỉ min8/72 byte, đếm UTF-16 `.length`, không confirm/requirements/strength, không pending ref, không ưu tiên onboarding và dùng kiểm tra redirect đơn giản hơn. Target có `authValidation.js`, PasswordField/Requirements/Strength, confirm, focus lỗi, pending guard và xử lý account-created/session failure; `AuthForm.jsx:48` ưu tiên wizard. Bản source sẽ gây validation UX sai và mất luồng mới. Backend vẫn enforce policy/guards; không kết luận thay UI tự nó vô hiệu hóa backend security.
2. **Cao — không thay Profile bằng source.** Source `Profile.jsx:7–30` vẫn dùng PATCH `/auth/me` + `setUser` để cập nhật tên. Endpoint legacy còn tồn tại nhưng luồng này không thay được Profile API/revision/409/session guards hiện tại. Sẽ mất Personal/Admin tabs, shared editor/statistics/activity/privacy/owner preview và đồng bộ identity/avatar; không khôi phục completion card hoặc Security tab đã bỏ.
3. **Cao — TeamDetail phải tích hợp thủ công.** Target thêm ProfileLink/Avatar ở member và assignee, email/confirmation/select chỉ hiển thị khi DTO có email. Source `TeamDetail.jsx:54` trả lại name/email trực tiếp, và đoạn task card bỏ ProfileLink. Lấy toàn file sẽ mất public profile navigation/avatar và hiển thị dấu phân cách/email `undefined` khi privacy ẩn email. Backend DTO vẫn bảo vệ email; không có bằng chứng source làm lộ email đã bị backend loại.
4. **Vừa — vòng đời editor Task cần adaptation.** Source `TeamDetail.jsx:16–28` reset editing/editorOpen mỗi lần revision đổi; mọi mutation thành công tăng revision. Nếu đang soạn Task rồi đổi status Task khác, editor sẽ đóng và mất draft. Target vốn cũng reset editing/remount form khi reload; source đưa thêm hành vi đóng editor. Cần xác định hành vi pending/cancel/focus sau save/error trước tích hợp, tránh đóng một editor mới mở khi request cũ kết thúc.
5. **Thấp/vừa — F03 có giới hạn navigation.** Source HackathonCard chỉ lưu search, HackathonDetail chỉ chấp nhận chuỗi bắt đầu `?` và ghép về `/`; phù hợp public list hiện tại, không bảo toàn một origin route tùy ý. Không thêm global storage. Cần kiểm tra query/page, error-back, direct detail, reload/history và Save→login→onboarding; không hứa context tồn tại qua mọi luồng Auth.
6. **Vừa — tài liệu source không phải trạng thái hiện tại.** PRODUCT_ENHANCEMENT_PLAN tự merge được nhưng sẽ nói P2 đã triển khai trong workspace và “chưa commit/push” dù source đã có commit; PROGRESS còn đưa claim kiểm thử cũ. Không nhập checkpoint này làm bằng chứng target đã nghiệm thu. Giữ provenance lịch sử trong report, chỉ cập nhật trạng thái theo MERGE B thực tế.
7. **Phạm vi — F02/F03 ngoài nhãn U05/U06 cần phê duyệt rõ.** F02 thực tế lọc title/assignee/overdue ở Task, không có status select riêng (board đã chia theo status); tìm title/status ở Đã lưu. Không tự bổ sung status dropdown hoặc mở rộng backend để khớp đề xuất cũ.

## 4. Phân loại logical changes

Tất cả source changes trong bảng thuộc `152121d`; đường dẫn frontend tương đối từ `frontend/src/`. KEEP là khuyến nghị tương thích qua static review, chưa là browser acceptance hoặc quyền triển khai.

| Feature | File/Component | Source Change | Target Implementation | Classification | Reason | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| U05 | features/hackathons/HackathonCard.jsx | Badge open/closed, deadline/CTA hierarchy | Card cũ, cùng props/API | KEEP | Giá trị mới, không đổi SaveButton | Thấp; responsive/deadline boundary |
| U05 | pages/HackathonDetail.jsx | Badge, CTA gần đầu, metadata panel | Detail cũ, cùng API | KEEP | Tái dùng presentation, giữ rel an toàn | Thấp; layout/link/save |
| U05 | features/hackathons/HackathonForm.jsx | Mount scroll/focus title | Admin key theo item/new | ADAPT | Hữu ích; kiểm focus chuyển item, reduced motion, mobile | Thấp/vừa |
| U05 | pages/TeamDetail.jsx — editor | Mặc định đóng, mở Create/Edit, focus, đóng sau save | Form luôn mở, reload reset editing | ADAPT | Giữ logic quyền; xử lý lifecycle/draft/focus | Vừa |
| U05 | pages/TeamDetail.jsx — progress/columns | done/total bar, column counts | % toàn bộ tasks, 3 cột | ADAPT | Giữ progress toàn bộ, counts theo filtered rows có nhãn rõ | Thấp/vừa |
| U06 | features/auth/AuthForm.jsx — toggle/field errors | Hiện/ẩn + aria, inline validation | PasswordField + helper + blur/submit errors | SKIP | Target đã bao phủ và mở rộng | Cao nếu thay toàn file |
| U06 | features/auth/AuthForm.jsx — validate/submit/redirect | Policy cũ, không confirm/onboarding | Policy hiện tại + safe target + pending/session handling | REJECT | Không tái nhập architecture cũ | Cao |
| U06 | pages/Profile.jsx — inline name/feedback | Trim/name error, success/error | Shared ProfileFields/errorsFor, validatePatch, save/cancel/409 | SKIP | Target đã có tương đương mạnh hơn | Thấp nếu bỏ qua |
| U06 | pages/Profile.jsx — legacy save/shell | PATCH auth/me + setUser, 1 form | Revisioned profile API, identity sync, User/Admin views | REJECT | Mất Profile Enhancement nếu thay | Cao |
| U06 | features/hackathons/Filters.jsx | Chủ đề exact-match hint, active summary, border/layout | Form query hiện tại | KEEP | Không đổi query contract/search semantics | Thấp; long text/mobile |
| U06 | pages/Teams.jsx | Pagination cạnh select + total pages | Pagination tách khỏi form | KEEP | Cùng page/50/optionsBusy handlers | Thấp/vừa; đổi page/selection |
| F02 | pages/MyHackathons.jsx | Local title/status filters/reset/no-match | RegistrationsContext list, không filter | REVIEW | Mới và tương thích; cần duyệt phạm vi | Vừa; mutation khi filtered |
| F02 | pages/TeamDetail.jsx — filters | Local title/assignee/my work/overdue/reset | Toàn bộ tasks đã tải, 3 cột | REVIEW | Mới; sau duyệt phải adapt trên target | Vừa; filter empty/counts |
| F03 | features/hackathons/HackathonCard.jsx + pages/HackathonDetail.jsx | state.fromSearch + backTo | Back link luôn `/` | REVIEW | Mới, hợp public list; hai file phải đi cùng | Thấp/vừa; history/refresh |
| F03 | pages/Dashboard.jsx | Stats/empty links + hierarchy | Cùng stats/API, chưa có các CTA | REVIEW | Reuse routes thật, không Task deep-link mới | Thấp |
| Profile | pages/TeamDetail.jsx — member/assignee rendering | Source name/email trực tiếp | ProfileLink/Avatar + conditional email | REJECT | Giữ implementation target ở cả 3 vị trí | Cao nếu overwrite |
| Shared | Button/EmptyState consumers mới | Import component có sẵn | Button hỗ trợ secondary/text, mặc định type=button; EmptyState tương thích | KEEP | Giữ component hiện tại, không copy baseline cũ | Thấp; visual checks |
| Docs | docs/PRODUCT_ENHANCEMENT_PLAN.md | Đánh dấu toàn P2 đã làm | Main chưa ghi nhận tích hợp source | ADAPT | Chỉ đánh dấu logical changes được duyệt/đã làm | Vừa; false status |
| Docs | docs/PROGRESS.md | Chèn checkpoint P2, đổi lịch sử P1 | Checkpoint Auth/Profile mới hơn | REJECT | Không lấy checkpoint source đè current; ghi evidence mới | Vừa |

## 5. Git conflicts và security protection

`git merge-tree --trivial-merge 7f93978 main 152121d` (chỉ xuất phân tích, không checkout/index/worktree merge) cho conflict markers ở đúng 4 file: PROGRESS, AuthForm, Profile, TeamDetail. AuthForm và TeamDetail mỗi file có 2 vùng marker; hai file còn lại mỗi file 1 vùng. Đây là dự báo theo three-way trivial merge; chưa chạy merge thực tế/ORT nên không coi là kết quả một lần tích hợp.

Logical conflicts vẫn áp dụng cho file tự merge, đặc biệt tài liệu trạng thái và phụ thuộc qua shared components/navigation. Source không sửa App.jsx, AuthContext, Navbar, Login/Register wrappers, PasswordField/Requirements/Strength, recovery/reset pages, backend auth/security/mail hay Profile modules mới. Do đó không quy việc những file này vắng trên source là source chủ động xóa chúng.

MERGE B phải giữ nguyên: backend lockout/rate limiter/authVersion/JWT invalidation/Brevo; password policy/create vs legacy login; forgot/reset và account security/password/email/logout-all; safe redirect/onboarding priority/guards; AuthContext session/generation/revision guards; Personal/Admin/Public Profile, privacy/access matrix/owner preview, account dropdown và `/account/security`; Team membership/ownership/backend DTO. Không thêm storage hoặc request theo từng Avatar, không phục hồi UI đã supersede.

## 6. Chiến lược và kế hoạch MERGE B đề xuất

**Manual Component Integration + Selective Patch trên baseline target đã xác nhận.** Một commit source trộn KEEP/REJECT/REVIEW nên không chọn standard merge hoặc cherry-pick toàn commit. Không lấy nguyên AuthForm/Profile/TeamDetail. Có thể chuyển các hunk độc lập ở file target chưa sửa; TeamDetail tích hợp theo logical changes trên bản hiện tại. Không cần refactor hệ thống/dependency/backend/API mới.

1. Xác nhận Q01 và logical scope; kiểm tra lại status/target/source SHA. Nếu refs thay đổi, cập nhật đúng phần phân tích bị ảnh hưởng. Tạo nhánh tích hợp từ target khi MERGE B được yêu cầu.
2. Tích hợp U05/U06 độc lập: Filters, card/detail presentation, Teams pagination, HackathonForm focus. Giữ SaveButton/URL/query contract.
3. Adapt TeamDetail editor/progress/counts trên target; giữ ProfileLink tại member/assignee, conditional email tại display/select/confirmation, quyền leader/member, request abort/error handling. Không copy whole file.
4. Chỉ nếu được duyệt: F02 MyHackathons/Task filters; F03 card+detail state đi cùng, Dashboard CTA. Counts cột theo kết quả lọc; progress luôn toàn bộ tasks. Không thêm API filter hoặc global state.
5. Cập nhật PRODUCT_ENHANCEMENT_PLAN và checkpoint theo kết quả thực tế; ghi nguồn `152121d`/Bitayto và mapping logical changes → file/hunk trong PR description. Không nhập các claim kiểm thử cũ.
6. Chạy targeted checks/build/smoke sau implementation, ghi PASS/FAIL/NOT RUN thật. Dừng ở kết quả reviewable; commit/push/PR/merge/deploy vẫn cần yêu cầu tương ứng.

**Truy vết đóng góp:** patch/manual integration không làm source commit trở thành ancestor của target. PR/commit được yêu cầu sau này cần ghi source SHA, tác giả và phần được tái sử dụng/adapt; có thể dùng co-author nếu phù hợp quy ước nhóm và xác nhận thông tin. Không dùng merge rỗng/ours để tạo cảm giác đã nhận toàn source; không viết lại lịch sử source. Standard merge giữ ancestry tốt hơn nhưng kéo nhiều phần đã supersede và tăng rủi ro sai resolution.

### Targeted regression và acceptance criteria cho MERGE B

| Nhóm | Kiểm tra cần chạy sau thay đổi |
| --- | --- |
| Discovery/Admin | Public query/topic exact-match/page/reset → detail → back ở title và CTA; direct detail/error-back/refresh; open/closed deadline; Save guest/login/onboarding; external links; Admin create/edit focus/cancel/save/error |
| Teams/Task | Pagination 1/last/no options/loading/error/selection; leader create/edit/cancel/save/fail/pending; member chỉ own status, outsider/Admin nonmember denied; empty/filtered no-match/reset/overdue excludes done; counts/progress; ProfileLink/avatar/email omitted; focus/editor refresh |
| Registrations nếu F02 | Title/status kết hợp, archived/missing hackathon, clear/no-match, status/remove/reload khi đang lọc; shared SaveButton state giữ đúng |
| Dashboard nếu F03 | Zero/nonzero/loading/error, stats giữ nguyên, CTA routes đúng; không hứa Task detail focus |
| Auth/Profile regression | Các unit hiện hữu authValidation, Profile D/G và các source assertions thực sự chịu ảnh hưởng; smoke login/register/onboarding, Profile→Public và account/security/dropdown. Không rerun toàn AUTH Final/DB/mail nếu implementation này không đổi các module đó |
| Build/UI | Frontend production build; desktop/mobile 1280/390 và keyboard/focus/overflow/loading/empty/error/busy. Smooth scrolling tôn trọng reduced motion nếu adapt |

Nghiệm thu: chỉ logical scope được duyệt; không conflict markers/undefined email; không mất Auth/Profile invariants; không thay backend/API/dependency; filters trên dữ liệu đã tải, reset/no-match rõ; ghi test thực tế và giới hạn. Những ca quyền/DB cần storage thật không được thay bằng mock hoặc claim từ build; dùng bằng chứng module còn hiệu lực và chạy thêm integration có điều kiện test phù hợp nếu thay đường đi nghiệp vụ. Không đóng Q13/Q14/T08 hoặc PROFILE Final từ lượt này.

## 7. Kiểm chứng thực tế và quyết định còn chờ

- Đã chạy: status/branch/ref verification; fetch; source commit metadata/history; merge bases (main và target literal); source-only/target-only log; base→source/base→main name-status/stat và diff chọn lọc; conflict marker prediction; đọc consumer/DTO/Auth/Profile phụ thuộc trực tiếp.
- Source checkpoint ghi build114 modules PASS là bằng chứng lịch sử của source, không phải test được chạy lượt này. Không chạy app/build/tests/browser/DB/email vì không sửa application và không tạo kết quả tích hợp. Chưa xác minh interactive UX, thực tế DB hoặc ORT merge.
- Rủi ro tổng thể: **cao nếu merge/cherry-pick/copy cả file; vừa với manual integration được đề xuất**, phần lớn ở TeamDetail draft/lifecycle/privacy navigation và phạm vi F02/F03. U05/U06 presentation độc lập thấp hơn nhưng vẫn cần UI acceptance.
- **Q01:** xác nhận target main hay giữ frontend-nhom-2 (nếu giữ target literal thì no-op).
- **Q02:** duyệt tập KEEP/ADAPT U05/U06 và bỏ AuthForm/Profile legacy theo bảng; duyệt cách xử lý TeamDetail draft khi mutation/reload.
- **Q03:** nhận thêm F02, F03 (có thể duyệt riêng từng logical change) hay hoãn; không coi review là quyền mở rộng.
- **Q04:** chỉ sau quyết định trên và yêu cầu MERGE B rõ ràng mới triển khai; chưa có quyền commit/push/merge/deploy.

**MERGE A — Branch Review Completed — Integration Approval Pending.** Dừng; không tự bắt đầu MERGE B.
