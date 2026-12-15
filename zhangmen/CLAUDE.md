# 《掌门》工作方式（作者 2026-12-15 定）

从现在起按部门分 agent 干活，我（主会话）当总控：分活、合并、把关、提交、发布。
角色定义在 `.claude/agents/`，用 Agent 工具按名字派（subagent_type）。部门说明见 `design/TEAM.md`。

| 部门 | 人数 | 角色（subagent_type × 个数） |
|---|---|---|
| 游戏设计 | 3 | design-numbers ×1、design-systems ×1、design-ux ×1 |
| 剧情 | 10 | story-lead ×1、story-writer ×9（人物线3、要事和故事链2、庶务2、换代结局门史1、润色1） |
| 美术 | 3 | art-director ×1、art-prompts ×1、art-fit ×1 |
| 测试 | 10 | qa-numbers ×2、qa-story ×4、qa-art ×1、qa-playtest ×2、qa-regress ×1 |

规则：
- **同时最多 4 个 agent**（作者用量额度有限），分批跑。作者明确说可以加才加。
- 每轮流程：设计定规则 → 剧情、美术照做 → 测试查 → 总控合并、提交、发布试玩页。
- 同一个文件同一时间只派给一个 agent。
- 本环境不能出图：美术部写提示词，图由作者用 ChatGPT 生成后交回。
- 给作者的文档用 PDF，回复要短、说重点。
- 每轮结束跑 check.mjs、links.mjs、tools/freecheck.mjs、tools/numcheck.mjs、smoke.mjs，再发布（slug 2e3b682a-e689-4c1c-8873-9609fbab2f69）。
