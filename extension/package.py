from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
with ZipFile(root / 'src/baogia-helper.zip', 'w', ZIP_DEFLATED) as bundle:
    for name in ('background.js','bridge.js','retail.js','manifest.json'):
        bundle.write(root / 'extension' / name, name)
    bundle.write(root / 'src/import.js', 'import.js')
