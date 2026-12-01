# 《凡骨》

纯文字修仙"人生重开"游戏。开始任何工作前，先读 `docs/HANDOFF.md`：项目现状、作者的偏好和提过的意见、技术结构、内容写作流程、已知问题都在里面。

**工作流程按"4+1 岗位"走，先用 `fangu-studio` 技能**（调度手册）。各岗位手册：编剧 `fangu-writer`、画师 `fangu-art`、配乐 `fangu-music`、工程 `fangu-engineer`、测试员 `fangu-playtest`。

开工第一件事：读本文件、`docs/HANDOFF.md` 和 `git log --oneline -5`，用三句话复述现在的架构、红线和今天的任务，再动手。

要点：

- 作者用中文交流。给作者看的文档一律给 PDF，不要给 Markdown。（测试员的 HTML 报告例外，那是给作者勾选用的网页。）
- 美术：作者已同意"文字也要美观、可以试着加美术"，优先用代码画的装饰，少量 AI 图要作者逐张拍板；不要让美术卡住进度。
- 一局 10–15 分钟：小事自动、要事停下。新内容不能把一局拉长。
- 写或改事件前必读 `docs/setting/authoring-guide.md` 和 `docs/setting/setting-bible.md`。
- 改完跑 `npm run check`（单测、校验、模拟、浏览器冒烟）；内容或玩法改动大时再跑 `npm run playtest` 出测试员报告。
- 发版前 `npm run bump -- "一句话说明"`；只 `git add` 本次改动的文件，不要 `git add -A`。
- 同时派出的助手不要超过三个，否则会耗光作者的用量额度；一个文件同一时间只归一个助手。
- 开发分支是 `claude/wonderful-cerf-w5f9lk`；改动后要重新发布试玩页面才会生效。
