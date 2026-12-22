# 07 — Technical, security và reliability

Đây là defensive source review; không có thử nghiệm tấn công, production, secret read hoặc dependency advisory lookup. Không kết luận package an toàn chỉ từ phiên bản. Threat và missing mitigation dưới đây gắn với source hiện có, không bịa exploit đã chạy.

| Asset / threat | Existing mitigation (S) | Gap / giới hạn / xử lý đề xuất |
| --- | --- | --- |
| Account password/session | bcrypt12; validate length/byte; JWT HS256 allowlist2h; DB authVersion; passwordHash select:false và DTO | sessionStorage đọc được bởi script cùng origin; giữ baseline, ưu tiên ngăn XSS. Local logout không revoke, logout-all có revoke. Không tuyên bố mọi session logout đều server-side |
| Account recovery | hashed random token, expiry, single-use conditional update, quota/cooldown, generic forgot response, sanitized logs | Brevo và email config/delivery chưa kiểm chứng; source retry/rollback không thay test email/races thật |
| Email change | currentPassword; pending token/version/oldEmail binding; unique email; notification old address; authVersion++ | chưa verify signup email ban đầu; không gọi tài khoản mới là email-verified |
| Team/task authorization | find team by membership; taskId+teamId; Leader/assignee backend; reread trong transaction | Team indexes phải ready (AUD-05); không có Admin bypass. Không dùng hidden button làm evidence quyền |
| Privacy | public endpoint thực tế authenticated; whitelist/email/social flags; only shared-team activity | preview owner không phải view của mọi actor; cần acceptance theo visibility matrix |
| Input/NoSQL/mass assignment | field whitelist, string query guards, regex escaping, ObjectId/date validation | không phát hiện mass assignment trong paths đọc; không là chứng nhận toàn app không injection |
| XSS/external links | React text rendering, cleaned ingestion strings, URL http/https; social URLs HTTPS/domain checks | URL protocol check không chứng minh organizer uy tín; external link và rendered UI cần browser verify. Không thấy nhu cầu đổi sang raw HTML |
| CSRF/CORS | Bearer thêm thủ công, không auto-cookie auth; exact CLIENT_ORIGIN; no-origin requests cho server clients | CORS không thay auth. Không áp checklist cookie CSRF sai cơ chế; actual ingress headers chưa biết |
| Brute force/quota | DB AuthRateLimit TTL+HMAC keys; login lock state and quotas | socket.remoteAddress có thể gộp sau proxy (AUD-12). Register route không có app quota trong source; edge protection chưa xác minh, cân nhắc khi có abuse evidence |
| Ingestion/data integrity | validated fields/dates; bounded adapter fetch; same-source uniqueness; per-source/record isolation | overwrite/provenance/date approximation AUD-01/02; heuristic dedupe false positive/miss; guard chỉ process, không distributed lock |
| Secrets/config | env example placeholders; VITE_API_URL công khai; fail-fast configs; sanitized startup/errors | blueprint thiếu required secret (AUD-04); không đọc .env thật, không chứng nhận toàn lịch sử Git không secret |

Code quality: components/domain helpers tái sử dụng thực sự; team mutation helper tập trung transaction; profile and account security có CAS rõ. TeamDetail gộp data fetch, invite, requests, task editor/review và board vào một page; source khó bảo trì hơn các shared controls nhỏ. Đây là debt P3 tiềm năng, không lý do refactor tổng thể. Skeleton TODO files còn nằm ở features/teams và tasks; không phản ánh màn hình đang dùng (page trực tiếp implement). Không xóa nếu chưa kiểm full references/test dependencies.

Data consistency: Registration unique owner/H; Team unique H/memberIds; JoinRequest unique pending; User unique email; source unique source/id. Đây là **declared indexes**, chưa kiểm actual DB. Transactions cần Atlas/replica set, không thể thay bằng mock để nghiệm thu. Profile/security updates dùng atomic conditions; H partial dates validate snapshot rồi save modified paths (AUD-03). Sync updateOne runValidators không chạy document pre-validate invariant; mapped input được validate trước nhưng race với edit khác vẫn phải kiểm DB.

Performance **potential, chưa đo latency/throughput/Lighthouse**: Registration list1+N queries (AUD-07); Calendar tải Saved+Teams và tất cả task pages trong range; offset skip/sort nặng khi nhiều dữ liệu. MyTasks facet tránh N+1 tasks/team cũ, summary theo membership trước filter; Team summaries và Schedule batch H/U. Task declared teamId index chưa align mọi assignee+date query; cần explain representative trước thêm index. App import page tĩnh nên chưa có route-level splitting; font kit self-host nhiều glyph; chưa build/đo bundle hiện tại, không lấy warning cũ làm size mới. SourceSync load toàn active H cho từng nguồn, so sánh titles/dates tuyến tính; 13 nguồn làm tăng chi phí khi dataset lớn nhưng chưa có số đo.

