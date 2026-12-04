# Rebuilds fonts/fangu-brush.woff2: Ma Shan Zheng (SIL OFL 1.1), cut down to the characters
# used in big titles only (game title, page titles, chapter, realm and ending names).
# Usage: pip install fonttools brotli
#        python3 fonts/subset.py path/to/MaShanZheng-Regular.ttf
# Source: https://github.com/google/fonts/tree/main/ofl/mashanzheng
# Run it again whenever a chapter, realm or ending name changes.
import json, os, sys
from fontTools import subset

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load = lambda p: json.load(open(os.path.join(root, 'content', p), encoding='utf-8'))
chars = set('凡骨百世求仙一二三四五六七八九十第章终破境墓志这')
chars |= set('行囊日记人物舆图投胎轮回图鉴菜单')
for c in load('chapters.json'): chars |= set(c['title'])
for r in load('realms.json'): chars |= set(r['name'])
for e in load('endings.json'): chars |= set(e['name'])
chars = ''.join(sorted(ch for ch in chars if not ch.isspace()))

opts = subset.Options()
opts.flavor = 'woff2'
opts.layout_features = []
opts.name_IDs = ['*']
opts.notdef_outline = False
font = subset.load_font(sys.argv[1], opts)
s = subset.Subsetter(opts)
s.populate(text=chars)
s.subset(font)
out = os.path.join(root, 'fonts', 'fangu-brush.woff2')
subset.save_font(font, out, opts)
print(len(chars), 'chars ->', out, os.path.getsize(out), 'bytes')
print(chars)
