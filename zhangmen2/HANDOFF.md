# 《掌门 镜中人》（新版）交接

先读这一份，再读 `DESIGN.md`（设计）和 `WRITER.md`（写帖子的格式和规矩）。旧版在 `../zhangmen/`，**一个字都不动**：作者要两版都玩过再定留哪个。

## 现在是什么
作者同意的六条改法，全在这一版里：
1. 一代二十来分钟、三十来张帖子。没有季节、庶务、季末账，只留弟子、大事、小事旧账、见底救急。
2. 镜子里的人是主线：第一夜就出现；传位以后，下一代照镜子，里头是上一代的你，记得你批过的事。
3. 传位那天亲手写一句话，挂祖师堂。弟子拿它顶撞下一代，镜子里的人开口第一句就是它。
4. 开头：老掌门死在镜子前，手里攥着纸条“别答应他。”
5. 把握直接写在批语上，看人只看心思，不报数。
6. 后果写得响：有人吵、有人哭，受伤的有名有姓。

四代一局。收场四种：砸镜子、进镜子、飞升、照旧传下去。

## 文件
| 文件 | 干什么 |
|---|---|
| `engine.js` | 规则，纯函数，存档就是一份 JSON。旋钮都在顶上的 `K` |
| `story.js` | 开头、镜子的帖子、心关、最后一夜、渡劫、收场、每年那句话（带条件，用函数写） |
| `text/*.json` | 帖子：`trio1–4` 弟子，`ev-*` 大事，`debt1–3` 旧账，`low` 救急 |
| `build.mjs` → `content.js` | 把 `text/` 合成一份。改完稿子一定要跑 |
| `main.js` `style.css` `index.html` | 界面。图和声音借 `../zhangmen/art`、`../zhangmen/sound` |
| `check.mjs` | 查稿子：格式、字数、有得有失、够不够响 |
| `tools/sim.mjs` | 三种玩家各跑几百局，看难度 |
| `tools/smoke.mjs` | 真浏览器从头点到尾，四种屏幕大小 |
| `pack.mjs` | 打包：只带用到的图和声音 |

## 常用命令
```
node zhangmen2/build.mjs
node zhangmen2/check.mjs zhangmen2/text/*.json
node zhangmen2/tools/sim.mjs 200 normal     # random 乱点 / normal 常人 / good 会玩
K='{"lowMax":2}' node zhangmen2/tools/sim.mjs 200 normal   # 临时改旋钮
node zhangmen2/tools/smoke.mjs 4
node zhangmen2/pack.mjs <一个空文件夹>       # 旁边会多一份 <文件夹>-files.json，直接喂给发布工具
```

## 发布
新版是单独一页，跟旧版那页不相干：
- 新版：<<链接>>
- 旧版：`https://claude.ai/artifact/6i7r59YxjZ5dREhZMD4agx`（别动）

更新新版：先 `build.mjs`、`smoke.mjs`，再 `pack.mjs` 到一个新文件夹，把清单交给 `publish_files`，带上 `slug` 和当前的 `base_version`。存档用自己的钥匙 `zm2.save`、`zm2.meta`，不碰旧版的。页面更新时，正在玩的人会接着玩（`main.js` 末尾的 `hot`）。

## 作者的脾气
- 中文，回话要短，只说要紧的。给作者看的文件用 PDF。
- 不要提任何要画新图的主意。
- 每句批语都要有得有失；写“险”的真会砸。
- 叙述一句一行；落印点两下。
- 乱点的容易散，会玩的散得少、飞升得多。第一代能飞升，但难。
- 字和数要对得上。界面上的话要短、直。
- 写帖子的助手，同时最多三四个。

## 一条要记住的
`text/` 里的稿子是写手按 `WRITER.md` 写的。要加帖子，先读它，再抄 `ev-xuehe.json` 的响法。写完跑 `check.mjs`，错要清零。
