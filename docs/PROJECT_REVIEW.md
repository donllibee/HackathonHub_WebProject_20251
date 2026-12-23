# HackathonHub — Project Review

## 1. Executive Summary

Phase R0, ngày 2026-12-20. Static review trên local `main`, HEAD `1647431`, working tree ban đầu sạch. Phạm vi gồm Discovery/Detail/Saved/Registration Tracking, Teams/Tasks/Schedule và supporting Auth/Profile/Admin. Source hiện tại được dùng xác định behavior. Các checkpoint cũ chỉ cung cấp bối cảnh và giới hạn nghiệm thu.

HackathonHub giúp sinh viên tìm cuộc thi, theo dõi kế hoạch đăng ký và phối hợp công việc trong đội. Hai cụm chức năng đã có giá trị riêng rõ ràng. Điểm yếu chính nằm ở bước chuyển từ cuộc thi đang quan tâm sang đội và cách Lịch đại diện cho Workspace. Luồng Task đã có nhận việc, gửi duyệt và nhận xét nhưng đường sửa tổng quát của Leader có thể bỏ qua quy trình duyệt.

Không xác định P0 từ phần source đã đọc. Hai P1 là R0-01 (tính nhất quán duyệt Task) và R0-02 (Admin thiếu điều khiển privacy còn hiệu lực). Các P2 tập trung vào giữ context, phạm vi lịch, độ mới dữ liệu và vòng đời thành viên. Mọi recommendation là đề xuất chờ phê duyệt.

Đây là phân tích tĩnh. Không chạy ứng dụng, test, build, browser, kết nối DB hoặc kiểm chứng deployment. Không tuyên bố runtime/E2E PASS. Các gate T01–T08, Q13/Q14 và nghiệm thu manual đang mở giữ trạng thái theo PROGRESS.

## 2. Current Product Overview

### Định vị và nguồn dữ liệu

- Target chính là sinh viên/người tìm hackathon và thành viên/Leader đội thi. Admin quản lý danh mục cuộc thi và xem thống kê, danh sách tài khoản.
- Giá trị chính gồm khám phá tập trung, theo dõi cá nhân và giao việc có người chịu trách nhiệm. Registration thật diễn ra tại URL ban tổ chức.
- `Hackathon` giữ thông tin cuộc thi và dates. `Registration` giữ lượt lưu cùng trạng thái tự khai báo. `Team` giữ membership và Leader. `Task` giữ công việc, assignee, deadline và trạng thái duyệt. Schedule là dữ liệu suy ra từ Registration và Hackathon, chưa có entity sự kiện riêng.
- Saved tương ứng với sự tồn tại của Registration. Trạng thái `saved/preparing/registered` mô tả kế hoạch cá nhân. Membership độc lập với Registration. Actual participation, xác nhận từ ban tổ chức và kết quả cuộc thi chưa có nguồn dữ liệu.
- Registration deadline, start/end dates mô tả thời gian sự kiện. `archived` mô tả visibility quản trị. Sau hạn đăng ký vẫn có thể lưu, tạo đội và làm Task nếu cuộc thi còn visible.

Nguồn chính gồm [models](../backend/src/models/), [App routes](../frontend/src/App.jsx), [registration controller](../backend/src/controllers/registration.controller.js), [team controller](../backend/src/controllers/team.controller.js), [schedule controller](../backend/src/controllers/schedule.controller.js).

### Supporting modules

Auth có register/login, giữ session, onboarding, recovery và Account Security. Profile có owner editor, privacy, preview và public profile theo quyền. Admin có Dashboard, Hackathon CRUD/archive/restore và User list read-only. Những module này phục vụ truy cập, phối hợp và duy trì nội dung. Email recovery/change-email phụ thuộc cấu hình bật tính năng và dịch vụ mail. Review chỉ xác nhận code path, chưa xác minh cấu hình vận hành. [Auth routes](../backend/src/routes/auth.routes.js), [Security routes](../backend/src/routes/accountSecurity.routes.js), [recovery config](../backend/src/config/recovery.js), [email-change config](../backend/src/config/emailChange.js).

## 3. Feature Inventory

Mọi API dưới đây có prefix `/api`. “Có” nghĩa là có implementation tĩnh, mức nghiệm thu runtime nằm ngoài R0. Dependency chung là API client, AuthContext và guards ở các trang protected.

| Feature / loại | Role và entry point / route | Purpose, input → output | Entities / APIs / dependencies | Trạng thái |
| --- | --- | --- | --- | --- |
| Discovery / Core | Guest, authenticated, navbar `/` | q/topic/format/openOnly/page → cards, total, pages | Hackathon, GET `/hackathons`, Filters/useHackathons | Có, server pagination, sort cố định startDate ASC |
| Detail / Core | Card `/hackathons/:id` | ID → mô tả, organizer, URLs, dates, Save | Hackathon, GET `/hackathons/:id`, SaveButton | Có, archived trả 404 |
| Save / Core | Card, Detail | hackathonId → Registration và trạng thái nút | POST `/registrations`, RegistrationsContext | Có, cần login/onboarding |
| Tracking / Core | Navbar `/my-hackathons` | title search, status, đổi status/bỏ lưu → danh sách cá nhân | Registration + Hackathon, GET/POST `/registrations`, PATCH/DELETE `/registrations/:id` | Có, self-reported |
| Tạo đội / Core | `/teams` form | name + chọn hackathonId → đội của Leader | Team/Hackathon, GET/POST `/teams`, GET `/hackathons` | Có, selector phân trang 50 |
| Tham gia/mời / Core | `/teams`, Team Detail | mã mời → membership, tạo/revoke mã → trạng thái mời | Team, POST `/teams/join`, GET/POST/DELETE `/teams/:id/invite-code` | Có, mã 10 phút, Leader quản lý |
| Team Detail / Core | Team card `/teams/:id` | ID → thành viên, progress, pending review | Team/User/Hackathon/Task, GET `/teams/:id`, GET `/teams/:id/tasks` | Có, membership-gated |
| Xóa thành viên / Core | Leader ở Team Detail | userId → loại membership khi hết assigned tasks | DELETE `/teams/:id/members/:userId`, Task check | Có, self-service leave chưa có |
| Team Board / Core | `/teams/:id/board` | task form/filter → board bốn trạng thái | Task, POST/PATCH/DELETE `/teams/:id/tasks[/:taskId]` | Có, dùng TeamDetail chung |
| Task workflow / Core | Board, MyTasks | nhận việc/gửi duyệt, Leader nhận xét → trạng thái | PATCH `/teams/:id/tasks/:taskId/status`, POST `.../:taskId/review` | Có, xem R0-01 |
| MyTasks / Core | Navbar `/my-tasks` | q/team/status/overdue → task được giao, progress cá nhân | GET `/teams` + GET tasks mỗi đội, status API | Có, fan-out phía client |
| Schedule / Core, phạm vi hẹp | Navbar `/schedule`, Saved | tháng → deadline/start/end của cuộc thi đã lưu | GET `/schedule`, Registration/Hackathon, calendar helpers | Có, read-only, chưa có task/team events |
| Authentication / Supporting | `/login`, `/register` | thông tin tài khoản → session và redirect | User, POST `/auth/login`, `/auth/register`, GET `/auth/me` | Có, password validation/sessionStorage |
| Onboarding / Supporting | guard `/onboarding` | hồ sơ bắt buộc → quyền tiếp tục journey | User, profile/onboarding API | Có, deep-link guards |
| Profile / Supporting | account menu `/profile`, `/profile/preview`, `/users/:userId` | profile/privacy/revision → owner/public DTO, shared activity | User/Team/Task, `/profile/me`, `/profile/me/privacy`, `/profile/me/preview`, `/profile/me/activity`, `/users/:userId/profile` | Có, visibility theo viewer, xem R0-02 |
| Account Security / Supporting | `/account/security`, forgot/reset/verify routes | mật khẩu/email/token → security operation/status | `/auth/change-password`, `/change-email`, `/verify-email-change`, `/logout-all`, `/forgot-password`, `/reset-password` dưới auth | Có, email flows phụ thuộc config |
| Admin Dashboard / Supporting | Admin navbar `/admin/dashboard` | GET → counts, visible/archive breakdown | User/Hackathon/Team/Registration/Task, GET `/admin/statistics` | Có, counts là record counts |
| Admin Hackathons / Supporting | `/admin/hackathons` | form/q/topic/archive/page → quản lý danh mục | GET `/admin/hackathons`, POST `/hackathons`, PATCH/DELETE `/hackathons/:id`, POST `.../restore` | Có, modal dùng form chung |
| Admin Users / Supporting | `/admin/users` | q name/email, role/page → DTO list | GET `/admin/users`, User projection | Có, read-only |

Không xác định feature Optional độc lập cần thêm hoặc bỏ ở R0. Potentially Redundant được ghi ở R0-08, mức CTA. Các file component còn TODO không đủ để kết luận thiếu feature vì form/board thực tế nằm trong trang.

Bằng chứng inventory gồm [pages](../frontend/src/pages/), [API clients](../frontend/src/api/), [backend routes](../backend/src/routes/), [TeamDetail](../frontend/src/pages/TeamDetail.jsx), [MyTasks](../frontend/src/pages/MyTasks.jsx), [Profile routes](../backend/src/routes/profile.routes.js), [User profile routes](../backend/src/routes/userProfile.routes.js).

## 4. Product Strengths

- S01 — STRENGTH. Card/Detail chia sẻ SaveButton và Saved dùng chung RegistrationsContext, có link tới danh sách đã lưu. Discovery giữ search khi mở Detail và quay lại bằng location state. Điều này giảm thao tác lặp trong journey tìm–lưu. [Card](../frontend/src/features/hackathons/HackathonCard.jsx), [Detail](../frontend/src/pages/HackathonDetail.jsx), [SaveButton](../frontend/src/features/registrations/SaveButton.jsx).
- S02 — STRENGTH. MyHackathons nói rõ trạng thái tự cập nhật và dẫn sang trang chính thức. Admin đếm Registration records, tránh suy ra số người tham gia thật từ membership hoặc trạng thái tự khai báo. [MyHackathons](../frontend/src/pages/MyHackathons.jsx), [statistics](../backend/src/controllers/adminStatistics.controller.js).
- S03 — STRENGTH. Membership được kiểm tra ở backend, Admin ngoài đội cũng chịu phạm vi này. Mutation dùng transaction đọc lại membership, assignee phải trong đội, xóa thành viên bị chặn khi còn Task. Đây là nền tảng nhất quán cho cộng tác. [teamAccess](../backend/src/middleware/teamAccess.js), [teamMutation](../backend/src/utils/teamMutation.js), [task controller](../backend/src/controllers/task.controller.js).
- S04 — STRENGTH. Archive giữ quan hệ dữ liệu, Saved/Teams/Schedule có dấu lưu trữ, public detail ẩn, restore chỉ đổi archive flag. Dữ liệu cộng tác có thể tiếp tục sử dụng. [hackathon controller](../backend/src/controllers/hackathon.controller.js), [schedule](../frontend/src/pages/Schedule.jsx), [Teams](../frontend/src/pages/Teams.jsx).
- S05 — STRENGTH. Public Profile dùng privacy, shared teams và DTO, cung cấp context cộng tác cho link thành viên. Team Board phục vụ vận hành đội, MyTasks phục vụ việc được giao xuyên đội. Hai giao diện có mục đích riêng. [public profile controller](../backend/src/controllers/publicProfile.controller.js), [TeamDetail](../frontend/src/pages/TeamDetail.jsx), [MyTasks](../frontend/src/pages/MyTasks.jsx).

## 5. User Journey Review

