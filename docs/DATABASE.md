# Thiết kế cơ sở dữ liệu

## REG — Registration Status Simplification (2026-12-20)

**REG — REGISTRATION STATUS SIMPLIFICATION COMPLETED — MIGRATION AND RUNTIME VERIFICATION PENDING.**

- Hai status ghi mới: saved (Đã lưu, Slate), registered (Đã đăng ký, Emerald). Schema/validation không nhận preparing. PATCH hiện là direct replacement có ownership và runValidators, nên record legacy cập nhật được sang cả hai status; không có transition workflow khác.
- Compatibility helper chuẩn hóa preparing thành saved tại Registration list/create/update DTO, Schedule DTO và Profile Activity DTO, không ghi DB khi đọc. Dashboard non-registered logic và Statistics total count đã đúng với legacy; không đổi. Discovery/Detail reuse SaveButton/shared registration state, không có preparing actions riêng. MyHackathons bỏ option/filter/view/badge preparing; Calendar/Profile dùng shared registrationStatuses hai trạng thái. Legacy URL filter không hợp lệ trở về tất cả; không hiển thị preparing.
- Migration thủ công: backend/scripts/migrate-registration-status.js. Chạy sau khi được phép, từ backend với MONGODB_URI trong môi trường hoặc .env đúng đích; không đưa URI vào CLI/log. Dry-run mặc định: `node scripts/migrate-registration-status.js --database=TEN_DB --dry-run`. Apply chỉ khi có phê duyệt: `node scripts/migrate-registration-status.js --database=TEN_DB --apply --confirm=TEN_DB`.
- Script xác nhận actual databaseName, log tên đích/mode/candidates rồi matched/modified/remaining; chỉ raw updateMany status=preparing -> saved, giữ ID/fields/timestamps, không xóa record, không init models/indexes/collection. Idempotent; không startup hook. Dry-run không ghi, apply phải confirm trùng tên DB. Tên DB phải được người vận hành đối chiếu cùng cluster qua môi trường an toàn trước apply; script không tự chứng minh đúng cluster. Dừng old writers trước migration; residual count khác0 báo lỗi. Không log driver errors chứa URI.
- Chưa chạy script/Database/tests/build/browser. Test expectations/happy-path harness đã cập nhật; legacy Schedule fixtures giữ preparing để kiểm normalization sau này. Static review + git diff --check hoàn tất. CAL0–CAL2 và local changes giữ nguyên; không đổi Task Workflow/Team membership/Hackathon lifecycle/auth/dependencies/indexes. Schema chỉ đổi enum theo yêu cầu REG1.
- Verification pending: reject preparing write400; legacy list/Schedule/Profile trả saved; PATCH legacy saved/registered và ownership, delete/duplicate behavior; Dashboard/Statistics unchanged; dry-run/apply/rerun trên test DB riêng/target mismatch/counts/no unrelated changes; UI hai statuses/colors/filter/legend/session và Calendar regression/build. CAL Final checklist cũ giữ nguyên; offset pagination/MyTasks manual gates chưa đóng.
- Rủi ro còn lại: dữ liệu chuẩn bị chưa được migration thật, old deployed writers có thể tạo legacy, runtime/DB/UI chưa xác minh. Dừng trước CAL2-R; không commit/push/merge/deploy.

Nguồn: PDF trang 5-10. Cả 5 model đã có Mongoose schema thực thi, kiểm thử Atlas theo các Phase 2–5. `_id` là ObjectId; reference dùng ObjectId, API serialize thành chuỗi. Các collection nghiệp vụ dùng timestamps Mongoose `createdAt`, `updatedAt`; ngày trao đổi ISO 8601 UTC.

Kiểu dưới đây chuẩn hóa theo ý nghĩa trường và quy ước ObjectId/ngày trong PDF. PDF chưa liệt kê required/default/giới hạn độ dài cho từng trường; chỉ các optional/default được ghi rõ mới được coi là đã chốt. Xem Q05 trước khi viết model.

## users - TV2

Phase 2: User model đã triển khai và kiểm thử trên DB test riêng. Theo quyết định người dùng: name required/trim 1–100, email required/trim/lowercase ≤254 và unique index, passwordHash required/select:false, role required/default user enum user/admin. API register không nhận role; GET/PATCH profile không trả hash. Các collection khác vẫn chưa triển khai.

