# Feature Refinement & UI/UX Enhancement

Ngày: 2026-12-23 · Nhánh: `feature/feature-refinement` · Baseline: `b35dc0e`.

## 1. Executive Summary

Đã triển khai trực tiếp các thay đổi Task, privacy, bảo mật tài khoản, Khám phá và Chi tiết Hackathon. Giữ stack, nhận diện thương hiệu và các luồng nghiệp vụ hiện có. FR-05.3 **chờ quyết định theo lựa chọn trực tiếp của người dùng**, không có API/nút xóa giả.

Build frontend PASS; kiểm chứng MongoDB replica set riêng/API thật **54 checks PASS**; 7 test mới PASS. Có 4 ca regression cũ vẫn FAIL với cùng nguyên nhân đã ghi trong SP3. Chưa hoàn tất nghiệm thu browser/responsive/keyboard trực tiếp; các yêu cầu có tiêu chí này được đánh dấu PARTIALLY_COMPLETED.

Không commit, push, deploy hoặc kết nối Atlas. Bảo toàn `submission/` và thay đổi PROGRESS có sẵn.

## 2. Targeted Impact Analysis

| Requirement | Affected Files | Frontend Impact | Backend Impact | Database Impact | Risk |
|---|---|---|---|---|---|
| FR-01/03 | PersonalTaskItem, myTasks.css, TeamDetail | Bỏ board CTA; phân cấp thẻ, hạn, mô tả | Không thêm endpoint | Không | Cần kiểm mobile/focus |
| FR-02 | MyTasks, myTasksNavigation, TeamDetail; teamInput, task.controller, personalTaskQuery/controller | Bỏ filter none; sửa form legacy | Bắt buộc deadline; lỗi400 rõ ràng | Giữ schema required, không backfill | URL/client cũ gửi none nhận400 |
| FR-04 | ProfileFields/UI, PrivacyControls/Form; profile, profilePrivacy, onboarding, publicProfile.controller | Chỉ còn visibility | Allowlist, liên kết công khai, email riêng tư, scope đội chung | Giữ field/cờ cũ | Client cũ gửi flags nhận400 |
| FR-05.1/2 | features/profile/AccountSecurity | Nhóm mật khẩu/email/phiên, bỏ mô tả | Giữ security handlers | Không | Browser chưa nghiệm thu |
| FR-05.3 | Quan hệ User với Team/Task/Registration/JoinRequest | Chưa triển khai theo lựa chọn người dùng | Chờ policy | Không destructive logic | BLOCKED |
| FR-06/07 | Hackathons, HackathonDetail, Filters, HackathonCard, ListResults, discovery.css | Header, search, grid, skeleton, CTA, nội dung/sidebar | Không đổi search/pagination/API | Không | Browser/Network chưa nghiệm thu |

Đã tái sử dụng checkpoint SP1–SP3, API catalog và ma trận verification; đối chiếu source liên quan, không audit lại toàn repo.

## 3. Requirement Completion Matrix

