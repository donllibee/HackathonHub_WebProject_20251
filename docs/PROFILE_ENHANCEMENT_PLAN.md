# Profile Enhancement — PROFILE Planning

Ngày cập nhật: 2026-12-17 (Asia/Saigon). **PROFILE G.1 — Implementation Completed — Verification Pending.** Q01/Q02/Q03/Q04/Q05/Q06/Q07/Q08 đã duyệt; thiết kế Phase sau vẫn là đề xuất chờ duyệt. Audit §2 giữ hiện trạng tại baseline trước implementation; kết quả A tại §21.

## Quyết định PROFILE A đã duyệt — 2026-12-17

Q01/Q02/Q03/Q04/Q08 APPROVED theo prompt PROFILE A. A chỉ PRO01–06 và2 tab Tổng quan/Thông tin cá nhân, Admin badge, không admin overview. PreferredRole: empty/frontend/backend/fullstack/mobile/ai_ml/data/designer/product/business/other. Privacy default/fallback team_members, ba cờ false; A chưa public/privacy edit/Team email filtering. B Deferred storage; C PRO07–09; D/E/F/Final theo ID cũ, release sau Final. Các gate MVP/production còn mở không chặn A local, không tự PASS. Q05 đã APPROVED tại PROFILE C: Dashboard additive + Own Activity cursor + completion saved-state100%. Q06/Q07 còn chờ duyệt. Các phần đề xuất Phase sau bên dưới không cho phép implementation ở A.

PROFILE D đã được yêu cầu rõ và triển khai theo §23. Privacy/access matrix/Team email/preview trong §23 và API_SPEC là contract mới nhất, thay các mô tả đề xuất hoặc giới hạn theo thời điểm A/C còn lưu bên dưới. E đã được yêu cầu rõ và triển khai theo §24; F đã được yêu cầu và triển khai theo §25, Q06 APPROVED; G01–G12 đã duyệt, PROFILE G triển khai theo §26; Final chưa được phép mở.

## 1. Executive Summary

Xây dựng một Profile Module trên User/Auth hiện có, gồm Personal Profile (portfolio và quản lý tài khoản), Public Profile (xem thành viên để cộng tác) và Admin Profile (tài khoản và tổng quan quản trị). Giữ React/JavaScript/Vite/Tailwind, Express CommonJS, Mongoose/Atlas, JWT/sessionStorage, bcrypt, Brevo, Vercel/Render. Không xây ba hệ thống hoặc ba collection User.

Working tree ban đầu sạch trên `main`; đã `git fetch origin`, local main và origin/main không ahead/behind (0/0), cùng commit **`f3610285522f6a607ad996133a8745a7a689370b`**, merge PR #11 Authentication Enhancement. Commit Auth `1cb5252` là ancestor của main. Không cần fast-forward vì đã đồng bộ. Đã tạo `feature/profile-enhancement` từ baseline này; branch chưa tồn tại trước đó. Không dùng baseline Auth cũ `7f93978`.

Yêu cầu PROFILE A cho phép triển khai PRO01–PRO06 trên branch hiện tại và giữ các thay đổi Planning. Không DB integration/production/email/upload/commit/push/merge/deploy. PROFILE A–F/Final không đánh số lại Phase0–7 trong [kế hoạch chính](IMPLEMENTATION_PLAN.md). Gate MVP/production còn mở không chặn A local nhưng không tự PASS. B storage Deferred, release sau PROFILE Final; không tự bắt đầu C.

Người dùng xác nhận Authentication Enhancement hoàn thành. Git xác minh đã merge; checkpoint cũ và [AUTH plan §14–16](AUTH_ENHANCEMENT_PLAN.md) vẫn ghi manual UX/proxy/metadata email hoặc multi-instance chưa đầy đủ. Đây là giới hạn bằng chứng lịch sử, không suy ra Auth chưa merge hoặc tự chạy lại AUTH Final. Không khẳng định baseline local trùng deployed commit.

## 2. Current State Audit

Khảo sát tĩnh source tại baseline, không chạy app/browser hoặc DB. [PROJECT_SPEC](PROJECT_SPEC.md), [ARCHITECTURE](ARCHITECTURE.md), [DATABASE](DATABASE.md), [API_SPEC](API_SPEC.md), [README](../README.md), [PRODUCT_ENHANCEMENT_PLAN](PRODUCT_ENHANCEMENT_PLAN.md) được đối chiếu phần liên quan. Một số mô tả Phase cũ trong Markdown đã lỗi thời; dùng source và phần Auth mới để xác định hiện trạng. Không cần mở lại PDF vì chưa sửa baseline MVP; các mở rộng đều ghi là đề xuất.

| Phân loại | Hiện trạng và bằng chứng | Tác động dự kiến |
| --- | --- | --- |
| Existing | `frontend/src/pages/Profile.jsx`: xem email/vai trò Việt hóa, sửa name, busy/success/error riêng; không avatar/tab/public/security. Admin và User cùng `/profile` | Thay bố cục Profile, giữ sửa tên |
| Existing | `backend/src/routes/auth.routes.js`, `controllers/auth.controller.js`: GET `/api/auth/me`, PATCH cùng URL chỉ nhận `{name}`; register/login trả `{user,token}` | Không phá consumer Auth cũ |
| Existing | `models/User.js`: name, email, passwordHash, role, authVersion; loginFailedAttempts, loginLockedUntil, loginLockEventId, loginRecoveryAcceptedEventId, loginAlertAttemptedAt, loginStateVersion; passwordResetTokenHash/ExpiresAt/RequestedAt; timestamps | Mở rộng embedded fields; mọi security field giữ kín |
| Existing | `context/AuthContext.jsx`: token trong sessionStorage, user trong React state; refresh qua auth/me; setUser; timer JWT, auth:expired/logout. `utils/auth.js` publicUser chỉ `_id,name,email,role` | Thêm profile state đồng bộ có kiểm tra session; không thêm Redux |
| Existing | `components/Navbar.jsx`: link “Hồ sơ”, “Quản trị”, logout; **không hiển thị tên hoặc avatar** | Thêm name/avatar mới, tránh giả định đã có |
| Reusable | Button/Input/Loading/ErrorMessage/EmptyState đã thực thi; styles.css slate/indigo/focus; MainLayout max-w-5xl | Không theo nhận xét TODO cũ trong Product plan |
| Reusable | PasswordField, PasswordRequirements, PasswordStrength, authValidation trong `features/auth`; AuthForm/RecoveryForm có busy/error/confirm/accessibility | Dùng field/helper, không nhúng cả form login/reset vào Profile |
| Reusable | `middleware/auth.js`: JWT HS256 2h, tải User từ DB, kiểm authVersion thiếu=0, requireAdmin; bcrypt cost12, validateAuth; `services/email.js` Brevo fetch adapter | Nền tảng quyền và bảo mật giữ nguyên |
| Reusable | `middleware/recoveryRate.js` consume MongoDB/HMAC; config authSecurity/recovery; `services/passwordRecovery.js` token SHA256/quota/cooldown/CAS rollback; `services/loginSecurity.js` revision chống stale login | Mở scope limiter và template, không tái dùng recoveryGuard nguyên xi cho endpoint khác |
| Requires Extension | `controllers/dashboard.controller.js`: savedCount (mọi registration), registeredCount, assignedCount, doneCount; tối đa5 deadline/recentTasks, lọc membership | Dùng lại công thức/count helper nhỏ, không gọi controller từ controller |
| Requires Extension | Team summary trong `controllers/team.controller.js` trả members `{_id,name,email}` qua query lean, leaderId/memberIds; Task API trả assigneeId, không populate User | Thêm link bằng ID có sẵn; avatar phải theo privacy; không cần đổi Task shape |
| Requires New Implementation | Profile data/API, avatar màu, public/privacy, activity/completion, admin counts, change password/email/logout-all | Chia A–F, chỉ làm khi được yêu cầu |
| Potential Conflict | Privacy email mặc định ẩn so với Team API hiện trả email; `publicUser` tên gọi dễ nhầm với public-profile serializer nhưng chứa email/role | Không dùng publicUser cho người khác; quyết định Q04 trước đổi Team contract |
| Potential Conflict | Axios client auto logout mọi 401 trừ login/register; current-password sai ở endpoint mới không nên vô tình logout | Dùng 400 cho current-password sai; 401 chỉ phiên không hợp lệ |
| Technical Debt | MemberList/TaskCard/TaskBoard và một số feature skeleton là TODO; UI thật nằm trong `pages/TeamDetail.jsx`. Không route `/admin`, không Task Detail riêng | Tích hợp tại page đang chạy, tránh tạo route/nút giả hoặc refactor cả module |
| Technical Debt | Dashboard load toàn bộ dữ liệu để count, team summary query theo từng đội; README/kiến trúc có đoạn lịch sử cũ | Profile mới dùng count/aggregate và batch; không mở rộng thành tối ưu toàn repo |

Registration có status saved/preparing/registered tự khai báo. Team có leaderId, memberIds; Task có teamId/assigneeId/title/description/status/dueDate/timestamps, không event log/completedAt. Admin thật hiện là `/admin/hackathons`, CRUD/lưu trữ mềm; chưa có quản lý người dùng hay API system statistics.

## 3. Product Vision

Personal: portfolio có nội dung tự khai báo và quản lý tài khoản. Public: xem thành viên qua ngữ cảnh đội/công việc, không directory/search/matching. Admin: quản lý tài khoản của mình và số liệu toàn hệ thống tối thiểu, CTA đến chức năng quản trị hiện hữu. Một User model, một Profile serializer/policy, shared Header/Avatar/Information; chỉ view và projection khác nhau. Admin dùng cùng edit/security nhưng có badge và overview riêng; không mặc nhiên vượt privacy hoặc membership.

## 4. Feature Scope PRO01–PRO20

| ID | Kết quả đề xuất | Mốc |
| --- | --- | --- |
| PRO01 | Header, Avatar fallback, tab, info card, loading/error/empty và desktop/mobile thống nhất | A |
| PRO02 | Initials Avatar +8 màu cố định, preview và đồng bộ | A |
| PRO03 | Name/email đọc; headline/bio/organization/major/location sửa; email chỉ đổi ở F | A |
| PRO04 | Skills chips, thêm/xóa, dedupe và giới hạn | A |
| PRO05 | GitHub/LinkedIn/Portfolio/Facebook hợp lệ | A |
| PRO06 | Preferred role và experience độc lập role user/admin | A |
| PRO07 | Saved/registered, teams/member/leader, assigned/done/rate | C |
| PRO08 | Registration records, đội hiện tại và Task snapshot; không giả event log | C |
| PRO09 | Required Profile Onboarding — supersedes Completion Indicator C; không percentage/score | G (thay C) |
| PRO10 | Change password có current password, policy cũ, revoke JWT/recovery | F |
| PRO11 | Change email xác minh Brevo, chỉ đổi sau verify, thông báo email cũ | F |
| PRO12 | Profile đọc của thành viên theo allowlist | D |
| PRO13 | Members/team_members/private và cờ email/social/activity | D |
| PRO14 | ProfileLink ở member/leader/assignee/task và self preview | D |
| PRO15 | Mutual teams chỉ giao tập membership hiện tại | D |
| PRO16 | Availability tự khai báo | D |
| PRO17 | Admin header/badge/info/privacy dùng chung; security chờ F | E |
| PRO18 | System counts có định nghĩa từ DB, không thành tích suy diễn | E |
| PRO19 | Quick action thật đến `/admin/hackathons` | E |
| PRO20 | Logout-all bằng authVersion; không session collection | F |

## 5. Out of Scope

PRO21 Admin Activity Log; full session/device management; 2FA; xóa tài khoản; chat/messaging; follow/friend; member recommendation/skill matching; tuyển thành viên; User Search Directory; quản trị User toàn diện; framework/global state mới/microservices. Không portfolio project/achievement collection, không tham gia/chiến thắng Hackathon suy đoán. Nếu cần sau này ghi Future Enhancement, không tạo CTA giả. Không thay đăng ký thủ công hoặc quyền Team/Task hiện hữu ngoài điều chỉnh email được duyệt riêng.

## 6. UI/UX Design

Giữ font hệ thống, slate-50/white/slate-900, indigo-700, emerald success, red error; card border slate-200, radius12–16, padding16 mobile/24 desktop, max-w-5xl. Đồng nhất màu/form Auth, không cần lặp hero gradient. Nội dung tiếng Việt, ưu tiên chữ và khoảng trắng, không animation/modal framework.

```text
PERSONAL /profile
+ Avatar | Tên / Headline / Tổ chức | [Chỉnh sửa] [Xem hồ sơ công khai]
| Vai trò chuyên môn · Trạng thái sẵn sàng | Hoàn thiện xx%
+ Tổng quan | Thông tin cá nhân | Hoạt động | Bảo mật | Quyền riêng tư
| Tổng quan: Giới thiệu + Kỹ năng + Liên kết | Số liệu cá nhân + gợi ý
| Thông tin: form chia nhóm cơ bản/chuyên môn/social, [Hủy] [Lưu]
| Hoạt động: Đã lưu/Đội hiện tại/Task gần đây, có phân trang
| Bảo mật: Đổi mật khẩu / Đổi email / Đăng xuất mọi thiết bị
| Riêng tư: visibility + 3 cờ hiển thị, giải thích phạm vi

PUBLIC /users/:userId
+ Avatar | Tên / Headline / Tổ chức / Vai trò / Availability
| Giới thiệu + Kỹ năng + Chuyên môn | Liên kết nếu được phép
| Activity/Statistics nếu được phép | Đội chung được phép
| Không có edit hoặc security controls; self có banner xem trước

ADMIN /profile (role=admin)
+ Avatar | Tên · [Quản trị viên] | Thông tin tài khoản
+ Tổng quan | Thông tin cá nhân (gồm Privacy); Bảo mật chờ F
| Tổng quan: System counts (gọn) | [Quản lý Hackathon]
| Edit/security dùng chung Personal; privacy trong nhóm thông tin cá nhân
```

Admin vẫn chỉnh privacy qua cùng form trong tab Thông tin cá nhân nếu có public portfolio; không ép thêm tab. Public chỉ nội dung đã cho phép; completion chỉ owner thấy. Email readonly tại A; đến F mới có CTA đổi email. Không hiện tab/chức năng chưa có trong từng mốc.