| Trường | Kiểu / ràng buộc đã nêu |
| --- | --- |
| name | String required, trim; độ dài 1–100 theo xác nhận Phase 2 |
| email | String; lowercase, unique |
| passwordHash | String; bcrypt, không trả qua API |
| role | String enum user/admin; register tạo user, không cho tự chọn admin |

Password API tối thiểu 8 ký tự, không vượt giới hạn bcrypt 72 byte. Mật khẩu không lưu plaintext. Admin seed bằng biến môi trường riêng, không endpoint tự nâng quyền.

## hackathons - TV1

Đã chốt Phase 3 (2026-12-15): title/organizer/topic/location/description/format/registrationDeadline/startDate/registrationUrl required; title/organizer/location tối đa 200, topic 100, description 10000, URL 2048 ký tự, chuỗi trim không rỗng. endDate/sourceUrl optional, nhận null; endDate mặc định null. archived mặc định false, chỉ đổi sang true qua DELETE. Mongoose timestamps, không trả __v. Ràng buộc ngày và URL trong bảng giữ nguyên. Ghi chú chờ chốt bên dưới là lịch sử thiết kế trước quyết định này.

| Trường | Kiểu / ràng buộc đã nêu |
| --- | --- |
| title, organizer, topic, location, description | String required/trim; giới hạn theo quyết định Phase 3 ở trên |
| format | String enum online/offline/hybrid |
| registrationDeadline | Date; <= startDate |
| startDate | Date |
| endDate | Date, optional; >= startDate nếu có |
| registrationUrl | String URL http/https |
| sourceUrl | String URL http/https, optional |
| source | String optional, trim, tối đa 50; hệ thống quản lý (ví dụ `devpost`, `mlh`, `devfolio`, `hackclub`, `unstop`, `dorahacks`, `ethglobal`, `taikai`, `hackquest`, `allhackathons`, `eventbrite`, `hack2skill`, `hackhq`), không nhận từ API create/PATCH |
| sourceId | String optional, trim, tối đa 100; ID nguồn hệ thống quản lý, không nhận từ API create/PATCH |
| archived | Boolean, mặc định false |

Đồng bộ đa nguồn (2026-12-21): unique sparse index `(source, sourceId)` bảo vệ chống trùng khi scheduler 12 giờ upsert; record thủ công không có hai field này không nằm trong index. Sync tìm record cũ theo `(source, sourceId)` hoặc `sourceUrl`, dùng `$set` không chạm `archived`; record tạo mới `archived=false`. Trước khi tạo mới, `sourceSync` so tiêu đề chuẩn hóa (bỏ dấu/case/ký tự đặc biệt) và khoảng start/end trong cửa sổ 3 ngày với record chưa archive của mọi nguồn để tránh trùng chéo. Các nguồn chỉ có một mốc thời gian (ví dụ hạn đăng ký) map mốc đó cho các field ngày còn thiếu để thỏa `registrationDeadline <= startDate <= endDate`; nguồn có đủ start/end dùng ngày thực. `source`/`sourceId` không có default và không bị xóa khi Admin PATCH field khác.

DELETE là archived=true, giữ đội/registration cũ. Công khai ẩn archived; dữ liệu vẫn xem qua API riêng. Cách trả full detail archived chưa rõ (Q06). Seed 8-12 cuộc thi minh họa gồm hết hạn.

## registrations - TV4

Phase 5 (2026-12-15): schema thực thi, userId/hackathonId required, status required/default saved, timestamps, không __v; unique compound index đã kiểm chứng Atlas và race hai request. Ownership luôn từ req.user. Không thêm collection Dashboard; truy vấn Registration/Team/Task hiện có. Q06–Q08 và Q10 được ghi tại API_SPEC; Task quá hạn chưa done được đưa vào Dashboard theo quyết định người dùng.

| Trường | Kiểu / ràng buộc |
| --- | --- |
| userId | ObjectId → users; từ req.user |
| hackathonId | ObjectId → hackathons; chỉ lưu cuộc thi chưa archived |
| status | String enum saved/registered; khi tạo saved |

