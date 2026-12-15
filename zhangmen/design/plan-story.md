# 本轮剧情任务单（剧情主编，草案，待作者点头）

本轮目标：
- B：人物记得你怎么对他，前面埋的事后面有下文。
- A：没有永远对的选项，好心也要付账。

依据：`design/bugs.md`，`design/qa/story-1~4.md`，两份试玩报告，`WRITING.md`，`design/choice-cost.md`。
回响的字段名以系统策划的 `design/plan-systems.md` 定稿为准。本单先这样占位：
- 要事：用现成的 `seed`（埋）和 `echo: {flag, min, max}`（还）。
- 庶务：用系统新加的同名字段，选项上写 `seed`，帖子上写 `echo`/`req`。
- “人情账”：如果定稿，每条回响另标欠谁、还谁，用 `欠:刘婶+1` 这种写法。定稿后由主编统一换成正式字段名。

---

## 〇、总规矩（每个写手动笔前读）

### 1. 文件归属：一个文件只归一个人

- 旧的 `more/*.json`、`after/*.json`、`cards.js` 正文**只归润色（W9）**。
- 别的写手改旧卡，一律写进自己的补丁文件，不碰原文件：
  - `after/zz-wN.json`：改批语。可以给 left/right/m0/m1 补 `set`/`seed`/`unset`，改 `after` 和 `label`；改卡本身（text、req、once、perReign）用 `_card`。
  - `remap/zz-wN.json`：改数值。凡是在 remap 里有记录的卡，改 fx 只能写在这里，写在 after 里会被盖掉。
  - `more/pN.json`：写新卡，卡 id 以 `pN_` 开头。
- 补丁文件按文件名排序最后合并，所以写手的补丁会盖过 W9 对同一处的润色。W9 跳过第二节表里列出的卡就行。
- `_card.req` 是**整个替换**：要先抄下原来的 req，再往里加。
- 庶务的 JS 文件按下表整份归一个人：

| 写手 | 归他的庶务文件 |
|---|---|
| W6 庶务甲 | chores.js、chores-build.js、chores-due.js、chores-more.js、chores-n1.js 到 chores-n5.js |
| W7 庶务乙 | chores-n6.js 到 chores-n12.js |
| W8 换代 | chores-n13.js、chores-n14.js |

- 数值组要改这些庶务文件里的 fx（bugs #8、#9、#10），请开单交给归属写手，或者等写手交稿后再改，不要两边同时动。

### 2. 好心要付账（目标 A）

- 不是“好心没好报”，是好心要花钱、要背后果。
- 下面点名的“永远赢”的仁厚选项，每个至少做一样：
  1. 当场加一点真实代价（钱、人、修为），写进 remap；
  2. 埋一笔 `seed`，几年后回来讨账：开了先例，后面排队来求；被人利用；养出的人反咬一口；欠的人情被讨。
- 冷硬的选项不能只是纯亏。省下的钱可以后来救急；被拒的人可以发奋回来；立下的威可以挡住一次上门找事。
- 本轮新写的回响，按选的是好心的那一边算，大致这样分：
  - 四成回甜；
  - 三成回苦；
  - 三成又甜又苦（人回来了，可带着麻烦）。
- 回苦的那一张也要有人味，不写成惩罚：人还是那个人，只是日子把他磨成了这样。

### 3. 第三、四句（m0/m1）补记号（bugs #13，共 141 张）

- left/right 设了记号的卡，m0/m1 要么接上同一个记号，要么自己 `seed` 一笔并写回响。
- 文字暗示“事情有了结果”的，一定要接上。
- 下面每个写手的“m0/m1 补记号”名单，是这 141 张按人物线分下去的。

### 4. 文笔

- 照 WRITING.md：短句，白描，有具体的人和东西，不说教。
- 不写“仿佛”“不禁”“似乎”“心中一凛”。
- 第四节的套话，每人在自己写的新文字里都要避开。
- 数字和 fx 要对上：灵石数 = l×10；人数 = p。文字里有人来、有人走，p 就要写。

---

## 一、设定冲突：决定表

“拍板”一栏：★ 表示要作者决定；其余由主编直接定，作者不反对就照办。