| Trạng thái | Hành vi |
| --- | --- |
| Loading | Loading shared, aria-busy; auth load trước Profile; section stats/activity load độc lập |
| Empty | Nội dung chưa bổ sung có hint cho owner; public bỏ block rỗng; activity rỗng có CTA route thật |
| Error | ErrorMessage/retry; lỗi lưu giữ input; lỗi stats không làm mất form; không tồn tại/không được xem cùng thông báo |
| Editing | Draft riêng so với saved data, lỗi sát field/aria-describedby, Hủy khôi phục; cảnh báo rời khi draft đổi nếu cần |
| Saving | Khóa form/action liên quan, một request, thông báo tiến độ; không khóa trang vô hạn |
| Success | role=status; dùng response server cập nhật state, không tự xóa message trước khi đọc được |
| Mobile | Header/2 cột thành1, tab wrap; chuỗi dài break-words/min-w-0; không tràn ngang; nút chạm ≥44px |

Nghiệm thu manual 390/1280px, 360/768px khi có tràn, zoom200%, keyboard/tab/focus, label/error không chỉ màu, nhập tiếng Việt/IME/paste, name dài. Public private/missing không phân biệt bằng UI; Guest chuyển login và quay lại URL nội bộ an toàn.

## 7. Frontend Architecture

- `pages/Profile.jsx`: shell theo role DB trong AuthContext, Personal/Admin overview khác nhau; `pages/PublicProfile.jsx` đọc riêng. `/profile` và `/users/:userId` đều nằm dưới ProtectedRoute. Giữ `/admin/hackathons`; không tạo `/admin` khi không có nhu cầu.
- `features/profile/`: ProfileHeader, ProfileTabs, ProfileInformationForm, SkillsInput, SocialLinksFields; sau đó AvatarColorSelector, ProfileCompletion, ProfileStatistics, ProfileActivity, PrivacyForm, AdminOverview. Chỉ tách component có chức năng thực, không tạo nhiều lớp wrapper.
- `components/Avatar.jsx`, `components/ProfileLink.jsx`: dùng trong Profile/Navbar/TeamDetail; Avatar là mới, chưa có để tái sử dụng. Avatar tính từ name/avatarColor tại local, không request riêng; ProfileLink chỉ tạo tại D.
- `api/profile.js` dùng Axios hiện tại; query/local state/effect có AbortController như TeamDetail. AuthContext giữ identity `_id,name,email,role` cùng `profile` owner state khi cần; GET Profile cung cấp dữ liệu đầy đủ. Không lưu bản full Profile vào sessionStorage.
- Sau save name/avatar, merge identity subset từ own DTO vào AuthContext và cập nhật own page; refresh auth/me cũ chỉ merge identity, không vô tình làm mất avatar. Khi login/reload, tải own Profile một lần cho identity extras; lỗi tải extras dùng initials, không phá login. Giữ auth/me và login/register response shape cũ để không làm thay đổi contract Auth chỉ vì avatar.
- Mọi kết quả save/fetch phải kiểm tra token/userId hiện hành trước setUser/state: response cũ sau logout hoặc đổi tài khoản không phục hồi session hay avatar cũ. Avatar không blob/file/network riêng.
- `/users/<self>` vẫn render **public projection**; gọi policy với viewer giả lập member không chung đội cho preview members. Với team_members/private, self preview nêu rõ bị ẩn đối với member thông thường; không lấy private DTO để giả preview. Owner tự xem tài khoản đầy đủ tại `/profile`.
- ProfileLink đặt tại UI thật `pages/TeamDetail.jsx` cho member, badge leader, assignee trong card/form preview; Task Detail chưa có route nên chỉ tích hợp khi chi tiết được render tại đây, không dựng một màn hình mới. `/profile` có nút preview. Navbar thêm Avatar+name rút gọn, accessible label đầy đủ.
- 404 invalid visibility/missing thống nhất, ID sai 400; không frontend role check làm authorization. Axios 401 dành cho session hết hạn; current password sai dùng400 (§9). Không request security API tự động khi mount.

## 8. Database Design (đề xuất)

Mở User bằng embedded `profile`, `privacy` (subschema `_id:false`). Giữ toàn bộ account/security hiện hữu và unique lowercase email. Không tạo Profile collection; không lưu binary/Base64/count/completion. Các default phải có fallback serializer cho cả lean/plain legacy document; không phụ thuộc riêng Mongoose defaults. Không bulk migration bắt buộc.

| Field | Type/default | Ràng buộc đề xuất |
| --- | --- | --- |
| name/email/role | Giữ hiện tại | name trim1–100; email lowercase/trim≤254/unique; role user/admin readonly |
| profile.headline | String `''` | Optional, trim≤120 |
| profile.bio | String `''` | Optional plain text≤2000, giữ xuống dòng |
| profile.organization/major | String `''` mỗi field | Optional trim≤120 |
| profile.location | String `''` | Optional trim≤100, địa điểm khái quát, không yêu cầu địa chỉ |
| profile.preferredRole | String `''` | `''/frontend/backend/fullstack/mobile/ai_ml/data/designer/product/business/other`; chỉ vai trò chuyên môn |
| profile.experienceLevel | String `''` | `''/beginner/intermediate/advanced`, tự đánh giá |
| profile.availability (D, chưa triển khai A) | String empty | looking_for_team/available/has_team/unavailable; tự khai báo |
| profile.skills | String[] `[]` | ≤20, mỗi item trim1–40; NFC, dedupe không phân biệt hoa thường; giữ nhãn nhập đầu tiên |
| profile.socialLinks | Embedded, các String `''` | github/linkedin/portfolio/facebook; mỗi URL≤2048; empty để xóa |
| profile.avatarColor | String indigo | Enum8 màu §11, legacy fallback indigo; không initials/metadata |
| privacy.visibility | String `team_members` | `members/team_members/private`; đề xuất an toàn cho cả user cũ/mới |
| privacy.showEmail/showSocialLinks/showActivity | Boolean false mỗi cờ | Kiểu boolean thật; showActivity điều khiển cả history và stats |
| emailChangePending (F) | Embedded absent, select:false | tokenHash, newEmail, originalEmail, authVersionAtRequest, requestedAt/expiresAt; hash ngẫu nhiên xác định claim, không plaintext token/requestId riêng |
| emailChangeRequestedAt (F) | Optional Date, select:false | Cooldown60s độc lập pending; giữ timestamp khi send fail/cancel, không notification marker |
| profileRevision | Integer0 nội bộ | CAS chống ghi đè edit/privacy/avatar; không phải RBAC/authVersion |

Tất cả profile fields optional trừ account fields cũ; không nhận null. Với PATCH, field thiếu giữ nguyên, `''`/`[]` xóa optional; không nhận null/bất kỳ key lạ/đường dẫn `$` hoặc dấu chấm. Nested socialLinks patch theo key, array skills thay cả mảng; các profile string mới đếm UTF-16 length giống maxlength hiện có. Không dùng normalize với password. Profile validator whitelist tách Auth validator chỉ hỗ trợ name/email/password.

URL dùng URL parser, chỉ HTTPS, không credentials/javascript/data/file; GitHub/LinkedIn/Facebook chấp nhận tên miền gốc github.com/linkedin.com/facebook.com tương ứng và subdomain đúng ranh giới dấu chấm; Portfolio HTTPS hostname hợp lệ, từ chối localhost/IP literal. Không backend fetch URL. Render text qua JSX, link target=_blank rel=noopener noreferrer. Không dangerouslySetInnerHTML, không nhận HTML bio hoặc remote avatar URL.

Owner DTO chọn rõ `_id,name,email,role,profile,privacy,createdAt,updatedAt,revision`; avatarColor serialize enum an toàn. Public DTO chọn `_id,name,profile:{headline,bio,organization,major,location,preferredRole,experienceLevel,availability,skills,avatarColor}` và các block được phép. Không dùng `publicUser` hiện tại cho Public Profile. `privacy`, account timestamps/role, security/internal fields không có ở public. Admin badge chỉ trong owner Admin Profile, không công khai RBAC.

Index: giữ email unique, Team unique `(hackathonId,memberIds)`, Registration unique `(userId,hackathonId)`, Task teamId. Đề xuất index sparse `emailChangePending.tokenHash` unique để lookup verify, không TTL trên User (TTL có thể xóa tài khoản); kiểm hạn tại query và unset khi dùng/hết hạn lúc request tiếp. Q06 không tạo notification marker/retry/outbox; không có TTL index trên User. Team memberIds và Task assigneeId/teamId index chỉ thêm nếu query plan thực tế chứng minh cần ở C/D, không indexing mọi profile field. Không unique pending email để tránh giữ chỗ; unique email chính quyết định lúc verify.

Query mới: countDocuments/aggregate, batch $in membership IDs, Map join; không populate toàn bộ User. Activity có limit/cursor, không load mọi record. Profile info và avatar update chỉ `$set` allowlisted dotted fields kèm revision; không save nguyên document cũ có thể ghi đè privacy/security.

## 9. API Contracts (đề xuất, chưa cập nhật API_SPEC)

Prefix `/api`, Bearer token; `{data:...}`; lỗi `{message:...}`. ID chuỗi ObjectId, ngày ISO UTC; DELETE200 `{data:null}`. Tất cả Profile/security response `Cache-Control: no-store`; không query lạ. 400 invalid input/ID, 401 session, 403 role, 404 không tồn tại/không được xem, 409 duplicate/revision conflict, 413 quá lớn, 415 sai file type, 429 limiter+Retry-After, 503 DB/provider/config không khả dụng; 500 lỗi nội bộ che chi tiết. Mỗi API dưới đây áp dụng các lỗi có liên quan, không trả stack/provider payload/token/hash.

Giữ GET/PATCH `/auth/me` cũ và login/register nguyên shape; PATCH cũ chỉ sửa name, phải tăng profileRevision khi A được triển khai để không vượt CAS. Các API Profile riêng cần DTO khác và privacy nên không mở rộng auth/me thành API công khai. Không tạo GET `/profile/me/statistics`: owner dùng Dashboard mở rộng cộng thêm trường ở C (§12). Thêm routes độc lập cho Profile/Public/Admin.

| Method/URL | Auth/quyền | Request | Success data và DB operations | Validation/lỗi riêng |
| --- | --- | --- | --- | --- |
| GET `/profile/me` | Login, owner từ req.user | Không body/query | 200 OwnerDTO; User projection theo ID | Legacy fallback; 401/503 |
| PATCH `/profile/me` | Login, owner | `{revision,name?,profile?:{headline?,bio?,organization?,major?,location?,preferredRole?,experienceLevel?,skills?,socialLinks?,availability?,avatarColor?}}` | 200 OwnerDTO; atomic allowlist update+inc revision | Ít nhất1 field ngoài revision; §8; email/role/privacy/internal key400; stale409 |
| GET `/profile/me/activity` | Login, owner | `kind=registrations/teams/tasks`, `limit`1–20 default10, `cursor` optional opaque bounded | 200 `{items,nextCursor}`; query theo §12 | kind required, cursor validate400; chỉ dữ liệu hiện có |
| PATCH `/profile/me/privacy` | Login, owner | `{revision,visibility?,showEmail?,showSocialLinks?,showActivity?}` | 200 OwnerDTO; CAS privacy+revision | Boolean/enum đúng, ít nhất1 thay đổi; stale409 |
| GET `/users/:userId/profile` | Login, policy §10 | Không body/query | 200 PublicDTO; User allowlist, common-team query; optional stats/activity/mutualTeams | Owner được xem PublicDTO ở mọi visibility; preview riêng GET /profile/me/preview chỉ dùng chính tài khoản và ngữ cảnh không chung đội; forbidden/missing404, bad ID400 |
| GET `/admin/statistics` | authenticate+requireAdmin | Không body/query | 200 SystemStats §12, count collections | User403; không trả records hoặc email |
| POST `/auth/change-password` | Login, owner, limiter | `{currentPassword,newPassword}` | 200 null; bcrypt verify/hash, CAS security update §13 | current sai400; new policy/reuse400; stale security409 |
| POST `/auth/change-email` | Login, owner, limiter+quota | `{currentPassword,newEmail}` | 200 `{message,expiresAt}`; claim pending hash rồi gửi Brevo | duplicate409, current sai400, disabled/delivery503, quota429; chưa đổi email |
| POST `/auth/verify-email-change` | Token là credential giới hạn; không yêu cầu JWT để mở mail khác thiết bị | `{token}` | 200 null; atomic match pending/version/expiry/current email rồi đổi email+revoke | invalid/used/expired400 chung; uniqueness409; limiter429; chỉ POST consume |
| POST `/auth/logout-all` | Login, owner, limiter | `{}` | 200 null; CAS `$inc authVersion`, loginStateVersion; §13 | stale session401/409; không Session collection |

PublicDTO đã duyệt D: `{_id,name,profile:{...,socialLinks?},email?,sharedStatistics?,sharedActivity?,mutualTeams,hasMoreMutualTeams}`. `profile.socialLinks` chỉ có khi showSocialLinks=true; các block `?` **bị omit** nếu không cho phép, không null/count che giấu lỏng lẻo. `mutualTeams` là `[{_id,name}]` của giao tập hợp lệ, tối đa10, thêm `hasMoreMutualTeams` nếu cần; không trả memberIds/email/task. Public activity chỉ tối đa5 summary được phép (§12), không tạo thêm public activity API cho MVP. Owner preview không có mutualTeams với chính mình.

Dashboard giữ các key cũ/deadline/recent shape, chỉ thêm `teamCount,ledTeamCount,completionRate` vào data; không body/query mới. `completionRate` là assigned Task done rate, khác Profile completion. Xác nhận thay đổi additive này tại Q05; nếu không duyệt thì C dùng own statistics endpoint riêng và giữ Dashboard nguyên trạng, không làm cả hai.

Backward compatibility: auth DTO cũ nguyên, Team/Task giữ IDs; Team email là thay đổi contract có chủ đích cần Q04, không âm thầm. Không bắt client cũ gửi revision vào auth/me; handler name cũ atomic tăng revision. Mọi Profile PATCH mới yêu cầu revision từ GET. Account Security dùng CAS security riêng, không phụ thuộc revision Profile.

## 10. Privacy & Authorization Matrix

Đề xuất default **team_members**, email/social/activity=false cho user cũ và mới; owner chọn bật members có giải thích. Members chỉ tài khoản đã đăng nhập, không phải Internet-public. Team member phải có ít nhất1 Team hiện tại chứa cả viewer và owner trong memberIds; leaderId đơn lẻ không thay membership. Admin không bypass. Q04 đã chọn team_members và ba cờ false; public enforcement/Team email filtering chỉ ở D, chưa có tại A.

