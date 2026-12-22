# 08 — Knowledge base cho báo cáo

Đề tài phục vụ sinh viên/cộng đồng lập trình cần khám phá hackathon và phối hợp đội. Bài toán là dữ liệu sự kiện phân tán, tự theo dõi đăng ký khó nhất quán và công việc nhóm thiếu nơi tập trung. HackathonHub cung cấp discovery đa nguồn, self-tracking, đội công khai/riêng tư, task review và lịch hạn. Kết quả implementation quan sát được là hệ thống SPA/API/MongoDB có các chuỗi nghiệp vụ đó; mức chạy thật và nghiệm thu hiện tại phải trình bày riêng trong chương kiểm thử.

## Requirements có traceability

| ID | Functional requirement | Nguồn / implementation / giới hạn |
| --- | --- | --- |
| FR01 | Guest tìm/lọc/xem chi tiết H | PROJECT_SPEC MVP; F06/F07; public active only |
| FR02 | User register/login/profile/session | PROJECT_SPEC MVP; F01/F02/F16; security enhancement thêm F03/F04 |
| FR03 | Lưu và tự ghi nhận đăng ký ngoài | SPEC MVP; F08; enum hiện saved/registered, preparing đã bỏ |
| FR04 | Tạo/quản lý đội một user/team/H | SPEC MVP; F09–11; cách tham gia hiện public request/private invite thay member-email cũ |
| FR05 | Giao/theo dõi công việc đúng quyền | SPEC MVP; F12/13; workflow thực tế bốn trạng thái, review enhancement |
| FR06 | Workspace cá nhân và tổng hợp deadline | Derived từ F14/15 và enhancement plans; không viết Calendar chỉ từ Registration |
| FR07 | Profile/privacy/onboarding/security | Derived từ F03–05/F16/17 và Profile/Auth approved checkpoints; không bảo đảm email delivery |
| FR08 | Admin quản lý H và xem thống kê/users | SPEC MVP H; Admin enhancement F18/19; User list read-only |
| FR09 | Tự đồng bộ dữ liệu công khai | SPEC sync addendum và checkpoint21/12; F20; runtime DB chưa xác minh |

Non-functional requirements được quy định: responsive/loading/error/empty, quyền backend, dữ liệu còn sau reload, HTTPS/SPA refresh khi deploy, không secret. Các mục tiêu như throughput/uptime/SLA chưa có số chính thức, không tự đưa số vào báo cáo. Assessment hiện tại: controls có source evidence, các yêu cầu rendered/runtime cần acceptance. Constraints: React JS/Vite/Tailwind4, Express CommonJS/MongoDB, sessionStorage/JWT, không chat/AI/organizer portal, không tự mở Phase/commit/deploy. Actors và BR01–15 xem01/02.

## Use case specifications

Các UC dùng flow05 và BR02 để tránh lặp chi tiết kỹ thuật. Preconditions chung của User workspace: session hợp lệ + completed onboarding. Supporting actors chỉ ghi khi có: Brevo cho recovery, nguồn dữ liệu cho sync. Trigger là action trong bảng; không gán MongoDB thành người dùng.

| UC / actor / goal | Preconditions/trigger/main success scenario | Alternatives/exceptions/postcondition / rules/API |
| --- | --- | --- |
| UC01 Guest / tìm cuộc thi | mở / → nhập filters → list → detail → website BTC | không kết quả: empty/reset; archived404/network retry; không đổi DB; FR01/BR03; GET hackathons/:id |
| UC02 Guest / tạo account | email chưa có, password valid; submit → hash/create user → JWT → onboarding | duplicate409, storage fail cần login; User mới roleuser/onboardingfalse; BR01; POST auth/register |
| UC03 User mới / hoàn tất profile | onboardingfalse; edit/save revision → complete required fields → điều hướng | stale409 reload, invalid400; true monotonic; BR02/12; PATCH profile/me,POST complete-onboarding |
| UC04 User / theo dõi H | active H; Save→đọc Saved→website BTC→mark registered | save duplicate409; unsave confirm→DELETE; tự khai báo chứ không BTC; BR03/04; registrations CRUD |
| UC05 User/Leader / xây đội | không có đội cùng H; create → public request+approve hoặc private invite+join | expired410/other team409; Leader quản membership; đội/membership persisted; BR05–07; teams APIs |
| UC06 Leader/assignee / hoàn thành việc | có membership/assignment; create todo → assignee accept → submit → Leader approve | reject→in_progress, reopen done; wrong assignee403/transition409; task persisted/review fields; BR08–11; nested tasks |
| UC07 User / kiểm tra hạn | mở Lịch → load ba nguồn → tháng/filter/ngày → event navigation | paging inconsistency rescan1 rồi retry error; archive không public detail; chỉ đọc; BR14; schedule/teams/my-tasks |
| UC08 User / quản privacy | owner GET → edit flags/revision → save → preview/viewer access | stale409, inaccessible404; viewer sees allowed DTO only; BR12/13; profile/privacy/users profile |
| UC09 Guest + Brevo / recovery | recovery enabled; forgot → generic response → email link → reset | unknown email vẫn generic; invalid/expired/used400/quota429/provider issues; password changed+authVersion++; auth forgot/reset |
| UC10 Admin / quản H | roleadmin; list→create/edit→archive hoặc restore | User403/input400/conflict policy pending; H preserved id/ref, public visibility changes; BR03; hackathons writes |
| UC11 Scheduler + sources / ingest | backend listen; timer trigger → adapters→normalize→validate→dedupe→upsert→summary | per-source failure giữ data, per-record failure count; records created/updated không archive reset; BR15; internal sourceSync, không HTTP |