| Bước / vị trí | Ý định và CTA / dữ liệu | Context, empty/edge và đánh giá |
| --- | --- | --- |
| Discover `/` | Tìm phù hợp, xem card/detail, Save | Server search/filter/page, sort cố định. Không có tùy chọn sorting. Empty/error dùng list states. Guest Save yêu cầu login |
| Detail | Đọc đủ thông tin, mở đăng ký chính thức | Dates/URLs có sẵn, back giữ query khi đến từ Discovery. Archived/direct invalid trả lỗi có retry/back |
| Save → Tracking | Theo dõi và đổi tự khai báo | Shared context, CTA Saved rõ. Empty dẫn Discovery. Login return từ Save chỉ giữ pathname, làm rơi query discovery, xem R0-07 |
| Tracking → Team | Tạo/tham gia đội cho cuộc thi đang quan tâm | Chưa có CTA truyền hackathonId từ Saved/Detail, phải mở Teams và chọn lại, xem R0-03 |
| Team → Task | Leader mời, phân công, member nhận việc/gửi duyệt | Có mã mời, board, member/profile context, assignee và deadline. Empty task progress 0%. Leader thấy pending review |
| Multi-team → MyTasks | Xem việc cá nhân tập trung | Có team filter, deadline order, link đúng board. Một request đội lỗi có thể làm toàn bộ tổng hợp lỗi, xem R0-06 |
| Task → Schedule | Muốn nhìn các deadline workspace | Lịch chỉ hiển thị cuộc thi đã lưu. Người có đội/task nhưng chưa lưu cuộc thi có thể thấy lịch rỗng, xem R0-04 |
| Complete participation | Nhìn công việc xong và sự kiện kết thúc | `done` phản ánh Task. endDate là mốc lịch. Chưa có trạng thái hoàn tất tham dự được xác nhận. Giữ giới hạn này, chưa có căn cứ yêu cầu thêm workflow |

Các empty states quan trọng có đường quay về khám phá/đội và reset filters. Không xác định dead-end toàn phần ở phần đã đọc. Friction tập trung vào chuyển domain và context. Nguồn nằm trong các pages/inventory và [auth validation](../frontend/src/features/auth/authValidation.js).

## 6. Hackathon Domain Review

Discovery trả cuộc thi visible, search title/topic contains không phân biệt hoa thường, escape regex, format enum, openOnly theo registrationDeadline, pagination server với limit tối đa 50 và sort startDate ASC + ID ổn định. Sorting do hệ thống quyết định, UI chưa cho chọn. Chưa có bằng chứng nhu cầu bắt buộc thêm sort mới. [query validation](../backend/src/utils/validateHackathon.js), [hackathon controller](../backend/src/controllers/hackathon.controller.js).

Card có title/topic/format/organizer/location/deadline/start và Detail bổ sung description, endDate nếu có, official/source URL. Badge “Đang mở đăng ký/Đã hết hạn đăng ký” dựa deadline. Chưa biểu diễn riêng upcoming/ongoing/ended. Sau endDate, nhãn hết hạn đăng ký vẫn đúng về deadline nhưng ít giúp người dùng nhận ra sự kiện đã kết thúc. Đây là opportunity diễn đạt lifecycle P3 nếu được chọn, chưa phải lỗi dữ liệu hay yêu cầu đóng workspace. [Card](../frontend/src/features/hackathons/HackathonCard.jsx), [Detail](../frontend/src/pages/HackathonDetail.jsx).

Saved bao gồm cả preparing/registered. Bỏ lưu xóa Registration cùng trạng thái tự khai báo, đồng thời loại các event tương ứng khỏi Schedule ở lần tải sau. Team/Task giữ nguyên. Archive ẩn public discovery/detail, giữ dữ liệu trong API cá nhân và vẫn cho sửa Registration/Task. Restore khôi phục visibility với cùng ID và dates. Cách này hợp lý với dữ liệu lịch sử, nhưng policy về việc mời thêm thành viên sau archive chưa được diễn đạt trong UI. Không có bằng chứng cần tự khóa workspace. [registration controller](../backend/src/controllers/registration.controller.js), [team controller](../backend/src/controllers/team.controller.js).

## 7. Workspace Domain Review

### Team

Create yêu cầu cuộc thi visible và tự đặt creator làm Leader/member. Unique multikey index ràng buộc một người thuộc tối đa một đội mỗi cuộc thi. Người dùng có thể thuộc nhiều đội ở các cuộc thi khác nhau. Join qua mã mời, có expiry/revoke và duplicate handling. Không có luồng Leader thêm trực tiếp bằng email trong routes hiện tại. Sau archive, create mới bị chặn nhưng join đội hiện hữu vẫn xét mã/membership mà chưa xét archive. Đây là policy cần nêu rõ nếu refinement chạm vào lifecycle. [Team model](../backend/src/models/Team.js), [routes](../backend/src/routes/team.routes.js), [controller](../backend/src/controllers/team.controller.js).

Leader có quyền xóa thành viên khác, không thể xóa Leader. Check mọi assigned Task bao gồm `done`. Member chưa có self-service leave, chuyển Leader, đóng hoặc xóa đội. Tác động và đề xuất có điều kiện ở R0-05. Không suy ra các khả năng đó thuộc MVP bắt buộc.

### Task

Board phục vụ toàn bộ công việc đội, CRUD/assignment/review của Leader và hành động assignee. MyTasks chỉ tổng hợp việc được giao cho viewer xuyên đội, thêm lọc team/status/overdue. Progress đội là done/all team tasks, progress cá nhân là done/all assigned tasks. Cả hai là tỷ lệ Task, chưa đo effort hoặc mức hoàn tất tham gia hackathon. Việc hiển thị cùng một Task ở hai scope có mục đích rõ.

DueDate được validate timestamp, không buộc nằm trong event dates. Công việc chuẩn bị và hậu kỳ vì vậy được phép. Việc đổi deadline chỉ cập nhật Task, MyTasks thấy sau fetch lại, Schedule chưa có nguồn này. Review metadata và chuyển trạng thái có bất nhất ở R0-01. [task controller](../backend/src/controllers/task.controller.js), [input validation](../backend/src/utils/teamInput.js), [Task model](../backend/src/models/Task.js).

### Schedule

API đọc Registration của caller, lấy Hackathon hiện tại và tạo deadline/start/end ở frontend. End date optional, ngày lỗi bị bỏ qua trong helper. Group ngày/tháng dùng timezone trình duyệt, lưu trữ dựa timestamp UTC. Hai viewer ở timezone khác nhau có thể thấy ngày khác nhau với cùng instant, phù hợp cơ chế hiện tại. Chưa thấy nhãn timezone tường minh trong lịch.

Không có event CRUD, lịch họp đội hay lịch cá nhân tự nhập. Không phát sinh nhập trùng ngày thủ công. Admin đổi dates được phản ánh lần API fetch tiếp theo. Schedule không có live synchronization hay task source. Lịch liên kết trực tiếp với tracked Hackathons, mức tích hợp Workspace còn hạn chế theo R0-04. [schedule controller](../backend/src/controllers/schedule.controller.js), [calendar helpers](../frontend/src/features/schedule/calendar.js), [Schedule page](../frontend/src/pages/Schedule.jsx).

## 8. Feature Integration Matrix

Các status đánh giá cả nguồn dữ liệu và journey. Synchronization “fetch” là tải lại source hiện tại, chưa hàm ý realtime.

| Module A | Module B | Current Relationship | Integration Status | Issue | Recommendation |
| --- | --- | --- | --- | --- | --- |
| Hackathon | Saved | Registration.userId/hackathonId, context dùng Save + Saved | CONNECTED | Metadata có thể cũ khi context còn mounted, R0-09 | Xem R0-09 |
| Hackathon | Tracking | Registration.status tự khai báo, official link | CONNECTED | Chưa có xác nhận organizer, đúng phạm vi | Giữ cách gọi trạng thái rõ ràng |
| Hackathon | Team | Team.hackathonId, creation kiểm visible, unique membership/event | PARTIALLY CONNECTED | Lựa chọn lại cuộc thi, R0-03 | Truyền context tạo đội |
| Hackathon | Task | Task → Team → Hackathon | PARTIALLY CONNECTED | MyTasks hiện tên đội, thiếu tên cuộc thi | Cân nhắc thêm context từ team summary sẵn có khi xử lý R0-03 |
| Hackathon | Schedule | Registration chọn tập theo dõi, dates lấy Hackathon | CONNECTED | Fetch-only, xem R0-09 | Dùng dates authoritative khi refresh |
| Team | Task | teamId, member assignment, transactions, board links | INCONSISTENT | Quan hệ mạnh, workflow duyệt có đường đi khác R0-01 | Thống nhất invariant review |
| Team | Schedule | Chưa đọc Team, membership chưa tạo event | DISCONNECTED | Có đội nhưng lịch có thể rỗng R0-04 | Chốt phạm vi Lịch trước mở rộng |
| Task | Schedule | Chưa đọc Task/dueDate | DISCONNECTED | Deadline task vắng mặt R0-04 | Xem R0-04 |
| Profile | Team | Member ProfileLink, shared teams/privacy DTO, activity | CONNECTED | Privacy Admin thiếu control R0-02 | Xem R0-02 |
| Admin Hackathon | User experience | Cùng Hackathon source, archive/restore giữ relations | PARTIALLY CONNECTED | Client snapshots chưa đồng bộ ngay R0-09 | Refresh strategy thống nhất |
| Tracking | Actual participation | Official URL và tự khai báo | NOT REQUIRED | Chưa có source xác nhận thực tế | Giữ phạm vi hiện tại |

Nguồn bằng chứng là controllers/models cùng frontend pages được dẫn ở mục 2–7. Schedule lấy tập ID từ Registration, Team lấy hackathon summary và Task chỉ tham chiếu teamId. DB relation riêng chưa giải quyết các context/entry point còn thiếu.

## 9. Business Scenario Analysis

Kỳ vọng dưới đây là đánh giá sản phẩm cho tình huống, chưa bổ sung hợp đồng. Tất cả là static analysis.

| ID | Kỳ vọng thực tế | Actual implementation / module | Gap, confusion, consistency và hướng xử lý |
| --- | --- | --- | --- |
| BS01 | Người mới tìm/đọc và quay về kết quả | Discovery query/page, card → detail giữ fromSearch | Happy path có context, login query gap R0-07 |
| BS02 | Lưu và ghi nhận đăng ký bên ngoài | Registration saved → preparing/registered, official link | Trạng thái tự khai báo rõ, bỏ lưu cũng mất tracking record |
| BS03 | Tạo/join đúng cuộc thi | Teams chọn lại Hackathon hoặc nhập mã, creator thành Leader | Context gap R0-03, membership không phụ thuộc Saved |
| BS04 | Leader mời và giao đúng member | Invite join, create task kiểm assignee, review endpoint | Happy path có quyền, đường sửa status khác R0-01 |
| BS05 | Phối hợp nhiều đội | GET Teams theo membership, unique theo hackathon | Nhiều cuộc thi được phép, cùng cuộc thi trả 409 theo index |
| BS06 | Theo dõi việc cá nhân xuyên đội | MyTasks fan-out, filter assignee, sort dueDate | Một request lỗi ảnh hưởng toàn tập R0-06 |
| BS07 | Deadline Task đổi phản ánh lịch làm việc | Task update, board/mytasks thấy ở fetch tiếp, Schedule chưa đọc | Chưa mất consistency DB, gap phạm vi lịch R0-04 |
| BS08 | Member rời/xóa có xử lý trách nhiệm còn lại | Leader remove bị 409 với mọi assigned task, member chưa có leave | Giữ assignment an toàn, khó kết thúc membership R0-05 |
| BS09 | Bỏ lưu vẫn giữ đội/task | DELETE Registration, Team/Task không sửa, Schedule bỏ event ở fetch sau | Dữ liệu đội giữ nguyên, cần hiểu Saved quyết định lịch R0-04 |
| BS10 | Admin đổi dates được phản ánh | Cùng Hackathon record, Schedule/team lấy lại khi fetch, Saved context cache | Độ mới khác nhau giữa trang R0-09 |
| BS11 | Archive giữ lịch sử liên quan | Public ẩn/404, Saved/Team/Schedule vẫn có badge, Task hoạt động | Existing join còn cho phép, policy cần giải thích khi chốt lifecycle |
| BS12 | Restore đưa cuộc thi trở lại | Atomic archived=false, giữ IDs/dates/relations | Lần fetch sau hiển thị, chưa có realtime invalidation R0-09 |
| BS13 | Event kết thúc vẫn nhìn được công việc/lịch sử | endDate event nếu có, Task/Registration độc lập thời gian | Chưa có actual participation/completion source, giữ giới hạn, lifecycle copy P3 |
| BS14 | Empty state có hướng đi và phân biệt lỗi | Saved→Discovery, Tasks→Teams, Schedule→Discovery, Teams có form | MyTasks lỗi tải ban đầu đồng thời có thể hiện empty R0-06, lịch rỗng với active workspace R0-04 |
| BS15 | Chỉ truy cập phạm vi được phép | Registration user filter, Team membership, Task team scope, Profile privacy, Admin guards | Static paths có kiểm tra scope. R0 chưa chứng minh runtime authorization toàn hệ thống |

