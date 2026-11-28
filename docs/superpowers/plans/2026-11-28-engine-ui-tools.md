# 《凡骨》引擎、界面与检查工具 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 做出一个可在手机浏览器里完整玩通"开局 → 多回合 → 死亡 → 轮回"的纯文字游戏外壳，以及校验和模拟工具，内容用占位事件。

**Architecture:** 三层：`src/engine`（纯函数式状态机，不含剧情文字、不碰浏览器 API）、`content/`（全部 JSON 数据）、`src/ui`（把引擎给出的视图渲染成 DOM，把点击交回引擎）。存档与内容加载经 `src/platform` 的可替换接口。`tools/` 下的校验器和模拟器在 Node 里直接复用引擎。

**Tech Stack:** 原生 JavaScript ES 模块、HTML、CSS；Node ≥ 20 自带的 `node:test` 与 `node:assert/strict`；端到端冒烟用环境里已装的 Playwright。零 npm 依赖，无构建步骤。

**Spec:** `docs/superpowers/specs/2026-11-28-xiuxian-rebirth-text-game-design.md`

**不在本计划内：** 设定集与正式事件写作（另一份计划）。本计划只写约 14 个占位事件，够测试和试玩流程即可。按需分包加载也推迟：M1 内容文件按阶段拆分，但启动时一次全部加载。

## Global Constraints

- 零运行时依赖，不引入任何 npm 包，不加构建步骤。`package.json` 只有 `"type": "module"` 和脚本。
- `src/engine/**` 不得引用 `window`、`document`、`localStorage`、`fetch`，不得含任何中文剧情文字（界面固定用语如"把握：五成"除外，统一放 `src/engine/labels.js`）。
- 引擎内一切随机都来自传入的种子随机数，禁止 `Math.random()` 与 `Date.now()`。同种子同操作序列必得同结果。
- 五项属性键名固定：`gengu`(根骨) `wuxing`(悟性) `xinxing`(心性) `qiyun`(气运) `jiashi`(家世)。
- 境界 id 固定且有序：`mortal` `qi` `foundation` `core` `nascent` `spirit`。
- 内容字数：事件正文 60–220 字；选项文字 ≤ 20 字；结果文字 40–160 字；`kind` 为 `chronicle`/`breakthrough` 的事件及结局正文放宽到 400 字。
- 开局：展示 10 个天赋选 3 个；属性总点数 20，每项 0–10。
- 可能致死的选项显示【险】；带判定的选项显示"把握：N成"，不显示精确数字；依赖前世见闻的选项显示〔前世〕。
- 存档键：`fangu.meta.v1`、`fangu.life.v1`。
- 界面只有六屏：标题、开局、主回合、结局、轮回、图鉴。纯文字，手机竖屏优先，深浅色皆可读。
- 每个任务结束前 `npm test` 必须全绿，然后提交。

## Review Focus

1. **损坏或旧版存档**：`localStorage` 里是坏 JSON 或缺字段时，应当作无存档重新开始，而不是白屏。→ Task 8
2. **回合中途刷新页面**：应回到同一个事件、同样的选项，选同一项得到同样结果，不重抽事件。→ Task 8
3. **没有任何事件符合条件**：应给出兜底事件，回合照常推进，不卡死。→ Task 7
4. **在错误的阶段调用或连点**：结果已出后再次 `choose`，或未选行动就 `choose`，应被忽略且状态不变。→ Task 7
5. **数值越界**：属性被扣到负数时夹到 0；寿元被扣到不大于当前年龄时在本回合结束时按寿尽死亡。→ Task 3、Task 7
6. **导入的存档文本是乱码**：应返回失败并保持现有存档不变。→ Task 8

---

## File Structure

```
package.json
index.html
css/style.css
src/engine/rng.js          种子随机数
src/engine/conditions.js   条件求值
src/engine/effects.js      效果结算
src/engine/checks.js       判定概率与掷骰
src/engine/text.js         文本占位替换
src/engine/labels.js       引擎用到的固定界面用语
src/engine/setup.js        抽天赋、建新一世
src/engine/select.js       行动列表与事件抽取
src/engine/life.js         回合状态机
src/engine/meta.js         结局、回顾、轮回、图鉴
src/engine/game.js         对外门面，含存档
src/platform/storage.js    存档接口：浏览器实现与内存实现
src/platform/loader.js     内容加载（按 content/index.json）
src/ui/app.js              启动与屏幕切换
src/ui/screens.js          六屏的渲染函数
content/index.json         内容清单
content/realms.json  actions.json  talents.json  origins.json  names.json
content/endings.json  epitaphs.json  lexicon.json  npcs.json  items.json
content/events/mortal.json  content/events/qi.json  content/events/system.json
tools/load-node.js         Node 下读取 content/
tools/validate.js          内容校验
tools/simulate.js          批量自动游玩
tests/*.test.js            单元测试
tests/e2e/smoke.mjs        浏览器冒烟
.github/workflows/pages.yml
```

## 数据约定（所有任务共用）

**条件**（JSON）。组合：`{"all":[c…]}` `{"any":[c…]}` `{"not":c}`。叶子是一个"种类键"加可选比较键 `gte` `lte` `eq`（数值）；不写比较键表示"为真/存在"：

| 叶子 | 含义 |
|---|---|
| `{"attr":"wuxing","gte":5}` | 属性 |
| `{"stat":"age","lte":30}` | `age` `turn` `stones` `cultivation` `lifespan` `lifeNo` `year` |
| `{"realm":"qi"}` / `{"realmGte":"qi"}` | 境界等于 / 不低于 |
| `{"flag":"met_old_man"}` / `{"flag":"debt","gte":2}` | 本世标记 |
| `{"lore":"heifeng_trap"}` | 前世见闻（存在 meta） |
| `{"item":"jade_slip"}` `{"talent":"t_lame"}` `{"origin":"farmer"}` `{"gender":"f"}` | 持有 / 等于 |
| `{"rel":"old_man","gte":20}` | 人物关系 |
| `{"death":"oldage"}` | 死因，仅结局与评语用 |