| # | 冲突 | 可选做法 | 主编推荐的正史 | 谁改 | 拍板 |
|---|---|---|---|---|---|
| 1 | 钱伯的结局两条路打架：st_qian_5 告老，周账房接账；s1_qian_dead 去世，钱禄接账，可两张都会出 | 甲：只有去世这一条<br>乙：只有告老这一条<br>丙：两条路互斥，看玩家选择 | **丙**。st_qian_5 告老就设 `c_qian_retired`，执事换周账房，s1_qian_dead 加 `not` 挡住，钱禄不出场。没告老的，第三任以后照旧去世，钱禄接手。告老那一路再写一张“钱伯在老家过世，捎回一把算盘” | W1 | ★ |
| 2 | 名字换成钱禄以后，钱禄嘴里冒出“老朽”（9 张：n3_orphan、n3_iou、r1_sz_letter、r1_mg_kin、s2_xie_first、xa_pre_affairs、xa_r1_years、xc_zai3、w1_mijing2a） | 甲：程序换名时连“老朽”一起换<br>乙：改卡 | **乙**。讲钱伯老了、讲旧事的卡加 `not:["c_qian_dead"]`；只是在报账的卡，把“老朽”改成“我”。另请技术核对：钱伯告老、周账房接手以后，换名逻辑会不会误换 | W1 | |
| 3 | 刘婶的儿子：学徒（n1_wages）、边关当兵（n8_liu_son）、挂彩（n11_liu_back） | 甲：三选一，其余删<br>乙：按时间串成一个人 | **乙**。镇上当学徒，学不成投了军，在边关挂彩，最后有个结果（见回响 H3）。n7_cookboss 里提他的那句跟着对 | W6（n1）、W7（n7、n8、n11） | ★ |
| 4 | 青松观观主是死是活：s2_qs4、f1_song_hurt、n12_fj_buydebt 说死了；ny_g_pact、w1_lingmai*、d2_s_song_father、d3_down_birthday、d3_road_qingsong、n12 好几张说活着 | 甲：一直活着<br>乙：只在青松观那条线里死 | **乙**。只有 qs 链走到他死，才设 `c_qs_dead`。说活着的卡加 `not`，说死了的卡加 `has`。n12_fj_buydebt 改成“老道病得下不了床”，不写死。qs4 选“献山”的，设 `c_qs_ty`，之后青松观写成“天衍宗的青松观” | W1（要事）、W7（n12） | ★ |
| 5 | 师父是谁：n13_old_master 写他炼气九层，卡了一辈子，第七代掌门，坟是老耿重砌的；n14_teacher_stele 写他筑基，教了九年，碑被雨蚀平了 | 甲：二选一<br>乙：“师父”就是前任掌门，不写境界和年数 | **乙**。第一代的师父是“老掌门”，定为炼气九层，卡了一辈子，跟开局那张“坐化”对得上。第二代起，“师父”就是上一任玩家，庶务里不写他的境界、年数、碑上的细节 | W8 | ★ |
| 6 | 历代掌门坟前是碑还是木牌：n4c_mason 写木牌；mo_tomb_sweep、n5_quarry 写碑 | 碑 / 木牌 | **碑**，旧碑歪了，字也蚀了。n4c_mason 改成“扶碑、重刻字” | W6 | ★ |
| 7 | n13/n14 把“你”的出身写死（讨过粥、挑过水、刘婶比你小五岁），见 n13_old_master、n13_white_hair、n13_old_friend、n14_peer_obit、n14_village_kin、n14_last_nickname、n14_parents_grave、n14_teacher_stele | 甲：按传人写多个版本<br>乙：改成老掌门或前任的旧事，人找上门来<br>丙：删掉出身细节，写成中性 | **乙为主、丙兜底**。“老陈和老掌门当年一起挑水”，他来找的是青崖，不是你。“刘婶比你小五岁”这种直接删 | W8 | ★ |
| 8 | 币种：“两 / 银子 / 碎银 / 一钱”和灵石混着用（要事里“银子”60 处，庶务 32 处） | 甲：全改成灵石<br>乙：定一个换算 | **甲**。凡是进青崖账的，一律写灵石（= l×10）。凡人之间的零钱写“文、铜钱”，不进账，也不配 fx。“五十两”“一千两”这种数目全换成灵石 | W9（要事）、W6、W7、W8（各自的庶务） | ★ |
| 9 | 青崖的年头：祖师“坐了六百年”（xb_zu 链，加上 x3、z3 里的补写），别处是“三百年诞辰”“剑法传了三百年”，w1 里“供了四百年” | 三百 / 六百 | **立派三百年**。祖师链里的六百年全改成三百年；“四百年”也改成三百年；借米条“一百一十年前”不动 | W8（祖师链）、W9（零散几处） | |
| 10 | 论道会说“三年一回”，论剑大会说“十年一回” | 合并 / 分开 | **两件事分开**：正道盟论道会三年一回，是坐着说话的；论剑大会十年一回，是动手的。卡上把名字写清楚 | W4 | |
| 11 | 小豆子多大，他娘是死是活 | | 头一回出场十四岁，之后不写岁数。n7_oldjunior 删掉“十岁”和“先入门为兄”。娘**活着**，在山下晒红薯干。n8_low_temper 里“后来没了”改成说别人家的事 | W7 | |
| 12 | 陈秀才是五个人；周货郎有三种身份；杨大娘托孤，后来又来托一次，却不提上回 | 都来自 chores.js 的随机人名表 FOLK 里带了职业的名字 | 随机人名表只留不带职业的名字（张三、李二、王老汉、赵寡妇、郑婆婆，再补几个）。陈秀才、周货郎、杨大娘、吴猎户改成**固定人物**，只在指定的卡里出现：陈秀才（scholar），杨大娘（托孤），吴猎户（带不会说话的儿子拜师，recruit_n2_a） | W6 | |
| 13 | 伙房管事有三个：老厨子（cook）、胖厨娘（due、more）、刘婶（n1 以后）；要事里还有个“胖婶”（14 处） | | **刘婶**。cook 那张写成老厨子回乡，把勺交给刘婶（可以埋 H3 的头）。胖厨娘、胖婶全改成刘婶 | W6（庶务）、W9（要事） | |
| 14 | 许瞎子：n7_anonymous 第一个选项让他告老回乡，后面还在当考官、当教习 | | 不让他走。改成“罚去看书库一年”，后面的卡照常 | W7 | |
| 15 | “守拙”用了三遍（n3_ergou、n2_dis_daohao、n2_calligraphy），戒律堂执事又叫严守拙；大白鹅也叫“严守拙” | | “守拙”只留给严守拙本人。另外三处改成别的字；鹅改成别的名字 | W6、W7 | |
| 16 | 前任的往事是借来的：红衣女子 n3_g_avenger 说“你们的掌门在洛水边斩了我爹”，云游老道 ny_g_friend 说“你师父答应抄剑谱后三篇”，可上一任根本没干过这些 | 甲：加 req，只在真有对应记号时出<br>乙：改成“很多代以前的老掌门” | **甲能接就接**：比如前任真杀过人，接 xueyi、ty_war 那类 c_ 记号。接不上的走**乙**。“你师父”一律改成“老掌门” | W8 | |
| 17 | 小满叫你“掌门”还是“师父”：d2 里叫掌门，f1_man_* 里叫师父 | | 一律叫“**师父**”，他是你捡回来养大的。d2_t_lu1 里那句“断崖边随手那一剑”，没有对应的卡，删掉 | W2 | |
| 18 | 沈砚一人五役（管库、偷米、打断师弟胳膊……） | 大多是庶务里 `{dis}` 随机抽到了沈砚 | 这条转给系统策划：`{dis}` 抽到六个主角时，先排除“偷、打人”这类坏事帖。同理，“陆青刚进内门不敢同桌”（n8_dis_newtable）也是这个原因 | 系统 | |
| 19 | 老冯、李瘸子、郑大牛、孟三斤、老耿的设定前后不一 | | 统一成：老冯六十出头，和许瞎子同辈；李瘸子看柴房；郑大牛是外门弟子，没当过杂役；孟三斤爱抹零头，但不偷；老耿倔，不赌。他输钱是替儿子还赌债 | W6、W7 | |