| Người xem | members | team_members | private | Sửa profile/security | System counts |
| --- | --- | --- | --- | --- | --- |
| Guest | 401 | 401 | 401 | Không | Không |
| User đăng nhập khác | Allowlist | 404 nếu không chung đội | 404 | Không | Không |
| Thành viên chung đội hiện tại | Allowlist | Allowlist | 404 | Không | Không |
| Owner | Own API và PublicDTO cho phép | Own API và PublicDTO cho phép | Own API và PublicDTO cho phép | Chỉ chính mình | Chỉ nếu admin |
| Admin xem người khác | Như User | Cần chung đội | 404 | Không | Được qua API riêng |

Sau kiểm visibility, showEmail/socialLinks/activity chỉ bổ sung vào allowlist khi true; không tiết lộ settings vì sao thiếu. Private Account: email mặc định, privacy/settings, saved records, full task details chỉ owner/endpoint nghiệp vụ vốn đã có quyền. Internal Security: passwordHash, reset/pending token hash/expiry, authVersion, lock/fail/revision/limiter/metadata **không trả**, kể cả own Admin DTO. Tách serializer từng mục đích, không trả full doc rồi UI ẩn; lean không chạy toJSON nên phải explicit projection+mapping.

Mutual Teams lọc `memberIds:{$all:[viewerId,ownerId]}`; không dựa một phía hoặc Admin. Public profile cho phép không đồng nghĩa được xem mọi đội/Task của owner. Activity chỉ hiện team/task của **đội chung mà viewer hiện có quyền**; registration/saved riêng không bao giờ đưa vào Public. Public statistics chỉ `teamCount,assignedCount,doneCount` tính trong đội chung, gắn nhãn “Trong đội chung”; không public tổng owner/saved/registered vì có thể tiết lộ đội/hoạt động ngoài quyền. Nếu không chung đội: omit sharedStatistics/sharedActivity dù showActivity=true, không suy luận toàn bộ tài khoản.

PROFILE-Q04 APPROVED: `showEmail` áp dụng cả Team response cho người khác. Trong team summary, owner thấy email mình; người khác chỉ thấy khi profile visibility cho viewer và showEmail=true; email bị omit khi ẩn. UI member/select/confirm đổi sang name/ID fallback, không phụ thuộc email; thêm thành viên vẫn bằng email nhập chính xác, không thêm search. Hành vi tìm-thêm đã tồn tại có thể xác nhận sự tồn tại tài khoản, không hứa chống enumeration toàn hệ thống. Đây là thay đổi field optional đã được Q04 phê duyệt; mọi Team mutation dùng cùng serializer, không trả lại email ẩn qua alternate DTO.

Áp dụng cùng policy ở avatar, public DTO và optional email Team; kiểm quyền trước query count/activity. Policy đọc membership và privacy hiện hành từng request; không cache DTO giữa user. Khi membership đổi trong lúc request chạy, quyền tính tại thời điểm query; dữ liệu đã xem/tải không thể thu hồi. Avatar initials dùng summary đã được backend kiểm policy, không có endpoint ảnh; Profile privacy không thu hồi các tài nguyên nghiệp vụ mà viewer đã có quyền theo contract Team.

## 11. Simplified Avatar System — PROFILE-Q03 APPROVED

PRO02 tại PROFILE A: Shared Avatar hình tròn, tối đa hai Unicode grapheme: chữ đầu từ đầu và cuối name, một từ lấy chữ đầu. Trim/tách whitespace, hỗ trợ tiếng Việt, Unicode (Intl.Segmenter), uppercase rồi giới hạn2 grapheme; name invalid dùng “?”. Không lưu initials.

profile.avatarColor: String enum, default/fallback indigo. Tám background cố định: indigo #4F46E5, blue #2563EB, emerald #059669, orange #EA580C, rose #E11D48, violet #7C3AED, cyan #0E7490, slate #475569. Chữ đen cho emerald/orange; chữ trắng cho sáu màu còn lại; implementation kiểm relative luminance contrast≥4.5:1. Không màu/CSS class/HTML tùy ý.

Avatar nhận name/avatarColor/size/accessible label; fallback enum an toàn. Avatar cạnh tên aria-hidden nếu trùng nội dung; độc lập có label. Profile/Navbar tích hợp A; Team member/leader/Task assignee/Public tại D theo privacy; Admin reuse E. Không API riêng mỗi avatar.

Tab Thông tin cá nhân có preview và8 swatch tròn, native radio group/label từng màu, Tab/arrow/Space, focus rõ và dấu check/border selected, không chỉ màu. Chọn đổi draft ngay; Lưu mới PATCH own Profile với revision; Hủy khôi phục saved color. Response server đồng bộ AuthContext/Navbar; reload đọc lại màu; không đổi JWT/auth state.

Upload/Cloudinary/Object Storage/image processing/multipart/signed URL/metadata/storage reference/cleanup/file preview/dependency/env ảnh: **Deferred — Future Enhancement riêng**, chưa hoàn thành, không release gate. Không API upload/download/delete.

## 12. Statistics & Activity Design

| Số liệu owner | Nguồn/filter | Ý nghĩa, archive/delete, tái dùng |
| --- | --- | --- |
| savedCount | Registration userId=owner, mọi status | Tổng bản ghi đã lưu gồm preparing/registered; không chỉ status=saved. Giữ khi Hackathon archived; bỏ lưu giảm count; Dashboard đã có |
| registeredCount | Registration userId=owner,status=registered | Tự khai báo đăng ký, không actual participation; archived vẫn tính; Dashboard đã có |
| teamCount | Team memberIds chứa owner | Số đội hiện đang thuộc, gồm leader, không lịch sử đã rời; archived Hackathon vẫn giữ đội |
| ledTeamCount | Team memberIds chứa owner và leaderId=owner | Số đội quản lý hiện tại; không cộng thêm vào teamCount để tránh đếm đôi |
| assignedCount | Task assigneeId=owner, teamId thuộc đội hiện tại | Tổng Task hiện được giao; delete/reassign làm thay đổi; Dashboard đã có |
| doneCount | Filter assigned trên và status=done | Trạng thái hiện tại, không completedAt hoặc thành tích; Dashboard đã có |
| completionRate | round(doneCount/assignedCount×100), rỗng=0 | Hiển thị kèm mẫu số/empty; không lưu DB |

Chỉ owner xem tổng số liệu cá nhân, kể cả admin xem người khác cũng không dùng owner endpoint. Public chỉ số trong đội chung theo §10, không dùng Dashboard owner toàn cục rồi cắt ở frontend. Không thêm “đã tham gia”, “đã thắng”, “đã hoàn thành Hackathon”.

Tái sử dụng bốn count semantics và membership filter Dashboard. Nếu tách helper nhỏ `services/personalStatistics.js` thì chỉ phần được Profile/Dashboard dùng thật; không refactor deadlines/recent không liên quan. Count/aggregation trên server, không fetch tất cả để count. Giữ tối đa5/sort deadline/recent cũ. Tránh N+1 summary bằng batch Hackathon/User IDs và projection tối thiểu.

Activity API trả từng kind để đơn giản cursor: sort `updatedAt` giảm, `_id` giảm làm tie-break, cursor chứa cặp này, limit≤20, lấy limit+1. Registration item `{_id,status,createdAt,updatedAt,hackathon:{_id,title,archived}|null}`; Team item `{_id,name,relationship:leader/member,createdAt,updatedAt,hackathon:{_id,title,archived}|null}`; Task item `{_id,title,status,updatedAt,team:{_id,name}}` lọc assignee+membership. Parent thiếu trả summary null/“Không còn dữ liệu”, không populate thêm quyền; archived chỉ label, không link public detail archived. User bỏ lưu/xóa Task không còn bản ghi; timestamps là lần sửa record, **không** lịch sử chuyển status hoặc ngày join/completed. UI gọi “Hoạt động hiện có”, “Đội hiện tại”, không dựng audit log. Public activity chỉ summary team/task của đội chung, không description/deadline/email; tối đa5, không registration.

Profile Completion PRO09 chỉ ở C, tính trực tiếp: Name10 + Headline10 + Bio20 + Organization10 + Major5 + Location5 + Preferred Role10 + Experience Level5 + Skills15 + Social Links10 =100%. Skills ít nhất1, social ít nhất1 URL hợp lệ. Không tính privacy/availability/avatarColor/avatar mặc định; không lưu DB, không triển khai completion tại A.


Admin SystemStats: `userCount`=mọi User gồm admin; `hackathonCount`=mọi Hackathon; `visibleHackathonCount`=archived=false (không gọi “đang diễn ra”); `archivedHackathonCount`=archived=true; `teamCount`=mọi Team; `registrationRecordCount`=mọi Registration **còn tồn tại**, mọi status; `taskCount`=mọi Task còn tồn tại. Không gọi registrationRecordCount là tổng lượt từng ghi nhận vì không có log sau delete. Count endpoint chỉ admin; không danh sách private records, không task completion system rate. Overview ưu tiên user/visible/archived/team, các count còn lại dòng phụ; Quick Action duy nhất `/admin/hackathons`.

## 13. Account Security Design

### Change Password — PRO10

Password mới giữ policy repository: ASCII printable `!`–`~` không space, có letter a–z/A–Z + digit + special, ít nhất8 ký tự, tối đa72 byte. Không normalize/trim password; strength là gợi ý không phải policy. Current password dùng bcrypt.compare với hash đã select rõ, không ép composition mới lên legacy; giữ giới hạn input legacy8 ký tự/72byte, không từ chối password cũ chỉ vì Unicode/không có special. FE currentPassword không checklist/strength, newPassword dùng PasswordField/Requirements/Strength, confirmPassword chỉ FE, không gửi BE.

Authenticate → limiter → validate shape → load security snapshot → bcrypt.compare current → từ chối reuse bằng bcrypt.compare new/current hash → hash12 → CAS `_id,passwordHash,authVersion` (legacy0/missing). Atomically đổi passwordHash, inc authVersion/loginStateVersion; clear reset token/hash/expiry/requestedAt, clear pending email, clear login counters/lock/event và accepted marker cũ. Không dùng save snapshot có thể hồi sinh stale lock. CAS fail409 yêu cầu tải lại/đăng nhập; old JWT401 sau thành công. Frontend logout ngay khi nhận200, xóa secret inputs và chuyển login kèm thông báo, không tự cấp JWT mới. Race login/reset/recovery phải có test DB, không chỉ mock bcrypt.

### Change Email & Verification — PRO11

Flow: login → nhập newEmail/currentPassword → normalize email theo Auth → so trùng hiện tại và email unique → claim pending → Brevo verify tới email mới → người dùng mở `/verify-email-change#token=...` → đọc token vào memory và xóa fragment ngay → người dùng bấm xác minh POST → CAS đổi email → thông báo email cũ → logout/đăng nhập lại bằng email mới. GET/link scanner không consume; trang verify không tải tài nguyên bên thứ ba, no-referrer/no-store; token không storage/log/query/history.

Pending trên User: `newEmail,originalEmail,tokenHash,requestedAt,expiresAt,authVersionAtRequest`; 32 random bytes hex64, SHA256 hash, TTL15phút, single use. Một pending/user; request mới chỉ thay pending cũ sau current-password verification và quota/cooldown; không giữ chỗ unique email. Nếu gửi verify thất bại, CAS theo hash/authVersion/email restore pending trước nếu còn hợp lệ, giữ quota/cooldown chống retry storm; không đổi email chính. Response503 chung, không trả token/link/provider detail. Timeout có thể mail đã accepted nhưng pending bị rollback: UI hướng dẫn yêu cầu lại sau cooldown; link không có pending hợp lệ không sử dụng được.

Quota đề xuất: request đổi email3/giờ/user và3/giờ/newEmail chuẩn hóa (HMAC), cooldown60s/user; source5/15phút. Verify10/15phút/source; giới hạn token malformed trước lookup. Notification chỉ gửi sau verified CAS thắng, bị giới hạn gián tiếp bởi pending request quotas; không chiếm password-recovery bucket, không hứa provider delivery. Change password5/15phút/user và10/source; logout-all10/15phút/user. Tái dùng consume/AuthRateLimit HMAC, TTL cleanup; DB limiter lỗi503 fail closed. Không dùng req.ip/header tùy ý, giữ socket-only hiện tại cho tới khi xác minh Render proxy; có thể gom nhiều người sau proxy nên release phải kiểm chứng topology, không sửa trust proxy trong Profile theo phỏng đoán.

Verify không cần JWT: token chỉ cho phép thay email đã ghi pending. Tìm hash chưa hết hạn; CAS trên pending hash/expiry, originalEmail=email hiện tại, authVersion snapshot và passwordHash snapshot khi cần; unique index email chặn race giữa hai account. Trong một update đổi email, unset pending+mọi reset token, inc authVersion/loginStateVersion. Reset/change password khi pending phải unset pending; logout-all cũng hủy pending theo đề xuất để revoke yêu cầu đang treo. Request pending mới phải CAS cùng security snapshot để không hồi sinh sau logout/reset. Duplicate key409 khi verify, email cũ vẫn giữ, token chưa consume (có thể retry trong TTL); không rollback email sau update thắng. Không chấp nhận client userId/role/email cũ làm thẩm quyền.

Recovery liên quan: sau đổi email chỉ email mới được lookup forgot; mọi reset token cũ bị hủy. Bổ sung CAS filter `email` vào passwordRecovery claim/rollback khi F triển khai, vì version snapshot có thể bị đọc sau email đổi nhưng email lookup là cũ; bảo đảm không ghi token cho địa chỉ không còn sở hữu. Reset handler cũng hủy emailChangePending. Race forgot/reset/login/change-email/verify phải xác minh DB test riêng.

Brevo dùng `sendEmail` hiện hữu; thêm template “Xác minh email mới” và “Email tài khoản đã thay đổi”, escape nội dung name/URL, origin allowlist HTTPS (localhost dev được phép); không tái dùng recovery token/template nguyên xi. Template viết trong code như hiện tại, không bắt tạo Brevo hosted-template ID hoặc provider mới. Config email chung cần tách nhỏ khỏi `PASSWORD_RECOVERY_ENABLED` nếu email change bật độc lập; **không bắt recovery phải bật** để đổi email. Giữ behavior recovery disabled hiện có. Env mới đề xuất `EMAIL_CHANGE_ENABLED=false`, `EMAIL_CHANGE_ORIGIN` (frontend origin), `EMAIL_CHANGE_TTL_MINUTES=15`; quota/cooldown ban đầu config giới hạn cố định. Dùng lại BREVO_API_KEY/EMAIL_FROM_NAME/EMAIL_FROM_ADDRESS/EMAIL_TIMEOUT_MS/AUTH_RATE_KEY_SECRET, không env thật trong Planning.

