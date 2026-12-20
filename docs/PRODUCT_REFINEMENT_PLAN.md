# HackathonHub — Product Refinement Plan

## 1. Executive Summary

Phase R3, ngày 2026-12-20. Baseline local `main`, HEAD `1647431`. Đầu lượt có PROJECT_REVIEW untracked và PROGRESS modified từ R0–R2. Roadmap này tổng hợp review hiện có, chưa thực hiện lại source audit hoặc kiểm chứng runtime. Evidence và giới hạn gốc nằm tại [PROJECT_REVIEW](PROJECT_REVIEW.md).

Đã ánh xạ đủ **23 findings**, gồm R0 có9, R1 có6 và R2 có8. Giữ nguyên severity/effort gốc, tổng cộng5 P1,15 P2,3 P3 và13 S,10 M. Có14 Work Packages theo findings và WP15 optional từ opportunity lifecycle. Effort từng WP/phase là ước lượng tương đối cho phạm vi được chọn, chưa phải lịch ngày công hoặc tổng cộng các finding efforts.

Đề xuất triển khai trước các sửa correctness/security, privacy owner control, accessibility, date concurrency và bootstrap configuration. Tiếp theo là context/feature integration, giảm request thừa và UI hierarchy. Unified Calendar, membership lifecycle, endpoint MyTasks mới và labels lifecycle cần quyết định riêng. Rủi ro index/proxy cần verification trước thay đổi phụ thuộc evidence.

Giữ React/Vite, Express, MongoDB/Mongoose, REST conventions, Auth/authorization architecture, Indigo–Slate–White, HACKATHON/WORKSPACE navigation, Admin nhẹ, Team/Task transactions, Profile/security CAS và session revocation. Approval cho roadmap chưa tự cấp phép từng phase hoặc thay đổi policy/API/schema/proxy. Kế hoạch bổ sung vào quy trình hiện có, giữ các gate T01–T08/Q13/Q14 và chỉ áp dụng lịch verification mới trong phạm vi refinement được duyệt.

## 2. Consolidated Findings Matrix

V = behavior/gap có evidence source, chưa runtime verification. C = conditional impact/risk chưa tái hiện. D = proposal thiết kế xuất phát từ limitation đã xác nhận. Mỗi hàng giữ priority và effort **gốc**. Chi tiết source evidence, trigger và verification limitations tiếp tục nằm trong finding tương ứng ở review. Không có thay đổi severity đề xuất trong R3.

| ID | Nội dung / evidence gốc | Loại bằng chứng | Priority | Effort | WP | Disposition đề xuất |
| --- | --- | --- | --- | --- | --- | --- |
| R0-01 | Task update/status/review chưa chung invariant, task.controller và TeamDetail | V | P1 | M | WP01 | MUST sau PD01/02 |
| R0-02 | Admin thiếu privacy UI, Profile/publicProfile controller | V | P1 | S | WP07 | MUST sau PD08 |
| R0-03 | Detail/Saved→Team thiếu context, MyTasks thiếu tên cuộc thi | V/D | P2 | S | WP03 | SHOULD |
| R0-04 | Schedule chỉ lấy Registration/Hackathon, không Task/Team | V/D | P2 | M | WP04 | SHOULD nếu PD06 duyệt scope mới |
| R0-05 | Remove chặn mọi assigned task, thiếu leave/transfer | V/D | P2 | M | WP06 | DEFER implementation chờ PD03–05 |
| R0-06 | MyTasks Promise.all lỗi toàn tập và initial error+empty | V | P2 | S | WP10 | MUST sửa failed/empty |
| R0-07 | SaveButton login return chỉ pathname | V | P2 | S | WP08 | SHOULD |
| R0-08 | MyHackathons có hai CTA Discovery | V | P3 | S | WP13 | OPTIONAL |
| R0-09 | RegistrationsContext metadata snapshot, hooks fetch riêng | V/C | P2 | M | WP02 | SHOULD sau PD12 |
| R1-01 | Mobile Navbar overlay thiếu focus/background management | V/C | P1 | M | WP09 | MUST |
| R1-02 | PublicProfile/ProfileActivity thiếu in_review label | V | P2 | S | WP01 | MUST presentation consistency |
| R1-03 | ProfileLink/PublicProfile back mất context đội | V | P2 | S | WP08 | SHOULD |
| R1-04 | TeamDetail render board ở cả Detail/Board | V/D | P2 | M | WP05 | SHOULD |
| R1-05 | styles.css invalid field thiếu focus khác biệt | V/C | P2 | S | WP09 | MUST |
| R1-06 | Discovery ListResults states/pagination riêng | V | P3 | S | WP13 | OPTIONAL |
| R2-01 | Registration.save response thiếu session guard | V/C | P1 | S | WP02 | MUST |
| R2-02 | Hackathon PATCH snapshot validate/save thiếu concurrency control | V/C | P2 | M | WP11 | MUST protection sau PD09, race verify Final |
| R2-03 | render.yaml thiếu rate secret startup bắt buộc | V/C | P1 | S | WP12 | MUST bootstrap alignment |
| R2-04 | Registration N+1 và MyTasks fan-out/full lists | V/C | P2 | M | WP10 | SHOULD batch, đo trước API change |
| R2-05 | Query/index alignment và Team index readiness | V/C | P2 | M | WP11 | VERIFY ONLY plans/index state, SHOULD explicit readiness |
| R2-06 | API_SPEC/DATABASE drift so với invite/review source | V | P2 | S | WP14 | MUST current contract update |
| R2-07 | TODO skeleton/Foundation chưa có app consumers trong search | V/C | P3 | S | WP14 | OPTIONAL cleanup sau refs check |
| R2-08 | Socket quota có thể gộp users sau proxy | C | P2 | M | WP12 | VERIFY ONLY trước trust-policy change |

