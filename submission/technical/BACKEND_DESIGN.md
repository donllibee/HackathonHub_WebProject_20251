# Backend Design

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

## Bootstrap và readiness

[server.js](../../backend/src/server.js) CLI main block load dotenv backend/.env (không đọc ở SP2). startServer đọc env, recovery, email-change, auth security configs và JWT secret; connect Mongoose timeout5s; await User/Registration/Hackathon indexes rồi AuthRateLimit; prepare dummy bcrypt hash; createApp; listen. Sau listen mới scheduler startup+12h. Import module không tự main-run scheduler. Failure trước listen reject, CLI sanitized log/disconnect/exit1; sync failure sau listen không làm API ngừng theo code path. Shutdown stop timer rồi close HTTP/disconnect, không abort/drain active source run.

Actual indexes UNKNOWN: startup chưa explicit await Team/TeamJoinRequest invariants (AUD-05), model declaration không là readiness chứng minh. MongoDB transaction cần replica set; local standalone không đáp ứng teamMutation. Email recovery enabled cấu hình sai có thể throw startup; EMAIL_CHANGE config lỗi được disable feature (`null`) để password/logout vẫn dùng; không gọi cả hai feature có cùng policy lỗi.

## Request pipeline

[app.js](../../backend/src/app.js): create Express→locals configs/trustProxyfalse/x-powered-byoff→CORS exact origin/no-origin allowed→JSON100kb→mount admin users/statistics, users/profile/auth/H/mytasks/teams/registrations/schedule/dashboard→health→JSON404 fallback→global error handler. Module routers thêm no-store/auth/onboarding/role/query guards; nested tasks có mergeParams và đi qua teamAccess. Public Discovery không auth; optional auth public-teams lỗi token fallback Guest. Không có service layer bắt buộc: CRUD controllers gọi models trực tiếp, utils validate/workflow/privacy và services login/recovery/mail/sync chia theo trách nhiệm.

Error async Express5 chuyển middleware. Team router preserve400/403/404/409/410 và duplicate409; Registration preserve400/404/duplicate409; MyTasks preserve400; AccountSecurity preserve một số400/409. Global parse error400, too large413, duplicate409 với email message, validation400, thrown403 đổi Origin message, còn lại500. GAP-17 public-teams throw404 đi global500 là source fact; OpenAPI ghi đúng, không sửa source.

## Atomicity và concurrency

[teamMutation](../../backend/src/utils/teamMutation.js) startSession/withTransaction, findOneAndUpdate team scope memberIds + inc __v, check Leader nếu cần, action dùng session, endSession finally. Touch chung Team document tạo xung đột và transaction retry/recheck membership cho Task/visibility/remove/review. Invite join cũng transaction, membership unique index chặn cùng H khi index ready. Create Team riêng dùng exists+create, không bịa transaction bao trùm Registration/H check.

Profile uses revision-filter dotted $set+$inc, legacy0/missing compatibility; security CAS trên authVersion/loginStateVersion/hash/current email/token. Đây là optimistic conditional update thực tế, không Mongoose optimisticConcurrency flag toàn hệ thống. H versionKeyfalse+merged-snapshot validation không CAS, concurrent partial PATCH/race sync còn AUD-03. Không FK/cascade/garbage collector hoặc universal transaction cho mọi API.

## Queries và jobs

Queries/scopes/projections trong [Database Design](DATABASE_DESIGN.md); API input/output trong [OpenAPI](openapi.yaml); scheduler/adapters/email trong [Integration Design](INTEGRATION_DESIGN.md). Services logs chỉ summary/sanitized errors, không token/URI. Native fetch timeout không tự thay row rollback/transaction. Static source có failure branches nhưng chưa chứng minh runtime reliability/DB races/mail delivery trong SP2.