Bằng chứng BS01–03/09/14 nằm tại Detail/MyHackathons/Teams/SaveButton. BS04–08/15 nằm tại teamAccess/teamMutation/task.controller/MyTasks. BS10–13 nằm tại hackathon.controller/schedule.controller/RegistrationsContext. Đây là các source đã dẫn trong mục 3–8.

## 10. Missing Features

Các thiếu liên kết đã có bằng chứng gồm CTA giữ Hackathon context sang tạo đội (R0-03), nguồn Task/Team trong lịch Workspace nếu sản phẩm chọn phạm vi đó (R0-04), điều khiển privacy Admin đang có hiệu lực (R0-02). Self-service leave/chuyển Leader chỉ là đề xuất thiết kế cần quyết định (R0-05). Actual participation, lịch họp tự nhập, notification realtime, chat, AI và organizer portal chưa được chứng minh cần thiết cho mục tiêu hiện tại. R0 chưa có cơ sở yêu cầu bổ sung chúng.

## 11. Redundant Features

Chưa xác định module hoàn chỉnh dư thừa. Team Board và MyTasks phục vụ hai scope. Profile activity cung cấp context cộng tác, Admin Dashboard phục vụ điều hành danh mục. Redundancy cụ thể ở R0-08 là hai CTA Discovery cùng trang Saved. Quick filters và select status trùng cơ chế lọc nhưng phục vụ thao tác nhanh/chọn rõ, chưa đủ bằng chứng để bỏ một trong hai.

## 12. Business Logic Inconsistencies

R0-01 là invariant duyệt Task chưa thống nhất giữa các write paths. R0-02 là privacy policy vẫn áp dụng nhưng thiếu owner control ở Admin UI. R0-09 là độ mới snapshot giữa trang. Archive và event dates độc lập, Saved và Team độc lập, Task dueDate ngoài event dates đều là behavior hiện hữu, chưa đủ bằng chứng gọi là lỗi hợp đồng. Các policy này cần giữ rõ khi chọn refinement.

## 13. Product Risks

Rủi ro gồm hiểu nhầm Task done đã được duyệt khi metadata chưa tương ứng (R0-01), thiếu khả năng kiểm soát privacy Admin (R0-02), bỏ sót deadline vì hiểu Lịch bao quát Workspace (R0-04), lệ thuộc Leader để giải phóng membership (R0-05), mất toàn bộ góc nhìn Task khi một đội lỗi (R0-06), và nhìn dates cũ (R0-09). Không ghi nhận P0 có bằng chứng trong review này. Tính đúng runtime, trạng thái index/transaction DB và cấu hình mail chưa được kiểm chứng.

## 14. Prioritized Findings

### Danh sách ưu tiên

| ID | Module | Classification | Finding | Evidence | Priority | Effort | Recommendation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R0-01 | Tasks | INCONSISTENT | Leader edit/status có thể đưa task sang done thiếu review comment và giữ metadata cũ | task.controller update/review, TeamDetail edit radios | P1 | M | Thống nhất quy tắc completion giữa mọi write path |
| R0-02 | Profile/Admin | RISK | Admin thiếu privacy UI trong khi public policy vẫn hiệu lực | Profile isAdmin branch, publicProfile controller | P1 | S | Khôi phục owner control tối thiểu sau phê duyệt |
| R0-03 | Hackathon/Team | DISCONNECTED | Chưa truyền context cuộc thi sang tạo đội, MyTasks thiếu tên cuộc thi | Detail/MyHackathons/Teams/MyTasks | P2 | S | CTA preselect từ cuộc thi và bổ sung context có sẵn |
| R0-04 | Schedule | MISSING | Lịch trong Workspace chỉ phản ánh Saved Hackathon dates | schedule controller, calendar buildEvents | P2 | M | Chọn phạm vi lịch, ưu tiên tận dụng nguồn Task nếu được duyệt |
| R0-05 | Team lifecycle | WEAKNESS | Remove chặn cả done Task, member thiếu leave, Leader không thể chuyển vai trò | team controller remove, Team routes, Team index | P2 | M | Chốt chính sách offboarding và trách nhiệm lịch sử |
| R0-06 | MyTasks | RISK | Promise.all fail toàn tập và initial error kèm empty state | MyTasks load effect và render | P2 | S | Phân biệt failed/empty, cho retry rõ ràng |
| R0-07 | Discovery/Auth | WEAKNESS | Guest Save return chỉ giữ pathname, rơi query search/filter/page | SaveButton location.pathname | P2 | S | Giữ search trong safe return target |
| R0-08 | Saved UI | REDUNDANT | Hai CTA cùng dẫn Discovery | MyHackathons header Links | P3 | S | Giữ một CTA rõ nghĩa |
| R0-09 | Cross-module freshness | WEAKNESS | Saved context cache metadata, Schedule fetch riêng, chưa có invalidation chung | RegistrationsContext effect, usePersonalData | P2 | M | Refresh/invalidation có chủ đích khi vào lại trang |

### Behavior, impact và điều kiện xử lý

**R0-01 — verified implementation finding.** `update(false)` nhận cả status và assignee, gán trực tiếp rồi save. UI Leader có radio đủ bốn status. `update(true)` cũng cho Leader đặt done trực tiếp. Endpoint review riêng lại yêu cầu in_review và comment, ghi reviewedAt/lastReviewDecision. Vì vậy Task có thể done chưa qua review, hoặc reopen/reassign vẫn còn review metadata cũ. Người dùng MyTasks được giải thích done là đã được Leader chấp nhận, có nguy cơ hiểu nhầm lịch sử và trách nhiệm. Expected là một ý nghĩa completion nhất quán, kể cả Leader tự giao việc. Đề xuất duyệt policy rồi tái sử dụng cùng transition rules, reset hoặc bảo toàn metadata theo ý nghĩa đã chốt. Dependency là quyết định về quyền override Leader và review khi reassignment. [Task controller](../backend/src/controllers/task.controller.js), [TeamDetail](../frontend/src/pages/TeamDetail.jsx), [MyTasks](../frontend/src/pages/MyTasks.jsx).

**R0-02 — verified implementation finding, kế thừa ADM-C2-P01.** Admin chỉ có name/avatar editor, PrivacyForm bị loại khỏi nhánh Admin. Public policy vẫn đọc visibility/field flags của mọi target và cho phép public DTO khi phù hợp. Admin có dữ liệu cũ có thể tiếp tục được xem theo quyền đang lưu nhưng thiếu cách đổi từ UI. Expected là owner có thể kiểm soát policy đang áp dụng. Đề xuất control privacy tối thiểu hoặc policy Admin mới sau quyết định rõ, giữ dữ liệu hiện tại trong lúc chờ. Dependency là quyết định product privacy cho Admin. [Profile](../frontend/src/pages/Profile.jsx), [public controller](../backend/src/controllers/publicProfile.controller.js).

**R0-03 — verified journey gap, recommendation là design proposal.** Detail/Saved không có link tạo đội mang hackathonId, Teams tải danh sách để chọn lại. MyTasks đã có team.hackathon qua summary nhưng render context chỉ tên đội. Người dùng phải tìm lại cuộc thi, dễ mất định hướng khi nhiều đội. Expected là giữ cuộc thi đang thao tác qua bước tạo đội. Đề xuất dùng route/query preselection được validate và thêm tên cuộc thi nơi cần. Dependency là chọn CTA và xử lý archived/missing/preselected ID. [Detail](../frontend/src/pages/HackathonDetail.jsx), [Saved](../frontend/src/pages/MyHackathons.jsx), [Teams](../frontend/src/pages/Teams.jsx), [MyTasks](../frontend/src/pages/MyTasks.jsx).

**R0-04 — verified coverage gap, phạm vi mở rộng cần phê duyệt.** Schedule chỉ đọc Registration và Hackathon. Task/Team chưa được đọc nên việc có đội/task chưa bảo đảm có lịch. Bỏ lưu làm mất event khỏi lịch ở fetch sau dù workspace còn active. UI đã gọi “Lịch cuộc thi”, nhưng vị trí Workspace dễ khiến kỳ vọng bao gồm deadline công việc. Expected là phạm vi lịch được diễn đạt nhất quán. Đề xuất chốt giữ lịch tracked-hackathon hoặc thêm task deadlines bằng dữ liệu suy ra, tránh nhập lại thủ công. Dependency là quyết định phạm vi, source visibility và cách hợp nhất event types. [Schedule](../frontend/src/pages/Schedule.jsx), [controller](../backend/src/controllers/schedule.controller.js), [helpers](../frontend/src/features/schedule/calendar.js).

**R0-05 — verified limitation, thay đổi là design proposal.** Remove dùng Task.exists không lọc status. Dù tất cả việc đã done, thành viên vẫn phải được reassign hoặc Task bị xóa mới remove được. Member chưa có leave endpoint, Leader cũng không được xóa. Unique membership cùng cuộc thi có thể giữ người dùng trong đội cũ. Expected khi chọn offboarding là vừa giải phóng membership vừa giữ lịch sử attribution. Đề xuất thống nhất active-task policy và phương án Leader trước khi làm leave/transfer. Dependency là quyết định lifecycle và tính tương thích dữ liệu cũ, không tự coi đây là yêu cầu MVP. [team controller](../backend/src/controllers/team.controller.js), [Team routes](../backend/src/routes/team.routes.js), [Team model](../backend/src/models/Team.js).

**R0-06 — verified implementation finding.** MyTasks dùng Promise.all cho task lists. Một request reject đi thẳng catch, chưa có partial result. Initial load thất bại để tasks=null rồi render allTasks=[] nên ErrorMessage và EmptyState có thể cùng xuất hiện. Expected là người dùng phân biệt chưa tải được với thực sự chưa được giao việc. Đề xuất ưu tiên sửa render states/retry, chỉ hiển thị partial data nếu có thông báo scope thiếu rõ. Dependency là MyTasks state/render và cách xử lý mất membership khi đang tải. [MyTasks](../frontend/src/pages/MyTasks.jsx).

**R0-07 — verified implementation finding.** Guest Save truyền state.from=location.pathname. Với Discovery có query, auth return chưa nhận phần search nên lọc/phân trang có thể rơi sau login. Detail fromSearch chỉ xử lý bước card→detail, chưa bảo toàn query qua thao tác login này. Expected là quay lại đúng context đang khám phá. Đề xuất truyền pathname+search qua safeAuthTarget hiện có. Dependency là login/onboarding redirect chain. [SaveButton](../frontend/src/features/registrations/SaveButton.jsx), [auth validation](../frontend/src/features/auth/authValidation.js).

**R0-08 — verified UI redundancy.** Header Saved có “← Khám phá” và “Khám phá Hackathon →” cùng href `/`. Expected là một hành động quay lại Discovery đủ rõ. Đề xuất bỏ CTA lặp khi có đợt UI refinement được duyệt. Impact thấp, giảm nhiễu. Dependency chỉ MyHackathons header. [MyHackathons](../frontend/src/pages/MyHackathons.jsx).

**R0-09 — verified fetch behavior, mức ảnh hưởng runtime chưa đo.** RegistrationsContext tải khi user/session/revision đổi, giữ Hackathon summary trong items. Saved dùng snapshot này, Schedule và Teams đọc lại theo mount/revision. Admin đổi dates/archive trong session khác chưa làm snapshot tự invalidated, nên khi chuyển trang có thể thấy dates/visibility khác nhau cho tới reload. Expected là dữ liệu nguồn được tải lại ở các điểm vào phù hợp. Đề xuất refresh khi vào lại trang hoặc hành động explicit đồng bộ, dùng cơ chế hiện hữu. Dependency là chọn freshness policy giữa provider và các pages, giữ guards/cancellation. [RegistrationsContext](../frontend/src/features/registrations/RegistrationsContext.jsx), [usePersonalData](../frontend/src/features/registrations/usePersonalData.js), [Teams](../frontend/src/pages/Teams.jsx).

## 15. Preliminary Improvement Recommendations

1. Ưu tiên quyết định R0-01 và R0-02, vì liên quan ý nghĩa hoàn thành công việc và quyền kiểm soát profile. Chốt policy trước phần triển khai phụ thuộc.
2. Giảm friction bằng R0-03 và R0-07, tận dụng dữ liệu/redirect đã có. Xử lý trạng thái lỗi MyTasks theo R0-06 trong phạm vi riêng được duyệt.
3. Chốt phạm vi Lịch theo R0-04, sau đó chọn freshness policy R0-09. Chưa cần event CRUD hoặc entity mới để giải quyết việc hiển thị nguồn ngày sẵn có.
4. Chỉ chọn R0-05 khi nhóm cần offboarding trong vòng đời sản phẩm. Lifecycle copy sau endDate và R0-08 là cơ hội P3, có thể gộp vào đợt polish được phê duyệt.

