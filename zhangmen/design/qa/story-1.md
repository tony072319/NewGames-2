# 掌门 要事与故事（段 1）检查报告

范围：cards.js（CARDS/HEIRS/ENDINGS/OUTER）、more/ d1 d2 d3 e1 f1 h1、after/ 里这些卡的补写（含 m0/m1 第三四句）。

## 跑工具
- links.mjs：五项全是 0。
- freecheck.mjs：共 0。
- numcheck.mjs：25 条，本段只有 5 条，都是误报（说的是月例、门槛、报价，不是这次花销）：bribe left「每月交五块灵石」、d1_close_qian m0「五十灵石以下的事」、e1_iou_son right「那三十灵石，烧借据那天就两清了」、f1_man_poach right「二百灵石的事」、man_ask m1「二百灵石」。
- 工具漏掉的真问题见下表。cards.js 里的 fx 已被 remap 改写，查数以合并后的为准：sword -15、pill_big -18、escort +15、genius 卖 +20，都对得上。

## 一、最大的系统问题（先看这个）
- 看不懂 | 全段 80 多张卡的第三、四句选项（after 里的 m0/m1）| 这些选项从不设 set/seed/unset，只有左右两句设。选了第三四句，链子就悄悄断了，后面的回响永远不会来。文字常常暗示事情有了结果。例：
  - genius m1「拍桌子，送客」：「小满在门后蹲了很久，后来跑去演武场」；m0：「我想先在这儿把饭吃饱」。小满留下了，但没设 kept_genius。genius2、man_ask、d2_t_man、f1_man_* 和小满接班全都接不上。
  - tianyan m1「连夜去拉邻派结盟」：「使者听说以后，没再上门」。没设 refused_ty，天衍宗线不再有后续。
  - d3_road_cultivator m1「止了血，去追他的仇家」：「那修士已能坐起，看着你直发愣」。人救了，但没种 e_saved_cultivator，e1_cultivator_gift 和 late 不会来。
  - xueyi m0「裹了伤，送他下山」：「这碗汤，我记下了」。他记下了，后面没有回响。
  - f1_lu_back、f1_shen_back、f1_xie_back、f1_man_back 的 m0 不 unset c_*_left，旧记号一直留着。
  - 完整名单可用 /tmp/claude-0/s/665933178020/scratchpad/m2.mjs 重跑（会话临时目录，可能被清）。
- 看不懂 | loan_due（刘掌柜带打手）| left、m0、m1 都不 unset loan，卡不是 once 又 urgent，年年重来；只有「还」能结束。m0「让弟子堵住山门」读起来像债了了。原文：「让弟子堵住山门」。

## 二、断线、矛盾
- 看不懂 | e1_cultivator_gift 对 e1_cultivator_late | gift 的 right 后文说「后来听说他在南边的山里被人追上了，到死也没……」。late 说「家师……后来做了一方剑宗之主，前年过世」。两张卡共用同一个 seed e_saved_cultivator，不记选了哪句，两种结局可以同时存在。
- 算错 | e1_cultivator_gift left | 「匣子里是三十多块灵石和一张兽皮地图」，但 fx l:14（140 灵石）。
- 看不懂 | f1_song_hurt 对 d2_s_song_father、d3_down_birthday、d3_road_qingsong | f1_song_hurt 里松月说「我爹不在了，就冲我」。上面三张卡里观主还活着、六十大寿、在酒楼喝闷酒。它们条件很松（c_songyue），顺序可能颠倒，出现「死了的观主又上山」。
- 看不懂 | ty_tribute 对 jie_enemy2 | jie_enemy2 的 left「服下」设了 vassal，但文字只说「欠天衍宗一个大人情」，没签过盟约。之后 ty_tribute 说：「今年的贡品，天衍宗嫌少，要再加两成」，没有「之前的贡品」。
- 看不懂 | man_ask | 小满问：「他们都说我是天衍宗不要的孩子，是您捡了便宜。」但 genius 里天衍宗出二百灵石要他。卡也没写 once，可以反复出现。
- 小毛病 | genius 卖 | 卡面「二百灵石」，right 的成功 fx l:20 对（remap 后），这条无事。但 fail 是 l:15，文字没说被压价。
- 小毛病 | shen_travel、fox2、man_ask 没有 once | 「想下山历练三年」「这回要两坛」「是真的吗」这类一次性的话能重复出。
- 小毛病 | lamp 链 | lamp 左右两句和 lamp2 left「宗门拿不出」都没有结局，魂灯「一天比一天暗」就此不管。只有 lamp2 m0 才写了「在一个雪夜里灭了」。
- 小毛病 | 钱伯、葛老、王县令、刘掌柜 | 每一代都在。open2「手比上回抖得厉害」、d2_s_shen_ledger「钱伯年纪大了，秋天病了一场」，却没有告别的卡。
- 看不懂 | f1_heng_lure left 的 fail | 「那年山上有两个小师妹，跟着药王谷的人走了。」阿蘅就是小师妹，读不通。
- 小毛病 | d1_close_spring right 的 fail | 巡山弟子说「摸着是温的」，失败文字却写「原来那白气底下是冰水」。
- 小毛病 | d1_cc_oldman left 与 e1_oldman_gourd | left：「还有一张写给你的纸条」，纸条内容没人揭晓。孙子却说「他有句话没说完」。
- 小毛病 | d3_down_debate | 「三年一回的论道会」，而 cards.js 的 tournament 是「十年一回的论剑大会」。
- 小毛病 | e1_child_grown | 「如今十几岁」，但回响窗口 max 22，到时已是二十多岁。
- 小毛病 | e1_thief_back | 「三十出头」，当年是十六七岁，回响 min 6 年时只有二十出头。
- 小毛病 | e1_tax_boy | 「那年……我七岁」，回响 min 8 年，那时才 15，当不了新捕头。
- 小毛病 | 称呼 | 小满对你：d2 全是「掌门」，f1_man_* 全是「师父」，d2_t_lu1 说「上回您在断崖边随手那一剑」，没有对应的卡。
- 小毛病 | d2_s_heng_form | 开口就是「那式往左偏的第三式」，但不要求出过 d2_t_heng1，没出过就读不懂。
- 看不懂 | d3_road_tianyan | 天衍宗执事说：「青崖派还有人活着呢？」没有 req，签了附庸（vassal）或打赢过（ty_won）后也这么说。