| ID | Requirement | Status | Implementation | Evidence |
|---|---|---|---|---|
| FR-01 | Bỏ “Xem bảng công việc” | COMPLETED | Bỏ link/helper/import trên card và dialog; giữ route tương thích, chi tiết và hành động Task | Task SSR + build |
| FR-02 | Deadline bắt buộc và legacy an toàn | COMPLETED | UI/API/schema đồng bộ; bỏ none; null/missing không thành1970; PATCH legacy phải bổ sung hạn; status/review/reopen trả400 rõ ràng khi chưa sửa hạn | Unit/HTTP + DB54 |
| FR-03 | Thiết kế Task Card | PARTIALLY_COMPLETED | Tiêu đề nổi bật, trạng thái/hạn, viền semantic, hover/focus, mô tả gọn, full detail; mô tả đội dài có disclosure | SSR long/escaped/completed/overdue/due-soon/missing PASS; thiếu browser |
| FR-04.1 | Bỏ trạng thái cộng tác trong hồ sơ cá nhân | COMPLETED | Bỏ editor section và badge ở owner header; giữ field vì public profile còn consumer | Shared ProfileFields SSR + build |
| FR-04.2 | Privacy chỉ còn visibility | COMPLETED | Bỏ switch; community links theo quyền xem; email đăng nhập chỉ owner; DTO/PATCH thống nhất | Privacy tests + DB54 |
| FR-04.3/4 | Activity/statistics và enforcement | COMPLETED | Kiểm Team.memberIds thực tế và visibility; không có đội chung thì omit; owner còn endpoint riêng; Team summaries không lộ email người khác | DB54 + policy/HTTP regression |
| FR-05.1 | UI/UX bảo mật | PARTIALLY_COMPLETED | Section rõ mục đích, responsive grid; reuse controls/validation/loading/error/success/session guards | Security tests + build; thiếu browser |
| FR-05.2 | Bỏ đoạn mô tả phiên | COMPLETED | Bỏ chính xác đoạn yêu cầu; giữ nguyên session invalidation/reset behavior | Source diff + security regression |
| FR-05.3 | Xóa tài khoản | BLOCKED | Người dùng chọn chờ quyết định; không triển khai/xóa dữ liệu | Quyết định trong phiên |
| FR-06 | Khám phá | PARTIALLY_COMPLETED | Header gọn, search icon, filters hiện có, grid theo vùng nội dung, thẻ/hạn, skeleton/error/reset empty | Filter/context tests + build; thiếu browser/Network |
| FR-07 | Chi tiết Hackathon | PARTIALLY_COMPLETED | Overview/organizer/CTA, nội dung và thông tin cạnh bên; mobile một cột; stage từ ngày thật; không section rỗng | Build + context regression; thiếu browser |

COMPLETED phản ánh phạm vi chức năng nêu trong từng dòng, không thay thế nghiệm thu tổng thể T01–T08 hoặc kiểm chứng production.

## 4. Modified Files

- Backend controllers: `personalTasks.controller.js`, `publicProfile.controller.js`, `task.controller.js`.
- Backend utilities: `onboarding.js`, `personalTaskQuery.js`, `profile.js`, `profilePrivacy.js`, `teamInput.js`.
- Backend tests: `profile.test.js`, `profile-d.test.js`, `profile-g.test.js`: cập nhật các kỳ vọng privacy bị thay thế; không vô hiệu hóa ca FAIL cũ.
- Frontend pages: `Hackathons.jsx`, `HackathonDetail.jsx`, `MyTasks.jsx`, `TeamDetail.jsx`.
- Frontend hackathons: `Filters.jsx`, `HackathonCard.jsx`, `ListResults.jsx`.
- Frontend profile: `AccountSecurity.jsx`, `PrivacyControls.jsx`, `PrivacyForm.jsx`, `ProfileFields.jsx`, `ProfileUI.jsx`, `profile-g.test.js`.
- Frontend tasks: `PersonalTaskItem.jsx`, `myTasks.css`, `myTasksNavigation.js`.
- Tài liệu: `docs/API_SPEC.md`, `docs/DATABASE.md`, checkpoint đầu `docs/PROGRESS.md`.

## 5. Added Files

- [Backend tests](backend/test/featureRefinement.test.js): deadline/legacy/local HTTP/privacy.
- [DB/API verifier](backend/scripts/check-feature-refinement.js): chỉ chấp nhận loopback DB có tên `hackathonhub_refinement_test_*`, replica set `refinement`, từ chối DB đã có collections; không load `.env`; dọn DB mới sau chạy.
- [Task SSR tests](frontend/src/features/tasks/refinement.test.js): long title/XSS escaping/status/deadline/legacy/navigation.
- [Discovery styles](frontend/src/features/hackathons/discovery.css): responsive grid/sidebar/hover/reduced-motion.
- Báo cáo này.

