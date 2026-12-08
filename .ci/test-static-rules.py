"""Exercise positive and negative samples without executing their contents."""
import json
from pathlib import Path
import subprocess
import tempfile

root = Path(__file__).resolve().parent.parent
cases = [
    ('code.yml', 'code.ts', {'solvex-empty-catch', 'solvex-focused-or-skipped-test', 'solvex-unfinished-implementation'}),
    ('agents.yml', 'agents.txt', {'agent-instruction-override', 'agent-mcp-shell-launch', 'agent-mcp-inline-secret'}),
]
with tempfile.TemporaryDirectory(prefix='solvex-static-') as directory:
    for config, fixture, expected in cases:
        target = Path(directory) / fixture
        target.write_text((root / '.ci/fixtures' / fixture).read_text(encoding='utf-8'), encoding='utf-8')
        run = subprocess.run(['semgrep', 'scan', '--config', str(root / '.ci/semgrep' / config),
                              '--json', '--metrics=off', '--no-git-ignore', str(target)],
                             capture_output=True, text=True, check=False)
        if run.returncode != 0:
            raise RuntimeError(run.stderr)
        result = json.loads(run.stdout)
        if result.get('errors'):
            raise AssertionError(result['errors'])
        found = {item['check_id'].split('.')[-1] for item in result['results']}
        if found != expected:
            raise AssertionError(f'{config}: expected {expected}, got {found}')
        # Four findings each. Negative samples must stay clean.
        if len(result['results']) != 4:
            raise AssertionError(f'Unexpected finding count for {fixture}')
        print(f'{config}: positive and negative fixtures passed.')
