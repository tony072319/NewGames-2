// 顺序只用于画册，配画始终按完整事件编号，避免串到另一条分支。
export const scrolls = [
 ['滕七 · 水碾', 'lg_teng1 lg_teng2a lg_teng3 lg_teng5 lg_teng6 lg_teng8','断碾杆 一袋面 洪夜撑篙 草茎 半盏茶 旧物归山'],
 ['常顺 · 铜钥匙','lg_chang1 lg_chang3a lg_chang3b lg_chang4a lg_chang5 lg_chang7','卷好的铺盖 马厩惊觉 雪压茶棚 守门 外门名册 钥匙犹温'],
 ['纪长川 · 隔河','lg_ji1 lg_ji2 lg_ji3a lg_ji4b lg_ji5b lg_ji6e','末席铜钱 猎户门前 旧袍 断墙下 棋盘结盟 未完之局'],
 ['闻九 · 竹签','lg_wen1 lg_wen2a lg_wen3 lg_wen4a lg_wen4c lg_wen6a','满头草屑 屋顶阵图 璇玑玉牌 夜半来报 困阵 檐上白发'],
 ['青崖 · 众生','p11_wb_list p11_wb_qin p11_wb_kiln p11_wl_bell p11_wpu_lu p11_wg_kitchen','蓝皮旧账 秦家来客 窑灰 铜钟 抱剑 菜汤'],
 ['旧事 · 余波','p10_w_yw1a p10_w_yw2a p8_first_xie_took p8_first_song_qs p8_fox_leaf g4_reform2','夜访 牌位前 护心丹 一线之隔 红叶 麻绳'],
].flatMap(([series,ids,names])=>ids.split(' ').map((id,i)=>({series,id,title:names.split(' ')[i],src:'art/scroll/'+id+'.webp'})));
const byID = new Map(scrolls.map(x=>[x.id,x]));
// 画里季节分明、卡却不限季节的：只在这个季节用专属画，别的季节用原配图（0春 1夏 2秋 3冬）
const SEASON_ONLY = { p8_fox_leaf: 2, lg_chang3b: 3 };
let season = null;
export const setScrollSeason = (n) => { season = n; };
export const special = c => c?.old && c.again?.text ? undefined
  : (SEASON_ONLY[c?.id] != null && season != null && season !== SEASON_ONLY[c.id]) ? undefined : byID.get(c?.id);
export const byPicture = new Map(scrolls.map(x=>[x.src,x]));
