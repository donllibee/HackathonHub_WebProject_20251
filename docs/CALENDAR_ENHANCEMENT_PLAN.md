# Lightweight Calendar Enhancement — CAL0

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

## CAL1 implementation — 2026-12-20

**CAL1 — CALENDAR DATA INTEGRATION COMPLETED — RUNTIME VERIFICATION PENDING.** Branch `feature/calendar-enhancement` tạo từ HEAD `85a575c682883537900f2c85fa0168882185607f`. MyTasks API/client/page đã có trong baseline; giữ local docs/deletions.

- **CAL-B01 RESOLVED (source):** theo phê duyệt, Team Hackathon summary thêm optional endDate bằng batch projection sẵn có. Không N+1/schema/index/auth/detail/archive policy changes; không gọi Hackathon Detail; thiếu ngày bỏ mốc kết thúc.
- `loadCalendar.js` reuse getSchedule/teamsApi.list/getMyTasks, lấy đủ pages limit50/due_asc/all statuses theo local month range [from,to). Validate metadata/count/duplicate ID, rescan cả nguồn tối đa một lần nếu phát hiện biến động rồi báo retry. Không publish partial batch. Offset pagination vẫn không bảo đảm snapshot khi total không đổi.
- `calendar.js` mở rộng event model category/type/taskId/team context/status/href, Map dedup Hackathon ID:type và Task ID:deadline, saved status ưu tiên. Reuse local date/group/format helpers. Range từ đầu tháng local tới đầu tháng sau vì grid hiện không render event ngoài tháng.
- `Schedule.jsx` dùng session-keyed workspace + abort/token/generation/sequence/range-key guards. Re-entry/retry/month change refresh cả nguồn. Loading/error không giữ dataset thiếu/cũ; empty guard xét cả ba nguồn. Giữ layout/controls/agenda; dùng model href tối thiểu để Task không đi nhầm Hackathon. Màu/legend/context links đầy đủ/copy-count/filters/responsive để CAL2. Không đổi MyTasks workflow hoặc shared Auth/hook/App.jsx/app.js/env.
- Files source: backend/src/controllers/team.controller.js; frontend/src/pages/Schedule.jsx; frontend/src/features/schedule/calendar.js; loadCalendar.js (mới). Docs: API_SPEC/plan/PROGRESS. Static source/contract/diff review + git diff --check; không tests/build/browser/Database. Runtime pending CAL Final; MyTasks manual merge gate/gate cũ giữ nguyên. Dừng trước CAL2.

Các phần CAL0 dưới đây giữ baseline review lịch sử; phương án enrichment qua Detail và CAL-B01 OPEN được thay bằng phê duyệt CAL1 ở trên.

## Baseline và dependencies

- Git thực tế: `feature/mytasks-enhancement`, HEAD `85a575c682883537900f2c85fa0168882185607f`. Không fetch remote. Đầu lượt có sửa MYTASKS_ENHANCEMENT_PLAN/PROGRESS và xóa bốn artifacts MyTasks Final; giữ nguyên các thay đổi đó.
- MyTasks API/client/session guards đã có trong source tại HEAD. Checkpoint mới nhất là dọn artifacts; Minimum Merge Gate trước đó vẫn **MANUAL VERIFICATION REQUIRED**. Không suy ra MyTasks đã merge-ready từ source hoặc các kết quả lịch sử; reports Final đã xóa không phải evidence còn truy cập được.
- Áp dụng AGENTS.md và kế hoạch chính [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md); T01–T08/Q13/Q14 và các pending acceptance cũ giữ nguyên. CAL1/CAL2 chỉ bắt đầu khi có yêu cầu riêng. Tests/build/browser/Database chỉ chạy tại CAL Final.

## Existing functionality — KEEP / FIX / ADD