空条件或缺省视为真。未知种类键抛 `Error("unknown condition: <key>")`。

**效果**（数组，顺序结算）：

| 效果 | 含义 |
|---|---|
| `{"attr":"wuxing","add":1}` | 属性增减，下限 0 |
| `{"stat":"stones","add":-5}` | `stones` `cultivation` `lifespan` `age`；`stones` 与 `cultivation` 下限 0 |
| `{"flag":"x","set":true}` / `{"flag":"x","add":1}` | 本世标记 |
| `{"lore":"x"}` | 记入前世见闻（本世即时可见，死后永久保留） |
| `{"item":"id","give":true}` / `{"item":"id","take":true}` | 物品 |
| `{"talent":"id","give":true}` | 获得天赋 |
| `{"rel":"npc","add":10}` | 关系，范围 -100..100 |
| `{"queue":"eventId","after":3}` | 3 回合后强制出现该事件 |
| `{"realm":"up"}` | 升一境，`cultivation` 归 0，`lifespan` 设为新境界寿元 |
| `{"codex":"npcs","id":"old_man"}` | 解锁图鉴条目，类别 `npcs` `items` |
| `{"die":"causeId"}` | 本回合结算后死亡 |

**判定**：`{"attr":"wuxing","base":30,"per":5,"bonus":[{"when":cond,"add":15}]}`。`per` 缺省 5。成功率 = clamp(5, 95, base + 属性值×per + 满足条件的 bonus 之和)。掷 1–100：`roll <= 成功率` 为成功，其中 `roll <= floor(成功率/10)` 且选项定义了 `crit` 则为大成功；失败时 `roll >= 96` 且定义了 `fumble` 则为大失败。

**事件**：

```json
{
  "id": "m_back_alley",
  "kind": "random",
  "stage": ["mortal", "qi"],
  "actions": ["venture"],
  "tags": ["机缘"],
  "when": {"stat": "stones", "gte": 5},
  "weight": 10,
  "limit": "life",
  "text": "……",
  "loreText": [{"when": {"lore": "heifeng_trap"}, "text": "你认得这张脸。"}],
  "options": [
    {"id": "buy", "text": "掏出灵石买下",
     "outcome": {"text": "……", "effects": [{"stat": "stones", "add": -5}]}},
    {"id": "haggle", "text": "讨价还价",
     "check": {"attr": "wuxing", "base": 30},
     "outcomes": {"success": {"text": "……", "effects": []}, "fail": {"text": "……", "effects": []}}},
    {"id": "settle", "text": "「黑风谷的账，该算了」", "when": {"lore": "heifeng_trap"}, "lore": true,
     "outcome": {"text": "……", "effects": []}}
  ]
}
```

- `kind`：`random`（默认）、`chronicle`（须有 `year`，世界年份到达即强制）、`chain`（只经 `queue` 出现）、`breakthrough`（只经"突破"行动出现）、`fallback`（兜底，全内容恰好一个）。
- `limit`：`life`（每世一次，默认）、`ever`（所有世合计一次）、`repeat`。
- `stage`、`actions`、`when`、`tags`、`loreText` 均可省略。`weight` 缺省 10。
- 选项要么有 `outcome`，要么有 `check` + `outcomes`（至少 `success` 和 `fail`）。
- 选项"有险"= 它任一结果的效果里含 `die`，或选项写了 `"risk": true`。由引擎推导，内容不必手标。

**文本占位**：`{名}` 主角名；`{g:师弟|师妹}` 按性别二选一（男在前）。

**其他内容文件**：

- `realms.json`：`[{"id","name","lifespan","yearsPerTurn","need"}]`，`need` 为突破到下一境所需 `cultivation`（最后一境为 `null`）。年龄 < 18 时每回合固定 1 年，不看 `yearsPerTurn`。
- `actions.json`：`[{"id","name","desc","when","priority","effects"}]`。`id` 为 `breakthrough` 的行动由引擎处理：条件固定为"`cultivation` ≥ 当前境界 `need`"。
- `talents.json`：`[{"id","name","desc","rarity":1|2|3|4,"effects","negative":bool}]`，`effects` 在开局时结算一次。抽取权重按稀有度 1→60、2→30、3→9、4→1。
- `origins.json`：`[{"id","name","text","when","weight","effects"}]`。
- `names.json`：`{"surnames":[],"male":[],"female":[]}`。
- `endings.json`、`epitaphs.json`：`[{"id","name","when","priority","text"}]`，取满足条件中 `priority` 最高者；各自必须有一条无条件的兜底。
- `npcs.json`、`items.json`：`[{"id","name","desc"}]`。
- `lexicon.json`：`{"terms":[{"canon":"炼气","variants":["练气","煉氣"]}]}`。
- `index.json`：`{"events":["events/mortal.json","events/qi.json","events/system.json"],"files":{"realms":"realms.json",…}}`。

**一世的状态**（`state`）：

```
{ rng, lifeNo, name, gender, origin, startYear, age, turn,
  realm, attrs:{gengu,wuxing,xinxing,qiyun,jiashi}, cultivation, lifespan, stones,
  items:[], talents:[], flags:{}, relations:{}, queue:[{event,due}], seen:{},
  dryStreak, bigLuck, pendingDeath, history:[{turn,age,event,option,result}],
  phase:'action'|'event'|'result'|'dead', current:null|{event,resultKey,resultText} }
```

世界年份 `year = startYear + (age - 12)`；`startYear` 取自 `realms.json` 同级的 `index.json` 字段 `"startYear"`，主角 12 岁开局。

**跨世元进度**（`meta`）：

```
{ version:1, lives:0, lore:{}, everSeen:{}, carry:null|{type:'talent'|'item',id},
  codex:{events:{},endings:{},talents:{},npcs:{},items:{}} }
```