R0 chỉ tạo tài liệu review này và cập nhật checkpoint PROGRESS. Không triển khai recommendation. Chờ người dùng review/chọn phạm vi trước Phase R1.

**PHASE R0 — PRODUCT, BUSINESS LOGIC & FEATURE INTEGRATION REVIEW COMPLETED — AWAITING REVIEW.**

---

# Phase R1 — UI/UX, Information Architecture & User Journey Review

## R1.1. UI/UX Executive Summary

Static source review ngày 2026-12-20 trên local `main`, HEAD `1647431`. Khi bắt đầu đã có `docs/PROJECT_REVIEW.md` untracked và `docs/PROGRESS.md` modified từ R0. Phần R1 được bổ sung sau nguyên văn R0. Phạm vi gồm các giao diện người dùng, Workspace, supporting modules và shared UI đang được route sử dụng.

Nền tảng Indigo–Slate–White đã tương đối nhất quán. Các trang dùng heading rõ, cards có khoảng cách, labels bằng chữ, form chia cột theo breakpoint và các hành động theo vai trò. Admin tables và native dialog có nhiều xử lý accessibility sẵn có. Các thiếu liên kết sản phẩm tiếp tục tham chiếu R0-03/04/07/08/09.

Sáu findings mới tập trung vào mobile drawer keyboard/focus, nhãn trạng thái Chờ duyệt trong Profile, đường quay lại từ hồ sơ thành viên, độ trùng lặp Team Detail/Board, focus của field invalid và sự khác biệt UI ở Discovery so với components dùng chung. R1-01 được ưu tiên P1 vì lớp phủ di động chưa quản lý focus tương ứng với giao diện đang che nội dung. Chưa xác định P0 trong source được review.

Mọi kết luận trực quan về fit, contrast, computed styles, kích thước chạm và trải nghiệm assistive technology đều cần **MANUAL VERIFICATION REQUIRED**. R1 không chạy test/build/app/browser hoặc kết nối DB. Mức độ ảnh hưởng thực tế chưa được đo bằng người dùng hoặc thiết bị.

## R1.2. Information Architecture Review

| Câu hỏi người dùng | Trang / hierarchy hiện tại | Đánh giá IA |
| --- | --- | --- |
| Có cuộc thi nào phù hợp? | HACKATHON → Khám phá `/` → `/hackathons/:id` | Mục đích rõ, filter trước danh sách và detail giữ fromSearch khi đến từ card |
| Tôi đang quan tâm cuộc thi nào? | HACKATHON → Đã lưu `/my-hackathons` | Bao gồm cả preparing/registered, các badge và subtitle giúp hiểu phạm vi, status filter có URL |
| Tôi đang cộng tác với ai? | WORKSPACE → Đội thi `/teams` → `/teams/:id` | Tên đội và tên cuộc thi có sẵn, thành viên và mã mời nằm trong Detail |
| Tôi cần làm gì? | WORKSPACE → Công việc `/my-tasks`, đội có `/teams/:id/board` | MyTasks rõ scope việc được giao, Board rõ scope đội. Detail cùng render Board làm mờ hierarchy, R1-04 |
| Tôi cần làm gì vào thời điểm nào? | WORKSPACE → Lịch `/schedule` | H1 là “Lịch cuộc thi”, mô tả nguồn tracked hackathons rõ. Phạm vi dữ liệu chưa bao quát Task, tham chiếu R0-04 |

Desktop rail thu gọn 64px và mở 240px qua hover/focus-within. Nhóm dùng cùng cấu hình cho mobile. Khám phá dùng exact active match, Team routes kế thừa active mục Đội thi. Admin có navigation riêng. Account menu đặt Profile và Security đúng nhóm tài khoản. Guest vẫn thấy các mục protected, nhấn sẽ qua login, cần xác minh return route bằng tay. [Navbar](../frontend/src/components/Navbar.jsx), [App](../frontend/src/App.jsx), [AccountDropdown](../frontend/src/components/AccountDropdown.jsx).

Route hierarchy phù hợp tài nguyên hiện tại. Public Profile `/users/:userId` có yêu cầu đăng nhập/onboarding theo guards. Tên “Public” trong source chưa hàm ý khách chưa đăng nhập có thể truy cập. `/dashboard` redirect về Discovery tránh thêm destination trùng. Tên “Task”, “Công việc”, “Trưởng nhóm”, “Leader” có mức pha trộn ngôn ngữ nhưng hành động chính vẫn đọc được. Có thể thống nhất nhãn trong đợt polish, ưu tiên lỗi mất nhãn R1-02 trước đổi copy hàng loạt. [App](../frontend/src/App.jsx), [TeamDetail](../frontend/src/pages/TeamDetail.jsx), [MyTasks](../frontend/src/pages/MyTasks.jsx).

## R1.3. Navigation & User Journey

| Chuyển giao diện | Existing UI và context | Kết luận / hành động đề xuất |
| --- | --- | --- |
| Card → Detail | Title và Xem chi tiết cùng target, fromSearch lưu query | KEEP hai vùng thao tác phục vụ đọc nhanh, tránh thêm CTA nữa |
| Detail → Saved | Save đổi sang Đã lưu rồi có “Xem cuộc thi đã lưu” | KEEP feedback và entry point có điều kiện |
| Detail/Saved → Team | Dùng navbar mở Teams rồi chọn lại cuộc thi | Tham chiếu R0-03, nếu duyệt thì CTA phải preselect và hiển thị tên cuộc thi |
| Team → Board | Card đội và Detail có link đúng `/teams/:id/board` | KEEP route, IMPROVE khác biệt nội dung theo R1-04 |
| Board → MyTasks | Có navbar Công việc, Board có filter Việc của tôi | Global route có thể tiếp cận, chưa cần thêm link nếu filter đủ tác vụ. Chỉ thêm “Việc của tôi ở mọi đội” nếu cần diễn đạt scope |
| MyTasks → Board | Mỗi task link đúng team board | KEEP. Nếu cần đi thẳng task, cân nhắc anchor/highlight trên dữ liệu hiện hữu sau phê duyệt, chưa phải feature bắt buộc |
| Hackathon/Team/Task → Schedule | Saved có Xem lịch, navbar Lịch toàn cục | Tham chiếu R0-04, link từ task chưa có giá trị nếu lịch chưa có task source |
| Member → Public Profile → quay lại | ProfileLink tới `/users/:id`, nút quay lại luôn `/teams` | R1-03, context đội/board gốc bị bỏ qua khi dùng nút trong trang |
| Guest Save → Login → return | Return có pathname, search chưa được truyền | Tham chiếu R0-07, chưa tạo ID R1 lặp |
| Admin mutation → các trang cá nhân | Dữ liệu tải lại theo từng page/context | Tham chiếu R0-09, chưa hứa đồng bộ tức thì trong UI |

Chưa xác định dead-end tuyệt đối trong các trang reviewed, vì navbar/back hoặc link recovery có sẵn. Friction cụ thể là chọn lại cuộc thi, quay lại sai cấp và lặp nội dung đội. Browser Back có thể giữ history nhưng chưa được dùng như bằng chứng route/context trong trang hoạt động tốt. [Card](../frontend/src/features/hackathons/HackathonCard.jsx), [SaveButton](../frontend/src/features/registrations/SaveButton.jsx), [ProfileLink](../frontend/src/components/ProfileLink.jsx), [PublicProfile](../frontend/src/pages/PublicProfile.jsx).

## R1.4. Page-by-page Assessment

Các đánh giá typography/spacing/layout dưới đây dựa class và markup. Độ dễ đọc thực tế cần manual verification. Modal/pagination chỉ áp dụng ở các trang có những thành phần đó.

| Trang | Purpose, hierarchy và hành động | States / density / controls | Assessment |
| --- | --- | --- | --- |
| Khám phá | H1 + mô tả, filter trước card grid, Save và Detail | Grid1/2/3, lọc có labels, pagination giữ query, loading/error/empty | KEEP query controls/cards. CONSOLIDATE state/pagination với shared UI khi được duyệt, R1-06 |
| Hackathon Detail | H1, badge deadline, Save + official/source links, dates trong dl, description pre-wrap | Responsive dl1/2, error retry/back, nhiều CTA cùng hàng wrap | KEEP thông tin/official URL. ADD context tạo đội nếu R0-03 được duyệt. Cần manual long URLs và mô tả dài |
| Đã lưu | Title theo filter, status pills/counts, search/select, cards | Có no-data/no-match và reset, badge quá hạn/archived, status update/remove feedback | KEEP states. REMOVE CTA Discovery lặp theo R0-08. IMPROVE freshness theo R0-09 |
| Đội thi | H1, create và join form trước danh sách đội, mỗi card có Detail/Board | Grid form1/2, create chọn cuộc thi phân trang 50, join code16/expiry copy, list empty/error/loading | KEEP create/join phân biệt. IMPROVE preselect theo R0-03. ADD link mở đội sau create nếu refinement cần giảm thao tác, hiện join đã có link success |
| Team Detail | Tên đội + cuộc thi, members/mã mời, progress và Task editor/filters/board | Nested member rows và invite panel có mục đích, remove có confirm, status/review feedback | KEEP identity/member actions. IMPROVE tách scope Detail/Board theo R1-04 |
| Team Board | Tên đội + cuộc thi, progress/create, filters, bốn status sections | Member panel ẩn, task/editor/review cùng implementation Detail. Grid1/2/4 thay vì horizontal-only board | KEEP assignee/deadline/action context. IMPROVE priority thông tin và khác biệt route theo R1-04 |
| Công việc | H1 theo status, personal progress, search/team/overdue, task cards | Deadline sort, status color+text, team name, board link, refresh | KEEP personal scope. ADD hackathon context theo R0-03. Error/empty theo R0-06 |
| Lịch | Title nguồn, month count/navigation, desktop table + agenda, legend | Mobile chỉ agenda, month empty khác no-saved empty, local-time note có sẵn | KEEP agenda và lời giải thích giờ địa phương. IMPROVE source coverage chỉ sau R0-04. Cần manual nhiều event/ngày |
| Login | Form H1 và primary submit, secondary forgot/register | Input labels/errors/describedby, password show/hide, pending/retry, promotional aside | KEEP feedback. IMPROVE chiều cao phần giới thiệu trên mobile nếu manual cho thấy form bị đẩy xuống quá nhiều |
| Register | Họ tên/email/password/confirm, requirements và strength | Nhiều trợ giúp nhưng trực tiếp phục vụ validation, submit pending/account-created feedback | KEEP requirements. Cần manual density/keyboard và invalid focus R1-05 |
| Forgot Password | Recovery form, submit và return login | Feedback hướng dẫn gửi mail, pending/error | KEEP wording/retry. Manual đánh giá disabled-service/error và content fit |
| Reset Password | New password/confirm, requirements, login recovery | Link token invalid/success có trạng thái riêng trong RecoveryForm | KEEP chỉ dẫn. Manual expired/used link và field errors |
| Verify Email Change | H1, giải thích tác động, nút xác nhận chủ động | Invalid token/error/success, link profile/login | KEEP action confirmation và alternative navigation |
| Onboarding | Wizard bốn bước, indicator2/4 cột, form từng nhóm, review trước finish | Resume, busy fieldset, conflict retention/reload, back/next | KEEP progress và summary. Cần manual focus khi đổi bước/validation và độ dài step chuyên môn |
| User Profile | Identity/preview/edit, tabs overview/personal/activity/privacy | Portfolio responsive, inline errors, revision conflict, draft/cancel | KEEP scope cá nhân. IMPROVE task state labels R1-02, invalid focus R1-05 |
| Public Profile / Preview | Identity/portfolio, mutual teams/shared tasks khi có quyền | Unavailable khác transport error, links board, preview back Profile | KEEP privacy-aware states. IMPROVE labels R1-02 và contextual back R1-03 |
| Account Security | H1, ba section password/email/session, back Profile/onboarding | Password validation, destructive confirm, pending fieldset, success tới login | KEEP grouping và consequence copy. Manual long forms/keyboard focus |
| Admin Dashboard | Greeting, bốn metrics cards và donut distribution | Grid1/2/4, neutral zero state, text count/percent đi cùng decorative chart | KEEP flat metrics layout, không cần thêm nested cards hoặc charts |
| Admin Hackathons | H1 + Thêm, archive tabs, filters, table, pagination | Icon+text actions, archived badge, row aria-label, native modal, pending/error/success | KEEP toolbar/modal/table. Manual overflow, sticky footer và focus return |
| Admin Users | H1 + search name/email/role, read-only table | Avatar/name/email/role/date, pagination, loading/error/empty | KEEP read-only scope và controls, tránh thêm row actions thiếu mục đích |
| Admin Profile | H1, identity/name/color editor, email/role/createdAt read-only | Name/avatar partial save, cancel/conflict | KEEP compact identity. Privacy owner control tham chiếu R0-02 |
| Trang không tìm thấy | Fallback message và back home | Shared Placeholder route | KEEP lối thoát, manual kiểm tra title/link theo role |

