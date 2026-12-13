# 把 ChatGPT掌门美术素材 里的 PNG 压成游戏用的 webp，放进 zhangmen/art/
# 用法：python3 zhangmen/tools/make-art.py
import os, re, json, glob
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.normpath(os.path.join(here, '..', '..', 'ChatGPT掌门美术素材'))
out = os.path.normpath(os.path.join(here, '..', 'art'))
os.makedirs(out, exist_ok=True)
seen = {}
for f in sorted(glob.glob(src + '/*/*/*.png')):
    base = os.path.basename(f)[:-4]
    m = re.match(r'([A-Za-z0-9_\-]+?)-?(?=[^A-Za-z0-9_\-]|$)', base)
    key = m.group(1).strip('-')
    m2 = re.match(r'(\d+)-([a-z]+)$', key)  # 04 里的 25-fate → fate-25
    if m2: key = f'{m2.group(2)}-{m2.group(1)}'
    assert key not in seen, (key, f, seen.get(key))
    im = Image.open(f)
    w, h = im.size
    alpha = im.mode in ('RGBA', 'LA') and im.getextrema()[-1][0] < 250
    sub = f.split('/')[-2]
    if sub in ('事务图标', '基础图标', '境界与操作'): maxw = 160
    elif sub in ('角色', '人物', '弟子'): maxw = 360
    elif sub in ('界面控件',): maxw = 720
    elif sub in ('界面参考',): continue
    else: maxw = 760
    if w > maxw: im = im.resize((maxw, round(h * maxw / w)), Image.LANCZOS)
    im = im.convert('RGBA' if alpha else 'RGB')
    im.save(os.path.join(out, key + '.webp'), 'WEBP', quality=74 if not alpha else 82, method=6)
    seen[key] = {'src': os.path.relpath(f, src), 'w': im.size[0], 'h': im.size[1], 'alpha': alpha}
json.dump(seen, open(os.path.join(out, 'manifest.json'), 'w'), ensure_ascii=False, indent=0)
print(len(seen), 'files')
