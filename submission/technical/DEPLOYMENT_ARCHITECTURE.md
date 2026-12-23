# Deployment Architecture

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

## Local và hosting config

Local Vite devlocalhost5173, preview4173, APIdefault5000; VITE_API_URL fallbacklocalhost5000/api, CLIENT_ORIGIN defaultlocalhost5173 ngoài production; DB development riêng phải được operator xác nhận trước chạy. Backend start vẫn tự sync startup/12h tới DB đang cấu hình, không safety flag tắt sync trong source. SP2 không chạy server/build/DB.

Frontend Vercel config npmci→npmrunbuild→dist, SPA rewrite /(.*)→index.html; Vite guard khi VERCEL1 kiểm public HTTPS API path/api, không userinfo/query/hash/localhost. Render YAML rootbackend, branchmain, npmci --omit=dev, npmstart, health/api/health, NODE_VERSION pin, production, autoDeployTriggeroff. Atlas DB theo tài liệu, TLS do providers/network config, Express không tự TLS endpoint. Sơ đồ [deployment](../diagrams/architecture/04-deployment.mmd) có nhãn configured/unverified.

Không tìm thấy repository CI workflow để khẳng định test/build/deploy tự động; GitHub PR workflow trong hướng dẫn không là CI pipeline. Việc push tự deploy từng được kể ở checkpoint nhưng YAML off; actual host dashboard UNKNOWN. Không commit/push/merge/deploy ở SP2. Khi được yêu cầu release sau này: chọn source SHA→owner provision secret/env→build/deploy FE+BE→đọc deployedSHA/runtime/logs→verify safe staging smoke/rollback theo hướng dẫn; đây là documented workflow, chưa được thực hiện trong lượt này.

## Environment variables — chỉ names, không secret values

| Variable | Component | Purpose | Required/Optional | Environment | Security Classification |
| --- | --- | --- | --- | --- | --- |
| ADMIN_EMAIL | Backend/host/seed | Seed script account address; không public value | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| ADMIN_NAME | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| ADMIN_PASSWORD | Backend/host/seed | Seed script credential; không chạy seed SP2 | Optional/default or host/seed specific | Local / production theo component | Secret |
| AUTH_ALERT_COOLDOWN_MINUTES | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| AUTH_FORGOT_IP_MAX | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| AUTH_LOGIN_IP_MAX | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| AUTH_LOGIN_LOCK_MINUTES | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| AUTH_LOGIN_MAX_FAILURES | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| AUTH_RATE_KEY_SECRET | Backend/host/seed | HMAC bucket identity secret,≥32bytes; blueprint chưa khai báo | Required server startup | Local / production theo component | Secret |
| AUTH_RATE_WINDOW_MINUTES | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| AUTH_RESET_IP_MAX | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| AUTH_TRUST_PROXY | Backend/host/seed | Chỉ absent/false tới khi có ingress evidence | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| BREVO_API_KEY | Backend/host/seed | Provider API key chỉ server | Conditional email feature | Local / production theo component | Secret |
| CLIENT_ORIGIN | Backend/host/seed | Exact allowed origin; production HTTPS public, no trailing slash | Required production origin | Local / production theo component | Server config / PII nếu mailbox |
| EMAIL_CHANGE_ENABLED | Backend/host/seed | true bật change email; invalid config disable feature | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| EMAIL_CHANGE_ORIGIN | Backend/host/seed | Allowed FE origin cho verify fragment link | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| EMAIL_CHANGE_TTL_MINUTES | Backend/host/seed | Pending email expiry default15/max15min | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| EMAIL_FROM_ADDRESS | Backend/host/seed | Sender mailbox cấu hình | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| EMAIL_FROM_NAME | Backend/host/seed | Sender display name trim≤100/no CRLF | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| EMAIL_TIMEOUT_MS | Backend/host/seed | Provider timeout default5000/max7000ms | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| JWT_SECRET | Backend/host/seed | HS256 signing/verify secret,≥32bytes | Required server startup | Local / production theo component | Secret |
| MONGODB_URI | Backend/host/seed | Mongo connection target/credentials; cần replica-capable cho transactions | Required server startup | Local / production theo component | Secret |
| NODE_ENV | Backend/host/seed | Production validation mode | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| NODE_VERSION | Backend/host/seed | Render runtime version pin repo | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| PASSWORD_RECOVERY_ENABLED | Backend/host/seed | true bật recovery; enabled invalid config có thể fail startup | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| PASSWORD_RESET_COOLDOWN_SECONDS | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| PASSWORD_RESET_EMAIL_MAX_PER_HOUR | Backend/host/seed | Quota/cooldown/lock setting; defaults/range tại config; không giả định actual host value. | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| PASSWORD_RESET_ORIGIN | Backend/host/seed | Allowed FE origin cho reset fragment link | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| PASSWORD_RESET_TTL_MINUTES | Backend/host/seed | Reset expiry default15/max15min | Conditional email feature | Local / production theo component | Server config / PII nếu mailbox |
| PORT | Backend/host/seed | API listen port; default5000, host cung cấp PORT động | Optional/default or host/seed specific | Local / production theo component | Server config / PII nếu mailbox |
| VERCEL | Frontend build | Hosting build marker bật API URL guard | Optional/default or host/seed specific | Local / production theo component | Public build |
| VITE_API_URL | Frontend build | Public backend base ending /api, baked build; VERCEL guard HTTPS | Optional/default or host/seed specific | Local / production theo component | Public build |

Names được đối chiếu config và .env.example (không đọc `.env` thật). Các quota/default ranges có source [authSecurity](../../backend/src/config/authSecurity.js), [recovery](../../backend/src/config/recovery.js), [email](../../backend/src/config/email.js). Không ghi credentials/demo account hay connection string. VITE variables là public bundle; server secrets chỉ operator/provider.

## Readiness, errors và trạng thái evidence

Repo configuration VERIFIED static; DEPLOYMENT_GUIDE và6E là Documented/Historical. Health200 chỉ DB connection ready,503 disconnected, no-store; không chứng minh Team indexes/mail/scheduler completeness. Startup config/DB failure trước listen; enabled email recovery config failure có thể chặn server. AUD-04 AUTH_RATE_KEY_SECRET bắt buộc≥32bytes nhưng blueprint thiếu env key, cần provisioning khi deploy mới; không suy production đang thiếu. AUD-12 proxy identity unknown; Q14 Node/npm host patch/deployedSHA chưa có evidence.6E history HTTPS/CORS/deeplink không chứng minh current release.

SP3 cần owner-provided redacted deployedSHA/log/runtime/env-presence/proxy, exact CLIENT_ORIGIN/API/basepath, assets/deeplink/coldstart/health/error branch và safe testDB. Không yêu cầu gửi secret values. Nguồn: [render.yaml](../../render.yaml), [vercel.json](../../frontend/vercel.json), [Vite config](../../frontend/vite.config.js), [server](../../backend/src/server.js), [Deployment Guide](../../docs/DEPLOYMENT_GUIDE.md), [6E](../../docs/PHASE_6E_LIVE_VERIFICATION.md). Không deployment verification mới.