Thông báo email cũ gửi sau commit. Nếu fail/quota cạn, email mới đã là canonical và JWT đã revoke; không báo đổi email thất bại để user lặp thao tác, không rollback account. Q06 APPROVED: chỉ best-effort notification sau commit, không marker/retry/outbox/queue/worker. Crash sau commit trước gửi có thể mất thông báo; provider accepted không đảm bảo delivered. Không rollback canonical email hoặc báo thay đổi thất bại nếu notification fail. Nội dung email cũ không chứa credential/token/link tự đổi lại. Pending/cooldown fields select:false và không DTO.

### Logout All Devices — PRO20

POST login chủ động, confirm UI đơn giản. CAS authVersion hiện tại → inc version/loginStateVersion, unset emailChangePending; không Session collection/device list, không đổi password/login lock. Reset token giữ nguyên vì recovery không phải JWT và có thể cần dùng khi mất tài khoản; nêu rõ “đăng xuất mọi phiên”, không hứa hủy mọi liên kết recovery. Logout current tab ngay khi200; các thiết bị khác bị401 ở request kế tiếp, không push/WebSocket. DB fail giữ phiên và báo retry; response network lost sau DB success sẽ dẫn401 request kế tiếp. 2h expiry/HS256/sessionStorage giữ nguyên.

## 14. Implementation Phases

Đề xuất giữ A → C → D → E → F → G → Final (B Deferred) để thuận review. C sau A; E có thể triển khai sau A nếu được yêu cầu, nhưng chưa mở quyền làm song song hoặc tự chuyển. Privacy schema/default/serializer được đặt từ A, public read chỉ mở ở D để tránh publish trước policy. F bổ sung security controls dùng chung cho Personal/Admin; E chưa có F không hiển thị nút security giả.

Gate chung mỗi mốc: có yêu cầu rõ ràng + quyết định phụ thuộc đã duyệt; chỉ đúng PRO đã chọn; syntax/module/import/build phù hợp; ghi trạng thái implementation và phần verification chưa chạy. Trong A–F ưu tiên implementation, targeted tests sớm chỉ cho bảo mật/regression nghiêm trọng; không full suite từng mốc. Kiểm chứng DB/E2E/nghiệm thu đầy đủ tập trung Final theo yêu cầu lượt này; không ghi PASS hoặc “đã nghiệm thu” khi còn hoãn. Build trước bàn giao mốc có frontend, bảo mật không publish trước targeted negative checks.

| Mốc / mục tiêu | Dependencies / FE | BE / DB / API | Files / env | Acceptance / risk / completion gate |
| --- | --- | --- | --- | --- |
| A Foundation & Personal (PRO01/02/03/04/05/06) | Duyệt Q01/Q02/Q04/Q08; AvatarColorSelector/Avatar và shared header/tabs/form, skills/social; identity sync | Embedded profile/privacy fallback+revision; own GET/PATCH; old name update tăng revision; no public read | User, profile controller/router/validator/serializer; Profile.jsx, features/profile, api/profile, AuthContext/Navbar, app.js; **không env mới** | Legacy login/edit name vẫn chạy; whitelist/depth/type/URL/role injection bị chặn targeted; default team_members; syntax/build; DTO không security. Full DB/UI acceptance hoãn Final, không tự sang B |
| B Avatar Storage — Deferred | Future Enhancement riêng | Không API/schema/storage hiện tại | Không files/dependency/env | Chưa hoàn thành, không release gate |
| C Statistics/Activity (PRO07/08/09) | A; Q05; completion100%, cards/lists, phân trang | Reuse count formulas; Dashboard additive; own activity bounded; không lưu stats | dashboard.controller, personalStatistics service khi cần, activity controller, ProfileActivity; models không thêm nghiệp vụ; **không env mới** | Định nghĩa saved/registered/done chính xác, archived vẫn count, không event log giả; module/build; tránh N+1. DB accuracy tập trung Final |
| D Public/Privacy (PRO12–16) | A+C; Q04; Public page, PrivacyForm/Availability, ProfileLink ở TeamDetail | Public allowlist+visibility/mutual teams/restricted activity; Team email conditional theo quyết định; profile/privacy APIs | PublicProfile, App, TeamDetail, profile policy/serializer, team.controller; **không env mới** | Targeted access matrix/security ở local/unit và DB test cần cho publish; admin không bypass; private/missing thống nhất; build. Risk Team email compatibility/cache; không public nếu policy chưa chứng minh |
| E Admin (PRO17–19) | A+C/D theo thứ tự đề xuất; Q07; shared tabs + AdminOverview | GET admin stats requireAdmin, counts không records; không User admin CRUD | admin controller/router/service nhỏ, AdminOverview, Profile shell; **không env mới** | User403, admin counts định nghĩa đúng, chỉ CTA route tồn tại, build/module; quyền overview không cho Team bypass |
| F Security (PRO10/11/20) | A; Q06 và Auth audit; ChangePassword/Email/LogoutAll, VerifyEmailChange page | Auth routes/services, pending fields/index, CAS/quotas/templates, recovery/reset adjustments | auth/recovery/login liên quan, email/config, User/server index init, api client nếu cần; env §13 | Policy legacy/current đúng; security fields kín; targeted negative/token/CAS tests trước publish, build/module; provider mock trước mail thật. DB races/delivery/UI đầy đủ tại Final; proxy còn open thì chưa release |
| G Onboarding & UX (ADJ-P01–06) | F; G01–G12 approved; wizard4 bước/ProfileFields+PrivacyControls/Avatar dropdown/standalone security | New registration false/legacy missing true, authenticated identity additive, business onboarding guard, completion persisted-validation/CAS/idempotence | User/auth/profile/routes/context/navbar/layout; no env/dependency | G-T01–11 §26, required fields không formula100%, Security/Recovery/Verify vẫn cho incomplete, build; Final chỉ sau G và yêu cầu riêng |
| Final Essential Acceptance | A/C/D/E/F/G đã được yêu cầu/triển khai; B Deferred; test DB riêng, mailbox/quota email được cho phép, Q01–08 đã giải quyết theo scope | §16; sửa bug đúng phạm vi, không mở feature mới | tests/scripts profile và regression bị ảnh hưởng; docs checkpoint/plan; **không env mới**, dùng cấu hình test ngoài Git | Ma trận critical PASS, production build, manual UX xác nhận; mọi pending ghi rõ; không tự deploy/commit/merge. Thiếu điều kiện chỉ đánh dấu blocked nhóm đó |

Các mốc chưa triển khai nên tiêu chí trong bảng là kế hoạch, không kết quả. “Implementation Completed — Verification Pending” khác “Accepted/Release Ready”. Đề xuất release một gói sau Final để không có public/private/security dở dang; không tự release A riêng; chỉ release sau Final theo Q08.

## 15. File Change Plan

| Nhóm | File dự kiến sửa/tạo khi được phép | Lý do / người phối hợp |
| --- | --- | --- |
| Planning hiện tại | Chỉ `docs/PROFILE_ENHANCEMENT_PLAN.md`, `docs/PROGRESS.md` | Đề xuất và checkpoint; không sửa API_SPEC/DATABASE/ARCHITECTURE khi chưa duyệt |
| FE shared/routes | `src/pages/Profile.jsx`, thêm `PublicProfile.jsx`, `VerifyEmailChange.jsx`; `components/Avatar.jsx`, `ProfileLink.jsx`; `App.jsx`, `Navbar.jsx`, `context/AuthContext.jsx`, thêm `api/profile.js` | TV1 route/layout, TV2 Auth/Axios; thông báo trước sửa App.jsx |
| FE profile | `src/features/profile/{ProfileHeader,ProfileTabs,ProfileInformationForm,SkillsInput,SocialLinksFields,AvatarColorSelector,ProfileCompletion,ProfileStatistics,ProfileActivity,PrivacyForm,AdminOverview,ChangePasswordForm,ChangeEmailForm}.jsx` | Tạo theo mốc, chỉ tách phần thật sự cần; không blanket skeleton |
| FE integration | `pages/TeamDetail.jsx`, `pages/Dashboard.jsx` nếu count UI đổi; giữ MyHackathons/AuthForm/RecoveryForm nếu không trực tiếp ảnh hưởng | TV3/TV4 phối hợp; không dùng TODO MemberList/TaskCard làm nguồn UI thật |
| BE Profile | `models/User.js`; thêm `routes/profile.routes.js`, `routes/userProfile.routes.js`, `controllers/profile.controller.js`, `utils/validateProfile.js`, `utils/profileSerialization.js`, `services/profileAccess.js` | Owner TV2/security, module router riêng; policy một nơi |
| BE stats | dashboard/admin statistics/Team controller theo Q04 | Không service/avatar/multipart/storage |
| BE security | `routes/auth.routes.js`, auth/recovery controllers, `services/email.js`, `passwordRecovery.js`, security config/limiter; thêm email-change/account-security service vừa đủ | CAS với login/reset, giữ existing provider; không tạo general event/session system |
| Chung/cấu hình | app.js/server.js khi API/index triển khai, email env F nếu cần | Thông báo trước shared file; không image dependencies hoặc avatar env |
| Final/doc duyệt | Backend node:test + HTTP DB scripts, FE validation/unit hiện có; API_SPEC/DATABASE/ARCHITECTURE chỉ sau quyết định được duyệt và implementation tương ứng | Không sửa test baseline để che lỗi; chứng cứ test vào plan/checkpoint, không nhiều report trùng |

Tên file mới là dự kiến, có thể gộp helper đơn giản nếu tránh file quá nhỏ; role folder/owner theo ARCHITECTURE/TEAM_ASSIGNMENT không đổi. Không tự phân công người cụ thể khi chưa có xác nhận nhóm.

## 16. Testing Strategy

Planning: chỉ kiểm Markdown/link/UTF-8/diff/Git; không chạy app/test/build/DB/provider. Không load/stress/security probing production. A–F chỉ syntax/import/module/build cần thiết và targeted security/regression khi rủi ro; không full suite sau mỗi mốc. PROFILE Final là lần tích hợp thiết yếu, không tự chạy trong lượt Planning.

| ID | Nhóm cần xác minh | Bằng chứng bắt buộc tại Final |
| --- | --- | --- |
| PT01 | Own read/update/validation/legacy | HTTP DB test: defaults không migration, nested types/unknowns/limits/dedupe, URL, revision conflict, role/email/authVersion injection bị chặn, DTO không secret; name cũ vẫn tương thích |
| PT02 | Simplified Avatar | Unicode/tiếng Việt/grapheme/một từ/rỗng;8 enum/default/invalid fallback; contrast; keyboard radio/check/focus; draft/preview/hủy/lưu/reload/Navbar sync; không JWT/API riêng |
| PT03 | Privacy/public/ownership | DB matrix guest/user/self/common teammate/former teammate/admin cho 3 visibility×flags; invalid ID400 vs hidden404, lean projection; Team email/avatar cũng kiểm; membership thay đổi không dùng stale cache |
| PT04 | Statistics/activity | DB fixtures saved/preparing/registered/archived/removed/reassigned/done/zero; led subset/mutual; không tổng private trong public; cursors/ties/limit/dangling summary; required onboarding persisted fields, one-time flag/CAS/idempotence (G thay formula100%) |
| PT05 | Admin | User403, Admin200 counts từng collection, archived semantics, không records/security, CTA `/admin/hackathons` tồn tại; không bypass Team |
| PT06 | Change password | Bcrypt legacy Unicode/current compare; policy new/reuse/confirm; CAS reset/login/recovery overlap; reset+pending bị hủy, old/legacy JWT401, account khác không ảnh hưởng |
| PT07 | Email change | Mock provider trước; DB pending hash/expiry/single use/duplicate at request+verify/race2 account/new pending supersede; fail send rollback đúng request; forgot lookup cũ không cấp token; reset/password/logout-all invalidate pending; notification failure không rollback canonical email |
| PT08 | Session/logout-all/rate | authVersion legacy0/missing và increment; old JWT các tab401, login mới được; bucket HMAC/429/Retry-After/503; reset token logout-all semantics rõ; socket-only proxy pending ghi đúng |
| PT09 | UI/navigation/sync | Manual/smoke390/1280: tabs, loading/empty/error/edit/save/success; public404/guest redirect/self preview; onboarding4 bước/refresh-resume/403/legacy/allowed-security/complete retry; name/avatar Navbar/dropdown sau save/reload; logout giữa request không hồi sinh state; member/leader/assignee link, email-hidden select; keyboard/IME/paste/long text |
| PT10 | Auth regression & build | Unit Auth/validation bị ảnh hưởng; HTTP login/register/me/reset+Auth guards; Save→login→return/sessionStorage/logout/ProtectedRoute/Dashboard smoke; build FE production, backend load/syntax; không tự chạy lại toàn MVP nếu không có change dependency |

DB integration dùng local/Atlas **test riêng được cho phép**, fixtures giới hạn ID, không production; transaction/race thực khi cần, không mock thay bằng chứng DB. Không dùng lại live Auth script có gửi email mặc định; mọi mail thật cần xác định mailbox/quota/số lượng được phép, secrets cấu hình ngoài Git, không log token/link/password. Provider accepted không đồng nghĩa delivered; người dùng xác nhận Inbox/Spam/From. Không gửi/upload thật nếu chưa được phép: đánh dấu nhóm delivery pending, không tự khai PASS.

Mỗi check ghi expected/actual/result và môi trường/commit; chỉ rerun khi input/source/config/dependency/điều kiện đổi hoặc có nghi ngờ. Unit/mocks hỗ trợ negative/failure paths, không xác nhận CDN account/Render native decoder từ mock. Nếu proxy topology vẫn pending thì local acceptance tách với release readiness; không tự thay trust proxy=true hoặc dùng forwarded headers chưa xác minh. Manual UI acceptance và mọi critical API/privacy/security gate phải hoàn tất trước release; Q13/Q14/T08 cũ giữ riêng.

## 17. Risks & Mitigations

| Rủi ro | Cách hạn chế / giới hạn |
| --- | --- |
| Mở rộng vượt MVP/Phase gate | Planning được yêu cầu rõ; Q08 duyệt phạm vi/điều kiện triển khai, không dùng tài liệu này tự mở A |
| Legacy thiếu fields/default | Normalize serializer + test raw/lean document, không bulk migrate User |
| Rò email qua Team/serializer | Q04 chốt phạm vi cờ, conditional projection và UI fallback, không reuse publicUser cho public |
| Concurrent email/reset/login | CAS email/hash/version/revision đúng mục đích, unique index cuối cùng, DB race test Final |
| Brevo outage/notification crash | Pending rollback có CAS; marker notification cùng commit, retry có giới hạn, không rollback email đã verify |
| Current password error gây logout | 400 credential không khớp, 401 session; test interceptor mới với API security |
| Stats vô tình suy ra private team/thành tích | Public chỉ common-team subset, registered tự khai báo, không completedAt giả |
| UI/context stale response | Token/userId guard, abort/dedupe, không overwrite session sau logout |
| Tài liệu cũ ghi pending khác xác nhận mới | Ghi nguồn/thời điểm; Auth merge xác minh qua Git, không tự đóng kiểm chứng production |

