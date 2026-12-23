# HackathonHub — Project Inventory

HackathonHub là Project IT4409 — Công nghệ Web và dịch vụ trực tuyến, Đại học Bách khoa Hà Nội. Mục tiêu: tập trung khám phá cuộc thi, lưu/tracking tự khai báo và phối hợp đội/Task. Đăng ký chính thức diễn ra tại website ban tổ chức; Registration và membership không chứng minh tham gia thực tế.

## Repository baseline và incremental audit

- Ngày kiểm kê: 2026-12-22, Asia/Saigon. HEAD `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6`, ban đầu `main`, working tree sạch; tạo `docs/submission-preparation` từ HEAD đó. Local main/origin/main cùng SHA (ahead0/behind0) theo refs sẵn có; không fetch, không chứng minh remote mới nhất.
- R0–R3: [PROJECT_REVIEW](../docs/PROJECT_REVIEW.md), [PRODUCT_REFINEMENT_PLAN](../docs/PRODUCT_REFINEMENT_PLAN.md), baseline `1647431` ngày20/12. Dùng bối cảnh/findings; không áp mô tả cũ preparing/MyTasks fan-out/start-end Calendar lên implementation hiện tại.
- Review gần nhất: [final-review](../docs/final-review/README.md), baseline `623a5ffa3543a326ef88970ff7da9be0f83a9a79` ngày22/12. Tái sử dụng inventory, contract/schema/security, remaining gates và AUD-01–13; review đó PARTIAL, không đổi thành full system review PASS.
- Git diff từ623a5ff tới HEAD: chỉ4 application/test files thay đổi: backend team.controller, frontend Teams/TeamDetail/productIntegration.test; phần còn lại là review docs/PROGRESS. Đã đọc delta/controller/route/guards và current entries. Từ1647431 có nhiều enhancement/sync/branding thay đổi; dùng review gần nhất và plans tương ứng để tránh full review lại.
- Delta cần cập nhật: POST /teams yêu cầu Registration saved/registered (legacy preparing được chấp nhận); Teams combobox chọn từ registrations, join dialog; bỏ điều hướng Board nhưng giữ route variant. Product integration test đổi theo selector. Chưa có runtime verification mới.

## Phạm vi, actors và module

8 actors/quan hệ tại [TN catalog](catalogs/REQUIREMENTS.md): Guest, User, Admin, Team Leader, Team Member, Assignee, Scheduler, External Services. Leader/member/assignee là quan hệ theo tài nguyên, không phải User.role mới.

Modules có source: Authentication, Account Security, Onboarding, Hackathon Discovery/Detail, Saved Hackathons/Registration Tracking, Team Workspace (public requests/private invite), Task Management/review, My Tasks, Calendar, Profile/Privacy/statistics/retained Activity API, Administration và External Integration. Chi tiết27 FR tại [Requirements](catalogs/REQUIREMENTS.md). Brand integration là hỗ trợ UI, không FR độc lập cho từng asset/button.

Ngoài sản phẩm: chat, AI feature, OAuth/MFA, organizer portal/đăng ký tự động, team leave/transfer/delete và xóa tài khoản. `/dashboard` và `/profile/activity` là redirects; Board là TeamDetail variant.

## Technology Stack — phiên bản manifest

[frontend/package.json](../frontend/package.json): Node24.24.0/npm11.21.3; React/ReactDOM19.3.1, Router7.18.7, Axios1.22.0; Vite8.4.3, Tailwind/@tailwindcss-vite4.3.5, plugin-react6.3.1.

[backend/package.json](../backend/package.json): CommonJS Node24.24.0/npm11.21.3; Express5.3.0, Mongoose9.13.5, bcrypt6.0.0, jsonwebtoken9.0.3, dotenv18.0.10, cors2.8.6; nodemon3.1.11 dev. MongoDB Atlas là lựa chọn tài liệu; version/cluster/runtime production UNKNOWN. Không chạy installed tree, npm audit hoặc đo hosting versions trong SP1.

## Architecture, services và deployment

Browser React → Axios Bearer → một Express backend `/api` → Mongoose → một MongoDB; routes→middleware→controllers→models/utils/services. Profile embed trong User; Team/Task/JoinRequest dùng transaction cần replica-set capable DB. Calendar tổng hợp3 nguồn dữ liệu frontend, không Event collection. Xem [architecture hiện có](../docs/final-review/04_SYSTEM_ARCHITECTURE.md); không tạo ERD chi tiết mới trong SP1.

External Services: Brevo qua [email adapter](../backend/src/services/email.js) cho recovery/change-email, config/delivery thực tế UNKNOWN; 13 nguồn tại [adapter registry](../backend/src/services/sources/index.js): Devpost, MLH, Devfolio, Hack Club, Unstop, DoraHacks, ETHGlobal, TAIKAI, HackQuest, All Hackathons, Eventbrite, Hack2skill, HackHQ. Scheduler startup/12h trong cùng backend, không webhook/API sync; live availability/freshness chưa kiểm SP1. Không có numeric total hackathons mới được đo trong lượt này.

