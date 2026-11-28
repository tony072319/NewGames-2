# 事件写作规范（给写内容的人/助手）

写之前必须先读：

1. `docs/setting/setting-bible.md`：世界、人物、年表、四条秘密线、**文风规则与样例**。一切以它为准。
2. `docs/superpowers/plans/2026-11-28-engine-ui-tools.md` 的"数据约定（所有任务共用）"一节：条件、效果、判定、事件的 JSON 写法。
3. `content/events/mortal.json`、`content/events/qi.json`、`content/events/system.json`：已通过校验的范例，照它们的结构和腔调写。
4. `content/npcs.json`、`content/items.json`：只能引用这里已有的人物 id 和物品 id，**不得新增**。
5. `docs/setting/registry.json`：跨批次共用的见闻（lore）和标记（flag）键名。

## 数据约定的补充（计划文档之后新增的）

- `chronicle` 事件现在会检查 `stage` 和 `when`，同一年可以写多个变体（凡人版、外门弟子版……）。年表事件只在 `year` 到 `until` 之间触发，`until` 缺省为 `year + 10`。
- 突破成功（`{"realm":"up"}`）寿元是累加的，不用管。
- 行动 id 只有四个可用于 `actions` 字段：`cultivate`（闭门修炼）、`venture`（外出历练）、`socialize`（结交同道）、`work`（经营营生）。不写 `actions` 表示任何行动都可能遇到。
- 属性键：`gengu` 根骨、`wuxing` 悟性、`xinxing` 心性、`qiyun` 气运、`jiashi` 家世。开局每项 0–10，多数 2–6。
- 境界 id：`mortal` `qi` `foundation` `core`。玩家实际上限是 `core`（金丹）。
- 世界年份 = 1000 +（年龄 − 12）。条件里用 `{"stat":"year","gte":1015}`。

## 硬性规则（校验器会查）

- 事件正文 60–220 字；选项文字 ≤ 20 字；每个结果 40–160 字。`chronicle` 与 `breakthrough` 的正文和结果可到 400 字。`loreText` 每条 ≤ 60 字。
- 每个事件 2–4 个选项。选项 id 在事件内唯一。
- 带 `check` 的选项必须有 `success` 和 `fail`；`crit`（大成功）和 `fumble`（大失败）可选。
- 用词只能用设定集第九节的规范写法。
- 条件里读到的 flag / lore，必须有某个效果写入它。跨批次共用的只能用 `registry.json` 里的键；本批次私有的键必须带本批次前缀，且**在本批次内既写又读**。
- `chain` 事件必须有某个结果用 `{"queue":"事件id","after":N}` 引出它。

## 写作要求

- **数值要克制。** 属性一次 ±1；灵石凡人阶段 ±1 到 ±6，炼气 ±2 到 ±15；修为（cultivation）一次 +5 到 +60；寿元惩罚 −2 到 −15；关系 ±5 到 ±20。凡人到炼气需要修为 100，炼气到筑基 200，筑基到金丹 400。
- **判定：** `base` 一般 10–35（属性每点再加 5）。用 `bonus` 奖励前置准备：持有某物、某关系够高、某见闻。
- **死亡要有预兆。** 只把 `die` 放在 `fumble` 里，或放在文字上明显在玩命的选项里。死因 id 用：`slain`（被杀）、`murdered`（被害）、`demon`（妖兽）、`breakthrough`（冲关）、`starved`（饥馑）、`illness`（伤病）、`sect_fall`（死于灭门夜）、`sacrifice`（舍身）。
- **〔前世〕选项是本作的核心爽点。** 每批至少三分之一的事件要么写入一条见闻，要么有一个 `"lore": true` 且带 `when: {"lore": ...}` 的选项，要么有 `loreText`。前世选项要给得起回报：避祸、截胡、报仇、救人。
- **回报落在关系上。** 多用 `{"rel": npcId, "add": N}`，并用 `{"rel": npcId, "gte": N}` 作为后续选项或事件的条件。第一次写到某人物时加 `{"codex":"npcs","id": npcId}`；给出物品时加 `{"codex":"items","id": itemId}`。
- **留钩子，接钩子。** 结果文字留下一个未了之事，并尽量用 `queue` 的后续事件或标记兑现。每批至少写 3 条两到三步的小故事链。
- **重复性。** 日常小事用 `"limit":"repeat"`；有名有姓的剧情默认每世一次；真正一次性的揭示用 `"limit":"ever"`（慎用，前世选项不要用它）。
- **标签。** 带来明显好处的事件加 `"tags":["机缘"]`；足以改变一世走向的加 `"tags":["大机缘"]`（每批 1–3 个）。
- **性别。** 称呼用 `{g:师弟|师妹}`、`{g:小兄弟|小姑娘}` 这类占位；主角名用 `{名}`。情缘不限定性别搭配。
- **不许写：** 设定集 8.2 列的禁用写法；现代词；解释寓意；与年表、人物盘算相矛盾的情节；设定集里没有的宗门、地名、境界。

## 交付

- 只写分配给你的那一个文件，内容是一个 JSON 数组。不要改 `content/index.json`，不要改别的文件。
- 事件 id 必须带分配给你的前缀。
- 写完运行（把文件名换成你的）：

```bash
node tools/check-batch.js content/events/你的文件.json
```

- 有 ERROR 就改到 0 为止。`duplicate` 警告说明两个事件正文太像，也要改。
- 最后报告：事件数、总字数、写入了哪些 registry 里的见闻和标记、哪些年表事件、有哪些你觉得设定集没覆盖而自己做了决定的地方。