## 18. Open Questions — chỉ các quyết định lớn

Q01/Q02/Q03/Q04/Q05/Q08 và công thức completion đã duyệt; Q06 **APPROVED** theo PROFILE F §25; Q07 **APPROVED** theo PROFILE E §24. Contract mới nhất thay các đề xuất xung đột về notification/lock preservation. Các lựa chọn kỹ thuật nhỏ (component tách hợp lý, mapping enum tiếng Việt, field error) tự xử lý theo conventions sau khi scope được mở.

| ID / vấn đề | Lựa chọn, ưu/nhược | Đề xuất và lý do | Ảnh hưởng nếu đổi sau / chặn |
| --- | --- | --- | --- |
| PROFILE-Q01 Layout/navigation | **APPROVED** | Shared shell /profile; A chỉ2 tab; Public tại D, Admin overview E | Không route/CTA giả |
| PROFILE-Q02 Fields/validation | **APPROVED** | §8 và enum frontend/backend/fullstack/mobile/ai_ml/data/designer/product/business/other | Optional fields; không đổi RBAC |
| PROFILE-Q03 Simplified Avatar | **APPROVED**: initials+8 màu §11 | PRO02 tại A, B storage Deferred | Không chặn A; Future Enhancement cần yêu cầu riêng |
| PROFILE-Q04 Privacy & collaboration | **APPROVED đầy đủ tại PROFILE D**: §10 và §23 | team_members/false mặc định; matrix/field-level/Team email bắt buộc ở backend; không admin bypass | A chỉ foundation; D triển khai enforcement, verification DB/browser pending |
| PROFILE-Q05 APPROVED Statistics/completion | Dashboard additive reuse ít API nhưng đổi payload; endpoint riêng giữ contract tuyệt đối nhưng thêm endpoint/query. Completion đã duyệt theo §12, không avatar | Chọn additive counts + own activity; public common-team stats; completion100% §12 | Đổi sau ảnh hưởng nhãn/công thức/tests, không migration; completion đã duyệt; counts trước C |
| PROFILE-Q06 Account Security | **APPROVED tại PROFILE F** | PRO10/11/20, policy/bcrypt/authVersion/Brevo/HMAC dùng chung; TTL15/single-use/hash; best-effort old email notification, không marker/queue/retry | Email verify/logout giữ lock/counter, logout giữ reset token; Final cần yêu cầu riêng/DB/browser verification |
| PROFILE-Q07 Admin scope | **APPROVED tại PROFILE E** | /profile dùng chung;7 counts §12/§24,4 card chính+3 dòng phụ;2 tab Admin, Privacy trong thông tin cá nhân; chỉ CTA quản lý Hackathon | Không Admin Account System riêng, không bypass privacy/membership; Q06 vẫn pending trước F |
| PROFILE-Q08 Ordering/release | **APPROVED** A→C→D→E→F→Final; B Deferred | A local được phép dù MVP/production checks còn pending; release sau Final | Không tự mở phase tiếp theo |

Các quyết định A/Q05 cho C và Q07 cho E đã được duyệt; kết quả A/C/D/E tại §21–24. Q06 đã duyệt và F triển khai theo §25; không yêu cầu credential/storage cho avatar đơn giản.

## 19. Acceptance Criteria

Planning đạt khi: baseline/branch/sync xác minh; audit có source thực và phân loại đủ; PRO01–20 trace tới phase; có wireframe3 view, embedded schema/default/validation/legacy, API body/DTO/status/DB/security, access matrix/privacy liên endpoint, avatar initials/enum/contrast, storage Deferred, stats đúng nghĩa, account security/CAS/recovery/email failure, file plan, test/gate/risks/questions. Trong Planning chỉ hai Markdown thay đổi; sau A, contract A đã được cập nhật trong API_SPEC/DATABASE/ARCHITECTURE. Các kiểm tra tài liệu thực tế ghi tại checkpoint sau kiểm tra, không xem tiêu chí này là kết quả app.

Nghiệm thu implementation về sau: privacy/ownership/internal fields là critical, build phải đạt, DB/races cần bằng chứng thật, UI manual có xác nhận; không chỉ “code xong”. Chưa có kết quả Profile feature/test trong Planning. Không dùng việc Auth merge hoặc deploy MVP cũ để kết luận Profile release-ready.

## 20. Planning Conclusion

Các quyết định nền tảng đã được duyệt, A được triển khai theo §21. C đã triển khai theo §22; D đã triển khai theo §23; E theo §24, F theo §25; Final chưa mở; B storage Deferred/Future Enhancement. Q05/Q06/Q07 đã duyệt. Không commit/push/merge/deploy.

## 21. PROFILE A — implementation 2026-12-17

**Implementation Completed — Verification Pending**, branch feature/profile-enhancement, baseline f361028. PRO01–06: shared shell2 tab/overview/editor, admin badge, optional personal/professional fields, skill chips, safe social links, initials8 màu và Navbar identity. Form draft riêng, Hủy về saved, busy chống duplicate, 409 giữ draft và tải lại chủ động có confirm. Không completion/stats/availability/public/security controls hoặc storage.

Backend: utils/profile.js chứa rules/serializer/CAS filter; embedded profile/privacy/revision trong User, profile controller/router, mount app.js. GET/PATCH owner có no-store, explicit projection+allowlist, dotted $set+inc revision, legacy missing revision0. PATCH auth/me cũ chỉ name, atomic inc revision, DTO Auth cũ nguyên. Không đổi JWT/middleware/password policy hoặc Team/Task/Dashboard.

Frontend: Profile.jsx dùng shared Button/Input/Loading/ErrorMessage/EmptyState và Avatar; features/profile/avatar.js, profileValidation.js; api/profile.js; AuthContext tải own Profile theo session, abort/guard token+userId+generation, từ chối profile response revision cũ; Profile/Navbar nhận tên/màu mới, không full Profile trong sessionStorage, không request mỗi avatar. Helpers validation FE/BE có parity test.

Kiểm tra kỹ thuật: 10 targeted Profile checks PASS (7 backend,3 frontend), schema validation và controller CAS/Auth compatibility dùng unit/mock, không là bằng chứng DB race. Contrast8 palette ≥4.5:1 PASS qua relative luminance. Backend syntax6 files và app/router module load không DB/network PASS. Production build126 modules PASS. Thêm6 Auth regression unit PASS, tổng16 checks. Rà soát cuối20 files UTF-8/whitespace,36 link Markdown nội bộ và diff-check PASS.

Chưa chạy DB integration/CAS race thực, browser/UI acceptance/identity async end-to-end/reload qua DB hoặc toàn bộ Final; hoãn theo yêu cầu. Không email/upload/production DB/env/dependency. API_SPEC/DATABASE/ARCHITECTURE cập nhật đúng A; các endpoint/schema Phase sau trong kế hoạch chưa có hiệu lực. Không có blocker implementation đã biết; release readiness chưa kết luận. C chỉ bắt đầu khi người dùng yêu cầu rõ và Q05 thống kê/hoạt động được duyệt; không tự bắt đầu.


## 22. PROFILE C — implementation 2026-12-17

**Implementation Completed — Verification Pending.** Q05 APPROVED, PRO07/08/09 triển khai trên feature/profile-enhancement, baseline f361028; giữ mọi thay đổi A chưa commit. B storage Deferred, D/E/F/Final chưa mở, Q06/Q07 còn chờ duyệt. Không thay schema/index, DATABASE giữ nguyên phiên bản A.

- Dashboard controller: additive teamCount/ledTeamCount/completionRate; countDocuments và bounded deadline/recent queries, Team minimal projection dùng cho membership/summary. Existing count semantics và deadline/recent shape/sort/max5 giữ nguyên, Dashboard UI không đổi.
- Activity: GET /api/profile/me/activity, kind/limit/cursor strict, updatedAt/_id giảm, limit+1, cursor chỉ sort keys+kind; mỗi page owner/membership filter, DTO allowlist, no-store, parent null/archived summary. Không Event Log hoặc fake join/completed timestamps.
- UI: Personal thêm tab Hoạt động/3 category lazy, keyed reset+abort/token guard, duplicate-request lock, dedupe load-more/retry. ProfileStatistics reuse Dashboard client/hook, loading/error/empty độc lập, không misleading tỷ lệ0 khi chưa có task. Admin không thêm Personal Activity Dashboard.
- Completion: pure frontend function từ saved state, normalized/validated fields,100% formula §12. Card progress/completed/missing/edit CTA; optional không ép nhập, không tính avatar/email/privacy/availability, không API/DB/global state mới.

Files C: backend/src/controllers/dashboard.controller.js, backend/src/controllers/profileActivity.controller.js, backend/src/utils/profileActivity.js, backend/src/routes/profile.routes.js, backend/test/profile-c.test.js; frontend/src/pages/Profile.jsx, api/profile.js, features/profile/{ProfileStatistics,ProfileActivity,ProfileCompletion}.jsx, profileCompletion.js và profileCompletion.test.js. Tái sử dụng Avatar/editor/AuthContext/Navbar hiện tại, không sửa logic A ngoài tích hợp page/router/API client.

Checks PASS:10 targeted C unit/contract (6 BE,4 FE), syntax4 BE files/app module load không DB/network, production build130 modules. Kết quả và giới hạn tại checkpoint. Query mock kiểm filter/limit/DTO/sort/contract, không là bằng chứng query accuracy hoặc race trên DB thật. Profile A suite không chạy lại toàn bộ vì helpers/schema/AuthContext/Navbar không đổi; route query guard được test trực tiếp. DB integration, browser/desktop/mobile/async state/pagination và acceptance tổng thể hoãn PROFILE Final. Không network provider/email/upload/env/dependency/commit/push/deploy.

Giới hạn: activity là trạng thái record hiện có, không lịch sử sự kiện/snapshot bất biến; deadline/count reads không transaction; dataset/latency/index cần xác minh ở Final nếu có bằng chứng cần tối ưu. Không blocker implementation đã biết. D chỉ bắt đầu khi người dùng yêu cầu rõ; rà contract privacy/access matrix/mutual teams/Team email với quyết định Q04 trước phần phụ thuộc, không ngầm coi A foundation là enforcement toàn hệ thống.


## 23. PROFILE D — implementation 2026-12-17

**Implementation Completed — Verification Pending.** Branch feature/profile-enhancement, HEAD/baseline f361028; giữ Planning/A/C chưa commit. Q04 APPROVED đầy đủ theo prompt D, thay các đề xuất xung đột ở Planning. PRO12–16 triển khai; B Deferred, E/F/Final chưa mở. Q06/Q07 vẫn chờ duyệt.

- PRO12: protected /users/:userId; authenticated GET /api/users/:userId/profile, bad ID400, missing/denied404 cùng message không metadata. Public allowlist, no-store, không Admin bypass; flags omit email/social/activity theo quyền. PublicProfile read-only, loading/error/retry/empty/unavailable, shared Avatar, link trở lại ứng dụng, không owner controls/badge/role/completion.
- PRO13: own Privacy tab (kể cả Admin), draft độc lập/save/cancel/busy/feedback/409. PATCH /api/profile/me/privacy strict enum/boolean/unknown/nested validation, owner từ auth, dotted CAS chung profileRevision/legacy0; không ghi profile/security. Saved revision dùng chung AuthContext, privacy save đồng bộ revision editor; info save cập nhật revision form privacy qua saved state. Không auto-save mỗi toggle.
- PRO14: ProfileLink dùng User ID, Avatar duy nhất; TeamDetail member/leader/board assignee link, stopPropagation; email optional ở display/confirm/select, task key/value vẫn ID. Team list/detail/create/add cùng privacy-aware serializer, batch User/Hackathon queries, no-store. Không thay add-by-email/leader/membership/Task mutations. Task API chỉ assigneeId, không User/email; Teams list/Dashboard/Own Activity không có User summary khác cần sửa. MemberList/TaskCard skeleton và Task Detail chưa có route không tạo UI giả.
- Preview: GET /api/profile/me/preview và protected /profile/preview chỉ authenticated owner, dùng cùng policy/PublicDTO với ngữ cảnh **đã đăng nhập, không chung đội**; không query parameter, không impersonation. members cho phép, team_members/private unavailable. Owner gọi public endpoint bình thường được đọc PublicDTO mọi mode; self không có mutual teams. Không dùng OwnerDTO làm public response; chỉ reuse normalization trước explicit mapping.
- PRO15: query memberIds $all viewer/target mỗi request; summaries tối đa10 {_id,name}, hasMoreMutualTeams; không gọi độ dài danh sách là tổng khi bị cắt. showActivity và có đội chung mới query counts/5 Task summary trong toàn bộ giao đội hiện tại; không global stats/registration/description/history. Không chung đội omit hai block. Privacy/member thay đổi phản ánh request kế tiếp; dữ liệu đã nhận không thể thu hồi thiết bị người xem.
- PRO16: embedded availability enum ''/looking_for_team/available/has_team/unavailable, default/legacy ''. Own patch/DTO/validation + public when allowed, badge/editor tự khai báo, không automatic membership/presence và không đổi completion. Không collection/index/migration/dependency/env mới.

Files D backend: src/utils/{profile,profilePrivacy}.js, models/User.js, controllers/{profile,publicProfile,team}.controller.js, routes/{profile,userProfile,team}.routes.js, app.js; test/profile-d.test.js và cập nhật test/profile.test.js (availability trước đây bị reject ở A, nay approved). Giữ controller/profileActivity và Dashboard C không đổi.

Files D frontend: pages/{Profile,PublicProfile,TeamDetail}.jsx, App.jsx, api/profile.js, components/ProfileLink.jsx; features/profile/{PrivacyForm,AvailabilityBadge}.jsx, profileLabels.js (reuse labels), profileValidation.js, profile-d.test.js. Shared Avatar/AuthContext/Navbar/Activity/Statistics/Completion của A/C giữ logic hiện tại. Docs: kế hoạch này, PROGRESS/API_SPEC/DATABASE/ARCHITECTURE.

Kiểm tra thực tế (Node24.24.0/npm11.21.3, baseline + working tree):

