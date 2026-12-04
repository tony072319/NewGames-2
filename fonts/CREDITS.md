# 字体来源

## fangu-brush.woff2（标题书法字）

- 字体：**Ma Shan Zheng（马善政毛笔楷书）** Regular
- 作者：The Ma Shan Zheng Project Authors（https://github.com/googlefonts/mashanzheng）
- 取自：Google Fonts 仓库 `google/fonts` 的 `ofl/mashanzheng/MaShanZheng-Regular.ttf`
- 授权：**SIL Open Font License 1.1**（全文见同目录 `OFL.txt`）。允许免费使用、嵌入、随游戏分发（含商用）；修改版不得使用原字体的保留名称，不得单独出售字体本身。
- 改动：只做了子集化（保留游戏大标题里用到的一百来个字），转成 WOFF2。为避免与原字体名混淆，CSS 里以 `Fangu Brush` 的名字引用。
- 用途：只用于大标题（游戏名、页面标题、章名、境界名、结局名）；正文字体不变。
- 重新生成：`python3 fonts/subset.py MaShanZheng-Regular.ttf`（需要 `pip install fonttools brotli`）。章名、境界名、结局名改了以后要重跑，否则新字会退回普通标题字体。