---

### Task 1: 工程骨架与种子随机数

**Files:**
- Create: `package.json`, `src/engine/rng.js`
- Test: `tests/rng.test.js`

**Interfaces:**
- Produces: `createRng(seed: number, state?: number) -> { next(): number /*[0,1)*/, int(min, max): number /*含两端*/, pick(arr): any, weighted(items, weightFn): any, getState(): number }`。`createRng(seed, rng.getState())` 续接后序列一致。`weighted` 在总权重为 0 或数组为空时返回 `null`。

- [ ] **Step 1: 写 `package.json`**：`"type":"module"`，脚本 `test`=`node --test tests/`，`validate`=`node tools/validate.js`，`simulate`=`node tools/simulate.js`，`serve`=`python3 -m http.server 8080`。无 dependencies。
- [ ] **Step 2: 写失败测试** `tests/rng.test.js`

```js
test('same seed same sequence', () => {
  const a = createRng(42), b = createRng(42);
  assert.deepEqual([a.next(), a.next(), a.next()], [b.next(), b.next(), b.next()]);
});
test('resume from state', () => {
  const a = createRng(7); a.next(); a.next();
  const b = createRng(7, a.getState());
  assert.equal(a.next(), b.next());
});
test('int is inclusive and in range', () => {
  const r = createRng(1); const seen = new Set();
  for (let i = 0; i < 500; i++) { const v = r.int(1, 3); assert.ok(v >= 1 && v <= 3); seen.add(v); }
  assert.equal(seen.size, 3);
});
test('weighted respects zero weight and empty', () => {
  const r = createRng(1);
  for (let i = 0; i < 50; i++) assert.equal(r.weighted(['a', 'b'], x => x === 'a' ? 0 : 1), 'b');
  assert.equal(r.weighted([], () => 1), null);
  assert.equal(r.weighted(['a'], () => 0), null);
});
```

- [ ] **Step 3: 运行** `npm test`，预期失败（模块不存在）。
- [ ] **Step 4: 实现 `createRng`**，算法用 mulberry32，内部状态为一个 32 位整数。
- [ ] **Step 5: 运行** `npm test`，预期通过。
- [ ] **Step 6: 提交** `git add -A && git commit -m "feat: project scaffold and seeded rng"`

### Task 2: 条件求值

**Files:**
- Create: `src/engine/conditions.js`
- Test: `tests/conditions.test.js`

**Interfaces:**
- Produces: `evalCond(cond, ctx) -> boolean`，`ctx = { state, meta, realms /*realms.json 数组*/, death? }`。`REALM_ORDER = ['mortal','qi','foundation','core','nascent','spirit']` 一并导出。

- [ ] **Step 1: 写失败测试**，每种叶子至少一真一假，另含：

```js
const ctx = { state: { attrs:{wuxing:6}, age:17, turn:5, stones:3, cultivation:0, lifespan:75, lifeNo:2,
  startYear:1000, realm:'qi', flags:{debt:2, met:true}, items:['jade'], talents:['t1'], origin:'farmer',
  gender:'f', relations:{old_man:25} }, meta:{ lore:{trap:true} } };
assert.equal(evalCond(undefined, ctx), true);
assert.equal(evalCond({}, ctx), true);
assert.equal(evalCond({all:[{attr:'wuxing',gte:6},{not:{flag:'nope'}}]}, ctx), true);
assert.equal(evalCond({any:[{flag:'nope'},{lore:'trap'}]}, ctx), true);
assert.equal(evalCond({stat:'year',eq:1005}, ctx), true);        // 1000 + (17-12)
assert.equal(evalCond({realmGte:'foundation'}, ctx), false);
assert.equal(evalCond({flag:'debt',gte:3}, ctx), false);
assert.equal(evalCond({rel:'nobody',gte:1}, ctx), false);          // 缺省关系为 0
assert.equal(evalCond({death:'oldage'}, {...ctx, death:'oldage'}), true);
assert.throws(() => evalCond({bogus:1}, ctx), /unknown condition: bogus/);
```

- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 实现 `evalCond`**，按"数据约定·条件"表。
- [ ] **Step 4: 运行**，预期通过。
- [ ] **Step 5: 提交** `feat: condition evaluator`

### Task 3: 效果结算

**Files:**
- Create: `src/engine/effects.js`
- Test: `tests/effects.test.js`

**Interfaces:**
- Consumes: `REALM_ORDER`（Task 2）。
- Produces: `applyEffects(effects, ctx) -> void`，就地修改 `ctx.state` 与 `ctx.meta`；`ctx = { state, meta, realms }`。`die` 效果只写 `state.pendingDeath = causeId`，不改 `phase`。

- [ ] **Step 1: 写失败测试**，覆盖表中每一种效果，另含越界：

```js
applyEffects([{attr:'wuxing',add:-99}], ctx); assert.equal(ctx.state.attrs.wuxing, 0);
applyEffects([{stat:'stones',add:-99}], ctx); assert.equal(ctx.state.stones, 0);
applyEffects([{rel:'a',add:500}], ctx);       assert.equal(ctx.state.relations.a, 100);
applyEffects([{queue:'ev_x',after:3}], ctx);  assert.deepEqual(ctx.state.queue.at(-1), {event:'ev_x', due: ctx.state.turn + 3});
applyEffects([{realm:'up'}], ctx);            // mortal -> qi
assert.equal(ctx.state.realm, 'qi'); assert.equal(ctx.state.cultivation, 0); assert.equal(ctx.state.lifespan, 120);
applyEffects([{lore:'k'}], ctx);              assert.equal(ctx.meta.lore.k, true);
applyEffects([{codex:'npcs',id:'old_man'}], ctx); assert.equal(ctx.meta.codex.npcs.old_man, true);
applyEffects([{die:'slain'}], ctx);           assert.equal(ctx.state.pendingDeath, 'slain');
assert.throws(() => applyEffects([{bogus:1}], ctx), /unknown effect: bogus/);
```