| Nhóm | Expected / actual | Kết quả |
| --- | --- | --- |
| D01–D07 backend | 10 test nhóm D: auth/no-store, invalid ID/query injection, visibility owner/teammate/non-teammate/admin/legacy, field allowlist, membership mất quyền request sau, mutual/activity scope, email/avatar policy, batch list/detail/create, strict privacy/CAS409, availability. HTTP router/JWT thật + mock User storage | PASS10/10; không DB proof |
| Regression trực tiếp | profile.test.js7 + profile-c.test.js6 + team.test.js1; update A invalid availability sang online vì available nay hợp lệ | PASS14/14 |
| D07–D08 frontend | availability parity/invalid/completion invariance + protected route/shared revision/optional email/session-key source contract | PASS2/2; source checks không browser |
| Frontend regression | profile.test.js3 + profileCompletion.test.js4 | PASS7/7 |
| SSR smoke | Vite ssrLoadModule + React render:4 badge labels, empty/invalid/__proto__ không render, shared Avatar initials/default fallback | PASS |
| Syntax/module | node --check10 backend files, require app/user router không DB | PASS |
| Production build | npm run build, Vite8.4.3 | PASS135 modules |
| D09 DB integration/race | Chưa xác định môi trường Profile test riêng được phép; không kết nối URI/.env hoặc production, không tự cấu hình Atlas | NOT RUN; cần PROFILE Final khi được yêu cầu và có test DB phù hợp |
| Browser acceptance | Desktop/mobile, forms/save/cancel/409, link/kanban/add-member/assignee UI, async logout/switch-account/route và refresh thật | NOT RUN; cần PROFILE Final/manual acceptance |

Không known implementation blocker/privacy leak sau review hiện tại; unit/mock/HTTP storage giả/SSR không chứng minh authorization end-to-end, query accuracy, DB atomic race hoặc interactive UI. Giới hạn request-time membership không là transaction snapshot toàn bộ reads; không cache quyền. API_SPEC cập nhật field optional Team/public/privacy/availability, DATABASE thêm field, ARCHITECTURE thêm policy/consumers. Không chạy AUTH Final/full app regression/load test/email/DB thật; không sửa .env/dependency/commit/push/merge/deploy. Không Release Ready; MVP Q13/Q14/T08 cũ không tự PASS. E chỉ bắt đầu khi người dùng yêu cầu rõ và duyệt PROFILE-Q07/Admin scope; F cần Q06; Final cần yêu cầu riêng, test DB và browser acceptance. Dừng sau D.

Lệnh targeted đã chạy từ repo root: `node --test backend/test/profile-d.test.js` (10); `node --test backend/test/profile.test.js backend/test/profile-c.test.js backend/test/team.test.js` (14, đã chạy cùng D trước khi thêm HTTP test); `node --test frontend/src/features/profile/profile.test.js frontend/src/features/profile/profileCompletion.test.js frontend/src/features/profile/profile-d.test.js` (9). Build từ frontend: `npm run build`. Không chạy lại các nhóm đã PASS khi mã liên quan không đổi.

Rà soát cuối:43 file source/docs thay đổi hoặc untracked UTF-8 hợp lệ,38 link tài liệu nội bộ tồn tại, git diff --check PASS. Production build sau chỉnh feedback reload privacy vẫn PASS135 modules.


## 24. PROFILE E — implementation 2026-12-17

**Implementation Completed — Verification Pending.** Branch feature/profile-enhancement, HEAD/baseline f361028; giữ mọi thay đổi Planning/A/C/D chưa commit. PROFILE-Q07 APPROVED: /profile dùng chung theo authenticated role,7 counts/bốn card chính/ba chỉ số bổ sung, CTA duy nhất đến quản lý Hackathon hiện hữu, không bypass privacy. PRO17/18/19 triển khai; B Deferred; Q06 pending, F/Final chưa mở.

- PRO17: Header/Avatar/badge/tên thật/edit CTA và toàn bộ editor/privacy/revision/AuthContext/Navbar dùng lại A/D. Admin có đúng Tổng quan/Thông tin cá nhân; PrivacyForm D chuyển vào khu vực Thông tin cá nhân (Personal User vẫn giữ4 tab và Overview/Activity/Completion hiện có). Admin Overview không render Personal Statistics/Completion/Activity. Email/RBAC vẫn read-only, không Admin form/account system riêng.
- PRO18: GET /api/admin/statistics, authenticate → requireAdmin → request validation → count queries. No body/query, no-store cả response/error.7 countDocuments độc lập song song với filters rõ ràng; exact DTO7 trường, không User record/email/profile/security/metadata. Count lỗi đi qua error handler500 chung, không fake zeros. Mount riêng path statistics để không thêm middleware vào existing /api/admin/hackathons.
- Semantics: userCount mọi User (gồm Admin); hackathonCount mọi Hackathon; visibleHackathonCount archived:false; archivedHackathonCount archived:true; teamCount mọi Team; registrationRecordCount mọi Registration (mọi status); taskCount mọi Task (mọi status). Legacy Hackathon thiếu archived chỉ nằm tổng, không thuộc hai filter boolean, nhất quán public list/detail hiện có; không sửa business logic hoặc ép tổng visible+archived=total. Không online/active/đang diễn ra/đã kết thúc/actual participation/completed inference.
- UI: AdminProfileOverview mount khi Admin mở Tổng quan; stats local state riêng khỏi owner profile, loading/error/retry/zero-data, bốn main cards và ba secondary values; Quick Action vẫn dùng được khi stats lỗi. Abort + token/session generation + response key/userId/role guard; không request mỗi render, không persistence/global store/cache. Unmount khi đổi tab/session; refetch khi Overview mở lại là chủ đích.
- PRO19: Quản lý Hackathon, mô tả Tạo/chỉnh sửa/lưu trữ và CTA Truy cập quản lý → /admin/hackathons. Route guard admin hiện hữu được xác minh; edit CTA dùng tab editor sẵn có. Không placeholder/disabled/Coming Soon actions hoặc endpoint quản trị ngoài scope.

Files E: backend/src/controllers/adminStatistics.controller.js, routes/adminStatistics.routes.js, app.js, backend/test/profile-e.test.js; frontend/src/api/admin.js, features/profile/AdminProfileOverview.jsx, features/profile/profile-e.test.js, pages/Profile.jsx; docs/PROFILE_ENHANCEMENT_PLAN.md, PROGRESS.md, API_SPEC.md, ARCHITECTURE.md. Không đổi DATABASE/schema/index/migration, dependencies/env, Auth/middleware/JWT, profile/Team/Task/privacy DTO/policy/validation/revision endpoints hoặc Navbar/AuthContext; các thay đổi A/C/D trong working tree vẫn giữ nguyên.

| Check | Expected / actual | Kết quả |
| --- | --- | --- |
| E01/E02 | Missing/invalid/revoked/deleted-user JWT401, ordinary User403 dù JWT/header/query khai admin; Admin được200 dựa role DB hiện hành. Unauthorized không count query; query/body lạ400 trước counts | PASS qua HTTP app/JWT thật và storage mock |
| E03/E04 | Exact7 integer nonnegative counters, đúng7 filters/count calls chạy song song; mocked legacy total-only, empty0; query failure500 sanitized/no fake0/no records | PASS unit/HTTP storage mock, không DB accuracy proof |
| Backend | node --test backend/test/profile-e.test.js | PASS4 nhóm |
| E05/E07 | Profile role composition,2 tab Admin, Privacy trong editor,1 shared header/PrivacyForm, giữ callbacks/form revision và User Statistics | PASS source contract, chưa interactive UI |
| E06/E08 | SSR labels/counts7, loading không count, error có Retry không zero-data, zeros7 có empty state; Quick Action đúng một route đã guarded | PASS SSR; click/retry tương tác chưa browser |
| E08 | Role-only/Overview-local fetching, stable effect key, token/generation/abort/route session guards, no persistence | PASS source contract, runtime session race chưa kiểm chứng |
| Frontend | node --test src/features/profile/profile-e.test.js (cwd frontend) | PASS5 nhóm |
| Regression trực tiếp D | node --test --test-name-pattern="D08 protected" src/features/profile/profile-d.test.js (cwd frontend) | PASS1 nhóm route/shared revision/optional-email contract; không lặp full A–D |
| Technical | Syntax3 BE files/app-router require không DB; npm run build (frontend) | PASS; Vite8.4.3/Node24.24.0,137 modules |
| E09 | DB integration/query accuracy/races/browser desktop-mobile, real forms/identity sync/logout-switch account/retry clicks | NOT RUN, theo dõi tại PROFILE Final cùng gaps A/C/D |

Không blocker implementation/Admin Authorization Issue đã biết qua các kiểm tra hiện tại. Các query độc lập không transactional snapshot, có thể thay đổi giữa reads; không counters/cache/job/analytics collection/index suy đoán. Mock/SSR/source contract không chứng minh DB accuracy, browser acceptance hoặc authorization end-to-end với DB thật. Không kết nối DB/production/email; không full AUTH Final/application suite/load test, commit/push/merge/deploy. API_SPEC/ARCHITECTURE/checkpoint cập nhật, DATABASE giữ nguyên vì E không schema change. F chỉ bắt đầu khi có yêu cầu rõ và Q06 được duyệt; Final cần yêu cầu riêng và test DB/browser phù hợp. B tiếp tục Deferred, MVP gates không tự PASS. Dừng sau E.

Rà soát cuối E:12 file thuộc phạm vi E UTF-8/whitespace hợp lệ,38 link tài liệu nội bộ tồn tại, git diff --check PASS. Không sửa DATABASE ở E; không chạy lại test/build khi source không đổi sau các kết quả trên.


## 25. PROFILE F — Account Security implementation 2026-12-18

**Implementation Completed — Verification Pending.** Branch feature/profile-enhancement, HEAD/baseline f361028; giữ mọi thay đổi Planning/A/C/D/E chưa commit. Q06 APPROVED theo prompt F: PRO10/11/20, giữ password policy/bcrypt12/authVersion/loginStateVersion/Brevo/HMAC limiter; old-email notification **best-effort**, không marker/retry/queue/outbox. B Deferred, PRO21 ngoài scope, Final chưa mở. Quyết định F thay các đề xuất Planning xung đột; không dùng profileRevision làm security version.

- PRO10: authenticated POST /api/auth/change-password {currentPassword,newPassword}, strict allowlist; current dùng legacy8 ký tự/72byte, không hồi tố ASCII/composition. New dùng validateAuth hiện tại như register/reset, không trim/normalize; bcrypt compare/reuse reject/hash12. CAS _id/passwordHash/authVersion/loginStateVersion (missing0 fallback), inc hai versions, unset reset/pending, failed counter0 và clear lock/event/accepted marker. Giữ loginAlertAttemptedAt để không làm yếu cooldown cảnh báo hiện hữu; không ghi profile/privacy/role/email/revision. Current sai400 không unintended401/logout, stale409. Success null → UI xóa secret state/logout qua AuthContext/login với thông báo.
- PRO11 request: authenticated POST /api/auth/change-email {newEmail,currentPassword}, normalize như Auth; same400/duplicate409 chung không nhận dạng chủ tài khoản khác. Source attempts guard trước credential; sau credential/availability mới tiêu thụ user/target quotas. CAS security snapshot + canonical email/hash + real rolling60s timestamp claim pending, inc loginStateVersion, không đổi email/authVersion/lock/reset. Random32 bytes hex64, chỉ SHA256 lưu, TTL mặc định15phút, một pending/user. Accepted claim mới thay pending trước; provider fail503 CAS rollback chỉ hash/version/email đang sở hữu claim, chỉ restore pending cũ còn hạn/đúng binding; giữ quota/cooldown để tránh retry storm, không hồi sinh sau reset/password/logout/verify.
- PRO11 verify: guest-accessible POST /api/auth/verify-email-change {token}; no GET consumption/no JWT requirement. Query hash/expiry, kiểm originalEmail và authVersion binding; CAS lại toàn bộ token/expiry/email/binding, unique canonical email index bảo vệ race commit (11000→409, chưa consume nếu conflict). Update email, inc authVersion/loginStateVersion, unset pending/reset; **giữ lock/failed/cooldown** và mọi quan hệ User ID/profile/privacy/role. Invalid/expired/used/superseded/stale binding400 chung. Notification gửi email cũ sau commit, fail sanitized warning và vẫn200, không rollback/worker/marker; crash có thể mất notification.
- PRO20: authenticated POST /api/auth/logout-all {}, rate guarded; atomic authVersion CAS+inc authVersion/loginStateVersion, unset pending; **giữ reset/password/email/lock/failed/profile**. Success null và current UI logout/login feedback, không auto-login, không session/device/blacklist collection. Các JWT trước security commit bị middleware từ chối ở protected request kế tiếp, không push đổi UI ngay trên thiết bị khác.
- UI: AccountSecurity dùng chung3 section độc lập (forms + busy ref/abort/session guard), tab Bảo mật cho User5 tabs/Admin3 tabs, Admin Privacy vẫn trong editor. Reuse PasswordField/Requirements/Strength; checklist/strength chỉ new password, confirm chỉ frontend, inline errors, email hiện tại readonly/canonical không đổi khi send thành công, confirm trước logout-all. VerifyEmailChange public route đọc fragment vào memory, replace URL sạch, no-referrer, chỉ explicit confirm POST, không persistence/log token. Success null kèm **X-Email-Change-User-Id** của owner đã verify thành công (CORS exposed) để UI chỉ clear cùng owner+session/token/generation; không logout account khác hoặc session mới, không tin account hint từ URL. Header không chứa JWT/version/pending fields. Login thông báo chỉ3 chuỗi thành công cố định.
- Rate: consume/AuthRateLimit hiện có, HMAC identifiers/socket-only source, fixed windows như Auth: CP5/15m/user +10/15m/source; CE5/15m/source +3/h/user +3/h/target email; CE rolling cooldown60s qua emailChangeRequestedAt/CAS; verify10/15m/source; logout10/15m/user. Source/CP/logout đếm attempts kể cả malformed/credential fail sau auth; CE user/target đếm valid credential/available email attempts trước claim, CAS/send fail vẫn tiêu thụ quota. 429+Retry-After, limiter DB fail503 closed; không bucket plaintext/new collection/trust-proxy change hoặc giảm login/recovery limits.
- Env: backend/.env.example thêm EMAIL_CHANGE_ENABLED=false, EMAIL_CHANGE_ORIGIN, EMAIL_CHANGE_TTL_MINUTES=15; dùng Brevo/sender/key/timeout cũ, config transport chia sẻ với recovery. Email-change flag độc lập recovery; disabled/config không hợp lệ trả503 khi dùng, không làm CP/logout phụ thuộc mail. Origin exact HTTPS production (localhost HTTP dev), TTL1–15. Không sửa .env thật/hosting/config secret, không email thật.
- User schema: emailChangePending embedded _id:false/select:false/default absent, newEmail/originalEmail/tokenHash/authVersionAtRequest/requestedAt/expiresAt; emailChangeRequestedAt Date select:false. Token-hash sparse unique index, không TTL User/bulk migration; pending/cooldown không User.toJSON/Owner/Public/Auth DTO. Recovery claim/rollback thêm canonical email binding, reset unset pending + obsolete recoveryAccepted marker; giữ alert cooldown. Auth/JWT/password policy/profile APIs/privacy/Team/Task/business IDs còn nguyên.