Repository config VERIFIED: [render.yaml](../render.yaml) Node web/backend, main, install `npm ci --omit=dev`, start `npm start`, health `/api/health`, autoDeployTrigger off; [frontend/vercel.json](../frontend/vercel.json) Vite install/build/dist + SPA rewrite; [Vite config](../frontend/vite.config.js) API baseURL guard. Đây là cấu hình repo, không chứng minh dashboard hosting đang khớp. AUD-04 thiếu AUTH_RATE_KEY_SECRET provisioning trong blueprint; không kết luận production thiếu secret. Deployed SHA/runtime/env presence/proxy/T08 chi tiết UNKNOWN; không deploy/truy cập DB/provider trong SP1. Historical online evidence tại [6E](../docs/PHASE_6E_LIVE_VERIFICATION.md).

## Thống kê suy ra từ catalogs

| Đối tượng | Số lượng | Nguồn/đơn vị |
| --- | --- | --- |
| Actors | 8 | REQUIREMENTS |
| Product Objectives | 3 | REQUIREMENTS |
| Functional Requirements | 27 | REQUIREMENTS |
| Non-functional Requirements | 10 | REQUIREMENTS |
| Business Processes | 9 | REQUIREMENTS |
| UI Screens | 21 | SCREEN_CATALOG |
| API Operations (gồm health) | 54 | API_CATALOG |
| Mongoose Models / Collection names suy ra | 7 | DATA_MODEL_CATALOG (không live DB) |
| Security Controls | 15 | SECURITY_CATALOG (static) |
| Named Automated Test Cases | 160 | TEST_INVENTORY (không assertion count) |
| Manual Gate Scenarios | 8 | TEST_INVENTORY (không assertion count) |
| TC entries | 168 | TEST_INVENTORY (không assertion count) |

API method breakdown: DELETE=5, GET=21, PATCH=8, POST=20, tổng54. 21 screens gồm404;2 dialogs phụ không cộng.7 collection names suy ra, không gồm embedded docs.15 controls có source, chưa xác nhận current runtime.25 test files/160 named cases;8 manual gate scenarios →168 TC entries,12 script suites chỉ liệt kê riêng. Không cộng H01–H13 historical results thành TC mới.

Traceability:37/37 FR/NFR có artifact reference;27/27 FR có source và test/scenario mapping;0 current runtime acceptance được chạy SP1. Đây là coverage của hồ sơ, không là test coverage hay mức đạt sản phẩm. NFR-04 chưa threshold/benchmark, NFR-08 chưa dedicated case mapping.

## Tài liệu cũ tái sử dụng và giới hạn

Tái sử dụng README, PROJECT_SPEC, ARCHITECTURE, API_SPEC, DATABASE, TEAM_ASSIGNMENT và IMPLEMENTATION_PLAN cho baseline/ownership; PROGRESS và enhancement plans cho scope đã duyệt; PROJECT_REVIEW/R3 và final-review cho inventory/security/findings; Phase reports cho historical evidence. Không chép toàn bộ nội dung hoặc đọc Brand Kit/binary assets. Các contract cũ phải đối chiếu source/addenda; không dùng kế hoạch như chứng cứ đã triển khai. Nội dung cần tái xác minh tập trung Teams delta, API/spec drift, Calendar expectations, actual DB indexes/migration, email/proxy/hosting/current E2E và NFR measurements.

Danh mục Markdown hiện có (liệt kê artifacts, không khẳng định mỗi file đã được rà từng dòng):