（测试用的 `realms` 里 `qi.lifespan` 为 120。最高境界再 `realm:up` 时不变且不抛错；重复 `give` 同一物品或天赋不产生重复项。各写一条断言。）

- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 实现 `applyEffects`**。
- [ ] **Step 4: 运行**，预期通过。
- [ ] **Step 5: 提交** `feat: effect applier`

### Task 4: 判定、文本占位与固定用语

**Files:**
- Create: `src/engine/checks.js`, `src/engine/text.js`, `src/engine/labels.js`
- Test: `tests/checks.test.js`, `tests/text.test.js`

**Interfaces:**
- Consumes: `evalCond`、rng。
- Produces:
  - `checkChance(check, ctx) -> number`（5..95 的整数）
  - `rollCheck(check, outcomes, ctx, rng) -> 'crit'|'success'|'fail'|'fumble'`
  - `chanceLabel(p: number) -> string`：`round(p/10)` 夹到 1..9，返回 `把握：` + `一成…九成`
  - `renderText(tpl, state) -> string`
  - `labels.js` 导出 `LABELS = { risk:'【险】', lore:'〔前世〕' }` 与 `ATTR_NAMES = {gengu:'根骨',wuxing:'悟性',xinxing:'心性',qiyun:'气运',jiashi:'家世'}`

- [ ] **Step 1: 写失败测试**

```js
const ctx = { state:{ attrs:{wuxing:6}, flags:{prep:true} }, meta:{lore:{}} };
assert.equal(checkChance({attr:'wuxing',base:30}, ctx), 60);
assert.equal(checkChance({attr:'wuxing',base:30,per:2,bonus:[{when:{flag:'prep'},add:15}]}, ctx), 57);
assert.equal(checkChance({attr:'wuxing',base:90}, ctx), 95);
assert.equal(checkChance({attr:'wuxing',base:-90}, ctx), 5);
assert.equal(chanceLabel(60), '把握：六成');
assert.equal(chanceLabel(95), '把握：九成');
assert.equal(chanceLabel(5), '把握：一成');
// 用可指定下一次掷骰点数的假 rng：{ int: () => N }
const o = {success:{},fail:{},crit:{},fumble:{}};
assert.equal(rollCheck({attr:'wuxing',base:30}, o, ctx, {int:()=>6}), 'crit');     // 6 <= floor(60/10)
assert.equal(rollCheck({attr:'wuxing',base:30}, o, ctx, {int:()=>60}), 'success');
assert.equal(rollCheck({attr:'wuxing',base:30}, o, ctx, {int:()=>61}), 'fail');
assert.equal(rollCheck({attr:'wuxing',base:30}, o, ctx, {int:()=>96}), 'fumble');
assert.equal(rollCheck({attr:'wuxing',base:30}, {success:{},fail:{}}, ctx, {int:()=>1}), 'success');
assert.equal(rollCheck({attr:'wuxing',base:30}, {success:{},fail:{}}, ctx, {int:()=>100}), 'fail');
// text
assert.equal(renderText('{名}，{g:师弟|师妹}请留步。', {name:'陈九',gender:'f'}), '陈九，师妹请留步。');
assert.equal(renderText('没有占位', {name:'陈九',gender:'m'}), '没有占位');
```

- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 实现**三个文件。
- [ ] **Step 4: 运行**，预期通过。
- [ ] **Step 5: 提交** `feat: checks, text templating, labels`

### Task 5: 占位内容包与内容加载

**Files:**
- Create: `content/` 下数据约定列出的全部文件，`src/platform/loader.js`, `tools/load-node.js`
- Test: `tests/content.test.js`

**Interfaces:**
- Produces:
  - `loadContent(readJson: (relPath) => Promise<object>) -> Promise<Content>`（`src/platform/loader.js`）
  - `loadContentNode(dir = 'content') -> Promise<Content>`（`tools/load-node.js`，用 `fs` 实现 `readJson`）
  - `Content = { startYear, realms:[], actions:[], talents:[], origins:[], names, endings:[], epitaphs:[], lexicon, npcs:[], items:[], events:[], eventById: Map, fallbackEvent }`
  - 两个事件同 id 时抛 `Error("duplicate event id: <id>")`；没有或多于一个 `kind:"fallback"` 时抛 `Error("need exactly one fallback event")`。

占位内容要求（文字是临时的，标注"占位"，但字数要守规则，以便校验器拿它当正例）：

- `index.json`：`startYear` 1000。
- `realms.json` 六境，初始数值：

| id | name | lifespan | yearsPerTurn | need |
|---|---|---|---|---|
| mortal | 凡人 | 75 | 4 | 100 |
| qi | 炼气 | 120 | 3 | 200 |
| foundation | 筑基 | 250 | 8 | 400 |
| core | 金丹 | 500 | 20 | 800 |
| nascent | 元婴 | 1000 | 40 | 1600 |
| spirit | 化神 | 2000 | 80 | null |

- `actions.json` 五个：`cultivate` 修炼（`cultivation` +20）、`venture` 历练、`socialize` 交游、`work` 营生（`stones` +3）、`breakthrough` 突破（`priority` 最高）。
- `talents.json` 12 个，四种稀有度都有，至少 3 个 `negative`。
- `origins.json` 3 个，其一无条件。
- `events/mortal.json` 6 个、`events/qi.json` 5 个随机事件，合计须覆盖：带判定的选项、含 `die` 的选项、带 `lore` 条件的〔前世〕选项、写入 `lore` 的结果、`queue` 出一个 `chain` 事件、带 `loreText` 的事件、标 `机缘` 与 `大机缘` 标签的事件各至少一个。
- `events/system.json`：一个 `fallback`、一个 `chronicle`（`year` 1010）、`mortal` 与 `qi` 的 `breakthrough` 各一个（成功结果含 `{"realm":"up"}`，失败结果扣寿元，大失败 `die`）、一个 `chain`。
- `endings.json` 4 条（寿尽、战死、突破身亡、无条件兜底），`epitaphs.json` 3 条含兜底。
- `names.json` 各不少于 10 个；`npcs.json` 2 个；`items.json` 2 个；`lexicon.json` 含"炼气"一条。

