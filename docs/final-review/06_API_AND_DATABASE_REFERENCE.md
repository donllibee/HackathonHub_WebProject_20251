# 06 — API và database reference

Inventory từ route declarations tại HEAD audit; không từ tên màn hình. Prefix `/api`; tổng **54 route-method operations kể cả health**. Success `{data:...}`, error `{message:...}` (login có code); health ngoại lệ. GET200; create account/H/Team/Task/Registration/JoinRequest201; mutation khác200, delete200 `{data:null}`. Lỗi400 validation,401 authentication,403 role/onboarding,404 missing/hidden resource,409 conflict,410 expired invite,429 quota,503 unavailable,500 sanitized. Không phải endpoint nào cũng có mọi code: đọc handler và flow05 cho branch cụ thể. Chưa phải exhaustive API error specification.

Quyền: A=authenticate; O=A+onboarding; ADM=O+requireAdmin; TM=O+teamAccess; L=TM+Leader; AS=TM+assignee. Owner lấy req.user, không nhận role/owner tùy ý từ body. Profile/security cho phép owner xử lý trước onboarding. Các link route dưới đây cho biết handler/middleware thực tế.

| Method | URL | Route evidence |
| --- | --- | --- |
| POST | `/api/auth/forgot-password` | [auth.routes.js:6](../../backend/src/routes/auth.routes.js:6) |
| POST | `/api/auth/reset-password` | [auth.routes.js:7](../../backend/src/routes/auth.routes.js:7) |
| POST | `/api/auth/register` | [auth.routes.js:8](../../backend/src/routes/auth.routes.js:8) |
| POST | `/api/auth/login` | [auth.routes.js:9](../../backend/src/routes/auth.routes.js:9) |
| GET | `/api/auth/me` | [auth.routes.js:10](../../backend/src/routes/auth.routes.js:10) |
| PATCH | `/api/auth/me` | [auth.routes.js:11](../../backend/src/routes/auth.routes.js:11) |
| POST | `/api/auth/change-password` | [accountSecurity.routes.js:10](../../backend/src/routes/accountSecurity.routes.js:10) |
| POST | `/api/auth/change-email` | [accountSecurity.routes.js:11](../../backend/src/routes/accountSecurity.routes.js:11) |
| POST | `/api/auth/verify-email-change` | [accountSecurity.routes.js:12](../../backend/src/routes/accountSecurity.routes.js:12) |
| POST | `/api/auth/logout-all` | [accountSecurity.routes.js:13](../../backend/src/routes/accountSecurity.routes.js:13) |
| GET | `/api/hackathons` | [hackathon.routes.js:5](../../backend/src/routes/hackathon.routes.js:5) |
| GET | `/api/hackathons/:id/public-teams` | [hackathon.routes.js:6](../../backend/src/routes/hackathon.routes.js:6) |
| GET | `/api/hackathons/:id` | [hackathon.routes.js:7](../../backend/src/routes/hackathon.routes.js:7) |
| GET | `/api/admin/hackathons` | [hackathon.routes.js:8](../../backend/src/routes/hackathon.routes.js:8) |
| POST | `/api/hackathons` | [hackathon.routes.js:9](../../backend/src/routes/hackathon.routes.js:9) |
| PATCH | `/api/hackathons/:id` | [hackathon.routes.js:10](../../backend/src/routes/hackathon.routes.js:10) |
| DELETE | `/api/hackathons/:id` | [hackathon.routes.js:11](../../backend/src/routes/hackathon.routes.js:11) |
| POST | `/api/hackathons/:id/restore` | [hackathon.routes.js:12](../../backend/src/routes/hackathon.routes.js:12) |
| GET | `/api/teams` | [team.routes.js:9](../../backend/src/routes/team.routes.js:9) |
| POST | `/api/teams` | [team.routes.js:9](../../backend/src/routes/team.routes.js:9) |
| POST | `/api/teams/join` | [team.routes.js:10](../../backend/src/routes/team.routes.js:10) |
| POST | `/api/teams/:id/join-requests` | [team.routes.js:11](../../backend/src/routes/team.routes.js:11) |
| GET | `/api/teams/:id` | [team.routes.js:12](../../backend/src/routes/team.routes.js:12) |
| PATCH | `/api/teams/:id/visibility` | [team.routes.js:13](../../backend/src/routes/team.routes.js:13) |
| GET | `/api/teams/:id/join-requests` | [team.routes.js:14](../../backend/src/routes/team.routes.js:14) |
| POST | `/api/teams/:id/join-requests/:requestId/review` | [team.routes.js:15](../../backend/src/routes/team.routes.js:15) |
| GET | `/api/teams/:id/invite-code` | [team.routes.js:16](../../backend/src/routes/team.routes.js:16) |
| POST | `/api/teams/:id/invite-code` | [team.routes.js:16](../../backend/src/routes/team.routes.js:16) |
| DELETE | `/api/teams/:id/invite-code` | [team.routes.js:16](../../backend/src/routes/team.routes.js:16) |
| DELETE | `/api/teams/:id/members/:userId` | [team.routes.js:17](../../backend/src/routes/team.routes.js:17) |
| GET | `/api/teams/:id/tasks` | [task.routes.js:3](../../backend/src/routes/task.routes.js:3) |
| POST | `/api/teams/:id/tasks` | [task.routes.js:3](../../backend/src/routes/task.routes.js:3) |
| PATCH | `/api/teams/:id/tasks/:taskId/status` | [task.routes.js:4](../../backend/src/routes/task.routes.js:4) |
| POST | `/api/teams/:id/tasks/:taskId/review` | [task.routes.js:5](../../backend/src/routes/task.routes.js:5) |
| POST | `/api/teams/:id/tasks/:taskId/reopen` | [task.routes.js:6](../../backend/src/routes/task.routes.js:6) |
| PATCH | `/api/teams/:id/tasks/:taskId` | [task.routes.js:7](../../backend/src/routes/task.routes.js:7) |
| DELETE | `/api/teams/:id/tasks/:taskId` | [task.routes.js:7](../../backend/src/routes/task.routes.js:7) |
| GET | `/api/registrations` | [registration.routes.js:7](../../backend/src/routes/registration.routes.js:7) |
| POST | `/api/registrations` | [registration.routes.js:7](../../backend/src/routes/registration.routes.js:7) |
| PATCH | `/api/registrations/:id` | [registration.routes.js:8](../../backend/src/routes/registration.routes.js:8) |
| DELETE | `/api/registrations/:id` | [registration.routes.js:8](../../backend/src/routes/registration.routes.js:8) |
| GET | `/api/profile/me` | [profile.routes.js:11](../../backend/src/routes/profile.routes.js:11) |
| PATCH | `/api/profile/me` | [profile.routes.js:12](../../backend/src/routes/profile.routes.js:12) |
| PATCH | `/api/profile/me/privacy` | [profile.routes.js:13](../../backend/src/routes/profile.routes.js:13) |
| POST | `/api/profile/me/complete-onboarding` | [profile.routes.js:14](../../backend/src/routes/profile.routes.js:14) |
| GET | `/api/profile/me/preview` | [profile.routes.js:15](../../backend/src/routes/profile.routes.js:15) |
| GET | `/api/profile/me/activity` | [profile.routes.js:16](../../backend/src/routes/profile.routes.js:16) |
| GET | `/api/users/:userId/profile` | [userProfile.routes.js:5](../../backend/src/routes/userProfile.routes.js:5) |
| GET | `/api/my-tasks` | [personalTasks.routes.js:5](../../backend/src/routes/personalTasks.routes.js:5) |
| GET | `/api/schedule` | [schedule.routes.js:6](../../backend/src/routes/schedule.routes.js:6) |
| GET | `/api/dashboard` | [dashboard.routes.js:4](../../backend/src/routes/dashboard.routes.js:4) |
| GET | `/api/admin/users` | [adminUsers.routes.js:5](../../backend/src/routes/adminUsers.routes.js:5) |
| GET | `/api/admin/statistics` | [adminStatistics.routes.js:6](../../backend/src/routes/adminStatistics.routes.js:6) |
| GET | `/api/health` | [app.js:36](../../backend/src/app.js:36) |

