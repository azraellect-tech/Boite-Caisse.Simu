"""Run independent browser scenarios, stop a stalled browser and report all failures."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os
import signal
import subprocess
import sys
import time

root = Path(__file__).resolve().parents[1]
tests = sorted((root / 'tests').glob('*.py'))
if len(sys.argv) > 1:
    tests = [p for p in tests if p.stem in sys.argv[1:]]
if not tests:
    raise SystemExit('Aucun scénario trouvé')


def run(script):
    start = time.monotonic()
    process = subprocess.Popen([sys.executable, '-u', str(script)], cwd=root,
                               stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                               text=True, start_new_session=True)
    try:
        log, _ = process.communicate(timeout=240)
    except subprocess.TimeoutExpired:
        if os.name == 'posix':
            os.killpg(process.pid, signal.SIGKILL)
        else:
            process.kill()
        log, _ = process.communicate()
        log += '\nDélai dépassé'
    result = 'ÉCHEC' if process.returncode else 'OK'
    print(f'{result} · {script.stem} · {time.monotonic() - start:.1f} s\n{log}', flush=True)
    return process.returncode


with ThreadPoolExecutor(max_workers=2) as pool:
    failures = sum(bool(code) for code in pool.map(run, tests))
print(f'{len(tests) - failures}/{len(tests)} scénarios réussis')
raise SystemExit(bool(failures))
