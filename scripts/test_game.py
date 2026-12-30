"""Run independent browser scenarios, stop a stalled browser and report all failures."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os
import re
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
        # Séries de mesures avec plusieurs programmes WebGL sur le GPU logiciel.
        limit = 480 if script.stem in ('serie_effets', 'profils', 'benchmark', 'benchmark_cour', 'validation', 'camera_fourches') else 240
        log, _ = process.communicate(timeout=limit)
    except subprocess.TimeoutExpired:
        if os.name == 'posix':
            os.killpg(process.pid, signal.SIGKILL)
        else:
            process.kill()
        log, _ = process.communicate()
        log += '\nDélai dépassé'
    result = 'ÉCHEC' if process.returncode else 'OK'
    if process.returncode and os.getenv('GITHUB_ACTIONS') == 'true':
        # Report the failing assertion directly on the check, even without the log archive.
        trace = re.findall(r'File "[^"]*[/\\]' + re.escape(script.name) + r'", line (\d+)[^\n]*\n([^\n]*)', log)
        line, source = trace[-1] if trace else ('1', '')
        reason = next((s for s in reversed(log.splitlines()) if 'Error' in s), f'Code de sortie {process.returncode}')
        message = f'{script.stem} · {source.strip()} · {reason}'[:600].replace('%', '%25').replace('\r', '%0D')
        print(f'::error file=tests/{script.name},line={line}::{message}', flush=True)
    print(f'{result} · {script.stem} · {time.monotonic() - start:.1f} s\n{log}', flush=True)
    return process.returncode


with ThreadPoolExecutor(max_workers=2) as pool:
    failures = sum(bool(code) for code in pool.map(run, tests))
print(f'{len(tests) - failures}/{len(tests)} scénarios réussis')
raise SystemExit(bool(failures))