Sơ đồ Actor–Use Case D08 là biểu diễn tương đương bằng flowchart, **không là UML Use Case notation đầy đủ**. Sequence D09/D10 và flow05 có thể dùng cho activity/sequence narration; D07 là state machine. Database D03 là logic documents, không relational schema với FK tự động.

## Giải thích implementation tiêu biểu

Task workflow: vấn đề là Member tự đánh dấu done không qua review. Giải pháp hiện tại tách status API assignee với review API Leader, gọi transition helper trong team transaction. Input chỉ status hợp lệ; output Task; reads Team+Task, writes touch Team+Task. Đoạn đại diện taskWorkflow:13–16 ánh xạ `{todo:'in_progress',in_progress:'in_review'}` rồi kiểm nextStatus; không có service layer trung gian. Lỗi invalid edge409; evidence05 B15–17.

Profile: hai tab có thể ghi đè nhau. Client gửi revision, server match `_id`+revision và `$inc profileRevision`, không match trả409. Đây là optimistic concurrency ở application; không phải mọi model đều có CAS. Với security, authVersion riêng làm token cũ không còn hợp lệ; profileRevision thay đổi không mặc nhiên revoke JWT.

Calendar: vấn đề là một người có H đã lưu, H chỉ có đội và nhiều task đa đội. Loader đọc ba API, tất cả task pages trong tháng, guard session/cancel, rescan khi tổng/số lượng/duplicate thay đổi. buildEvents map key H:type và task:id:type, Registration status ghi đè Team-only; render ngày theo local timezone. UI filter/ngày không sửa DB, không fetch lại. Không khẳng định đây là consistent cross-page snapshot.

Sync: fetch/parser biến dữ liệu ngoài thành fields nội bộ, validateInput/validateDates rồi upsert theo source key. Retry/summary giúp lỗi một nguồn không dừng tất cả, nhưng không có manual field ownership và dateConfidence, cần nêu hạn chế cùng kết quả thay vì mô tả ingestion hoàn hảo.

## Đề xuất bố cục báo cáo

| Chương | Nội dung / minh họa / evidence | Cần nhóm bổ sung |
| --- | --- | --- |
| 1 Giới thiệu | problem/users/goals/scope;00/02/08, D01 | tên nhóm, thành viên, học kỳ, rubric/deadline |
| 2 Công nghệ | browser React/Router/Axios, Node/Express/Mongoose, Atlas/bcrypt/JWT;01/04 | rationale lịch sử nếu có, không bịa lý do chọn |
| 3 Phân tích | FR/NFR/actors/BR/UC;01/02/08, D08 | yêu cầu chính thức giảng viên, quyết định PD |
| 4 Thiết kế | layers/DB/API/quyền/state;04/05/06, D02–07 | xác nhận diagram notation theo mẫu môn |
| 5 Xây dựng/triển khai | representative code/flow/config;05, D04/09/10 | ảnh UI hiện tại, deployed commit/config presence không secret |
| 6 Kiểm thử/đánh giá | tách S/V/H/N;07, historical Phase reports, findings10 | test DB/API/browser mới và expected/actual, hosting proof |
| 7 Kết luận/hướng phát triển | sản phẩm đủ scope, limitations, ưu tiên đã chọn;00/10 | đóng góp từng thành viên, quyết định phạm vi sau audit |

Đây là bố cục đề xuất, không phải mẫu giảng viên. Không đưa nhận xét “deploy thành công”, “không có lỗ hổng” hay tỷ lệ hoàn thành vào báo cáo nếu chưa có bằng chứng tương ứng. Historical screenshots/tests phải ghi ngày/baseline; fixture4 assertions chỉ minh họa logic sync, không là kiểm thử toàn hệ thống.
