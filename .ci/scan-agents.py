"""Static Semgrep scan of explicit agent paths; never import or execute MCP config."""
import json
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
targets = [root / 'AGENTS.md', root / '.mcp.json', root / '.github/mcp.json',
           root / '.codex/config.toml', root / '.codex/hooks.json']
targets += list((root / '.agents').glob('skills/**/SKILL.md'))
targets = [path for path in targets if path.is_file()]
if not targets:
    raise SystemExit('No supported agent files found; refusing an empty scan.')
# Parse configuration as data only, before handing it to the static rules.
for path in targets:
    if path.suffix == '.json':
        json.loads(path.read_text(encoding='utf-8'))
    elif path.suffix == '.toml':
        import tomllib
        tomllib.loads(path.read_text(encoding='utf-8'))
report = root / 'quality-reports/agent-security.json'
report.parent.mkdir(exist_ok=True)
result = subprocess.run([
    'semgrep', 'scan', '--config', str(root / '.ci/semgrep/agents.yml'),
    '--error', '--strict', '--metrics=off', '--no-git-ignore',
    '--json', '--output', str(report),
    *[str(path) for path in targets],
], cwd=root, check=False)
sys.exit(result.returncode)
