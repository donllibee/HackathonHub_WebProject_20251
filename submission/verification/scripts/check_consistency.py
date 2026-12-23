"""Static SP3 document/evidence consistency checks; does not rerun tests."""
import ast
from collections import Counter
import json
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[3]
v = root / 'submission/verification'
ledger = json.loads((root / 'submission/evidence/automated-tests/results.json').read_text(encoding='utf-8'))
assert len(ledger) == len({r['id'] for r in ledger}) == 169
assert Counter(r['status'] for r in ledger) == Counter(PASS=150, FAIL=11, BLOCKED=8)
assert sum(r['status'] in ('PASS', 'FAIL') for r in ledger) == 161
canonical = '\n'.join(p.read_text(encoding='utf-8') for p in (root / 'submission/catalogs').glob('*.md'))
ids = set(re.findall(r'\b(?:FR-\d{2}|NFR-\d{2}|API-\d{2}|BM-\d{2}|TC-\d{3})\b', canonical))
links = 0
for p in v.glob('*.md'):
    s = p.read_text(encoding='utf-8')
    assert '\ufffd' not in s, p
    for match in re.finditer(r'\[[^\]]*\]\(([^)]+)\)', s):
        target = match[1]
        if target.startswith(('https:', 'http:', '#')):
            continue
        assert (p.parent / target.split('#')[0]).exists(), (p, target)
        links += 1
    for rid in re.findall(r'\b(?:FR-\d{2}|NFR-\d{2}|API-\d{2}|BM-\d{2}|TC-\d{3})\b', s):
        assert rid in ids, (p, rid)
    lines = s.splitlines()
    width = None
    for line in lines:
        if line.startswith('|'):
            cells = len(re.split(r'(?<!\\)\|', line))
            if width is None:
                width = cells
            assert cells == width, (p.name, line[:100], width, cells)
        else:
            width = None
for r in ledger:
    assert (v / r['evidence']).exists(), r['id']
    assert all(k in r for k in ['expected', 'actual', 'status', 'baseline', 'environment', 'date', 'related'])
for p in (v / 'scripts').glob('*.py'):
    ast.parse(p.read_text(encoding='utf-8'))
subprocess.run(['node', '--check', str(v / 'scripts/public-teams.cjs')], check=True, capture_output=True)
subprocess.run(['git', 'diff', '--exit-code', '--', 'frontend', 'backend', 'render.yaml'], cwd=root, check=True, capture_output=True)
subprocess.run(['git', 'diff', '--check'], cwd=root, check=True, capture_output=True)
scanned = 0
patterns = [r'mongodb(?:\+srv)?://[^\s/@]+:[^\s/@]+@', r'-----BEGIN (?:RSA |EC )?PRIVATE KEY-----',
            r'\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}', r'xkeysib-[A-Za-z0-9-]{20,}']
for p in [*v.rglob('*'), *(root / 'submission/evidence').rglob('*')]:
    if not p.is_file():
        continue
    text = p.read_text(encoding='utf-8-sig')
    assert not any(re.search(pattern, text) for pattern in patterns), ('sensitive-pattern match; inspect privately', p.name)
    assert all(line == line.rstrip() for line in text.splitlines()), ('trailing whitespace', p.name)
    scanned += 1
report = dict(type='Current Static Evidence; documentation consistency only', date='2026-12-22',
              cases=169, uniqueExecuted=161, PASS=150, FAIL=11, BLOCKED=8, NOT_RUN_in_TC_ledger=0,
              deferred='SP3.F-I/Final NOT RUN outside TC ledger', requirementRows=37,
              localLinksChecked=links, filesSensitivePatternScanned=scanned,
              applicationDiff='empty vs HEAD; frontend/backend/render.yaml',
              checks='IDs/counts/evidence paths/metadata/Markdown columns/UTF8/whitespace/script syntax/git diff --check/narrow secret patterns',
              status='PASS static only; no acceptance/runtime upgrade')
(root / 'submission/evidence/automated-tests/consistency.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps(report))