---

## 二、回响总表（谁埋、谁还）

- 记号名先定在这里，埋的人和还的人可能不在同一个文件，都照这个名字写。
- 下表中，甜 = 好结果，苦 = 坏结果，冷 = 选冷的那一边。

| 编号 | 埋在哪（选项 → seed） | 谁埋 | 几年后在哪还 | 谁写 | 怎么还（选法不同，结果不同） |
|---|---|---|---|---|---|
| H1 | n2_old_letter：拆信 `e_letter_open` / 放进谱牒 `e_letter_book` / 送去老家 `e_letter_home` | W6 | 3–15 年，新要事：钱伯一个人去那人坟上 | W1 | 钱伯说的话按三种选法分开写。送老家的：那家人早搬走了，信退回山上（苦）。拆信的：钱伯不太高兴（冷） |
| H2 | n3_mourning：草草葬 `e_ya_plain` / 全门戴孝 `e_ya_full` | W6 | n8_mute_bowl，加上一张清明庶务 | W7 | 戴过孝的：小弟子自己去扫那级石阶。草草葬的：石阶长了苔，老耿说一句话 |
| H3 | 刘婶儿子：n1_wages 门里出束脩 `e_liu_fee` / 不出 `e_liu_nofee`；n8_liu_son 托人打听 `e_liu_ask` / 不管 `e_liu_none` | W6、W7 | n11_liu_back 改写，再加一张新卡“儿子回山” | W7 | 出了束脩的：他学不成，拿着这笔钱投了军（又甜又苦）。打听过的：人回来了，瘸了一条腿，留在伙房劈柴（甜）。不管的：来了一封战报（苦） |
| H4 | n2_fullmoon：给孩子起名“青禾” `e_qinghe` | W6 | 12–18 年，新庶务：“青禾”来拜师 | W6 | 收下：好苗子（甜）。没收：他去了天衍宗，后来在 W4 的天衍宗卡里露一面（苦） |
| H5 | recruit_n2_a：收下吴猎户不会说话的儿子 `e_wu_mute` / 不收 `e_wu_no` | W6 | 6–12 年，新庶务 | W6 | 收下的：哑巴孩子学会了打铁，替老耿接了活（甜）。不收的：吴猎户死在山里，孩子一个人又来了（苦） |
| H6 | feng_ren_orphans（杨大娘）：全收 `e_yang_all` / 收大的 `e_yang_one` / 给钱打发 `e_yang_none` | W6 | 2–10 年，新庶务 | W6 | 全收：村里都往山上送孩子，杨大娘领着五个来（好心开了先例，苦）。收大的：送出去的小的被卖了（苦）。给钱的：老大十年后自己上山（甜） |
| H7 | n4c_furnace_loan：借 `e_furnace_lent` / 不借 `e_furnace_no` | W6 | 天衍宗要事：mo_tianyan_pass 的变体，加一张新卡 | W4 | 借了：天衍宗第二年又来“借”，炉子一直没还（苦）；可天衍宗执事在 ty_* 里替你说过一句话（甜）。不借：争矿时对方提起这件事 |
| H8 | n10_guadan_box 并进 n12_fn_box：抄账 `e_box_copy` / 原样收好 `e_box_keep` / 交官 `e_box_gov` | W7 | 3–6 年，蒙脸人回来取匣子（要事） | W7 | 原样收好的：他留下一份人情，后来救一次急（甜）。抄过的：他认得出来（苦）。交官的：县衙来人登门（冷） |
| H9 | n8_unpaid：老耿的欠条没来兑 `e_geng_iou` | W7 | n11_thirty_years | W7 | 赏三十年那天，你亲手送的东西就是那张兑现的欠条 |
| H10 | n13_challenge：告诉他名字 `e_heishui_told` / 不说 `e_heishui_no` | W8 | n14_duel_youth 改成同一个人 | W8 | 说了名字的：黑水河死了两个人，他报完仇回来当客卿（又甜又苦）。不说的：他二十年后又来了，问的还是那句 |
| H11 | st_qian_1~4：每个选项分开记，例如 `c_qian_glasses` / `c_qian_doctor` / `c_qian_fined` / `c_qian_burnt` | W1 | st_qian_5、s1_qian_dead、xb_qian3、xb_qian4、钱禄 | W1 | 钱禄葬父时说一句“我爹戴的是青崖给的镜片”；或者说一句“我爹被罚那个月，一个人在账房坐到半夜” |
| H12 | s2_qs1~3：亲自接剑 / 派弟子陪练；送雪参 / 不送；买地 / 不买，各自分开记号 | W1 | qs4、w1_lingmai*、ny_g_pact、n5_dabi_shame、d2_s_song_father | W1 | 松月和青松观对你的态度跟着这几步走 |
| H13 | genius：m0、m1 留下小满的，补 `kept_genius` | W2 | genius2、man_ask、d2_t_man、f1_man_*、小满接班 | W2 | 小满线接通 |
| H14 | d2_t_lu1：真教了收剑 `lu_sheath` | W2 | xb_lu1 加一个变体 | W2 | 教过收剑的，xb_lu1 改写：他收住了，对面那个没收住，陆青挨了一剑（好心反吃亏）。没教过的，照原文“收不住” |
| H15 | xb_man1：分丹药 `xb_man_share` / 自己吃 `xb_man_eat` | W2 | xb_man4 护法、st_dis_man_1 | W2 | 分过丹药的，护法时有人来。自己吃了的，才是“都说忙” |
| H16 | s2_xie1、s2_xie3：同桌吃饭 / 护心丹 | W3 | s2_xie5、s2_xie6、n5_xie_blade | W3 | 谢孤埋刀、压刀时提起这两件事；“锈刀”改成“磨得发亮的刀” |
| H17 | 杨大娘 / 沈砚劣符（f1 里）：沈砚到底批没批 | W3 | 王县令那句“符是你批的” | W3 | 加 req。没批过的，改成“符是沈砚批的，账算在青崖头上” |
| H18 | d1_cc_oldman left 的纸条 | W5 | e1_oldman_gourd | W5 | 揭开纸条写了什么，和孙子说的话对上 |
| H19 | xueyi m0：“这碗汤我记下了” `e_xueyi_soup` | W5 | 新要事 | W5 | 他回来还汤（甜）；也可能他回来，是为了借你的名头（苦） |
| H20 | d3_road_cultivator m1 补 `e_saved_cultivator` | W5 | e1_cultivator_gift / late，两张改成互斥 | W5 | gift 设 `e_cult_dead`，late 设 `e_cult_lived`，只能出一张 |
| H21 | tianyan m1：连夜去拉邻派结盟，补 `refused_ty` | W4 | ty_* | W4 | 天衍宗线不再断 |
| H22 | lamp 先瞒着 / lamp2 宗门拿不出 | W4 | 新要事：“祖师堂的灯灭了” | W4 | 魂灯链有个结局 |
| H23 | s1_scorn1：应战 / 关门 | W4 | xa_r1_fist | W4 | 铁拳门主下不下马，看你当年怎么选 |
| H24 | loan：还了 / 不借 | W4 | d3_down_pawn、d3_pill_recipe | W4 | 刘掌柜一句“小号记得掌门是守信的”，或者抽成加一成 |
| H25 | ty_peace m0（三十年不越界）、ty_war m0（割地，三年的贡） | W4 | 新要事 | W4 | 兑现一次，或者违约一次 |
| H26 | n4c_sell_self、n4c_hidden_pair | W6 | 新庶务 | W6 | 少年学徒回来磕头。逃难母女被认出来，有人追上山（苦） |
| H27 | n3_woodcutter、n5_hunterdebt、n5_storekeeper（山下同一批人） | W6 | 新庶务 | W6 | 谁欠青崖人情，三年后谁来还；樵夫的儿子来拜师 |
| H28 | n12_jie_outcast、n12_jie_tablet、n11_old_friend | W7 | 新庶务 | W7 | 被逐的弟子带着一个人回来；替人背罪的那件事，长老被揭出来；老镖师的酒坛空了 |
| H29 | 前任怎么死的（`prev`），加上前任的 c_ 记号 | 引擎 | 每个传人接任后的头一张卡 | W8 | 阿蘅死后，第三代开局要提到她 |

