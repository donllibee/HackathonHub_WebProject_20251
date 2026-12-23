# Business Processes

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

Giữ nguyên9 BP-ID SP1, mỗi BP có thể chứa nhiều nhánh nghiệp vụ. My Tasks được giải thích ở BP-05/BP-06, không tự tạo BP-ID trùng. Permission Matrix trong [Business Rules](BUSINESS_RULES.md); API field contract trong [OpenAPI](openapi.yaml).

## BP-01 — Tìm→xem→lưu→tracking

- Mục tiêu: Tìm→xem→lưu→tracking; Actors: TN-01/TN-02.
- Trigger/Preconditions: Tìm cuộc thi; save cần auth+onboarding.
- Main Flow: GET Discovery filters/page→Detail→POST Registration→context→Saved PATCH status/bỏ lưu.
- Alternative Flow: Guest đọc public; Save yêu cầu login; status tự khai báo, không official registration.
- Exception Flow: 400 query/body;404 H/owner ref;409 duplicate→refresh.
- Postconditions: Registration owner tồn tại/được đổi/xóa; H không đổi.
- Related FR: FR-08, FR-09, FR-10, FR-11; Related MH: MH-01, MH-02, MH-18; Related API: API-11, API-13, API-38, API-39, API-40, API-41.
- Data affected: Registration/Hackathon; Source: [registration.controller.js](../../backend/src/controllers/registration.controller.js).

## BP-02 — Đăng ký/Login→Onboarding

- Mục tiêu: Đăng ký/Login→Onboarding; Actors: TN-01/TN-02.
- Trigger/Preconditions: Submit credential; email chưa có cho đăng ký.
- Main Flow: validate→bcrypt→User(roleuser,incomplete)→JWT→sessionStorage; hoặc login quota/lockCAS→profile→PATCH revision→complete.
- Alternative Flow: Legacy/admin thiếu onboarding field được coi complete; complete đãtrue trả idempotent DTO.
- Exception Flow: 400 input;401 credentials/lock;409 email/revision;429 quota;503 login limiter.
- Postconditions: Phiên và User/profile/onboarding; quyền workspace sau complete.
- Related FR: FR-01, FR-02, FR-07; Related MH: MH-03, MH-04, MH-08; Related API: API-03, API-04, API-05, API-42, API-43, API-45.
- Data affected: User/AuthRateLimit; Source: [onboarding.controller.js](../../backend/src/controllers/onboarding.controller.js).

## BP-03 — Khôi phục và bảo vệ tài khoản

- Mục tiêu: Khôi phục và bảo vệ tài khoản; Actors: TN-01/TN-02.
- Trigger/Preconditions: Forgot public hoặc owner đổi password/email/logout-all.
- Main Flow: Forgot generic→quota→hash token claim DB→Brevo→fragment→reset CAS; password/current verification; pending email verify→version++; logout-all version++.
- Alternative Flow: Unknown email/cooldown không lộ tồn tại; feature disabled503; local logout chỉ client.
- Exception Flow: 400 invalid/expired token/current password;409 CAS/duplicate;429 quota;503 feature/provider; failure rollback conditional.
- Postconditions: Credential/authVersion/pending tokens thay đổi; DB tokenhash, không token raw.
- Related FR: FR-03, FR-04, FR-05, FR-06; Related MH: MH-05, MH-06, MH-07, MH-09; Related API: API-01, API-02, API-07, API-08, API-09, API-10.
- Data affected: User/AuthRateLimit; Brevo side effect; Source: [accountSecurity.controller.js](../../backend/src/controllers/accountSecurity.controller.js).

## BP-04 — Tạo đội và membership

- Mục tiêu: Tạo đội và membership; Actors: TN-02/TN-04/TN-05.
- Trigger/Preconditions: H nonarchived và creator có Registration; join/request user đã onboarding.
- Main Flow: POST Team tự leader/member; public list→request→Leader approve transaction; private invite hash/expiry→join transaction; visibility/removal Leader.
- Alternative Flow: Public không tạo invite; private không nhận public request; không yêu cầu joiner phải lưu H như creator.
- Exception Flow: 404 hidden/missing;409 unique/pending/already member/assignee tasks;410 expired;403 Leader/Registration policy.
- Postconditions: Team membership/JoinRequest history; approve reject các pending khác cùng H.
- Related FR: FR-12, FR-13, FR-14, FR-15; Related MH: MH-02, MH-16, MH-17; Related API: API-12, API-19, API-20, API-21, API-22, API-23, API-24, API-25, API-26, API-27, API-28, API-29, API-30.
- Data affected: Team/TeamJoinRequest/User/Registration/H; Source: [team.controller.js](../../backend/src/controllers/team.controller.js).

## BP-05 — Giao→nhận→gửi duyệt→review Task