## Contract theo nhóm

| API / quyền / model | Parameters, query và body | DTO / side effects / handler |
| --- | --- | --- |
| auth/register,login,me; Guest/A; User | register{name,email,password}; login{email,password}; PATCH me{name} | user/token; bcrypt12; roleuser; loginSecurity lock; profileRevision++; auth.controller |
| auth/forgot-password,reset-password; Guest+guard; User/AuthRateLimit | forgot{email}; reset{token,password} | generic data.message/null; hashed token/Brevo; reset authVersion++; recovery.controller |
| auth/change-password,change-email,verify-email-change,logout-all; A+quota trừ verify public | {currentPassword,newPassword}; {currentPassword,newEmail}; verify{token}; logout-all{} | null; verify trả X-Email-Change-User-Id; CAS/revoke/notification; accountSecurity.controller |
| hackathons public; Guest; H | q≤200,topic≤100,format online/offline/hybrid,openOnly true/false,page positive,limit1–50 default12; id path | {items,total,page,limit}/H; sort startDate asc rồi _id; archived hidden; validateHackathon/hackathon.controller |
| admin/hackathons GET; ADM; H | public query thêm archived true/false | items/total/page/limit; include archived |
| hackathons writes; ADM; H | create title/organizer/topic/location/description/format/registrationDeadline/startDate/registrationUrl; sourceUrl/endDate optional; PATCH subset; restore không body/query | H create/update; archive/restore null; source/sourceId/archived body bị reject; dates validation snapshot |
| hackathons/:id/public-teams; Guest+optional auth; H/T/J/U | H id path | public summaries/leader privacy/memberCount/viewer request status; không tasks hoặc invite hash; team.listPublicByHackathon |
| teams list/create/detail; O/TM; T/H/U | create{name,hackathonId,visibility?}; query rejected | array/detail summary, member safe DTO và H; leader=caller; team.controller |
| teams/:id/visibility,invite-code,members/:userId; L; T/K | visibility{visibility:private/public}; create invite{}; remove userId path | team/code+expiresAt/status/null; public revoke invite; cannot remove Leader hoặc any-task assignee |
| teams/join; O; T | {inviteCode} | team DTO;404 invalid,410 expired,409 conflict; transaction push member |
| teams/:id/join-requests; O create/L list+review; J/T/U | create{message?≤500}; review requestId path,{decision:approve/reject} | request/list/result DTO; approve member+review atomically; reject other pending same H |
| teams/:id/tasks; TM read,L write/review/reopen,AS status; T/K | create title≤200,assigneeId,dueDate ISO,description?≤10000,status?todo; PATCH whitelist title/description/assigneeId/dueDate; status{status}; review{decision,comment nonempty≤2000}; reopen{} | Task/array; edit không nhận status; remove null; team mutation+transition rules; task.controller/teamInput |
| my-tasks; O; K/T/H | q≤200,status,teamId,deadline overdue/due_soon/none,legacy overdue true/false,dueFrom inclusive,dueTo exclusive,sort priority/due_asc/due_desc/updated_desc,page,limit1–50 default20 | {items,total,page,limit,summary,teams,asOf}; summary trước filter trong owner scope; read-only; personalTasks/personalTaskQuery |
| registrations; O+owner; R/H | create{hackathonId}; PATCH{status:saved/registered}; id path; no query | R+H summary/null; duplicate409; preparing normalize khi đọc; registration.controller |
| schedule; O+owner; R/H | no query/body | array{registrationId,status,hackathon}; includes archived, drops missing H; không trả Team/Task; schedule.controller |
| dashboard; O+owner; R/T/K/H | no query | savedCount/registeredCount/assignedCount/doneCount/teamCount/ledTeamCount/completionRate/upcomingDeadlines/recentTasks; không còn page Dashboard; dashboard.controller |
| profile/me,privacy,complete; A owner; U | PATCH{revision,name?,profile?}; privacy{revision,visibility?,showEmail?,showSocialLinks?,showActivity?}; complete{revision}; GET no body/query | owner DTO revision/profile/privacy/onboarding; CAS409; profile/onboarding.controller |
| users/:userId/profile,profile/me/preview; O+canView; U/T/K | userId path hoặc owner preview, no query/body | privacy-shaped DTO/mutual teams≤10/activity≤5 nếu shared+opt-in; unavailable404; publicProfile.controller |
| profile/me/activity; O owner; R/T/K | kind registrations/teams/tasks required,limit1–20 default10,cursor base64url bound kind/date/id | items,nextCursor; tab UI removed, API retained; profileActivity.controller/utils |
| admin/users; ADM; U | q≤100,role user/admin,page,limit1–50 default12,no body | {items,total,page,limit}; _id/name/email/role/createdAt only; read-only; adminUsers.controller |
| admin/statistics; ADM; U/H/T/R/K | no body/query | counts users/H/visible/archived/team/R/task; registrationRecordCount không phải confirmed registrations |
| health; Guest | none | 200{status:ok} khi DB ready;503{message}; app.js:36 |

