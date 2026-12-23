# Frontend Design

Current Implementation tại `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, Documentation Only. Reuse [SP1](../README.md) và [review gần nhất](../../docs/final-review/README.md); không runtime PASS hoặc đóng gate từ source review.

## Tổ chức và routing

[main.jsx](../../frontend/src/main.jsx) khởi tạo React root/StrictMode/BrowserRouter/providers; [App.jsx](../../frontend/src/App.jsx) đăng ký routes, MainLayout chứa navbar/sidebar/content. Pages điều phối HTTP và local UI; features giữ helpers/form/board/context; shared components Button/Input/Error/Loading/EmptyState/Avatar/BrandLogo tái sử dụng. API wrappers bọc Axios và lấy response.data.data, không server state library khác.

21 screens tại [Screen Catalog](../catalogs/SCREEN_CATALOG.md) giữ nguyên. Discovery/Detail public nhưng OnboardingGuard redirect logged user incomplete. Login/register/forgot/reset/verify public; onboarding cần auth; account/security auth ngoài onboarding gate. Workspace/Profile/public-profile routes cần auth+onboarding; Admin thêm roleadmin. Team guard frontend không chứng minh membership, backend teamAccess quyết định. `/dashboard`→`/`, `/profile/activity`→`/profile`; `/teams/:id/board` là TeamDetail variant, không screen độc lập, vẫn là link đích Calendar/MyTasks dù điều hướng Board trên cards/detail đã bỏ.

Return context: ProtectedRoute lưu pathname (có thể mất query); OnboardingGuard lưu pathname+search; Auth safe target helper reject đích ngoài; Discovery Detail dùng location state giữ query/page; MyTasks links truyền context/focus Task. Không khẳng định mọi luồng luôn giữ đầy đủ search/hash.

## State và refresh

| Module | State / Source of truth | Khi tải/cập nhật | Consistency / Limit |
| --- | --- | --- | --- |
| Auth/profile | AuthContext user/profile/loading/errors, sessionId/revision | GET auth/me lúc khởi tạo, GET profile/me khi user/session thay; acceptProfile chặn revision thấp/session cũ | sessionStorage JWT; local logout/expiry reset; không persistent profile cache |
| Saved/Discovery | RegistrationsContext shared snapshot; H list từ server | Auth/onboarding owner key; revision/save/status/remove và chuyển savedPage gây list refresh | Confirmed mutation update local rồi reload; abort+sequence+owner+token; response cũ không overwrite |
| Discovery/AdminUsers/H | useSearchParams là source filter/page; page data server | Query change/retry/mutation reload | Không tự coi stale items là latest; API fixed sort hoặc Admin filter scope |
| Teams/TeamDetail | Local lists/editor/dialog/revision; Team create options từ registrations | List/detail/tasks khi entry/id/revision; invite/request theo Leader/visibility | Mutate xong reload local; không global invalidation bus |
| MyTasks | URL canonical filters/page; server facet summary; local pending/focus | requestKey params+revision, abort+sequence/session checks; mutation sửa list bằng refresh | Page correction giữ hợp lệ; request asOf không cross-page snapshot |
| Calendar | Month/range/revision server-derived snapshot; day/category filters local | requestKey month range+revision; load schedule+teams+all tasks pages; session-key stale guard | Day/filter không HTTP; derived sort/dedupe/local-date; one bounded rescan |
| Profile/Admin | Owner draft+shared AuthContext; admin stats/users scoped | Owner PATCH revision→acceptProfile; stats load từ endpoints tương ứng | No forced global realtime; owner preview không mô phỏng guest/teammate |

Loading/error/empty là states riêng, không màn mới: ErrorMessage có retry, local validation giữ form khi thất bại, mutation disabled/busy chống submit lặp tại controls/handlers. Một số trang giữ snapshot khi refresh; lỗi/stale guards phải giữ đúng session trước setState. Không thể suy browser responsiveness/accessibility từ SSR/source test.

## HTTP lifecycle

[client.js](../../frontend/src/api/client.js) Axios baseURL=VITE_API_URL hoặc localhost API, timeout10s; interceptor đọc sessionStorage token và lưu authTokenAtRequest, gửi Bearer. Query dùng Axios params, body JSON.401 chỉ xóa token nếu request token còn trùng và URL không login/register; dispatch auth:expired cho AuthContext clear generation/profile. Những error khác page đọc response.data.message hoặc fallback/retry. AbortController truyền signal theo wrapper, session/token/requestKey/sequence chặn stale response nơi có code. Không có toàn cục refresh-token, retry queue hoặc optimistic success trước server confirm cho mọi module; FE cancel không rollback DB mutation đã nhận.

## Cross-module flow

| Liên kết | Source of truth | Load/mutation→UI | Known consistency limitation |
| --- | --- | --- | --- |
| Discovery↔Saved | H + Registration persisted; SaveButton dùng context | POST/save rồi confirmed context+reload list; unsave/status tương tự | Discovery H data không tự refresh vì R đổi |
| Saved↔Calendar | Schedule API đọc R/H; Calendar loader riêng | Saved mutation không trực tiếp ghi Event; Calendar đọc lại khi mount/month/retry | Calendar đang mount không subscribes R mutation toàn hệ thống |
| Hackathon↔Team | Team.hackathonId ref; creator phải có R | UI combobox lọc saved/registered nonarchived; summaries H đọc batch | Không official organizer membership; archived join policy chưa chốt AUD-06 |
| Team Board↔MyTasks | Task+Team membership source truth | Cùng nested mutation endpoints; mỗi page refresh scope mình | Không push realtime sang tab/page khác; membership có thể đổi giữa requests |
| Task↔Calendar | Task dueDate từ MyTasks pages trong month | Calendar aggregations read-only; Task mutation hiện ở Calendar lần load sau | Same-count concurrent changes có thể bỏ/mix event AUD-08 |
| Profile↔Team | User privacy/profile + Team.memberIds | Team DTO lọc email/avatar theo viewer; public profile query shared teams | Flags thay đổi áp dụng request sau; old client snapshot có thể stale |
| Admin↔user data | H writes + counts/read-only User DTO | Archive giữ R/Team/Task refs, public H biến mất; counts dùng records | Sync có thể overwrite Admin edits; Admin không bypass Team/private Profile |

## UI/UX và design system

Brand MODULAR HUB dùng BrandLogo, H mark, Indigo/Slate và semantic status colors; Inter UI/Plus Jakarta Sans self-host và token/styles tại [brand integration](../../docs/BRAND_INTEGRATION_PLAN.md). [branding overview](../../branding/README.md) là asset guideline, không bằng chứng app đã visual PASS. Shared controls, focus/disabled/error labels, responsive layout/container queries hỗ trợ mobile; Calendar có semantic palettes riêng. Forms có FE validation hỗ trợ, backend là authority; searching literal ở API, Saved filtering/sorting local; ManagementPagination render parent-supplied page metadata, không fetch riêng.

Accessibility còn cần SP3 keyboard/focus/contrast/mobile/zoom và mới Teams combobox/join dialog. Mobile navbar overlay AUD-10 vẫn pending. Không UI redesign/screenshot/browser/build trong SP2. Source: [AuthContext](../../frontend/src/context/AuthContext.jsx), [RegistrationsContext](../../frontend/src/features/registrations/RegistrationsContext.jsx), [MyTasks](../../frontend/src/pages/MyTasks.jsx), [Calendar loader](../../frontend/src/features/schedule/loadCalendar.js), [Teams](../../frontend/src/pages/Teams.jsx).
