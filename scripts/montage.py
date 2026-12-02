# Fügt mehrere PNGs zu einem Kontaktbogen zusammen: python3 scripts/montage.py out.png a.png b.png ...
import sys
from PIL import Image

out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert('RGB') for f in files]
ims = [i.resize((500, int(i.height * 500 / i.width))) for i in ims]
rows = [ims[i:i + 2] for i in range(0, len(ims), 2)]
H = sum(max(x.height for x in r) for r in rows)
c = Image.new('RGB', (1000, H), 'white')
y = 0
for r in rows:
    for j, im in enumerate(r):
        c.paste(im, (500 * j, y))
    y += max(x.height for x in r)
c.save(out)
