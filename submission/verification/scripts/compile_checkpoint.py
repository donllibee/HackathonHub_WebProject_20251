"""Compile SP3 Checkpoint 1 from captured executions; never executes tests."""
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[3]
V = ROOT / 'submission/verification'
E = ROOT / 'submission/evidence'
BASE = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
DATE = '2026-12-22'

def write(name, text):
    (V / name).write_text(text.strip() + '\n', encoding='utf-8')

def rows(path, pattern):
    return [[x.strip() for x in line.split('|')[1:-1]] for line in path.read_text(encoding='utf-8').splitlines()
            if re.match(pattern, line)]

inventory = rows(ROOT / 'submission/catalogs/TEST_INVENTORY.md', r'^\| TC-\d{3} \|')
inventory = [r for r in inventory if int(r[0][3:]) <= 168]
assert len(inventory) == 168
names = {r[2]: r for r in inventory[:160]}
assert len(names) == 160
results = {}
for log in ['backend.tap', 'frontend.tap', 'foundation-config-retry.tap']:
    p = E / 'automated-tests' / log
    text = p.read_text(encoding='utf-8')
    # Portable evidence: replace workstation paths, retaining source locations.
    text = text.replace(str(ROOT).replace('\\', '\\\\'), '<workspace>').replace(str(ROOT), '<workspace>').replace(ROOT.as_posix(), '<workspace>')
    text = '\n'.join(line.rstrip() for line in text.splitlines()) + '\n'
    p.write_text(text, encoding='utf-8')
    for match in re.finditer(r'^(not ok|ok) \d+ - (.+)$', text, re.M):
        name = match[2].strip()
        assert name in names, name
        r = names[name]
        results[r[0]] = {'id': r[0], 'module': r[1], 'expected': name, 'related': r[3],
                        'type': r[4], 'source': r[5], 'status': 'FAIL' if match[1] == 'not ok' else 'PASS',
                        'evidence': '../evidence/automated-tests/' + log,
                        'date': datetime.fromtimestamp(p.stat().st_mtime, timezone.utc).isoformat(),
                        'baseline': BASE, 'environment': 'Node24.24.0/npm11.21.3; Windows; isolated doubles/fixtures; no real DB'}
assert len(results) == 160
failures = {
    'TC-031': ('Fixture Issue / Test Drift', 'validEnv omits mandatory AUTH_RATE_KEY_SECRET; startup stops before injected connect. AuthRateLimit.init is also outside old initUsers seam; not reached/proven by this failure.'),
    'TC-032': ('Fixture Issue', 'Expected connection failed; actual mandatory rate-key configuration rejection before connect.'),
    'TC-034': ('Fixture Issue', 'Expected JWT validation; actual mandatory rate-key configuration rejection first.'),
    'TC-067': ('Fixture Issue / Test Drift', 'New Registration prerequisite is not stubbed; registrations.findOne buffers 10s on disconnected Mongoose. Later old add-by-email assertions were not reached.'),
    'TC-097': ('Test Drift', 'Old team.controller.add function no longer exists; invite/request flow replaced it.'),
    'TC-124': ('Test Drift', 'Stops at assertion requiring /schedule link in Saved screen; current page has no such link. Filter/mutation assertions later in this case did not execute.'),
    'TC-144': ('Test Drift', 'Source-string assertion expects !user || user.onboardingCompleted === false; equivalent owner eligibility now uses user && user.onboardingCompleted !== false. No browser onboarding conclusion.'),
    'TC-157': ('Test Drift', 'Expected deadline/start/end events and old keys; actual registration_deadline only, consistent with current deadline-only design.'),
    'TC-158': ('Test Drift', 'Expected January start event; actual only December registration deadline. Remaining assertions after failure not executed.'),
    'TC-160': ('Test Drift', 'Expects usePersonalData(getSchedule) source string; current Calendar uses loadCalendar aggregation. No route/browser defect proved.'),
}
for tc, result in results.items():
    result['classification'], result['actual'] = failures.get(tc, ('Automated Evidence', 'All assertions in the existing named case completed without failure; scope limited to its test type.'))
    assert (result['status'] == 'FAIL') == (tc in failures)
