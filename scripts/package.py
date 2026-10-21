"""Package only distributable source, never runtime credentials or data."""
from pathlib import Path
import zipfile
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT.parent / 'edgebook-source.zip'
ALLOWED = ['README.md','LICENSE','package.json','package-lock.json','.gitignore','.dockerignore','.env.example','Dockerfile','compose.yaml']
FOLDERS = ['public','server','scripts','tests','docs','bridge']
files = [ROOT / f for f in ALLOWED if (ROOT / f).is_file()]
for folder in FOLDERS:
    files.extend(p for p in (ROOT / folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.name != 'device.json' and not p.name.endswith('.private.json'))
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as z:
    for file in sorted(files):
        if file.name == '.env' or file.suffix in ('.sqlite','.db','.log'):
            raise RuntimeError('Private runtime file refused')
        z.write(file, 'edgebook/' + str(file.relative_to(ROOT)))
print(f'{OUT} ({len(files)} files)')