| Nhóm | Kết quả review và hướng xử lý |
| --- | --- |
| KEEP | [Schedule.jsx](../frontend/src/pages/Schedule.jsx): lưới tháng 42 ô bắt đầu Thứ 2, tháng trước/sau/Hôm nay, đánh dấu hôm nay, agenda; mobile ẩn grid, giữ agenda. Giữ layout, link quản lý đã lưu và ba mốc Hackathon hiện có. |
| KEEP | [calendar.js](../frontend/src/features/schedule/calendar.js): parse Date, dateKey/group theo ngày địa phương, month navigation, formatTime/formatDayHeading; reuse thay thư viện mới. Component EventChip/Agenda hiện nằm trong Schedule, không có Calendar framework riêng. |
| KEEP | Màu/nhãn saved/preparing/registered, loại hạn đăng ký/bắt đầu/kết thúc; archived có nhãn và không public detail link. Loading, error/retry, empty state dùng shared components. |
| FIX | Early empty return hiện chỉ nhìn saved items sẽ che Team/Task events. Copy/count/empty cần xét dataset hợp nhất và bộ lọc; phân biệt tháng rỗng với chưa có nguồn, không báo empty khi fetch lỗi. |
| FIX | buildEvents tạo key ID:type nhưng chưa thực sự dedup. Cần Map theo Hackathon ID + Event Type, giữ saved status và Team context, không gán status saved cho Team-only. |
| FIX | usePersonalData hiện chỉ abort khi cleanup và reload khi mount/retry; thiếu session generation/token/request key cho multi-source/range. Áp dụng pattern MyTasks cục bộ cho Calendar, không refactor hook chung hoặc Auth. |
| ADD | Current Teams milestones, deadline Personal Tasks, ba bộ lọc Tất cả/Hackathon/Công việc, màu + nhãn phân biệt Task, contextual links; chỉ polish responsive nếu có vấn đề. |

## Data sources và contract

| Nguồn | Dữ liệu dùng và giới hạn |
| --- | --- |
| `GET /api/schedule` / getSchedule | Mảng `{registrationId,status,hackathon}` của user, gồm archived; Hackathon có registrationDeadline/startDate/endDate. Không query/range/pagination; giữ tất cả saved statuses. Missing reference bị server bỏ qua. |
| `GET /api/teams` / teamsApi.list | Mảng đội có user trong memberIds hiện tại; không phân trang/query. Team có hackathonId và summary `_id,title,archived,registrationDeadline,startDate,registrationUrl`; **không endDate**. Missing Hackathon là null. Không lấy đội từ task pages vì đội không có task vẫn cần sự kiện. |
| `GET /api/hackathons/:id` / getHackathon | Existing detail có endDate cho public non-archived; có thể enrich theo unique Team Hackathon ID chưa đủ ngày, không gọi lại theo từng đội. Archived trả404; không dùng Admin API hay coi404 là chưa từng có endDate. Xem CAL-B01. |
| `GET /api/my-tasks` / getMyTasks | `{items,total,page,limit,summary,teams,asOf}`; current assignee AND current memberships, kể cả Admin; archived workspace vẫn có task/team context. Chỉ dùng items để tạo deadline events, không summary/current MyTasks page. |

