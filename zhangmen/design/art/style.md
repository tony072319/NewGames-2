# 《掌门》画风说明与出图提示词模板

（美术总监，2026-12-17。依据：art/ 现有图 + art/scroll 36 幅新画，逐幅看过。）

## 一、结论：现在其实有两种画风，要认清

| 类别 | 例子 | 特点 |
|---|---|---|
| A 淡彩工笔（亮） | cast-*、season-*、hall-*、town-*、end-*、base-*、build-*、dao-*、ui-* | 白底或浅底，水墨勾线加淡彩，留白多，颜色轻，像插画册。人物是半身立绘（约 360x350，去底） |
| B 暗调厚涂（沉） | story-*、lamp、rain、market、fox、trial-*、legacy-*、jie_*、world-* | 横幅，约 755x330，光源明确（灯、烛、雷、夕阳），背景有青山古殿，画面满，质感粗 |
| 新增 36 幅 | art/scroll/*.webp，757x330 | 属于 B 类，同尺寸同气质。与旧 B 类基本一个味道，差别见下 |

新画与旧 B 类相比：
- 相同：纸纹颗粒感、补丁破衣、青灰+赭褐+朱红点缀、远景青山松殿、横幅构图。
- 不同（出戏风险）：①脸更写实、更"照片"，特写（常顺、纪长川、滕七）毛孔皱纹过重，像 AI 写实人像，不像插画；②少数画面饱和、对比偏高（战火、红枫、夕阳橙）；③个别人物衣料太精细、金属太亮。整体仍可用，不用整套重画。
- 准则：宁可"像画"，不要"像照片"。遇到脸太真，改提示词加"插画质感、略简化面部、不要摄影感"。

## 二、色板（与 style.css 一致）

- 纸：#efe6cf（边 #d9ccad）；墨：#2a241f；淡墨 #6b5f52
- 朱砂（只作点睛）：#c23d29，暗朱 #6e2a20
- 山水青灰：#2c4a50、#233c42、#9fb0ab（远山雾色）
- 点缀金：#e2bd6a；月白 #f1e3b8
- 衣料：青灰蓝、灰褐、旧麻色、苔绿；酒红（谢孤）、松绿（松月）、粉褐（阿蘅）。
- 比例：灰青褐占八成，朱红金黄合计不超过一成。画面里朱红最好只有一两处（红绳、印、旗、红叶）。

## 三、构图与材质

- 横幅 757x330（约 2.3:1）：人物占画面 1/3 到 1/2，一侧留出青山古殿或窗景，透出"青崖"感；灯、烛、夕阳、闪电任选一处主光源。
- 立绘（半身、去底）：360x350 左右，白底，头顶留一点空，人物略侧身望向画外，带一件标志物。
- 竖幅（季节、厅堂、小镇）：504x760，淡彩，远山、近松、一处建筑，大片留白雾气。
- 材质：整体叠一层米色宣纸颗粒；衣服要有补丁、毛边、磨损（青崖是穷门派，起家靠"补丁"，不要锦衣华服，掌门也不例外，只有外派人物才可华丽）。
- 不要：字（画面里的汉字很容易写错，除药材行、牌位这类旧图已有的以外一律不要）、现代物、霓虹光、西式五官、3D 游戏感、过度美颜。

## 四、主要人物外貌（以现有图为准，出图必须带上这几个标记）

- 沈砚：掌门。方脸、短须、剑眉，发髻插一根木簪，青灰蓝粗布袍，绳结+葫芦挂在腰侧。神情沉稳略带疲惫。（cast-shen）
- 阿蘅：圆脸爱笑，双丫髻缀黄色小花，红发带，粉褐色打补丁的衣裳，常端着一盘糕点。（cast-heng）
- 陆青：年轻剑修，高马尾，红头巾，背剑，抱臂，深蓝灰袍，神情傲。（cast-lu、p11_wpu_lu）
- 小满：少年，乱发配绿头巾，背竹篓，篓里有卷轴和红果枝，浅绿补丁衣，手搭额远望。（cast-man）
- 谢孤：披散长发（微卷），清瘦俊脸，酒红宽袍，袖口暗金松纹，姿态慵懒托腮。（cast-xie、p8_first_xie_took）
- 松月：盘发，插松枝松果发簪，翠珠耳坠，松绿底暗金松纹长袍，抱竹简。（cast-song、p8_first_song_qs）
- 钱伯：白发白须老人，发髻散，笑眼，蓝灰补丁袍，摸胡须。（cast-qian）
- 周先生：蓝布方巾，圆框眼镜，山羊胡，拿算盘。（cast-zhou）
- 狐女：白衣，狐耳，红唇，红叶背景，神情傲慢。（fox、p8_fox_leaf）
- 新画里的长线人物（保持各自标记）：滕七（壮实黑汉，断碾杆、草茎）；常顺（瘦，铜钥匙串、"卷好的铺盖"）；纪长川（蓝灰旧袍、铜钱、后来独臂）；闻九（满头草屑、绿旧袍、葫芦、竹签）。

## 五、出图提示词模板（给 ChatGPT）

先在对话开头发一句"风格锁定"，之后每张图只换【】里的内容。把任一张同类旧图当参考图一起上传效果最稳（横幅传 art/scroll/lg_teng1.webp 或 art/story-1.webp，立绘传 art/cast-shen.webp，竖幅传 art/season-1.webp）。

### 中文（横幅剧情画）

> 请参照我上传的参考图的画风。国风修仙题材插画，工笔淡彩加厚涂质感，宣纸颗粒纹理，色调以青灰、赭褐、旧麻色为主，仅一两处朱红点缀（红绳/旗/印/红叶）。横幅构图，宽高比约 2.3:1（757x330）。场景：【地点与光源，如：山门石阶，夕阳】。人物：【谁、年龄、动作、表情，带上标志物】。穿打补丁、磨毛边的粗布旧衣。远景有青山、松树、古殿，淡雾。人物面部画成插画质感，略简化，不要照片感、不要皮肤毛孔特写。画面中不要出现任何文字，不要现代物，不要西式五官，不要 3D 感。

### 中文（半身立绘）

> 参照参考图的画风。国风水墨淡彩半身人物立绘，白色纯底，无背景，人物略侧身望向画外，带标志物【】，宣纸颗粒，粗布补丁衣，灰青赭褐为主，只一处朱红点缀。画幅约 360x350。无文字。

### 中文（竖幅季节/场景）

> 参照参考图的画风。国风淡彩山水，竖幅 504x760，远山雾色，近处松树与【建筑】，留白多，季节【春/夏/秋/冬】的色调，无人或人物很小，无文字。

### English (horizontal story scene)

> Match the style of my reference image. Chinese xianxia illustration, gongbi light-wash plus painterly texture, visible rice-paper grain, palette of slate blue-grey, ochre-brown and hemp beige, with only one or two small accents of vermilion red (red cord, banner, seal, maple leaf). Wide banner, aspect ratio about 2.3:1 (757x330). Scene: [place and light source]. Character: [who, age, action, expression, signature item]. Patched, frayed coarse-cloth clothing. Distant green mountains, pines, old pavilions in light mist. Faces should look illustrated and slightly simplified, not photographic, no close-up skin pores. No text or calligraphy anywhere, no modern objects, no Western facial features, no 3D-render look.

### English (half-body portrait)

> Match the reference. Ink-and-light-wash Chinese half-body character portrait on a plain white background, body slightly turned, looking off-frame, holding [signature item], rice-paper grain, patched coarse clothes, slate and ochre palette with one vermilion accent. About 360x350. No text.

### 尺寸与输出

- ChatGPT 出图尺寸有限：横幅请要 "landscape"，出来后让作者用任意工具裁成 757x330（约 2.3:1）；立绘裁 360x350，去底（白底可由我们脚本处理）；竖幅裁 504x760。
- 保存为 webp（质量 80 左右），横幅控制在 150KB 内，立绘 80KB 内。文件名按 art/scroll/<事件卡id>.webp。
- 一次只出一张，别让 ChatGPT 一次出多格，否则风格会漂。

## 六、"对味 / 出戏"自检（交图时对照）

对味：灰青褐为主、一点朱红；有补丁毛边；远景有青山古殿；脸是画出来的；光源明确；构图人物不顶满画面。
出戏：脸像照片、满屏高饱和、金属和衣料过亮、人物华丽、画里有字、红色超过一成、风格偏日漫或西式奇幻、背景空白无山无殿（立绘除外）。

## 七、art/svg 新纹饰建议用在哪

（均 4KB 以内，纸色 #efe6cf 上用；不依赖外部图。尚未接入任何页面，需要别人接。）

- seal-qingya.svg 朱印"青崖掌门"（右列"青崖"、左列"掌门"）：用在存档/传位/结局页角落、卷轴画册（青崖画录）卷首、渡劫成功或换代的盖章动效。注意印字用系统宋体渲染，若在手机上字体不一致，可改成 art/ui-1 那种纯色块。
- divider-cloud.svg：章节标题下、要事结算与换代页的分隔，正式场合用；divider-brush.svg：日常小事与列表之间的轻分隔。
- corner-scroll.svg 卷轴边角：放在展画、画录大图的四角（旋转 90/180/270 度共用一份），也可作弹窗外框装饰。
- sky-jing/ju/hou/xi.svg 天时四图标（天净=晴日、云聚=云、雷厚=乌云+红闪电、雷稀=虚线云+小闪电）：放在顶部状态栏或石室墙上的天时提示旁，每个图标 64x64，可缩到 24px；按 SKY 的 id（jing/ju/hou/xi）对应。雷厚用了朱红闪电，可在 UI 里自行染色提醒"这年劫重"。