## 6. Removed Files

Không xóa file ứng dụng. Chỉ bỏ các helper/control/import không còn consumer trong phạm vi yêu cầu.

## 7. UI/UX Improvements

Task Card giữ title/status/actions, thêm viền trạng thái hạn và focus-within; mô tả cá nhân vẫn đọc đầy đủ trong dialog. Task đội dài mở bằng details, không mất nội dung. Không tạo priority/avatar giả khi response không có dữ liệu tương ứng.

Privacy chỉ còn ba mức visibility. Bảo mật nhóm chức năng hiện có với heading/description ngắn, hai cột khi đủ rộng, phiên riêng toàn hàng. Khám phá có skeleton và đường phục hồi empty/error, giữ form submit/query/pagination. Chi tiết dùng bố cục nội dung/sidebar trên desktop, một cột trên mobile; không sticky che nội dung. Không thêm ảnh/giải thưởng/quy mô đội giả.

## 8. Backend Changes

Deadline đã required trong schema/create; bổ sung thông báo missing deadline và kiểm tra legacy trước update/status/review/reopen để tránh Mongoose validation thành lỗi500. Dữ liệu đọc cũ không bị sửa.

Public profile tiếp tục kiểm visibility trước truy vấn Task. Chỉ đội chung mới nhận sharedActivity/sharedStatistics, bỏ điều kiện showActivity cũ. Email đăng nhập không được chia sẻ cho người khác qua profile/Team summaries. Admin endpoints giữ quyền hiện có. Onboarding chỉ validate visibility, không đưa legacy flags vào validator mới.

## 9. API Changes

- `PATCH /api/profile/me/privacy`: nhận `{revision,visibility}`; flags cũ/overposting bị400; CAS/stale409 giữ nguyên.
- OwnerDTO.privacy chỉ trả visibility. PublicDTO luôn có socialLinks đã normalize với người được xem; email chỉ owner.
- Shared activity/statistics giữ DTO và scope đội chung, không còn phụ thuộc legacy showActivity.
- `GET /api/my-tasks?deadline=none`:400; frontend chuẩn hóa bookmark cũ về tất cả thời hạn.
- Task create/PATCH không nhận deadline trống; legacy mutations cần hạn hợp lệ. Không đổi tên trường/endpoint hoặc thêm endpoint xóa tài khoản.

## 10. Database Changes & Deletion Analysis

Không đổi schema/index/migration; không backfill hay xóa dữ liệu người dùng. Cờ privacy/availability cũ còn lưu, policy mới không dùng các cờ chia sẻ từng trường.

Source có 7 models: User, Team, Task, Registration, TeamJoinRequest, Hackathon, AuthRateLimit. User liên hệ Team qua leaderId/memberIds; Task qua assigneeId; Registration qua userId; JoinRequest qua userId/reviewedBy. AuthRateLimit lưu identity digest/TTL, không là foreign key nghiệp vụ. Không có model Project/Submission/Notification/Comment độc lập; hoạt động là dữ liệu suy ra, không collection riêng. Không có cascade delete User đã chốt.

Hard delete có thể tạo dangling reference; soft delete cần đồng bộ toàn bộ auth/read paths; anonymization cần chốt retention/email uniqueness; leader cần điều kiện chuyển quyền/chặn phù hợp. Vì người dùng chọn chờ quyết định, không triển khai phần destructive này và không chạy ca xóa tài khoản.

## 11. Security & Privacy

Giữ Bearer JWT/sessionStorage, middleware quyền và session invalidation. Không thêm cookie hay thay reset flow. Không dùng frontend để cấp quyền. Invite pending/cùng hackathon không thành membership. Allowlist cộng đồng giữ giới hạn, social URL được normalize, không lộ security fields. Chính sách mới công khai các liên kết đã khai báo cho người được xem hồ sơ như yêu cầu; email được bảo vệ cả khi legacy showEmail=true.