Unique compound index `(userId, hackathonId)`. Lưu trùng 409; chỉ chủ sở hữu xem/sửa/xóa. Status là tự khai báo, không xác minh bên ngoài. savedCount Dashboard đếm mọi registration, không chỉ status=saved.

## teams - TV3

Chốt Phase 4 (2026-12-15): name trim 1–100, timestamps; unique multikey index `(hackathonId,memberIds)` bảo đảm một đội/người/cuộc thi, duplicate 409. Thay đổi thành viên và Task dùng transaction có ghi tăng version bản ghi Team để serialize theo đội, retry conflict và kiểm tra lại membership/assignee. Cần replica set/Atlas hỗ trợ transaction; không có bypass DB. Không xóa thành viên còn Task kể cả done.

| Trường | Kiểu / ràng buộc |
| --- | --- |
| name | String; ngưỡng validate chưa chốt |
| hackathonId | ObjectId → hackathons; khi tạo phải còn hiển thị |
| leaderId | ObjectId → users; từ req.user, thuộc memberIds |
| memberIds | ObjectId[] → users; không trùng, lúc tạo chỉ chứa Leader |

Tối đa một đội/người/cuộc thi, kiểm tra backend. Thêm qua email chính xác của tài khoản đã có: không tồn tại 404, đã có trong đội/đội khác cùng cuộc thi 409. Không xóa Leader/đội. Có Task đang gán (kể cả done) thì không xóa thành viên, trả 409 và yêu cầu giao lại.

## tasks - TV3

Chốt Phase 4: title trim 1–200; description mặc định rỗng/tối đa 10000; assigneeId/dueDate required, deadline hợp lệ có timezone, cho phép quá khứ; status mặc định todo, timestamps. Index teamId; không trả __v. Quyết định này thay ghi chú chưa chốt trong bảng bên dưới; không chốt thay các Q của Registration/Dashboard.

| Trường | Kiểu / ràng buộc |
| --- | --- |
| teamId | ObjectId → teams; lấy từ URL sau kiểm tra quyền |
| title, description | String; title cần validate; required/độ dài chờ chốt |
| assigneeId | ObjectId → users hoặc null/default null theo MAIN tích hợp MR1; API tạo/giao Task vẫn bắt buộc current member |
| formerAssigneeLabel | String/null, default null, tối đa100; nhãn chung cho Task done của người đã rời đội |
| dueDate | Date hợp lệ; chưa quy định phải thuộc lịch cuộc thi hoặc được ở quá khứ không |
| status | String enum todo/in_progress/in_review/done, mặc định todo theo source hiện tại |

Mọi truy vấn taskId đồng thời lọc teamId. MT1 giữ schema/index hiện hữu. Metadata đã có trong Task model là submittedAt Date|null, reviewedAt Date|null, lastReviewDecision approved/rejected/null và reviewComment string mặc định rỗng/tối đa2000. Bốn nhãn là Cần làm, Đang thực hiện, Chờ duyệt, Hoàn thành.