- [ ] **Step 1: 写失败测试**

```js
const c = await loadContentNode();
assert.equal(c.realms.length, 6);
assert.equal(c.startYear, 1000);
assert.equal(c.fallbackEvent.kind, 'fallback');
assert.ok(c.eventById.get(c.events[0].id));
assert.ok(c.talents.length >= 10);
// 重复 id 与缺兜底：用内存 readJson 喂假数据
await assert.rejects(loadContent(fakeWithDuplicateIds), /duplicate event id/);
await assert.rejects(loadContent(fakeWithoutFallback), /need exactly one fallback event/);
```

- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 写占位内容文件。**
- [ ] **Step 4: 实现 `loadContent` 与 `loadContentNode`。**
- [ ] **Step 5: 运行**，预期通过。
- [ ] **Step 6: 提交** `feat: content loader and placeholder content pack`

### Task 6: 开局

**Files:**
- Create: `src/engine/setup.js`, `src/engine/meta.js`（本任务只放 `newMeta`）
- Test: `tests/setup.test.js`

**Interfaces:**
- Consumes: `createRng`、`evalCond`、`applyEffects`、`Content`。
- Produces:
  - `newMeta() -> meta`（形状见数据约定）
  - `drawTalents(content, rng) -> string[]`：10 个不重复天赋 id，按稀有度权重
  - `newLife(content, meta, rng, choice) -> state`，`choice = { gender:'m'|'f', talents:string[3], attrs:{…} }`
  - 不合法输入抛 `Error`，消息分别含 `talents must be 3 of the drawn 10`（由调用方保证来自抽取结果，这里只校验数量、存在且不重复）、`attrs must total 20`、`attr out of range`、`bad gender`。

`newLife` 的规则：`lifeNo = meta.lives + 1`；`age` 12、`turn` 0、`realm` `mortal`、`cultivation` 0、`stones` 0、`lifespan` 取凡人寿元；姓名从 `names.json` 按性别随机；先结算三个天赋的 `effects`，再若 `meta.carry` 存在则授予该天赋或物品（并把 `meta.carry` 置 `null`），然后在满足条件的出身里按权重选一个并结算其 `effects`；`phase` 为 `action`。

- [ ] **Step 1: 写失败测试**

```js
const content = await loadContentNode(); const meta = newMeta();
const drawn = drawTalents(content, createRng(1));
assert.equal(new Set(drawn).size, 10);
const choice = { gender:'f', talents: drawn.slice(0,3), attrs:{gengu:4,wuxing:6,xinxing:4,qiyun:3,jiashi:3} };
const s = newLife(content, meta, createRng(1), choice);
assert.equal(s.lifeNo, 1); assert.equal(s.age, 12); assert.equal(s.realm, 'mortal'); assert.equal(s.phase, 'action');
assert.ok(s.name.length >= 2); assert.ok(s.origin);
assert.deepEqual(newLife(content, newMeta(), createRng(1), choice), s);            // 确定性
assert.throws(() => newLife(content, meta, createRng(1), {...choice, attrs:{...choice.attrs, gengu:5}}), /attrs must total 20/);
assert.throws(() => newLife(content, meta, createRng(1), {...choice, attrs:{gengu:11,wuxing:9,xinxing:0,qiyun:0,jiashi:0}}), /attr out of range/);
assert.throws(() => newLife(content, meta, createRng(1), {...choice, talents: drawn.slice(0,2)}), /talents must be 3/);
// 继承
const m2 = newMeta(); m2.lives = 1; m2.carry = {type:'item', id: content.items[0].id};
const s2 = newLife(content, m2, createRng(1), choice);
assert.ok(s2.items.includes(content.items[0].id)); assert.equal(m2.carry, null); assert.equal(s2.lifeNo, 2);
```

- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 实现。**
- [ ] **Step 4: 运行**，预期通过。
- [ ] **Step 5: 提交** `feat: talent draw and new life setup`

### Task 7: 回合状态机

**Files:**
- Create: `src/engine/select.js`, `src/engine/life.js`
- Test: `tests/select.test.js`, `tests/life.test.js`

**Interfaces:**
- Consumes: Task 1–6 全部。
- Produces（`ctx = { state, meta, content, rng }`）：
  - `availableActions(ctx) -> action[]`：满足条件者按 `priority` 降序，最多 4 个
  - `pickEvent(ctx, actionId) -> event`
  - `act(ctx, actionId) -> boolean`
  - `eventView(ctx) -> { text, options:[{ id, text, risk:boolean, lore:boolean, chanceLabel:string|null }] }`
  - `choose(ctx, optionId) -> boolean`
  - `next(ctx) -> boolean`
  - 三个动作在阶段不符或 id 无效时返回 `false` 且不改变 `state`。

`pickEvent` 的顺序：

1. `actionId === 'breakthrough'`：取 `kind:'breakthrough'` 且 `stage` 含当前境界的事件。
2. 否则若存在 `kind:'chronicle'`、`year <= 当前世界年份`、本世未见过的事件：取 `year` 最小者。
3. 否则若 `state.queue` 里有 `due <= state.turn` 的项：取最早的并从队列移除。
4. 否则在候选里按权重抽取。候选 = `kind` 为 `random`，`stage` 省略或含当前境界，`actions` 省略或含 `actionId`，`when` 为真，且不违反 `limit`（`life` 看 `state.seen`，`ever` 看 `meta.everSeen`）。
5. 候选为空：返回 `content.fallbackEvent`。