---

## 三、写手任务单

每人的产出：
- 自己的补丁文件：`after/zz-wN.json`、`remap/zz-wN.json`；
- 自己的新卡文件：`more/pN.json`；
- 归自己的庶务文件（如果有）。

写完跑：`node build-after.mjs`、`node check.mjs`、`node links.mjs`、`node tools/freecheck.mjs`、`node tools/numcheck.mjs`。全 0 才交。

### W1 人物线 · 钱伯与钱禄、青松观与松月

- 文件：`after/zz-w1.json`、`remap/zz-w1.json`、`more/p1.json`。
- 碰的卡：
  - 钱伯：st_qian_1~5、s1_qian_dead、xb_qian1、xb_qian3、xb_qian4、d1_close_poor（油罐石室、点几盏灯）、d1_cm_iou，以及上面那 9 张“老朽”卡；
  - 青松观：s2_qs1~4、f1_song_hurt、f1_song_leave、f1_song_back、d2_s_song_father、d3_down_birthday、d3_road_qingsong、ny_g_pact、w1_lingmai0/1a/1b/2a/2b、w1_dabi2b、n5_dabi_shame；
  - 铁笛门：ny_ally、n4_foe_3a。
- 要做：
  1. 设定冲突第 1、2、4 条落地。
  2. st_qian_1~4 每个选项分开记号（H11）。
  3. xb_qian1 和 st_qian_1 是同一件事演了两遍：xb_qian1 加 `not`，或者改写成配了镜片以后又过了几年。
  4. st_qian_5 里周账房的去向，按 st_qian_4 的选法分开写。
  5. d1_close_poor：选项和题目对上（点一盏、点两盏、一盏不点）。“一盏也不点”白拿修为，加代价。
  6. 青松观：观主生死按记号分开（H12）；献山以后写成“天衍宗的青松观”；铁笛门并入青崖以后，ny_ally 挡住。
  7. f1_song_leave、f1_song_back 的人数和 p 对上（十四人、九人）。
