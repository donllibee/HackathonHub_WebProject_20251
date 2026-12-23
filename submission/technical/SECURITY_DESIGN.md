# Security Design

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

## Model và evidence

Asset→Threat→Vulnerability/scenario→Impact→Mitigation→Residual Risk dưới đây là defensive model dựa code và known findings, không penetration test hoặc chứng nhận chống tấn công. Implemented=source path có; Verified static=đã đối chiếu path; Historical Verification=report cũ theo baseline; runtime release hiện tại chưa verified. [Security Catalog](../catalogs/SECURITY_CATALOG.md)15BM và [Test Inventory](../catalogs/TEST_INVENTORY.md) giữ ranh giới đó.

| Asset | Threat / Impact | Vulnerability / Scenario | Mitigation implemented | Residual / Known limitation | BM |
| --- | --- | --- | --- | --- | --- |
| Password/JWT | Credential/session bị đánh cắp → account takeover | Script cùng origin đọc sessionStorage hoặc stolen bearer là threat scenario, không exploit đã thực hiện | bcrypt12; HS256 allowlist+exp+authVersion; backend resource scope; HTTPS do host | XSS vẫn có thể đọc token; local logout không server revoke; actual host TLS unknown | BM-01, BM-02, BM-03 |
| Team/Task data | User đổi resource path vượt quyền → disclosure/write trái phép | Outsider gửi team/taskId không thuộc scope | teamAccess404; taskId+teamId query; Leader/assignee checks; transaction reread | Actual indexes/races chưa chạy; UI hidden control không evidence auth | BM-05, BM-06, BM-14 |
| Reset/email account state | Token reuse/races/abuse → account change sai hoặc service exhaustion | Malformed/expired token, quota exhaustion, stale credential là scenario | Random tokenhash+expiry+conditional consume; current password/email/version bindings; HMAC bucket/lock/cooldown | Mailbox provider delivery/proxy grouping chưa verify; lock can impact legitimate owner | BM-09, BM-10 |
| Profile/PII | Viewer không có quyền đọc email/activity | Privacy flag hoặc shared-team scope bị bỏ qua ở DTO | canView+allowlist/flags, target incomplete/private uniform404, no admin bypass | Owner preview có exception; saved snapshot stale; metadata names ở team summary theo policy | BM-12 |
| Input/rendered links | Overposting/regex/XSS → unwanted data exposure/mutation | Untrusted input/query/source text hoặc unsafe external URL | Whitelist/type/escape regex, React escaped text, URL protocol/domain checks, JSON100kb | Không chứng nhận không injection/XSS; external site trust không được đảm bảo | BM-08, BM-13 |
| Availability/config/curated H | Quota/provider/DB/sync fail → mất khả dụng hoặc overwrite edits | Sai configuration/upstream payload hợp lệ là failure scenario | Startup fail trước listen, rate errors503, source isolate/validate giữ archive, sanitized logs | AUD-01/02/04/05/12/13 còn tồn tại; no current load/security verification | BM-11, BM-14, BM-15 |

## Authentication và session

Register whitelist name/email/password, normalize name/email, bcrypt.hash(cost12), User roleuser/onboardingfalse. Password creation policy mới khác legacy login/current password policy; xem BUSINESS_RULES. Login source quota→User lookup+dummy hash khi missing→bcrypt.compare→lock/version CAS bounded retries→tokenFor.5 failure/5min lock là defaults cấu hình, không hardcode cam kết mọi environment. Lock không kéo dài mỗi lần đúng password và không mặc nhiên revoke JWT đang có. JWT HS256 signed library expires2h, userId/authVersion payload; server verify alg+exp+ObjectId+User+version mỗi protected request. Không tự xây mật mã, không refresh token.

Browser sessionStorage giữ authToken, Axios Bearer, AuthContext timer/401 cùng token xóa local state/generation. Local logout không server revoke; logout-all tăngauthVersion và cancels pending email nhưng giữ reset/lock theo source. Đổi/reset password revoke versions; email verify cũng revoke. Không tuyên bố token được xóa khỏi mọi thiết bị bằng client logout.

## Authorization và ví dụ scope

Authenticated≠onboarded≠Admin≠Leader≠assignee. User A ngoài TeamB gọi GET `/api/teams/B/tasks`: authenticate chấp nhận A, onboarding kiểm completion, teamAccess query {_id:B,memberIds:A} không tìm thấy→404; controller không đọc Task. Admin ngoài đội cũng cùng scope. Nếu member nhưng không Leader PATCH content→403; member assignee mới được nhận/gửi duyệt, không arbitrary status. Full Permission Matrix tại [Business Rules](BUSINESS_RULES.md), không suy quyền từ UI.

## Token lifecycle và account controls

Forgot public được recovery config/rate guard; unknown email/quota email/cooldown vẫn generic success để không nêu account existence. requestRecovery claim hash/random32bytes expiry/cooldown/authVersion rồi gửi Brevo fragment link; provider failure conditional rollback old hash/expiry, không log token. Automatic lock recovery không thay existing usable reset. Reset validates token64hex+new password, query unexpired, bcrypt rồi conditional update token/version; consume+authVersion++/loginStateVersion++ và clear reset/pending email/lock.

Change password kiểm current password và khác mới, CAS authVersion/loginStateVersion/hash, clear reset/pending/lock. Change email bind originalEmail/newEmail/version/tokenhash/requested/expires, old pending được supersede; mail failure restore previous pending chỉ khi exact claim còn owner. Verify public có quota, conditional unique email update+version++/clear reset/pending; old-address notification fail vẫn success; header chỉ verified owner. Signup không có email verification riêng. AuthRateLimit TTL HMAC bucket keys, source identity từ socket peer, trustProxyfalse chưa verified topology; không app-level register limiter.

## Web controls và boundaries

JSON whitelist/type/date/ObjectId/regex escaping hạn chế injection/overposting; React text rendering không raw user HTML; URL allowlist http/https, social HTTPS/domain/credentials restriction; public profile safe DTO, User security select:false+serialization không thay explicit projection. CORS exact CLIENT_ORIGIN và no-origin support không là auth. Bearer không tự gửi như cookie nên không dùng cookie-session CSRF model, nhưng XSS/stolen token vẫn risk; không khẳng định CSRF immune. HTTPS terminate hosting, source Express listen HTTP. VITE_* public, server env secrets; logs sanitized, no `.env` read trong SP2. Health chỉ readiness connection, không audit/index/scheduler completeness.

Authentication/authorization được thể hiện trong [login sequence](../diagrams/sequence/01-login.mmd), [Task sequence](../diagrams/sequence/05-task.mmd), [recovery state](../diagrams/state/03-recovery.mmd); không tạo security diagram trùng. Sources: [auth middleware](../../backend/src/middleware/auth.js), [accountSecurity](../../backend/src/controllers/accountSecurity.controller.js), [loginSecurity](../../backend/src/services/loginSecurity.js), [privacy](../../backend/src/utils/profilePrivacy.js), [error](../../backend/src/middleware/error.js). DB races/email/current browser/proxy/host verification thuộc SP3; historical PASS không tự chuyển current PASS.