- Mục tiêu: Giao→nhận→gửi duyệt→review Task; Actors: TN-04/TN-06.
- Trigger/Preconditions: Team membership hiện tại, Leader writes, assignee trong đội.
- Main Flow: Create todo→assignee accept in_progress→submit in_review→Leader approve done hoặc reject in_progress; reopen done→in_progress; reassign active→todo.
- Alternative Flow: Leader chỉ status nếu đồng thời assignee; done phải reopen trước reassign; edit content không đổi status.
- Exception Flow: 400 input/assignee/comment;403 wrong actor;404 task/team scope;409 transition/done reassign.
- Postconditions: Task+review metadata persisted transaction; UI reload board/MyTasks.
- Related FR: FR-16, FR-17, FR-18; Related MH: MH-17, MH-20; Related API: API-31, API-32, API-33, API-34, API-35, API-36, API-37, API-49.
- Data affected: Team/Task; Source: [task.controller.js](../../backend/src/controllers/task.controller.js).

## BP-06 — My Tasks và lập lịch cá nhân

- Mục tiêu: My Tasks và lập lịch cá nhân; Actors: TN-02/TN-06.
- Trigger/Preconditions: User onboarded; mở MyTasks hoặc tháng Calendar.
- Main Flow: MyTasks scoped $facet+context→filter/page/summary; Calendar parallel schedule/teams/all MyTasks pages trong month→dedupe→local-day/group/filter/day.
- Alternative Flow: Calendar Team-only H có deadline nhưng không Registration status; saved record ưu tiên; done vẫn là task event.
- Exception Flow: 400 query;401/403; offset metadata mismatch→one rescan→error retry; aborted/stale ignored.
- Postconditions: Không ghi Event collection; source DTO/derived UI state.
- Related FR: FR-11, FR-18, FR-19; Related MH: MH-19, MH-20; Related API: API-19, API-49, API-50.
- Data affected: R/H/Team/Task read; Source: [loadCalendar.js](../../frontend/src/features/schedule/loadCalendar.js).

## BP-07 — Hồ sơ và privacy/statistics

- Mục tiêu: Hồ sơ và privacy/statistics; Actors: TN-02.
- Trigger/Preconditions: Owner chỉnh profile/flags; viewer authenticated+onboarded.
- Main Flow: GET owner→PATCH dotted/CAS→AuthContext acceptRevision; public lookup→canView→DTO flags/shared teams; statistics từ Dashboard API; Activity API giữ.
- Alternative Flow: Owner preview có exception không phải viewer simulation; private/target incomplete unavailable404; admin không bypass public privacy.
- Exception Flow: 400 invalid;409 stale→reload;401 owner mất phiên;404 unavailable; no sensitive placeholders.
- Postconditions: User leaf updates/profileRevision; read scoped R/Team/Task statistics.
- Related FR: FR-20, FR-21, FR-22, FR-27; Related MH: MH-13, MH-14, MH-15; Related API: API-42, API-43, API-44, API-46, API-47, API-48, API-51.
- Data affected: User/R/Team/Task/H; Source: [publicProfile.controller.js](../../backend/src/controllers/publicProfile.controller.js).

## BP-08 — Quản trị danh mục và tra cứu

- Mục tiêu: Quản trị danh mục và tra cứu; Actors: TN-03.
- Trigger/Preconditions: roleadmin + complete onboarding.
- Main Flow: GET counts/users; H create/edit validate dates/URLs; archive/restore chỉ flag; list Admin includes archive filters.
- Alternative Flow: Users read-only; admin không mặc nhiên sửa Team/Task; edit archived không tự restore.
- Exception Flow: 400 input/query;401 missing session;403 role;404 H missing;409 duplicate; concurrent date edits limitation.
- Postconditions: Hackathon writes, other collection counts/reads.
- Related FR: FR-23, FR-24, FR-25; Related MH: MH-10, MH-11, MH-12; Related API: API-14, API-15, API-16, API-17, API-18, API-52, API-53.
- Data affected: H writes; U/R/Team/Task counts; Source: [hackathon.controller.js](../../backend/src/controllers/hackathon.controller.js).

## BP-09 — Đồng bộ nguồn công khai

- Mục tiêu: Đồng bộ nguồn công khai; Actors: TN-07/TN-08.
- Trigger/Preconditions: Backend đã listen; startup/timer12h, process guard.
- Main Flow: 13 adapter tuần tự→fetch/parse/map→validate→match source/id hoặc same-source URL→update/create→dedupe normalized title+date3days.
- Alternative Flow: Fetch source fail giữ dữ liệu nguồn đó và tiếp tục nguồn sau; invalid record skip/failed.
- Exception Flow: Timeout/parser error; duplicate11000 retry update; existingRows load fail fallback[] giảm dedupe; active overlap bỏ tick.
- Postconditions: Hackathon fields upsert; archived giữ nguyên; Admin edits có thể overwritten.
- Related FR: FR-26; Related MH: N/A; Related API: N/A — internal scheduler, không HTTP operation.
- Data affected: Hackathon; public sources; Source: [sourceSync.js](../../backend/src/services/sourceSync.js).

Nghiệp vụ đăng ký thật thuộc website ngoài; không có submission/file-chat/ban tổ chức ở MVP. Archive và deadline là hai chiều độc lập. Xem5 [activity diagrams](../diagrams/README.md) cho Discovery/tracking, Auth/onboarding, Membership, Task review và Calendar;8 sequence minh họa kỹ thuật các nhánh tiêu biểu. Tất cả nhánh mô tả từ source, chưa mới chạy SP2.