## 三、数字（人数应等于 p）
- 算错 | f1_song_leave right | 「松月带着十四个人下了山」，p:-8。
- 算错 | f1_song_back left、right | 「九个人」，p:6 / p:4。fail「五个不肯换袍……剩下四个」，p:2。
- 算错 | e1_bandits_come left | 「十几个汉子」，p:6。
- 算错 | e1_fake_denied left | 「二十几个人都并进了青崖外门」，p:8。
- 小毛病 | f1_lu_poach left 的 fail | 「那两个人伤好了就下了山」，p:-3。
- 小毛病 | f1_shen_leave right | 「有三个跟他最久的，干脆跟着一起走了」，p:-3（沈砚自己没算进去）。
- 小毛病 | d1_cc_wolf left 的 fail | 「两个被冲进了河里，捞上来一个，另一个一直没找着」，p:-3。

## 四、没有取舍（选一个明显更好）
- 无聊 | ty_revenge | 「拔剑」(m+12) 在即时数字上压住「交出灵脉」(l-14 m-6 d-3)，代价全推到后面的 ty_war。
- 无聊 | ty_tribute | 「撕了盟约」(m+6 d+4) 压住「加」(l-14)，也压住 m0、m1。
- 无聊 | ty_peace | 「算了」(m+8 d+4) 压住「血债不能算」(m-5)。
- 无聊 | xueyi2 | 「交出他」(m+12) 比「从没见过」(m-4 d-3 且设 lied) 好得多，说谎只有坏处。
- 无聊 | f1_lu_back | 「守吧，你还是青崖人」压住「你走吧，别连累青崖」(d-4)。
- 无聊 | legacy、harvest、plague | 「原样收好」(x+6 d+4) 压住「把那封信烧了」；「收一半，退一半」压住「一担不收」；「药照市价卖，穷户可赊」压住「封山自保」。
- 无聊 | deeds | m1「地不卖，留着种豆」（l+4 m-4）被 left（l+20 m+4）整个压住。

## 五、文笔
- 无聊 | 句式套路 | 全段 44 次「什么也没说／一句话没说／没再说什么」，23 次「愣了半天／站了很久／看了很久」，28 次「山下传开了／山下人都说」。例：d1_cc_oldman right「老散修掂了掂，没说什么，转身走了」；e1_vault_back「他愣在原地，脸上的笑一点一点没了」；e1_ty_cup「他盯着你看了很久」；f1_song_back「松月看了你很久」。
- 无聊 | 点题的句子 | d1_cm_stele「门中弟子，不得以修为欺凡人」后接「山下人说，青崖派的规矩，原来比他们想的要好」。h1_prev_jie right「弟子们给它上香，比给灵位还勤」。e1_cultivator_son right「这句话要跟着你很多年」。这些句子直接替玩家说出感受，不如删掉。
- 无聊 | 失败文字 | 很多只有「事没办成 + 山下有人传」两层，缺具体物件。

## 六、最值得做的 5 个「回响」
1. 补齐 m0/m1 的记号。凡是 left/right 设了 set/seed/unset 的卡，m0/m1 要么映射到同样的记号，要么自己种一个 seed 并配回响。优先：genius、tianyan、xueyi、xueyi2、d3_road_cultivator、d3_road_child、f1_*_back。
2. d1_cc_oldman left 的那张纸条，在 e1_oldman_gourd 里揭晓内容。孙子说的话和纸条对上，「喝了你们淡酒」也可以接。
3. 刘掌柜线：loan 选了「还」或「不借」，应该改变 d3_down_pawn、d3_pill_recipe 里他对你的态度（抽成、给折扣、一句「小号记得掌门是守信的」）。现在这些卡与你借没借完全无关。
4. 魂灯和老祖：lamp 选「先瞒着」或 lamp2 选「宗门拿不出」后，过几年出一张「祖师堂的灯灭了」，当年没找他和没救他的选择就被接上。ty_peace m0 立的「三十年不越界、每年清明一车香烛」、ty_war m0 的「割地、三年的贡」也值得回头兑现或违约一次。
5. 让钱伯（或葛老）一生有收尾：d1_cm_iou 烧借据时他「在账本上把那一笔划掉」，d2_s_shen_ledger 里他病了，h1_man_council 里他签了联名信。写一张他年老告别或去世的卡，引用你批过的账、烧过的借据、放过的贼。