Bằng chứng page assessment gồm [pages](../frontend/src/pages/), [AuthForm](../frontend/src/features/auth/AuthForm.jsx), [RecoveryForm](../frontend/src/features/auth/RecoveryForm.jsx), [Profile UI](../frontend/src/features/profile/ProfileUI.jsx), [Profile styles](../frontend/src/features/profile/profile.css), [Account Security sections](../frontend/src/features/profile/AccountSecurity.jsx), [Admin overview](../frontend/src/features/profile/AdminProfileOverview.jsx).

## R1.5. Workspace UX Review

Team identity được lặp hợp lý trên Detail và Board, tên cuộc thi hiện dưới tên đội nhưng chưa là link detail. Role badge cho Leader, member links và controls chỉ hiện cho vai trò phù hợp. Invite có countdown/copy/revoke, đoạn giải thích mã không hiện lại sau reload giúp khôi phục thao tác. Review banner báo số pending và chỉ dẫn cột Chờ duyệt. Progress có text done/total/% bổ sung thanh decorative, source tính trên toàn bộ Task và có copy nói rõ ngay trước board. [TeamDetail](../frontend/src/pages/TeamDetail.jsx).

Detail vẫn có toàn bộ board, CRUD và filters sau members. Board chỉ bỏ member section nên người dùng chưa có hai góc nhìn khác nhau rõ ràng, xem R1-04. Mô tả task hiện đầy đủ pre-wrap trên card, giúp xem nội dung nhưng với description tối đa dài sẽ kéo card và cột rất cao. Việc giới hạn preview hoặc disclosure chỉ nên chọn sau manual với nội dung dài, giữ phần đọc đầy đủ truy cập được. Chưa kết luận overflow đã xảy ra.

MyTasks hiển thị đúng các hành động nhận việc/gửi duyệt/chờ, review comment và hạn. Không có priority field và UI không cần thêm badge priority giả. Ngữ cảnh thiếu tên cuộc thi và empty/error đã nằm trong R0-03/06. Các task card dùng title/status/description/team/deadline/action theo thứ tự dễ theo dõi. Team filter và personal progress giúp phân biệt scope với Board. [MyTasks](../frontend/src/pages/MyTasks.jsx).

Schedule có grid desktop min720, agenda theo ngày trên mọi viewport và chữ ghi rõ loại event/trạng thái. Agenda giúp người dùng đọc lịch trên mobile mà không phải thao tác ô tháng chật. Legend có “Thời gian hiển thị theo giờ địa phương”, vì vậy phần này đã có chỉ dẫn timezone ở source hiện tại. Nhiều event cùng ngày khiến ô cao hơn, cần manual đánh giá scan/thứ tự, chưa có căn cứ buộc thêm popup hay CRUD. [Schedule](../frontend/src/pages/Schedule.jsx).

Nếu R0-04 được phê duyệt để thêm Task events, proposal UI cần có nguồn “Công việc”/“Cuộc thi”, tên Task + đội/cuộc thi, label ngày rõ và link tới board đúng scope. Giữ trạng thái task riêng với trạng thái tự khai báo Registration. Nếu R0-03 được duyệt, create team cần hiển thị lựa chọn đã nhận và cách đổi, xử lý cuộc thi archived/missing bằng feedback có đường quay lại. Đây là điều kiện thiết kế tương lai.

## R1.6. Cross-module UI Integration

| Scope | Existing implementation | Future UI condition khi được duyệt |
| --- | --- | --- |
| Hackathon → Team | Navbar và selector, chưa có contextual CTA | R0-03, giữ title/ID đang thao tác, label “Tạo đội cho cuộc thi này” |
| Board ↔ MyTasks | Navbar global, MyTasks task link tới board, Board assignee filter | Giữ rõ personal/team scope, tránh nhân đôi CRUD ở MyTasks |
| Workspace → Schedule | Lịch tracked events với link Hackathon, chưa có task/team source | R0-04, source labels và destination theo event type |
| Member → Profile | Link identity/Avatar đã dùng chung | R1-03, return target an toàn về Detail/Board nguồn, fallback cho direct link |
| Profile activity ↔ Tasks | Cùng Task status nhưng labels chưa đủ | R1-02, bổ sung Chờ duyệt và fallback đọc được |
| Admin → User surfaces | Badge archive và live source ở lần fetch tiếp theo | R0-09, feedback refresh phải phản ánh dữ liệu đã tải thành công |

Saved/Detail cross-links, login context và CTA trùng đã được đánh giá ở R0-07/08. Việc bổ sung R1 tập trung vào trạng thái và cách dẫn đường đang hiện trên màn hình.

## R1.7. Design System Consistency

| Thành phần | Source hiện tại / đánh giá | Quyết định sơ bộ |
| --- | --- | --- |
| Buttons | Shared variants, min-h44, focus outline, aria-busy; Team task action dùng native class nhỏ hơn | KEEP variants, CONSOLIDATE khi cần sửa các call sites thực sự lệch. Manual đo touch targets trước kết luận |
| Inputs/selects/textareas | Input supports as, labels đặt tại caller; nhiều controls raw trong Team form. Border/padding caller thay đổi | KEEP API đơn giản, IMPROVE focus invalid R1-05. Hợp nhất styling dần tại đợt UI được chọn |
| Cards | Chủ yếu White/Slate border, rounded-xl/2xl, gap3–6, shadow-sm; Profile có CSS riêng | KEEP palette/layout. Chưa có bằng chứng cần bỏ toàn bộ nested panels, member/invite/review panels truyền scope riêng |
| Badges/status | Slate saved, Indigo preparing/in_progress, Amber in_review, Emerald registered/done, Red overdue. Archive chủ yếu Slate, ProfileActivity dùng Amber | IMPROVE label completeness R1-02, CONSOLIDATE archive style khi chạm ProfileActivity, mức P3 |
| Avatar | Shared initials/color/sizes dùng account/member/profile/admin | KEEP reusable Avatar, manual long names và accessible name để tránh lặp đọc |
| Modal/Dialog | HackathonEditor native showModal, labelled title, first input focus, restore trigger, pending guard, max90dvh | KEEP existing primitive, manual browser/keyboard/sticky footer |
| Tabs | Profile button nav aria-current, Admin archive nav; status quick filters aria-pressed | KEEP button semantics đang dùng, chưa cần áp role=tab nếu chưa triển khai đầy đủ tab keyboard pattern |
| Search toolbar | Discovery/Admin share Filters, Admin opt-in icon, MyTasks/Board có filter theo scope | KEEP scope-specific fields, tránh ép các toolbar khác mục đích thành một form tổng quát |
| Pagination | Admin ManagementPagination dùng shared Buttons/nav, Discovery raw buttons/div | CONSOLIDATE R1-06, giữ URL pagination/filter semantics |
| Loading/empty/error | Shared semantic status/alert/CTA được nhiều trang dùng, Discovery branch còn render riêng | CONSOLIDATE R1-06 khi chỉnh page, giữ no-match khác no-data |
| Icons/tooltips | Navbar20px, Admin16px theo mật độ, icon decorative có aria-hidden. User rail không title dư, Admin title hỗ trợ nhãn dài | KEEP sizing theo context. EventChip title lặp nội dung nhưng có ích khi title dài, chưa đủ căn cứ yêu cầu bỏ |

Không có nhu cầu dựng Design System mới từ kết quả này. Các size khác nhau có lý do theo cấp header/row/action, cần ưu tiên lỗi trạng thái và interaction trước thay đổi thẩm mỹ. [Button](../frontend/src/components/Button.jsx), [Input](../frontend/src/components/Input.jsx), [ListResults](../frontend/src/features/hackathons/ListResults.jsx), [Admin UI](../frontend/src/components/AdminManagementUI.jsx), [styles](../frontend/src/styles.css), `ProfileActivity.jsx` (historical component, no longer present in the current tree).

## R1.8. Responsive & Accessibility Review

| Vùng | Static evidence | Trạng thái và kiểm tra cần thiết |
| --- | --- | --- |
| Desktop rail | md:flex, hover/focus-within expand, main padding16, rail overlay thêm rộng | MANUAL VERIFICATION REQUIRED ở mouse/keyboard, nội dung cạnh rail khi expanded, text opacity/zoom |
| Mobile drawer | Overlay fixed, max80vw, Escape/outside close, labels/aria-expanded | R1-01, chưa có focus transfer/contain/restore hoặc inert background, cần keyboard/touch/screen reader |
| Discovery/Saved/Teams | Grid collapse, min-w0/break-words, controls có wrapping | MANUAL VERIFICATION REQUIRED ở 320/390/768/1440px, URL/title/name dài và browser zoom |
| Admin tables | Overflow-x-auto, named region tabIndex0, caption và scope=col | KEEP static affordances, manual scroll keyboard, sticky modal focus và cell wrapping |
| Kanban | Grid1 dưới md,2 từ md,4 từ xl; sections min-w0, text wrap | Chưa có horizontal-only constraint. Manual nhiều card/description dài, action wrapping và scroll tới Chờ duyệt |
| Calendar | Grid hidden dưới md, min720 scroll ở md, agenda luôn có, time/type/status text | Manual tablet scroll và nhiều events/ngày. Agenda có heading ngày đầy đủ giúp screen reader context |
| Dialog | Native modal, max90dvh, full width trừ2rem, sticky header/footer, form1/2 cột | Manual focus cycle/Escape pending/error/focus return và bàn phím ảo |
| Focus | Global focus-visible cho controls, text-entry focus dùng border only, invalid đỏ !important | R1-05, computed focus invalid và forced colors cần xác minh |
| Forms/labels | Auth errors describedby/invalid, Team wrapped label, status fieldset/legend, review textarea label | KEEP semantic labels. Manual error announcement/focus sau submit/đổi onboarding step |
| Status không chỉ màu | Task sections/badges và overdue có chữ, calendar type/status labels | R1-02 là exception mất nhãn in_review ở Profile. Chart có text counts/percent ngoài decorative ring |
| Route chuyển trang | MainLayout có main, chưa có skip link hoặc route focus/title management trong layout | Cần manual keyboard navigation và screen-reader orientation khi SPA route đổi, cân nhắc focus heading/skip link nếu người dùng phải tab lại navbar nhiều lần |
| Reduced motion/contrast | Nhiều hover transitions dùng motion-safe, global Button còn transition-colors | Manual prefers-reduced-motion/forced-colors/contrast. Source classes chưa chứng minh tỷ lệ contrast hoặc compliance |

Static observations chưa phải chứng nhận accessibility. Thứ tự manual nên bắt đầu mobile drawer, invalid inputs, review Task, tables/dialog, rồi lịch và các trang nhiều nội dung. [Navbar](../frontend/src/components/Navbar.jsx), [MainLayout](../frontend/src/layouts/MainLayout.jsx), [TeamDetail](../frontend/src/pages/TeamDetail.jsx), [Schedule](../frontend/src/pages/Schedule.jsx), [HackathonEditor](../frontend/src/features/hackathons/HackathonEditor.jsx).

## R1.9. Redundant UI Elements

R0-08 đã ghi hai CTA Discovery trên Saved. R1-04 bổ sung duplication giữa hai route đội. Filter pills và select cùng giá trị có thể hỗ trợ thao tác nhanh và chọn rõ, chưa đề xuất bỏ chỉ vì chung chức năng. Auth aside có phần illustration aria-hidden trên desktop và giới thiệu còn hiện mobile, chỉ cân nhắc rút gọn sau manual nếu cản truy cập form. Chưa có bằng chứng module Profile/Admin cần redesign hoặc loại bỏ card hàng loạt.

## R1.10. Missing UI Elements

Các thiếu mới có evidence gồm nhãn in_review trên Profile (R1-02), return context từ member profile (R1-03) và quản lý focus mobile drawer (R1-01). Context tạo đội/Task, phạm vi Lịch, privacy Admin và giữ query login tiếp tục thuộc R0-03/04/02/07. Task priority, team meeting editor hoặc các panel dữ liệu mới chưa có yêu cầu nghiệp vụ để bổ sung.