- m0/m1 补记号：st_qian_5、s2_qs1、s2_qs4、f1_song_leave、f1_song_back、w1_lingmai0/1a/1b/2a/2b、d1_cm_iou。
- 新卡约 6 张：
  - 钱伯上坟（H1），三个变体；
  - 钱伯告老以后过世，捎回一把算盘；
  - 钱伯（没告老那一路）去世前最后一本小账，引用你批过的账、烧过的借据、放过的贼；
  - 观主之死的正史卡（qs 链的收尾）；
  - 天衍宗的青松观来人；
  - 松月回青松观上坟（要她不是掌门）。
- 补丁约 35 张。
- 回响：埋 H11、H12；还 H1、H11、H12。

### W2 人物线 · 小满、陆青、阿蘅

- 文件：`after/zz-w2.json`、`remap/zz-w2.json`、`more/p2.json`。
- 碰的卡：
  - 小满：genius、genius2、man_ask、xb_man1~4、f1_man_*（fire、poach、back、name、core）、st_dis_man_1、d2 里小满的讲道帖；
  - 陆青：d2_t_lu1、d2_t_lu2、xb_lu1~4、f1_lu_*、st_dis_lu_1、st_dis_lu_2；
  - 阿蘅：d2_t_heng1、d2_t_heng2、d2_s_heng_form、xb_heng1~5、heng_wed、f1_heng_*、st_dis_heng_1。
- 要做：
  1. genius 的 m0/m1 留下小满的，补 `kept_genius`（H13）。
  2. man_ask：加 `once`。“天衍宗不要的孩子”改成“天衍宗出二百灵石要过的孩子”。
  3. 称呼统一叫“师父”（冲突第 17 条）。
  4. 陆青收剑（H14）。
  5. f1_lu_back “守吧”太占便宜，好心要付账：留下陆青，天衍宗记一笔。
  6. st_dis_lu_2：加上小满在山上的条件。
  7. f1_heng_lure 的失败文字：“两个小师妹”改掉。
  8. **阿蘅第三式去重**：d2_t_heng1 的 go 选项设 `heng_form3`。练成以后，hook 和正文换成第四式，或者阿蘅教师妹。d2_s_heng_form 加 `has:["heng_form3"]` 前置，不然读不懂。
  9. xb_man1 → xb_man4（H15）。
- m0/m1 补记号：genius、heng_wed、xb_heng1、xb_lu1、xb_man1、xb_man2、xb_man3、f1_heng_lure、f1_heng_back、f1_lu_poach、f1_lu_back、f1_man_poach、f1_man_back。
- 新卡约 5 张：
  - 陆青收剑那件事的后果（好心反吃亏）；
  - 小满被分过丹药的师兄护法；
  - 阿蘅教师妹第三式；
  - 小满被天衍宗的人认出来；
  - 陆青没入候选，给他一张负气的卡。候选名单本身归系统。
- 补丁约 30 张。
- 回响：埋并且自己还 H13、H14、H15。

### W3 人物线 · 沈砚、谢孤、蒋舟、县衙一家

- 文件：`after/zz-w3.json`、`remap/zz-w3.json`、`more/p3.json`。
- 碰的卡：
  - 沈砚：shen_grudge、shen_return、xb_shen1~5、f1_shen_*（cough、leave、back、shield、old），以及 f1 里“劣符”那张（先 grep“劣符”）、st_dis_shen_1、st_dis_shen_2；
  - 谢孤：s2_xie1~6、s2_xie_first、n5_xie_blade、f1_xie_*、st_dis_xie_1；
  - 蒋舟：s2_jiang1~4；
  - 县衙：county、bribe、s2_xian1、s2_xian4a、s2_xian4b、xc_gov1、xc_gov3，以及王县令请主祭那张（W3 先 grep“主祭”定位）。
- 要做：
  1. 沈砚劣符对上（H17）。
  2. 谢孤：同桌吃饭、护心丹两件事接到后面（H16）；“锈刀”改掉。
  3. 蒋舟当上执事之前补一张卡，或者 s2_jiang4 加 req。
  4. s2_jiang2 “收下他”稳赚：加代价，或者埋一笔苦的回响。
  5. 王县令请主祭重复出：加 `perReign`；第二次来的写成“去年那场主祭……”。
  6. f1_shen_leave 的人数对上：沈砚自己也算一个。
- m0/m1 补记号：shen_grudge、shen_return、xb_shen1、f1_shen_leave、f1_shen_back、f1_xie_blood、f1_xie_back、s2_xie2、s2_jiang1、s2_jiang2、s2_xian1、s2_xian4a、s2_xian4b、county、bribe、xc_gov1、xc_gov3。
- 新卡约 5 张：
  - 蒋舟当上执事；
  - 谢孤压刀时提起那碗饭；
  - 沈砚下山后托人捎回一样东西；
  - 县令孙子第二次来；
  - 劣符的后续。
- 补丁约 30 张。
- 回响：埋并且自己还 H16、H17。

### W4 要事与故事链甲 · 天衍宗、江湖与外敌

- 文件：`after/zz-w4.json`、`remap/zz-w4.json`、`more/p4.json`。
- 碰的卡：
  - 天衍宗：tianyan、ty_revenge、ty_war、ty_tribute、ty_peace、jie_enemy2、s2_tyn_vassal、s2_tyn_refused、s2_tyn_won、s2_tyn_none、s2_tyn_side2、d3_road_tianyan；
  - 魂灯：lamp、lamp2；
  - 刘掌柜：loan、loan_due、n4_loan_1、n4_tab_1、d3_down_pawn、d3_pill_recipe；
  - 茶馆传闻：n4_tale_1、n4_tale_2b；
  - 铁拳门、北邙剑宗：s1_scorn1、xa_r1_fist、s1_fame1、s1_fame2a、s1_fame2b；
  - 论道会：d3_down_debate、ny_r_lunda；
  - 江湖大事：w1_dabi*、w1_zhengmo*、s2_mj1~3。
