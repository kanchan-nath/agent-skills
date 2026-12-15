"""Run a project's build/prep.py with the seamkit library loaded and pointed at the project.

  scripts/py scripts/prep.py <project>

The project's prep.py makes every asset the layout uses (cut-outs, sized photos, surfaces) in build/assets/,
then writes the magenta QA sheets to build/qa/. Look at them before you lay anything out.
"""
import runpy, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import seamkit  # noqa: E402

if len(sys.argv) < 2:
    sys.exit(__doc__)
P = seamkit.use(sys.argv[1])
script = P / 'build' / 'prep.py'
if not script.exists():
    sys.exit(f'no {script}: scaffold the project first (scripts/py scripts/new_project.py <slug>)')
runpy.run_path(str(script), run_name='__main__')
seamkit.done()