for r in inventory[160:]:
    results[r[0]] = dict(id=r[0], module=r[1], expected=r[2], related=r[3], type=r[4], source=r[5],
                        status='BLOCKED', classification='Environment Issue', actual='Full gate requires verified test DB/current browser evidence; T08 additionally requires host access/deployed SHA.',
                        evidence='TEST_EXECUTION_PLAN.md', baseline=BASE, environment='No verified dedicated test database or gate fixtures', date=DATE)
results['TC-169'] = dict(id='TC-169', module='Public teams', expected='Missing non-archived Hackathon match returns business HTTP404, safe JSON error.',
                         related='FR-13; NFR-10; API-12; BM-15; GAP-17', type='HTTP/controller with model double', source='scripts/public-teams.cjs',
                         status='FAIL', classification='Confirmed Application Defect', actual='HTTP500 {message: Lỗi máy chủ.}; global handler drops controller status404; archived real DB fixture not executed.',
                         evidence='../evidence/api-database/public-teams.json', baseline=BASE, environment='Loopback HTTP; Hackathon.exists=null; no database', date=DATE)
ordered = [results[k] for k in sorted(results)]
counts = Counter(r['status'] for r in ordered)
assert counts == Counter(PASS=150, FAIL=11, BLOCKED=8)
(E / 'automated-tests/results.json').write_text(json.dumps(ordered, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
header = f'Ngày {DATE}; source `{BASE}`; branch `docs/submission-preparation`. **Checkpoint 1 — SP3.A–E; SP3.F–I và Final chưa thực hiện.**'
ledger = '# Test Execution Matrix & Current Results\n\n' + header + '\n\n169 planned: 160 existing automated +8 manual gates +1 new uncovered HTTP regression scenario. 161 executed: **150 PASS /11 FAIL**;8 BLOCKED;0 NOT RUN;0 NOT APPLICABLE trong ledger TC. Pass rate150/161=93.17%. Không dùng tỷ lệ này cho product acceptance.12 DB script suites BLOCKED, không cộng như TC; F–I ngoài ledger vẫn NOT RUN.\n\nEight initial configuration failures TC-023–030 were rerun once after supplying a synthetic test-only rate key; final status PASS. Original failure output retained. 168 runner case attempts +1 reproduction =169 attempts;161 unique executed cases. No assertion/subscenario counts. Failure before a later assertion leaves that branch unverified.\n\nFull metadata/source/test type: [results.json](../evidence/automated-tests/results.json). Expected below is the named-case contract; exact assertions remain in the original source link. All rows inherit source baseline/date/environment above; per-row environment/date in JSON. PASS is automated scope only, not browser/DB acceptance.\n\n| TC-ID | Priority | Related FR/NFR/API/BM | Expected / source | Actual | Status | Evidence |\n| --- | --- | --- | --- | --- | --- | --- |\n'
for r in ordered:
    priority = 'P0' if any(x in r['related'] for x in ['NFR-01', 'NFR-02', 'NFR-03']) else ('P1' if 'FR-' in r['related'] else 'P2')
    source = r['source'].replace('../../', '../../')
    actual = r['actual'].replace('|', '\\|')
    ledger += f"| {r['id']} | {priority} | {r['related']} | {r['expected']}; {source} | {actual} | {r['status']} | [evidence]({r['evidence']}) |\n"
write('TEST_EXECUTION_MATRIX.md', ledger)

write('TEST_EXECUTION_PLAN.md', f'''# SP3 Test Execution Plan

{header}

Tiếp tục source baseline SP1/SP2 b35dc0e, không delta application. Working tree ban đầu: docs/PROGRESS.md modified và submission/ untracked; bảo toàn toàn bộ. Đọc checkpoint, IMPLEMENTATION_PLAN (Phase6/T01–T08), catalogs/SP2 validation và source/test dependencies liên quan. Đây là verification theo yêu cầu SP3, không Phase sản phẩm mới.

| Preflight | Actual | Decision |
| --- | --- | --- |
| Runtime/dependencies | Node24.24.0/npm11.21.3; cả hai node_modules có; 25files load/run | Không install/update; manifests và lockfiles giữ nguyên |
| Commands | backend node --test; frontend không có npm test script | Explicit15 BE +10 FE files; see execution.json |
| Database isolation | backend/.env không explicit database pathname; không có inherited TEST DB key | Không connect/write/migration; không coi implicit/default DB là dedicated test DB |
| Env inspection | Chỉ output key names và tên DB/implicit; không lưu raw values/URI | Không sao chép .env vào evidence |
| Ports | Test HTTP listen0 trên127.0.0.1; FE Vite harness do tests quản lý | Không chạy persistent dev server; planned5173/5000 chưa dùng |
| Scheduler | CLI server.js tự startup sync; không có safe env-off | Không chạy normal CLI thành công; existing startup failure tests dùng URI rỗng/closed loopback port; fixture scheduler nhận injected run/timer |
| Mail/external | Inherited DB/provider secrets bị loại khỏi runner; recovery/email-change off ở process mặc định | Provider tests tự inject doubles; không delivery/live source calls |
| Fixture cleanup | Chỉ in-memory doubles, no persistent fixture | All child test commands exited; reproduction closes server/restores model |

Risk-based matrix và expected/actual/status/IDs: [execution matrix](TEST_EXECUTION_MATRIX.md), [machine ledger](../evidence/automated-tests/results.json). P0 ưu tiên security/privacy/integrity; P1 core functional; P2 integration/UX; P3 supplementary chỉ khi gap có giá trị. Không đặt minimum case quota. Tái sử dụng160 existing cases thay vì tạo lại.

[Run metadata](../evidence/automated-tests/execution.json): một batch cho mỗi module. TC-023–030 retry đúng8 case vì Environment Issue được giải quyết bằng key giả; [retry command/reason](../evidence/automated-tests/foundation-config-retry.json). TC-031/032/034 dùng validEnv riêng bên trong test thiếu config nên không thể sửa bằng inherited env; không sửa test cũ. No full regression rerun.

12 existing DB suites trong TEST_INVENTORY đều BLOCKED do chưa verified database/isolation; không chạy check-atlas/auth/teams/mvp/migration/seed. Các suite có cleanup rộng cần review lại trước cấp fixture namespace; không mặc định chúng an toàn khi chỉ đổi dbName. Actual indexes/constraints/transactions/TTL/races/REG migration chưa kiểm chứng.

NFR-04 chưa có approved threshold. **Proposed Target**, chờ duyệt: dedicated DB 200Hackathons/20Teams/200Tasks, synthetic accounts; Discovery/MyTasks/Calendar +1 safe fixture mutation; warm-up5 requests/route, concurrency2, duration30s/route, local p95≤1000ms, error0%. Ghi hardware/dataset/count/duration/avg/p50/p95/error/throughput. Calendar là multi-request client aggregation nên cần đo total retrieval riêng với API latency. Chưa đo; không gắn PASS/FAIL theo đề xuất.

Checkpoint1: hoàn thành phần A–E khả thi; dừng vì cần test DB/mailbox/hosting evidence và performance decision. F–I/Final NOT RUN theo execution gate. Không source/test-old/config/dependency changes, commit/push/deploy. Xem [acceptance checkpoint](ACCEPTANCE_REPORT.md) và checklist thao tác tối thiểu.
''')

write('FUNCTIONAL_TEST_REPORT.md', f'''# Functional Test Report — Checkpoint 1

{header}

160 existing named cases:150PASS/10FAIL sau retry8 config-only cases; plus TC-169 FAIL nghiệp vụ public teams. Functional/security/integration categories overlap; chỉ ledger tổng được cộng. [All expected/actual/related IDs/evidence](TEST_EXECUTION_MATRIX.md).

| Flow | Current evidence | Limitation |
| --- | --- | --- |
| Authentication/account/onboarding/profile | auth/auth-enhancement/profile* và FE auth/profile existing tests | Doubles/SSR/source; TC-031/032/034 config fixture lỗi; TC-144 source assertion drift. Real DB/session/mail E2E chưa có |
| Discovery/tracking/Admin | hackathon/admin-final; productIntegration và navigation | Unit/mockHTTP/component handlers; TC-124 Saved case dừng ở link assertion cũ, downstream filter/mutation chưa được chứng minh bởi case đó |
| Team/membership | team input/profile privacy/productIntegration Teams selector | TC-067 unmocked Registration query timeout; TC-097 removed add API; DB membership races/T05 BLOCKED |
| Task/review/MyTasks | productIntegration handler cases và input validators | Không persisted lifecycle/E2E; T06 BLOCKED |
| Calendar | TC-156/159 PASS; TC-157/158/160 FAIL drift; other productIntegration cases in ledger | Deadline-only keys and new loader differ from legacy tests; no current browser/full paging DB proof |
| Public teams unavailable Hackathon | TC-169 actualHTTP500 vs expected404 | Confirmed controller→global handler defect; DB match simulated |

GAP-03 đã có current run evidence cho productIntegration nhưng chưa đóng: TC-124 FAIL; Calendar3 failures và missing browser/DB acceptance vẫn mở. Không sửa expectation/source để nâng PASS. Case FAIL không đồng nghĩa mọi assertion trong case đều đã chạy.
''')

write('API_DATABASE_TEST_REPORT.md', f'''# API & Database Test Report — Checkpoint 1

{header}

API catalog54operations giữ nguyên. Không tuyên bố đã gửi đủ54operation hoặc full OpenAPI compliance. Existing admin/profile/auth/schedule/foundation HTTP tests đi qua real local Express + model doubles; validation/DTO/role/error/health assertions chỉ trong scope từng named TC ([matrix](TEST_EXECUTION_MATRIX.md)). API coverage hiện là selected scenario coverage, không54/54 runtime coverage.

TC-169 / API-12 / FR-13 / NFR-10 / BM-15: GET /api/hackathons/:id/public-teams, không Bearer; Hackathon.exists nhận đúng {{_id, archived:false}} và trả null. Controller throws404; global handler returns **500**, safe JSON message. Business expected404: **FAIL**, GAP-17 application defect. [Sanitized HTTP evidence](../evidence/api-database/public-teams.json), [isolated reproduction](scripts/public-teams.cjs). No real missing/archived persisted fixture; archived branch excluded by query, actual archived DB verification BLOCKED. Hợp đồng OpenAPI SP2 mô tả actual500 không biến lỗi nghiệp vụ thành PASS.

| Database item | Status | Evidence boundary |
| --- | --- | --- |
| Required fields/enums/declared indexes | Selected automated schema assertions PASS theo ledger | Mongoose model validation/declarations, chưa server introspection |
| Actual collection names/indexes/unique/TTL | BLOCKED | Không dedicated DB đã xác minh |
| References/transaction/atomic CAS/concurrency | BLOCKED (real DB) | Mock conditional-update assertions không chứng minh DB races |
| AUD-03/05/06/07/08 | OPEN; DB reproduction BLOCKED | Không tự đóng findings bằng mock/static |
| REG migration applied state | BLOCKED | Script hiện có; không dry-run/apply trên development/production |

Không connect/write/seed/drop/collection cleanup. Persistent fixture count0; không có fixture tồn đọng do SP3.12 DB script suites không chạy, không cộng như12 test case. Historical H01–H13 vẫn historical; không nâng PASS hiện tại.
''')

write('SECURITY_TEST_REPORT.md', f'''# Security Test Report — Checkpoint 1

{header}

Existing auth/admin/profile/schema/HTTP negative tests được tái sử dụng; chưa penetration test/full security assurance. Mọi PASS chỉ áp named-case scope; source checks không phải browser hoặc DB evidence. [Per-TC results](TEST_EXECUTION_MATRIX.md), [backend TAP](../evidence/automated-tests/backend.tap).

| Controls | Current verification | Residual limitation |
| --- | --- | --- |
| BM-01–03 credential/session | Auth token/DTO/input tests; password/session conditional fixtures trong profile suites | Real DB revocation/concurrent consume chưa verified |
| BM-04–07 auth/RBAC/team/onboarding | Local auth/admin/profile HTTP and handler assertions | TC-067/097/144 drift/fixtures; complete membership E2E/races BLOCKED |
| BM-08 input/data bounds | Existing validators, invalid IDs/body/whitelists/search/schema tests | Selected branches, chưa exhaustive operation coverage |
| BM-09–10 quota/recovery/email/invite | Fixture provider/limiter/CAS/expiry tests trong auth/profile-f | Real quota persistence/race/mail delivery BLOCKED; register quota chưa có |
| BM-11 CORS/config | TC-023–030 PASS after test config; TC-031/032/034 fixture FAIL | AUD-04 missing blueprint rate secret remains static finding; host/proxy identity unknown |
| BM-12–13 privacy/render links | Privacy DTO/unit/SSR/source assertions | Browser/privacy actor matrix, contrast/focus chưa verified |
| BM-14 integrity | Schema/CAS/model-double assertions | Actual indexes/transactions/races BLOCKED |
| BM-15 errors/readiness | Sanitized health/error selected tests PASS; TC-169 status handling FAIL | public teams error500; deployment readiness unknown |

Control implementation không đồng nghĩa control fully verified. Không claim absolute security, không đo cryptographic hardness. Không dùng account/token thật; no brute-force thật, no production probing, no email delivery. Giữ AUD-12 proxy/NAT identity open. Security readiness UNKNOWN cho release hiện tại; GAP-05 vẫn mở.
''')

write('INTEGRATION_TEST_REPORT.md', f'''# Integration Test Report — Checkpoint 1

{header}

**Fixture-based Verification**, không live13source health và không actual email delivery. Existing devpostSync/hackathonSync tests use injected fetch/model/run; all named cases in those2files PASS ([backend TAP](../evidence/automated-tests/backend.tap), [matrix](TEST_EXECUTION_MATRIX.md)). Parser examples không chứng minh mọi adapter/HTML edge hiện hoạt động upstream.

Đã chạy existing assertions cho mapping/required fields/invalid data/pagination caps/duplicate matching/create-update/archive omission/duplicate-key retry/source failure isolation/process overlap/timer stop. Những payload model doubles ghi nhận không là DB upsert/unique/race proof. Existing provider fixtures xác minh payload/link/error paths; mock email success không tính delivery.

AUD-01 manual edits overwrite, AUD-02 inferred dates và AUD-13 process-only scheduler/freshness/shutdown vẫn OPEN. Existing tests bảo vệ archive omission/source isolation/overlap chỉ một phần, không giải quyết policy/risk. Historical H11 live379 records vẫn historical, không chạy live lại. GAP-10 không đóng.

Real DB unavailable recovery/transaction integration BLOCKED do DB isolation chưa xác minh. Existing local CLI closed-port failure test không dùng Atlas; old fixture may fail before connection config phase, không suy driver-path success chỉ từ test name. Mailbox delivery BLOCKED: chưa test mailbox được cho phép. Scheduler normal startup không chạy; không external writes/requests. Cleanup: no persistent fixtures, test processes finished.
''')

write('DEFECT_REGISTER.md', f'''# Defect & Finding Register

{header}

| BUG-ID | Related AUD/GAP | Severity | Module | Reproduction | Expected | Actual | Evidence | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BUG-SP3-01 | GAP-17 | P2 | Public teams/error | TC-169 GET missing active match | Business404 | HTTP500 | [HTTP](../evidence/api-database/public-teams.json) | Confirmed Application Defect; OPEN, no fix authorized |
| BUG-SP3-02 | GAP-03 | P2 test | Calendar | TC-157/158/160 | Tests match current deadline-only/new loader design | Old event/key/loader assertions FAIL | [FE TAP](../evidence/automated-tests/frontend.tap) | Test Drift; OPEN |
| BUG-SP3-03 | GAP-03/05 | P2 test | Foundation | TC-031/032/034 | Fixture supplies current required config; intended startup path reached | Missing rate secret rejects first | [BE TAP](../evidence/automated-tests/backend.tap) | Fixture Issue/Test Drift; OPEN |
| BUG-SP3-04 | GAP-03/04 | P2 test | Teams/privacy | TC-067/097 | Fixture covers Registration and current invite/request flow | Unmocked query10s timeout; removed add function | [BE TAP](../evidence/automated-tests/backend.tap) | Fixture Issue/Test Drift; OPEN |
| BUG-SP3-05 | GAP-03 | P2 test | Saved | TC-124 | Current controls/handlers tested | Stops at old schedule-link assertion | [FE TAP](../evidence/automated-tests/frontend.tap) | Test Drift; OPEN; downstream unverified |
| BUG-SP3-06 | GAP-05 | P3 test | Onboarding | TC-144 | Behavior-based owner/onboarding check | Equivalent eligibility source text differs | [FE TAP](../evidence/automated-tests/frontend.tap) | Test Drift; OPEN; not runtime defect |

Severity là triage verification của SP3, không rubric mới. Không duplicate AUD-01–13: giữ [existing finding register](../../docs/final-review/10_FINDINGS_AND_REFINEMENT_ROADMAP.md) làm canonical. AUD-04 fresh blueprint缺 rate-key prerequisite được đối chiếu source/config; không chứng minh production outage. AUD-03/05/06/07/08/10/12 vẫn thiếu current DB/browser/host reproduction. Environment blocker riêng: unknown test DB, mailbox/host/approved NFR target. Không kết luận application defect từ lỗi fixture hoặc source-string assertion. Proposed next scope: cập nhật test drift/fixtures và sửa GAP-17 chỉ khi được yêu cầu riêng; sau đó rerun affected cases, không đổi business requirements.
'''.replace('缺', 'thiếu'))

write('EVIDENCE_INDEX.md', f'''# Evidence Index — Checkpoint 1

{header}

| EV-ID | Type | Description | Related TC/FR/NFR/BM | Baseline | Environment | Path | Date |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EV-001 | Current Runtime / Automated | Initial BE109cases:96PASS/13FAIL | TC-001–109; see ledger | b35dc0e | Node24 Windows; doubles/localHTTP | [backend TAP](../evidence/automated-tests/backend.tap) | {DATE} |
| EV-002 | Current Runtime / Automated | FE51cases:46PASS/5FAIL | TC-110–160; see ledger | b35dc0e | Vite harness/unit/SSR/source | [frontend TAP](../evidence/automated-tests/frontend.tap) | {DATE} |
| EV-003 | Current Runtime / Automated | Retry8cases PASS after synthetic config | TC-023–030; NFR-07/09/10; BM-11/15 | b35dc0e | LocalHTTP/doubles | [retry TAP](../evidence/automated-tests/foundation-config-retry.tap), [command](../evidence/automated-tests/foundation-config-retry.json) | {DATE} |
| EV-004 | Current Runtime / Automated | Missing active H HTTP500, business expected404 | TC-169; FR-13; NFR-10; API-12; BM-15 | b35dc0e | RealHTTP + exists double; noDB | [JSON](../evidence/api-database/public-teams.json) | {DATE} |
| EV-005 | Execution metadata | Exact files/commands/durations/exits | TC-001–160 | b35dc0e | Node/Windows | [execution](../evidence/automated-tests/execution.json) | {DATE} |
| EV-006 | Consolidated ledger |169 unique entries; final statuses + limits | All TC; FR/NFR per-row | b35dc0e | Per row | [results](../evidence/automated-tests/results.json), [matrix](TEST_EXECUTION_MATRIX.md) | {DATE} |
| EV-007 | Current Static Evidence | Runtime/db/scheduler/config safety preflight and app diff | NFR-03/07/09; AUD-04/13 | b35dc0e | Local files/config key names only | [plan](TEST_EXECUTION_PLAN.md) | {DATE} |
| EV-008 | Current Static Evidence | Counts/IDs/links/metadata/Markdown/script syntax/scope/narrow sensitive patterns | All TC; NFR-08 | b35dc0e | Local documentation checks | [consistency](../evidence/automated-tests/consistency.json) | {DATE} |

EV-006 là consolidation của EV-001–004, không thêm execution. Date áp execution ngày22/12/2026 Asia/Saigon; log times/durations không phải performance baseline. H01–H13 trong [inventory](../catalogs/TEST_INVENTORY.md) là Historical Runtime Evidence, không cộng Current PASS. SP2 VALIDATION giữ Current Static Evidence theo source; full validator/Mermaid chưa verified. Không screenshot/Lighthouse/DB dump/mailbox/host artifact ở checkpoint này. No fabricated evidence; không tạo evidence directories rỗng.

TAP artifacts được sanitize workstation paths thành workspace placeholder và trim trailing whitespace; giữ assertion/error/status/duration. Không có production credential/token/URI trong captured evidence; narrow-pattern scan không thay comprehensive secret audit.
''')

requirements = rows(ROOT / 'submission/catalogs/REQUIREMENTS.md', r'^\| (?:FR|NFR)-\d{2} \|')
trace = {r[0]: r for r in rows(ROOT / 'submission/catalogs/TRACEABILITY_MATRIX.md', r'^\| (?:FR|NFR)-\d{2} \|')}
assert len(requirements) == len(trace) == 37
acceptance = f'''# Acceptance Report — Interim Checkpoint 1

**SP3 — PARTIAL — MANUAL EVIDENCE OR VERIFICATION REQUIRED**

{header}

169 TC planned,161unique executed,150PASS/11FAIL/8BLOCKED/0NOT RUN within TC ledger;25existing automated files +1new reproduction script.150/161=93.17% test pass rate, not requirement acceptance. Backend final104PASS/5FAIL; frontend46PASS/5FAIL; reproduction0PASS/1FAIL. Initial8 config failures superseded by isolated8case retry; original logs remain. No group subtotals summed across functional/security/integration overlaps. Twelve realDB suites BLOCKED, not counted as extra cases. UI/accessibility/performance/Lighthouse/host current scenarios NOT RUN after checkpoint gate.

27FR/10NFR assessed conservatively: **0fully accepted/PASS** at Checkpoint1. Source implementation exists per SP1/SP2; selected current assertions support partial verification. Full acceptance remains unverified; failures marked below do not remove unrelated partial evidence. FR-13 business error branch FAIL, NFR-10 error convention branch FAIL; test drift is not automatically application failure.

| Requirement ID | Acceptance Criteria | Related TC | Current Evidence | Status / Assessment | Limitation |
| --- | --- | --- | --- | --- | --- |
'''
for req in requirements:
    rid = req[0]
    criteria = req[5] if rid.startswith('FR-') else req[3]
    ids = re.findall(r'TC-\d{3}', trace[rid][6])
    if rid in ('FR-13', 'NFR-10'):
        ids.append('TC-169')
    ids = sorted(set(ids))
    distribution = Counter(results[i]['status'] for i in ids)
    status = 'FAIL branch; Partial acceptance' if rid in ('FR-13', 'NFR-10') else 'BLOCKED acceptance; Partial verification' if distribution['PASS'] else 'NOT RUN acceptance; Unverified'
    limitation = 'No full DB/browser/live/hosting acceptance; see module report.'
    if rid == 'NFR-04': limitation = 'No approved threshold/dataset or measurement; Proposed Target only.'
    if rid in ('NFR-05', 'NFR-06'): limitation = 'No current desktop/mobile/keyboard/focus/contrast browser evidence.'
    acceptance += f"| {rid} | {criteria} | {', '.join(ids) or 'TBD: no mapped TC'} | [ledger](TEST_EXECUTION_MATRIX.md): {dict(distribution)} | {status} | {limitation} |\n"
acceptance += '''
| Readiness | Assessment | Reason |
| --- | --- | --- |
| Functional | NOT READY | Public-teams defect; test drift; core DB/E2E not verified |
| Security | UNKNOWN | Selected mocks PASS; DB/provider/proxy evidence missing |
| Data Integrity | UNKNOWN | Actual indexes/races/transactions/migration not verified |
| UI | UNKNOWN | No current browser/mobile/accessibility verification |
| Deployment | UNKNOWN | No current host/deployed SHA evidence; AUD-04 open |
| Documentation | READY WITH LIMITATIONS | SP1/SP2 artifacts exist; SP3 checkpoint evidence added; validator/render/templates pending |
| Demo | NOT READY | No verified current fixture dataset/full role flow |
| Submission Evidence | NOT READY | SP3 incomplete, SP4–SP Final and official template alignment pending |

GAP-03 has new run evidence and confirmed drift; GAP-17 has local HTTP reproduction; neither closed. GAP-04/05/06/07/08/09/10 remain open/partial. No gap closed merely by creating a report. Official Template Alignment unverified: three official templates/rubric not provided. T01–T08/Q13/Q14/REG migration/all Final gates unchanged; no auto SP4.

Thao tác tối thiểu để tiếp tục (không gửi secret vào chat/repo):

1. Cấu hình dedicated test DB rõ tên (ví dụ hackathonhub_submission_test), replica-set/transactions và quyền fixtures; báo tên DB/đã cấu hình. Trước chạy DB suites cần review từng script và cleanup theo namespace/IDs SP3; không drop database/collection dùng chung.
2. Cho phép test mailbox/mock-provider scope rõ ràng; actual delivery chỉ tới mailbox thử nghiệm được chỉ định. Cung cấp hosting evidence đã che values: deployed SHA, deploy status/runtime, env-presence, health và proxy topology; không cần JWT/DB password/API key.
3. Duyệt/điều chỉnh Proposed Target NFR-04 trong plan. Sau khi có môi trường, tiếp tục DB verification, desktop/mobile ít nhất2cặp cùng màn, keyboard/dialog, Lighthouse2–3routes, production build1lần, static validator/render theo tooling sẵn có. Browser tooling chưa được thử, không gọi browser unavailable.
4. Quyết định scope sửa riêng cho GAP-17 và test drift/fixtures nếu muốn; SP3 hiện chỉ ghi nhận, không tự sửa. TestDB độc lập không cần chờ sửa toàn bộ source để thu evidence khả thi.

Fixture cleanup:0persistent fixtures; no DB writes/migration/provider delivery/live sync; all subprocess commands finished. Existing tests own HTTP/Vite teardown; reproduction explicitly closes server/restores model. Source/frontend/backend/config/manifests/lockfiles unchanged. docs/PROGRESS và submission/ tiếp tục chưa commit; không push/merge/deploy. Recommendation SP4: giữ evidence/limitations để khai báo contribution/AI; chỉ bắt đầu khi có yêu cầu mới, không dùng checkpoint này làm READY FOR SUBMISSION.
'''
write('ACCEPTANCE_REPORT.md', acceptance)

write('UI_ACCESSIBILITY_REPORT.md', f'''# UI & Accessibility — Deferred at Checkpoint 1

{header}

**NOT RUN** SP3.F. Browser availability chưa được thử; không phải kết luận thiếu công cụ. Không có screenshot hiện tại. SSR/component-handler/source tests không chứng minh responsive/focus/touch/contrast. GAP-06/AUD-10 vẫn mở.

Manual/resumed checklist: trên dedicated fixtures, chụp Discovery và Calendar hoặc MyTasks ở1440×900 và390×844 (hai cặp cùng màn); inspect horizontal overflow/long text/navigation/touch targets. Chạy auth/detail/saved/team board/profile/admin critical flows theo quyền; ghi loading/empty/error/success/401/404/validation. Tab/ShiftTab/Enter/Escape qua menu/combobox/dialog, focus visible/return và accessible labels/error feedback; đo contrast selected text. Ghi route, viewport, baseline, account role, expected/actual/status/date/evidence. Không lộ email thật/password/JWT. Chưa kết luận WCAG compliance.
''')
write('PERFORMANCE_RELIABILITY_REPORT.md', f'''# Performance & Reliability — Checkpoint 1

{header}

SP3.G **NOT RUN**: chưa latency benchmark/load test/Lighthouse. Không suy performance từ node:test duration hoặc vài request HTTP. NFR-04 chưa target được duyệt; dataset/concurrency/duration/latency là Proposed Target trong [plan](TEST_EXECUTION_PLAN.md). Chưa có avg/p50/p95/error-rate/throughput hay score để báo.

Reliability selected current evidence: TC-023–030 PASS localHTTP/doubles sau config retry, fixture source-failure/overlap tests PASS; startup TC-031/032/034 FAIL fixture trước intended path. Không actual DB uptime/restart/network/cold-start recovery. Hosting/network latency chưa đo.

Khi tiếp tục: production build/preview, chọn Discovery/MyTasks/Calendar, Chrome DevTools Lighthouse desktop/mobile, ghi browser/version/route/auth/environment và export JSON/HTML; ghi Performance/Accessibility/BestPractices/SEO thực tế nếu áp dụng. Không install dependency hoặc benchmark production. Target approval không bắt buộc để ghi baseline an toàn, nhưng cần DB fixture và runtime verified trước.
''')
write('DEPLOYMENT_VERIFICATION_REPORT.md', f'''# Deployment Verification — Deferred at Checkpoint 1

{header}

SP3.H **NOT RUN**: không build mới/host request/deploy; current build status/duration/bundle artifacts/deployedSHA UNKNOWN. Historical H13 build warning>500kB giữ historical, không current PASS.

Current static spot-check phục vụ preflight: render.yaml rootDir backend/build npm ci --omit=dev/start npm start/health /api/health/Node24.24.0; blueprint thiếu AUTH_RATE_KEY_SECRET dù server/readSecurity bắt buộc. AUD-04/GAP-08 giữ OPEN; host có thể provision ngoài blueprint, chưa evidence thiếu trên production. Không thay config hoặc đọc host secret values.

Khi tiếp tục H: build frontend đúng1lần; đối chiếu Vercel SPA/build/env-public/CORS/HTTPS/Atlas config với SP2 deployment architecture. Xin evidence host đã che values gồm deploy status/SHA/runtime/env-presence/proxy/logs; public HTTPS/frontend/health/read-only request số lượng nhỏ khi URL đã xác minh. Không suy deployed SHA từ website available, không prod writes/security probing/load test. Q14/T08 không đóng.
''')
print(json.dumps(dict(counts=counts, namedCases=len(results), baseline=BASE, reports=12), ensure_ascii=False))
