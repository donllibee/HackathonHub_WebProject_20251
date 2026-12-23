# System Architecture

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

## Context và boundary

HackathonHub hỗ trợ MT-01–MT-03: Guest tìm cuộc thi, User lưu/tracking và cộng tác đội, Admin duy trì danh mục. SPA chạy trong browser; Express là authority cho validation/quyền và persistence; MongoDB giữ tài khoản/H/Registration/Team/Task/requests/quota. Browser không trực tiếp Atlas hoặc Brevo. Scheduler cùng process API gọi13 sources và ghi H; không worker/microservice/message broker/cache server riêng.

[System context](../diagrams/architecture/01-context.mmd) phân rõ client/server/external. [Logical architecture](../diagrams/architecture/02-logical.mmd) chỉ ra controller trực tiếp gọi model, service chỉ nơi cần login/recovery/email/sync; không dựng service layer giả cho mọi CRUD. [E2E data flow](../diagrams/architecture/03-data-flow.mmd) mô tả mutation; [deployment](../diagrams/architecture/04-deployment.mmd) là cấu hình repo chưa chứng minh production.

## Stack và design rationale

Bảng dưới là phân tích kỹ thuật dựa trên implementation, **không là lời kể lịch sử nhóm chọn stack**. Versions từ manifests, không đo installed/hosting tree hay advisories.

| Technology | What / Where | Why / Integration | Strength / Limitation / Trade-off |
| --- | --- | --- | --- |
| React19.3.1/ReactDOM | UI component tree, hooks/render tại main/pages | Component state→render; nhiều workspace dùng chung controls | Reuse; cần chống stale effects/session và rerenders |
| React Router7.18.7 | BrowserRouter/App/MainLayout/guards | URL/history→page; SPA không reload document mỗi navigation | Deep links cần rewrite; guards không bảo mật API |
| JavaScript modules | Frontend ES modules, backend CommonJS | ESM API clients; require/module.exports routers | Đơn giản cho môn học; không có compile-time type guarantee |
| Vite8.4.3/plugin-react6.3.1 | Dev/build FE và asset transformation | Browser nhận bundle; env VITE_API_URL baked lúc build | Nhanh phát triển; đổi backend origin cần build lại |
| Tailwind4.3.5/@tailwindcss-vite | Utility CSS + brand styles.css/tokens | Shared components + scoped brand assets | Nhất quán; arbitrary classes/overrides cần visual acceptance |
| Axios1.22.0 | client.js wrappers | BaseURL/10s timeout/Bearer/401; query params/JSON/signal | Tập trung HTTP; không tự cache/realtime/retry mọi request |
| Node24.24.0/npm11.21.3 | Pinned engines/package manager cả2 manifests | Event-loop Express/fetch/timers, npm ci khi cài | Một process đơn giản; scheduler guard không distributed |
| Express5.3.0 | app.js/module routers | CORS→JSON→auth/guards→controller→error middleware | Ít abstraction; controller/error mounting ảnh hưởng status |
| Mongoose9.13.5/MongoDB | models/config/db, refs/embedded/query/transactions | Controller/service→driver→document DB | Linh hoạt; ref không FK; indexes thật/replica set cần kiểm chứng |
| bcrypt6.0.0 | Auth/login/security | Hash cost12 và compare qua library | Không lưu plaintext; CPU cost và password72byte giới hạn |
| jsonwebtoken9.0.3 | utils/auth + middleware/auth | HS2562h và authVersion DB lookup | Bearer tiện SPA; local logout không revoke, mỗi request đọc User |
| dotenv18.0.10/cors2.8.6 | CLI startup/env + app CORS | Secrets server; exact CLIENT_ORIGIN | CORS không auth; feature email config có failure policy riêng |
| nodemon3.1.11 | Backend dev script | Restart process khi thay source | Chỉ development; không runtime process manager production |
| Native fetch/AbortController | Email và source adapters, FE requests | HTTP JSON/HTML, timeout/cancellation | Không queue; parser upstream thay đổi có thể fail |
| Vercel/Render/Atlas/Brevo | Repo deploy config + external adapters | Static FE/Node API/DB/mail | Hosting hiện tại UNKNOWN; không coi manifests là deployed proof |

## Repository và entry points

Frontend `src/main.jsx` tạo root→StrictMode→BrowserRouter→AuthProvider→RegistrationsProvider→App. `App.jsx` chọn guards/pages trong `MainLayout`; pages điều phối data/UI, features giữ domain helpers/rendering, components shared controls, api wrappers/client, context giữ session. styles.css và assets/brand dùng typography/tokens. Không cần liệt kê binary Brand Kit.

Backend `src/server.js` CLI bootstrap; `app.js` tạo Express và mounts; routes chia module; middleware auth/onboarding/teamAccess/rate/error; controllers business orchestration; models schema; utils validation/CAS/privacy/workflow; services login/mail/recovery/sync/adapters. `scripts/` là seed/integration/migration có thể ghi DB, không tự chạy SP2. `test/`/frontend test.js là historical evidence inventory, không application verification trong lượt này.

`docs/` giữ lịch sử kế hoạch/review/evidence; `submission/catalogs/` là IDs canonical SP1; `submission/technical/` là current narrative/OpenAPI; `submission/diagrams/` là Mermaid sources. Không biến docs cũ thành current contract khi addenda/source đã khác.

## End-to-end lifecycle

User action→React event handler/local/context state→module API wrapper→Axios gửi JSON/query/Bearer→Express CORS→JSON≤100kb→module router→authenticate/onboarding/resource/role middleware khi có→controller validate→Mongoose/helper/service→MongoDB/external service→JSON HTTP→Axios resolve/reject→state updater→UI render. Error đi route-specific handler rồi global sanitizer;401 client chỉ clear token nếu cùng token request, tránh xóa phiên mới. FE cancellation không chứng minh backend chưa ghi mutation.

Public Discovery không authenticate; scheduler không đi HTTP/router; local logout không request. Khi DB/config sai trước listen, bootstrap reject và CLI log sanitized/exit1; email-change config không khả dụng chỉ disable feature, recovery enabled sai config có thể fail startup. Cold start/host TLS và current request timing chưa đo.

## Trade-offs và evidence

Một Express/Mongo phù hợp phạm vi nhóm; đổi worker/realtime/cache/schema là Proposed Improvement, chưa triển khai. Context snapshot đơn giản nhưng không cross-tab/realtime; Mongo refs cần ownership/transactions tầng app; soft archive giữ lịch sử đổi lấy query phải lọc visible. Auto-sync tăng độ bao phủ nhưng inferred dates/manual overwrite/dedupe heuristic còn AUD-01/02/13. Xem [Backend](BACKEND_DESIGN.md), [Frontend](FRONTEND_DESIGN.md), [Deployment](DEPLOYMENT_ARCHITECTURE.md).

Sources: [entry FE](../../frontend/src/main.jsx), [App](../../frontend/src/App.jsx), [API client](../../frontend/src/api/client.js), [server](../../backend/src/server.js), [app](../../backend/src/app.js), [manifests FE](../../frontend/package.json)/[BE](../../backend/package.json). Static descriptions không thay DB/runtime/host evidence SP3.
