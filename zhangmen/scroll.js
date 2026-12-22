// 顺序只用于画册，配画始终按完整事件编号，避免串到另一条分支。
export const scrolls = [
 ['滕七 · 水碾', 'lg_teng1 lg_teng2a lg_teng3 lg_teng5 lg_teng6 lg_teng8','断碾杆 一袋面 洪夜撑篙 草茎 半盏茶 旧物归山'],
 ['常顺 · 铜钥匙','lg_chang1 lg_chang3a lg_chang3b lg_chang4a lg_chang5 lg_chang7','卷好的铺盖 马厩惊觉 雪压茶棚 守门 外门名册 钥匙犹温'],
 ['纪长川 · 隔河','lg_ji1 lg_ji2 lg_ji3a lg_ji4b lg_ji5b lg_ji6e','末席铜钱 猎户门前 旧袍 断墙下 棋盘结盟 未完之局'],
 ['闻九 · 竹签','lg_wen1 lg_wen2a lg_wen3 lg_wen4a lg_wen4c lg_wen6a','满头草屑 屋顶阵图 璇玑玉牌 夜半来报 困阵 檐上白发'],
 ['青崖 · 众生','p11_wb_list p11_wb_qin p11_wb_kiln p11_wl_bell p11_wpu_lu p11_wg_kitchen','蓝皮旧账 秦家来客 窑灰 铜钟 抱剑 菜汤'],
 ['旧事 · 余波','p10_w_yw1a p10_w_yw2a p8_first_xie_took p8_first_song_qs p8_fox_leaf g4_reform2','夜访 牌位前 护心丹 一线之隔 红叶 麻绳'],
 ['滕七 · 水路','lg_teng2b lg_teng4a lg_teng4b lg_teng5b lg_teng7a lg_teng7b','红手印 两尾腌鱼 退回的运单 一纸担保 还情 门槛之外'],
 ['常顺 · 外门','lg_chang2a lg_chang2b lg_chang4c lg_chang6a lg_chang6b lg_chang8','廊下候见 茶棚来客 七人联名 卸钥 匆匆半盏 一摞考卷'],
 ['纪家 · 铜钱','lg_ji3b lg_ji4 lg_ji5a lg_ji5c lg_ji6a lg_ji6d','新袍 围山七日 云舟请辞 渡口索钱 灵前叩首 剑堂白鬓'],
 ['闻九 · 阵眼','lg_wen2b lg_wen4b lg_wen5 lg_wen6b lg_wen6c lg_wen7','里正来访 断崖之缺 指尖画阵 重见旧檐 山门外 最后一签'],
 ['故人 · 后来','lg_wen8 lg_ji6b lg_ji6c lg_ji7 p11_wl_early p11_wm_teller','小蒿拓图 狼烟再起 随信一钱 同席 玉扳指 铁嘴张'],
 ['药谷 · 两难','p10_w_yw0 p10_w_yw1b p10_w_yw2b p11_wm_gate p11_wpu_two p11_wg_spring','药田分界 紫参劫 百草另立 山门问剑 一副药引 称泥'],
 ['盟会 · 风波','w1_dabi0 w1_dabi1a w1_dabi1b w1_dabi2a w1_dabi2b w1_zhengmo0','朱红名帖 夜半薄礼 台上哄笑 第四十招 榜尾 北上征令'],
 ['山海 · 奇遇','w1_mijing0 w1_mijing1a w1_mijing1b w1_mijing2a w1_mijing2b w1_lingmai0','双玉牌 石殿封门 怀简夜奔 闭门密议 雾中来客 鹰嘴涧'],
 ['钱伯 · 交账','st_qian_1 st_qian_2 st_qian_3 st_qian_4 st_qian_5 st_zhou_1','字小 错账 病榻 引荐 旧印 新算盘'],
 ['山门 · 来客','xc_d_sword xc_d_match xc_d_statue xc_d_seed xc_d_brawl xc_d_herb','三把剑 红帖 金身 春借 一剑两主 紫灵芝'],
 ['人间 · 冷暖','xc_d_cold xc_d_scholar xc_d_filial xc_d_mirror xc_d_fair xc_d_pilgrim','旧棉袍 借宿 家书 西来铜镜 三月庙会 功德箱'],
 ['黑水 · 战后','w1_zhengmo1a w1_zhengmo1b w1_zhengmo2a w1_zhengmo2b w1_zhengmo2c g4_name_seat','夜报 洞中人 功劳簿 索人 空白一页 当年守桥'],
 ['七村 · 风雨','xc_zai1 w1_tianzai0 w1_tianzai1a w1_tianzai1b w1_tianzai2a w1_tianzai2b','裂梁 叩山门 三百年参 枯河祭台 雪中遗孤 春雨之后'],
 ['故约 · 密信','n4_spy_1 n4_spy_2a n4_spy_2b n4_spy_3a n4_spy_3b n6_master_vow','同心 未寄的信 密报 雨中单履 携子归山 四十年之约'],
 ['山中 · 秘藏','n6_r2_cave w1_lingmai1a w1_lingmai1b w1_lingmai2a n3_g_will e1_sword_back','石壁忽开 隔涧扎营 一盏茶 石中有声 梁上遗书 蛟纹旧剑'],
 ['雪岭 · 异兽','xc_yao1 xc_yao2 xc_yao3 xc_yao3b xc_yao4 n6_r2_yao','空鸡笼 负孙上山 雪夜衔子 鹿圈爪痕 灵田夜巡 蛇杖来客'],
 ['石敢 · 问刀','n4_kid_1 n4_kid_2a n4_kid_2b n4_kid_3a n4_kid_3b n6_blind_master','赤足叩关 十八铁尺 山门三倒 解刀阶前 辞山 听风教剑'],
 ['州府 · 度牒','xc_gov1 xc_gov2 xc_gov2b xc_gov3 xc_gov4 xc_gov4b','黄纸新令 点册征税 县门木枷 北地征调 归来三人 暗夜送米'],
 ['青崖 · 异兆','n6_comet n6_red_rain n6_hot_crack n6_bell n6_bones n6_rubbing','彗星过顶 红雨沉穗 悬绳入隙 河堤古钟 香案之下 北崖拓印'],
 ['山下 · 岁时','n6_spring_flood n6_spring_fire n6_dragon_boat n6_winter_thief n6_winter_rite n6_new_year','春汛断桥 南坡救火 端午争渡 半袋米 冬至祭祖 岁末归心'],
 ['盐路 · 青崖集','xc_shi1 xc_shi2 xc_shi3 xc_shi4 n6_salt_runner ny_market','马帮问路 岔路茶棚 镖局设卡 青崖成镇 月下私盐 坊市开张'],
].flatMap(([series,ids,names])=>ids.split(' ').map((id,i)=>({series,id,title:names.split(' ')[i],src:'art/scroll/'+id+'.webp'})));
const byID = new Map(scrolls.map(x=>[x.id,x]));
export const special = c => c?.old && c.again?.text ? undefined : byID.get(c?.id);
export const byPicture = new Map(scrolls.map(x=>[x.src,x]));