权重修正：`state.dryStreak >= 4` 时带 `机缘` 标签的事件权重 ×3；`state.turn >= 15` 且 `state.bigLuck` 为假时带 `大机缘` 标签的事件权重 ×10。

状态推进：

- `act`：仅 `phase==='action'` 且该行动在 `availableActions` 内。结算行动 `effects`，`pickEvent`，记 `state.seen[id]++`、`meta.everSeen[id]=true`、`meta.codex.events[id]=true`，`state.current = {event:id}`，`phase='event'`。事件带 `机缘` 或 `大机缘` 标签时 `dryStreak=0`，否则 `+1`；带 `大机缘` 时 `bigLuck=true`。
- `eventView`：正文 = `renderText(event.text)`，其后依次追加满足条件的 `loreText`；只列出 `when` 为真的选项。若一个都不满足，返回单个选项 `{id:'_continue', text:'继续'}`，选它无效果。
- `choose`：仅 `phase==='event'` 且选项在当前视图内。无判定取 `outcome`；有判定用 `rollCheck`，若掷出的键在 `outcomes` 里不存在则 `crit→success`、`fumble→fail`。结算效果，`current.resultKey`、`current.resultText`（已渲染）写入，`history` 追加一条，`phase='result'`。
- `next`：仅 `phase==='result'`。`turn += 1`；`age +=`（`age < 18` 为 1，否则当前境界 `yearsPerTurn`）。然后：`pendingDeath` 有值则死因取之；否则 `age >= lifespan` 则死因 `oldage`。死亡时 `state.death = cause`、`phase='dead'`；否则 `current=null`、`phase='action'`。

- [ ] **Step 1: 写 `select` 的失败测试**（用手写的小 `content`，不用占位包，保证可控）：chronicle 优先于队列、队列优先于随机；`limit:'life'` 的事件本世第二次不出现；`limit:'ever'` 的事件在 `meta.everSeen` 有记录时不出现；候选为空返回兜底；`dryStreak=4` 时 2000 次抽取中带 `机缘` 标签的事件占比明显高于等权（断言 > 0.6，两事件等基础权重）。
- [ ] **Step 2: 写 `life` 的失败测试**

```js
// 用占位内容包完整走一回合
const ctx = makeCtx(seed);                      // 测试辅助：loadContentNode + newMeta + newLife
assert.equal(choose(ctx, 'x'), false);          // 阶段不符
const a = availableActions(ctx); assert.ok(a.length >= 1 && a.length <= 4);
assert.equal(act(ctx, 'no_such_action'), false);
assert.equal(act(ctx, a[0].id), true); assert.equal(ctx.state.phase, 'event');
assert.equal(act(ctx, a[0].id), false);         // 已在事件中
const v = eventView(ctx); assert.ok(v.text.length > 0 && v.options.length >= 1);
const before = structuredClone(ctx.state);
assert.equal(choose(ctx, 'no_such_option'), false); assert.deepEqual(ctx.state, before);
assert.equal(choose(ctx, v.options[0].id), true); assert.equal(ctx.state.phase, 'result');
const snap = structuredClone(ctx.state);
assert.equal(choose(ctx, v.options[0].id), false); assert.deepEqual(ctx.state, snap);   // 连点
assert.equal(next(ctx), true); assert.equal(ctx.state.turn, 1); assert.equal(ctx.state.age, 13);
```

另写四条：

```js
// 寿尽：把 lifespan 设为 age+1，走完一回合后 phase==='dead' 且 death==='oldage'
// 寿元被扣到不大于年龄：结果里 {"stat":"lifespan","add":-999}，next 后 death==='oldage'
// die 效果：pendingDeath 生效，death 为该死因，且优先于 oldage
// 突破：cultivation 设为 need 后 availableActions 含 'breakthrough'；不足时不含
// 所有选项条件都不满足的事件：eventView 返回单个 '_continue'，choose 它后进入 result 且无效果
// 风险标记：含 die 结果的选项 risk===true；带 check 的选项 chanceLabel 以 '把握：' 开头；lore:true 的选项 lore===true
```

- [ ] **Step 3: 运行**，预期失败。
- [ ] **Step 4: 实现 `select.js` 与 `life.js`。**
- [ ] **Step 5: 运行**，预期通过。
- [ ] **Step 6: 提交** `feat: turn state machine and event selection`

### Task 8: 结局、轮回与存档

**Files:**
- Modify: `src/engine/meta.js`
- Create: `src/engine/game.js`, `src/platform/storage.js`
- Test: `tests/meta.test.js`, `tests/game.test.js`

**Interfaces:**
- Consumes: Task 1–7。
- Produces:
  - `ending(ctx) -> { id, name, text, epitaph, recap:[{age,text}], inheritables:[{type:'talent'|'item', id, name}] }`。`recap` 取 `history` 里每条的年龄与所选选项文字，最多 12 条（超出时均匀抽取，保留首尾）。`inheritables` 为本世持有的全部天赋与物品。
  - `reincarnate(ctx, carry|null) -> void`：`meta.lives += 1`，`meta.codex.endings[id]=true`，`meta.carry = carry`；`carry` 不在 `inheritables` 内时抛 `Error("not inheritable")`。`meta.lore` 不动（已在结算时累积）。
  - `memoryStorage() -> Storage`、`browserStorage() -> Storage`；`Storage = { get(key): string|null, set(key, value: string): void, remove(key): void }`
  - `createGame({ content, storage, seed }) -> game`：

```
game.phase        -> 'title'|'setup'|'action'|'event'|'result'|'dead'
game.meta, game.state
game.hasSave()    -> boolean          // 存在进行中的一世
game.startSetup() -> string[]         // 抽 10 个天赋，phase='setup'
game.begin(choice)                    // newLife，phase='action'
game.actions(), game.act(id), game.view(), game.choose(id), game.next()
game.ending()
game.reincarnate(carry)               // 之后 phase='title'
game.exportSave() -> string           // base64(JSON{meta,life})
game.importSave(text) -> boolean
```