- 要做：
  1. **好心要付账**：
     - ty_revenge “拔剑”、ty_tribute “撕盟约”、ty_peace “算了”都在当场压住别的选项。给它们当场的代价，或者埋一笔讨账。
     - n4_tale_2b “去茶馆当众认账”：加代价，比如从此有人拿这件事要挟。
  2. jie_enemy2 服下丹药以后，补一句“签了附庸”，跟 ty_tribute 对上。
  3. d3_road_tianyan：签了附庸或打赢过的，加 `not`。
  4. s2_tyn_side2：长老输了的那一路，换一种写法。
  5. loan_due：left、m0、m1 都要能结束这张卡（unset loan），或者每任只出一次（H24）。
  6. 魂灯写结局（H22）。
  7. **去重**：
     - 北邙结盟两代一模一样：第二代出的版本写“上一任撕过盟约”；
     - 论道会加 `perReign`，第二次出的变体要认得上回；论道会和论剑大会分清（冲突第 10 条）。
  8. 天衍宗那边接 H7（借丹炉）和 H4 的苦结局（青禾去了天衍宗）。
- m0/m1 补记号：tianyan、ty_revenge、ty_war、ty_tribute、ty_peace、lamp、lamp2、loan、loan_due、n4_loan_1、n4_tab_1、n4_tale_1、s1_fame1、s1_scorn1、d3_road_tianyan、s2_tyn_vassal、s2_tyn_refused、s2_tyn_won、s2_tyn_none、s2_mj1~3、w1_dabi0/1a/1b/2a/2b、w1_zhengmo0/1a/1b/2a/2b/2c。
- 新卡约 7 张：
  - 天衍宗再来借丹炉；
  - 青禾在天衍宗；
  - 魂灯灭了；
  - 三十年不越界之约被违约（或者兑现）；
  - 割地三年的贡到期；
  - 刘掌柜的态度两张。
- 补丁约 45 张。
- 回响：埋 H21、H22、H23、H24、H25；还 H7、H4 的苦结局。

### W5 要事与故事链乙 · 山下恩怨、路上遇见的人

- 文件：`after/zz-w5.json`、`remap/zz-w5.json`、`more/p5.json`。
- 碰的卡：
  - 血衣客：xueyi、xueyi2、xueyi3、xueyi_grudge、blood_book、blood_deep；
  - 山下小事：d1_cc_thief、d1_cc_oldman、d1_cc_vault、d1_close_spring；
  - 路上：d3_road_bandits、d3_road_cultivator、d3_road_child、d3_road_plague、d3_down_fair、d3_down_well；
  - 回响卡：e1_cultivator_gift、e1_cultivator_late、e1_cultivator_son、e1_bandits_come、e1_oldman_gourd、e1_child_grown、e1_thief_back、e1_tax_boy、e1_fake_denied，以及 e1 里“被逐的弟子想回来”那张；
  - 旧卡：legacy、deeds、plague、harvest、tax、debt、recruit、mother；
  - s1_plot1、s1_pup1、s1_pup2、s1_rich1；
  - xc_yao1~3、xc_shi1、xc_zai1、xc_d_*；
  - w1_tianzai*、w1_mijing*、xa_d_lodger；
  - n3_elders、n6_pill_debt、n6_autumn_exec、ny_drought、storyteller。
- 要做：
  1. **好心要付账**（核心）：
     - legacy “原样收好”；
     - harvest “收一半退一半”；
     - plague “照市价卖、穷户可赊”（赊出去的收不回来）；
     - deeds；
     - xueyi2 “交出他”和“说谎”太悬殊，要拉平；
     - s1_pup2；
     - n3_elders、n6_pill_debt “请两人说开”（说开了，翻出更旧的账）；
     - n6_autumn_exec “下山翻案”（翻案得罪了县衙，接 W3 的县衙线时只用记号，不改 W3 的卡）；
     - ny_drought “开仓借粮”（第二年借粮的人排到山门）；
     - d1_close_poor 归 W1，这里不碰。
  2. H18、H19、H20。
  3. e1 三张年龄对上：改文字里的岁数，或者改 echo 的 min/max。
  4. 人数对上：e1_bandits_come、e1_fake_denied、d1_cc_wolf。
  5. **去重**：d3_down_fair（三月三庙会）、d3_down_well（老井）加 `perReign` 或 `once`，第二次出的变体要认得上回。
  6. d1_close_spring 失败文字里的温水、冰水对上。
- m0/m1 补记号：xueyi、xueyi2、xueyi3、xueyi_grudge、blood_book、blood_deep、d1_cc_thief、d1_cc_oldman、d1_cc_vault、d3_road_bandits、d3_road_cultivator、d3_road_child、d3_road_plague、e1_cultivator_son、e1_bandits_come、legacy、deeds、plague、tax、debt、recruit、mother、s1_plot1、s1_pup1、s1_pup2、s1_rich1、xc_yao1~3、xc_shi1、xc_zai1、xc_d_seed、xc_d_fake、xc_d_temple、xc_d_scholar、xc_d_filial、w1_tianzai0/2a/2b、w1_mijing0/1a/1b/2a/2b、xa_d_lodger、d2_s_outer_brawl。
- 新卡约 8 张，其中至少 4 张是“好心回苦”：
  - 血衣客还汤；
  - 赊药收不回来；
  - 借粮排队；
  - 翻案的后账；
  - 纸条揭晓；
  - 救下的修士两种结局；
  - 庙会第二年；
  - 老井第二回。
