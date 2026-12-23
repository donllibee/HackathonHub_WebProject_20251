# Hợp đồng API

## REG — Registration Status Simplification (2026-12-20)

**REG — REGISTRATION STATUS SIMPLIFICATION COMPLETED — MIGRATION AND RUNTIME VERIFICATION PENDING.** Branch feature/calendar-enhancement, HEAD85a575c; bảo toàn CAL0–CAL2/local changes.

- Schema/validation chỉ saved/registered; shared read compatibility preparing→saved tại Registration/Schedule/Profile DTO. UI shared mapping hai trạng thái Slate/Emerald; bỏ preparing option/filter/badge/legend. Discovery/Detail shared SaveButton, Statistics counts/Dashboard logic đã tương thích, không đổi Task Workflow/auth/membership/archive.
- Migration manual idempotent có dry-run/explicit target+confirm/count/report, không startup hook. Quy trình và compatibility tại [DATABASE](DATABASE.md#reg--registration-status-simplification-2026-12-20). Chưa chạy DB/migration/tests/build/browser.
- Cập nhật test expectations/harness (chưa chạy), static source/consumer review + git diff --check hoàn tất. Chưa biết số legacy records; old writers/concurrent data/runtime/UI còn pending. CAL Final checklist giữ nguyên, dừng trước CAL2-R; không commit/push/merge/deploy.

## Quy ước chung

- REST/JSON. Request JSON: `Content-Type: application/json`. Endpoint cần login: `Authorization: Bearer <token>`.
- Thành công: 200 hoặc 201 với `{ "data": ... }`. DELETE: 200 `{ "data": null }`. Lỗi: `{ "message": "..." }`, không stack trace.
- 400 dữ liệu sai, 401 thiếu/sai/hết hạn token, 403 không quyền, 404 không tồn tại, 409 xung đột, 500 lỗi server. Chuỗi message cụ thể chưa chốt.
- ID là chuỗi ObjectId, ngày ISO 8601 UTC; UI hiển thị giờ địa phương. Cách trả 400/404 cho ID sai định dạng và tài nguyên không thuộc người gọi cần chốt Q07, không suy ra từ ví dụ.
- Ngoại lệ: `GET /api/health` Public, 200 `{ "status": "ok" }` sau khi kết nối DB thành công.
- Chi tiết Foundation: health có Cache-Control: no-store; Mongoose mất kết nối trả 503 `{message:"Database chưa sẵn sàng."}`. Thiếu/sai DB khi startup thì không listen. Origin ngoài CLIENT_ORIGIN bị 403; endpoint không tồn tại 404, malformed JSON 400, body vượt 100kb trả 413, lỗi nội bộ 500; chỉ message, không stack/URI. Đây là xử lý hạ tầng Phase 1, không bổ sung API nghiệp vụ.
- Bảng dùng `data` là nội dung bên trong envelope, không phải response thô. Các record không chứa passwordHash; shape populate/tóm tắt chưa đầy đủ phải chốt trước tích hợp.

## Auth - TV2 (trang 6)

Phase 2 đã triển khai/kiểm thử bốn endpoint Auth (xem PHASE_2_TEST_REPORT), chờ người dùng nghiệm thu. Người dùng đã chốt user response {_id,name,email,role}, JWT HS256 2 giờ, name 1–100, email ≤254, password ≥8 ký tự/≤72 byte; field ngoài allowlist bị 400. Prefix/path và envelope giữ nguyên. JWT_SECRET tối thiểu 32 byte, không có endpoint nâng quyền hoặc logout server.

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| POST | /auth/register | Guest | {name,email,password} | 201 {user,token}; role=user |
| POST | /auth/login | Guest | {email,password} | 200 {user,token} |
| GET | /auth/me | Login | Không | 200 user {_id,name,email,role} |
| PATCH | /auth/me | Login | {name} | 200 user đã cập nhật |

Email lowercase, trùng 409. Password tối thiểu 8 ký tự, tối đa 72 byte cho bcrypt. Login sai trả 401 chung. Register gửi role hoặc field ngoài allowlist bị 400. User trong mọi auth response là {_id,name,email,role}, không chứa passwordHash. JWT chứa userId, hết hạn sau 2 giờ theo quyết định đã chốt, secret từ env. Middleware lấy user hiện tại từ DB. Logout ở client xóa sessionStorage, không có endpoint logout trong PDF và không thu hồi token đã phát hành.

## Hackathon - TV1 (trang 7)

Quyết định Phase 3 do người dùng xác nhận (2026-12-15), thay thế các ghi chú chưa chốt của mục Hackathon bên dưới: page mặc định 1; limit mặc định 12, tối đa 50; số nguyên dương, vượt giới hạn/sai định dạng trả 400. openOnly chỉ nhận `true`/`false`, true lọc registrationDeadline >= now. Sort startDate tăng dần rồi _id tăng dần. Admin list dùng cùng query và `{items,total,page,limit}`, gồm active/archived. Query lạ hoặc lặp trả 400; topic khớp chính xác, q tìm chuỗi literal không phân biệt hoa thường. ID sai định dạng 400, không tồn tại 404; DELETE lặp lại 200; PATCH archived 404, không có restore endpoint.

POST yêu cầu title/organizer/topic/location/description/format/registrationDeadline/startDate/registrationUrl. Giới hạn title/organizer/location 200, topic 100, description 10000, URL 2048 ký tự sau trim. endDate/sourceUrl tùy chọn và nhận null để xóa. PATCH chỉ nhận các trường POST trên cùng endDate/sourceUrl, phải có ít nhất một trường; không nhận archived hoặc field lạ. Ngày là ISO 8601 có timezone, phải hợp lệ và thỏa registrationDeadline <= startDate <= endDate (nếu có), kể cả khi PATCH một phần. URL chỉ HTTP/HTTPS. Response là record Hackathon gồm _id, các trường model, archived, createdAt, updatedAt; không populate thêm. Các quyết định này chỉ đóng phần Hackathon của Q05/Q07/Q08; Q06 và các module khác giữ nguyên.

| Method | Path | Quyền | Input | Thành công: data |
| --- | --- | --- | --- | --- |
| GET | /hackathons | Public | Query q,topic,format,openOnly,page,limit | 200 {items,total,page,limit} |
| GET | /hackathons/:id | Public | id | 200 record; không tồn tại/archived 404 |
| GET | /admin/hackathons | Admin | Cùng query public | 200 {items,total,page,limit}, active và archived |
| POST | /hackathons | Admin | Trường Hackathon được phép | 201 record |
| PATCH | /hackathons/:id | Admin | Trường được phép sửa | 200 record |
| DELETE | /hackathons/:id | Admin | id | 200 null; archived=true |

q tìm theo tên, escape regex; topic/format lọc; openOnly là hạn đăng ký còn hiệu lực. List công khai ẩn archived. Quy tắc phân trang/boolean/sort đã chốt ở đầu mục. Trường Hackathon ở DATABASE; PATCH validate cả quan hệ ngày sau cập nhật, không nhận trường tùy ý. Không có endpoint phục hồi archived hoặc chi tiết admin riêng; màn hình Admin sửa từ record trong admin list.

### MULTI-SOURCE — Tự động đồng bộ Hackathon (2026-12-21)

Người dùng chọn cơ chế tự động 12 giờ, không cần Admin bấm (các nền tảng không cung cấp webhook công khai cho danh sách Hackathon). Backend chạy scheduler trong tiến trình server: đồng bộ một lần ngay sau khi listen (auto populate) và lặp lại mỗi 12 giờ; dừng timer khi shutdown. Không thêm endpoint HTTP, không thay đổi API/permission hiện có.

- Điều phối: `services/hackathonSync.js` chạy tuần tự 13 adapter trong `services/sources/`; mỗi adapter fetch toàn bộ dữ liệu nguồn trước khi trả record đã map. Lỗi fetch/parse của một nguồn được cô lập (log cảnh báo cố định, không stack/secret) và không chặn các nguồn khác; mỗi record vẫn chạy `validateInput` + `validateDates`.
- Nguồn đã tích hợp: Devpost (API công khai, open+upcoming, tối đa 5 trang × 40), MLH (Inertia `upcomingEvents`), Devfolio (`open_hackathons` + `upcoming_hackathons`), Hack Club (`pageProps.events`, lọc còn hiệu lực), Unstop (API public `opportunity=hackathons`, tối đa 1 trang × 100, lọc `regn_open` + hạn đăng ký còn hiệu lực), DoraHacks (RSS chính thức + JSON-LD từng event, bỏ grant/bounty), ETHGlobal (flight data, chỉ `type=hackathon`), TAIKAI (card `data-ended=false` + JSON-LD Event), HackQuest (flight data hackathon + `timeline`), All Hackathons (HTML card), Eventbrite (JSON-LD `ItemList` + lọc từ khóa, bỏ info session/training), Hack2skill (API public, lọc `APPROVED` + hạn đăng ký tương lai), HackHQ (JSON mở GitHub `listings.json`, `active` + `open`/`opens_soon`).
- Không tích hợp trong lượt này: Hackathon Atlas (robots chặn ClaudeBot), Hackathon Radar / HackList / Ignita / Oppen / HackRadar / Maptheory (aggregator trùng nguồn, client-only hoặc robots chặn API), Luma/Meetup/Kaggle (không phải danh sách hackathon phù hợp hoặc cần API key/không có API public), HackCulture/DevAlpha/HackathonsNearMe (không có danh sách công khai khả dụng), vietnamhackathons.com (hiện 0 sự kiện), HackerEarth (API cộng đồng chỉ trả dữ liệu 2019), AngelHack/Hackathon.com (các sự kiện hiện có đã kết thúc tại thời điểm khảo sát).
- Devpost: `GET https://devpost.com/api/hackathons?status[]=open&status[]=upcoming&per_page=40&page=N`, tối đa 5 trang (~200 record), timeout 15 giây mỗi request, chỉ nhận JSON hợp lệ; lỗi mạng/HTTP/JSON dừng cả lượt nguồn trước khi ghi DB và giữ nguyên dữ liệu cũ.
- Bản ghi `invite_only`, thiếu id/title/URL/ngày hợp lệ hoặc trùng `sourceId` trong cùng lượt bị bỏ qua (`skipped`). Record đã map vẫn chạy qua `validateInput` + `validateDates`; lỗi validate/ghi DB tăng `failed` và không làm hỏng các record khác.
- Trường map: `title`←title (strip HTML, tối đa 200), `organizer`←organization_name (mặc định Devpost, 200), `topic`←theme đầu tiên (100, mặc định Khác), `location`←displayed_location.location (200, mặc định Online), `description`←chỉ thông tin bổ sung chưa có ở metadata (`Giải thưởng: ...` hoặc fallback `Cuộc thi được đồng bộ tự động từ Devpost.`, không lặp BTC/chủ đề/hình thức/địa điểm/ngày/URL), `format`←online/offline/hybrid suy ra từ location (Online; địa điểm + Online; còn lại offline), `registrationUrl`=`sourceUrl`=Devpost challenge URL (http/https, tối đa 2048).
- Ngày: nguồn có start/end thực (MLH, Devfolio, Hack Club, ETHGlobal, TAIKAI, HackHQ, All Hackathons, Eventbrite, DoraHacks) map theo ngày sự kiện, hạn đăng ký clamp không vượt `startDate`; nguồn chỉ có hạn đăng ký hoặc thiếu ngày bắt đầu (Devpost, Unstop, Hack2skill, HackQuest) dùng mốc hiệu lực gần nhất cho các field còn thiếu để thỏa `registrationDeadline <= startDate <= endDate` và giữ `openOnly`/lịch đúng. Ví dụ Devpost chỉ trả chuỗi khoảng thời gian (`Oct 27 - Dec 22, 2026`, `Nov 11, 2026 - Jan 11, 2027`, `Dec 01 - 31, 2026`, `Dec 22, 2026`) nên hạn cuối kỳ được map thành cả ba field cùng ngày 23:59:59 UTC.
- Định danh và chống trùng: `source` là tên adapter, `sourceId` là id ổn định của nguồn (giới hạn 100 ký tự). Unique sparse index `(source, sourceId)`; tìm record hiện có theo `(source, sourceId)` hoặc `sourceUrl` (cùng source) để cập nhật bằng `$set`, giữ nguyên `archived`/ID/timestamps; race `11000` được retry thành update. Trước khi tạo mới, so tiêu đề chuẩn hóa + start/end trong cửa sổ 3 ngày với record chưa archive của mọi nguồn để bỏ qua bản trùng chéo (`skipped`). Record tạo mới có `archived=false`. Scheduler có guard chống chạy chồng; log chỉ gồm số liệu tổng hợp theo nguồn và lỗi cố định không stack/secret.
- Response Hackathon (public/admin) có thể kèm `source`, `sourceId` optional đối với record đồng bộ; POST/PATCH không nhận hai field này (400 unknown field) và PATCH giữ nguyên giá trị hiện có. Form Admin vẫn sửa được các field nghiệp vụ; lần sync sau sẽ cập nhật lại field nguồn.

Ví dụ response list theo hợp đồng phân trang chi tiết trang 7 (trang 4 chỉ minh họa envelope):

```json
{"data":{"items":[],"total":0,"page":1,"limit":12}}
```

`page:1` đã được xác nhận là default trong Phase 3; trước đó chỉ là ví dụ PDF. Phần minh họa `{data:[...]}` ở trang 4 không thay shape phân trang cụ thể.

## Team - TV3 (trang 8)

Chốt Phase 4 ngày 2026-12-15: name trim 1–100; body/query lạ 400. ID sai 400; không tồn tại/không thuộc đội 404 (Admin cũng vậy); Member thiếu quyền thao tác 403. GET list trả mảng, sort createdAt giảm rồi _id giảm. Team record giữ `_id,name,hackathonId,leaderId,memberIds,createdAt,updatedAt`, thêm `hackathon` summary `{_id,title,archived,registrationDeadline,startDate,endDate?,registrationUrl}` và `members` `{_id,name,avatarColor?,email?}` (privacy contract PROFILE D bên dưới); không `__v`. Không thêm endpoint detail Hackathon archived; summary đủ cho Team. Q06–Q08 của Registration giữ đến Phase 5.

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| POST | /teams | Login + onboarding | {name,hackathonId,visibility?} | 201 team; đã lưu/đăng ký H; visibility private mặc định; leaderId=req.user, memberIds=[Leader] |
| GET | /teams | Login | Không | 200 đội của mình kèm Hackathon tóm tắt |
| GET | /teams/:id | Member/Leader | Không | 200 đội, thành viên {_id,name,avatarColor?,email?} |
| GET | /hackathons/:id/public-teams | Public, optional Bearer | Không | 200 public summaries; ID sai400, missing/archived404; lỗi nội bộ500 đã ẩn chi tiết |
| PATCH | /teams/:id/visibility | Leader | {visibility: private hoặc public} | 200 team |
| POST | /teams/join | Login + onboarding | {inviteCode} | 200 team; private invite hợp lệ; expired410 |
| POST | /teams/:id/join-requests | Login + onboarding | {message?} tối đa500 | 201 request; đội public, chưa có đội trong H; duplicate409 |
| GET | /teams/:id/join-requests | Leader | Không | 200 requests với user summary theo privacy |
| POST | /teams/:id/join-requests/:requestId/review | Leader | {decision: approve hoặc reject} | 200 request; pending, team-bound; approval transactional |
| GET | /teams/:id/invite-code | Leader | Không | 200 {hasActiveCode,expiresAt}; không trả raw code/hash |
| POST | /teams/:id/invite-code | Leader | {} | 200 {inviteCode,expiresAt}; private team; TTL10 phút |
| DELETE | /teams/:id/invite-code | Leader | Không | 200 null |
| POST | /teams/:id/leave | Member, không phải Leader | {reassignTo?} | 200 null |
| DELETE | /teams/:id/members/:userId | Leader | {reassignTo?} hoặc không body | 200 null |
| DELETE | /teams/:id | Leader | Không hoặc {} | 200 null |

Hợp đồng hiện hành MR1 (2026-12-23), tích hợp MAIN `d168905`: `POST /teams/:id/members` theo email đã bỏ; tham gia qua invite hoặc request như bảng trên. Các route riêng tư đều authenticate + onboarding, Leader cũng phải là member; Admin không bypass teamAccess. Team record có visibility private/public; không trả invite hash/expiry nội bộ trong Team DTO. Kiểm tra Hackathon còn hiển thị khi tạo, caller đã lưu/đăng ký; một đội/người/cuộc thi được unique index bảo vệ. Không xóa Leader; Leader rời đội trả409. Leave/remove bàn giao Task chưa done cho reassignTo là thành viên còn lại, mặc định Leader; target sai400. Task bàn giao về todo và reset review; Task done giữ review, assigneeId=null, formerAssigneeLabel='someone we used to know'. Xóa đội xóa cả Task/TeamJoinRequest của đội; không xóa User/Registration/Hackathon. Mọi mutation dùng Team transaction touch/retry/recheck, lỗi rollback. PATCH đội chỉ route visibility. Archive acquisition policy vẫn PD04 chưa chốt. [API catalog](../submission/catalogs/API_CATALOG.md) và [CQ2](CQ2_IMPLEMENTATION_AND_CQ3_HANDOFF.md) là snapshot trước MR1.

## Task - TV3 (trang 9)

Chốt Phase 4: title trim 1–200; description tùy chọn mặc định rỗng, tối đa 10000; assigneeId/dueDate bắt buộc, dueDate ISO 8601 có timezone và ngày tồn tại, cho phép quá khứ; status mặc định todo. PATCH không rỗng, whitelist đúng trường bảng; không nhận teamId. GET mảng sort createdAt tăng rồi _id tăng. Record giữ ID gốc, timestamps, không __v. DELETE tài nguyên không còn 404. Progress làm tròn số nguyên ở UI, 0% khi rỗng; overdue khi chưa done và dueDate < now.

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| GET | /teams/:id/tasks | Member/Leader | Không | 200 danh sách Task đội |
| POST | /teams/:id/tasks | Leader | {title,description,assigneeId,dueDate,status} | 201 task |
| PATCH | /teams/:id/tasks/:taskId | Leader | title/description/assigneeId/dueDate | 200 task |
| PATCH | /teams/:id/tasks/:taskId/status | Assignee hiện tại | {status} | 200 task |
| POST | /teams/:id/tasks/:taskId/review | Leader hiện tại | {decision,comment} | 200 task |
| POST | /teams/:id/tasks/:taskId/reopen | Leader hiện tại | {} | 200 task |
| DELETE | /teams/:id/tasks/:taskId | Leader | Không | 200 null |

### MT1 Task workflow (2026-12-20)

teamId lấy từ URL, mọi taskId lọc đồng thời teamId và membership hiện tại. Admin không bypass. Mutations giữ Team transaction touch/retry và kiểm quyền trong transaction. Task schema không đổi, status todo/in_progress/in_review/done, active assignee phải thuộc đội.

| Hành động | Transition / quyền |
| --- | --- |
| Create | Leader, thiếu status hoặc todo, status khác400 |
| General edit | Leader, chỉ title/description/assigneeId/dueDate, status trong body400 |
| Status | Chỉ assignee, todo→in_progress hoặc in_progress→in_review, transition khác409 |
| Approve | Leader, chỉ in_review→done |
| Reject | Leader, chỉ in_review→in_progress, giữ assignee/nội dung/deadline |
| Reassign khác người | Leader qua general edit, task chưa done, về todo và xóa toàn bộ review metadata |
| Reassign cùng người | Giữ workflow/metadata |
| Reopen | Leader, done→in_progress, assignee hiện tại hoặc Leader nếu người cũ đã rời đội, reset review metadata |

Leader self-assigned thực hiện cả assignee actions và self-review, vẫn submit/comment đầy đủ. Review chỉ nhận decision approve/reject và comment trim1–2000. Review sai trạng thái409, sai quyền403, invalid input400, scoped missing404. Mọi lỗi trong transaction rollback cả Task lẫn Team touch.

Submit ghi submittedAt mới, giữ reviewedAt/lastReviewDecision/reviewComment của lần trước, UI phải ghi rõ lần duyệt trước. Approve ghi done/approved/reviewedAt/comment và giữ submittedAt. Reject ghi in_progress/rejected/reviewedAt/comment, submittedAt=null. Create dùng defaults null/null/null/chuỗi rỗng. Reassign khác người xóa bốn metadata fields, status=todo. Edit nội dung/deadline hoặc cùng assignee giữ metadata.

Reassign khác người trên done trả409 yêu cầu reopen. General edit/status không thể reopen. POST `/api/teams/:id/tasks/:taskId/reopen` đã được người dùng duyệt trong MT1, body bắt buộc `{}`, chỉ current Leader, chỉ done→in_progress. MR1 giữ assignee còn current member; nếu null/đã rời đội thì giao Leader và xóa formerAssigneeLabel. Reset cả bốn review metadata trong Team transaction. Guest401, nonmember/scoped missing404, non-Leader403, body sai hoặc thiếu deadline legacy400, trạng thái không phải done409. Response200 `{data:task}`. Request lặp sau thành công trả409, không reset lại công việc đang thực hiện. FEATURE requireDeadline vẫn áp dụng update/status/review/reopen; sửa Task done có assignee null được phép khi không gửi đổi assignee.

Legacy records tiếp tục đọc nguyên trạng, không backfill done hay tạo review giả. Rejected todo cũ vẫn hiển thị feedback, nhận việc rồi gửi duyệt theo workflow. Done cũ có thể sửa nội dung, không chuyển trạng thái/giao khác người qua edit. Existing clients phải bỏ status khỏi general edit. Runtime/DB/concurrency và regression đang pending MT Final.

CAL1 (2026-12-20): Team Hackathon summary bổ sung optional endDate từ existing batch query, gồm archived trong current membership scope. Thiếu/null thì bỏ mốc kết thúc. Không đổi Registration DTO, schema/index, query count, quyền hoặc Hackathon Detail/archive policy.

## Personal Tasks — MT2 (2026-12-20)

`GET /api/my-tasks` dùng authenticate rồi onboarding, Cache-Control no-store trước guards. Current User lấy từ req.user, scope luôn assigneeId=currentUser AND teamId thuộc current memberships. Admin cùng rule. Không nhận userId/assigneeId, query lạ/duplicate/array/object trả400. Team filter ngoài membership trả empty200, không tiết lộ đội có tồn tại. Archived Hackathon tiếp tục có context trong workspace, missing Hackathon trả null.

| Query | Contract thực thi |
| --- | --- |
| q | Optional string, raw tối đa200 ký tự, trim, empty bỏ lọc. Literal case-insensitive substring task title/team name/hackathon title, escaped regex, không fuzzy/accent folding |
| status | Optional todo/in_progress/in_review/done |
| teamId | Optional ObjectId string, chuẩn hóa lowercase, giao với membership scope |
| overdue | Legacy optional true/false, true là alias overdue, false bỏ lọc. Không kết hợp với deadline |
| deadline | Optional overdue/due_soon. Omit là tất cả thời hạn |
| dueFrom | Optional ISO timestamp có timezone, inclusive dueDate>=dueFrom |
| dueTo | Optional ISO timestamp có timezone, exclusive dueDate<dueTo |
| sort | priority mặc định (MT5), due_asc, due_desc, updated_desc. _id tăng tie-break mọi sort |
| page | Positive safe integer, mặc định1, offset (page−1)×limit phải safe integer |
| limit | Integer1–50, mặc định20 |

Date bounds có thể truyền riêng hoặc cả hai, khi có cả hai bắt buộc dueFrom<dueTo sau normalize instant UTC. Validate lịch/date parse như validator hiện hữu. Không áp range span cap. Calendar range tiếp tục `[dueFrom,dueTo)` với valid Date, không đổi stored dates. Khi kết hợp deadline overdue/due_soon với range, áp giao cả hai điều kiện, không âm thầm bỏ filter. `deadline` cùng `overdue` kể cả false trả400, `deadline=none` trả400 (lựa chọn đã bỏ theo FR-02 ngày 2026-12-23). Status done kết hợp overdue/due_soon trả empty200 theo giao filters.

MT5 dùng một reference timestamp `asOf` trong mỗi request. Overdue là status!=done và dueDate<asOf. Due Soon là status!=done và asOf<=dueDate<=asOf+72 giờ thực tế, inclusive cả hai biên. In_review còn active. Done không bao giờ thuộc hai nhóm này. Legacy dueDate null/missing vẫn được liệt kê an toàn trong tất cả thời hạn; không có filter none. Schema giữ required dueDate; PATCH dữ liệu Task cũ cần bổ sung deadline, không tự backfill hoặc migration. Malformed non-null legacy date không gọi là no deadline, bị loại khỏi date-range/overdue/due-soon, cần kiểm dữ liệu thật ở Final.

Sort priority xếp active overdue date tăng, active có deadline chưa qua date tăng, active không có valid deadline, rồi done. Hai nhóm sau dùng updatedAt giảm. due_asc/due_desc xếp valid deadlines tăng/giảm, null/missing/malformed date cuối. updated_desc xếp updatedAt giảm. Mọi mode có _id tăng tie-break, filter/sort trước skip/limit. Computed aggregation sort keys bị loại bởi projection, không thành fields trong DTO/schema. Legacy malformed date dùng nhóm sau valid date khi sort, không suy ra một dueDate giả.

Response200 `{data:{items,total,page,limit,summary,teams,asOf}}`.

- items mỗi Task có allowlist `_id,teamId,assigneeId,title,description,status,dueDate,submittedAt,reviewedAt,lastReviewDecision,reviewComment,createdAt,updatedAt` nếu tồn tại, thêm `team:{_id,name,hackathon:{_id,title,archived}|null}`. IDs JSON string, dates ISO UTC, nullable metadata giữ dữ liệu gốc, thiếu field legacy được omit, không dựng review giả. Không trả members/email/profile/security/invite/__v.
- total đếm filtered results trước pagination. page/limit echo query, page quá cuối trả items=[] với total đúng, frontend tự chuyển về last page hợp lệ khi refresh/mutation làm giảm total.
- summary `{total,todo,in_progress,in_review,done,completionRate}` trên toàn scope assigned/current memberships trước mọi filter/range/page. completionRate Math.round(done/total×100), total0→0. Unknown legacy status vẫn góp total, không tạo count trạng thái giả.
- teams là toàn bộ current-team options `{_id,name}`, sort name rồi _id tăng, độc lập page/filter. asOf là một instant UTC cho response và overdue evaluation.

Query strategy là một current Team read với projection nhỏ, một batch Hackathon read theo IDs nếu có đội, một Task aggregation scoped với ba facet summary/filtered total/paginated items. Không Team Task fan-out hoặc N+1 context reads, không tải toàn tập tasks về frontend. Các reads dùng current data tại từng query, không hứa snapshot transaction xuyên Team/Hackathon/Task hay xuyên nhiều trang.

Errors dùng `{message}`. Guest401, incomplete onboarding403 với existing ONBOARDING_REQUIRED code, invalid query400, unexpected server error500 được sanitize. No-store cho cả response guards/query errors. Route độc lập /api/my-tasks, không nhận query Team router hoặc thay mutation contract MT1.

Calendar consumer tương lai truyền dueFrom/dueTo cho `[from,to)`, sort cố định và lấy đủ tất cả pages theo total/limit, xử lý retry/error và rescan khi dataset đổi. Một trang20/50 records chưa đại diện đủ range. Không silently truncate, không tạo Calendar collection/deadline copy. Stable tie-break bảo đảm deterministic ở dataset không đổi, chưa là snapshot hay cursor consistency khi dữ liệu đồng thời đổi.

Frontend MyTasks giữ Task actions/shared pagination20/server summary. FR-01 ngày 2026-12-23 bỏ Board link khỏi card/dialog; route board tương thích vẫn tồn tại. MT5 toolbar dùng q/status/teamId/deadline/sort, default priority, không gửi overdue song song deadline. Search raw input riêng effective trimmed query debounce300ms, chỉ effective-query đổi mới reset page1. Clear/reset hủy pending timer và clear effective query ngay, không để keyword cũ trở lại. Status/team/deadline/sort changes reset page1 và giữ các filters khác. Reset giữ status, clear search/team/deadline và sort về priority. Card/dialog phân loại dùng response asOf, không dựa local clock, không polling. Indicators là snapshot ở lần fetch, có thể cũ theo thời gian tới refresh, chưa realtime deadline sync. Status thay đổi qua URL vẫn reset page scope. Page entry/session/filter/page/retry/refresh và mutation success phát sinh fetch. Mutation dùng endpoint MT1, optional AbortSignal additive tại teamsApi.status giữ existing callers. Không thêm read hook song song không có consumer.

Private workspace remount theo user+session generation. Reads kiểm AbortController + token + AuthContext sessionId + request sequence/latest query key. Mutations kiểm session/token trong success/catch/finally, ref khóa duplicate và abort khi unmount. Mutation success invalidate in-flight reads rồi fetch authoritative items/summary/pagination một lượt, chỉ thêm request khi cần chuyển page hết hiệu lực. Giữ Axios stale401 protection hiện hữu.

Initial loading/failure/loaded-empty/no-match được phân biệt. Refresh giữ dữ liệu lần trước với loading/stale/error rõ, khóa actions trên dữ liệu cũ đến khi fetch thành công. Lỗi mutation riêng khỏi lỗi fetch. Session mới reset mọi private state. Query/API validation, DB integration/concurrency/session deferred responses/UI/build/startup/request count/payload và regressions MT1 đều PENDING MT Final.

## Registration và Dashboard - TV4 (trang 10)

| Method | Path | Quyền | Body | Thành công: data |
| --- | --- | --- | --- | --- |
| POST | /registrations | Login | {hackathonId} | 201 registration; userId=req.user, status=saved |
| GET | /registrations | Login | Không | 200 danh sách của mình kèm Hackathon tóm tắt, cả archived |
| PATCH | /registrations/:id | Chủ sở hữu | {status} | 200 registration |
| DELETE | /registrations/:id | Chủ sở hữu | Không | 200 null |
| GET | /dashboard | Login | Không | 200 {savedCount,registeredCount,assignedCount,doneCount,upcomingDeadlines,recentTasks} |

Chỉ lưu Hackathon chưa archived, trùng 409; status saved/registered. Không nhận userId từ body, không đọc/sửa registration người khác.

Dashboard chỉ từ registration của mình và Task được giao thuộc đội hiện tại mà mình là thành viên:

- savedCount: tổng registration đã lưu (mọi status).
- registeredCount: số registration status=registered.
- assignedCount: tổng Task được giao trong phạm vi trên; doneCount: số trong đó đã done.
- upcomingDeadlines: hạn đăng ký >= now của cuộc thi đã lưu chưa registered, không archived; và deadline Task chưa done, gồm Task quá hạn theo xác nhận người dùng ngày 2026-12-15 (Q10). Sắp tăng dần, tối đa 5.
- recentTasks: tối đa 5 Task được giao, updatedAt giảm dần.

Chốt kỹ thuật Phase 5 ngày 2026-12-15 theo ủy quyền người dùng (Q06–Q08):

- Registration trả `_id,userId,hackathonId,status,createdAt,updatedAt,hackathon`; không `__v`. `hackathon` summary `{_id,title,archived,registrationDeadline,startDate,registrationUrl}` giống Team; null nếu reference bị mất. Summary đủ giữ dữ liệu cũ qua GET /registrations, không thêm endpoint archived detail/restore. Archived vẫn đổi status/bỏ lưu được; cuộc thi hết hạn chưa archived vẫn được lưu. Status tự khai báo, không đăng ký tự động bên ngoài.
- List trả mảng, sort createdAt giảm rồi _id giảm. Chỉ nhận đúng body trong bảng; field/query lạ, thiếu field, sai enum/ID trả 400. ID hợp lệ không tồn tại/không sở hữu trả 404 kể cả Admin; DELETE lặp lại 404. Trùng `(userId,hackathonId)` trả 409 bằng unique index, kể cả request đồng thời.
- Deadline Hackathon `{type:'hackathon',_id,title,dueDate}` với `_id` cuộc thi; Task `{type:'task',_id,title,dueDate,teamId}`. Sort dueDate tăng, tie type tăng rồi _id tăng; lấy 5 sau khi gộp.
- recentTasks `{_id,teamId,title,status,dueDate,updatedAt,team:{_id,name}}`; sort updatedAt giảm, tie _id tăng; tối đa 5. Không trả mô tả, thành viên hay email đội. Count và cả hai danh sách chỉ gồm Task assignee hiện tại trong đội có user ở memberIds; Admin không bypass. Không nhận query cho Dashboard; trả Cache-Control no-store.
- UI giữ `/my-hackathons`, `/dashboard`; nút Lưu ở list/detail, link ngoài HTTP(S) từ Hackathon đã validate và dùng target=_blank/rel=noopener noreferrer. Thời gian hiển thị địa phương.

## Schedule — lịch cuộc thi đã theo dõi (2026-12-19)

Yêu cầu người dùng ngày 2026-12-19: người dùng đã đăng nhập thấy các cuộc thi mình đang theo dõi trên lịch. Endpoint mới, không đổi schema/DB, endpoint hay DTO hiện có.

| Method | Path | Quyền | Body/Query | Thành công: data |
| --- | --- | --- | --- | --- |
| GET | /schedule | Login + onboarding hoàn tất | Không | 200 mảng `{registrationId,status,hackathon}` |

- Chỉ đọc Registration có `userId=req.user._id`; Admin không bypass. Bỏ qua bản ghi có Hackathon tham chiếu bị mất; gồm cả Hackathon `archived`.
- `hackathon` là allowlist `{_id,title,archived,registrationDeadline,startDate,endDate,registrationUrl}`; `endDate` null nếu không có. Không trả description, organizer, member hay dữ liệu User khác.
- Sort `hackathon.startDate` tăng dần, tie `hackathon._id` tăng dần. `Cache-Control: no-store` cho mọi response của router. Query hoặc body bị từ chối 400 `{message:"Request không hợp lệ."}`; thiếu/sai/hết hạn token 401; chưa onboarding 403 `ONBOARDING_REQUIRED`; lỗi nội bộ 500 theo middleware chung.
- Frontend route `/schedule` nằm trong ProtectedRoute + OnboardingGuard, nav “Lịch”. Lịch tháng bắt đầu Thứ 2 hiển thị ba mốc `registrationDeadline` (Hạn đăng ký), `startDate` (Bắt đầu), `endDate` (Kết thúc, nếu có) theo giờ địa phương; có chuyển tháng/Hôm nay và danh sách sự kiện trong tháng. Hackathon archived có nhãn “Đã lưu trữ” và không link tới detail công khai (detail archived trả 404).

## Ma trận quyền

| Thao tác | Guest | User đã login | Admin | Leader của đội | Member của đội |
| --- | --- | --- | --- | --- | --- |
| Xem Hackathon public | Có | Có | Có | Có | Có |
| Ghi/list admin Hackathon | Không | Không | Có | Chỉ khi role admin | Chỉ khi role admin |
| Profile/registration/dashboard/schedule | Không | Chỉ của mình | Chỉ của mình | Chỉ của mình | Chỉ của mình |
| Tạo đội | Không | Có, đủ điều kiện | Có, cùng điều kiện | Có, cùng điều kiện | Có, cùng điều kiện |
| Xem đội/Task | Không | Phải thuộc đội | Phải thuộc đội | Có | Có |
| Thêm/xóa thành viên | Không | Phải là Leader | Phải là Leader | Có, đủ điều kiện | Không |
| Tạo/sửa/xóa Task | Không | Phải là Leader | Phải là Leader | Có | Không |
| Đổi status Task | Không | Theo quan hệ đội | Theo quan hệ đội | Mọi Task đội | Chỉ Task được giao |

Leader/Member là quyền trong từng đội, không phải giá trị của users.role. Người ngoài đội không đọc/sửa được kể cả Admin.

## Kiểm thử hợp đồng ở Phase sau

Kiểm tra status/envelope, ID/ngày, input sai/whitelist, missing/expired token, User gọi admin 403, ownership/membership/cross-team taskId, duplicate 409 và không lộ passwordHash. GET health ngoại lệ. Kế hoạch chi tiết và gate T01-T08 tại IMPLEMENTATION_PLAN. Phase 0 chỉ kiểm tra tài liệu, không gọi API giả để báo thành công.

## AUTH Phase B — hợp đồng recovery (2026-12-17)

AUTH-Q02 đã được phê duyệt; AUTH06 đang triển khai, kiểm thử đầy đủ hoãn AUTH Final.
POST `/api/auth/forgot-password` nhận whitelist `{email}`, 200 `{data:{message:"Nếu email đã được đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu."}}` cho mọi email hợp lệ. POST `/api/auth/reset-password` nhận `{token,password}`, 200 `{data:null}`, không cấp JWT; token sai/hết hạn/đã dùng trả 400 chung. Input sai/field lạ 400; recovery chưa bật/thiếu cấu hình 503 chung trước lookup tài khoản; rate nguồn 429 + Retry-After. Thất bại gửi email riêng lẻ vẫn phản hồi forgot chung, chỉ ghi cảnh báo cố định không payload.
Token random 32 byte/hex, lưu SHA-256, hạn 15 phút, single-use, cấp lại vô hiệu link cũ. Reset nguyên tử đổi hash/tăng authVersion/unset token, không đổi password trước xác minh. JWT mới có authVersion; legacy thiếu claim chỉ hợp lệ nếu DB version=0. Logout client không thu hồi JWT; reset thu hồi mọi JWT cũ.
Recovery bảo vệ ngay B: forgot 5/15 phút/socket IP và 3/giờ/email, cooldown 60s/email; reset 10/15 phút/socket IP. Email quota/cooldown áp dụng cả tài khoản không tồn tại và trả 200 chung khi bị hạn chế. Store MongoDB HMAC key, TTL chỉ dọn bucket. Chưa tin proxy header: socket IP có thể gộp người dùng Render; xử lý proxy/IP thực tế còn chờ Phase C/AUTH Final.

## AUTH Phase C — hợp đồng AUTH07 được duyệt 2026-12-17

Login 30 request/15 phút/nguồn trả 429 + Retry-After trước bcrypt; 401 chung cho unknown/password sai/đang khóa hoặc trạng thái cạnh tranh không còn hợp lệ. Không trả số lần còn lại/thời điểm khóa. Lần sai thứ 5 khóa mật khẩu 5 phút; request trong khóa không gia hạn, hết hạn bắt đầu chu kỳ mới, success/reset xóa counter/lock. JWT đang hợp lệ không bị thu hồi do lock; reset vẫn tăng authVersion. Recovery giữ contract B và độc lập khóa login. Cảnh báo một lần khi transition lock, cooldown 30 phút, link forgot không token; gửi lỗi/thiếu email không rollback khóa hoặc retry. Cấu hình bảo vệ bắt buộc HMAC secret riêng ≥32 byte, không phụ thuộc Brevo; thiếu cấu hình từ chối startup, lỗi limiter trả 503 không bypass. Proxy false mặc định, socket peer bảo thủ; production IP verification chưa chạy.

## ADJ01–ADJ04 — chính sách hiện hành 2026-12-17

Thay các quy tắc trước xung đột: login 401 `{code,message}` với INVALID_CREDENTIALS → “Email hoặc mật khẩu không chính xác.” (unknown cũng vậy); ACCOUNT_LOCKED_RECOVERY_ACCEPTED → “Tài khoản đã bị khóa tạm thời. Vui lòng kiểm tra email để đặt lại mật khẩu.” chỉ sau provider accepted; ACCOUNT_LOCKED → “Tài khoản đã bị khóa tạm thời. Vui lòng thử lại sau hoặc sử dụng chức năng Quên mật khẩu.” khi không có bằng chứng accepted cho đợt khóa hiện tại. 429/Retry-After không đổi. Phân biệt locked/unknown là thay đổi chính sách do người dùng yêu cầu, tăng rủi ro Account Enumeration; không trả counter/thời điểm khóa.

Create/reset/seed-admin password: 8–72 byte Printable ASCII không khoảng trắng (`!` đến `~`), có chữ ASCII, số và ký tự đặc biệt; không trim/normalize. Login giữ policy cũ ≥8 Unicode code point/≤72 byte, không hồi tố. Confirm chỉ frontend và khớp chính xác. Reset invalid link điều hướng qua Login→Forgot, không còn link “Yêu cầu liên kết mới”.

Lần sai thứ 5: khóa5phút và dùng recovery service/template chung thay alert cũ; quota email3/giờ/cooldown60s/alert cooldown30phút vẫn áp dụng. Chỉ lock transition thắng CAS được attempt; active lock không gửi lại. Automatic không thay link hiện còn hiệu lực. Provider lỗi không gỡ khóa; token cũ được restore có điều kiện hash/version để không ghi đè reset/token mới. Provider accepted không cam kết delivery. Forgot API generic giữ nguyên, không có flow thứ hai.


## PROFILE A — Own Profile API (2026-12-17)

Các giới hạn theo thời điểm A/C bên dưới được mở rộng bởi PROFILE D ở cuối tài liệu.

Đã triển khai, chưa kiểm chứng DB/E2E (hoãn Final). Prefix /api; Bearer authenticate hiện hữu; owner từ req.user._id, không userId từ client. GET/PATCH /profile/me, Cache-Control:no-store kể cả lỗi route. Không public Profile hoặc avatar upload/download/delete API.

| Method | URL | Body | Success |
| --- | --- | --- | --- |
| GET | /profile/me | Không body/query | 200 {data:OwnerDTO} |
| PATCH | /profile/me | {revision,name?,profile?:{avatarColor?,headline?,bio?,organization?,major?,location?,preferredRole?,experienceLevel?,skills?,socialLinks?:{github?,linkedin?,portfolio?,facebook?}}} | 200 {data:OwnerDTO}, revision tăng1 |

OwnerDTO = {_id,name,email,role,profile,privacy,createdAt,updatedAt,revision}. Profile luôn normalize đầy đủ fields A theo DATABASE; legacy empty/default indigo; privacy fallback team_members/false. Timestamps ISO UTC, ID string. Explicit projection và serializer không security fields, authVersion/hash/reset/login lock/metadata. profileRevision chỉ xuất tên revision, integer≥0.

PATCH ít nhất1 field cập nhật; revision bắt buộc safe integer≥0. Thiếu field giữ nguyên, optional string empty để xóa, skills[] xóa/thay toàn mảng; socialLinks patch theo key. Nested empty object không có update bị400. Không nhận null, unknown key, dotted/$ keys, role/email/privacy/authVersion/passwordHash/userId/internal fields (availability đã mở tại PROFILE D). Constraint/enum theo DATABASE và PROFILE plan §8/§11; skills normalized trước giới hạn nhãn, dedupe giữ đầu. URL trim≤2048, HTTPS/no credentials; GitHub/LinkedIn/Facebook chấp nhận tên miền gốc github.com/linkedin.com/facebook.com tương ứng và subdomain (so khớp ranh giới dấu chấm); Portfolio không localhost/subdomain localhost/IP literal/tên miền một nhãn. Không backend fetch URL. Bio plain text, không HTML rendering.

400 input/body/query sai;401 session thiếu/sai/hết hạn;409 stale revision (giữ draft, tải lại rõ ràng);413 JSON vượt100kb;500 lỗi nội bộ theo middleware chung, không stack. Query luôn bị từ chối. Owner bị xóa sau authenticate: GET401; PATCH không match trả409 như contract CAS.

GET/PATCH /auth/me, login/register DTO {_id,name,email,role}, JWT HS256/2h, middleware và policy password giữ nguyên. PATCH /auth/me cũ chỉ {name}, atomic set name+inc profileRevision; không yêu cầu revision. Profile PATCH không đổi JWT/authentication security state. Team/Task/Dashboard API không đổi; email Team chưa filter ở A. Public/privacy editing/statistics/security API thiết kế ở plan chỉ triển khai ở phase sau khi được yêu cầu.


## PROFILE C — Personal Statistics / Own Activity (2026-12-17)

Q05 approved, implementation completed — verification pending. Không thay User schema/Auth/Profile GET-PATCH/Team/Task APIs. DB query accuracy/races và browser acceptance chưa chạy, hoãn PROFILE Final.

### Dashboard additive fields

GET /api/dashboard vẫn login/owner-only, không query; giữ savedCount/registeredCount/assignedCount/doneCount/upcomingDeadlines/recentTasks. Bổ sung teamCount (Team.memberIds chứa owner), ledTeamCount (cùng membership và leaderId=owner, là tập con), completionRate (assignedCount>0 ? round(doneCount/assignedCount*100) :0). savedCount đếm mọi Registration của owner, registeredCount chỉ status=registered; gồm archived Hackathon. Task counts chỉ assigneeId=owner trong Team có owner ở memberIds; doneCount status=done. Không actual participation/chiến thắng/completedAt. Xóa record/reassign/mất membership phản ánh khi tải lại; Admin không bypass.

Đếm bằng countDocuments; Team projection _id/name dùng cho membership và summary, teamCount=độ dài tập này. Registration deadline aggregate lookup Hackathon, Task deadline/recent queries giới hạn5 tại DB. Gộp deadline giữ dueDate tăng/type tăng/_id tăng, lấy5; gồm Task quá hạn chưa done. recentTasks giữ updatedAt giảm/_id tăng và5 mục. DTO deadline/recent không đổi, Cache-Control:no-store. Dashboard UI hiện hữu không đổi. Các reads không là transaction/snapshot bất biến.

### Own Profile Activity

GET /api/profile/me/activity; Bearer JWT bắt buộc, owner từ req.user._id, kể cả admin. Không body. Query allowlist:

| Key | Validation |
| --- | --- |
| kind | Required: registrations / teams / tasks |
| limit | Optional decimal string1–20, default10; không dấu/space/leading zero/array |
| cursor | Optional base64url canonical không padding, ≤512 ký tự; JSON đúng3 keys kind/updatedAt/_id |

Cursor kind khớp category, updatedAt ISO UTC canonical YYYY-MM-DDTHH:mm:ss.sssZ, _id lowercase hex24. Sai shape/type/ID/date, query key lạ/userId/query lặp trả400; không cursor injection. Cursor không cấp quyền. Mỗi page lọc owner/membership lại, sort updatedAt giảm rồi _id giảm; điều kiện tiếp theo updatedAt<cursorTime hoặc cùng thời gian và _id<cursorId; lấy limit+1.

Response200 {data:{items:[],nextCursor:null}}; nextCursor chỉ có khi còn bản ghi, chứa sort key cuối trang hiển thị. DTO:

- Registration: {_id,status,createdAt,updatedAt,hackathon:{_id,title,archived}|null}; userId=owner, status saved/registered hiện tại.
- Team: {_id,name,relationship:leader/member,createdAt,updatedAt,hackathon:{_id,title,archived}|null}; memberIds chứa owner. createdAt là ngày tạo đội, không ngày owner tham gia.
- Task: {_id,title,status,updatedAt,team:{_id,name}|null}; assigneeId=owner và teamId trong đội hiện tại. Không description/deadline/member/email/history/completedAt.

Explicit projection và DTO allowlist; population summary theo batch, không trả toàn User/Team/Task. Parent thiếu trả null; archived vẫn hiện badge, không link public detail archived. Timestamp ISO UTC/ID string; no-store cả response lỗi route;401 thiếu/sai/hết hạn JWT;400 invalid query/body;500 lỗi nội bộ theo handler chung. Owner chỉ xem bản ghi còn tồn tại/đang được giao, không Event Log; records có thể đổi giữa pages, không snapshot guarantee.

Personal Profile thêm tab Hoạt động (Admin UI vẫn2 tab), lazy load category đang mở, Xem thêm/dedupe theo _id/retry không mất danh sách, abort khi đổi category/logout/session. Completion là pure frontend function từ saved Own Profile, không API/counter DB: name10/headline10/bio20/organization10/major5/location5/preferredRole10/experience5/skills15/social10. Không avatar/email/privacy/availability. C không cung cấp public statistics/activity hoặc privacy enforcement toàn hệ thống.


## PROFILE D — Public Profile, Privacy & Collaboration (2026-12-17)

Q04 APPROVED đầy đủ. Tất cả endpoint sau yêu cầu authentication, Cache-Control:no-store, success {data:...}/error {message:...}. Admin không bypass privacy. Quyền lấy từ authenticated user/current Team.memberIds; không nhận viewerId/teamId/role để cấp quyền. FR-04 (2026-12-23) thay thế cơ chế chia sẻ từng trường: default/legacy visibility=team_members; cờ showEmail/showSocialLinks/showActivity cũ còn lưu nhưng không còn điều khiển response.

| Endpoint | Request | Response |
| --- | --- | --- |
| GET /api/users/:userId/profile | ObjectId hex24 hợp lệ; không body/query | 200 PublicDTO; bad ID400; missing/denied cùng404 `{message:"Hồ sơ này không khả dụng hoặc bạn không có quyền xem."}` |
| GET /api/profile/me/preview | Không body/query; chỉ tài khoản đang đăng nhập | PublicDTO với quyền chủ hồ sơ: luôn xem được mọi visibility, gồm email/socialLinks của mình; không nhận viewer/target tùy ý |
| PATCH /api/profile/me/privacy | `{revision,visibility}` (không nhận cờ chia sẻ từng trường) | 200 OwnerDTO đầy đủ với revision mới; stale409 |
| GET/PATCH /api/profile/me | Bổ sung profile.availability | OwnerDTO và PATCH validation/revision như A |

Visibility: guest401 mọi mode; non-teammate (kể cả Admin) chỉ members; teammate hiện tại members/team_members; private chỉ owner. Owner đọc public route ở mọi mode với email/socialLinks của mình, vẫn nhận PublicDTO giới hạn, không phải OwnerDTO. Preview riêng không nhận ID/parameter tùy ý, không impersonation.

PublicDTO: `{_id,name,profile:{avatarColor,headline,bio,organization,major,location,preferredRole,experienceLevel,skills,availability,socialLinks},email?,mutualTeams:[{_id,name}],hasMoreMutualTeams,sharedStatistics?,sharedActivity?}`. Với người xem có quyền: luôn trả socialLinks đã chuẩn hóa; email đăng nhập chỉ trả cho owner, không công khai theo cờ cũ. Owner/preview luôn nhận email/socialLinks của mình. Không role/privacy/revision/completion/account timestamps/saved/registration/security/internal fields. ID string, date ISO UTC. Mutual Teams từ membership cả hai hiện tại, tối đa10 summary/sort _id tăng; hasMoreMutualTeams báo bị cắt, độ dài danh sách không phải tổng. Owner xem chính mình/preview không có mutual teams.

Chỉ khi được xem hồ sơ **và có đội chung thực tế** (không phụ thuộc cờ showActivity cũ): sharedStatistics `{teamCount,assignedCount,doneCount}` tính trên toàn bộ đội chung; sharedActivity tối đa5 Task hiện giao cho target trong các đội đó, sort updatedAt/_id giảm, `{_id,title,status,updatedAt,team:{_id,name}}`. Không description/deadline/registration/global personal stats; updatedAt không là completedAt hay lịch sử sự kiện. Không chung đội thì omit cả hai block. Owner vẫn có endpoint hoạt động/thống kê riêng; preview không tạo quan hệ đội chung giả.

Privacy PATCH bắt buộc revision safe integer>=0, visibility enum members/team_members/private; cờ chia sẻ cũ bị reject400; reject string coercion/null/array/nested/unknown/security/profile/userId/query. Atomic dotted $set privacy + $inc profileRevision, cùng CAS/legacy revision0 của A; không đổi profile/security/authVersion. Hai form dùng saved revision chung, privacy save cập nhật revision của draft editor; 409 giữ draft và yêu cầu reload chủ động.

Team Email Contract áp dụng list/detail/create/visibility/join responses: members summary allowlist `{_id,name,avatarColor?,email?}`. Viewer phải có quyền Team; email chỉ trả cho owner; người khác không nhận email đăng nhập dù cờ showEmail cũ bật. Màu tùy chỉnh chỉ khi được xem profile, nếu thiếu dùng initials/màu mặc định. Không gửi privacy cho frontend tự cấp quyền. Team summaries batch query User/Hackathon một lần/request, không query mỗi member/assignee. Add Member email lookup là hợp đồng lịch sử đã bỏ; membership/leader/Task assignment/IDs giữ nguyên. Task API không populate User, vẫn assigneeId; frontend lấy summary đã lọc từ Team, mutation Task không có email để rò rỉ.

Availability: ''/looking_for_team/available/has_team/unavailable; default và legacy ''. Tự khai báo, không đổi theo membership, không tính completion. Không collection/dependency/env mới. Quyền/privacy đọc lại mỗi request, không authorization cache; dữ liệu đã nhận không thể thu hồi khỏi thiết bị người xem. DB end-to-end/browser verification còn pending theo PROFILE plan §23.

## PROFILE E — Admin Statistics (2026-12-17)

PROFILE-Q07 APPROVED. GET `/api/admin/statistics`: authentication bắt buộc và `requireAdmin` theo User hiện tại trong DB, trước mọi query thống kê. Missing/invalid/revoked JWT401, authenticated User403, Admin200. Không tin role trong JWT/body/header/query để nâng quyền. Không body/query/filter/userId; admin gửi request shape sai400. Cache-Control:no-store cho success/error; response `{data:{userCount,hackathonCount,visibleHackathonCount,archivedHackathonCount,teamCount,registrationRecordCount,taskCount}}`, đúng bảy số nguyên không âm, không thêm User/Email/Profile/security/record metadata.

| Field | Định nghĩa/filter countDocuments |
| --- | --- |
| userCount | Mọi User Document, gồm Admin, `{}` |
| hackathonCount | Mọi Hackathon Document, `{}` |
| visibleHackathonCount | `{archived:false}`, cùng semantics public Hackathon hiện có |
| archivedHackathonCount | `{archived:true}` |
| teamCount | Mọi Team Document, `{}` |
| registrationRecordCount | Mọi Registration Document, mọi status, `{}` |
| taskCount | Mọi Task Document, mọi status, `{}` |

Legacy Hackathon thiếu archived được đếm trong total, không trong hai nhóm boolean; không bảo đảm visible+archived=total nếu có legacy thiếu field. Các số không mang nghĩa online/đang diễn ra/đã kết thúc/đội active/lượt tham gia thật/Task Done. Bảy query chạy song song, không tải collection để đếm, không counter persistence/cache/job/index mới và không transactional snapshot. Empty collections trả0; query failure trả500 `{message:"Lỗi máy chủ."}`, không đổi lỗi thành zeros, không lộ nội bộ DB.

API này chỉ cấp quyền đọc aggregate totals, không cấp quyền xem User Profile/email hoặc Team/Task ngoài policy D/authorization hiện hữu. Auth/JWT/authVersion/Profile revision và các API nghiệp vụ giữ nguyên. Mount router riêng tại `/api/admin/statistics`, không thay middleware của API quản lý Hackathon. UI chỉ fetch khi Admin mở Tổng quan tại `/profile`; Admin có2 tab, Privacy ở Thông tin cá nhân. DB accuracy/race/browser acceptance pending tại PROFILE plan §24; không suy ra release-ready từ unit/HTTP storage mock.


## PROFILE F — Account Security (2026-12-18)

Q06 APPROVED. POST endpoints below use no-store and JSON envelope; reject query/unknown/nested body fields. Protected endpoints authenticate owner from JWT/current User, never body userId/role. Wrong current password400 (not401), missing/revoked JWT401, malformed400, conditional security conflict409, limiter429+Retry-After or unavailable503. Success always `{data:null}`, no auto-login/JWT response.

| Endpoint | Body / auth | Behavior |
| --- | --- | --- |
| /api/auth/change-password | {currentPassword,newPassword}, authenticated | Legacy current validation8 Unicode characters/72bytes +bcrypt; new exactly register/reset policy ASCII !–~8–72bytes/letter/digit/special/no spaces; reject reuse. bcrypt12+CAS passwordHash/authVersion/loginStateVersion; inc versions, failed0/clear lock events, unset reset/pending |
| /api/auth/change-email | {newEmail,currentPassword}, authenticated | Normalize email Auth convention, same400/duplicate409 generic; claim pending after password/quota/cooldown; email unchanged until verify. Brevo verification to new address; accepted request200, provider fail503+conditional rollback; no token response |
| /api/auth/verify-email-change | {token}, no JWT required | Strict lowercase hex64; hash/expiry/email/security binding and single-use CAS, unique email index11000→409. Change email/inc authVersion+loginStateVersion/unset reset+pending, keep lock/failed state; invalid/expired/superseded/consumed/binding mismatch400 generic |
| /api/auth/logout-all | {}, authenticated | CAS authVersion/inc authVersion+loginStateVersion/unset pending; preserve reset token, password/email/lock/failed/profile |

Email pending fields: emailChangePending {newEmail,originalEmail,tokenHash,authVersionAtRequest,requestedAt,expiresAt}; token random32bytes/SHA256 hash only, TTL default15min, single-use, new accepted request supersedes previous. emailChangeRequestedAt independent rolling60s cooldown. Provider failure restores only still-valid previous pending if claimed hash/authVersion/canonical email still match; cannot restore after password/reset/logout/verify/new pending. Retain consumed quotas/cooldown on failures. Optional sparse unique token-hash index, never TTL User. Pending/cooldown excluded from all DTO/serialization. No pending email uniqueness reservation; canonical email unique at commit decides conflicts.

Success verify adds response header `X-Email-Change-User-Id` containing only verified owner's User ID, exposed by CORS; JSON remains null. This permits frontend to clear only the matching unchanged current session (token/generation/owner), preserving another signed-in account; not a client-supplied account hint. No authVersion/security/token/hash returned. Notification to old email only after commit, best-effort with fixed sanitized warning on failure; no rollback/error-as-failed-change, no retry/marker/outbox. Crash after commit can lose notification. No GET consumption or rollback link.

Rates reuse HMAC AuthRateLimit/socket-only source: CP5/15m/user+10/15m/source; CE5/15m/source,3/h/user+3/h/new-email, rolling cooldown60s; verify10/15m/source; logout10/15m/user. CP/logout/source count attempts after auth, CE user/target count validated-password/available-email attempts before claim; CAS/send failure retains quotas. No recovery/login quotas weakened, no trust-proxy change. Independent count limits fixed-window as existing implementation.

Security mutations do not use/increment profileRevision or alter profile/privacy/role/business User-ID relationships. Legacy missing authVersion/loginStateVersion treated0 in CAS. CP/reset clear lock/counter/obsolete accepted marker but retain alert timestamp cooldown. Email verify/logout preserve lock/counter; logout intentionally preserves recovery link. Recovery claim+rollback now also bind canonical email; reset cancels pending email. JWTs from before successful password/email/logout operations fail at next protected request; other browsers are not instantly navigated.

Env only template: EMAIL_CHANGE_ENABLED=false, EMAIL_CHANGE_ORIGIN exact frontend origin, EMAIL_CHANGE_TTL_MINUTES=15 (1–15), shared BREVO_*/EMAIL_FROM_*/EMAIL_TIMEOUT_MS/AUTH_RATE_KEY_SECRET. Independent of PASSWORD_RECOVERY_ENABLED; disabled/invalid mail configuration yields503 for email endpoints, password/logout continue without Brevo. HTTPS production, localhost HTTP dev. No real .env edited/no actual mail sent. Frontend /verify-email-change uses fragment memory+replace/no-referrer/explicit confirmation; credentials/tokens never persisted. Verification gaps and commands in PROFILE plan §25; no DB/E2E/race/delivery acceptance claimed.


## PROFILE G — Required Onboarding (2026-12-18)

G01–G12 approved. PRO09 replaces Completion Score with one-time Required Profile Onboarding. Auth register/login/me responses and OwnerDTO add normalized `onboardingCompleted`: only stored explicit false is incomplete; missing legacy field means true (including hydrated documents/seeded existing Admin). Registration writes false server-side, still returns user+JWT; clients cannot set flag via register/profile/privacy/auth-name PATCH or JWT. No password/JWT/security-policy changes. Public Profile/Team summary do not return onboarding state.

POST `/api/profile/me/complete-onboarding` requires authentication, no-store, no query; strict body `{revision}` safe integer>=0, owner from current authenticated User. Reads persisted profile/privacy, validates current limits/skills/URL/enums plus name/headline/organization/bio/preferredRole/experienceLevel nonempty and>=1 valid skill. No new minimum text lengths. Avatar enum/default valid; major/location/social links/availability optional, privacy defaults valid and sharing never required. Atomic filter `_id + onboardingCompleted:false + profileRevision` (missing revision0) updates only onboardingCompleted=true and increments shared revision. Success `{data:OwnerDTO}` with normalized true; invalid400, stale409, unauthorized401. Completed/legacy retry returns latest OwnerDTO without revalidation or further update, even with old-but-valid revision; concurrent completion winner reread supports idempotent retry. Generic Profile PATCH cannot change flag. No JWT reissue/login required, no security/role/relationships changes.

Protected business endpoints use existing authenticate then requireOnboarding, before business/RBAC handlers. Incomplete account403 `{code:"ONBOARDING_REQUIRED",message:"Vui lòng hoàn thiện hồ sơ trước khi tiếp tục."}`. This stable code is additive to error envelope; never401, so Axios expiry handling does not log out. Guarded: Team/Task nested routes, Registrations, Dashboard, users/:id/profile, profile/me/activity+preview, Admin statistics/admin Hackathon listing+mutations. Public GET Hackathons keep existing guest browsing and do not perform optional JWT checks; saved/team/task interactions remain guarded.

Allowlist while incomplete: auth/me, profile/me GET/PATCH, privacy PATCH, complete-onboarding, existing logout/current session, account security APIs, forgot/reset and email verification. Public/token verification does not receive onboarding guard. Incomplete target Public Profile404 generic regardless visibility. Current join/invite/request endpoints reject incomplete callers403 ONBOARDING_REQUIRED before business handlers; the old Add Member email lookup no longer exists. Legacy completed callers preserve prior business authorization/RBAC/privacy and existing memberships.

Frontend /onboarding authenticated dedicated navbar-free4 steps, server-backed progress; step3 profile then privacy use sequential revisions. Resume from saved required fields; no step index/draft persistence in browser. Completed account leaves onboarding, profile edits never reopen gate. Guest public / and hackathons/:id remain public; incomplete authenticated member redirected to onboarding; protected business routes also guarded. /account/security is auth-only (not onboarding-gated), reuses F forms; User4/Admin2 profile tabs and no Security/Completion tab/card. Privacy radio cards/switches/draft/save/cancel/preview semantics keep D API/matrix intact. Avatar dropdown uses existing AuthContext and current-session logout; no backend Logout API added. Real DB/browser/interactive/race verification pending per PROFILE plan §26.


## Admin — Read-only User Management (2026-12-20)

`GET /api/admin/users`: no-store → authenticate → requireOnboarding → requireAdmin trước query. Admin role lấy từ User hiện tại trong DB; anonymous/invalid/revoked session401, User403. Chỉ đọc, không endpoint ghi và không thay public profile/privacy policy. Email được phê duyệt chỉ cho nghiệp vụ quản trị tài khoản.

Query allowlist: `q` chuỗi không rỗng sau trim, tối đa100 ký tự (tìm literal case-insensitive theo name/email, escape regex); `role=admin|user` tùy chọn; `page` integer dương mặc định1; `limit` integer1–50 mặc định12. Reject query lạ, array/object, request body, offset không safe integer với400. Sort createdAt DESC rồi _id DESC; không filter mặc định theo role, gồm cả Admin/User.

200 `{data:{items:[{_id,name,email,role,createdAt}],total,page,limit}}`; ObjectId string và timestamp ISO UTC theo JSON serialization. DTO explicit allowlist + DB projection, không trả profile/avatarColor hoặc security metadata; Avatar UI dùng initials và màu mặc định. Không passwordHash/tokens/authVersion/login state/pending email/rate records. Lỗi `{message:...}` theo middleware hiện có. Counts/list đọc độc lập, không snapshot; trang vượt cuối trả items rỗng, không tự đổi page. Chưa runtime/DB acceptance; Phase Final kiểm chứng authorization/query/DTO/search/page/sort/privacy.


## Admin Hackathon adjustments C.2 (2026-12-20)

Các điều chỉnh sau thay thế giới hạn chỉ sửa Hackathon chưa archive trong mô tả cũ:

- `GET /api/admin/hackathons` thêm optional query `archived=true|false`; không truyền = tất cả. Chỉ Admin endpoint nhận query này; public `/api/hackathons` vẫn archived=false và reject archived query. Filter được áp dụng trước count/skip/limit; q/title vẫn literal case-insensitive contains, topic/format/openOnly vẫn filter cũ, sort startDate/_id giữ nguyên. Giá trị/type/query không hợp lệ400 theo validator hiện có.
- `PATCH /api/hackathons/:id` cho Admin sửa cả archived=true; input whitelist cũ, không cho body.archived. Không thay archive state, dates được validate như cũ. Không tìm thấy404, ID sai400; authentication/onboarding/Admin middleware giữ nguyên.
- `POST /api/hackathons/:id/restore`: authenticate → onboarding → requireAdmin; không body/query. ID invalid400, missing404, non-admin403/missing-or-invalid-session401. Atomic set archived=false trên cùng document, lặp lại200 an toàn khi đã restored; thành công200 `{data:null}`. Không đổi deadline/dates/Registration/Team/Task, không tạo document, không hard delete. Mongoose timestamp updatedAt có thể cập nhật như update hiện tại.

Không mở rộng searchable fields hoặc quyền dữ liệu. Chưa kiểm runtime/DB; Phase Final cần kiểm concurrent edit/archive/restore, visibility/discovery và liên kết dữ liệu.


### Search consistency C.3 (2026-12-20)

Thay thế mô tả topic exact-match trước đây: `q` (title) và `topic` của Hackathon public/Admin dùng literal case-insensitive substring regex, escape metacharacters, filter trước pagination/count. Giữ tên query, giới hạn q200/topic100, sorting, quyền và filters enum hiện tại. q/topic rỗng hoặc chỉ khoảng trắng không giới hạn kết quả (vẫn validate type/length). Admin users q name/email cũng nhận empty/whitespace như không search, max100/type validation giữ nguyên. Role/status/format/ID/auth email vẫn exact; member-email lookup là lịch sử đã bỏ theo Team contract hiện hành. Runtime verification và test expectations cũ về exact topic/empty query cần cập nhật tại Final.
