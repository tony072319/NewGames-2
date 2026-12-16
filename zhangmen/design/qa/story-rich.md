# 剧情测试：剧情丰富这一轮（2026-12-16，qa-story，总控转存）

links/freecheck 0；numcheck 21 条全是旧卡。**必须改 10 条，改完再发布。**

## 必须改
1. **g4「账房焦一本」撞钱伯/周账房**（17 张 g4 卡）。改成“库房管事”之类或直接写钱伯让界面换名；庞守一、焦一本的卡考虑加 gensMax。
2. **戒律堂主事换了三四个人没交代**：旧庶务是老执法严守拙（全代）；g2_strike/g2_strike_rule 写鲁怀山；g3_factions 写“掌刑弟子严守拙”；g4_rule_*/g4_reform* 写执律庞守一；还有 g2_guayue 严大川、lt_yan_tianyan 严小川。建议鲁怀山改回严守拙；g3 去掉“弟子”；庞守一写成严守拙的接班人。
3. **g3 的“师祖”**：g3_portrait/g3_last_elder/g3_shrine/g3_new_blood 把师祖写成跛脚背药箱的郎中，和第一代（玩家，从老掌门接令）冲突；g3_portrait left.after “{prev}是师祖带大的”不成立。去掉具体形象，删“带大的”。
4. **“前任做过的事”可能本任触发**：g2_loan、g2_ty_again、g2_ty_tribute、g2_zu_found；长线 lg_teng7a/7b、lg_chang6a/6b、lg_ji6a–e、lg_wen6a–c。→ 引擎新加 `req.before: [记号]`（必须是前几任设下的），改用它。
5. **g2_ten_down** req 是名声低，正文写人走了一半。加 v.p 条件或改正文。
6. **g2 “老掌门”和“师父”混用**：g2_patron heart、g2_ten_down、g2_enemy 的“老掌门”指师父，改“先师/师父”；g2_hill_* 的“老掌门”指师父的师父，可留。
7. **钱伯写成老人却没条件**：g2_ten_up、g3_rise_feast、g3_hall、g3_ledger_gap、g3_south_tea。加 not c_qian_dead/c_qian_home/c_qian_retired，或改中性写法。
8. **重名**：老吴（chores-n11 种菜 vs g4_relic_notes 守阁）；葛长春（g3_empty_hall_2 vs lt_yaopu_pai）。g3_shigan 要排除石敢离山（n4_kid_3b）。
9. **g4_hill_song** 说祖师堂只有青崖牌位，与 s2_qs6 left（给青松观主让了一角）矛盾：加 chose 排除。
10. **列传 {prev} 在第二代变“师父”**：已由引擎改为“前任掌门”（总控已改）。

## 建议改
- 回响跨代指代：g2_stele、g2_first_pupil、lt_jiu_zan 的 later 别用“你”“师父”。
- “立派”说法：g3_tax、g3_rise_feast“青崖立派大宴”、g3_hall。第一代是接令的不是立派。

## 文字质量最差的
1–2. story/zhuan.js 的“论曰”文言套话（none、l-100、m-100、old、san、up 等），和白话不搭。
3. 口头禅太密：纪长川“说好了”23 次（lg_ji4b 一张 3 次）、滕七“一码归一码”12 次、常顺 6 次。
4. 结尾“山下人说……”公式 52 处。
5. “什么也没说/看了很久/站了很久”约 100 次。
6–9. xa_j3_outer“青崖派会在。你往光里走去。”；g3_last_elder 励志金句；s1_mara3 直接点破主题；xa_j3_heart“笑得很欣慰”只讲结论。
10. heart 里“不是……是……”句式 10 处（g3_shigan、lt_xue_jiu、lg_ji5c 等）。
