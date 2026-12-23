# Screen Catalog

Kiểm kê tĩnh từ [App.jsx](../../frontend/src/App.jsx), [ProtectedRoute](../../frontend/src/components/ProtectedRoute.jsx), [OnboardingGuard](../../frontend/src/components/OnboardingGuard.jsx). Tổng 21 màn hình độc lập, gồm 404; preview và hồ sơ người khác là hai mục đích/access context khác nhau dù chung component. Mọi dòng VERIFIED chỉ là source.

| MH-ID | Screen | Route | Actor | Access Control | Related FR | Source Reference | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MH-01 | Khám phá | `/` | Public | OnboardingGuard: Guest vào được; user incomplete sang onboarding | FR-08, FR-10 | [frontend/src/pages/Hackathons.jsx](../../frontend/src/pages/Hackathons.jsx) | VERIFIED (static) |
| MH-02 | Chi tiết cuộc thi | `/hackathons/:id` | Public | OnboardingGuard; backend ẩn archived | FR-09, FR-10, FR-13 | [frontend/src/pages/HackathonDetail.jsx](../../frontend/src/pages/HackathonDetail.jsx) | VERIFIED (static) |
| MH-03 | Đăng nhập | `/login` | Auth | Public | FR-02 | [frontend/src/pages/Login.jsx](../../frontend/src/pages/Login.jsx) | VERIFIED (static) |
| MH-04 | Đăng ký | `/register` | Auth | Public | FR-01 | [frontend/src/pages/Register.jsx](../../frontend/src/pages/Register.jsx) | VERIFIED (static) |
| MH-05 | Quên mật khẩu | `/forgot-password` | Auth | Public; mail phụ thuộc config | FR-04 | [frontend/src/pages/ForgotPassword.jsx](../../frontend/src/pages/ForgotPassword.jsx) | VERIFIED (static) |
| MH-06 | Đặt lại mật khẩu | `/reset-password` | Auth/Verification | Public; token fragment | FR-04 | [frontend/src/pages/ResetPassword.jsx](../../frontend/src/pages/ResetPassword.jsx) | VERIFIED (static) |
| MH-07 | Xác minh đổi email | `/verify-email-change` | Auth/Verification | Public; token fragment, endpoint rate guard | FR-06 | [frontend/src/pages/VerifyEmailChange.jsx](../../frontend/src/pages/VerifyEmailChange.jsx) | VERIFIED (static) |
| MH-08 | Onboarding | `/onboarding` | Authenticated | ProtectedRoute; không OnboardingGuard | FR-07 | [frontend/src/pages/Onboarding.jsx](../../frontend/src/pages/Onboarding.jsx) | VERIFIED (static) |
| MH-09 | Bảo mật tài khoản | `/account/security` | Authenticated | ProtectedRoute; ngoài onboarding gate | FR-03, FR-05, FR-06 | [frontend/src/pages/AccountSecurity.jsx](../../frontend/src/pages/AccountSecurity.jsx) | VERIFIED (static) |
| MH-10 | Danh sách tài khoản | `/admin/users` | Admin | ProtectedRoute admin + onboarding | FR-24 | [frontend/src/pages/AdminUsers.jsx](../../frontend/src/pages/AdminUsers.jsx) | VERIFIED (static) |
| MH-11 | Tổng quan quản trị | `/admin/dashboard` | Admin | ProtectedRoute admin + onboarding | FR-23 | [frontend/src/pages/AdminDashboard.jsx](../../frontend/src/pages/AdminDashboard.jsx) | VERIFIED (static) |
| MH-12 | Quản lý cuộc thi | `/admin/hackathons` | Admin | ProtectedRoute admin + onboarding | FR-25 | [frontend/src/pages/AdminHackathons.jsx](../../frontend/src/pages/AdminHackathons.jsx) | VERIFIED (static) |
| MH-13 | Hồ sơ của tôi | `/profile` | Authenticated | ProtectedRoute + onboarding | FR-20, FR-21, FR-22 | [frontend/src/pages/Profile.jsx](../../frontend/src/pages/Profile.jsx) | VERIFIED (static) |
| MH-14 | Preview hồ sơ | `/profile/preview` | Authenticated | ProtectedRoute + onboarding; owner preview | FR-21 | [frontend/src/pages/PublicProfile.jsx](../../frontend/src/pages/PublicProfile.jsx) | VERIFIED (static) |
| MH-15 | Hồ sơ người khác | `/users/:userId` | Authenticated | ProtectedRoute + onboarding; backend canView | FR-21 | [frontend/src/pages/PublicProfile.jsx](../../frontend/src/pages/PublicProfile.jsx) | VERIFIED (static) |
| MH-16 | Đội thi | `/teams` | Authenticated | ProtectedRoute + onboarding | FR-12, FR-14 | [frontend/src/pages/Teams.jsx](../../frontend/src/pages/Teams.jsx) | VERIFIED (static) |
| MH-17 | Chi tiết đội và công việc | `/teams/:id` | Team-specific | ProtectedRoute + onboarding; backend membership/Leader/assignee | FR-12, FR-13, FR-14, FR-15, FR-16, FR-17 | [frontend/src/pages/TeamDetail.jsx](../../frontend/src/pages/TeamDetail.jsx) | VERIFIED (static) |
| MH-18 | Cuộc thi đã lưu | `/my-hackathons` | Authenticated | ProtectedRoute + onboarding; owner | FR-10, FR-11 | [frontend/src/pages/MyHackathons.jsx](../../frontend/src/pages/MyHackathons.jsx) | VERIFIED (static) |
| MH-19 | Lịch | `/schedule` | Authenticated | ProtectedRoute + onboarding; owner/membership | FR-19 | [frontend/src/pages/Schedule.jsx](../../frontend/src/pages/Schedule.jsx) | VERIFIED (static) |
| MH-20 | Công việc của tôi | `/my-tasks` | Authenticated | ProtectedRoute + onboarding; assignee | FR-17, FR-18 | [frontend/src/pages/MyTasks.jsx](../../frontend/src/pages/MyTasks.jsx) | VERIFIED (static) |
| MH-21 | Không tìm thấy | `*` | Public | MainLayout fallback | N/A | [frontend/src/pages/Placeholder.jsx](../../frontend/src/pages/Placeholder.jsx) | VERIFIED (static) |

Không đếm `/teams/:id/board`: biến thể `TeamDetail board`, tương thích deep link, đã bỏ các liên kết chuyển sang Board ở Teams/TeamDetail. Không đếm `/dashboard` → `/`, `/profile/activity` → `/profile`, hay route layout/guard. Các state loading/empty/error không là màn hình mới.

| Dialog | Screen parent | Purpose | Source | Evidence SP3 |
| --- | --- | --- | --- | --- |
| D01 (không cộng MH) | MH-16 | Tham gia đội bằng mã | [frontend/src/pages/Teams.jsx](../../frontend/src/pages/Teams.jsx) | Desktop/mobile, focus/keyboard/Escape/restore và error/pending |
| D02 (không cộng MH) | MH-12 | Tạo/sửa cuộc thi | [frontend/src/pages/AdminHackathons.jsx](../../frontend/src/pages/AdminHackathons.jsx) | Desktop/mobile, validation/pending/error/focus |

SP3: thu Desktop/Mobile Evidence cho MH-01–MH-21; ưu tiên critical flows Auth/onboarding/security, tìm–lưu, tạo/tham gia đội, review Task/MyTasks, Calendar, privacy và Admin. Chụp loading/empty/error/permission theo ca; dùng dữ liệu giả hợp lệ, che thông tin nhạy cảm. SP1 không chụp screenshot hoặc browser verification.
