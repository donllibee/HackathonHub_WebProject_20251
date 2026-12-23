"""SP3: run existing isolated node:test files once; no app configuration changes."""
import json
import os
from pathlib import Path
import subprocess
import time

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'submission/evidence/automated-tests'
OUT.mkdir(parents=True, exist_ok=True)
results = []
for module, files in [('backend', sorted((ROOT / 'backend/test').glob('*.test.js'))),
                      ('frontend', sorted((ROOT / 'frontend/src').rglob('*.test.js')))]:
    command = ['node', '--test', '--test-reporter=tap', '--test-timeout=25000',
               *[str(p.relative_to(ROOT / module)) for p in files]]
    started = time.time()
    env = dict(os.environ)
    # Never inherit a real database connection or provider configuration.
    for key in list(env):
        if any(s in key for s in ('MONGO', 'BREVO', 'ADMIN_PASSWORD', 'JWT_SECRET', 'AUTH_RATE_KEY_SECRET')):
            env.pop(key, None)
    env.update(NODE_ENV='test', PASSWORD_RECOVERY_ENABLED='false', EMAIL_CHANGE_ENABLED='false')
    try:
        proc = subprocess.run(command, cwd=ROOT / module, env=env,
                              capture_output=True, encoding='utf-8', errors='replace', timeout=100)
        output = proc.stdout + proc.stderr
        code = proc.returncode
    except subprocess.TimeoutExpired as exc:
        output = (exc.stdout or b'').decode('utf-8', errors='replace') + '\nSP3 runner timeout\n'
        code = -1
    (OUT / (module + '.tap')).write_text(output, encoding='utf-8')
    entry = dict(module=module, files=[str(p.relative_to(ROOT)).replace('\\', '/') for p in files],
                 command=command, exitCode=code, seconds=round(time.time()-started, 3))
    results.append(entry)
    print(json.dumps(entry), flush=True)
(OUT / 'execution.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