Files F backend: config/{email,emailChange,recovery}.js, utils/accountSecurity.js, middleware/accountSecurityRate.js, controllers/{accountSecurity,recovery}.controller.js, services/{email,passwordRecovery}.js, models/User.js, routes/{accountSecurity,auth}.routes.js, app.js, server.js, .env.example, test/profile-f.test.js. Frontend: api/accountSecurity.js, features/profile/{AccountSecurity.jsx,securityValidation.js,emailVerification.js,profile-f.test.js}, pages/{Profile,VerifyEmailChange}.jsx, App.jsx, features/auth/AuthForm.jsx (login success feedback only). Docs: PROFILE_ENHANCEMENT_PLAN/PROGRESS/API_SPEC/DATABASE/ARCHITECTURE/AUTH_ENHANCEMENT_PLAN. No dependencies mới.

| Check | Actual | Result / giới hạn |
| --- | --- | --- |
| F01–F06/F08 targeted backend | profile-f.test.js14 nhóm +1 nhóm login/forgot bổ sung chạy riêng theo test-name-pattern | PASS15; bcrypt/JWT thật nhưng User storage/CAS/mail/rate mock, không DB race proof |
| F01 password | Legacy/current/reuse/new policy/unknown fields, cost12, version CAS missing0/stale409, reset/pending revoke/lock cleanup/profile preservation | PASS unit/mock |
| F02–F04 email | Normalize/same/duplicate/cooldown/quota/hash/TTL/fragment, claim/rollback/supersede, canceled no resurrection, binding/expiry/single-use/unique conflict, lock/ID preserved, old notification fail success | PASS mocked delivery/storage,0 email thật |
| F05/F06 | Logout giữ reset/lock/hash/email/profile, pending cleanup; Reset hủy pending; stale login authVersion không thành công; old-email forgot lookup không match | PASS mocked storage |
| HTTP | Actual app/routers/auth JWT:401 protected without token, current-wrong400 vẫn valid session, verify guest explicit POST, GET không consume, old JWT401 sau email commit, limiter429/503 | PASS, không end-to-end DB |
| F07 frontend | Password/email validation delegates policy, strict fragment parser/session cleanup matching, shared password controls SSR and module imports, tabs/confirm/ref/session/abort/no persistence source checks | PASS5 nhóm profile-f.test.js; không interactive browser |
| F08 Auth regression | backend/test/auth.test.js6 +auth-enhancement.test.js4; frontend authValidation.test.js2 | PASS12; config/adapter/limiter/JWT/RBAC/policy/legacy, mocked DB/fetch |
| Direct D/E UI regression | frontend test-name-pattern D08 protected và E05/E07 composition | PASS2 nhóm; không lặp full A–E |
| Technical | Syntax14 BE files/app+server load không DB; production build Node24.24.0/Vite8.4.3 | PASS142 modules |
| F09 | Dedicated Profile security test DB chưa được xác nhận phù hợp/cho phép trong lượt này | NOT RUN; không mở .env/production/Atlas, không E2E security claim |
| Final pending | DB atomic password/email/unique/single-use/version races/rollback; browser forms/confirm/fragment clear/identity/logout-other account/mobile/accessibility; mail Inbox/Spam/delivery và Render proxy | NOT RUN; cần yêu cầu riêng/test DB/mail permission |

Lệnh: node --test backend/test/profile-f.test.js (14 nhóm tại thời điểm chạy), sau đó chỉ test mới với --test-name-pattern="F08 login success" (1); node --test backend/test/auth.test.js backend/test/auth-enhancement.test.js; node --test src/features/profile/profile-f.test.js (frontend), authValidation.test.js2 và2 D/E source checks theo pattern; npm run build (frontend). Không chạy lại nhóm đã PASS khi input/source liên quan không đổi. Implementation không có Security Issue/blocker đã biết sau review hiện tại; chưa Release Ready, mocks/source/SSR không chứng minh DB concurrency hoặc browser acceptance. Notification best-effort có thể mất khi crash; provider timeout có thể gửi mail nhưng pending rollback làm link đó unusable. Không email thật/DB thật/commit/push/merge/deploy/Final. B Deferred. Final chỉ bắt đầu khi người dùng yêu cầu rõ và có môi trường test/quyền cần thiết; gate MVP/proxy cũ không tự PASS.

Rà soát cuối F: 31 file thuộc phạm vi UTF-8/whitespace hợp lệ, 48 link nội bộ tồn tại, git diff --check PASS. Không thay package/lockfile/dependency hoặc .env thật. Không chạy lại test/build sau thay đổi chỉ tài liệu.


## 26. PROFILE G — Onboarding, Profile UX & Account Navigation (2026-12-18)

**Implementation Completed — Verification Pending.** Branch feature/profile-enhancement, baseline/HEAD f361028; giữ Planning/A–F chưa commit ngoài đúng các thay đổi G được duyệt. G01–G12 APPROVED: required onboarding cho new registration;4 bước; required core/social optional; legacy/admin không re-onboard; progress lưu DB; bỏ completion score/card; privacy cards/switches; avatar-only account trigger; hover/click/touch/keyboard; /account/security riêng; security/privacy backend giữ nguyên trừ onboarding boundaries; G trước Final. ADJ-P01–06 triển khai. B Deferred/PRO21 ngoài scope; Final chưa mở. PRO09 đổi thành **Required Profile Onboarding — Supersedes Profile Completion Indicator**; kết quả C/§12 cũ là lịch sử, không hợp đồng formula hiện hành.

### Implementation & data contract

- ADJ-P01: /onboarding authenticated, layout branding/title/4-step indicator/content/actions/security link/logout riêng ngoài MainLayout (không App Navbar). ProfileFields tách trực tiếp từ owner editor để reuse Avatar8 màu/text/professional/skills/social/availability, không duplicate form. Step1 name/headline/organization required; major/location optional. Step2 bio/preferredRole/experienceLevel required, skills≥1 valid. Avatar enum/default indigo; privacy default team_members/false. Social4 links/availability optional, không cần100%/không thêm min ký tự ngoài existing validation.
- Lưu từng bước qua PATCH /profile/me và privacy API, shared revision/AuthContext/session guard. Step3 lưu profile trước, lấy revision mới cho privacy; chỉ advance sau cả hai accepted. Failure giữ draft/step,409 cần explicit reload có confirm. Draft chỉ memory, server profile là persistence qua logout/login/browser close; resume suy từ required persisted fields: thiếu step1→1, thiếu step2→2, đủ core→3. Không lưu step index; refresh ở review sẽ quay lại bước3 để kiểm tra kết nối/privacy rồi review lại, không mất dữ liệu đã lưu. Step4 là **Owner Review**, không public DTO/visibility guarantee; backend là nguồn quyết định hoàn tất. After completion safe destination hoặc Dashboard và welcome message; completed users không bị gate lại khi clear fields sau này.
- ADJ-P02: User.onboardingCompleted Boolean **default undefined**, registration ghi false rõ ràng; chỉ explicit false là incomplete, missing=true cho lean/hydrated/serialization. Existing Admin/seed-admin không field→true, không migration, không suy state từ createdAt/RBAC hoặc thêm vào JWT. Auth register/login/me và OwnerDTO thêm normalized boolean, PublicDTO/Team summary không thêm. AuthContext nhận backend state, profile accept đồng bộ; auth refresh không hạ trạng thái true về false từ snapshot cũ cùng account. Known account-created/storage failure hướng dẫn login, block resubmit thay vì tạo lại/giữ password để auto-login.
- Frontend: Authentication guard trước onboarding rồi RBAC; protected business pages /profile,/profile/preview,/users/:userId,/teams,/teams/:id,/teams/:id/board,/my-hackathons,/dashboard,/admin/hackathons redirect /onboarding khi explicit false; public / và /hackathons/:id giữ browsing cho guest nhưng authenticated incomplete ưu tiên wizard. /onboarding auth-only ngoài MainLayout; /account/security auth-only ngoài onboarding guard; login/register/forgot/reset/token-verification không onboarding guard. Safe destination loại external/protocol-relative/unsafe và routes gây vòng lặp. Profile APIs vẫn allow để Wizard/editor dùng, frontend /profile của incomplete hướng về wizard.
- Backend requireOnboarding sau authenticate/trước business handlers/RBAC: Team/Task nested APIs, Registrations, Dashboard, /api/users/:id/profile, own activity/preview, Admin stats/Hackathon admin-read/mutations.403 `{code:'ONBOARDING_REQUIRED',message:'Vui lòng hoàn thiện hồ sơ trước khi tiếp tục.'}` (additive error code; không401/interceptor logout). Public GET Hackathons vẫn public, không thêm optional authentication chỉ để chặn thông tin khách vốn đã được xem. Các interaction lưu/đội/task vẫn guarded. Incomplete target public404 chung; Add Member exact-email lookup giữ nguyên nhưng incomplete target404 như unavailable trước push member, không đổi existing membership/leader/assignment.
- POST /api/profile/me/complete-onboarding {revision}: auth owner/no-store/query+body strict; đọc persisted User/Profile/Privacy, kiểm existing validation và toàn required fields; CAS explicitfalse + profileRevision rồi chỉ set true/inc revision1. Stale409; missing user401; invalid400. Already completed/legacy trả current OwnerDTO dù revision cũ (body revision vẫn phải hợp lệ); concurrent completion thắng rồi retry cũng current OwnerDTO, không revalidate permanent profile completeness. Không set authVersion/loginStateVersion/password/role/privacy/profile data; generic PATCH không nhận state. Completion không yêu cầu login lại hoặc JWT mới.
- ADJ-P03: bỏ ProfileCompletion.jsx/profileCompletion.js/profileCompletion.test.js và mọi live imports; D availability tests bỏ formula assertion vì contract G thay thế. Overview vẫn Personal Statistics/Bio/chuyên môn/skills/social/availability/editor, Admin stats không đổi. Không giữ hai completion systems; Task completionRate vẫn là metric nghiệp vụ riêng.
- ADJ-P04: shared PrivacyControls native radio selectable cards (icon/title/description/selected text/focus) và3 checkbox role=switch có label/description. Dùng Personal Privacy/Admin Info/Wizard3; private contextual message, không reset flags. PrivacyForm saved/draft riêng, Save chỉ khi dirty, Unsaved indicator, Cancel/failed/conflict giữ đúng semantics; preview link dùng saved settings và cảnh báo unsaved. Backend matrix/flags/Team email/admin no-bypass không đổi.
- ADJ-P05: Navbar account area chỉ AccountDropdown Avatar trigger; name/role nằm hidden panel, không email. Business nav (gồm Admin link) giữ ngoài account menu. Reuse AuthContext identity/Avatar, không per-avatar fetch/store mới. Hover mouse mở, click/touch pin-open rồi toggle-close, pointer vùng padding nối avatar-panel tránh gap; outside pointer/Escape/blur/menu action/route close, ArrowDown vào link đầu/Tab native, Escape về trigger, listeners cleanup. Panel right-aligned width256/max viewport, name wrap, logout current session (không logout-all). Component key theo user/session, tránh menu identity cũ. Interactive/browser/mobile acceptance vẫn pending.
- ADJ-P06: /account/security auth-only cả User/Admin/incomplete, page header/description/back fallback Profile hoặc Onboarding, reuse duy nhất AccountSecurity3 sections F; bỏ Security tab khỏi Profile. Personal4 tabs/Admin2 tabs, Admin Privacy trong Info. Verify-email-change public route và F endpoints/security/rate/Brevo primitives không đổi. Trước G không có security deep-link contract, không thêm redirect alias giả.

### Files & evidence

Backend G: utils/onboarding.js, middleware/onboarding.js, controllers/onboarding.controller.js; models/User.js, controllers/{auth,publicProfile,team}.controller.js, utils/{auth,profile,profilePrivacy}.js, routes/{profile,userProfile,team,registration,dashboard,hackathon,adminStatistics}.routes.js; test/profile-g.test.js và cập nhật expected additive identity/guard trong test/{auth,profile,profile-e}.test.js. Backend app.js/security middleware/services không cần sửa thêm ở G; các thay đổi F còn giữ nguyên.

Frontend G: pages/{Onboarding,AccountSecurity,Profile}.jsx, components/{OnboardingGuard,AccountDropdown,Navbar}.jsx, App.jsx/layouts/MainLayout.jsx, AuthContext.jsx/AuthForm.jsx/api/profile.js; features/registrations/RegistrationsContext.jsx (chặn background fetch khi incomplete, refetch theo completion/session thay vì name/avatar); features/profile/{ProfileFields,PrivacyControls}.jsx, profileForm.js,onboarding.js,PrivacyForm.jsx,profile-g.test.js; update profile-d.test.js/profile-f.test.js cho scope superseded. Xóa3 completion files ở trên. Shared AccountSecurity/Avatar/password components không duplicate hoặc rewrite. Docs: PROFILE_ENHANCEMENT_PLAN/IMPLEMENTATION_PLAN/PROGRESS/API_SPEC/DATABASE/ARCHITECTURE/AUTH_ENHANCEMENT_PLAN. Không dependency/env/index/collection/.env changes.

