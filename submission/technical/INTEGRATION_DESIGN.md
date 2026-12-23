# Integration Design

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

## Providers và consumers

| Service | Consumer→Provider / protocol | Input→Output | Authentication / Config | Failure / Limit |
| --- | --- | --- | --- | --- |
| MongoDB Atlas | Express/Mongoose→Atlas Mongo wire | Queries/doc writes→documents/counts | MONGODB_URI serversecret; TLS/replica-capable deployment cần owner | connect5s failure trước listen; transaction requires replica set; actual DB/indexes unknown |
| Brevo | Backend email.js→HTTPS POST smtp/email | Sender/recipient/template fragment→messageId | api-key header server; enable/origin/from/timeout configs | non2xx/missingmessageId fail, conditional rollback; acceptance không inbox delivery |
| Public hackathon sources | Scheduler/adapters→HTTPS JSON/HTML/RSS | Public list/details→normalized candidatefields/sourceId | Không account/OAuth/API credential chung cho13 source trong source | Parser/timeouts/rate/upstream structure có thể fail; no live verification |
| Vercel/Render | Build/runtime hosting→browser/API | FE dist+rewrite / Node HTTP service | Owner provider config, không app user credential | Repo blueprint không chứng minh deploy/runtime/auto-deploy |
| GitHub | Nhóm source workflow; HackHQ public listing consumer | Repository/PR history + public JSON data | GitHub không là OAuth login/DB; local refs chỉ git state | Không thao tác remote/CI/deploy trong SP2 |

## Auto-sync pipeline và data ownership

[registry](../../backend/src/services/sources/index.js) thứ tự primary trước directories; [hackathonSync](../../backend/src/services/hackathonSync.js) gọi sourceSync; server startup/12h timer cùng process sau listen. Guard active/stopped chống overlap trong process; nhiều instance không có distributed lock; stop không abort active run. Không env syncoff/manualHTTP trigger/freshness persisted hoặc webhook.13 adapters hiện có:

| Adapter | Transport/parsing | Mapping/limitation | Source |
| --- | --- | --- | --- |
| devpost | JSON public / open+upcoming | map submission date ranges, exclude invite_only | [devpost.js](../../backend/src/services/sources/devpost.js) |
| mlh | Inertia embedded JSON / HTML | upcoming events, deadline fallback start | [mlh.js](../../backend/src/services/sources/mlh.js) |
| devfolio | JSON public listings | open/upcoming + uuid dedupe | [devfolio.js](../../backend/src/services/sources/devfolio.js) |
| hackclub | Public structured events | exclude ended; virtual/hybrid/offline | [hackclub.js](../../backend/src/services/sources/hackclub.js) |
| unstop | JSON public API | numeric registration flag/pagination cap/deadline | [unstop.js](../../backend/src/services/sources/unstop.js) |
| dorahacks | RSS + detail JSON-LD | exclude grants | [dorahacks.js](../../backend/src/services/sources/dorahacks.js) |
| ethglobal | Next flight embedded data | hackathon events only | [ethglobal.js](../../backend/src/services/sources/ethglobal.js) |
| taikai | Active HTML cards + detail JSON-LD | active cards | [taikai.js](../../backend/src/services/sources/taikai.js) |
| hackquest | Embedded arrays/data | timeline mapping | [hackquest.js](../../backend/src/services/sources/hackquest.js) |
| allhackathons | HTML static cards | theme/location/footer extraction | [allhackathons.js](../../backend/src/services/sources/allhackathons.js) |
| eventbrite | JSON-LD ItemList | exclude info sessions/training | [eventbrite.js](../../backend/src/services/sources/eventbrite.js) |
| hack2skill | Public API | APPROVED and future registration | [hack2skill.js](../../backend/src/services/sources/hack2skill.js) |
| hackhq | GitHub public listings.json | active + open/opens_soon | [hackhq.js](../../backend/src/services/sources/hackhq.js) |

Adapter fetchCandidates→sourceId/fields; stripHTML/entities/trim/URL checks/date mapping; validateInput+validateDates chung. Same-source match(source,sourceId) OR(source,sourceUrl), existing update $set fullnormalized fields; new records cross-source compare normalizedtitle và start OR end trong3days, rồi create; unique11000 retry update. Validate before DB write từngrecord, không all-source transaction. Invalid candidate/skipped/failure counts; fetch whole-source fail trước vòng ghi source đó giữ dữ liệu cũ, tiếp tục source sau. loadExistingRows failure fallback[] làm dedupe giảm; archived rows excluded cross-source cache nhưng existing source match vẫn update, archived không trong $set nên giữ flag.

Unknown dates: makeDateFields cần start; missingdeadline lấystart, deadline>start dời start, end<start nâng end. Không lưu dateConfidence/provenance; AUD-02 còn nguyên. Normalizedtitle/date heuristic không DB uniqueness across sources, có false merge/miss. Admin edits title/description/dates/URLs có thể bị sync lần tới overwrite (AUD-01), chỉ archived được giữ; không nói đã manual override. common fetch retry tối đa2attempt/delay250ms cho network/5xx/parser errors theo branch, cùng timeout signal không reset budget; không unlimited exponential retry. Sources thay markup có thể làm một nguồn error/skip dữ liệu; API vẫn phục vụ stored data nhưng freshness unknown.

Impact: H update hiển thị Discovery/Detail/Admin ở lần fetch sau; R/Team refs giữ ID nên summaries và Calendar dates theo H mới ở lần đọc sau; không đẩy realtime/notify tất cả client; delete/expiry event không tự archive. [Sync sequence](../diagrams/sequence/08-sync.mmd) phân scheduler/external/DB, không HTTP API giả.

## Email flow

User forgot/change-email→guard/validate/current credential nếu cần→randomtoken+hash+expiry/version conditional claimDB→Brevo HTTPS→người dùng mở fragment URL→FE đọc/cleanup fragment→POST reset/verify→backend validate+CAS→updateaccount/revoke→UI feedback/login. Provider messageId chỉ acceptance, không delivered inbox. Unknown email trả generic; failed send conditional rollback, error logs không raw token. Email config invalid có thể disable change feature/throw enabled recovery startup; current delivery chưa xác minh. [Recovery sequence](../diagrams/sequence/02-recovery.mmd) và [Security Design](SECURITY_DESIGN.md) ghi expiry/single-use/cooldown/rollback; không signup-email verification feature.
