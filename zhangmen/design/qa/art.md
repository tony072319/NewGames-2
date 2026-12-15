# 掌门 画面与界面检查（手机 390x844 / 360x740 / 430x932）

玩了约 11 年（三种尺寸共约 600 张帖）、闭关出关、渡劫三道、账本、门史、执事、名册。没有横向滚动，没有报错，音乐钮「乐」没压到任何东西。
截图目录：/tmp/claude-0/s/665933178020/scratchpad/qa/art/

严重程度 | 位置 | 问题 | 截图
看不懂 | 所有要事/庶务帖（390x844、360x740 最明显） | 帖子正文被截断：卡片高度被压扁、溢出部分被藏掉，文字断在半句，选项直接盖在字上。实测 30 张里 30 张都被截，390 最多少 184px，360 最多少 283px，430x932 只差约 24px。第一张「老掌门」要事就读不完 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m360-02-card.png ；/tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-02-card.png ；对照正常的 /tmp/claude-0/s/665933178020/scratchpad/qa/art/m430-02-card.png
看不懂 | 庶务 山门/外门/内门类（art.js 的「门」规则） | 「营造|修|盖|墙|阶|路|门」里的单字「门」把 224 张帖（含所有「山门」来人、阿蘅说偏心、蛇咬、猎户、孤儿、剃头匠）都配成营造图：丹房泥炉、山门施工。例：阿蘅说你偏心配了茅草丹炉 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-04-chore.png
看不懂 | blood_deep（醒来手上全是血） | 配了 build-1「丹房一」，恐怖场景配了丹炉；blood_book（《血河经》）配 growth-2「立院」，该用 dream-46 血色那类 | 静态检查，无截图
看不懂 | bandit（山匪劫马车） | 字里有「劫」被认成渡劫，配 trial-3 天雷 | 静态检查
看不懂 | n5_dissister（外门姐姐出嫁预支月例） | 配 heng_wed「山下提亲」，那是阿蘅的专属提亲画，认错人 | 静态检查
看不懂 | 渡劫第三劫外魔（村民抄着锄头往山上冲救火） | 画是红衣武士披甲围山门，与「村里人」不符；jie_enemy 等专画也没用上 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-r06-trial3.png
小毛病 | 渡劫所有帖（cardArt 里 trial 分支排在 OWN 前） | jie_heart、jie_heart2、jie_thunder、jie_thunder2、jie_enemy 这些专门画（师父入梦、血色幻境、雷落老松、乌云压顶）永远用不上，全被 realm-2/3、trial-4 顶替；jie_heart2 的文字是「弟子倒在血泊里」，画却是通用心魔镜 | 静态检查
小毛病 | 「钱」字规则 | 帖子说话人是「钱伯」就命中「钱」，57 张全配灵石/算盘图（与内容无关的钱伯帖也是）；「账」36 张、「面」「米」也有类似误中 | 静态检查
小毛病 | 季节：要事 drought/harvest/peach/rain/shen_return/shen_travel/lamp3 | 要事没有季节限制，任何季都可能抽到：春天配「秋收」画、夏天出雪夜归来（shen_return、shen_travel、lamp3 画有雪，不在冬天就违和）、冬天配桃花。WINTER 集合只对「其余帖」生效，OWN 专画不受管 | 静态检查
小毛病 | 季节：庶务 | 夏雨图 season-2 被「雨」规则配给非夏季的帖（n12_fn_register 春/秋/冬、n6_rockfall 秋、mo_snow_shed 冬「大雪压塌」配夏雨）；town-1 灵田秋熟配给春 mo_plough、夏 well(天旱)、冬 n2_refugees/n9_beggarking；harvest 配春 mo_seed、冬 n14_vassal_tribute；wild-15 荷塘配春秋冬的 n3_nofish；drought 图配冬 n6_frozenditch（「冻住」） | 静态检查（共约 53 处）
小毛病 | GENERIC 兜底池 | 含 season-1(春晓)、season-3(秋照)，不分季节都会出现 | 静态检查
小毛病 | 营造类庶务（有 bld/lv 的） | choreArt 的「按建筑层数选 build-1..12」分支写错（bld 是对象，不是字符串），单测会得到 art/NaN.webp；游戏里这些帖被引擎复制时没带 bld，实际走关键词，所以不坏，但按层数配图的设计没生效：「山门匾额」配了丹房一、「丹房炸炉」碰巧对 | 静态检查
小毛病 | 要事 开年议、葛老丹房、货郎旧功法等 | 字里提到「丹房」就配 story-6 炼丹；story-6 在 157 张里出现 14 次，开年议（执事算账）、樟木柜、货郎卖功法都配炼丹图；连续两张同图 157 张里只有 2 次，不严重 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-40-card.png
小毛病 | 要事 老掌门坐化（390 宽） | 钱伯「悲」立绘叠在 story-1 双人图上，脸看着是笑的，与「坐化」语气不合；阿蘅「练不好第三式脸涨红」配笑脸立绘 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-02-card.png ；/tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-10-card.png
小毛病 | 出关页 | 最后一行灰色小字（道心够了 · 带着破境丹…）灰在纸上看不清 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-r01-out.png
小毛病 | 渡劫结果页 | 红色批语压在灰绿底上对比弱；右上「前情」几乎看不见 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-r03-trialres1.png
小毛病 | 庶务卡顶部「冬·营造」标签 | 带「意外：上季压下的，拖入…」红字，红字压在顶栏山水画上，几乎看不清 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-38-chore.png
小毛病 | 顶栏小链接 | 点击区太小：「门史›」31x26、「前情↺」49x20、「执事钱伯·生手」89x26、「弟子名册›」55x26、「换执事›」63x27（手指建议至少 40px 高）。执事一行在有门风后会换行，名册单独一行 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m390-15-card.png
小毛病 | 360 宽 | 顶栏「第一代掌门 · 在位…」被截断；底部「选一句批语」被挤成竖排三行 | /tmp/claude-0/s/665933178020/scratchpad/qa/art/m360-02-card.png
无问题 | 换执事、弟子名册、门史、账本、冬季总结、渡劫一/二/三劫 | 版面正常，标题无重影（过渡动画中会半透明，非 bug）；账本季节图对（春春夏夏秋秋冬冬） | /tmp/claude-0/s/665933178020/scratchpad/qa/art/sheet-steward.png ；/tmp/claude-0/s/665933178020/scratchpad/qa/art/sheet-roster.png
