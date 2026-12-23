# Phân công nhóm 4 thành viên

Nguồn: PDF trang 1-3, 6-13. Tên thật chưa được cung cấp; giữ TV1-TV4, không tự điền.

| Thành viên | Chủ trì và đầu ra | Phối hợp |
| --- | --- | --- |
| TV1 - chưa có tên | Frontend shell, responsive, navbar/layout/routes; Hackathon list/detail, Admin CRUD cả FE/BE; seed 8-12 cuộc thi | TV2 middleware; TV4 nút Lưu, nguồn dữ liệu nếu có mở rộng |
| TV2 - chưa có tên | Nền tảng backend/DB/Auth; middleware và User; Login/Register/Profile, AuthContext/Axios; seed admin | Review quyền TV3, hỗ trợ DB/security/deploy TV4; không viết thay toàn bộ API |
| TV3 - chưa có tên | Team và Task cả FE/BE; thành viên, teamAccess, Kanban, tiến độ | TV2 review quyền/schema; TV4 test UI Task, tài liệu demo |
| TV4 - chưa có tên | Registration/Dashboard cả FE/BE; tích hợp, E2E, deploy, README/tổng hợp báo cáo | TV1 nút Lưu; TV3 kiểm thử Task; TV2 DB/secrets/backend |

Mỗi người tự viết API và giao diện module, kiểm thử và tài liệu phần mình; trao đổi TV2 khi đổi schema. Mỗi người trình bày module và HTTP flow khi bảo vệ.

Phase 2 đã chốt các route Auth /login, /register, /profile theo xác nhận người dùng; các ghi chú URL Auth chưa chốt trong bảng phân công gốc bên dưới là lịch sử Phase 0.

## File và màn hình sở hữu

| Owner | Backend | Frontend / route |
| --- | --- | --- |
| TV2 | src/config/db.js, src/app.js, src/server.js, models/User.js, routes/auth.routes.js, controllers/auth.controller.js, middleware/auth.js, middleware/error.js | context/AuthContext.jsx, api/client.js, pages/Login.jsx, Register.jsx, Profile.jsx; URL Auth chưa chốt |
| TV1 | models/Hackathon.js, routes/hackathon.routes.js, controllers/hackathon.controller.js | layouts/MainLayout.jsx, components/Navbar.jsx và component chung, features/hackathons/{HackathonCard,Filters,HackathonForm}; /, /hackathons/:id, /admin/hackathons |
| TV3 | models/Team.js, Task.js; routes/team.routes.js, task.routes.js; controllers/team.controller.js, task.controller.js; middleware/teamAccess.js | pages/Teams.jsx, pages/TeamDetail.jsx (Team/Task UI hiện hành); /teams, /teams/:id, /teams/:id/board; năm skeleton TODO cũ đã bỏ tại CQ2 |
| TV4 | models/Registration.js; routes/registration.routes.js, dashboard.routes.js; controllers/registration.controller.js, dashboard.controller.js | features/registrations, features/dashboard; /my-hackathons, /dashboard |

`App.jsx`, `app.js`, `.env.example` là điểm tích hợp chung, phải thông báo trước khi sửa. TV1 cập nhật router frontend, TV2 mount backend /api; TV4 rà trùng/thiếu endpoint. Tên file page ngoài PDF chỉ là vị trí dự kiến, không phải route mới.

## Lộ trình 4 tuần gốc

Tính từ ngày nhóm bắt đầu thực tế, chưa gắn ngày lịch và chưa thay deadline chính thức.

| Tuần | TV1 | TV2 | TV3 | TV4 |
| --- | --- | --- | --- | --- |
| 1 Nền tảng | UI shell/routes/card | Backend/DB/Auth/middleware | Schema/wireframe Team/Task | Schema Registration, wireframe Dashboard/test plan |
| 2 Nghiệp vụ | Hackathon API/Admin/list | Hoàn thiện Auth/review quyền | Team API/UI/member | Registration API/UI, nút Lưu |
| 3 Tích hợp | Responsive/fix UI | Review API/security/test | Task API/UI/tiến độ | Dashboard/E2E/deploy thử |
| 4 Hoàn thiện | Ảnh demo/báo cáo | Security/seed/báo cáo | Fix Team/Task/demo/báo cáo | Deploy chính/README/tổng hợp |

Merge theo PDF: khung → Auth → Hackathon → Team/Task → Registration/Dashboard. Kế hoạch Phase chuẩn hóa tại IMPLEMENTATION_PLAN bổ sung gate để kiểm soát phạm vi, không thay phân công/4 tuần gốc. Không tự bắt đầu công việc tuần tiếp theo khi chưa có yêu cầu Phase.

Git: setup/frontend (TV1), setup/backend (TV2); feature/auth, feature/hackathons, feature/teams, feature/tasks, feature/registrations, feature/dashboard, chore/deploy. PR có người khác review và kiểm tra chạy được; lấy main mới trước nhánh, không push thẳng main. Mỗi tuần demo tích hợp.

Bàn giao: repo cả nhóm/TV2; README TV4 + cả nhóm; deploy TV4 có TV2 hỗ trợ; báo cáo/slide/demo cả nhóm. Chưa thao tác collaborator, PR hoặc deploy trong Phase 0.