## R1.11. Prioritized R1 Findings

| ID | Classification | Current behavior và evidence | UX impact | Recommended improvement | Priority | Effort | Related R0 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R1-01 | ACCESSIBILITY | Mobile drawer render fixed overlay/nav, chỉ Escape/click close, thiếu focus refs/effect, background chưa inert. Navbar mobileOpen branch | Keyboard focus có thể ở trigger bị che hoặc đi vào nội dung sau overlay, khó biết đang ở menu nào | Dùng dialog/menu overlay hiện hữu với initial focus, giới hạn focus tương ứng modal behavior, restore trigger, background inert và scroll handling phù hợp | P1 | M | Không |
| R1-02 | INCONSISTENT | PublicProfile mapping chỉ todo/in_progress/done, ProfileActivity statuses cũng thiếu in_review | Cùng task Chờ duyệt hiện badge trống ở public và “Chưa xác định” ở owner activity, người dùng hiểu sai tiến độ | Bổ sung label Chờ duyệt vào hai consumers, tận dụng status labels hiện có khi giữ đúng domain, fallback có chữ | P2 | S | R0-01 liên quan workflow, finding này là presentation riêng |
| R1-03 | DISCONNECTED | ProfileLink chỉ truyền URL, PublicProfile non-preview back luôn /teams | Mở hồ sơ từ một đội/board rồi quay lại phải tìm và mở lại đội, đặc biệt khi profile không khả dụng | Truyền return context an toàn từ page nguồn, back đúng Detail/Board, giữ fallback /teams cho direct links | P2 | S | R0-03 có chủ đề context, đây là journey member profile riêng |
| R1-04 | REDUNDANT | TeamDetail chỉ bọc members bằng !board, progress/editor/filters/board render ở cả hai routes | Khó phân biệt hai destination Chi tiết đội/Bảng công việc, trang Detail dài và lặp thao tác | Detail ưu tiên identity/members/summary với CTA Board, Board ưu tiên tasks/review và link về members, tái sử dụng render hiện hữu | P2 | M | Không, giữ logic quyền/review theo R0-01 |
| R1-05 | ACCESSIBILITY | styles.css text-entry :focus xóa outline/shadow, invalid border red !important áp cả unfocused/focused | Field invalid có thể mất khác biệt focus của control, khó tìm vị trí bàn phím sau validation | Thêm indicator focus riêng vẫn nhìn được khi invalid và forced colors, giữ trạng thái lỗi bằng text/border | P2 | S | Không |
| R1-06 | INCONSISTENT | ListResults admin dùng Loading/ErrorMessage/EmptyState/ManagementPagination, public branch raw markup và button styles riêng | Feedback/empty/pagination khác cấp độ hoàn thiện giữa Discovery và các trang quản trị, tăng chi phí giữ UI nhất quán | Tái sử dụng states/Button/pagination phù hợp từ components hiện có, giữ purpose và URL behavior | P3 | S | Không |

Evidence R1-01 tại [Navbar](../frontend/src/components/Navbar.jsx). Escape và close tồn tại, nhưng chưa có code đưa focus vào drawer, giữ trong overlay hay trả về trigger sau đóng. Đây là thiếu cơ chế trong source, ảnh hưởng trên browser/screen reader cụ thể cần manual xác minh.

Evidence R1-02 tại [PublicProfile](../frontend/src/pages/PublicProfile.jsx) sharedActivity badge và `ProfileActivity.jsx` (historical component, no longer present in the current tree) statuses map. Task trạng thái in_review đã được hiển thị với label Chờ duyệt trong [MyTasks](../frontend/src/pages/MyTasks.jsx) và [TeamDetail](../frontend/src/pages/TeamDetail.jsx). Điều kiện xuất hiện public activity phụ thuộc privacy và shared teams, không phải mọi viewer đều gặp.

Evidence R1-03 tại [ProfileLink](../frontend/src/components/ProfileLink.jsx) và [PublicProfile](../frontend/src/pages/PublicProfile.jsx) back link. Browser Back vẫn là đường đi người dùng có thể dùng, recommendation cải thiện nút quay lại trong trang và trường hợp unavailable.

Evidence R1-04 tại [TeamDetail](../frontend/src/pages/TeamDetail.jsx) nhánh !board quanh members và phần board chung ở dưới. Đây là proposal information hierarchy, cần chọn nội dung trước triển khai. Chưa yêu cầu tạo page/module/API mới.

Evidence R1-05 tại [styles.css](../frontend/src/styles.css) hai selector :focus và [aria-invalid=true], kết hợp [AuthForm](../frontend/src/features/auth/AuthForm.jsx) đặt aria-invalid. Với invalid control, border vẫn đỏ và outline/shadow bị xóa trong ordinary colors. Forced-colors có override riêng, cần xác minh cascade/browser khi thực hiện chỉnh sửa.

Evidence R1-06 tại [ListResults](../frontend/src/features/hackathons/ListResults.jsx) hai branches và [AdminManagementUI](../frontend/src/components/AdminManagementUI.jsx). Consolidation cần giữ no-result message/retry/query/page behavior và giới hạn task, tránh refactor toàn hệ thống.

## R1.12. Preliminary UI Refinement Recommendations

1. Ưu tiên R1-01 để mobile drawer có keyboard interaction tương ứng lớp phủ, tiếp đến R1-05 cho focus khi sửa field lỗi. Nghiệm thu manual keyboard/touch/screen reader và forced-colors sau implementation được duyệt.
2. Sửa presentation R1-02 và return context R1-03 trong phạm vi nhỏ khi được chọn. Cả hai tận dụng dữ liệu và routes đã có.
3. Chốt hierarchy Detail/Board theo R1-04, giữ các thao tác đội và task ở destination phù hợp. Manual review bản nội dung trước mở rộng polish.
4. Gom UI cleanup R1-06 và CTA lặp R0-08 vào đợt nhỏ. Giữ theme, components, form/state logic đang đáp ứng mục đích.
5. Chỉ thiết kế CTA tạo đội và event source mới sau quyết định R0-03/04. Chọn freshness behavior theo R0-09, privacy theo R0-02 và review workflow theo R0-01 trước thay đổi copy cam kết tương ứng.

Giới hạn của R1 là source-only. Manual verification còn cần cho desktop/tablet/mobile, zoom, long text, modal keyboard, contrast, touch target và assistive technology. R1 chỉ bổ sung tài liệu review và checkpoint, các recommendation chưa triển khai. Chờ review/phê duyệt trước R2.

**PHASE R1 — UI/UX, INFORMATION ARCHITECTURE & USER JOURNEY REVIEW COMPLETED — AWAITING REVIEW.**

---

# Phase R2 — Architecture, Code Quality, Security & Performance Review

## R2.1. Technical Executive Summary

Static review ngày 2026-12-20 trên local `main`, HEAD `1647431`. Working tree đầu lượt có PROJECT_REVIEW untracked và PROGRESS modified từ R0/R1. Đã đối chiếu AGENTS, ARCHITECTURE, DATABASE, API_SPEC, deployment guide và checkpoints với source liên quan. Phần R2 bổ sung sau nội dung R0/R1.

Kiến trúc React–Express–MongoDB phù hợp quy mô hiện tại. Backend kiểm tra quyền tài nguyên, Team/Task dùng transaction serialize theo đội, Profile dùng revision CAS và security operations dùng version/token single-use. Các cơ chế này cần giữ.

Tám findings R2 mới gồm hai P1 có điều kiện kích hoạt cụ thể. R2-01 là mutation Registration thiếu session guard khi nhận response. R2-03 là Render blueprint thiếu biến startup bắt buộc. Các P2 bao gồm concurrent Hackathon dates, fan-out/N+1, query/index readiness, contract drift và proxy limiter. Chưa xác định P0 trong source đã review. Task review invariant, cache freshness và status labels tiếp tục thuộc R0-01/09 và R1-02.

Không chạy app/test/build/browser/DB/email/production, không đọc secrets/node_modules/dist/generated artifacts. Không có measurement hoặc kết luận DB runtime integrity PASS mới. Các race và rủi ro vận hành được đánh dấu để verification trong môi trường được phép.

## R2.2. Architecture Assessment

| Vùng | Implementation thực tế | Đánh giá |
| --- | --- | --- |
| Frontend entry | BrowserRouter → AuthProvider → RegistrationsProvider → App, nested guards và MainLayout/Outlet | Provider registrations sống xuyên navigation, response ownership cần theo session, R2-01 |
| Pages/features/shared | Pages điều phối dữ liệu/forms, features theo domain, shared controls | TeamDetail nhiều trách nhiệm membership/invite/editor/review/board. R1-04 bao quát hướng chia scope |
| State/API/hooks | Auth giữ session/profile, registrations giữ Saved, page giữ filters. Axios tập trung Bearer/timeout/401, hooks abort reads | Ownership đa phần rõ. Chưa có căn cứ cần global state library mới |
| Backend | Express module routers → middleware → controllers → models/helpers, services cho mail/login/recovery | Phù hợp bài tập. Chưa cần service/repository layers toàn hệ thống |
| Database | User embedded profile/privacy/security, refs giữa business entities, AuthRateLimit hỗ trợ quota | Không thêm calendar/activity/counter entities dư. Refs chưa là foreign keys |
| Dependencies | Routes gọi controllers, controllers gọi models/utils/services, một số require động | Chưa xác định circular dependency gây lỗi trên paths đã đọc, chưa phân tích đầy đủ dependency graph |

[main](../frontend/src/main.jsx), [App](../frontend/src/App.jsx), [AuthContext](../frontend/src/context/AuthContext.jsx), [client](../frontend/src/api/client.js), [app](../backend/src/app.js), [architecture](ARCHITECTURE.md).

## R2.3. Frontend Code Quality

| Module | Điểm giữ | Vấn đề/giới hạn |
| --- | --- | --- |
| Discovery/Detail | AbortController theo query/revision/ID, URL filters, loading/error | Login return query thuộc R0-07, chưa cần store mới |
| RegistrationsContext | Một list cho các SaveButton, savedIds derived, reload revision | save thiếu session guard R2-01, metadata freshness R0-09 |
| MyHackathons | Normalize status URL, local search, feedback và reload | Pending chủ yếu state, chưa xác minh submit lặp runtime |
| Teams | Create/join phân biệt, options pagination, abort reads | Mutations chưa có ref latch như AuthForm/TeamDetail. Potential submit lặp trước rerender, unique index bảo vệ membership cùng cuộc thi |
| TeamDetail/Board | routeRef bảo vệ mutation sau đổi ID, pending ref, parallel detail/tasks, editor focus refs | Nhiều trách nhiệm cục bộ R1-04, route guard response theo teamID chưa là session generation đầy đủ |
| MyTasks | Abort reads, userID/revision dependencies, derived filters/progress | Fan-out R2-04, failed/empty R0-06. Optimistic update chỉ đổi status, metadata mới chờ fetch |
| Schedule | Helpers thuần derive events, cursor tháng local, usePersonalData abort | Source coverage R0-04, chưa đo để yêu cầu memoization |
| Auth/Profile | Token/generation guard, profile revision chống response lùi, pending refs | Pattern có thể tái sử dụng. Context value tạo mới mỗi render, chưa đo re-render cost |

Axios chỉ clear session khi token trong lỗi401 còn khớp request token. AuthProvider dùng session epoch/ref và token guards. ProtectedRoute return chỉ pathname, OnboardingGuard giữ pathname+search, cần xử lý cùng chủ đề R0-07 khi được chọn. API create/list unwrap response khác nhau nhưng callers hiện xử lý được. [AuthContext](../frontend/src/context/AuthContext.jsx), [ProtectedRoute](../frontend/src/components/ProtectedRoute.jsx), [OnboardingGuard](../frontend/src/components/OnboardingGuard.jsx), [useHackathons](../frontend/src/features/hackathons/useHackathons.js), [usePersonalData](../frontend/src/features/registrations/usePersonalData.js), [Teams](../frontend/src/pages/Teams.jsx), [TeamDetail](../frontend/src/pages/TeamDetail.jsx), [MyTasks](../frontend/src/pages/MyTasks.jsx).

## R2.4. Backend Code Quality