Contract chuẩn: [API_SPEC — Personal Tasks](API_SPEC.md#personal-tasks--mt2-2026-12-20), phần Team và Schedule cùng file. Implementation liên quan: [team controller](../backend/src/controllers/team.controller.js), [personalTasks controller](../backend/src/controllers/personalTasks.controller.js), [personalTaskQuery](../backend/src/utils/personalTaskQuery.js).

- Range hiển thị hiện chỉ là tháng của cursor: grid không render events ở ô ngoài tháng, agenda cũng chỉ tháng. Dùng local `new Date(year, month, 1)` đến local đầu tháng kế tiếp, serialize `.toISOString()` thành `[dueFrom,dueTo)`; không dùng UTC midnight hoặc cộng cố định 30 ngày/24h qua DST.
- Gửi `sort=due_asc`, `limit=50`, page1 rồi lấy đủ pages theo total/limit; giữ nguyên range/sort và session cho cả batch. Không gửi status/deadline/overdue để giữ mọi task có valid deadline, kể cả done; task thiếu/malformed deadline không có event, không tạo ngày giả. Task key riêng `task:<id>:deadline`.
- Validate metadata, dedup task ID; page lỗi thì toàn batch chưa complete, không silently truncate. Nếu total/page metadata/ID overlap biểu hiện dataset đổi, hủy batch và rescan giới hạn, còn bất ổn thì báo retry; không retry vô hạn. Offset paging không bảo đảm snapshot, kể cả total không đổi; không tuyên bố dedup bảo đảm không bỏ sót concurrent writes.
- Refresh cả nguồn khi vào lại trang/retry; chuyển tháng fetch lại Task range. Filters chỉ lọc event đã chuẩn hóa tại client. Không polling/WebSocket; thay đổi bên ngoài chỉ phản ánh sau fetch mới. Scope server vẫn là authority, không tải task cả đội rồi tự lọc assignee tại client.

## Normalization và contextual navigation

- Event chung giữ key/category/type/date/dateKey/title và các ID/context thật từ DTO; Hackathon dedup bằng ID:type, gộp nguồn saved + current Team. Saved status giữ badge cũ, Team-only dùng nhãn Đội của tôi; cùng Hackathon từ nhiều nguồn chỉ một event/mốc. Không suy ra mốc thiếu từ deadline Task.
- Hackathon non-archived: tên/mốc đến `/hackathons/:id`; nếu có current Team thêm link nhỏ Board `/teams/:id/board`. Archived saved-only giữ text; archived có current Team vẫn được link workspace, không public detail. Missing Hackathon không tạo milestone giả, Task hợp lệ vẫn hiển thị và tới Board theo teamId.
- Task deadline: primary đến Board theo DTO teamId, secondary đơn giản tới `/my-tasks` hoặc query được myTasksNavigation hỗ trợ (ví dụ teamId). Không giả có task deep-link/filter ID; không thêm dialog. Không truyền MyTasks return-state giả từ Calendar.
- [App.jsx](../frontend/src/App.jsx) đã có `/schedule`, `/my-tasks`, Hackathon/Board routes; Schedule và MyTasks có ProtectedRoute + OnboardingGuard. [Axios client](../frontend/src/api/client.js) đã bảo vệ stale401 theo token. Calendar phải bổ sung guard reads success/catch/finally bằng sessionId + token + request sequence/range key, abort khi unmount/đổi tháng/session; không render dữ liệu private session trước hoặc range cũ như dữ liệu mới.
- Màu và nhãn Task riêng; giữ ba loại mốc Hackathon và saved statuses. Filter accessible, có active state và keyboard, áp dụng đồng nhất grid/agenda/count. Không chỉ dùng màu để truyền nghĩa.

## Files dự kiến chỉnh sửa

- `frontend/src/pages/Schedule.jsx`: fetch orchestration/session workspace, filters, render/link/empty/loading/error, copy/count và responsive tối thiểu.
- `frontend/src/features/schedule/calendar.js`: normalize/dedup/range helpers, giữ date utilities hiện có.
- Có thể thêm `frontend/src/features/schedule/loadCalendar.js` nếu tách multi-page loader giúp Schedule ngắn hơn; reuse clients hiện có, không tạo generic framework hoặc business rules mới.
- `frontend/src/features/schedule/calendar.test.js` và test loader/session phù hợp tại CAL Final; tái sử dụng harness MyTasks khi kiểm chứng API/DB thật.
- `docs/CALENDAR_ENHANCEMENT_PLAN.md`, `docs/PROGRESS.md`; API_SPEC chỉ khi có contract change được duyệt riêng cho CAL-B01. Chưa dự kiến sửa App.jsx/app.js/.env.example; phải thông báo trước nếu cần.

## CAL1 — Data integration checklist

- [x] Xử lý CAL-B01 trước phần mốc endDate phụ thuộc; giữ tiến độ phần độc lập.
- [x] Reuse saved/current Teams/MyTasks clients; normalize và dedup Hackathon ID:type, Task ID, giữ archive/missing context và status đúng nguồn.
- [x] Local month boundaries -> UTC ISO, lấy đủ Task pages; validate batch, error/retry/rescan có giới hạn, ghi rõ offset limitation.
- [x] Mount/re-entry/retry freshness; abort + session/token/sequence/range guards; clear private data khi session đổi, không publish partial batch hoặc stale navigation.
- [x] Static source/contract/diff review và checkpoint; chưa chạy tests/build/browser/DB.

## CAL2 — Rendering checklist

- [x] Giữ calendar/agenda/month controls; thêm loại Task deadline, màu + nhãn/legend đơn giản.
- [x] Filter Tất cả/Hackathon/Công việc cho grid/agenda/count; sửa empty/copy không phụ thuộc saved-only.
- [x] Contextual Hackathon/Board/MyTasks links đúng ID, archived policy; loading/error/retry và no-match rõ ràng.
- [x] Static responsive review long titles/many events/button wrapping; chỉ sửa vấn đề liên quan, không summary cards/dialog/redesign.
- [x] Cập nhật checkpoint, chưa chạy tests/build/browser/DB.

## CAL Final — Verification checklist (chưa chạy)

- [ ] Pure helpers/regression calendar hiện có: ba mốc, saved statuses, duplicates saved+Team, Team-only/no-task, task-only/no-saved, all task statuses, invalid/missing dates/references, stable event ordering.
- [ ] Local timezone/UTC crossing, exact inclusive start/exclusive end, tháng 12→1, leap year/DST; range theo tháng thực tế, filters/count/agenda đồng nhất.
- [ ] Targeted API + Database integration thật trên DB test riêng: >50 và >100 tasks/range, ties, zero results, page failure/retry, changed totals/overlap, assignee/current membership/cross-user/Admin scope, archived/missing Hackathon; fixtures riêng và cleanup/readback. Không mock thay DB evidence bắt buộc.
- [ ] Delayed responses: tháng A→B, unmount/re-entry, logout/login A→B (kể cả cùng user/new session), expiry401/onboarding403; không publish stale/private response hoặc stale links, không infinite retry.
- [ ] Browser smoke desktop/mobile: giữ luồng saved, team/task navigation, archived workspace/public404 sau fetch, tháng/Hôm nay/filter, loading/error/retry/empty/no-match, long text/many events, keyboard/focus, Console/Network. Responsive chi tiết do người dùng nghiệm thu.
- [ ] Frontend production build; targeted MyTasks/API/Team navigation regressions theo file thực sự bị ảnh hưởng. Không rerun full system hoặc mọi MyTasks gates cũ nếu không có thay đổi liên quan.
- [ ] Ghi expected/actual và PASS/FAIL/BLOCKED/NOT RUN thật; hoàn tất gate Calendar không tự đóng pending merge/T01–T08 cũ; không commit/push/merge/deploy.

## Blockers và giới hạn

- **CAL-B01 — endDate của Team-only archived Hackathon:** current Team DTO thiếu endDate, public detail404; existing APIs không đủ để bảo đảm đủ ba mốc cho trường hợp này. Non-archived có thể enrich bằng existing detail nhưng thêm request. Đề xuất tối thiểu để người dùng chọn trước phần phụ thuộc: cho phép bổ sung endDate vào existing Team summary (không endpoint/schema/index/auth mới), hoặc chấp nhận Calendar chỉ hiển thị mốc available cho Team-only và ghi rõ giới hạn. Đây là lựa chọn contract/scope chưa được chốt, không tự sửa backend hay coi ngày kết thúc không tồn tại.
- MyTasks Minimum Merge Gate vẫn manual verification required; reports đã xóa. Source đủ để lập kế hoạch, Calendar Final phải tự ghi evidence mới cho phần bị ảnh hưởng; thiếu browser instrumentation/DB test access tại Final sẽ ghi BLOCKED, không giả PASS.
- Offset API không có snapshot xuyên pages/nguồn; không thể bảo đảm tuyệt đối completeness khi concurrent writes mà không đổi contract. Giữ refresh/retry/rescan và nêu giới hạn, không tự thêm cursor/snapshot endpoint.

CAL0 chỉ thay tài liệu; không application source/dependencies/DB/schema/index changes, không test/build/browser/Database. **Dừng trước CAL1.**
