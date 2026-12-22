# 03 — User journey và UI/UX

Information architecture thực tế tại App.jsx:29–56: Guest có Discovery/detail/auth/recovery; User có Saved/Teams/MyTasks/Calendar/Profile/Security; Admin có Dashboard/Hackathons/Users. `/dashboard` và `/profile/activity` redirect để tương thích. Navbar:63–65 chọn nhóm Admin, không ngăn Admin gọi API workspace nếu có quyền tài nguyên.

Mỗi journey dưới đây là **S** (đường đi từ code), không phải E2E đã chạy. Feedback chung: Loading/ErrorMessage/EmptyState; HTTP401 xóa đúng session cũ qua interceptor, 403/404 từ chối quyền, 409 báo xung đột, network error có retry ở các trang đọc. Failure chuyên biệt được ghi riêng.

| Journey / goal / entry | Preconditions và steps / decisions | Outcome, failure và friction / đề xuất |
| --- | --- | --- |
| J01 Guest khám phá / | Không cần session → nhập q/topic/format/openOnly → page → detail → link nguồn/đăng ký | List/detail; archived404, invalid query400. Không có user sorting option; startDate asc cố định. Giữ bộ lọc gọn |
| J02 Tạo tài khoản /register | name/email/password hợp lệ → register201 → lưu session → onboarding | duplicate409, storage lỗi yêu cầu login lại. Register không xác minh email ban đầu; không tuyên bố đã verified email |
| J03 Onboarding /onboarding | user.onboardingCompleted=false → điền profile/privacy → save revision → complete | thiếu trường400/stale409 → reload; legacy missing không bị ép. Required bio/headline/organization/role/experience/skills có thể dài với người chỉ muốn save; cần PO chọn |
| J04 Tìm/lưu / | Login + complete → SaveButton → create R → context cập nhật/reload → Saved | duplicate409 reload; missing/archived404; trạng thái mutation theo owner session. Không cần thêm trang save khác |
| J05 Đăng ký ngoài /my-hackathons | đã save → mở website BTC → tự thực hiện → quay lại đánh dấu registered | Không có callback từ BTC; vẫn cho chuyển về saved. Không có bằng chứng đăng ký chính thức. Nhãn/action cần user hiểu đây là tự ghi nhận |
| J06 Tạo/private join /teams | chưa có team cùng H → create; Leader tạo mã → người nhận nhập mã | mã expired410/invalid404/đội trùng409; tạo mã chỉ trả plaintext một lần, reload không lấy lại. Thông báo rõ cách tạo lại |
| J07 Public team /hackathons/:id | nhìn public list → login/complete → gửi message → Leader duyệt | pending→approved/rejected; approve cùng H khác team409; không có nút withdraw/leave/transfer. Đưa lifecycle vào quyết định, không tự mở scope |
| J08 Giao Task /teams/:id/board | Leader → editor → title/assignee/dueDate → create201 | validation400; form focus và restore trigger có code. Deadline bắt buộc; giữ board làm nơi quản lý nhóm |
| J09 Thực hiện/gửi duyệt Board hoặc MyTasks | assignee → nhận todo → làm → submit in_review | không nhảy done trực tiếp; conflict409 và permission403; MyTasks cập nhật rồi đọc lại. Không có file submission/attachment, gửi duyệt chỉ chuyển trạng thái |
| J10 Review Board | Leader → nhập comment → approve/reject; done có reopen | approve done, reject in_progress; bắt comment cả approve. Cân nhắc optional approve comment nếu PO chọn, giữ reject có lý do |
| J11 Workspace /my-tasks | login/complete → load summary + items → URL filters/page → dialog hoặc Board | query invalid400, stale controls disabled, page clamp sau mutation; return context giữ query. Không trùng Board vì scope chỉ assigned across teams |
| J12 Calendar /schedule | load3 sources → month/filter → ngày hoặc +N → event link | tháng mới fetch; filter/day không fetch; partial source failure không hiển thị lịch giả đầy đủ. Team-only không registration status; N+1 pages không là snapshot |
| J13 Profile/privacy /profile | owner edit → revision save; visibility members/team_members/private; preview | stale409; người khác inaccessible404; Guest không vào PublicProfile. UI cần diễn đạt phạm vi “thành viên” cho đúng |
| J14 Recovery /forgot-password | enabled config → nhập email → phản hồi generic → email fragment link → reset | unavailable503/rate429/invalid-used-expired400; email delivery chưa kiểm chứng. Không auto login sau reset |
| J15 Admin /admin/dashboard | role admin + complete → counts → list/filter → create/edit/archive/restore | user API403; confirm archive/restore; không có user role editor. Sync có thể ghi đè edit; hiển thị provenance/ownership sau quyết định |
| J16 Scheduler background | server listen → startup run → 12h timer | không có progress UI; lỗi nguồn log generic/counts, giữ records. Admin chưa thấy last successful sync; dữ liệu cũ có thể khó nhận biết |

UI system thực sự dùng shared Button/Input/Card/Loading/ErrorMessage/EmptyState, ManagementPagination; styles.css và brand tokens/font assets, AuthBrandPanel, BrandLogo. Đây là tái sử dụng component, không chỉ cùng màu. Một số page vẫn chứa markup/domain classes riêng (profile.css, savedHackathons.css, myTasks.css), phù hợp scope; không cần redesign toàn bộ.

Source evidence tích cực: Button.jsx:13–17 có busy/disabled/aria-busy và focus-visible; MyTasks.jsx:165–178 có arrow/Home/End tab navigation; PersonalTaskItem.jsx:101–146 dùng native dialog, focus heading/restore; TeamDetail.jsx:91–107 quản lý focus editor; Schedule.jsx:142–183 có filter aria-pressed, day aria-current, selected-day +N. Destructive operations dùng confirmation ở page tương ứng; cần browser kiểm cả cancel không request và accept đúng request.

AUD-10: Navbar mobile drawer chỉ có toggle/Escape; trong code đọc được không có focus transfer/restore, trap hoặc inert background. Đó là gap static, ảnh hưởng Tab thực tế **NEEDS VERIFICATION**; chưa kết luận WCAG fail. Source Navbar.jsx:67–73,164–205.

Chưa quan sát visual nên **không** kết luận contrast toàn app, bố cục 320px, zoom200%, font swap, nội dung dài, keyboard order hoặc screen reader đã đạt. Brand kit contrast report là H của asset palette, không thay kiểm tra rendered UI. Checklist acceptance: login/onboarding error, Saved0/1/nhiều trang và toast, MyTasks0/error/stale/dialog, Calendar ngày0/3/>3 events + mobile, public/private profile, Admin cancel archive; chạy keyboard và Network ở cùng luồng. Không yêu cầu full redesign khi chưa có bằng chứng.