- 补丁约 55 张。
- 回响：埋并且自己还 H18、H19、H20。

### W6 庶务甲 · 早年的山门和山下（chores.js、build、due、more、n1 到 n5）

- 文件：上面这几个庶务文件，整份归 W6。
- 要做：
  1. 设定冲突第 6、8、12、13、15、19 条落地：
     - 改 FOLK 人名表；
     - 伙房统一成刘婶，cook 写成老厨子交勺；
     - 碑；
     - 银两改成灵石；
     - 守拙；
     - 老耿替儿子还债（n5_gengdice）；
     - n5_mengraise 选项和结果对上。
  2. 埋 H1、H2、H3 的前半、H5、H6、H7、H26、H27。还 H4、H5、H6、H26、H27，这几张是新庶务，写在自己的文件里。
  3. **好心要付账**：本段每个文件挑出仁厚选项净赚的帖子。凡是会“开先例”的（借钱、收孤儿、免租），至少 10 张埋回苦的种子。feng_ren_* 门风帖最适合。
  4. **去重**：
     - 黄狗小乞丐 recruit_n2_e 只出一次（看系统给不给庶务 once）。第二次出的变体写“那条黄狗老了”。
     - 近重复的挑着合并：n1_bunks、n2_crowded、n3_mess；n1_tab、n1_supper；n5_coinjar、n2_treasure；n4c_overcharge、n4c_feng_jing_ricehang、n5_famousprice 这三张合成一张，或者写成三个阶段。
  5. 文字和 fx 对上：先过一遍 bugs #9、#10 点名的本段帖子，只改文字，fx 让数值组定。
- 张数：
  - 新庶务约 10 张：青禾，吴家哑儿，杨大娘，卖身少年，逃难母女，樵夫、猎户的后人，钱伯清明，等等；
  - 改写约 60 张。
- 庶务的套话按第四节，在自己的文件里改。

### W7 庶务乙 · 杂役与门里人（chores-n6 到 chores-n12）

- 文件：这 7 个庶务文件，整份归 W7。
- 要做：
  1. 设定冲突第 3、4（n12 那张）、11、14、19 条落地：
     - 小豆子；
     - 许瞎子；
     - 老冯、李瘸子、郑大牛、孟三斤；
     - n11_goose_gate 选“炖了”以后，鹅不再出现；
     - n11_guest_work 寄住的人数。
  2. 刘婶儿子（H3），写完整到结局。
  3. 老耿欠条（H9）。
  4. 匣子：n10_guadan_box 并进 n12_fn_box，写蒙脸人回来（H8）。这张是要事，写在 `more/p7.json`；要改要事数值时用 `remap/zz-w7.json`。
  5. 哑婆（H2，还在 n8_mute_bowl）。
  6. H28 那三条。
  7. **n6 整批 80 张同构**：砍掉或合并 15 张左右（n6_windbells、n6_ants、n6_wasps、n6_centipede、n6_moles、n6_frostshed 先砍）。剩下的每张至少给一个有名有姓的人和一点私心，不要再是“坏了 → 凑合 / 买好的 / 折中”。
  8. **近重复**：
     - n11_meal_order、n11_mid_table、n11_elder_feast、n12_jie_chongyang、n12_jie_nianye 五张合成两张；
     - 清明回乡两张合一张；
     - 探亲四张留两张；
     - n10_yamen_permit 和 n10_yamen_census 合成一张；
     - n12_jie_shangsi（三月三）和 W5 的庙会错开：只写门里过节，不写下山赶会。
  9. **好心要付账**：本段挑 10 张，仁厚选项埋回苦的种子。
- 张数：
  - 新写约 8 张（庶务 6 张，要事 2 张）；
  - 改写约 50 张；
  - 删或合并约 25 张。

### W8 换代、结局、门史（chores-n13、chores-n14，再加上要事补丁）

- 文件：chores-n13.js、chores-n14.js、`after/zz-w8.json`、`remap/zz-w8.json`、`more/p8.json`。
- 碰的卡：
  - n13、n14 全部；
  - 每代第一张卡：所有带 `first` 的卡；
  - s1_open_mo、s1_after_*、h1_prev_*；
  - 心魔：s1_mara1~3、xc_mo1、xc_mo3、xc_mo4b；
  - 祖师链：xb_zu1a~xb_zu8b、xb_zu_jie、xb_zu_tap，以及 x3、z3 里祖师链的补写；
  - 狐女：fox、fox_gen；
  - 换代那几张：n3_g_avenger、ny_g_friend、ny_g_gift；
  - d1_mg_rules、xa_pre_guard、xa_pre_eyed。
- 要做：
  1. 设定冲突第 5、7、9、16 条落地：
     - 师父；
     - 出身；
     - 三百年（xb_zu_jie 那条“搬下山”的路线：没人接雷，那句话就改掉）；
     - 借来的前任往事。
  2. H10：n13_challenge 和 n14_duel_youth 合成一个人。
  3. **换代的分量**（H29）：每个传人接任的头一张卡（first 加 heir 加 prev），至少提一件前任真做过的事，用前任的 c_ 记号或 seed。阿蘅死后，第三代开局要说到她。传人有 6 个，前任死法有 5 种常见的，先写最常见的组合，约 8 张。
  4. **去重**：
     - 镜中心魔：第二次出的写“上一任就是在这面镜子前……”；
     - s1_open_mo “院子里的剑痕”：每代只出一次，第二次的写成“剑痕又多了一道”；
     - 重抄门规 d1_mg_rules：加 `perReign`。
  5. 点题、说教的句子删掉：n13_rank_rule、n14_ascend_list、h1_prev_jie、d1_cm_stele。
  6. n14_bio_book、n14_fake_manual 太小，改成金丹门派该管的事。
