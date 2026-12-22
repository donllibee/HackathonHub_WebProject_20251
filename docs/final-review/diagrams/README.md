# Diagram library

Các file `.mmd` là Mermaid source, chưa render bằng engine. Sơ đồ mô tả implementation static, không chứng minh runtime. D03 là quan hệ logic MongoDB, không FK tự enforce; D08 là Actor–Use Case tương đương flowchart, không UML notation đầy đủ. D04 mô tả cấu hình dự kiến, không xác nhận deployment hiện tại.

| ID / title | Purpose và giải thích | Source evidence |
| --- | --- | --- |
| [D01 Context/container](01-context.mmd) | Người dùng thao tác SPA, API sở hữu DB và tích hợp ngoài; không direct browser→DB | main:9,app:6,sourceSync:108,email:1 |
| [D02 FE/BE layers](02-layers.mmd) | Context chia state, pages dùng API wrapper; controllers trực tiếp Mongoose | main/App/client; app/routes/controllers |
| [D03 Logical DB](03-database.mmd) | Registration nối U/H, membership embedded; refs không là FK | models/User,Team,Task,Registration,H,TeamJoinRequest |
| [D04 Deployment](04-deployment.mmd) | Local so với Vercel/Render/Atlas; HTTPS tại host | render.yaml:2–22,vercel.json,env examples |
| [D05 Startup/activity](05-startup.mmd) | Config/DB/index trước listen; scheduler sau listen; fail fast | server:8–44 |
| [D06 Request/activity](06-request.mmd) | Middleware/validation/quyền/DB/error/state theo request có auth | client:8–19,app:13–45,teamMutation:6–15 |
| [D07 States](07-states.mmd) | Task bốn status và Registration hai status; overdue không state | taskWorkflow:11–33,registration:15–20 |
| [D08 Actors/use cases/journey](08-usecases.mmd) | Actor và thao tác chính; discovery→tracking→team→task là journey | App:29–54,routers,flow05 |
| [D09 Authentication](09-auth.mmd) | Login/quota/security và lần gọi protected sau đó | auth.controller:11–18,middleware/auth:5–19 |
| [D10 Discovery](10-discovery.mmd) | find/count, archived detail, UI empty/error | hackathon.controller:9–21 |
| [D11 Saved](11-saved.mmd) | Owner mutation và session guard, không đăng ký BTC | registration:9–25,RegistrationsContext:33–50 |
| [D12 Team](12-team.mmd) | Public approve hoặc private code, transaction và unique | team.controller:128–308,Team:11–13 |
| [D13 Task](13-task.mmd) | Assignee submit, Leader review/reopen; conflict branch | task.controller:18–73,teamMutation:6 |
| [D14 Calendar](14-calendar.mmd) | Ba nguồn, all-pages/rescan và local filter | loadCalendar:6–38,calendar:46–99 |
| [D15 Privacy](15-privacy.mmd) | Authenticated viewer, canView, shared-team-only activity | publicProfile:7–24,profilePrivacy:8–31 |
| [D16 Admin](16-admin.mmd) | Backend role check, validate/save/archive | hackathon.routes:8–12,controller:23–51 |
| [D17 Sync](17-sync.mmd) | In-process timer, serial adapter/error isolation/upsert | server:25–31,sourceSync:35–151 |

Legend chung: arrow là call/data/control, database cylinder là MongoDB; actor contextual Leader/Assignee có thể cùng một User. Không có message broker/worker/service layer giả. D05/D06/D08 có thể dùng như activity/journey flowchart, ghi rõ ký pháp khi đưa vào báo cáo. Caption và source evidence phải đi cùng hình khi xuất.
