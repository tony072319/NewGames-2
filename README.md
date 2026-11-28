# 凡骨

一个纯文字的修仙人生重开游戏。一局是一辈子：抽天赋、分属性，一回合一回合做选择，死后带一样东西轮回，前世的见闻永远记得。

没有美术，没有联网，没有运行时 AI。所有文字都预先写好放在 `content/` 里。

目前内容是**占位**的（十几个事件），用来验证流程；正式的设定集和事件另行创作。

## 本地运行

需要 Node 20 以上和 Python 3（只用来起一个静态文件服务）。没有任何 npm 依赖。

```bash
npm run serve
```

然后用浏览器打开 `http://localhost:8080`。

## 检查

```bash
npm test
```

```bash
npm run validate
```

```bash
npm run simulate -- 2000
```

```bash
node tests/e2e/smoke.mjs
```

- `npm test`：引擎与工具的单元测试。
- `npm run validate`：检查内容文件的结构、引用、字数、用词写法、永远触发不了的内容。有错误时退出码为 1。
- `npm run simulate -- <世数>`：程序自动随机玩很多世，报告每世回合数、死在哪个境界、各种死因、从未出现的事件和选项。
- `node tests/e2e/smoke.mjs`：在手机尺寸的浏览器里完整玩一世（需要 Playwright）。

## 目录

| 位置 | 内容 |
|---|---|
| `src/engine/` | 规则与状态。不含剧情文字，不碰浏览器接口 |
| `src/platform/` | 存档与内容加载的可替换接口 |
| `src/ui/` | 六个屏幕的渲染 |
| `content/` | 全部剧情与数据（JSON） |
| `tools/` | 校验器与模拟器 |
| `docs/superpowers/specs/` | 设计文档 |
| `docs/superpowers/plans/` | 开发计划，其中"数据约定"一节说明了事件、条件、效果的写法 |

## 上线

`.github/workflows/pages.yml` 会在推送到 `main` 时跑测试和校验，然后把游戏发布到 GitHub Pages。需要仓库所有者做两件事：

1. 在 GitHub 仓库的 Settings → Pages 里，把 Source 设为 **GitHub Actions**。
2. 把开发分支合并到 `main`。