- m0/m1 补记号：s1_mara1、s1_mara2、xc_mo1、xc_mo3、xc_mo4b、xb_zu1a、xb_zu1b、xb_zu2、xb_zu_tap、xb_zu3~xb_zu7、xb_zu8a、xb_zu8b、fox、fox_gen、xa_pre_guard、xa_pre_eyed。
- 张数：
  - 新要事约 10 张（接任 8 张，心魔第二回 1 张，剑痕 1 张）；
  - 庶务改写约 25 张；
  - 补丁约 35 张。

### W9 润色 · 全部旧要事（cards.js 正文、旧的 more/*.json、旧的 after/*.json）

- 文件：上面这些旧文件，整份归 W9。只改文字，不改 fx、记号、req。
- 要做：
  1. 第四节的套话清单。
  2. 银两改成灵石（冲突第 8 条，要事这边约 60 处）。只改文字，数目要和 l×10 对上；对不上的列出来交给数值组。
  3. 胖婶改成刘婶（14 处）。
  4. 零散的“四百年”“六百年”（祖师链除外）。
  5. 季节对不上的文字（bugs #33）：春季卡写“入冬了”、冬季卡写“开春冰化”，以及“缘起：下山第三天”这种。
  6. 失败文字只有“没办成，加上山下有人传”两层的，补一个具体的东西，写清谁搞砸的、出了什么岔子。
- **跳过**第三节 W1–W8 点名的卡，那些卡由各写手自己润色。
- 改约 250 处。

---

## 四、润色清单（套话）

| 套话 | 现有次数（要事 / 庶务） | 留多少 | 换成什么（照意思换，别一对一机械替换） |
|---|---|---|---|
| 什么也没说 / 一句话没说 / 没再说什么 / 没说什么 | 109 / 43（bugs 记的是 44，那是只算段 1） | 每种留 5 处以内 | 写他手上在干什么：把碗放下、把账本合上、转身去添柴。也可以让他说一句岔开的话（“饭凉了”）。或者干脆不写他的反应，直接跳到第二天发生的事 |
| 愣了半天 / 愣了愣 | 34 / 7 | 留 5 | 写他愣住的那一下做了什么具体的事：筷子停在半空、算盘珠拨错一颗、把信又折了一道 |
| 站了很久 / 看了很久 / 看了你很久 | 73 / 8 | 留 8 | 用时间和东西来写：一炷香烧到底、灯花爆了两回、檐下的水滴满一盆。也可以删掉，直接接下一件事 |
| 山下传开了 / 山下都说 / 山下人都说 / 山下有人说 | 93 / 15 | 留 15 | 换成具体的一个人、一个地方：茶馆的说书人改了词，米铺掌柜少收两文，县里的告示，一个孩子在山门外唱。也可以写成后果本身：来拜师的人多了三个 |
| 眼圈红了 / 红了眼 / 眼眶红了 | 15 / 2 | 留 3 | 写身体的动作：别过脸去擤鼻子、低头扣袖口、端碗的手抖了一下。最好写成另一件事：第二天他把那双鞋刷干净了 |
| 叹了口气 / 点了点头 | 56 / 9 | 各留 8 | 删掉；或者让人接着做一件事 |
| “说青崖派抠门 / 连 X 都要算账”这类收尾 | 庶务里非常多 | 本轮每个庶务写手在自己的文件里先砍掉一半 | 换成具体的损失：一户人家改去别处买米，某个孩子没再来送柴 |
| “有弟子下山了 / 嫌苦走了” | “下了山” 238 / 155 | 结尾不许再用这句。要走人，就写走的是谁、为什么走、走时带走了什么 | “{dis}走那天把被褥叠得方方正正”；“走了两个，都是去年冬天入门的” |
| 点题句（“这句话要跟着你很多年”“规矩原来比想的好”） | 见 bugs #39 | 全删 | 删掉以后，用前一句的画面收尾 |
| 仿佛 / 不禁 / 似乎 | 1 / 1 / 1 | 0 | 删掉 |

写法提醒（照 story-deslop 的方法）：
- 每段结尾，先问一句：删了最后一句，还成不成立？成立就删。
- 一张卡里，同一个人的反应只写一次。
- 结果里至少有一样能拿在手里的东西。

---

## 五、顺序和验收

1. 作者拍板第一节带 ★ 的七条以后，W1–W9 同时动笔（zhangmen/CLAUDE.md 允许同时 10 个 agent），按文件归属表互不碰。额度紧时先派 W1、W5、W6、W9，再派其余五个。
2. 回响里埋和还不在同一个人手里的：H1（W6 埋、W1 还）、H4 的苦结局（W6 埋、W4 还）、H7（W6 埋、W4 还）、H3（W6、W7 各埋一段）。
   - 埋的一方照第二节的记号名先写；
   - 还的一方写完跑 `links.mjs`；
   - 两人都交稿以后，`links.mjs` 四项为 0 才算接上。
3. 主编审稿抽查，每人抽 10 张：
   - 有具体的人和东西；
   - 有代价；
   - 好心那一边不再稳赢；
   - 数字对得上 fx；
   - 套话没有回潮。
4. 测试复查：重跑 story-1~4 的检查，“回响断头”“人物矛盾”两类问题要降到个位数。试玩时，第二代不再原样重放第一代的要事。