存档规则：每次 `begin`/`act`/`choose`/`next`/`reincarnate` 之后把 `meta` 写入 `fangu.meta.v1`，把 `state`（含 rng 状态）写入 `fangu.life.v1`；`reincarnate` 后删除 `fangu.life.v1`。`createGame` 启动时读取：`meta` 解析失败、`version !== 1` 或缺少必备字段时用 `newMeta()`；`life` 解析失败或缺少必备字段时丢弃并删除该键。每世的种子 = `seed + meta.lives`。

- [ ] **Step 1: 写失败测试**

```js
// meta：死亡后 ending 的 id 命中对应死因；找不到专属结局时落到兜底；recap 不超过 12 条
// reincarnate：lives+1、endings 记录、carry 写入；传入不可继承项抛 /not inheritable/
// 见闻跨世：第一世经某结果写入 lore 'k'，轮回后新一世 evalCond({lore:'k'}) 为真

// game：
const st = memoryStorage();
const g1 = createGame({ content, storage: st, seed: 5 });
g1.startSetup(); g1.begin(choice); g1.act(g1.actions()[0].id);
const view1 = g1.view();
const g2 = createGame({ content, storage: st, seed: 5 });        // 模拟刷新页面
assert.equal(g2.hasSave(), true); assert.equal(g2.phase, 'event');
assert.deepEqual(g2.view(), view1);
g1.choose(view1.options[0].id); g2.choose(view1.options[0].id);
assert.deepEqual(g2.state, g1.state);                             // 同选择同结果

// 损坏存档
const bad = memoryStorage(); bad.set('fangu.meta.v1', '{oops'); bad.set('fangu.life.v1', 'null');
const g3 = createGame({ content, storage: bad, seed: 1 });
assert.equal(g3.phase, 'title'); assert.equal(g3.hasSave(), false); assert.equal(g3.meta.lives, 0);
const old = memoryStorage(); old.set('fangu.meta.v1', JSON.stringify({version:0}));
assert.equal(createGame({ content, storage: old, seed: 1 }).meta.version, 1);

// 导入导出
const text = g1.exportSave();
const g4 = createGame({ content, storage: memoryStorage(), seed: 5 });
assert.equal(g4.importSave(text), true); assert.deepEqual(g4.state, g1.state);
const keep = structuredClone(g4.state);
assert.equal(g4.importSave('%%%not a save%%%'), false); assert.deepEqual(g4.state, keep);
```

- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 实现。**
- [ ] **Step 4: 运行**，预期通过。
- [ ] **Step 5: 提交** `feat: endings, reincarnation, save/load`

### Task 9: 内容校验器

**Files:**
- Create: `tools/validate.js`
- Test: `tests/validate.test.js`

**Interfaces:**
- Consumes: `Content`、`loadContentNode`。
- Produces: `validateContent(content) -> { errors: Issue[], warnings: Issue[] }`，`Issue = { rule, where, message }`；命令行 `node tools/validate.js` 打印并在有 error 时以退出码 1 结束。

规则（`rule` 名固定）：

| rule | 级别 | 内容 |
|---|---|---|
| `schema` | error | 事件缺 `id`/`text`/`options`；选项既无 `outcome` 也无 `check`+`outcomes`；`outcomes` 缺 `success` 或 `fail`；`chronicle` 缺 `year`；未知的 `kind`/`limit`/条件键/效果键 |
| `ref` | error | 条件或效果引用了不存在的事件、物品、天赋、人物、属性、境界、行动 |
| `length` | error | 字数越出 Global Constraints 的范围（按 Unicode 字符计，不含 `{…}` 占位） |
| `lexicon` | error | 任一文字里出现 `lexicon.json` 登记的 `variants` |
| `unset-flag` | error | 条件读取的 `flag` 或 `lore` 在全部内容里没有任何效果写入 |
| `orphan-chain` | error | `kind:'chain'` 的事件没有任何 `queue` 指向它 |
| `fallbacks` | error | `endings` 或 `epitaphs` 缺少无条件兜底；某境界（`need` 非 null）缺少对应的 `breakthrough` 事件 |
| `duplicate` | warning | 两个事件正文的二字组 Jaccard 相似度 > 0.6 |

- [ ] **Step 1: 写失败测试**：占位内容包 `errors` 为空；对一个最小合法 `content` 逐条做一次破坏（每条规则一个用例），断言出现且只出现对应 `rule`。
- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 实现**；若占位内容被查出问题，改内容而不是放宽规则。
- [ ] **Step 4: 运行** `npm test` 与 `npm run validate`，预期通过、退出码 0。
- [ ] **Step 5: 提交** `feat: content validator`

### Task 10: 模拟器

**Files:**
- Create: `tools/simulate.js`
- Test: `tests/simulate.test.js`

**Interfaces:**
- Consumes: `createGame`、`memoryStorage`、`drawTalents`。
- Produces: `simulate(content, { lives = 1000, seed = 1 }) -> Report`；命令行 `node tools/simulate.js [lives] [seed]` 打印报告。

```
Report = { lives, turns:{min,median,max}, realmReached:{mortal:n,…}, deaths:{cause:n},
           endings:{id:n}, eventCounts:{id:n}, neverSeen:[eventId], fallbackRate:number,
           unreachedOptions:["eventId/optionId"] }
```

策略：全部 `lives` 在同一个 `meta` 上连续轮回（这样〔前世〕内容才会出现）；开局天赋、属性分配、行动、选项、继承项全部用模拟器自己的种子随机数均匀随机。单世超过 400 回合视为死循环并抛 `Error("life did not end")`。

- [ ] **Step 1: 写失败测试**

