# 02 — Product và business review

Giá trị cốt lõi là giảm việc phân tán thông tin cuộc thi và công việc nhóm. Sinh viên cần biết cuộc thi nào phù hợp, mình đã tự đăng ký ở ngoài chưa, thuộc đội nào, phải làm việc gì và hạn nào sắp tới. Source hiện nối đủ các nhóm chức năng đó; không có kết nối xác nhận đăng ký từ ban tổ chức.

| Module | Giá trị / độ hoàn chỉnh static | Quyết định đề xuất và trade-off |
| --- | --- | --- |
| Discovery/detail | Cao; search/filter/page/link thật, archive public | KEEP; không cần recommendation engine |
| Saved | Cao; hai status, metrics, literal filter/sort/page | KEEP; thiếu topic/format DTO làm card ít ngữ cảnh (AUD-09) |
| Team | Cao; public request và private invite rõ hai cách đồng ý | IMPROVE archive/membership lifecycle; không tự thêm leave/transfer khi scope chưa chọn |
| Task Board | Cao; enforce assignee/leader và review | KEEP; bắt buộc comment cả approve tăng thao tác, cân nhắc SIMPLIFY sau quyết định |
| MyTasks | Cao; đọc nhiệm vụ cá nhân đa đội, không thay board | KEEP; dùng cùng status API nên tránh hai workflow độc lập |
| Calendar | Cao; hạn đăng ký và hạn việc, dedupe | KEEP; snapshot paging và clock freshness cần xác minh |
| Profile/privacy | Vừa–cao cho tìm đồng đội; CAS/visibility | KEEP; onboarding nhiều trường có thể gây bỏ cuộc, chưa có số đo |
| Account security | Cao; recovery/logout-all/password/email | KEEP; config/provider/proxy cần acceptance, không thêm OAuth chỉ để đủ tính năng |
| Admin | Cần thiết; dashboard/count/users read-only/CRUD mềm | KEEP; user management không bao gồm khóa/xóa/đổi role |
| Multi-source sync | Cao cho discovery, maintenance cao nhất vì 13 parsers | IMPROVE provenance/freshness/ownership; DEFER thêm nguồn đến khi kiểm chứng nguồn hiện có |
| Activity/Dashboard cũ | API vẫn có giá trị consumer hiện tại, UI riêng đã bỏ | Không xóa API theo cảm tính; SIMPLIFY tài liệu lịch sử trước |

Business rules trích từ source (S):

| BR | Điều kiện / hành động / cấm / side effect | Enforce và đánh giá |
| --- | --- | --- |
| BR01 | register chỉ tạo role user; password ≥8 ký tự, ≤72 byte | auth.controller:5; validateAuth; hợp lý |
| BR02 | onboarding false chặn workspace; missing legacy coi completed | utils/onboarding:1; middleware/onboarding; cố ý tương thích, không suy ra mọi legacy đã điền đủ |
| BR03 | public H chỉ archived=false; save/create team cần active | hackathon:19; registration:11; team:49; archive giữ dữ liệu cũ |
| BR04 | R duy nhất user/H, body không chọn owner | Registration:7; registration:10–24; saved↔registered thủ công, không xác nhận ngoài |
| BR05 | một user tối đa một team/H; Leader thuộc memberIds | Team:11; team:50–55,208–217; phụ thuộc index thật |
| BR06 | private join cần mã chưa hết hạn; public join cần Leader approve | team:190–308; đổi sang public thu hồi mã; hợp lý |
| BR07 | remove chỉ Leader, cấm xóa Leader và người còn bất kỳ Task | team:311–317; done cũng chặn, cần reopen/reassign hoặc delete Task trước |
| BR08 | task mới todo, assignee trong đội, dueDate bắt buộc | task:8–15; teamInput:9–25; không có task không deadline trong create hiện tại |
| BR09 | assignee todo→in_progress→in_review; Leader approve/reject/reopen | task:26–28,44–73; taskWorkflow; Admin không bypass |
| BR10 | reassign done bị409; reassign task khác reset todo + review fields | task:30–35; đúng chống giữ approval của người trước |
| BR11 | taskId phải thuộc team URL; membership được đọc lại trong transaction | task:22; teamMutation:6–15; chống stale permission snapshot |
| BR12 | profile/privacy update dùng revision, stale409 | profile.controller:8–14; hợp lý tránh mất thay đổi |
| BR13 | public profile cần login và canView, email/social opt-in; activity chỉ shared teams | publicProfile:7–24; privacy:8–31; không public internet |
| BR14 | overdue derived: R saved past; K past khác done | Schedule:30–31; savedHackathons helper; không lưu status overdue |
| BR15 | sync upsert nguồn/id hoặc cùng nguồn URL, preserve archived | sourceSync:71–101; **không preserve Admin fields** AUD-01 |

Cross-module consistency:

- Discovery → Saved dùng SaveButton/RegistrationsContext chung. Review cũ R2-01 về mutation vượt session đã có guard owner/token/generation/sequence tại RegistrationsContext:33–40; đánh dấu **static resolved**, race runtime vẫn N.
- MyTasks không còn tải toàn bộ tasks của từng team như review cũ R2-04: personalTasks.controller:56–78 aggregate `$facet`, membership scope, server pagination. N+1 Registration vẫn còn, không gộp thành lỗi MyTasks cũ.
- Team-only Calendar không ngầm coi user đã saved/registered; saved record được ưu tiên khi dedupe cùng H. API `/schedule` chỉ trả nguồn Registration, frontend mới tổng hợp thêm Teams/Tasks.
- Calendar giữ archived metadata để chặn public detail link; không tự hủy task/registration khi H archive. Tuy nhiên direct join/request/review không kiểm archived H (AUD-06), cần chọn chính sách trước sửa.
- Profile bỏ tab Activity nhưng privacy showActivity vẫn điều khiển shared activity ở profile người khác; hai việc khác nhau, không coi là dead code.
- Admin counts là tổng số record, không phải số đăng ký chính thức/active users; API_ONLY Dashboard cũ không chứng minh còn màn hình Dashboard.
- Sync không tự refresh trang đang mở; data mới được thấy khi fetch lại. Không có WebSocket/global query cache invalidation.

ĐỦ ở mức bài tập: discovery, self tracking, hợp tác có review, privacy và admin. THIẾU chủ yếu là evidence hiện tại và chính sách dữ liệu; leave/transfer không phải bắt buộc MVP. THỪA chưa chứng minh module nào; 13 nguồn làm tăng chi phí bảo trì nhưng chưa có dữ liệu để yêu cầu xóa cụ thể. CHƯA HỢP LÝ: dữ liệu ngày suy ra có vẻ chính xác trên UI và sửa tay có thể mất sau sync. TỐT: backend ownership và sự tách biệt đăng ký nội bộ/đăng ký chính thức.