## 12. Test Results

| Kiểm tra | Kết quả thực tế |
|---|---|
| `frontend: npm.cmd run build` sau thay đổi cuối | PASS; cảnh báo JS chunk539.14kB >500kB |
| Backend `node --check` source thay đổi + script/test mới; `git diff --check` | PASS |
| Backend featureRefinement.test.js | 4/4 PASS (unit/model doubles/local HTTP) |
| Frontend tasks/refinement.test.js | 3/3 PASS (SSR/navigation, không browser) |
| Backend featureRefinement + profile + profile-d + profile-g, lượt cuối | 26 PASS / 2 FAIL /28 ca; 2 ca cũ bên dưới |
| Backend team/profile-e/profile-f/schedule trong lượt regression đầu | 24/24 PASS; không chạy lại khi code phụ thuộc không đổi |
| Frontend profile-d/profile-f/profile-g/profile-polish/productIntegration | 29 PASS /2 FAIL /31 ca; 2 ca cũ bên dưới |
| Real MongoDB/API verifier | **54 checks PASS**; MongoDB8.0.40 replica set tạm, localhost27128, database `hackathonhub_refinement_test_20261223`, xóa DB fixture sau chạy |
| Lint/typecheck/backend build | NOT_APPLICABLE: JS/CommonJS; không có scripts tương ứng; syntax/build đã kiểm ở trên |
| Browser/mobile/tablet/keyboard/Network | Chưa nghiệm thu; browser host unavailable, Windows Edge input bị chặn do người dùng đang thao tác; không tương tác tiếp vào phiên của họ |

DB verifier kiểm create hợp lệ/missing/null/blank/invalid date; API quyền leader/member/guest; legacy đọc/sửa/status/review/reopen; workflow đến done; owner/teammate/unrelated/same-hackathon/pending-request/private; email/social allowlist; spoof query/body; CAS409; membership removal áp dụng ngay và dữ liệu chung được giữ.

4 ca FAIL có cùng nguyên nhân đã tồn tại trong [SP3 matrix](submission/verification/TEST_EXECUTION_MATRIX.md): backend D05 thiếu stub Registration và còn kỳ vọng add-member cũ; backend G-T04 gọi handler `.add` đã xóa; frontend MB-T06 kỳ vọng Saved UI/handler cũ; frontend G lifecycle kỳ vọng source string cũ trong RegistrationsContext. Không báo PASS hoặc sửa application để chiều test cũ. Các kỳ vọng privacy mới trong test liên quan đã được cập nhật; lịch sử SP3 được giữ nguyên.

MongoDB portable lấy từ [MongoDB Community Downloads](https://www.mongodb.com/try/download/community-edition/releases), chỉ dùng cho test local, không thêm dependency project hay service hệ thống. Không chạy scheduler/sync/email provider/production tests. Không lưu credential/token/URI thật trong Git.

## 13. Known Limitations & Pending Decisions

FR-05.3 chờ người dùng chọn policy. Thiếu browser nghiệm thu trực tiếp cho normal/hover/focus/loading/error/empty và desktop/tablet/mobile, screenshots before/after và đếm Network request; không suy ra các kiểm tra này PASS từ build/SSR. DB local không xác nhận Atlas/deployment. Các gate T01–T08/Q13/Q14/REG migration và Final cũ vẫn mở theo evidence hiện có.

## 14. Regression Risks

Frontend/backend cần phát hành đồng bộ: client cũ gửi privacy flags hoặc deadline=none sẽ nhận400. Legacy links nay được chia sẻ theo visibility thay vì cờ cũ; đây là thay đổi policy được yêu cầu. Legacy Task phải bổ sung deadline trước thao tác ghi; không tự sửa dữ liệu. Header/list/detail layout cần người dùng nghiệm thu trực quan; chưa tối ưu bundle vì ngoài phạm vi. Không thay đổi/đóng findings SP3 hoặc audit không liên quan.