Create chỉ todo. Assignee nhận việc/gửi duyệt, Leader review với comment bắt buộc, reject về in_progress. Submit ghi submittedAt mới, giữ review result gần nhất được UI ghi rõ là lần trước. Approve/reject ghi reviewedAt/decision/comment, reject xóa submittedAt. Reassign khác người reset status todo và cả bốn metadata fields, chỉ khi task chưa done. Cùng assignee hoặc edit title/description/deadline giữ workflow. Reopen explicit đã duyệt trong MT1, chỉ Leader, done→in_progress với assignee còn thuộc đội và reset cả bốn review metadata. General edit/status không thay thế được. Chi tiết quyền/lỗi tại [API_SPEC](API_SPEC.md#mt1-task-workflow-2026-12-20).

Không migration/backfill/đổi legacy done. Rejected todo legacy còn đọc được và nhận việc lại. Current member bắt buộc cho active assignee, mutation dùng Team transaction để serialize/recheck membership. Giữ membership removal policy hiện có. Tiến độ done/tổng, 0% khi rỗng, overdue khi dueDate<now và chưa done. Kiểm chứng DB/runtime pending MT Final.

### MR1 membership và Task (2026-12-23)

MR1 (2026-12-23) thay thế policy removal/reopen cũ phía trên bằng hành vi MAIN: leave/remove trong cùng Team transaction bàn giao Task chưa done cho thành viên còn lại (mặc định Leader), reset todo/review; Task done giữ review, assigneeId=null và formerAssigneeLabel='someone we used to know'. Reopen done của người đã rời đội giao Leader, xóa nhãn cũ và reset review. Xóa đội xóa Task/TeamJoinRequest liên quan trong transaction, không xóa User/Registration/Hackathon. Không migration/backfill dữ liệu production. dueDate vẫn required; legacy thiếu hạn phải bổ sung trước update/status/review/reopen theo FEATURE. MR1 chỉ tích hợp thay đổi schema từ MAIN, không thêm index.

### MT2 personal read query

GET /api/my-tasks đọc Team.memberIds hiện tại với projection _id/name/hackathonId, batch Hackathon _id/title/archived và Task aggregate assigneeId+teamId $in, facet summary/filtered total/items. Task chỉ declared teamId index, Team unique (hackathonId,memberIds) không phải memberIds-leading. Candidates để đánh giá ở MT Final gồm Team(memberIds) và Task(assigneeId,teamId,dueDate,_id), cân nhắc updatedAt sort theo query plans thực tế. Chưa tạo index/migration/schema changes, chưa chạy explain hoặc đo hiệu năng. Facet filter/sort và large membership option set cần kiểm với representative dataset, không tuyên bố index mới là bắt buộc. Calendar dùng lại Task.dueDate với range+paging, không collection mới.

## Quan hệ và index

```mermaid
erDiagram
    USERS ||--o{ REGISTRATIONS : userId
    HACKATHONS ||--o{ REGISTRATIONS : hackathonId
    USERS }o--o{ TEAMS : memberIds
    HACKATHONS ||--o{ TEAMS : hackathonId
    TEAMS ||--o{ TASKS : teamId
    USERS ||--o{ TASKS : assigneeId
```

Bắt buộc: unique users(email), registrations(userId,hackathonId). Duplicate key trả 409. Gợi ý, chưa bắt buộc: teams(hackathonId,memberIds), tasks(teamId), tasks(assigneeId,dueDate), hackathons(registrationDeadline).

Không coi index gợi ý là bảo đảm quy tắc một đội/người/cuộc thi. PDF chấp nhận kiểm tra nghiệp vụ trong MVP và nêu cần ràng buộc mạnh hơn/transaction trước khi mở rộng thao tác đồng thời. Chiến lược xử lý concurrency chưa chốt (Q09), không tự thêm transaction ở Phase 0.

Mongoose validate kiểu/enum/required; API kiểm tra reference tồn tại, membership, ownership và quan hệ thời gian, whitelist trường. Không có cascade xóa đội/tài khoản. DB thử nghiệm riêng; tích hợp dùng Admin + 3 User và cuộc thi seed, thông tin đăng nhập không ghi repo.

## AUTH Phase B — bổ sung được duyệt 2026-12-17

User thêm `authVersion` Number default 0 (được middleware đọc, không publicUser), `passwordResetTokenHash` String select:false, `passwordResetExpiresAt` Date select:false, `passwordResetRequestedAt` Date select:false. Document cũ thiếu version được hiểu 0. Không TTL trên User. Reset dùng atomic conditional update hash+expiry+version để đổi passwordHash, tăng version và xóa token; cấp lại dùng cùng version/cooldown condition. Fields nội bộ bị loại khi serialize.
Collection vận hành `AuthRateLimit`: `_id` HMAC của scope/identity/window, count Number, expiresAt Date với TTL index expireAfterSeconds=0; bucket cố định tự kiểm tra thời gian qua key cửa sổ, tăng nguyên tử, xử lý duplicate race. Không sửa collection nghiệp vụ khác, không migration production. Index phải được init trước phục vụ recovery.

## AUTH Phase C — bổ sung AUTH07

User thêm `loginFailedAttempts` Number default 0, `loginLockedUntil` Date, `loginLockEventId` String, `loginAlertAttemptedAt` Date, `loginStateVersion` Number default 0; tất cả select:false và loại khỏi serialization. loginStateVersion là revision CAS nội bộ, tăng sau login success/failure và reset để ngăn stale update; legacy missing revision/version được coi 0. Login CAS kiểm tra passwordHash/authVersion/revision, retry hữu hạn rồi trả lỗi chung khi contention. Lock transition và claim alert timestamp/event ghi cùng update; claim trước gửi nên at-most-once attempt, không bảo đảm delivery. Reset nguyên tử xóa failed/lock/event, tăng revision+authVersion; giữ alert timestamp để không bypass cooldown qua reset. Không TTL trên User/migration production. AuthRateLimit B dùng chung login/recovery, index TTL init luôn trước listen.

ADJ01: thêm `loginRecoveryAcceptedEventId` String select:false/không serialize, ghi nhận email request accepted cho lock event hiện tại; chỉ dùng message trạng thái, không lưu token thô/delivery metadata. Event mới có UUID khác nên trạng thái accepted cũ không được dùng lại. Không TTL/migration production. Các trường alert timestamp/event cũ được tái dùng cho cooldown automatic recovery. Recovery service rollback token lỗi gửi bằng hash+authVersion điều kiện, không ghi đè token/reset mới.


## PROFILE A — embedded profile foundation (2026-12-17)

Đã triển khai trên feature/profile-enhancement; Q01/Q02/Q03/Q04/Q08 được duyệt, DB integration hoãn Final. Không bulk migration, không collection mới, không index mới. User giữ nguyên authentication/security fields; thêm embedded profile/privacy (_id:false), profileRevision integer≥0/default0. Legacy plain/lean DTO có fallback độc lập Mongoose defaults.

| Profile field | Contract thực thi |
| --- | --- |
| avatarColor | String enum indigo/blue/emerald/orange/rose/violet/cyan/slate; default/fallback indigo |
| headline/bio | Optional String, default empty, trim, max120/2000; bio giữ xuống dòng nội dung |
| organization/major/location | Optional String, default empty, trim, max120/120/100 |
| preferredRole | Optional enum empty/frontend/backend/fullstack/mobile/ai_ml/data/designer/product/business/other; default empty; không RBAC |
| experienceLevel | Optional enum empty/beginner/intermediate/advanced, default empty |
| skills | String[] default[], raw input≤20; trim/NFC, nonempty≤40 mỗi nhãn normalized, dedupe case-insensitive giữ nhãn đầu |
| socialLinks | Embedded github/linkedin/portfolio/facebook, optional String default empty, max2048; HTTPS URL validation tại API |

Privacy visibility enum members/team_members/private, default/fallback **team_members**; showEmail/showSocialLinks/showActivity default/fallback false. A chỉ lưu nền tảng, chưa có public API/privacy editing/filter email Team. Không tuyên bố email ẩn toàn hệ thống.

Owner DTO chỉ account fields + profile fields trên + privacy + timestamps + revision (map từ profileRevision); không trả security fields. Updates dùng dotted $set allowlist + $inc profileRevision trong một findOneAndUpdate; revision0 chấp nhận field0 hoặc missing, revision khác phải match. PATCH Auth name cũ tăng revision atomic, không yêu cầu revision từ client cũ. Không ghi stale snapshot/security fields.

Không lưu initials, HEX/class tùy ý, avatar metadata/ref/binary/Base64, availability hoặc pending email trong A. Avatar initials tính từ name; upload/storage là Future Enhancement riêng, B Deferred. PRO09 completion thuộc C và không lưu DB.


## PROFILE D — Availability (2026-12-17)

Bổ sung embedded `User.profile.availability`: String enum `['','looking_for_team','available','has_team','unavailable']`, default ''. Nhãn lần lượt Chưa xác định / Đang tìm đội nhóm / Sẵn sàng cộng tác / Đã có đội nhóm / Chưa sẵn sàng. Legacy thiếu field normalize ''. Không bulk migration/index/collection mới; không tự đổi khi join/leave Team, không presence/lastSeen. Completion formula giữ nguyên C.

Privacy schema/default từ A không đổi; D kích hoạt policy và owner privacy PATCH dùng chung profileRevision, atomic dotted updates, không đổi security state. Mutual Teams là query giao current Team.memberIds, không Relationship/Privacy/Activity collection. Shared Task counts chỉ theo teamId thuộc giao hiện tại và assigneeId target, không counter/global history. Xem [API_SPEC](API_SPEC.md#profile-d--public-profile-privacy--collaboration-2026-12-17).


## PROFILE F — Pending Email Security State (2026-12-18)

User adds optional `emailChangePending` embedded schema (_id:false, select:false, default absent): newEmail:String, originalEmail:String, tokenHash:String (SHA256), authVersionAtRequest:Number, requestedAt:Date, expiresAt:Date; plus emailChangeRequestedAt:Date/select:false for rolling60s cooldown. No plaintext token. Token random32bytes/hex64, TTL default15minutes checked at query/CAS, no TTL index on User. Optional tokenHash sparse unique index supports lookup/claim identity without indexing absent legacy fields. Canonical email unique index remains final constraint; pending newEmail not reserved unique. No collection/migration/notification marker/session/blacklist/index TTL changes beyond this optional token index. toJSON explicitly removes both fields even selected; Auth/Owner/Public DTO projections/allowlists never include them.

CP CAS on current hash/authVersion/loginStateVersion, increments two versions; reset/CP unset pending/reset token and clear failure/lock events, preserve alert cooldown timestamp. Email request claims only under security snapshot + canonical email/hash + cooldown timestamp, increases loginStateVersion, does not change authVersion/canonical email/lock. Verify CAS on pending hash/expiry/newEmail/original canonical email/authVersion binding, updates canonical email+increments versions and unsets pending/reset. Email verify and logout preserve lock/counter; logout increments versions/unsets pending while keeping reset token/password/email. All operations preserve profile/privacy/role/profileRevision/relationships. Defaults missing versions0; no bulk migration.

Email send-fail rollback is conditional and never decrements security versions or removes cooldown; restore only valid previous pending while claim hash/version/email still owns state. Best-effort old-email notification occurs after successful commit, not persisted and may be lost on process crash. Mocks tested filter/update contracts, DB index/single-use/uniqueness/concurrency verification NOT RUN until PROFILE Final on permitted test DB.


## PROFILE G — One-time Onboarding State (2026-12-18)

User adds `onboardingCompleted:Boolean`, **default undefined**. Registration explicitly writes false; completion endpoint atomically sets true and increments profileRevision. Missing field is normalized true for plain/lean/hydrated legacy users and existing Admin/seed-admin, not default false. No bulk migration/date inference/index/collection/progress field. Only explicit false is incomplete; generic profile/privacy/auth updates cannot mutate flag. Onboarding completed is monotonic in this feature: later profile/security/privacy changes do not reset it.

Persist onboarding fields through existing own Profile/Privacy APIs and shared revision, not a draft collection. Required core fields validated from persisted data before false→true CAS, optional social/availability/location/major may be empty, valid defaults for avatar/privacy accepted. Completion writes only flag+revision and preserves profile/privacy/role/security/relations. Already-completed retry does not revalidate permanent completeness. PRO09 old percentage/formula has no active consumer/storage; three completion UI/helper/test files removed. DB CAS/idempotence/hydrated/transaction persistence on actual MongoDB remains unverified until PROFILE Final; unit/HTTP mocks only this turn.


### Feature Refinement FR-02/FR-04 (2026-12-23)

Task.dueDate giữ required Date. Không backfill, không đổi/xóa Task cũ null/missing; API đọc vẫn trả an toàn, form sửa để rỗng và yêu cầu bổ sung trước khi lưu. API từ chối tạo/đặt deadline rỗng, bỏ filter deadline=none.

Privacy chỉ còn visibility trong OwnerDTO/PATCH. Các field showEmail/showSocialLinks/showActivity cũ giữ trong schema/document để bảo toàn dữ liệu nhưng không còn điều khiển chia sẻ; policy mới trong API_SPEC thay thế ghi chú cũ. Liên kết cộng đồng được allowlist, email đăng nhập chỉ owner; shared activity/statistics dựa Team.memberIds thực tế. Availability giữ vì public profile vẫn dùng; bỏ editor section trong hồ sơ cá nhân. Không migration/index/dependency mới. FR-05.3 xóa tài khoản chờ quyết định theo lựa chọn trực tiếp của người dùng.