Routers xác định quyền trước controller. Team áp authenticate/onboarding/teamAccess, Task luôn tìm theo taskId+teamId và mutation kiểm Leader/assignee. Registration lọc userId từ req.user. Admin endpoints áp authenticate/onboarding/requireAdmin. Success envelope và DELETE200 data:null phù hợp quy ước. [Team routes](../backend/src/routes/team.routes.js), [Task controller](../backend/src/controllers/task.controller.js), [Registration routes](../backend/src/routes/registration.routes.js), [Admin Users routes](../backend/src/routes/adminUsers.routes.js).

Validators whitelist body/query, kiểm ID/string/date/enum, escape search regex. Profile dotted updates với revision tránh ghi đè dữ liệu ẩn. Module errors giữ400/403/404/409/410, fallback che nội bộ. Generic11000 message nói Email nên collection unique mới cần module handler đúng nghĩa. Generic403 nói Origin, nhưng các policy paths hiện đọc đa phần trả trực tiếp hoặc Team router bắt. Chưa xác định route hiện tại sai thông báo từ tình huống này. [teamInput](../backend/src/utils/teamInput.js), [validateHackathon](../backend/src/utils/validateHackathon.js), [profile utils](../backend/src/utils/profile.js), [error middleware](../backend/src/middleware/error.js).

Archive/restore idempotent về state và giữ relations. Hackathon PATCH đọc snapshot rồi validate/save có race cho nhiều date fields, R2-02. Registration/Team create kiểm visible trước insert, archive có thể xen giữa exists và create. Đây là policy consistency cần xác minh nếu yêu cầu visible phải đúng ngay commit, chưa đủ căn cứ coi record trong race là orphan. Strict query/body/no-store áp dụng khác nhau giữa legacy và API mới, chưa có bằng chứng cache leak thực tế. Contract drift hiện hành ở R2-06.

## R2.5. Database & Data Integrity

| Entity | Constraints/indexes trong source | Integrity assessment |
| --- | --- | --- |
| User | email unique, passwordHash required/select:false, role enum, profileRevision safe integer, pending tokenHash sparse unique | DTO allowlists, security versions và legacy missing0. Missing onboarding được normalize completed |
| Hackathon | Required content/dates, URL/date validators, archived defaultfalse, versionKey:false | Chưa có discovery/sort index khai báo ngoài _id, concurrent dates R2-02 |
| Registration | Required userId/hackathonId, status enum, unique(userId,hackathonId) | Ownership server, duplicate409, missing Hackathon summary null |
| Team | Required hackathonId/leaderId, memberIds, unique(hackathonId,memberIds), partial unique inviteCodeHash | API đặt Leader trong members. Raw writes chưa tự enforce đầy đủ invariant này |
| Task | Required teamId/assigneeId/dueDate, enum4 status, teamId index, review metadata | API transaction kiểm assignee thuộc đội, refs chưa kiểm existence như foreign keys |
| AuthRateLimit | _id String bucket, count/expiresAt required, TTL expiresAt | Window key quyết định quota, TTL cleanup. Runtime indexes chưa xác minh |

[models](../backend/src/models/), [database documentation](DATABASE.md).

Team mutation touch __v trong transaction để serialize assignment/removal/review/membership theo cùng đội. Join transaction cập nhật Team, unique index ngăn cùng người ở hai đội cùng cuộc thi khi index tồn tại. Create cũng dựa index. Serialize chưa giải quyết semantic transition R0-01. Profile PATCH dùng revision filter missing0, dotted update và increment. Onboarding false→true dùng cùng revision và persisted validation. Security CAS ràng buộc authVersion/loginStateVersion/passwordHash theo operation, reset/verify kiểm expiry và single-use CAS, email dựa unique canonical index. [teamMutation](../backend/src/utils/teamMutation.js), [team controller](../backend/src/controllers/team.controller.js), [profile controller](../backend/src/controllers/profile.controller.js), [onboarding](../backend/src/controllers/onboarding.controller.js), [account security](../backend/src/controllers/accountSecurity.controller.js), [recovery](../backend/src/controllers/recovery.controller.js).

Startup await User/Registration/AuthRateLimit.init, chưa await Team.init rõ ràng. Mongoose có init riêng khi model load, nhưng source chưa bảo đảm server chỉ nhận traffic sau Team unique indexes hoàn tất hoặc phát hiện index build failure, R2-05. Soft archive và MVP chưa xóa User/Team giảm orphan từ app. Raw DB writes vẫn có thể tạo refs mất. Schedule loại missing refs, Registration/Team trả summary null. Không xác nhận index thực tế thiếu hoặc DB integrity PASS.

## R2.6. Security Review

| Nhóm | Source assessment |
| --- | --- |
| Password/JWT | bcrypt12, password8–72bytes và policy mới, HS256 allowlist/2h, secret length validation. Auth middleware đọc current User/authVersion mỗi request |
| Revocation | Client logout xóa tab token. Logout-all/password reset/change-password/email verify tăng authVersion theo operation, legacy0 được hỗ trợ |
| Login abuse | Mongo quota trước bcrypt, dummy hash unknown user, lockout/CAS bounded8 retries, recovery có cooldown. Proxy source quota R2-08 |
| Register abuse | Register gọi bcrypt12/User.create, chưa có limiter riêng trong route. Potential resource abuse khi traffic lớn và thiếu ingress quota, chưa đo hoặc coi là P1 vulnerability |
| Recovery/email | Generic forgot response, random32byte token lưu digest/expiry, token fragment dọn khỏi URL frontend, reset/verify mutation single-use CAS. Mail timeout và rollback condition. Best-effort old-email notification có thể mất khi process crash sau commit |
| Authorization | Registration owner filter, Team membership, taskId+teamId, Leader mutations/assignee membership kiểm backend. Admin ngoài đội chưa có bypass trên paths đã đọc |
| Privacy/onboarding | Visibility/shared teams/show flags trong DTO, no-store và denied404 chung. Gate explicit onboarding false. Owner Admin UI gap R0-02 |
| Input/output | Whitelist/type/ID checks, scalar query, escaped regex. Không tìm thấy dangerouslySetInnerHTML/eval trong targeted application src search. React text rendering, Profile social HTTPS/domain validation, Hackathon URLs HTTP/HTTPS theo contract, noopener/noreferrer |
| Redirect | safeAuthTarget từ chối external/protocol-relative/backslash/control chars. Chưa thấy open redirect trong helper, context loss R0-07 |
| Configuration | Exact CORS origin, requests không Origin được phép, JSON100kb, x-powered-by disabled, generic errors. Chưa thấy CSP/security headers đầy đủ trong repo config, chưa có impact cụ thể để kết luận vulnerability |
| Secrets | Chỉ đọc placeholders từ env examples. Startup validate, warnings không in raw driver/token errors. Actual secrets/env chưa kiểm. Blueprint drift R2-03 |

[Auth middleware](../backend/src/middleware/auth.js), [Auth utils](../backend/src/utils/auth.js), [Auth validation](../backend/src/utils/validateAuth.js), [loginSecurity](../backend/src/services/loginSecurity.js), [passwordRecovery](../backend/src/services/passwordRecovery.js), [accountSecurity](../backend/src/controllers/accountSecurity.controller.js), [privacy](../backend/src/utils/profilePrivacy.js), [email service](../backend/src/services/email.js), [safeAuthTarget](../frontend/src/features/auth/authValidation.js), [app](../backend/src/app.js).

R2-01 là client response isolation risk sau đổi phiên. Backend vẫn áp ownership cho request gốc. Chưa xác định server authorization bypass hoặc active exploitation. SessionStorage là baseline hiện tại, bảo vệ rendering/output vẫn cần giữ. Các kết luận ở đây chưa phải security clearance.

## R2.7. Performance Review

| Path | Verified source work | Potential bottleneck / hướng xử lý |
| --- | --- | --- |
| MyTasks | Teams request rồi N task requests, tải mọi task đội trước lọc assignee client | R2-04, payload theo tổng task đội, lỗi tổng hợp thuộc R0-06 |
| Registration list | List query rồi mỗi record gọi Hackathon.findById | N+1 DB reads R2-04, có thể batch theo ID như Schedule |
| Team summaries | Batch users và hackathons cho tập đội | Pattern tốt. Payload/member profile tăng theo số thành viên, đo trước sửa projection |
| Schedule | Một Registration query và một batch Hackathon query, allowlist fields | Query count ổn định, tập items chưa bounded. Chưa cần calendar cache |
| TeamDetail | Parallel detail/tasks, task full list/description | Có thể tăng render/payload với task dài/nhiều, chưa đo để yêu cầu virtualization |
| Public Profile | Target, mutual teams, hai counts và list limit5 khi showActivity | List bounded, mutual teams lấy toàn tập rồi DTO slice10. Index alignment R2-05 |
| Admin statistics | 7 countDocuments parallel | Counts vẫn có cost theo data size, chưa cần counters/cache nếu chưa đo |
| Search/pagination | Escaped unanchored contains regex, find+count, skip/page stable sort | Có thể scan/deep offset cost, limit chưa giới hạn skip cost. Đo explain trước đổi semantics |
| Auth/transactions | User read mỗi protected request, quota writes, bcrypt, Team touch serialize | Tradeoff security/correctness có chủ đích, chưa đề xuất bỏ CAS/quota hoặc cache role/version |
| Bundle/contexts | App import pages trực tiếp, chưa React.lazy, context values tạo mới | Potential route splitting/re-render opportunity, chưa có size hoặc profiler measurement mới |

[MyTasks](../frontend/src/pages/MyTasks.jsx), [registration controller](../backend/src/controllers/registration.controller.js), [schedule controller](../backend/src/controllers/schedule.controller.js), [public profile](../backend/src/controllers/publicProfile.controller.js), [statistics](../backend/src/controllers/adminStatistics.controller.js), [App](../frontend/src/App.jsx).

## R2.8. Technical Debt

R2-07 ghi năm skeleton TeamForm/MemberList/TaskForm/TaskCard/TaskBoard chỉ TODO, behavior thực nằm trong pages. Targeted reference search trong application src chưa có consumers ngoài declarations/comments. Foundation chưa có App import/route. Cleanup cần kiểm refs toàn repo/tests trước khi xóa. [Team skeletons](../frontend/src/features/teams/), [Task skeletons](../frontend/src/features/tasks/), [Foundation](../frontend/src/pages/Foundation.jsx).

getDashboard vẫn được ProfileStatistics dùng, usePersonalData vẫn có Schedule/ProfileStatistics consumers. Backend /dashboard còn cần, frontend /dashboard redirect là compatibility route. Task mappings lặp đã tạo drift R1-02. FE/BE validators có trust boundary riêng, chưa nên gom xuyên stack chỉ vì giống nhau. Các dependencies chính trong manifests phù hợp paths đã đọc, chưa có bằng chứng dependency dư. [ProfileStatistics](../frontend/src/features/profile/ProfileStatistics.jsx), [registration API](../frontend/src/api/registrations.js), [App](../frontend/src/App.jsx).

## R2.9. Deployment Readiness

| Hạng mục | Source requirement | R2 status |
| --- | --- | --- |
| Scripts/runtime | Pinned engines Node24.24.0/npm11.21.3, npm ci/start/Vite build, chưa có lint/type script | Chỉ đọc manifests |
| Startup | Validate env/security/email/JWT, connect timeout5s, await User/Registration/AuthRateLimit indexes và dummy bcrypt trước listen | Strength, Team readiness R2-05 |
| Health/shutdown | DB readyState1→200, khác503 no-store, SIGINT/SIGTERM close rồi disconnect | Wiring source, chưa kiểm host/drain timeout |
| Render | Backend root/npm ci --omit=dev/start/health, autoDeploy off | Thiếu AUTH_RATE_KEY_SECRET bắt buộc, R2-03 |
| Vercel | SPA fallback, Vite build/output, validate HTTPS public VITE_API_URL khi VERCEL=1 | Actual settings/build/deployed commit chưa xác minh |
| Email/env | Recovery/email-change disabled mặc định, origin/provider validation khi bật | Chưa kiểm sender/mail/actual secret |
| Proxy | trustProxy false, socket-based quotas | Verification pending R2-08 |
| Production errors | Generic startup500/parser errors, raw driver details được che | Host logs/headers chưa kiểm |

[server](../backend/src/server.js), [env](../backend/src/config/env.js), [DB config](../backend/src/config/db.js), [backend manifest](../backend/package.json), [frontend manifest](../frontend/package.json), [backend example](../backend/.env.example), [frontend example](../frontend/.env.example), [Render](../render.yaml), [Vercel](../frontend/vercel.json), [Vite](../frontend/vite.config.js), [deployment guide](DEPLOYMENT_GUIDE.md).