Evidence được bảo toàn nguyên nội dung trong [R0 findings](PROJECT_REVIEW.md#14-prioritized-findings), [R1 findings](PROJECT_REVIEW.md#r111-prioritized-r1-findings) và [R2 findings](PROJECT_REVIEW.md#r210-prioritized-r2-findings). Các tên source trong bảng là điểm định vị, không thay thế điều kiện và giới hạn chi tiết tại review.

## 3. Product Decision Register

Tất cả PD dưới đây có trạng thái **PROPOSED — AWAITING APPROVAL**. Recommended option là đề xuất để lựa chọn. Việc đưa option vào roadmap chưa biến option thành hợp đồng.

| PD | Current behavior / problem | Feasible options và trade-offs | Recommended option |
| --- | --- | --- | --- |
| PD01 Task completion/review | Leader edit/status có thể done ngoài review và giữ metadata cũ | A mọi done qua review, đơn nghĩa nhưng giảm shortcut. B explicit override riêng có lý do, linh hoạt nhưng thêm branch/audit semantics | A, mọi done đi qua transition được kiểm cùng invariant, review comment bắt buộc. Edit không âm thầm set done. Reopen/reassign phải xử lý metadata rõ |
| PD02 Leader self-assigned | Leader vừa assignee vừa reviewer, chưa có rule tách | A Leader tự review với comment như task khác. B cấm tự duyệt, cần reviewer role mới. C self-complete riêng, thêm semantics | A trong quyền Leader hiện có, vẫn submit/review/comment. Không thêm quyền reviewer mới |
| PD03 Leave/remove active Tasks | Remove chặn cả done, member chưa có leave | A giữ nguyên. B chỉ chặn active tasks (todo/in_progress/in_review), cho leave/remove khi hết active. C tự unassign/reassign, tăng rủi ro trách nhiệm | B nếu WP06 được chọn, giữ mọi task có assignee hợp lệ, reassign active rõ ràng trước offboarding |
| PD04 Historical attribution | Task.assigneeId hiện tham chiếu User đang được yêu cầu còn trong team, remove chặn done | A giữ membership mãi. B giữ done assigneeId khi rời đội, đọc tên former member theo team scope. C snapshot/history entity, thêm schema | B với điều kiện xác định rõ DTO/display former member và quy tắc reopen. Reopen task của former member phải giao cho current member trong cùng transaction |
| PD05 Leader transfer/leave | Không remove Leader, chưa có transfer/leave | A giữ Leader cố định. B transfer tới current member rồi Leader cũ có thể leave theo PD03. C dissolve/delete team | A cho scope tối thiểu. B chỉ triển khai khi được chọn riêng cùng invariant Leader∈members và concurrent transfer policy |
| PD06 Calendar scope | Calendar chỉ có ngày cuộc thi đã lưu, active team/task có thể không hiện | A giữ tracked-calendar với copy rõ. B thêm personal assigned task deadlines. C thêm mọi team tasks, meetings/personal events | B nếu thống nhất mục tiêu Workspace, giữ cả nguồn cuộc thi đã lưu và task được giao, thêm source label. Không chọn C ở roadmap cơ sở |
| PD07 Archive/workspace | Archive ẩn public, giữ Saved/Team/Task/calendar. Create team mới chặn, join existing vẫn có thể | A giữ workspace/invite hiện tại, chỉ hạn chế discovery/create. B cấm join mới khi archived nhưng cho task tiếp tục. C khóa workspace | A để tương thích và giữ lịch sử, badge+copy rõ. Đổi sang B/C cần duyệt policy và race boundary riêng |
| PD08 Admin privacy | Policy public profile còn áp dụng, Admin UI thiếu owner controls | A khôi phục PrivacyForm tối thiểu. B Admin luôn private cần policy/data handling. C giữ thiếu control | A, dùng endpoint/revision/policy hiện hữu và bảo toàn saved values |
| PD09 Concurrent dates | Snapshot validate/save có thể hợp nhất partial edits thành dates sai | A conditional update so sánh persisted date tuple đã đọc và trả409 khi conflict. B public revision/ETag cho mọi edit, API/schema rộng hơn. C ghi đè last-write-wins | A cho bảo vệ date invariant với phạm vi nhỏ. Không tự thêm public revision. Dùng validator hiện có và update chỉ fields được phép, giữ archive flag |
| PD10 MyTasks fetching | Teams→N full task calls rồi lọc assignee client | A giữ fan-out sau error-state fix. B dedicated personal-task read endpoint có membership scope. C cache/realtime | A cho scope tối thiểu khi chưa đo. B nếu PD06-B được chọn hoặc profiling cho thấy lợi ích rõ, cùng source cho MyTasks/Calendar |
| PD11 Lifecycle labels | Card/detail chủ yếu open/closed registration, chưa có nhãn upcoming/ongoing/ended | A giữ. B thêm event-time label suy ra từ dates. C lưu lifecycle status mới | A mặc định. B optional WP15, xử lý endDate thiếu và timezone, tách khỏi registration/archive labels |
| PD12 Freshness | Saved context giữ metadata, pages fetch theo mount/revision | A page-entry fetch + explicit refresh và local mutation invalidation. B TTL/polling. C realtime | A, giữ dữ liệu cũ chỉ kèm loading/error rõ, response apply theo current session, không hứa cập nhật tức thì giữa clients |

| PD | Modules / API và DB implications | Dependencies | Acceptance của decision khi được triển khai |
| --- | --- | --- | --- |
| PD01 | Task controller/input/Board/MyTasks/Profile. Giữ endpoints, thay allowable transitions và metadata reset semantics, update API_SPEC. Chưa cần schema mới | PD02, WP01 | Create/edit/status/review đều cùng invariant, done có provenance/comment theo policy, reopen/reassign không mang review sai; Member không tăng quyền |
| PD02 | Review permission hiện có, UI self-assigned path. API body/schema giữ nguyên | PD01 | Leader tự giao vẫn submit/review/comment, Member không tự done, mọi route tắt đều bị backend kiểm |
| PD03 | Team remove + self-leave nếu chọn. Self-leave là API mới cần contract duyệt, Task queries thay active filter | PD04/05, PD07, WP11 readiness | Active tasks chặn leave/remove409, done-only theo PD04, one-team-per-hackathon và transactions giữ đúng |
| PD04 | Task/user DTO summary có thể cần additive field cho former assignee. Schema mới chỉ khi option khác được chọn | PD01/03, privacy constraints | Done giữ User ID gốc và attribution, không trả email/private profile ngoài policy, reopen chỉ khi assignee hiện tại hợp lệ |
| PD05 | Option A giữ API/schema. Option B cần transfer endpoint, atomic Team update và validation target | PD03/04, WP11 | Leader luôn là current member, không zero/multiple leader, self/outside-team/đồng thời được xử lý theo contract |
| PD06 | Schedule/frontend helper + optional personal-task data source. Có thể additive DTO/source type hoặc endpoint riêng, phải duyệt trước | PD10/12, PD07, WP01 | Một task tạo đúng một event deadline, update/status/reassign/mất membership phản ánh sau fetch, không nhập trùng thủ công |
| PD07 | A chủ yếu copy/docs và giữ backend policy, B/C thay join/create authorization và concurrency contract | WP03/04/06/11 | Archive/restore giữ IDs/relations, private workspace chỉ current members, state archived không bị hiểu thành event ended |
| PD08 | Admin Profile dùng PrivacyForm/profile privacy PATCH hiện có, chưa schema/default migration | WP07 | Owner xem/sửa được policy đang lưu, revision conflict được xử lý, visibility và unrelated fields không tự đổi |
| PD09 | Hackathon controller/editor conflict409 + API docs. A dùng field tuple filter, chưa schema/index mới | WP11, WP12 config độc lập | Concurrent date changes giữ invariant, conflict không làm mất draft, archived edit/restore không bị đảo state |
| PD10 | B đề xuất GET `/api/my-tasks` owner-only, membership-scoped, no-store, allowlist DTO; path/body/query chốt riêng trước code | PD06, WP10/11/12 | Payload chỉ assigned tasks trong đội còn membership, stable order, filtering scope rõ, cùng task source cho Calendar nếu duyệt |
| PD11 | Card/detail/calendar copy helpers, dates là source, chưa API/schema mới | PD07, WP03 | Hạn đăng ký/event lifecycle/archive có labels riêng, endDate thiếu không bị suy ra ended, giờ hiển thị consistent |
| PD12 | Providers/hooks/page entry/retry và session guards, endpoints hiện hữu đủ cho option A | WP02, WP10, PD06 | Fetch khi vào lại page/hành động đã chốt, local mutations invalidated, response phiên cũ bị bỏ, lỗi tải không giả empty hoặc success |

## 4. Target Product Architecture

| Nhóm / trang | Responsibility sau refinement được chọn | Navigation và scope |
| --- | --- | --- |
| HACKATHON / Discovery | Tìm/lọc/phân trang và so sánh cuộc thi | Card→Detail giữ query, Save→tracking, login return giữ safe path/search |
| Hackathon Detail | Thông tin authoritative, dates, official URL, Save và contextual Team entry | Truyền hackathonId khi tạo đội, chưa tự lưu/đăng ký khi tạo/join |
| Saved / Registration Tracking | Theo dõi quan tâm và self-reported status, bỏ lưu có tác động rõ | Detail, Teams đã chọn cuộc thi, Schedule, một CTA Discovery |
| WORKSPACE / Teams | Danh sách đội hiện tại, create/join entry points | Prefill context validated, success dẫn đúng Detail, membership từ server |
| Team Detail | Identity, cuộc thi, thành viên/invite, progress summary | CTA Board rõ, quay lại Teams, member Profile có return context |
| Team Board | Tasks toàn đội, create/edit/review theo quyền, filters | Giữ identity/summary nhỏ, Detail để quản thành viên, filter Việc của tôi và MyTasks khác scope |
| MyTasks | Việc được giao xuyên đội, deadline/status/team/hackathon context | Tác vụ assignee, link về đúng board/task context, không lặp quản trị đội |
| Schedule | Tracked Hackathon dates, thêm personal task deadlines nếu PD06-B duyệt | Existing sidebar item, source labels/link target theo event type, local-time note và agenda mobile |
| SUPPORTING | Auth/onboarding/profile/privacy/security và lightweight Admin | Reuse account menu, Admin navigation riêng, owner controls và role guards |

Sidebar giữ các nhóm/item hiện tại. Entry points contextual nằm trong trang có dữ liệu cần thiết. Registration status, Team membership, Task completion, actual participation và archive/event time giữ ý nghĩa riêng. Actual participation chưa có source xác nhận bên tổ chức.

## 5. Target Feature Integration

| Transition | Context / source of truth | Existing reuse / potential change | Scope, archive và states/freshness |
| --- | --- | --- | --- |
| Discovery→Detail | Search/page URL và hackathonId, Hackathon record | Card location state và GET detail | Loading/error/retry/back, archived public404, safe return query WP08 |
| Detail→Saved/Tracking | Hackathon ID + Registration owner/status | SaveButton/RegistrationsContext/registration API | Current session guard, duplicate409 recovery, no saved/no-match/error phân biệt, PD12 |
| Saved/Detail→Create/Join Team | Selected Hackathon ID/title, Team membership | Existing Teams/create/join APIs, prefill query/state validated | Chưa auto-create/save; ID ngoài options page vẫn phải được resolve hợp lệ. Archived/missing feedback có back path, PD07 |
| Team→Detail→Board | teamId, members/leader từ server, Task list | teamsApi + teamAccess/teamMutation | Role actions, empty team/task, errors độc lập. Return context không cấp quyền |
| Board→MyTasks | Personal assignee scope, team/hackathon identity | Navbar/filter Việc của tôi, existing fan-out hoặc PD10-B endpoint | Backend kiểm membership/assignee, client không suy quyền từ query, WP01 invariant |
| MyTasks→Board | teamId và task identity nếu highlight được chọn | Existing board route, optional anchor/local state | Không hardcode nội dung task từ nav state, fetch dữ liệu hiện tại, unavailable có lối thoát |
| Workspace→Schedule | Registration/Hackathon dates và optional assigned Task.dueDate | Existing GET schedule + optional personal task source | Archive giữ history theo PD07. Task reassigned/removed/done/mất membership cập nhật sau fetch theo scope PD06 |
| Member→Profile→return | targetUserId + safe return Detail/Board | ProfileLink/PublicProfile và privacy APIs | Denied404 chung, back đúng nguồn, direct-link fallback /teams, không lộ email khi tạo return context |

Data freshness theo PD12 page-entry fetch/local invalidation/explicit retry. Không cần realtime để đạt mục tiêu hiện tại. Official registration luôn dẫn website tổ chức, action tự khai báo chưa chứng minh participation.

## 6. Prioritized Work Packages

WP IDs giữ theo đề xuất người dùng. Chia subparts trong WP10/11/12/14 để xử lý phần độc lập sớm và phần cần runtime evidence ở Final, giảm dependency conflicts. Đây là thay đổi thứ tự implementation, giữ original finding severity.

| WP / effort | Findings / scope cụ thể | Approach tái sử dụng và deliverable | Decision / acceptance target |
| --- | --- | --- | --- |
| WP01 Task Workflow / M | R0-01,R1-02, transition và labels | Centralize transition rules trong logic Task hiện hữu, dùng mutate/validators/review DTO, update Board/MyTasks/Profile mappings, update contract tại cùng mốc | PD01/02. Mọi write path giữ review invariant, labels4 trạng thái, permission không tăng |
| WP02 Session & Freshness / M | R2-01,R0-09 | Session token/generation guards như Auth acceptProfile, reset current-session state, hooks invalidation/page-entry refresh có điều kiện | PD12 cho freshness. Deferred old response không vào state mới, refetch/error giữ scope đúng |
| WP03 Hackathon–Team / S | R0-03 | CTA/preselect qua route/query, existing detail/list/team APIs, thêm tên cuộc thi sẵn có vào MyTasks | PD07. Selected ID validate kể cả ngoài page options, title/context đúng, create/join không tự đổi tracking |
| WP04 Workspace Calendar / M | R0-04 | Calendar helpers/agenda/date source hiện có, merge events theo typed identity, optional personal-task source | PD06/10/12. Task deadline source authoritative, scope/date/links/empty/error rõ |
| WP05 Team Restructure / M | R1-04 | Tách render responsibility members/summary và task/editor/review, reuse logic/data/state, tạo component chỉ khi có consumer rõ | WP01, WP06 policy hoặc chọn defer WP06. Board/Detail distinct, không duplicate mutation logic |
| WP06 Membership / M, re-estimate nếu thêm transfer | R0-05 | Active-task gate và optional leave, retain done assignee theo PD04, dùng transaction helper/unique index | PD03–05/07. Former attribution, reopen rule và Leader membership nhất quán. Chưa approve thì giữ current lifecycle |
| WP07 Admin Privacy / S | R0-02 | Mount control tối thiểu từ PrivacyForm, reuse privacy PATCH/revision/DTO | PD08. Owner controls có lại, saved values/defaults/unrelated fields bảo toàn |
| WP08 Context / S | R0-07,R1-03 | Safe path+search xuyên Save/ProtectedRoute/Auth/onboarding, return source ProfileLink, fallback internal | Không thêm policy. Login và profile back giữ đúng nguồn, unsafe target fallback |
| WP09 Accessibility / M | R1-01,R1-05 | Existing native dialog/focus patterns cho drawer phù hợp, initial/contain/restore focus và inert background, focus invalid tách khỏi error color | Keyboard/mobile/forced-color acceptance Final, giữ route labels/role nav |
| WP10 Fetching / M | R0-06,R2-04 | A failed/empty/retry trước. B batch Hackathon IDs như Schedule. C MyTasks endpoint chỉ sau PD10-B | Ownership/query-count/payload/ordering và partial-error contract rõ. Không làm batch bằng cách bỏ checks |
| WP11 DB integrity / M | R2-02,R2-05 | A protect date tuple theo PD09. B explicit required index readiness. C index candidates chỉ sau inventory/explain | PD09. Real DB dates/concurrency/uniqueness/readiness kiểm ở Final, không thêm index hàng loạt |
| WP12 Deployment / M | R2-03,R2-08 | A blueprint sync:false required secret alignment sớm. B topology verification plan, thay trust chỉ sau evidence/approval | Staging startup/config/index/proxy acceptance Final, secret nhập riêng, không deploy tự động |
| WP13 UI Cleanup / S | R0-08,R1-06 | Existing Button/Loading/Error/Empty/pagination, bỏ CTA lặp, giữ search URL/filter behavior | No-data/no-match/error và pagination không đổi nghĩa, focused regression ở Final |
| WP14 Docs & Debt / S | R2-06,R2-07 | A current API/source addenda sớm và update theo WP. B refs check rồi cleanup files thực sự unused sau restructure | Contracts route/body/DTO/status/errors đúng, getDashboard/hooks còn dùng được giữ |
| WP15 Lifecycle Labels / S | Opportunity, không tạo finding mới | Optional shared date-derived copy, chưa entity/status lưu DB | PD11-B, dates thiếu/end boundary/archive không lẫn, có thể bỏ hoàn toàn |

## 7. Dependency Matrix

| WP | Hard dependency cho nhánh được chọn | Có thể làm độc lập / tránh rework |
| --- | --- | --- |
| WP01 | PD01/02 | Labels R1-02 có thể làm trước transition nếu scope cho phép |
| WP02 | PD12 cho refresh policy | Session guard độc lập PD12, phải trước consumer fetching mới |
| WP03 | PD07, WP08 context conventions | Chưa cần Calendar hoặc membership leave |
| WP04 | PD06/10/12, WP01/02, WP10 nếu endpoint dùng chung | Giữ calendar hiện tại nếu scope mới chưa được duyệt |
| WP05 | WP01, quyết định chọn/defer WP06 | Tách render sau chốt nơi đặt member/task actions |
| WP06 | PD03/04/05/07, WP01, WP11 readiness policy | Chờ duyệt, phần khác không bị chặn khi explicit defer |
| WP07 | PD08 | Độc lập phần Workspace |
| WP08 | Safe redirect/return conventions hiện có | Làm sớm trước WP03/WP05 |
| WP09 | Lựa chọn drawer interaction pattern | Độc lập product policies, nên sớm |
| WP10 | PD10 cho endpoint mới, WP02, WP01 cho task DTO semantics | Error states và Registration batching độc lập endpoint |
| WP11 | PD09 cho dates, DB evidence cho indexes | Startup readiness design độc lập query tuning |
| WP12 | Secret provisioning requirement, topology evidence cho trust change | Blueprint sửa sớm, runtime evidence tại Final |
| WP13 | WP05 nếu dùng cùng task rendering | Discovery/Saved cleanup độc lập |
| WP14 | Current source evidence, mỗi WP contract changes | Snapshot current docs sớm, debt cleanup sau WP05 |
| WP15 | PD11, PD07, WP03 liên quan copy | Optional, không block Final nếu explicit exclude |

Không có dependency ngược Calendar→Task workflow. Nếu PD10 cần phép đo mới để quyết định, giữ fan-out cho build đầu được duyệt và dùng Final performance evidence để đề xuất lượt sau. Ngoại lệ đo trước Final cần yêu cầu riêng của người dùng, không tự mở execution gate.

## 8. Implementation Roadmap

P0–P5 dưới đây là **phase IDs của roadmap đề xuất**, khác severity P0/P1 và khác các Phase0–7 của kế hoạch gốc. Mỗi phase chỉ bắt đầu khi có yêu cầu rõ ràng. Có thể duyệt từng subpart, không mặc định duyệt tất cả WP trong phase.

So với roadmap sơ bộ, đưa WP09 và WP12-A lên P0 vì có P1/a11y và bootstrap requirement độc lập. Đưa WP08 lên P1 trước contextual CTA. Tách WP10 failed/empty và Registration batch khỏi endpoint decision. WP14-A cập nhật contract từ P0 rồi theo từng phase, cleanup ở P5. WP06 và WP15 trở thành nhánh lựa chọn, không chặn core fixes. Proxy/index runtime verification vẫn ở Final.

Quy tắc chung cho P0–P5 theo yêu cầu R3 là static source/diff/contract review và checkpoint, không test/build/browser/DB trừ ngoại lệ người dùng phê duyệt. Completion gate của các phase này là **IMPLEMENTED — FINAL VERIFICATION PENDING**, chưa phải release acceptance. Security baseline tại mục10 và compatibility dữ liệu cũ áp dụng mọi phase.

### P0 — Correctness & Security Foundation

- Objective/scope gồm WP01,WP02,WP07,WP09,WP11-A/B,WP12-A,WP14-A. Findings R0-01/02/09,R1-01/02/05,R2-01/02/03/05/06 theo subpart, effort L cho cả nhóm, nên giao từng WP S/M.
- Required decisions PD01/02/08/09/12. Dependencies là source baseline/contract snapshot, approval từng nhánh và readiness design, chưa cần topology runtime.
- Frontend sửa transition/labels, session guards/invalidation, Admin privacy, drawer/focus, conflict409 giữ draft. Backend thống nhất transitions và date conditional update, required indexes readiness. API thay allowable transitions và thêm conflict409 theo contract đã chốt. DB chưa thêm schema, bảo đảm init index đã khai báo, không tự tạo index mới theo phỏng đoán. Config cập nhật required secret placeholder.
- Security gồm owner/session isolation, quyền Leader/Member và privacy defaults theo quyết định, tiếp tục Team transaction/CAS.
- Acceptance target là mọi write path đúng invariant, stale response bị bỏ, Admin có control, date conflict an toàn, keyboard overlay/focus đúng, fresh setup đủ required variables. Runtime criteria giữ pending tới Final. Out of scope gồm Calendar, offboarding, endpoint MyTasks mới, proxy trust change/deploy. Gate static diff/contract/checkpoint hoàn tất và liệt kê verify cases còn mở.

### P1 — Hackathon Experience & Context

- Objective/scope WP08→WP03, optional WP15, findings R0-03/07,R1-03 và opportunity PD11. Effort M.
- Required decisions PD07,PD11 nếu chọn labels. Dependencies P0 session/freshness và safe return conventions, current docs WP14-A.
- Frontend giữ query qua login/onboarding, Profile return source, contextual create/join entry, selected hackathonId validation và MyTasks title context. Backend/API/DB giữ contract hiện hữu trong scope cơ sở, optional label derived từ dates.
- Security gồm safeAuthTarget, context chưa là authority, privacy/access vẫn backend kiểm. Acceptance target back/deep links/selected item kể cả ngoài options page, archived/missing/error states đúng. Out of scope actual registration, tự tạo/lưu đội, lifecycle status DB. Gate static source/contract và checkpoint, runtime pending Final.

### P2 — Team Workspace Structure & Optional Lifecycle

- Objective/scope WP05 và WP06 nếu duyệt, findings R1-04,R0-05. Effort M cho restructure, L nếu gộp offboarding/transfer/attribution, cần estimate lại phạm vi đã chọn.
- Required decisions PD03/04/05/07, có thể ghi rõ defer WP06 và chỉ làm WP05. Dependencies WP01,WP08,WP11 readiness policy và vị trí member actions đã chốt.
- Frontend Detail ưu tiên identity/members/invite/summary, Board ưu tiên tasks/review; chỉ thêm leave/transfer/former-member UI khi duyệt. Backend dùng transaction helper cho lifecycle. API leave/transfer/additive assignee summary là conditional contract changes. DB đề xuất giữ assigneeId lịch sử và Team fields sẵn có, schema mới phải duyệt riêng.
- Security giữ Leader∈members, one-team/person/event, active assignment và privacy former member. Acceptance target distinct pages cùng business logic, no active-task orphan, done attribution/reopen rule nếu chọn. Out of scope delete team/user/history entity/auto reassignment. Gate static mapping/actions/contracts và checkpoint, concurrent DB verification chờ Final.

### P3 — MyTasks Fetching & Optional Unified Calendar

- Objective/scope WP10-A/B trước, WP10-C và WP04 sau decision, findings R0-06/04,R2-04. Effort M cơ sở, L nếu gồm endpoint/Calendar.
- Required decisions PD06/10/12,PD07. Dependencies WP01/02, membership policy đã chọn hoặc explicit giữ hiện tại, WP11 query assumptions.
- Frontend phân biệt failed/empty/retry, hiển thị identity/date, optional typed Calendar task events/links/agenda. Backend batch Registration summaries giữ DTO, conditional personal-task scope/query. API endpoint/Calendar DTO thay đổi chỉ sau PD10/06 approval. DB chưa cần event entity, index candidates chờ evidence.
- Security current membership/assignee checked server, former member attribution chưa cấp current task access. Acceptance target batching giảm query count, MyTasks source đủ scope, task dates/status/membership phản ánh Calendar sau fetch, no duplicate/manual copy. Out of scope realtime/meetings/personal event CRUD/AI. Gate static contract/source và checkpoint, payload/DB/E2E checks Final.

### P4 — UI/UX Consistency Completion

- Objective/scope WP13 và phần accessibility regression review của WP09 trên các UI vừa thay, findings R0-08,R1-06. Effort S, M nếu có nhiều shared consumers bị ảnh hưởng.
- Required decisions chỉ scope cleanup/labels đã chọn. Dependencies pages từ P1–P3 được chọn đã ổn định.
- Frontend dùng shared states/Button/pagination, bỏ CTA lặp và đảm bảo responsive markup/labels/focus. Backend/API/DB chưa dự kiến thay đổi.
- Security giữ form validation/error/pending guards và external link policy. Acceptance target search/filter/page URL, no-data/no-match/error và keyboard feedback nhất quán. Out of scope redesign/theme migration/sidebar item mới. Gate diff/shared-consumer static review/checkpoint, visual/browser vẫn Final.

### P5 — Technical Cleanup & Readiness Preparation

- Objective/scope WP12-B preparation,WP14-B,WP11-C candidate documentation và contract updates cuối, findings R2-06/07/08/05 theo phần còn lại. Effort M.
- Required decisions phạm vi cleanup, proxy policy chỉ sau evidence. Dependencies code/contracts ổn định, reference inventory, staging topology thông tin được cung cấp. Nếu thiếu topology, ghi verify-only blocker và chuẩn bị cases tại Final.
- Frontend/backend chỉ cleanup unused thật và documentation; startup/config alignment theo P0. API docs phản ánh source hiện hành, chưa tự đổi endpoint vì docs cũ. DB lập query/index inventory, chưa tự thêm index khi chưa có explain. Proxy trust chưa đổi trước evidence/approval.
- Security giữ config fail-fast, secrets backend-only và scope test/staging. Acceptance target docs/current routes khớp, no live consumer bị xóa, config checklist có đủ required fields. Out of scope deploy/production mutation/framework/dependency upgrades. Gate static diff/reference/contract và checkpoint, runtime readiness còn pending Final.

### Final — Comprehensive Integration & Acceptance Verification

- Objective nghiệm thu toàn bộ phạm vi đã duyệt và các gate liên quan. Scope gồm mọi selected WP, conditional risks cần verification, ma trận mục12. Effort L, phụ thuộc số nhánh được chọn.
- Required approval gồm execution Final, DB test/staging/fixtures-cleanup, email nếu có delivery tests và topology access. Decisions tương ứng WP phải chốt trước verification. Dependencies implementations đã selected/static complete, môi trường transaction-capable và dữ liệu test legacy/current.
- Frontend/backend chạy checks/build/E2E theo scope. API xác minh contracts/errors/auth, DB real indexes/transactions/CAS/concurrency. Nếu phát hiện cần sửa application/API/schema, xử lý trong scope đã duyệt hoặc xin quyết định cho thay đổi hợp đồng, rerun phần bị ảnh hưởng.
- Security dùng dữ liệu test riêng, không fixture production, không mail thật ngoài approval. Acceptance là toàn bộ required cases trong scope có evidence thực và cleanup verified, conditional claims được kết luận theo evidence. Out of scope production deployment nếu chưa được yêu cầu. Completion gate ghi rõ PASS/PARTIAL/BLOCKED/DEFERRED từng case, mọi required gap phải giải quyết trước acceptance, không đóng gate bằng static review.

## 9. API/Database Impact Assessment

| Scope | Existing reuse | Potential contract/DB impact cần approval |
| --- | --- | --- |
| WP01 | Task CRUD/status/review, metadata fields, transaction helper | Transition/error semantics thay đổi theo PD01/02, API_SPEC cập nhật. Chưa cần schema |
| WP02/03/07/08/09/13 | Existing clients/hooks/Profile privacy endpoint/router/controls | Chủ yếu frontend, chưa dự kiến endpoint/schema mới |
| WP10 Registration | Batch IDs như Schedule, giữ Registration DTO/order/null refs | Không cần đổi API hoặc schema |
| WP10 MyTasks | A giữ existing fan-out | B endpoint GET /api/my-tasks là proposal, auth/onboarding/no-store, owner inferred, membership intersection, DTO/query/pagination và date ordering phải được duyệt. Không nhận userId tùy ý |
| WP04 | GET schedule hiện có và helpers | Nếu thêm task source, chọn additive typed events hoặc frontend merge personal-task result. Khuyến nghị merge tại frontend từ nguồn personal-task dùng chung nếu PD10-B duyệt, giữ legacy GET schedule. Range/pagination coverage phải đủ event trong tháng |
| WP06 | Existing Team remove/transactions/User refs | Conditional leave/transfer endpoints và former-assignee DTO. Retain done assigneeId tránh history entity. Nếu cần schema thay thế thì quay lại approval |
| WP11 dates | Existing date validators/fields | Conditional tuple compare bảo vệ partial writes,409 conflict documented, chưa public revision/schema |
| WP11 indexes | Current declared invariant indexes | Verify actual index existence/readiness. Candidate queries gồm memberIds list, owner+date task scope, visible+startDate listing. Chọn index bằng explain/data, kiểm duplicates trước unique index readiness |
| WP12/14/15 | Config/docs/helpers | Required secret placeholder, topology requirement. Chưa cần schema hoặc proxy trust change từ roadmap |

MyTasks architecture comparison cụ thể như sau.

| Approach | Payload/query cost | Membership enforcement | Calendar reuse / trade-off |
| --- | --- | --- | --- |
| Client fan-out | 1+N HTTP, nhận cả tasks đội trước lọc, dễ giữ API | Backend kiểm mỗi team, client lọc personal scope, lỗi một đội cần rõ | Reuse đơn giản nhưng Calendar cũng có thể lặp fan-out. Giữ cho scope tối thiểu khi chưa có evidence mở API |
| Personal-task endpoint | Một HTTP, backend đọc current team IDs rồi tasks theo assignee+teamId, projection/ordering bounded nếu contract cho phép | Server inferred user, intersection current membership mỗi request, Admin không bypass | Cùng nguồn cho MyTasks và Calendar task events, có lợi rõ nếu PD06-B duyệt. Pagination/range cần tránh calendar mất events, auth/filter tests và API maintenance tăng |

Không tự thêm endpoint chỉ vì có fan-out. Đề xuất PD10-B khi Calendar sử dụng cùng nguồn đã được chọn hoặc profiling chứng minh cost. Không lấy trang MyTasks hiện tại làm toàn bộ calendar dataset nếu API đã pagination.

## 10. Security & Data Integrity Requirements

- Backend quyết định role/ownership/membership/Leader, IDs từ URL/context chỉ là input. Admin vẫn phải có membership để đọc workspace, calendar task source và mutations.
- Team mutation tiếp tục transaction touch để serialization, assignment chỉ current member cho active tasks. Nếu PD04 giữ done former assignee thì chỉ ngoại lệ lịch sử được phê duyệt, reopen phải reassign hợp lệ atomically.
- Task review/status/create/edit chung invariant được duyệt, metadata đúng nghĩa sau reopen/reassign. Label done không hứa review khác contract.
- Client response apply phải current user/token/generation, abort chưa thay thế ownership check. Invalidations và error states không trộn dữ liệu giữa phiên.
- Profile/privacy/security dùng existing CAS, dotted updates/DTO allowlists, saved visibility/defaults bảo toàn. Recovery/revocation/onboarding behavior không bị thay do UI refactor.
- Hackathon date invariant được bảo vệ dưới concurrency, archive/restore giữ IDs/relations/dates trừ fields người dùng thực sự sửa. PD07 xác định join/create visibility policy.
- Validation whitelist, escaped regex, URL policy, safe return targets, không lộ hash/token/secret hoặc former-member email ngoài policy. REST envelopes/ISO UTC/ObjectId strings tiếp tục áp dụng.
- Required indexes sẵn sàng trước traffic theo thiết kế được duyệt. Runtime indexes/replica set/explain cần evidence. Quota proxy trust chỉ thay khi có topology evidence và approval.
- Test fixtures thuộc DB local/test/staging đã xác nhận, cleanup exact-owned IDs và verify. Production configuration readiness chưa cấp phép deploy hoặc tạo fixture production.

## 11. Scope Classification

MUST/SHOULD là đề xuất ưu tiên sau approval, chưa phải lệnh triển khai. Một finding có thể gồm fix source và verification riêng.

| Category | Scope | Lý do |
| --- | --- | --- |
| MUST IMPLEMENT | WP01 invariants/labels sau PD01/02, WP02 session guard, WP07 sau PD08, WP09, WP11 dates sau PD09, WP12 required config, WP14 current docs, WP10 failed/empty | Correctness/security/accessibility, contract hoặc trạng thái người dùng có impact rõ |
| SHOULD IMPLEMENT | WP02 freshness sau PD12, WP03,WP05,WP08, WP10 batching, explicit invariant-index readiness | Integration/UX/maintenance có evidence và tận dụng code hiện có |
| SHOULD IF APPROVED | WP04 PD06-B và personal-task source PD10-B | Calendar đạt scope Workspace, chỉ sau chọn semantics/API |
| OPTIONAL | WP13,WP15, WP14 unused cleanup | Core acceptance không phụ thuộc thẩm mỹ/cleanup này, lợi ích nhỏ |
| DEFER | WP06 đến khi PD03–05 chốt, đặc biệt transfer và former-attribution contract; endpoint mới khi chưa có Calendar approval hoặc performance evidence | Tránh mở lifecycle/API/schema thiếu quyết định |
| VERIFY ONLY | R2-05 actual indexes/plans, R2-08 topology/quota, effects race R2-01/02, actual deployment env | Source có gap/condition nhưng actual failure/index/host state chưa được xác minh. Fix source approved vẫn có thể làm, runtime claim chờ Final |

Nếu chỉ chọn scope tối thiểu, Calendar giữ tracked-hackathon với copy rõ, membership giữ rule hiện tại và labels lifecycle giữ cũ. Các limitations này phải được ghi vào acceptance scope, không tự đánh các findings tương ứng là fixed.

## 12. Final Verification Plan

P0–P5 chỉ static inspection, diff review, contract consistency và checkpoint theo yêu cầu R3. Tập trung execution ở Final. Approval ngoại lệ phải ghi rõ lệnh/loại kiểm tra/môi trường, không suy từ permission đọc repo thành permission DB/mail/production. Evidence cũ có thể tái sử dụng khi code/config/dependencies/conditions không đổi, ghi rõ là lịch sử và giới hạn.

| Verification group | Cases bắt buộc theo scope được chọn | Evidence / gate |
| --- | --- | --- |
| FV01 Business journey | Discover/filter/page/detail→Save/self-report→create/join→Detail/Board→MyTasks→Schedule, happy/empty/error/archived/deep links | Browser E2E user/Leader/member, actual data links và context, khác registered với participation |
| FV02 Auth/authz | Guest/User/Admin/Leader/Member, expired/revoked tokens, onboarding incomplete, cross-user Registration/cross-team task, mass assignment/privacy | HTTP matrix và browser routes, no secret/DTO leak, backend enforcement |
| FV03 Session/freshness | Deferred save A→logout→loginB, stale401, refetch/mutation/error across pages, profile revision responses | Controlled delayed requests và reload, verify DB owner, UI không nhận state phiên cũ |
| FV04 Task workflow | Create/edit/status/review, self-assigned Leader, Member transitions, comments/reject/reopen/reassign/metadata, legacy task statuses | Real HTTP+DB, UI Profile4 labels, invariant giữ mọi paths |
| FV05 Membership | Duplicate create/join, invite expiry/revoke, remove/leave active/done nếu chọn, former attribution/privacy/reopen, transfer nếu chọn | DB transactions/races actual, Leader invariant và unique membership, không task orphan |
| FV06 Hackathon/Registration | Concurrent partial-date edits,409 retention, archive/edit/restore/repeated restore, saved status/remove và related IDs | Actual DB readback/date invariant/relations, public404/restore200, scope PD07 |
| FV07 Calendar | Task date/status/reassign/remove/membership changes, saved unsave/archived, optional endDate, timezones/month boundaries/source links, pagination/range coverage | Calendar/agenda browser và DB source comparison, không duplicate events, no manual dates copy |
| FV08 DB | Inventory indexes, unique duplicate failures, Team required readiness on fresh/init failure, CAS legacy missing0/onboarding, assignment/removal/review concurrency | Real isolated DB, replica set transactions, explain selected queries, index declarations chưa thay actual evidence |
| FV09 API contracts | Current endpoints/DTO/errors/query limits/empty/null refs/delete200/no-store, legacy consumers getDashboard | HTTP contract matrix và docs comparison, mọi API changes đã duyệt |
| FV10 Responsive/a11y | 320/390/768/1440px, long content/zoom, drawer initial/contain/restore/inert, invalid focus/forced colors, modal pending/error/Escape, tables/board/calendar | Browser/keyboard/touch/screen-reader checks thích hợp, computed styles/contrast evidence, manual acceptance |
| FV11 Targeted performance | Registration batch query count, MyTasks request count/payload, representative dataset/query plans, counts/calendar rendering nếu hot path | Baseline/after cùng conditions và dataset, đo trước claim cải thiện; chưa định latency SLA khi thiếu baseline |
| FV12 Config/build | Approved builds, package scripts liên quan, fail-fast missing/present config, health DB down/up, SPA refresh/CORS, actual staging proxy two-source/header behavior, email disabled/enabled paths theo approval | Staging/local logs redacted, required-secret provisioning checklist, proxy policy evidence trước thay trust, email delivery riêng nếu được phép |

Final phải tiếp nối các gate cũ gồm T01–T08 phần bị ảnh hưởng, Q13/Q14, Auth/Profile DB/concurrency/mail/browser còn mở, Admin manual, Navigation manual và proxy verification. Case không liên quan selected scope vẫn ghi status/owner/blocker lịch sử, không tự đóng. Nếu mục bắt buộc còn BLOCKED thì báo cụ thể và chưa tuyên bố release-ready. Production config readiness có thể cần dashboard evidence từ người dùng, không suy từ YAML. Email delivery tests dùng recipient/sender được phép và quota cleanup, không gửi ngoài phạm vi.

Mỗi evidence ghi baseline commit/diff, config không secret, dataset/environment, expected/actual, status và cleanup. Chỉ rerun tests bị ảnh hưởng khi có fix hoặc evidence nghi ngờ, tránh full suite lặp mỗi WP. Comprehensive system integration thực hiện ở Final theo scope được duyệt. Release/merge/deploy cần yêu cầu riêng sau acceptance.

## 13. Deferred Items

| Item | Lý do defer / điều kiện mở lại |
| --- | --- |
| WP06 full leave/transfer/history | Chưa có PD03–05 và former-assignee DTO policy. Chốt lifecycle trước implementation, không xóa/reassign done chỉ để giải phóng membership |
| Calendar meetings/personal manual events, all-team calendars | Ngoài PD06-B tối thiểu, chưa có product evidence hoặc approval |
| MyTasks endpoint nếu PD06-B chưa chọn và chưa đo cost | Giữ client contract hiện hữu sau failed/empty fix. Mở lại khi reuse/measurement đủ rõ |
| Bulk indexes/aggregation cache/materialized counters/virtualization | Chưa có query plans hoặc profiler evidence, tăng maintenance không có số đo |
| Proxy trust change | Topology/bypass/header verification còn thiếu. Tập hợp ở Final, chỉ thay sau evidence và explicit approval |
| Lifecycle labels WP15 | Optional copy, chưa là official finding. Có thể bỏ để tập trung correctness |
| Skeleton cleanup rộng/refactor toàn repo/framework/dependency migration | Scope thấp hoặc ngoài mục tiêu. Chỉ cleanup exact-unused có references evidence trong WP14 |
| Realtime, chat, AI, organizer portal, actual participation verification | Ngoài mục tiêu refinement hiện tại, fetch/invalidation đáp ứng luồng đề xuất |

## 14. Approval Checklist

- [ ] Chọn scope MUST/SHOULD/OPTIONAL, ghi rõ include/defer WP01–WP15 và subparts. Roadmap approval chưa phải implementation phase authorization.
- [ ] Chốt PD01/02 cho Task review và Leader self-assigned, PD08 privacy, PD09 concurrency, PD12 freshness trước P0 phụ thuộc.
- [ ] Chốt PD07 archive/workspace trước contextual team/Calendar/lifecycle work.
- [ ] Chọn include/defer WP06, ghi PD03/04/05 và endpoint/DTO implications nếu include.
- [ ] Chốt PD06-A/B và PD10-A/B cùng phạm vi Calendar dataset/pagination, approve API mới nếu chọn.
- [ ] Chọn PD11 và WP15 hoặc explicit defer.
- [ ] Chấp thuận thứ tự P0 sớm có WP09/WP12-A/WP14-A, WP08 ở P1, static implementation gates và execution tập trung Final. Mỗi phase sẽ chờ yêu cầu riêng.
- [ ] Duyệt chính xác API/DB changes của scope đã chọn, không mặc định thêm schema/index/proxy trust từ roadmap.
- [ ] Khi mở Final, xác nhận local/test/staging DB, permissions/indexes/transactions, fixture cleanup, browser/manual reviewers và phạm vi mail nếu có. Ngoại lệ execution trước Final cần duyệt riêng.
- [ ] Chỉ định cách giải quyết các gate T01–T08/Q13/Q14/Auth/Profile/Admin/Navigation/proxy còn mở và evidence cần nhận từ hosting.

R3 chỉ tạo roadmap này, bổ sung completion summary trong PROJECT_REVIEW và checkpoint PROGRESS. Không có runtime verification hoặc implementation mới. Các findings/evidence gốc và severity giữ nguyên, recommended options/phase order là proposal để người dùng review.

**PHASE R3 — CONSOLIDATED PRODUCT REFINEMENT ROADMAP COMPLETED — AWAITING PRODUCT DECISIONS AND IMPLEMENTATION APPROVAL.**
