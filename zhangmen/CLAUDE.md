# 《掌门》工作方式（作者 2026-12-15 定）

新会话先读 `HANDOFF.md`（现状、作者偏好、规则和数、检查和更新试玩页的步骤、已知问题）。

从现在起按部门分 agent 干活，我（主会话）当总控：分活、合并、把关、提交、发布。
角色定义在 `.claude/agents/`，用 Agent 工具按名字派（subagent_type）。部门说明见 `design/TEAM.md`。

| 部门 | 人数 | 角色（subagent_type × 个数） |
|---|---|---|
| 游戏设计 | 4 | design-numbers、design-systems、design-ux、design-pacing（节奏与新手引导） |
| 剧情 | 11 | story-lead ×1、story-lore ×1（设定总表）、story-writer ×9（人物线3、要事和故事链2、庶务2、换代结局门史1、润色1） |
| 美术与音频 | 4 | art-director、art-prompts、art-fit、art-audio |
| 技术 | 2 | tech-engine（修 bug、旧存档兼容）、tech-tools（检查工具、模拟器） |
| 测试 | 11 | qa-numbers ×2、qa-story ×4、qa-art ×1、qa-playtest ×2、qa-regress ×1、qa-triage ×1（问题汇总分派） |

规则：
- 作者 2026-12-15 放宽了人数：**同时最多 10 个 agent**，一次可以把一个部门整个派出去。额度紧时自己收一点。
- 每轮流程：设计定规则 → 剧情、美术照做 → 测试查 → 总控合并、提交、发布试玩页。
- 同一个文件同一时间只派给一个 agent。
- 本环境不能出图：美术部写提示词，图由作者用 ChatGPT 生成后交回。
- 给作者的文档用 PDF，回复要短、说重点。
- 每轮结束跑 check.mjs、links.mjs、tools/freecheck.mjs、tools/numcheck.mjs、smoke.mjs，再发布（slug 2e3b682a-e689-4c1c-8873-9609fbab2f69）。
- 试玩页一个版本最多 512 个文件。发布前把 zhangmen 复制到临时目录，在那里跑 `node tools/pack.mjs <目录>`（图鉴小图、图标、音效合成 pk/ 下几个包），在那个目录跑 smoke，再按目录里的 publish.json 上传、删掉线上多余的文件。仓库里不要跑 pack。
