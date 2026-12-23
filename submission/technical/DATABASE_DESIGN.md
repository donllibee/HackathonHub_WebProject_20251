# Database Design

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

## Document model và cardinality

7 models tương ứng7 collection names suy theo Mongoose default pluralization: users/hackathons/registrations/teams/teamjoinrequests/tasks/authratelimits. Chưa kết nối DB để xác nhận collections/indexes. [SP1 Data Model Catalog](../catalogs/DATA_MODEL_CATALOG.md) giữ danh mục; [Data Dictionary](DATA_DICTIONARY.md) ghi fields/types/required/default/constraints. [Conceptual model](../diagrams/data-model/01-conceptual.mmd) là domain; [Document relationships](../diagrams/data-model/02-documents.mmd) phân rõ7 collections và embeds, không SQL ERD/FK/cascade.

User1:NRegistration và Hackathon1:NRegistration; H1:NTeam; User N:MTeam qua memberIds, uniqueness theo(H,member) chặn hơn1Team/H; Team.leaderId→1User; Team1:NTask, Task.assigneeId→1User; Team/User1:NJoinRequest, reviewer optionalUser. AuthRateLimit _idString độc lập, không user FK. Embedded User.profile/socialLinks/privacy/emailChangePending `_id:false`, không collections riêng. All domain timestamps; quota không timestamps; Date lưu UTC, API ISO, browser local grouping.

## Constraints và indexes

User.email unique và pending.tokenHash sparseunique; H(source,sourceId) sparseunique; R(userId,H) unique; Team(H,memberIds) uniquemultikey,(H,visibility) read index,inviteHash partialunique string; JoinRequest teamId/userId single indexes + (teamId,userId) pending-only partialunique; Task.teamId index; AuthRateLimit.expiresAt TTL0. _id index mặc định. TTL quota cleanup eventual, không deadline exact deletion; reset/email expiry embedded được query >now, không TTL xóa User. Mọi index trên là **source declaration**, chưa live verified.

Referential integrity do controllers/helpers: validate ObjectId, H.exists trước save/createTeam, assignee membership, taskId+teamId scope. Missing H: Schedule drops, Registration summary null, Team summary null. Không tự xóa orphan refs. Archive flag giữ relations; Team/Task tiếp tục làm việc, join/archive boundary AUD-06 chưa quyết định. Unique index+transaction/CAS giảm race nhưng không tuyên bố invariant live nếu index chưa ready.

Migration [registration status](../../backend/scripts/migrate-registration-status.js) raw preparing→saved, dry-run mặc định/apply confirmdatabase; không chạy SP2, actual apply UNKNOWN. Seed scripts không migration; không auto-run migration/startup cleanup. profileRevision/authVersion là app CAS; __v Team touch không global optimistic locking, H có versionKeyfalse.

## Query design

| Query | Filter/scope | Sort/page/projection/aggregation | Index dự kiến / limitation |
| --- | --- | --- | --- |
| Discovery | archivedfalse + escaped title/topic + format + deadline>=now | startDateASC/_idASC, skip/limit≤50; find/count song song | Không assume title regex dùng index hiệu quả; count/items không snapshot |
| Saved | userId caller, createdAtDESC/_idDESC | R.toJSON + mỗiR findByIdH projection | N+1 H lookup AUD-07; dangling H=null; archived vẫn summary |
| Team | memberIds caller; shared-team $all; public byH+visibility | sort createdAtDESC/_idDESC; users/H batch $in projection | Declared multikey unique có scope H trước member; chưa explain/index measurement |
| MyTasks | assignee caller + membership teamIds trước facet; filters phía trong | summary status group trước filter; total/items sau filter; computed sort,skip/limit,project safe fields | Facet request không cross-page snapshot; no dedicated assignee/dueDate composite index declared |
| Calendar | Schedule Rowner + batchH, Teamlist, all MyTasks dueFrom inclusive/dueTo exclusive | H/task dedupe ở FE; startDate sort Schedule nhưng render deadline sort FE | No Event query/model; one rescan không ngăn same-count races |
| Admin stats | countDocuments U/H/visible/archived/Team/R/Task | 7 counts parallel | Không transaction snapshot counts, registrationRecordCount không official participation |
| Profile stats | Rowner; Team member/led; Task assignee+team scope | R aggregate lookup H nonarchived+future; Task dueASC/recentDESC limits; merge deadlines≤5 | upcomingDeadlines Task không chỉ future; không đồng nhất Dashboard stats với Calendar |

Index usage là dự kiến theo query shape, không explain/benchmark. API $facet/counts/projections được đối chiếu source nhưng data accuracy/race/performance chưa đo. Sources: [models](../../backend/src/models/), [personalTasks](../../backend/src/controllers/personalTasks.controller.js), [Schedule](../../backend/src/controllers/schedule.controller.js), [Dashboard](../../backend/src/controllers/dashboard.controller.js), [Registration](../../backend/src/controllers/registration.controller.js). Actual DB/indexes/races/migration evidence chuyển SP3 khi được phép.