```js
const r = simulate(content, { lives: 200, seed: 3 });
assert.equal(r.lives, 200);
assert.deepEqual(simulate(content, { lives: 200, seed: 3 }), r);          // 确定性
assert.ok(r.turns.max <= 400 && r.turns.min >= 1);
assert.equal(Object.values(r.deaths).reduce((a, b) => a + b, 0), 200);
assert.ok(r.fallbackRate >= 0 && r.fallbackRate <= 1);
assert.ok(Array.isArray(r.neverSeen) && Array.isArray(r.unreachedOptions));
```

- [ ] **Step 2: 运行**，预期失败。
- [ ] **Step 3: 实现。**
- [ ] **Step 4: 运行** `npm test` 与 `npm run simulate -- 2000`。记下报告中的回合中位数与 `fallbackRate`，写进提交说明。占位内容不要求达到"一世约 40 回合"，那是正式内容阶段的调参目标。
- [ ] **Step 5: 提交** `feat: life simulator`

### Task 11: 界面

**Files:**
- Create: `index.html`, `css/style.css`, `src/ui/app.js`, `src/ui/screens.js`
- Test: `tests/e2e/smoke.mjs`

**Interfaces:**
- Consumes: `createGame`、`browserStorage`、`loadContent`、`LABELS`、`ATTR_NAMES`。
- Produces: 六屏，容器 `<main id="app" data-screen="title|setup|turn|ending|reincarnate|codex">`。可交互元素用 `data-action` 标识，供冒烟脚本定位：`new-life` `continue` `codex` `export` `import` `gender-m` `gender-f` `talent`（带 `data-id`）`attr-plus`/`attr-minus`（带 `data-attr`）`begin` `act`（带 `data-id`）`option`（带 `data-id`）`next` `to-reincarnate` `carry`（带 `data-id`，另有 `carry-none`）`back`。

开工前先执行 ui-consistency:finding-patterns：这是全新项目，结论会是"尚无既有页面"，由本任务确立约定并写入 `css/style.css` 顶部的自定义属性（字号、行高、间距阶梯、前景/背景/强调色，含 `prefers-color-scheme: dark`）。之后所有屏只用这些属性，不写散落的数值。

各屏内容：

- **标题**：游戏名；"开始新的一世"；有进行中存档时显示"继续这一世"；世数；图鉴；导出/导入存档。
- **开局**：选性别；10 个天赋卡（名称、稀有度、说明，负面天赋有区分）选满 3 个；五项属性加减，显示剩余点数；满足条件前"入世"不可点。
- **主回合**：顶部状态栏（第几世、姓名、年龄、境界、五项属性、寿元约余、灵石）；`action` 阶段显示行动列表；`event` 阶段显示正文与选项，选项后缀 `LABELS.risk`、`chanceLabel`、`LABELS.lore`；`result` 阶段显示结果文字与"继续"。布局按 spec 5.5 的示意。
- **结局**：结局名、正文、评语、一生回顾；"入轮回"。
- **轮回**：列出可继承项选一个，或"什么都不带"。确认后回标题。
- **图鉴**：已见事件数/总数、已得结局、已见人物与物品的名称与说明。

`app.js` 中 `readJson` 用 `fetch('content/' + path)` 实现；加载失败时在 `#app` 内显示一行"内容加载失败，请刷新重试"。每次引擎调用后整屏重渲染。

- [ ] **Step 1: 写冒烟脚本** `tests/e2e/smoke.mjs`：用 `python3 -m http.server` 在随机端口起服务，Playwright 以 390×844 视口打开；点 `new-life`，选性别，点前三个 `talent`，把 20 点分完，点 `begin`；循环"有 `act` 点第一个，有 `option` 点第一个，有 `next` 点它"直到 `data-screen="ending"`（上限 500 步，超出判失败）；点 `to-reincarnate`、`carry-none`；断言回到 `title` 且页面含"第 2 世"字样；全程收集 `pageerror` 与 `console.error`，有任何一条即失败。再做一次中途刷新：进入 `event` 后 `page.reload()`，断言仍在 `turn` 屏且选项文字与刷新前一致。成功时打印 `SMOKE OK` 并以 0 退出。
- [ ] **Step 2: 运行** `node tests/e2e/smoke.mjs`，预期失败（页面不存在）。
- [ ] **Step 3: 实现**四个文件。
- [ ] **Step 4: 运行** `node tests/e2e/smoke.mjs`，预期输出 `SMOKE OK`；再跑 `npm test`。
- [ ] **Step 5: 截图自查**：用 Playwright 在 390×844 下对六屏各截一张（`deviceScaleFactor: 1`），逐张看：无横向滚动、正文不溢出、按钮可点区域高度不小于 44px、深色模式下文字可读。有问题就修。然后执行 ui-consistency:verifying。
- [ ] **Step 6: 提交** `feat: text ui with six screens and e2e smoke`

### Task 12: 部署与说明

**Files:**
- Create: `.github/workflows/pages.yml`, `README.md`

**Interfaces:**
- Produces: 推送到 `main` 时，工作流先跑 `npm test` 与 `npm run validate`，再把仓库根目录（排除 `tests/`、`tools/`、`docs/`、`.claude/`）作为静态站点发布到 GitHub Pages。

- [ ] **Step 1: 写 `pages.yml`**：触发 `push` 到 `main` 与 `workflow_dispatch`；权限 `pages: write`、`id-token: write`、`contents: read`；用 `actions/setup-node`（Node 20）、`actions/configure-pages`、`actions/upload-pages-artifact`、`actions/deploy-pages`。
- [ ] **Step 2: 写 `README.md`**（中文，简短）：这是什么；本地怎么玩（`npm run serve` 后打开 `http://localhost:8080`）；怎么跑测试、校验、模拟；内容文件在哪、事件长什么样（指向本计划的"数据约定"）；上线需要仓库所有者在 Settings → Pages 把来源设为 GitHub Actions，并把分支合并到 `main`。
- [ ] **Step 3: 验证**：`npm test`、`npm run validate`、`node tests/e2e/smoke.mjs` 全部通过。
- [ ] **Step 4: 提交** `chore: pages deploy workflow and readme`