Reliability: server fail-fast trước listen, health503 khi DB not ready; startup sync không chặn listen nhưng có thể ghi DB ngay. Mỗi adapter/source lỗi giữ records cũ; không có fresh timestamp/status per source trong H model. Summary log không có dashboard health ingestion. Timer unref và stop ngăn future runs, không abort active fetch/writes; shutdown không drain job rõ. Retry fetch dùng chung timeout signal; không phải retry budget mới. Frontend axios timeout10s, Calendar rescan1, owner/generation/cancellation guards; TeamDetail invite status catch bỏ qua lỗi có thể làm trạng thái code khó hiểu. Không có polling/WebSocket cập nhật các tab đang mở.

Configuration readiness: backend env example có MONGODB_URI/JWT_SECRET/CLIENT_ORIGIN/AUTH_RATE_KEY_SECRET; AUTH_TRUST_PROXY chỉ false. Recovery/email change default disabled, cần Brevo sender/origin HTTPS và secret backend. Render blueprint chỉ list Mongo/JWT/origin; autoDeployTrigger off. Vercel rewrite cấu hình không chứng minh SPA route trên host hiện tại. Không thay config hoặc truy cập host.

| Verification type | Evidence hiện có | Không được suy ra |
| --- | --- | --- |
| Static mới | entrypoints/routes/models/controllers/helpers/pages trong evidence index | Không chứng minh DB indexes, races, email delivery hoặc UI rendered |
| Fixture runtime mới | Node v24.24.0; 4/4 assert, injected in-memory model, không network/scheduler | Không phải DB/HTTP integration; không có test file ứng dụng mới |
| Unit/HTTP lịch sử | backend/test, frontend *.test.js; checkpoint sync26 PASS ngày21/12 | Không rerun toàn suite và không xác nhận cùng môi trường/HEAD |
| Real DB/Browser lịch sử | PHASE_2/3/5/6 reports, PHASE_6E ngày16/12 | Không đóng Final của enhancements sau đó |
| Current build/browser/DB/email | **NOT RUN / verification environment BLOCKED**: chưa xác lập local app cùng test DB biệt lập và provider kiểm thử | Không khởi động server với .env target chưa rõ, không dùng prod để lấp evidence |
| Hosting/proxy/runtime version | **BLOCKED**: không có session host read-only trong phạm vi lượt này | Không kết luận deployment fail hoặc thành công từ blueprint |

Fixture command dùng `node` trong backend, require sourceSync/common và injected Model chỉ ghi vào biến JS. Assertion1 payload `$set.description` lấy upstream, assertion2 không có archived trong `$set`, assertion3 missing deadline=start, assertion4 cùng normalized title và ngày cách2 ngày bị coi similar. Output thực: `4/4 audit assertions PASS`. Không import/execute scheduler, không connect Mongoose, không đọc .env.

Kiểm tra bộ tài liệu mới: 31 files (14 Markdown,17 Mermaid); local links/UTF-8 replacement-character scan không lỗi; 54 dòng API operations đối chiếu declarations. Đã kiểm whitespace cho cả file mới chưa tracked, cùng `git diff --check` cho tracked diff. Chỉ PROGRESS và final-review có thay đổi; application source/config không đổi. Evidence index có114 đường dẫn để tra cứu, không có nghĩa114 files đều được human review từng dòng. Mermaid source chưa render/parse engine.

Remaining review bắt buộc trước chốt toàn audit/acceptance:

1. Test DB biệt lập/transaction ready: actual indexes, concurrent H date patches + sync, create/join races, Task review/reassign/remove, archive joins; đọc/sửa fixture có cleanup và authorization riêng.
2. Safe local app: targeted E2E theo03, two-user ownership/privacy, logout/login deferred responses, Calendar many pages + simultaneous edit, migration REG gate; không chạy migration trong audit này.
3. Parser từng nguồn: fixture missing/invalid/timezone/date-only/HTML change, false dedupe near dates, retry timeout/body size/redirect; live read-only khi được đưa vào môi trường kiểm chứng. Inventory adapter hiện tại chưa đủ xác nhận completeness/freshness của cả13 nguồn.
4. Current API specification đầy đủ branch status/error/body/query và documents mismatch; schema live indexes so với declarations. Reference06 là inventory có traceability, chưa là OpenAPI contract exhaustive.
5. Browser mobile/keyboard/zoom/screen reader/contrast/font, build/baseURL và asset loading; render Mermaid diagrams.
6. Host owner cung cấp deployed commit/runtime versions/env presence (không secret), proxy topology, email staging delivery, rubric và đóng góp nhóm. Giữ Q13/Q14/T08/Final gates mở theo bằng chứng.

Không chạy lại suite đã PASS chỉ để tăng số lượng. Những kiểm tra trên chỉ thực hiện trong môi trường an toàn đã xác lập; không tự động tiếp tục implementation.
