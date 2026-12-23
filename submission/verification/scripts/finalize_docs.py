"""Finalize UTF-8 SP3 overlays without modifying prior SP1/SP2 content."""
from pathlib import Path

root = Path(__file__).resolve().parents[3]
sub = root / 'submission'
# PowerShell's legacy stdin encoding replaced punctuation in the first overlay
# write. Repair only those new sections; pre-existing content stays unchanged.
for name, marker in [
    ('README.md', '## SP3'),
    ('catalogs/TEST_INVENTORY.md', '## SP3 Current execution'),
    ('catalogs/TRACEABILITY_MATRIX.md', '## SP3 current evidence overlay'),
    ('technical/VALIDATION.md', '## SP3 Checkpoint 1 overlay'),
]:
    p = sub / name
    text = p.read_text(encoding='utf-8')
    prefix, tail = text.split(marker, 1)
    p.write_text(prefix + marker + tail.replace('?', '–'), encoding='utf-8')
p = sub / 'SUBMISSION_GAP_ANALYSIS.md'
text = p.read_text(encoding='utf-8')
start = text.index('## SP3 Checkpoint 1')
end = text.index('## Cập nhật SP2', start)
p.write_text(text[:start] + text[start:end].replace('?', '–') + text[end:], encoding='utf-8')

p = root / 'docs/PROGRESS.md'
text = p.read_text(encoding='utf-8')
checkpoint = '''## Checkpoint hiện tại — SP3 Verification, Checkpoint 1 (2026-12-22)

- **SP3 — PARTIAL — MANUAL EVIDENCE OR VERIFICATION REQUIRED.** A–E phần khả thi đã chạy trên `docs/submission-preparation`, source HEAD `b35dc0ea89000778bdfa4c1cb6bb05e0751f14d6` không đổi; bảo toàn SP1/SP2/docs chưa commit. Không mở scope sửa source/test cũ.
- Reuse25test files/160named cases:150PASS/10FAIL sau8config-only targeted retries (giữ original log); thêmTC-169 public-teams FAIL →169planned/161unique executed/150PASS/11FAIL/8BLOCKED/0NOT RUN trong TC ledger;12DB suites BLOCKED không cộng TC. [Evidence](../submission/verification/EVIDENCE_INDEX.md), [matrix](../submission/verification/TEST_EXECUTION_MATRIX.md), [acceptance checkpoint](../submission/verification/ACCEPTANCE_REPORT.md). PASS chỉ unit/doubles/localHTTP/SSR/source, không DB/E2E acceptance.
- GAP-17 tái hiện controller404→globalHTTP500 bằng active-match-null model double; Calendar3FAIL/GAP-03 confirmed drift, Saved/source-string/removed-add/Registration/config fixtures có drift. [Defects](../submission/verification/DEFECT_REGISTER.md). Không sửa lỗi để nâng PASS; không đóng AUD/GAP.
- Blocker: chưa verified dedicated DB (URI implicit DB), mailbox/host/deployedSHA/proxy/approved NFR target. Không kết nối DB thật thành công/write/migration/provider delivery/live source/build/browser/host check; existing CLI failure test chỉ dùng empty URI/closed loopback port. Persistent fixtures0, không còn process SP3. Dừng Checkpoint1 theo prompt: F–I/Final NOT RUN; không tự SP4.
- Static consistency PASS:169ID/counts,37requirement rows,415local links trong verification reports, metadata/evidence/table/UTF8/script syntax/narrow secret scan; [artifact](../submission/evidence/automated-tests/consistency.json). Application diff rỗng và git diff --check đạt; không suy runtime/acceptance PASS từ static checks.
- Bước tiếp: cấu hình testDB riêng rõ tên/replica-set và fixture scope, test mailbox/host evidence che values, duyệt performance proposal; scope sửa GAP-17/test drift cần yêu cầu riêng. Giữ T01–T08/Q13/Q14/REGmigration và mọi Final/gate cũ; không install/commit/push/merge/deploy.


'''
assert '## Checkpoint hiện tại — SP3 Verification' not in text
first, rest = text.split('\n\n', 1)
p.write_text(first + '\n\n' + checkpoint + rest, encoding='utf-8')
print('UTF-8 overlays and SP3 progress checkpoint finalized.')