PROGRESS có bằng chứng Admin Final.1 DB lịch sử nhưng browser acceptance còn pending. Các giới hạn Auth/Profile Final DB/concurrency/mail/browser giữ theo checkpoint tương ứng. User Navigation manual, R1 responsive/accessibility, proxy verification, Q13/Q14 và chi tiết T08 còn mở. R2 chưa đóng gate nào và chưa suy actual deployed configuration/index state từ docs/YAML.

## R2.10. Prioritized R2 Findings

| ID | Module / Classification | Finding/root cause | Priority | Effort | Related |
| --- | --- | --- | --- | --- | --- |
| R2-01 | Registrations / SECURITY | save response apply thiếu token/user/session guard | P1 | S | R0-09 khác cache freshness |
| R2-02 | Hackathon / DATA_INTEGRITY | Validate snapshot rồi save modified paths thiếu CAS cho dates invariant | P2 | M | Không |
| R2-03 | Deploy / CONFIGURATION | Render blueprint thiếu rate secret startup luôn bắt buộc | P1 | S | Không |
| R2-04 | Lists / PERFORMANCE | Registration N+1, MyTasks fan-out/full team tasks, lists unbounded | P2 | M | R0-06 là failure UX riêng |
| R2-05 | DB / PERFORMANCE | Index alignment hạn chế, Team unique readiness chưa await rõ | P2 | M | Không |
| R2-06 | Contracts / DOCUMENTATION | Docs còn member-email/3-status contract trong khi source invite/review | P2 | S | R0-01/R1-02 |
| R2-07 | Skeleton / TECHNICAL_DEBT | TODO-only files và Foundation chưa có app references trong tìm kiếm | P3 | S | R1-04 |
| R2-08 | Auth ingress / CONFIGURATION | Socket quota sau proxy có thể gộp nhiều user | P2 | M | Gate proxy đã ghi trước |

**R2-01 — verified implementation gap, effect là conditional risk.** RegistrationsProvider sống xuyên logout/login. Read effect reset/abort khi session đổi, save lại chỉ await create rồi setItems. Success response từ A có thể đến sau reset/login B và chèn metadata Registration của A vào Saved state B. Backend tạo record cho A theo token request gốc, chưa có bằng chứng ghi DB của B. Impact là UI lẫn metadata giữa hai phiên trong cùng tab. Đề xuất capture ID/token/generation và kiểm trước apply như acceptProfile, thêm cancellation khi phù hợp. Dependency là provider lifetime/AuthContext. Verification cần deferred response qua logout/login và owner DB check trên test environment khi được phép. [RegistrationsContext](../frontend/src/features/registrations/RegistrationsContext.jsx), [main](../frontend/src/main.jsx), [AuthContext](../frontend/src/context/AuthContext.jsx).

**R2-02 — verified missing control, invalid final dates là potential race.** Hai Admin PATCH đọc cùng snapshot và sửa hai date fields khác nhau có thể mỗi request validate đúng, nhưng save modified paths hợp nhất thành dates vi phạm registrationDeadline≤startDate≤endDate. Model versionKey:false, controller chưa có revision/CAS hoặc atomic invariant filter, pre-validate vẫn dùng snapshot. Impact là dates/lịch bất nhất sau concurrent edit. Đề xuất concurrency protection nhỏ cho invariant, giữ archive semantics và API compatibility. Dependency là conflict policy cần chốt, chưa tự thêm revision contract. Verification cần real DB concurrent partial-date edits và archived edit/restore regression. [controller](../backend/src/controllers/hackathon.controller.js), [model](../backend/src/models/Hackathon.js), [validator](../backend/src/utils/validateHackathon.js).

**R2-03 — verified config mismatch, fresh deployment risk.** Blueprint có MONGODB_URI/JWT_SECRET/CLIENT_ORIGIN nhưng chưa có AUTH_RATE_KEY_SECRET, readSecurity luôn yêu cầu≥32bytes dù recovery disabled. Service tạo chỉ theo blueprint mà chưa thêm env riêng sẽ dừng trước DB/listen. Guide đã mô tả requirement. Đề xuất thêm sync:false placeholder và provision checklist khi được duyệt. Chưa xác định production hiện thiếu biến. Dependency là secret provisioning. Verification sau này gồm missing/present startup trên staging và config checklist, không in secret. [Render](../render.yaml), [server](../backend/src/server.js), [authSecurity](../backend/src/config/authSecurity.js), [guide](DEPLOYMENT_GUIDE.md).

**R2-04 — verified inefficiency, cost chưa đo.** Registration.list map record gọi findById từng Hackathon. MyTasks lấy Teams rồi full tasks mỗi đội trước lọc assignee. Trigger là nhiều registrations/đội/tasks. Impact tiềm năng là roundtrips/payload/render tăng theo dataset. Đề xuất batch Hackathon summaries theo Schedule trước, rồi đo MyTasks để chọn aggregate endpoint/projection/pagination nếu cần. Dependency là performance evidence và approval nếu đổi API. Verification gồm query-count/payload profiling, ownership/archived/missing-ref regression trên test dataset. [registration controller](../backend/src/controllers/registration.controller.js), [MyTasks](../frontend/src/pages/MyTasks.jsx), [Schedule controller](../backend/src/controllers/schedule.controller.js).

**R2-05 — potential scale/readiness risk từ verified declarations.** Team membership reads dùng memberIds, unique index bắt đầu hackathonId. Task index teamId chưa cover personal assignee/status/date sort. Registration owner prefix có ích nhưng chưa cover list sort. Hackathon chưa declared archived/startDate index. Team.init chưa await rõ trước listen, fresh DB có thể nhận traffic trước uniqueness readiness. Expected là invariant index sẵn sàng trước traffic và query plans phù hợp data. Đề xuất kiểm actual indexes/explain trước chọn indexes, bảo đảm startup/deployment chờ Team invariant readiness. Dependency là DB permission, duplicates legacy và transaction-capable staging. Verification gồm index inventory, failure readiness, create/join race và representative plans. Chưa kết luận deployed indexes thiếu. [models](../backend/src/models/), [server](../backend/src/server.js).

**R2-06 — verified documentation drift.** API_SPEC mục Team còn POST members email, Task enum chỉ todo/in_progress/done, chưa có invite/join/review contract trong tìm kiếm. DATABASE còn mô tả member email/Task enum cũ. ARCHITECTURE xen đoạn lịch sử và dashboard links. Source đã invite/join/in_review/review, client viết theo docs có thể gọi endpoint không tồn tại. Đề xuất current contract addenda rõ và đánh dấu lịch sử, đối chiếu approved checkpoints trước chốt. Dependency là quyết định enhancement đã duyệt. Verification là source↔docs route/body/DTO/status/error matrix sau update. [API_SPEC](API_SPEC.md), [DATABASE](DATABASE.md), [ARCHITECTURE](ARCHITECTURE.md), [Team routes](../backend/src/routes/team.routes.js), [Task routes](../backend/src/routes/task.routes.js).

**R2-07 — verified skeleton observation, cleanup proposal.** Năm files TeamForm/MemberList/TaskForm/TaskCard/TaskBoard chỉ TODO, targeted app src search chưa có consumers. Foundation chưa được App import/route. Impact thấp là người mới nhầm vị trí implementation. Đề xuất cleanup khi được chọn, kiểm toàn repo/tests trước xóa. Dependency là kế hoạch R1-04, chưa tạo wrappers để lấp thư mục. Verification là references và normal route checks sau thay đổi. getDashboard/usePersonalData có consumers nên giữ. [teams](../frontend/src/features/teams/), [tasks](../frontend/src/features/tasks/), [Foundation](../frontend/src/pages/Foundation.jsx), [App](../frontend/src/App.jsx).

**R2-08 — documented conditional risk.** Config chỉ trustProxy=false, limiter dùng socket.remoteAddress. Sau reverse proxy, user khác nhau có thể cùng peer và chia quota nguồn, gây429 cho người hợp lệ. Chưa xác minh Render topology/header rewrite. Đề xuất hoàn thành staging proxy verification rồi chọn trusted hop/CIDR nếu có bằng chứng, giữ spoofing resistance. Dependency là host topology/bypass paths. Verification cần hai nguồn và giả header qua ingress/direct path được phép, logs che thông tin nhạy cảm. Đây là gate AUTH đã có, được tập hợp trong review. [authSecurity](../backend/src/config/authSecurity.js), [recoveryRate](../backend/src/middleware/recoveryRate.js), [accountSecurityRate](../backend/src/middleware/accountSecurityRate.js), [guide](DEPLOYMENT_GUIDE.md).

## R2.11. Technical Strengths to Preserve

- Module routers/controllers/helpers đơn giản, phù hợp scope sinh viên.
- Backend owner/membership/Leader checks, DTO allowlists, validation whitelist và role từ DB.
- Team transaction touch, unique constraints và soft archive giữ relations.
- Profile/security CAS, legacy missing0, monotonic onboarding, token expiry/single-use/revocation.
- Axios stale401 guard, Auth generation/token/revision guards và cancellation ở read hooks.
- Schedule batching, ProfileActivity cursor limit+1, AdminUsers projection/pagination.
- Startup fail-fast, health readiness, generic errors và secret placeholders tách frontend.

Bằng chứng nằm trong sources tại R2.2–9. Các strength mô tả implementation cần giữ, chưa thay thế runtime verification.

## R2.12. Preliminary Technical Recommendations

1. Ưu tiên session ownership R2-01 và provisioning requirement R2-03, tận dụng patterns hiện có.
2. Chốt Hackathon conflict semantics R2-02 rồi kiểm real DB. Giữ Team/Task transaction và xử lý review invariant theo R0-01.
3. Batch Registration summaries trước, đo MyTasks/query plans trước chọn API/index/pagination changes.
4. Kiểm Team unique readiness và ingress proxy, thực hiện các gate Auth/Profile/Navigation còn mở trong phase được phép.
5. Cập nhật current contracts R2-06 trước bàn giao tiếp. Skeleton cleanup R2-07 có thể làm riêng trong phạm vi nhỏ được chọn.

## R2.13. Review Limitations

R2 là static source review tại local HEAD và tài liệu đang chưa commit. Không fetch remote, đọc secrets/generated artifacts hoặc gọi production. Chưa xác minh actual indexes/data/transactions/concurrency, provider email, headers/CORS/proxy host, dependency advisories hoặc performance metrics. Không có execution test/build/browser/DB/email mới.

Các race và bottleneck nêu điều kiện verification, chưa báo lỗi đã tái hiện. Các findings R0/R1 giữ ID cũ khi trùng vấn đề. R2 bổ sung review và checkpoint, recommendations chờ lựa chọn. Dừng chờ review/phê duyệt trước R3.

**PHASE R2 — ARCHITECTURE, CODE QUALITY, SECURITY & PERFORMANCE REVIEW COMPLETED — AWAITING REVIEW.**

---

# Phase R3 — Consolidated Product Refinement Roadmap

- Hoàn thành planning R3 ngày 2026-12-20 trên local `main`, HEAD `1647431`, tái sử dụng findings/evidence R0–R2, chưa thực hiện comprehensive source review mới.
- Roadmap tại [PRODUCT_REFINEMENT_PLAN](PRODUCT_REFINEMENT_PLAN.md) ánh xạ đủ23 findings vào14 Work Packages và WP15 optional lifecycle opportunity. Giữ original IDs/priorities/efforts, evidence và verification limitations trong phần review trước.
- Có12 Product Decisions PD01–PD12, target architecture/integration, dependency matrix, API/DB impact, scope classification, P0–P5 + Final và approval checklist. Phase IDs P0/P1 khác finding severity và Phase0–7 của kế hoạch gốc.
- Thứ tự proposal đưa accessibility/bootstrap/current contract lên sớm, context trước integration, tách optional membership/Calendar/API mới và verification-only indexes/proxy. Recommended options chưa được phê duyệt. Implementation phases chỉ static/diff/contract/checkpoint theo phạm vi R3, execution tập trung Final trừ ngoại lệ được người dùng duyệt.
- Chỉ tạo roadmap và cập nhật review/checkpoint, không sửa application/config/API/schema/dependency, không test/build/browser/DB/email/production, không commit/push/merge/deploy. Các gate T01–T08/Q13/Q14/Auth/Profile/Admin/Navigation/proxy tiếp tục theo checkpoint liên quan.

**PHASE R3 — CONSOLIDATED PRODUCT REFINEMENT ROADMAP COMPLETED — AWAITING PRODUCT DECISIONS AND IMPLEMENTATION APPROVAL.**