// 顺序只用于画册，配画始终按完整事件编号，避免串到另一条分支。
export const scrolls = [
 ['滕七 · 水碾', 'lg_teng1 lg_teng2a lg_teng3 lg_teng6 lg_teng8','断碾杆 一袋面 洪夜撑篙 半盏茶 旧物归山'],
 ['常顺 · 铜钥匙','lg_chang1 lg_chang3a lg_chang3b lg_chang4a lg_chang5 lg_chang7','卷好的铺盖 马厩惊觉 雪压茶棚 守门 外门名册 钥匙犹温'],
 ['纪长川 · 隔河','lg_ji1 lg_ji2 lg_ji3a lg_ji4b lg_ji5b lg_ji6e','末席铜钱 猎户门前 旧袍 断墙下 棋盘结盟 未完之局'],
 ['闻九 · 竹签','lg_wen1 lg_wen2a lg_wen3 lg_wen4a lg_wen4c lg_wen6a','满头草屑 屋顶阵图 璇玑玉牌 夜半来报 困阵 檐上白发'],
 ['青崖 · 众生','p11_wb_list p11_wb_qin p11_wb_kiln p11_wl_bell p11_wpu_lu p11_wg_kitchen','蓝皮旧账 秦家来客 窑灰 铜钟 抱剑 菜汤'],
 ['旧事 · 余波','p10_w_yw1a p10_w_yw2a p8_first_xie_took p8_first_song_qs p8_fox_leaf g4_reform2','夜访 牌位前 护心丹 一线之隔 红叶 麻绳'],
 ['滕七 · 水路','lg_teng2b lg_teng4a lg_teng4b lg_teng5b lg_teng7a lg_teng7b','红手印 两尾腌鱼 退回的运单 一纸担保 还情 门槛之外'],
 ['常顺 · 外门','lg_chang2a lg_chang2b lg_chang4c lg_chang6a lg_chang6b lg_chang8','廊下候见 茶棚来客 七人联名 卸钥 匆匆半盏 一摞考卷'],
 ['纪家 · 铜钱','lg_ji3b lg_ji4 lg_ji5a lg_ji5c lg_ji6a lg_ji6d','新袍 围山七日 云舟请辞 渡口索钱 灵前叩首 剑堂白鬓'],
 ['闻九 · 阵眼','lg_wen2b lg_wen4b lg_wen6b lg_wen6c lg_wen7','里正来访 断崖之缺 重见旧檐 山门外 最后一签'],
 ['故人 · 后来','lg_wen8 lg_ji6b lg_ji6c lg_ji7 p11_wl_early p11_wm_teller','小蒿拓图 狼烟再起 随信一钱 同席 玉扳指 铁嘴张'],
 ['药谷 · 两难','p10_w_yw0 p10_w_yw1b p10_w_yw2b p11_wm_gate p11_wpu_two p11_wg_spring','药田分界 紫参劫 百草另立 山门问剑 一副药引 称泥'],
 ['盟会 · 风波','w1_dabi0 w1_dabi1a w1_dabi1b w1_dabi2a w1_dabi2b w1_zhengmo0','朱红名帖 夜半薄礼 台上哄笑 第四十招 榜尾 北上征令'],
 ['山海 · 奇遇','w1_mijing0 w1_mijing1a w1_mijing1b w1_mijing2a w1_mijing2b w1_lingmai0','双玉牌 石殿封门 怀简夜奔 闭门密议 雾中来客 鹰嘴涧'],
].flatMap(([series,ids,names])=>ids.split(' ').map((id,i)=>({series,id,title:names.split(' ')[i],src:'art/scroll/'+id+'.webp'})));
const byID = new Map(scrolls.map(x=>[x.id,x]));
// 画里季节分明、卡却不限季节的：只在这个季节用专属画，别的季节用原配图（0春 1夏 2秋 3冬）
const SEASON_ONLY = { p8_fox_leaf: 2, lg_chang3b: 3, w1_zhengmo0: 3, lg_ji5a: 0, lg_ji6e: 0, p10_w_yw1b: 2, p11_wl_early: 2 };
// 可以在几个季节出的（w1_lingmai0 枯芦苇：秋冬）
const SEASON_SOME = { w1_lingmai0: [2, 3] };
// 看选过哪句：lg_chang7 只在 6a（门房线）配画，6b（茶棚线）不配
let picks = null, lastEnd = null;
export const setScrollMeta = (m) => { picks = m?.picks || null; lastEnd = m?.lastEnd ?? null; };
let season = null;
export const setScrollSeason = (n) => { season = n; };
export const special = c => c?.old && c.again?.text ? undefined
  : (SEASON_ONLY[c?.id] != null && season != null && season !== SEASON_ONLY[c.id]) ? undefined
  : (SEASON_SOME[c?.id] && season != null && !SEASON_SOME[c.id].includes(season)) ? undefined
  : (c?.id === 'lg_chang7' && picks && !picks.lg_chang6a) ? undefined
  // 灵堂缟素图：前任飞升、入魔没有灵堂，不配
  : (c?.id === 'p8_first_song_qs' && lastEnd && lastEnd !== 'jie') ? undefined : byID.get(c?.id);
export const byPicture = new Map(scrolls.map(x=>[x.src,x]));
