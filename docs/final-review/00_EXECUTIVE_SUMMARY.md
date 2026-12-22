# 00 — Executive summary

HackathonHub có mạch sản phẩm rõ: khám phá cuộc thi → lưu và tự ghi nhận đăng ký ngoài hệ thống → hình thành đội → giao/nhận/gửi duyệt công việc → theo dõi hạn. Đây là workspace cho người tham dự, không phải cổng ban tổ chức. Các module hiện có đủ cơ sở cho một bài tập full-stack có chiều sâu; chưa đủ bằng chứng để tuyên bố bản hiện tại sẵn sàng nghiệm thu cuối hoặc vận hành thật.

Baseline: 2026-12-22, `main`, `623a5ffa3543a326ef88970ff7da9be0f83a9a79`, Git sạch trước review. Nguồn yêu cầu là pasted audit R0–R7, AGENTS, checkpoint và IMPLEMENTATION_PLAN. Source là bằng chứng implementation; PDF vẫn là baseline yêu cầu, không mở lại toàn PDF vì Markdown đủ để xác định các chênh lệch hiện tại. Các thay đổi enhancement được quan sát không được diễn giải là đã vượt gate T01–T08.

Điểm nên giữ:

- Express routers/controllers trực tiếp dùng Mongoose, vừa sức nhóm sinh viên; không có service/repository giả. FE có Context cho auth/registrations và state cục bộ cho page ([04](04_SYSTEM_ARCHITECTURE.md)).
- Quyền đội thực thi trong backend và transaction; Admin không có bypass. Personal tasks lọc đồng thời assignee và membership hiện tại ([05](05_SYSTEM_BEHAVIOR_AND_FLOWS.md)).
- Profile có revision/CAS; authVersion thu hồi session khi đổi/reset mật khẩu hoặc logout-all; privacy DTO chọn trường ([07](07_TECHNICAL_SECURITY_REVIEW.md)).
- Saved, MyTasks và Calendar phục vụ ba mục tiêu khác nhau; shared Button/Input/Pagination và brand assets đã được dùng thực tế ([03](03_USER_JOURNEY_UX_REVIEW.md)).

Vấn đề chính: sync có thể ghi đè chỉnh sửa Admin; ngày được suy ra nhưng giao diện không phân biệt độ tin cậy; invariant dates có rủi ro concurrent update; startup chưa await các index Team/JoinRequest; Render blueprint thiếu secret bắt buộc. Chi tiết và phạm vi ảnh hưởng trong [finding register](10_FINDINGS_AND_REFINEMENT_ROADMAP.md). Không có P0 được xác lập.

| Readiness | Đánh giá | Cơ sở |
| --- | --- | --- |
| Academic scope | NEEDS IMPROVEMENT | Có đủ module chính và flow minh họa; current contract/lịch sử còn lẫn, cần bằng chứng gate hiện tại |
| Báo cáo kỹ thuật | NEEDS IMPROVEMENT | Bộ tài liệu có flow/API/model/diagram; rubric, thành viên/đóng góp và kết quả runtime mới còn thiếu |
| Demo tại HEAD | NOT VERIFIED | Không chạy ứng dụng/DB/browser ở lượt này |
| Production | NOT VERIFIED | Repo có cấu hình hosting, không xác nhận deployed commit/env/index/email; không truy cập hạ tầng |
| Data ingestion | NEEDS IMPROVEMENT | Có timeout/dedupe/guard; thiếu chính sách sở hữu field, freshness và provenance ngày |
| Visual/accessibility | NOT VERIFIED | Có semantic controls và focus code; chưa quan sát giao diện hiện tại |

Product Owner cần quyết định quyền ưu tiên giữa sync/Admin, xử lý ngày thiếu, hành vi đội sau archive, lifecycle kết thúc đội và mức bắt buộc onboarding. Đây là quyết định sau review, không là yêu cầu triển khai mới.

Static review bao gồm entrypoints, routes, models và các controller/helper/page quan trọng; không đọc generated bundles/node_modules/binary assets. Đã chạy 4 assertion fixture cho sync/date/dedupe; chưa chạy build, toàn suite, DB, email hay browser. Evidence lịch sử: Phase6E có kiểm chứng ngày 2026-12-16, checkpoint 2026-12-21 ghi 26 test sync/hackathon PASS; không dùng chúng để chứng nhận HEAD.

**COMPREHENSIVE PRODUCT & SYSTEM AUDIT — PARTIAL — REMAINING REVIEW REQUIRED.** Remaining review là kiểm chứng môi trường an toàn, audit sâu từng parser với fixture biên/live, current contract đầy đủ từng error branch và acceptance UI; xem 07. Không sửa ứng dụng, không commit/push/merge/deploy.