## Models, fields và indexes

Tên collections suy ra theo Mongoose default pluralization: users, hackathons, registrations, teams, teamjoinrequests, tasks, authratelimits; chưa query DB thật. Tất cả domain schema có timestamps; AuthRateLimit không timestamps. `_id` mặc định ObjectId trừ AuthRateLimit String. ObjectId references là quan hệ logic, không FK/cascade tự enforce. Xem schema links trong EVIDENCE_INDEX.

| Model | Fields / kiểu / required / default / validation | Index và lifecycle |
| --- | --- | --- |
| User | name String required trim≤100; email String required lowercase trim≤254; passwordHash String required hidden; role user/admin defaultuser; embedded profile/privacy; onboardingCompleted Boolean defaultundefined; profileRevision safe integer≥0 default0; authVersion Number default0 | email unique; emailChangePending.tokenHash sparse unique; không delete account API |
| User.profile | headline≤120,bio≤2000,organization/major≤120,location≤100, defaultempty; avatarColor enum8 màu defaultindigo; preferredRole enum frontend/backend/fullstack/mobile/ai_ml/data/designer/product/business/other/empty; experience beginner/intermediate/advanced/empty; availability looking_for_team/available/has_team/unavailable/empty; skills array≤20 string≤40; socialLinks github/linkedin/portfolio/facebook≤2048 | embedded _id:false; social URL HTTPS/domain validation ở utils/profile; không binary avatar upload |
| User.privacy | visibility members/team_members/private defaultteam_members; showEmail/showSocialLinks/showActivity Boolean defaultfalse | canView và DTO server chọn fields; update theo revision |
| User.security | hidden pending email newEmail/originalEmail/tokenHash/authVersionAtRequest/requestedAt/expiresAt; emailChangeRequestedAt; reset hash/expires/requested; loginFailedAttempts default0,loginLockedUntil,loginLockEventId,loginRecoveryAcceptedEventId,loginAlertAttemptedAt,loginStateVersion default0 | conditional claim/consume; authVersion revoke; không TTL xóa User; select:false và toJSON sanitize |
| Hackathon | title/organizer/location String≤200,topic≤100,description≤10000,registrationUrl/sourceUrl≤2048; required trừ sourceUrl; format online/offline/hybrid required; registrationDeadline/startDate Date required,endDate nullable; archived Boolean required defaultfalse; source≤50/sourceId≤100 optional | sparse unique(source,sourceId); versionKey:false; document prevalidate deadline≤start≤end; soft archive giữ references |
| Registration | userId/hackathonId ObjectId refs required; status saved/registered required defaultsaved | unique(userId,hackathonId); owner hard delete; no archive cascade |
| Team | name required trim≤100; H/leader required refs; memberIds array User refs; visibility private/public defaultprivate; inviteCodeHash String/ExpiresAt Date defaultnull hidden | unique(H,memberIds) multikey; index(H,visibility); partial unique inviteCodeHash:string; no leave/transfer/delete |
| TeamJoinRequest | teamId/userId required refs indexed; message trim≤500 defaultempty; status pending/approved/rejected defaultpending; reviewedAt Date/reviewedBy ref nullable | partial unique(teamId,userId) where pending; reviewed history retained |
| Task | teamId required indexed ref; title required trim≤200; description defaultempty≤10000; assigneeId required ref; dueDate Date required; status todo/in_progress/in_review/done defaulttodo; submittedAt/reviewedAt Date nullable; lastReviewDecision approved/rejected/null; reviewComment empty≤2000 | teamId index; transaction với Team; Leader hard delete; không submission file field |
| AuthRateLimit | _id String,count Number required,expiresAt Date required | TTL expiresAt expireAfterSeconds0; key từ scope/identity/window; internal only |

Progress là done/total, zero khi rỗng; overdue derived, không DB field. Index declarations không chứng minh actual indexes ready. select:false không thay DTO allowlist khi code select lại.

## Chênh lệch và integrity

API_SPEC đã có REG hai status, Task review và MyTasks addenda; không tiếp tục kết luận cũ rằng mọi docs chỉ ba Task status. Tuy nhiên Team member-email và bảng quyền lịch sử còn lệch so với invite/request và assignee-only status hiện tại (AUD-11). PROJECT_SPEC MVP còn preparing/nhập tay; source đã hai statuses và sync13 nguồn. README còn Dashboard route trong danh sách, App redirect /dashboard về /.

Không có lastSyncedAt/dateConfidence/manualOverride trong H schema; không vẽ như đã tồn tại. source/sourceId internal, API writes reject. Missing H: Schedule bỏ ref, Registration trả H null, Team summary H null; không cascade garbage collection. Cross-source dedupe là heuristic title/date, không DB unique constraint. Current contract đầy đủ mọi error branch và actual DB schema/index vẫn thuộc remaining review, không lấy bảng này thay integration test.