| Artifact | Vai trò |
| --- | --- |
| [README.md](../README.md) | Project / assets overview |
| [docs/ADMIN_ENHANCEMENT_REVIEW.md](../docs/ADMIN_ENHANCEMENT_REVIEW.md) | Plan / evidence / specification (xem file) |
| [docs/API_SPEC.md](../docs/API_SPEC.md) | Plan / evidence / specification (xem file) |
| [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) | Plan / evidence / specification (xem file) |
| [docs/ATLAS_SETUP.md](../docs/ATLAS_SETUP.md) | Plan / evidence / specification (xem file) |
| [docs/AUTH_ENHANCEMENT_PLAN.md](../docs/AUTH_ENHANCEMENT_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/BAO_CAO_BTL.md](../docs/BAO_CAO_BTL.md) | Plan / evidence / specification (xem file) |
| [docs/BRAND_INTEGRATION_PLAN.md](../docs/BRAND_INTEGRATION_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/CALENDAR_ENHANCEMENT_PLAN.md](../docs/CALENDAR_ENHANCEMENT_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/DATABASE.md](../docs/DATABASE.md) | Plan / evidence / specification (xem file) |
| [docs/DEPLOYMENT_GUIDE.md](../docs/DEPLOYMENT_GUIDE.md) | Plan / evidence / specification (xem file) |
| [docs/HANDOVER.md](../docs/HANDOVER.md) | Plan / evidence / specification (xem file) |
| [docs/IMPLEMENTATION_PLAN.md](../docs/IMPLEMENTATION_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/MERGE_A_REVIEW.md](../docs/MERGE_A_REVIEW.md) | Plan / evidence / specification (xem file) |
| [docs/MYTASKS_ENHANCEMENT_PLAN.md](../docs/MYTASKS_ENHANCEMENT_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_1_TEST_REPORT.md](../docs/PHASE_1_TEST_REPORT.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_2_TEST_REPORT.md](../docs/PHASE_2_TEST_REPORT.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_3_TEST_REPORT.md](../docs/PHASE_3_TEST_REPORT.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_5_TEST_REPORT.md](../docs/PHASE_5_TEST_REPORT.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_6A_TEST_REPORT.md](../docs/PHASE_6A_TEST_REPORT.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_6B_TEST_REPORT.md](../docs/PHASE_6B_TEST_REPORT.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_6C_TEST_REPORT.md](../docs/PHASE_6C_TEST_REPORT.md) | Plan / evidence / specification (xem file) |
| [docs/PHASE_6E_LIVE_VERIFICATION.md](../docs/PHASE_6E_LIVE_VERIFICATION.md) | Plan / evidence / specification (xem file) |
| [docs/PRODUCT_ENHANCEMENT_PLAN.md](../docs/PRODUCT_ENHANCEMENT_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/PRODUCT_REFINEMENT_PLAN.md](../docs/PRODUCT_REFINEMENT_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/PROFILE_ENHANCEMENT_PLAN.md](../docs/PROFILE_ENHANCEMENT_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/PROGRESS.md](../docs/PROGRESS.md) | Plan / evidence / specification (xem file) |
| [docs/PROJECT_REVIEW.md](../docs/PROJECT_REVIEW.md) | Plan / evidence / specification (xem file) |
| [docs/PROJECT_SPEC.md](../docs/PROJECT_SPEC.md) | Plan / evidence / specification (xem file) |
| [docs/SAVED_HACKATHONS_ENHANCEMENT_PLAN.md](../docs/SAVED_HACKATHONS_ENHANCEMENT_PLAN.md) | Plan / evidence / specification (xem file) |
| [docs/SLIDES_DEMO.md](../docs/SLIDES_DEMO.md) | Plan / evidence / specification (xem file) |
| [docs/TEAM_ASSIGNMENT.md](../docs/TEAM_ASSIGNMENT.md) | Plan / evidence / specification (xem file) |
| [docs/final-review/00_EXECUTIVE_SUMMARY.md](../docs/final-review/00_EXECUTIVE_SUMMARY.md) | Review/knowledge base |
| [docs/final-review/01_SYSTEM_INVENTORY.md](../docs/final-review/01_SYSTEM_INVENTORY.md) | Review/knowledge base |
| [docs/final-review/02_PRODUCT_BUSINESS_REVIEW.md](../docs/final-review/02_PRODUCT_BUSINESS_REVIEW.md) | Review/knowledge base |
| [docs/final-review/03_USER_JOURNEY_UX_REVIEW.md](../docs/final-review/03_USER_JOURNEY_UX_REVIEW.md) | Review/knowledge base |
| [docs/final-review/04_SYSTEM_ARCHITECTURE.md](../docs/final-review/04_SYSTEM_ARCHITECTURE.md) | Review/knowledge base |
| [docs/final-review/05_SYSTEM_BEHAVIOR_AND_FLOWS.md](../docs/final-review/05_SYSTEM_BEHAVIOR_AND_FLOWS.md) | Review/knowledge base |
| [docs/final-review/06_API_AND_DATABASE_REFERENCE.md](../docs/final-review/06_API_AND_DATABASE_REFERENCE.md) | Review/knowledge base |
| [docs/final-review/07_TECHNICAL_SECURITY_REVIEW.md](../docs/final-review/07_TECHNICAL_SECURITY_REVIEW.md) | Review/knowledge base |
| [docs/final-review/08_REPORT_KNOWLEDGE_BASE.md](../docs/final-review/08_REPORT_KNOWLEDGE_BASE.md) | Review/knowledge base |
| [docs/final-review/09_DEFENSE_PREPARATION.md](../docs/final-review/09_DEFENSE_PREPARATION.md) | Review/knowledge base |
| [docs/final-review/10_FINDINGS_AND_REFINEMENT_ROADMAP.md](../docs/final-review/10_FINDINGS_AND_REFINEMENT_ROADMAP.md) | Review/knowledge base |
| [docs/final-review/EVIDENCE_INDEX.md](../docs/final-review/EVIDENCE_INDEX.md) | Review/knowledge base |
| [docs/final-review/README.md](../docs/final-review/README.md) | Review/knowledge base |
| [docs/final-review/diagrams/README.md](../docs/final-review/diagrams/README.md) | Review/knowledge base |
| [branding/README.md](../branding/README.md) | Project / assets overview |

Baseline PDF thiết kế [v1.0](../HackathonHub_Phan_cong_va_huong_dan_trien_khai.pdf) vẫn giữ nguyên, dùng Markdown tương ứng đã đủ cho SP1; không là rubric chính thức. Chưa có ba template môn học; không tạo Word/Excel/PPT. Những việc tiếp theo phân tại [Gap Analysis](SUBMISSION_GAP_ANALYSIS.md), không mở SP2 tự động.