| Check | Actual | Result / limit |
| --- | --- | --- |
| G-T01/02/05 | New register false/auth identity, legacy hydrated/lean/Admin defaults, core required+optional blank/min1/existing validators; owner/revision CAS/set only flag+revision/idempotence/stale/client injection | PASS7 backend G groups (gồm HTTP/target checks bên dưới), User storage mocked |
| G-T04/05 | Real HTTP JWT/router: incomplete GET business và POST team/task/save/Hackathon403+code, own GET/PATCH/privacy200, security validation400 (không403), verify-service availability503 (không guard), guest public GET200, guest completion401; live User state không JWT claim | PASS mock storage, không DB/E2E proof |
| Incomplete boundaries | Public target404 generic; mocked transaction Add Member rejects trước save/push | PASS contract/mock, không DB transaction proof |
| G-T02/03/07/08 | Pure field/safe-resume helpers, SSR shared field groups/required attributes, native radio3/switch3/private flags, Avatar-only trigger/hidden role/no email/links | PASS7 frontend G groups (gồm source checks bên dưới) |
| G-T03/04/06/09 | Sequential step3 revision/explicit persisted completion, snapshot guards/auth monotonic sync, standalone security routing, shared forms, no dead completion, no credential/profile persistence | PASS source contracts, không browser runtime |
| G-T07/08 | Draft dirty/save/cancel/preview and hover/click/outside/Escape/focus/route lifecycle | PASS source/SSR initial state; interactive keyboard/touch/mobile NOT RUN |
| Direct regression backend | auth6/profile7/profile-c6/profile-d10/profile-e4 + profile-f15/auth-enhancement4/team-input1 | PASS53 regression groups; không full app/Final |
| Direct regression frontend | Profile3/D2/E5/F5/Auth validation2 | PASS17 regression groups; 24 cùng7 G. SSR lần đầu parallel bị HMR port warning, rerun serial --test-concurrency=1 PASS24 không warning |
| G-T11 | Backend syntax/module checks và production build | PASS syntax17 BE files/app+controller load không DB; build148 modules PASS |
| Deferred | DB persistence/atomic CAS/races/hydrated real DB/indexes/end-to-end; register/login/wizard refresh/logout/browser close/resume; mouse/touch/keyboard/viewport/zoom; F real email delivery/Render proxy và gaps A–F | NOT RUN, PROFILE Final cần yêu cầu riêng/test DB/mail permission/browser acceptance |

Commands đã chạy: node --test backend/test/profile-g.test.js backend/test/profile.test.js backend/test/profile-c.test.js backend/test/profile-d.test.js backend/test/profile-e.test.js backend/test/auth.test.js (40 PASS), sau tăng HTTP case chỉ rerun test-name-pattern="G-T04/G-T05 actual" (1 PASS). node --test backend/test/profile-f.test.js backend/test/auth-enhancement.test.js backend/test/team.test.js (20 PASS). Frontend node --test --test-concurrency=1 src/features/profile/profile-g.test.js src/features/profile/profile.test.js src/features/profile/profile-d.test.js src/features/profile/profile-e.test.js src/features/profile/profile-f.test.js src/features/auth/authValidation.test.js (24 PASS); npm run build. Node24.24.0/Vite8.4.3, working tree chưa commit. Không test/build lặp lại sau thay đổi chỉ tài liệu.

### PROFILE Final matrix — bổ sung G, chưa thực hiện

| ID | Essential acceptance còn thiếu |
| --- | --- |
| PG01 | Real registration false + legacy/admin/no-field bypass; login/redirect priority/intended target/no session creation on fail/storage failure recovery |
| PG02 | Wizard required/optional/validation, sequential step3/revision409/lost-response retry, real DB persisted resume qua refresh/logout/browser close; review từ saved data |
| PG03 | Real DB complete CAS/idempotent concurrent calls/profile save race/security preservation; no client bypass; every protected GET/mutation route403/no auth logout; public guest browsing/security allowlist |
| PG04 | Incomplete target uniform404/Add Member rollback, completed/legacy Team/Task/RBAC/privacy unchanged, post-completion clear fields không regate |
| PG05 | UI Privacy cards/radio/switch/dirty/save/cancel/conflict/preview saved semantics; shared Admin/Personal/Onboarding responsive/keyboard/contrast |
| PG06 | Dropdown mouse hover-to-panel, click pin/toggle, touch, outside/Escape/ArrowDown/Tab/focus, route/logout/account-switch, long name/mobile overflow,0 unintended per-avatar fetch |
| PG07 | Standalone security User/Admin/incomplete back nav, F3 operations, reset/verify entrypoints, AuthContext/Navbar identity sync and stale responses/logout race |

Không blocker implementation/onboarding guard/authentication regression/Security Issue đã biết sau review hiện tại. Unit/mock/source/SSR không chứng minh DB atomicity, Browser Interaction hoặc End-to-end Authorization. Không kết nối DB thật/production,0 email thật, không thay hosting/.env/dependencies/commit/push/merge/deploy. B vẫn Deferred. Final chỉ bắt đầu sau G theo yêu cầu rõ và điều kiện test DB/mail/browser phù hợp; không tự đóng Final/MVP Q13/Q14/T08.

Rà soát consumer G cuối: RegistrationsProvider global không fetch protected list trong khi incomplete, chỉ khởi tạo lại khi owner/completion/session/revision đổi, tránh403 mỗi lần Wizard/Profile save. Sau điều chỉnh này rerun7 G frontend groups PASS và production build148 modules PASS;17 BE syntax/app-controller module load PASS.

Rà soát tài liệu cuối G: 48 source/docs/tests UTF-8/whitespace hợp lệ, 58 link nội bộ tồn tại; git diff --check PASS;3 completion files superseded không còn trên đĩa/import active.


## 27. PROFILE G.1 — Comprehensive Profile UI/UX Polish (2026-12-18)

**Implementation Completed — Verification Pending.** Người dùng yêu cầu riêng POL01–POL12; branch `feature/profile-enhancement`, HEAD/baseline `f361028`. Giữ Planning/A–G chưa commit. G implementation đã tồn tại theo §26, verification vẫn pending; G.1 không đóng các kiểm chứng G và không mở PROFILE Final. Không thay backend/API/schema/AuthContext/onboarding/security/privacy contract hoặc dữ liệu thật.

### Targeted audit và implementation

Trước chỉnh sửa: owner/public lặp header và nội dung portfolio; header identity/actions thiếu phân cấp; overview bốn card ngang hàng, lặp metadata và nhiều dòng chưa bổ sung; preview/refresh dùng plain underlined action; Bio có CTA riêng; form Bio/availability thiếu heading, select error chưa liên kết mô tả; metric và activity navigation thiếu nhất quán.

| ID | Implementation thực tế | Verification còn thiếu |
| --- | --- | --- |
| POL01 | Modern SaaS + Developer Portfolio, palette Indigo/Slate hiện tại; profile.css dùng Tailwind color tokens, card/heading/spacing/metric/navigation chung và giới hạn selector trong Profile/shared fields | Visual acceptance |
| POL02 | Một ProfileHeader cho Personal/Admin/Public; cover CSS nhẹ, Avatar hiện có và màu đã chọn, name wrap, headline/role tránh lặp chính xác, organization/availability, badge chỉ own Admin, owner actions qua composition | Long-name/mobile thực tế |
| POL03 | Personal portfolio chia cột chính Bio/Skills và cột thông tin/liên kết; chỉ thông tin có giá trị; statistics bên dưới, User4 tabs giữ nguyên | Browser/tab interaction |
| POL04 | Admin dùng shared header/form/privacy; metric padding/number/grid cùng hệ thống; giữ đúng7 chỉ số và CTA `/admin/hackathons`, Admin2 tabs | Browser/Admin flow |
| POL05 | Public read-only dùng shared header/portfolio; chỉ render Bio/Skills/details/social có nội dung được DTO cho phép, không placeholder cho field bị lược bỏ; mutual teams dạng entity cards, shared counts và task list rõ hierarchy; generic unavailable + back anchor | Browser/privacy end-to-end |
| POL06 | Reuse Input/ProfileFields; heading riêng Bio/Trạng thái cộng tác, grid desktop/stack mobile, editor giới hạn52rem, selected Avatar8 màu/native radios, skill remove44px, select errors có aria-describedby; Lưu thay đổi/Hủy | Draft/save/cancel/409 interactive |
| POL07 | Personal/Admin/Public dùng metric surface/padding thống nhất; Activity segmented navigation, entity links, status/timestamp, Xem thêm có busy; giữ cursor/dedupe/count semantics, không fake charts | Pagination/refresh interactive |
| POL08 | Privacy card hover/description spacing, action divider, preview outline anchor; giữ radio/switch/draft/dirty/saved-state preview/revision | Keyboard/touch/save thực tế |
| POL09 | Button thêm ghost + buttonClassName dùng chung cho anchor CTA, focus/touch/busy states; preview/refresh/back/Admin CTA phân cấp; navigation và external links giữ semantic anchor | Global Button visual compatibility |
| POL10 | Xóa CTA Cập nhật giới thiệu khỏi Overview; edit handler vẫn phục vụ Chỉnh sửa hồ sơ. Không inline editor/modal/state mới; Bio vẫn nằm trong ProfileFields, validation/persistence không đổi | Persistence thực tế |
| POL11 | Grid minmax/min-width0, overflow-wrap:anywhere, responsive header/avatar/actions/tabs, fieldset min-inline-size0, touch44px, visible focus và native labels/radio/switch | 1440/1280/768/390/320px, zoom/keyboard/contrast browser NOT RUN |
| POL12 | Reuse Loading/ErrorMessage/EmptyState; owner empty nhẹ qua className tương thích ngược; Public bỏ empty sections của dữ liệu không được cung cấp; section errors độc lập, feedback hiện có | Live network/error/retry |

Button giữ props/variants cũ, thêm export/variant theo cách tương thích consumers; sửa tối thiểu lỗi có sẵn: `...props` trước đây có thể ghi đè disabled của busy bằng disabled=false. Giờ destructure disabled và đặt `busy || disabled`, thêm aria-busy. Thay đổi style Button dùng chung (focus/inline alignment/min44px) có thể ảnh hưởng nhẹ kích thước các consumers ngoài Profile; không redesign trang khác. EmptyState chỉ thêm className tùy chọn. Không sửa App.jsx/app.js/.env.example trong G.1; các diff trước đó thuộc A–G được giữ nguyên.

### Files và targeted evidence

17 file được chỉnh/tạo trong G.1 (không phải toàn bộ working tree A–G):

- `frontend/src/components/{Button,EmptyState}.jsx`.
- `frontend/src/pages/{Profile,PublicProfile}.jsx`.
- `frontend/src/features/profile/{ProfileUI,ProfileFields,ProfileStatistics,ProfileActivity,AdminProfileOverview,PrivacyForm,PrivacyControls}.jsx`, `profile.css`.
- `frontend/src/features/profile/{profile-polish,profile-e,profile-g}.test.js`:5 SSR/render regression mới; cập nhật hai assertion cấu trúc/nhãn bị thay bởi shared UI, giữ guards/revision checks.
- `docs/{PROFILE_ENHANCEMENT_PLAN,PROGRESS}.md`.

| Check | Actual result | Giới hạn |
| --- | --- | --- |
| UI01/UI04/UI05/UI06 | profile-polish.test.js **5/5 PASS**: shared header/admin/public/no owner action, role dedupe/màu Avatar, Bio escape+newline/long skills/external safety, omitted public fields/no invented0/placeholders, busy disabled precedence/ghost semantic button,8 colors/Bio textarea/error descriptors | SSR không layout/interactive proof |
| UI02/UI03/UI06/UI08 | profile.test.js + profile-d.test.js + profile-e.test.js + profile-g.test.js **17/17 PASS**: palette/contrast8 màu/validation parity, route/privacy revision,7 Admin values/loading/error/zero/CTA, role composition/request guards, wizard/shared fields/privacy controls/account navigation/source lifecycle | Source/SSR; không DB/end-to-end |
| Shared consumers regression | profile-f.test.js + authValidation.test.js **7/7 PASS**: validation/helper/session/source guards/password component render | Không full Authentication regression |
| UI09 | `npm run build` **PASS150 modules**, Node24.24.0/Vite8.4.3; page/component imports được SSR-load và build | Không runtime acceptance |
| UI07/browser | CUA inventory báo **Browsers: Error: The browser access host is unavailable**, browsers=[]; native app inventory không có browser đang chạy | Browser acceptance/screenshots **NOT RUN/PENDING**; không ảnh mockup hoặc tuyên bố responsive PASS |

Commands chạy từ frontend: `node --test --test-concurrency=1 src/features/profile/profile.test.js src/features/profile/profile-d.test.js src/features/profile/profile-e.test.js src/features/profile/profile-g.test.js`; riêng `node --test --test-concurrency=1 src/features/profile/profile-polish.test.js`; riêng `node --test --test-concurrency=1 src/features/profile/profile-f.test.js src/features/auth/authValidation.test.js`; `npm run build`. Tổng29 frontend checks PASS. Lần đầu source assertion E còn trông chờ inline header/vị trí statistics cũ đã được cập nhật theo composition mới; kết quả cuối17/17 ở trên. Whitespace/UTF-8 kiểm tra trước khi dừng.

Không known implementation blocker. Không chạy DB/API integration/backend suite vì G.1 không sửa backend; không email/network tới production/.env/dependency/commit/push/merge/deploy. Browser host là giới hạn verification, không coi SSR là UI acceptance. Không khôi phục Completion Card/Security Tab. Privacy DTO/matrix và atomic revision giữ nguyên; chưa chứng minh lại security end-to-end.

PROFILE Final chỉ bắt đầu khi người dùng yêu cầu rõ; cần môi trường DB test riêng được xác nhận, điều kiện mail/delivery/proxy và browser acceptance cho Personal/Admin/Public theo §26/PG01–PG07 cùng các gaps A–F. G.1 bổ sung các viewport nêu trên, long content, focus/keyboard, save/cancel/409, preview/privacy, activity pagination và shared Button consumers. B vẫn Deferred; Q13/Q14/T08 chưa đóng. Implementation completion không đồng nghĩa release readiness.


## 28. Điều chỉnh liên kết và owner preview (2026-12-18)

Theo yêu cầu trực tiếp: social URL HTTPS chấp nhận tên miền gốc hoặc subdomain đúng ranh giới của github.com/linkedin.com/facebook.com; giữ no-credentials/length/Portfolio rules. Bỏ ghi chú links và banner giả lập non-teammate. Preview dùng authenticated owner, luôn xem email/socialLinks của mình ở mọi visibility; người khác giữ nguyên policy. PrivacyForm mô tả đúng owner view. ProfileLinks dùng SVG Facebook/GitHub/LinkedIn, Portfolio globe; không dependency mới. Thay thế mô tả preview non-teammate trước đây, không mở PROFILE Final.

Kiểm tra targeted: `node --test frontend/src/features/profile/profile.test.js backend/test/profile.test.js backend/test/profile-d.test.js frontend/src/features/profile/profile-d.test.js frontend/src/features/profile/profile-g.test.js frontend/src/features/profile/profile-polish.test.js` PASS35/35; `npm run build` tại frontend PASS150 modules; `git diff --check` PASS. Vite SSR song song báo HMR port24678 đang dùng, không làm fail test/build. DB storage mock/unit/SSR/source, chưa browser/DB thật; không claim E2E/Final.
