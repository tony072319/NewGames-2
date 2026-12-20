# 玩法测试员：写一种玩家，跑模拟，看四项数值逐年怎么变

作者要看：不同玩法的玩家手里，灵石、弟子、名声、道心每年怎么变。每位测试员负责一种玩法。

## 1. 写玩法文件
放在 `/tmp/claude-0/s/665933178020/scratchpad/persona/<你的玩法名>.mjs`：

```js
export default (H) => ({
  name: '守财奴',                       // 玩法名，跟文件名一致
  mine: (s, it) => it.k === 'story' || H.rng() < 0.3,   // 案头这件亲手批吗（it.k: 'story' 要事 / 'chore' 庶务）；不亲手批就交执事
  pick: (s, meta) => { ... return 'left' | 'right' | 'm0' | 'm1'; },  // 要事选哪句
  chore: (s, ch) => 0,                  // 庶务选第几句（ch.opts 下标）
  // 下面几个可不写，不写就跟“常人”一样：
  buyPill: (s, meta) => true,           // 出关渡劫前没丹，买不买
  keepPill: (s, meta, oddsNoPill) => false, // 有丹，这回留着不服吗（oddsNoPill：不服的把握）
  relic: (meta, choices, info) => choices[0] || 'none', // 换代留哪件传家之物：'jian' 佩剑 / 'shouzha' 手札 / 'mengui' 门规 / 'none'
  will: (wills, meta) => wills[0],      // 换代挑哪条遗命
});
```

### 能读到的东西
- `s.v`：当前数值 `{ l: 灵石(1=10灵石), p: 弟子, m: 名声, d: 道心 }`；`s.x` 修为（满 100 可闭关渡劫）；`s.realm` 境界 0–3；`s.age`、`s.turn`（在位第几年）、`s.season`（0春1夏2秋3冬）、`s.gen`（第几代）。
- 要事：`s.card`，每句 `H.optOf(s.card, k)` 有 `label`（批语文字）、`fx`（数值，玩家看不到，除非用神识）、`dao`（ren 仁厚 / jing 精明 / ying 强硬 / yin 避世）、`fail`（可能办砸）。`H.keysOf(s)` 是这张卡能选的几句。
  - 特殊卡：`s.card.trial !== undefined` 是渡劫（`H.safeSide(s)` 选稳的一边）；`s.card.id === 'ask'` 是问闭关（`H.askSide(s, meta, 长闭关?)`，或 `H.plainAsk(s, meta)`）；`s.card.act` 是要不要出门之类（`H.goSide(s)` / `H.waitSide(s)`）。
- 庶务：`ch.opts[i]` 有 `label`、`fx`、`dao`、`res`。
- 现成帮手：`H.rng()` 随机数；`H.coin(s)` 随手选；`H.steady(s)` 看得到数值时挑最划算的；`H.outcomes(s, k)` → `{ ok, bad, odds }`；`H.choreBest(s, ch)`；`H.players.常人.pick(s, meta)` 等（常人、全知、乱点的现成打法可以借用）。
- 想模仿“只看字面、不看数值”的真人，就别读 fx，只看 `label`、`dao`。

## 2. 跑模拟
在 `/home/user/NewGames-2/zhangmen/` 下：

```bash
PERSONA=/tmp/claude-0/s/665933178020/scratchpad/persona/守财奴.mjs ONLY=守财奴 SEED=1 \
  YEARLY=/tmp/claude-0/s/665933178020/scratchpad/yearly/守财奴-1.json node simulate.mjs 200
```

- 先用 `node simulate.mjs 20` 试跑，确认玩法文件不报错、选择符合设想（可临时加 console.error 打印几次选择）。
- 正式跑：200 任掌门 = 20 座门派，每座最多传十代。种子 1、2、3 各跑一次（一个接一个跑，别同时开，机器只有 4 核，十个人在共用）。文件名必须是 `<玩法名>-<种子>.json`，总控要拿去画图。
- 标准输出是总结（散门代数、飞升、死法、遗命……）；`YEARLY` 文件是每座门派每年的数值。

## 3. 看结果
```bash
node tools/yearsum.mjs /tmp/claude-0/s/665933178020/scratchpad/yearly/守财奴-*.json
```
打印：门派还在的比例、几个年份的四项中位数、每代开头结尾的弟子数。

对比参照（同样跑法的现成玩家）：常人、全知、乱点、只批要事。总控已经在跑这几种的 300 任 × 种子 1–10，数据会陆续出现在 `yearly/常人-1.json` 这样的文件里，直接拿来对照，不用自己再跑。

## 4. 汇报（中文，短）
- 你的玩法一句话说明。
- 四项数值的走势：哪项一路涨、一路跌、卡在某个值、换代时怎么掉。
- 这种玩法是太强（稳赢）、太弱（必散），还是有取舍。
- 发现的问题：比如“灵石三十年后堆到上千没处花”“弟子一换代掉一半”“道心永远满”。每条写清数字和年份。
- 建议（可选）。

不要改仓库里的任何文件；文件都写在 scratchpad 下。限时 30 分钟。

## 5. 注意（第二批起）
- 草稿文件（输出 txt、试跑脚本）一律放在 `/tmp/claude-0/s/665933178020/scratchpad/persona/<你的玩法名>/` 子目录里，别直接写 scratchpad 根目录或 yearly/ 下的通用名字，上一批有人互相覆盖。
- 不要自己补跑常人、全知：总控的对照数据在 `yearly/base/常人-1.json … 常人-10.json`、`全知-*.json`、`乱点-*.json`（300 任，正在陆续写出）。yearly/ 根目录下别人补跑的 全知-1.json 等是 200 任的旧数据，别用。
- yearsum 里“有人飞升的门派”一栏在旧数据里算错了（已修，新跑的才准），飞升看 simulate.mjs 标准输出里的“有人飞升的门派 X/Y”。

## 6. 内置玩法（2026-12-20 起，不用再写文件）
simulate.mjs 里已经收了六种：大善人（只挑仁厚）、精明算计（只挑精明）、铁腕（只挑强硬）、避世清修（只挑避世、闭长关）、甩手掌柜（庶务全交执事、要事选第一句）、新手照字面（不看数值、只看字面）。
只在点名时跑，默认跑法和验收线不变：

```bash
ONLY=大善人 SEED=1 node simulate.mjs 200            # 单跑一种；ONLY=大善人,铁腕 可点几种
JOBS=2 node tools/simpar.mjs 300 1-4 大善人,铁腕,常人  # 并行跑，表里有“40年还在”“死法”两列
node tools/temperament.mjs                          # 四种性子 + 常人对比（默认 300 任 × 种子 1-4，十几分钟）
node tools/balcheck.mjs [--list]                    # 不跑模拟：全赚/全亏/带险句数、各性子四项平均、把握分档
```
想改这几种的打法就改 simulate.mjs 里的 PERSONAS；PERSONA=文件 同名会盖掉内置的。
