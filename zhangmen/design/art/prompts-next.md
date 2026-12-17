# 下一批 30 幅剧情画：缺图清单与 ChatGPT 提示词

## 怎么用（先看这段）
1. 每次给 ChatGPT 3 到 4 幅，别更多（画风会飘）。先把下面「统一画风」那段贴进去，说"以后每幅都按这个画风"；再逐条贴该幅的中文或英文提示词（两种任选，英文通常更稳）。
2. 尺寸：和现有 36 幅一致，约 757x330，比例约 7:3 的宽幅。ChatGPT 若只给 3:2，没关系，我们居中裁。所以：人物脸和关键物件放在画面正中偏上，上下各留 15% 不放重要东西，不要画字、印章、边框。
3. 存成 webp 或 png 都行，文件名用每条「文件名」那一格（卡 id.webp，如 f1_shen_back.webp），放进 zhangmen/art/scroll/ 同级的新文件夹 zhangmen/art/scroll-new/，整批交回即可。我们再压缩、改 scroll.js 登记。
4. 标 [天时] 的 4 幅不对应事件卡，是渡劫界面的"今年天象"配图，文件名 sky_jing / sky_ju / sky_hou / sky_xi，需要程序另接（本批只管画）。
5. 标 [庶务] 的是庶务卡（g2c_*），现在 scroll.js 只认要事卡，需要程序接上才会显示。
6. 同一人物在不同幅里要长得像（以 design/art/style.md 和现有立绘 cast-*.webp 为准，每幅提示词都带上标记，最好把对应立绘当参考图一起传）：沈砚方脸剑眉短须，发髻插木簪，青灰蓝粗布袍，腰侧绳结葫芦，老了白发；阿蘅圆脸爱笑，双丫髻缀黄色小花、红发带，粉褐补丁衣；陆青瘦高年轻，高马尾配红头巾，背剑，眉锐（无疤）；谢孤披散长发微卷，清瘦俊脸，酒红宽袍、袖口暗金松纹，缠布的刀；小满少年，乱发配绿头巾，背竹篓（篓里卷轴和红果枝），浅绿补丁衣；松月盘发插松枝松果发簪，翠珠耳坠，松绿底暗金松纹长袍；钱伯白发白须老人，发髻散，蓝灰补丁袍；葛老干瘦老者，药渍布袍（无立绘，自由发挥）。

### 统一画风（每批开头贴一次）
中文：参照我上传的参考图的画风。国风修仙题材插画，工笔淡彩加厚涂质感，宣纸颗粒纹理，色调以青灰、赭褐、旧麻色为主，仅一两处朱红点缀（红绳、旗、灯笼、红叶），朱红和暖黄合计不超过画面一成。人物穿打补丁、磨毛边的粗布旧衣。远景可见青山、松树、古殿，淡雾。面部画成插画质感，略简化，不要照片感、不要毛孔特写。光源明确（灯、烛、雷、夕阳择一）。宽幅横构图，约 7:3（757x330），人物占画面三分之一到一半。画面里不出现任何文字、印章、边框、水印，不要现代物、西式五官、3D 感。
English: Match the style of my reference image. Chinese xianxia illustration, gongbi light-wash plus painterly texture, visible rice-paper grain, palette of slate blue-grey, ochre-brown and hemp beige, with only one or two small accents of vermilion (red cord, banner, lantern, maple leaf), vermilion and warm yellow together under about 10% of the frame. Patched, frayed coarse-cloth clothing. Distant green mountains, pines, old pavilions in light mist. Faces illustrated and slightly simplified, not photographic, no skin-pore close-ups. One clear light source (lamp, candle, lightning or sunset). Ultra-wide banner, about 7:3 (757x330), figures filling one third to one half of the frame. No text, seals, borders or watermarks; no modern objects, Western facial features or 3D-render look.

## 缺图最严重的几块（统计结果）
- 六位主要人物（沈砚、阿蘅、陆青、小满、谢孤、松月）共约 115 张卡，没有一张专属剧情画，全靠立绘和通用图顶；尤其"离山多年后归来"一整排最催泪的卡。
- 渡劫与飞升：xa_j0 到 xa_j3 共约 20 张卡，只借"雷""心魔"几张通用图，飞升那一关（历代掌门、回头一眼、念名字）完全没画；新加的天时四种天象没有任何图。
- 换代交接：s1_open_* 十几种开场（老掌门咽气、祖师堂被烧、棺木送回、飞升后）只借旧图 story-1、hall-10 等。
- 第二代以后新庶务 g2c_* 共 40 张，全是通用图；卢守一、蔡婆婆、庞老三、白鹭门是最像画的几个。
- 天灾链（xc_zai、w1_tianzai，地动、大旱、瘟疫、孤儿）配的是战争图和路图，对不上。

---
## 一、人物归来与心结（最要紧，1 到 6）

### 1. 沈砚·牌坊下磕头
- 文件名：f1_shen_back.webp　卡 id：f1_shen_back
- 画面：山门牌坊下，鬓角发白的沈砚没进门，朝祖师堂方向跪着磕头，腰间还是那把旧剑，衣裳洗得发白。深秋，傍晚冷光。情绪：愧而不卑。
- 中文：山门石牌坊下，鬓发斑白、方脸剑眉的中年武人沈砚，背对镜头四分之三侧脸，跪在石阶上朝远处祖师堂叩首，腰间一把旧剑，粗布衣洗得发白、袖口磨破；落叶满阶，远处山门与屋脊隐在傍晚冷雾中，他的影子拉得很长。
- English: Under a stone memorial archway at a mountain sect gate, graying, square-jawed swordsman Shen Yan kneels on the steps in three-quarter back view, bowing toward a distant ancestral hall; an old sword at his waist, washed-out patched coarse clothes; fallen autumn leaves on the stairs, cold evening mist, a long shadow.

### 2. 陆青·半夜翻墙
- 文件名：f1_lu_back.webp　卡 id：f1_lu_back
- 画面：深夜山门后墙，陆青翻进来，天衍宗白色剑袍被撕掉一半，把剑解下放在地上，远处山路有追兵火把。情绪：狼狈、认死理。
- 中文：深夜的青崖后墙头，瘦高、眉锐、高马尾配红头巾的陆青刚翻进来，半跪在地，身上白色天衍宗剑袍被撕去半边，双手把长剑平放在地上；墙外山路上隐约几点追兵的火把；冷月、尘土、喘出的白气。
- English: Midnight at the back wall of a mountain sect: lean, sharp-browed swordsman Lu Qing, red headband and high ponytail, has just climbed over and kneels on one knee, half of his white sect sword-robe torn away, laying his sword flat on the ground; a few pursuers' torches glimmer on the road beyond the wall; cold moon, dust, white breath.

### 3. 谢孤·雪夜跪山门
- 文件名：f1_xie_back.webp　卡 id：f1_xie_back
- 画面：大雪夜，谢孤满身是血跪在山门外，双手把一本发黑的册子举过头顶，一只眼发红。情绪：求救、克制。
- 中文：大雪的夜里，山门灯笼下，披散长发、酒红宽袍的谢孤跪在雪地，满身血迹，双手高举一本发黑的旧册子，抬头望向镜头，神情克制；雪地上拖出一道血痕，缠布的长刀横放在身边，灯笼朱红的光映在雪上。
- English: A heavy snowy night under the gate lanterns: Xie Gu with long loose hair, in a wine-red wide-sleeved robe, kneels in the snow soaked in blood, raising a blackened old manual overhead with both hands and looking up, restrained; a trail of blood across the snow, his cloth-wrapped saber laid beside him, vermilion lantern light on the snow.

### 4. 小满·穿白袍回来
- 文件名：f1_man_back.webp　卡 id：f1_man_back
- 画面：小满穿天衍宗白袍，瘦得脱形，在掌门屋里跪着；窗外是青崖旧景。情绪：疲惫、认错。
- 中文：青崖掌门屋内，少年小满穿着天衍宗的白袍（绿头巾已不在），瘦得颧骨都出来了，乱发沾着尘土，背上仍有那只旧竹篓，跪在地上仰头望着画面外的师父，眼里有泪不落；脚上少了一只鞋（像当年他爱掉鞋的样子），窗外是熟悉的青灰旧院落与老松，午后斜光。
- English: Inside the sect leader's room, teenage Xiao Man (messy hair, green headband) in a white robe of a rival sect, gaunt, cheekbones sharp, untidy hair dusty, kneels looking up toward his master out of frame, tears held in his eyes; one shoe missing, as in his old habit; through the window the familiar gray courtyard and an old pine, slanting afternoon light.

### 5. 阿蘅·背药箱回来
- 文件名：f1_heng_back.webp　卡 id：f1_heng_back
- 画面：阿蘅背着半人高的药箱进门，放下箱子揉肩，笑；手上全是茧。春天，门口一树花。情绪：重逢、轻松。
- 中文：春天的山门内，圆脸爱笑的阿蘅刚把半人高的药箱从背上卸到地上，一手揉着酸痛的肩，抬头笑；双丫髻缀黄色小花、红发带，粉褐补丁衣，双手布满采药磨出的茧，箱子边挂着干草药和一只小铜铃；背景是开花的老树和灰瓦。
- English: Spring inside the sect gate: round-faced, cheerful Heng has just set a waist-high medicine chest on the ground, rubbing her sore shoulder with one hand and looking up with a smile; twin hair buns with small yellow flowers and a red ribbon, patched pink-brown clothes, calloused hands from herb picking, dried herbs and a small bronze bell hanging off the chest; a blossoming old tree and gray tile roofs behind.

### 6. 松月·镇口受刺
- 文件名：f1_song_hurt.webp　卡 id：f1_song_hurt
- 画面：松月躺在床上，脸白如纸，胸口缠着布条，仍撑着说话；窗边放着一把素剑。情绪：倔强。
- 中文：简朴的客房里，松月靠在枕上（挽发，松枝发簪，松绿底长袍搭在床边），脸白如纸，胸口缠着渗血的布条，眉目清冷，仍直直看着画面外，嘴唇微动像在说“别沾手”；床边一盏油灯，窗边立着一把素剑，药碗冒着热气。
- English: In a plain guest room, Songyue (hair pinned up with a pine-branch hairpin, pine-green robe draped beside the bed) leans on a pillow, face pale as paper, chest bound with blood-stained cloth, cold clear eyes fixed on someone out of frame as if saying "stay out of it"; an oil lamp at the bedside, a plain sword by the window, a bowl of steaming medicine.

---
## 二、渡劫与飞升（7 到 10）

### 7. 飞升·历代掌门列队
- 文件名：xa_j3_heart.webp　卡 id：xa_j3_heart
- 画面：祖师堂前，历代掌门一个个走出来站成一排，有拄拐的、半边焦黑的；最后一位是前任，开口问话。打坐的掌门在画面近处背影。情绪：肃穆、压抑。
- 中文：夜里的祖师堂门口，历代掌门的半透明身影一字排开：旧式道袍的、拄拐的、半边身子焦黑的，最前方是掌门的前任，神情疑问；近景是盘坐蒲团上的现任掌门背影，肩头微垂；魂灯青白的光，香烟缭绕。
- English: Night at the ancestral hall doorway: semi-translucent ghostly figures of past sect leaders stand in a line—old-style robes, one leaning on a cane, one half-scorched—the predecessor at the front with a questioning look; in the foreground the current leader sits cross-legged on a cushion seen from behind, shoulders slightly bowed; pale blue-white soul-lamp glow, drifting incense smoke.

### 8. 飞升·回头一眼
- 文件名：xa_j3_outer.webp　卡 id：xa_j3_outer
- 画面：光柱从天降下，掌门脚已离地，院里弟子跪了一地，有人在哭喊；画面里能认出沈砚或阿蘅的脸在人群里。情绪：不舍。
- 中文：强烈的白金光柱自云间落下，掌门（背影，道袍飘起）脚尖已离地数寸，缓缓升起；脚下庭院里跪满弟子，有人伸手哭喊，人群中一个白发的老人仰头最用力；光里尘埃与落叶一同上升。
- English: A blinding white-gold pillar of light descends from the clouds; the sect leader, seen from behind with robes lifting, has risen a few inches off the ground; kneeling disciples fill the courtyard below, some reaching out and crying, a white-haired elder looking up hardest; dust and leaves rise in the light.

### 9. 飞升·天上念名字
- 文件名：xa_j3_thunder.webp　卡 id：xa_j3_thunder
- 画面：夜空裂开一道口，祖师堂里魂灯一盏盏灭；轮到掌门，最后一盏在抖。情绪：敬畏。
- 中文：夜空裂出一道金边口子，云层向两侧翻开；下方祖师堂内一排魂灯，大半已经熄灭，只剩最后两盏，其中一盏火苗抖得厉害；一个人影立在堂前台阶上仰头静听，背影渺小。
- English: A seam of gold-edged light splits the night sky, clouds rolled back; below, in the ancestral hall a row of soul lamps, most already extinguished, only two left, one flame trembling; a small figure stands on the hall steps looking up in silence.

### 10. 结婴·紫雷众人围观
- 文件名：xa_j2_thunder.webp　卡 id：xa_j2_thunder
- 画面：紫色天雷压顶，四面山头站满观望的人（天衍宗白袍、盟里的人、散修）；钱伯抖着手在院里问开不开大阵。情绪：压迫、被围观。
- 中文：紫色的雷云压在青崖顶上，一道紫雷劈落；四面山头剪影般站满观望的人，白袍的、青袍的、散修，各自一团；院中白发白须的老账房钱伯抖着手指向护山大阵的阵眼，回头问话；整幅偏紫灰色，雷光把人脸照得发白。
- English: Violet storm clouds crush the sect's peak and a purple lightning bolt strikes; the surrounding hilltops are lined with silhouetted spectators in white robes, blue robes, wandering cultivators; in the courtyard, white-haired, white-bearded old bookkeeper Qian Bo, trembling, points at the guardian-array core and looks back asking; the whole scene in purple-gray, lightning making faces pale.

---
## 三、天时四象（11 到 14，[天时]，文件名 sky_*）

### 11. 天净（利于渡劫）
- 文件名：sky_jing.webp　卡 id：无（渡劫界面）
- 画面：北边天空干净高远，星河清晰，青崖顶静静；只一个人影坐在崖边。
- 中文：夜晚的青崖山顶，北边天空澄澈无云，星河清晰得像泼开的银粉，远山轮廓清楚；崖边一个小小的打坐人影，安静；整体偏冷青与深蓝，一点暖灯。
- English: Night on the sect peak: the northern sky perfectly clear and cloudless, the Milky Way crisp like spilled silver dust, distant mountains sharply outlined; a tiny meditating figure at the cliff edge; cool teal and deep blue with one point of warm lamplight.

### 12. 云聚
- 文件名：sky_ju.webp　卡 id：无
- 画面：北边的云一层层聚拢，还没有雷，低低压向山头；院里晾的衣服被风吹起。
- 中文：黄昏，北方天边的云一层层堆叠、聚拢，像厚墙缓缓推来，尚无闪电；山门院里晾着的衣物被风鼓起，一个弟子抬头望天；光线灰黄，空气闷。
- English: Dusk: layers of cloud pile up on the northern horizon like a slow wall, no lightning yet; laundry on lines in the sect courtyard billows in the wind, a disciple looks up; gray-yellow light, oppressive air.

### 13. 雷厚（劫重）
- 文件名：sky_hou.webp　卡 id：无
- 画面：北边雷云压得极低，夜夜闷雷，云底有暗红电光，山上松树倒伏般弯曲。
- 中文：深夜，北边雷云低得几乎贴着山脊，云层里闪着暗红与铅灰的电光；山门屋瓦被风吹得发亮，老松剧烈弯向一侧；窗里灯火星星点点，全部紧闭。
- English: Deep night, thunderheads so low they almost graze the northern ridge, dull crimson and leaden flashes inside the clouds; roof tiles gleam in the wind, old pines bent hard to one side; small lit windows, all shuttered.

### 14. 雷稀
- 文件名：sky_xi.webp　卡 id：无
- 画面：雷声渐稀，云散成薄絮，天边一线微亮；弟子在院里扫积水。
- 中文：清晨，北边残云散成薄絮，天边有一线微亮，只有极远处偶尔一点闪光；院中积水映着天色，一个弟子拿扫帚扫水；整体偏淡灰蓝，带一点疲惫后的安静。
- English: Early morning: leftover clouds in the north thin into wisps, a faint line of light on the horizon, only a distant flicker; puddles in the courtyard reflect the sky, a disciple sweeping water with a broom; pale gray-blue, a tired calm.

---
## 四、换代交接（15 到 18）

### 15. 老掌门掰拢你的手
- 文件名：s1_open_master.webp　卡 id：s1_open_master
- 画面：老掌门躺在榻上，把掌门令塞进你手心，一根根掰拢你的手指。近景两双手。情绪：托付。
- 中文：昏暗屋内，老掌门枯瘦的手握着一块旧木质掌门令，塞进年轻人的手心，并一根根掰拢对方手指；背景是榻上老人闭上的眼与花白的须，窗纸透进黄昏微光；特写偏手部，色调暖黄带灰。
- English: A dim room: an old leader's gaunt hand presses a worn wooden token into a younger person's palm and folds the fingers shut one by one; behind, the old man's closed eyes and white beard on the sickbed, dusk light through paper windows; close-up on the hands, warm yellow with gray.

### 16. 祖师堂只剩焦柱
- 文件名：s1_open_l100.webp　卡 id：s1_open_l100
- 画面：祖师堂烧得只剩四根焦黑柱子，库房门被劈成两半，地上碎灵石，守山弟子跪在门槛上。情绪：劫后。
- 中文：清晨冷雾中，祖师堂只剩四根焦黑的立柱和塌下的瓦砾，旁边库房的门被劈成两半，地上散落几块碎灵石和一滩渗进砖缝的暗血；一名年轻守山弟子跪在残门槛上低头，手里握着断剑。
- English: Cold dawn mist: the ancestral hall reduced to four charred pillars and fallen tiles, the storehouse door next to it split in half, shards of spirit stones scattered and dark blood seeped between the bricks; a young gatekeeper disciple kneels on the broken threshold with head lowered, gripping a snapped sword.

### 17. 天衍宗抬棺送回
- 文件名：s1_open_m100.webp　卡 id：s1_open_m100
- 画面：八个人抬着钉死的棺木停在灵前，天衍宗使者神色沉痛，放下一份奠仪。情绪：虚伪的哀悼。
- 中文：灰白的灵堂前，八名白袍人抬着一口钉得严严实实的黑棺，天衍宗使者立在灵前，面带哀色，手里捧一封奠仪，眼神却冷；青崖弟子披麻站在两侧，神情僵硬；白幡和纸钱。
- English: In front of a gray-white mourning hall, eight white-robed bearers set down a black coffin nailed shut; a sect envoy stands before the altar with a sorrowful face, holding a condolence envelope, eyes cold; hemp-clad disciples of the local sect stand stiffly on both sides; white banners and paper money.

### 18. 飞升后晒烫的青石板
- 文件名：s1_open_up.webp　卡 id：s1_open_up
- 画面：飞升之后，青崖顶石板还带着余温，钱伯把掌门令推过来，眼眶红；远处山下有人在窥望。情绪：荣光与负担。
- 中文：飞升次日清晨，青崖顶的青石板微微发亮，像还带着光的余温；账房钱伯站在石板上，双手捧着掌门令推向画面外，眼睛红着；远处山路上有几个陌生人驻足往山上张望。
- English: The morning after an ascension: the bluestone slabs of the peak still faintly glowing with leftover warmth; old bookkeeper Qian Bo, red-eyed, offers the leader's token with both hands toward the viewer; a few strangers pause on the distant mountain road, peering up.

---
## 五、第二代以后的新庶务（19 到 24，[庶务]）

### 19. 蔡婆婆扫旧院
- 文件名：g2c_blind.webp　卡 id：g2c_blind
- 画面：瞎眼的蔡婆婆摸着墙去扫前任掌门住过的小院，额头包着布。清晨。情绪：固执的深情。
- 中文：天刚蒙蒙亮，眼睛全瞎的蔡婆婆一手扶着土墙，一手拿着旧扫帚，一步步摸向一座空着的小院；额头缠着一块渗血的布，院里落叶满地，门楣上已无人住的旧灯笼。
- English: Just before sunrise, blind old Granny Cai steadies herself on a mud wall with one hand and carries a worn broom with the other, groping toward an empty small courtyard; a bloodied cloth wrapped around her forehead, leaves fill the yard, an old lantern hangs unlit.

### 20. 清明坟前的陌生妇人
- 文件名：g2c_stranger.webp　卡 id：g2c_stranger
- 画面：清明，一个四十来岁的妇人在后山坟前烧纸、摆糯米糕，守坟的老耿站在远处看。情绪：谜。
- 中文：清明细雨，后山一座石碑前，四十来岁的朴素妇人蹲着烧纸，旁边摆着一碟糯米糕；远处松树下守坟老人老耿拄着锄头远远看着；纸灰被风吹起，色调潮灰带一点暖火光。
- English: Qingming drizzle: before a stone tomb on the back hill a plain woman in her forties kneels burning paper, a plate of glutinous rice cakes beside her; far off under a pine the old gravekeeper leans on a hoe watching; paper ash rising in the wind, damp gray with warm firelight.

### 21. 卢守一的空条凳
- 文件名：g2c_seat.webp　卡 id：g2c_seat
- 画面：饭堂窗边条凳落灰，老弟子卢守一每天多打一碗饭搁在凳前。情绪：想念。
- 中文：傍晚的饭堂，窗边一张落了灰的旧条凳，凳前摆着一碗尚冒热气的饭；白发的老弟子卢守一端着自己的碗，坐在不远处低头吃，目光却落在那碗饭上；光从窗格斜射进来。
- English: Dining hall at dusk: a dusty old bench by the window with a bowl of still-steaming rice set before it; white-haired elder disciple Lu Shouyi sits nearby eating from his own bowl, eyes on the other bowl; light slants through the window lattice.

### 22. 卢守一的棺材
- 文件名：g2c_coffin.webp　卡 id：g2c_coffin
- 画面：七十岁的卢守一雇人把自己买的柏木棺材抬上山，停在柴房口。情绪：荒诞而郑重。
- 中文：山路上，两个脚夫扛着一口新柏木棺材往山门走，后面跟着七十岁的老弟子卢守一，背着手，神情郑重；路边的弟子目瞪口呆；秋天，柴房堆在一旁。
- English: On the mountain road two porters carry a new cypress coffin toward the sect gate, followed by seventy-year-old elder disciple Lu Shouyi, hands clasped behind him, solemn; disciples by the road stare, mouths open; autumn, a woodshed stacked with firewood nearby.

### 23. 庞老三求葬坟边
- 文件名：g2c_burial.webp　卡 id：g2c_burial
- 画面：庞老三的侄子跪在戒律堂门口，求把叔叔葬在前任掌门坟边；严守拙翻着门规。情绪：两难。
- 中文：戒律堂门前，披麻的青年跪在石阶上，膝下压着湿透的衣摆；堂内戒律执事严守拙手拿门规书册，眉头紧锁，看着他；院外远处后山坡的松影与几块石碑；阴天细雨。
- English: In front of the discipline hall, a hemp-clad young man kneels on the steps, his wet hem under his knees; inside, the stern disciplinarian Yan Shouzhuo holds the rule book, frowning down at him; far beyond, pine shadows and tomb stones on the back slope; overcast drizzle.

### 24. 溪边两派孩子钓鱼
- 文件名：g2c_fishing.webp　卡 id：g2c_fishing
- 画面：青崖外门弟子和白鹭门小弟子并排在溪边钓鱼，被巡山的撞见。情绪：温暖的反差。
- 中文：夏日溪边，一个青崖灰袍少年和一个白鹭门白衣少年并肩坐在石头上钓鱼，笑着分一块饼；远处巡山弟子刚拨开树丛，愣在原地；水光、竹竿与蜻蜓。
- English: A summer stream: a gray-robed youth of the home sect and a white-clad youth of the rival Egret Gate sit side by side on a rock fishing and sharing a flatbread, laughing; far off a patrolling disciple has just parted the bushes and freezes; sparkling water, bamboo rods, dragonflies.

---
## 六、人物线的补缺（25 到 28）

### 25. 谢孤·右手边多一副碗筷
- 文件名：p3_xie_bowl.webp　卡 id：p3_xie_bowl
- 画面：红了一半的树下，谢孤把缠布的刀放在门槛外，站在门口看案上的碗。秋天。情绪：感念。
- 中文：秋日后山禁地入口，红了一半的枫树下，披散长发、酒红袍的谢孤把缠布的长刀搁在门槛外，站在门口，目光落在屋内案上的一只粗瓷碗；屋内暖黄，屋外冷红，他的半边身子在光里，半边在影里。
- English: Autumn at the forbidden hill's entrance beneath a half-reddened maple: Xie Gu (long loose hair, wine-red robe) has laid his cloth-wrapped saber outside the threshold and stands in the doorway looking at a plain ceramic bowl on the desk inside; warm yellow inside, cold red outside, half of him in light, half in shadow.

### 26. 谢孤·出山替青崖挡盟
- 文件名：f1_xie_shield.webp　卡 id：f1_xie_shield
- 画面：山门口三十多个正道盟的人堵着，谢孤擦好刀站在掌门屋外，转身向门外走。情绪：决绝。
- 中文：山门外石阶上，三十多名正道盟的人持剑围成半圆，旗帜猎猎；酒红袍、披散长发的谢孤一人从门内走出，刀已擦亮，背影挺直，身后掌门屋的门半开；逆光，阴云。
- English: On the stone steps outside the gate, thirty-odd orthodox-alliance men with swords form a half-circle, banners flapping; Xie Gu, long loose hair and wine-red robe, steps out alone, saber freshly polished, back straight, the leader's door ajar behind him; backlit, overcast.

### 27. 沈砚·白发想回老家
- 文件名：f1_shen_old.webp　卡 id：f1_shen_old
- 画面：白发苍苍的沈砚站在掌门屋，手里捏着一张发黄的路引，想去看村口槐树。情绪：告别。
- 中文：黄昏的掌门屋门口，满头白发的老沈砚站着，手里捏着一张发黄的路引，目光望向窗外远方；窗外淡淡的暮山与一棵想象中的老槐树的虚影；他的旧剑挂在墙上不再背。
- English: Dusk at the leader's doorway: Shen Yan, completely white-haired and old, holds a yellowed travel permit, gazing out toward the distance; faint dusk mountains outside and the ghost-like shape of an old locust tree; his old sword hangs on the wall, no longer worn.

### 28. 陆青·断两指仍提剑
- 文件名：f1_lu_hurt.webp　卡 id：f1_lu_hurt
- 画面：黑松岭，陆青刚砍翻五人，右手缠布渗血，剑已换到左手。情绪：硬气。
- 中文：黑松岭阴森的林地，陆青站在倒伏的几名劫道散修之间，右手缠着渗血的布条，已把长剑换到左手，眉锐目冷，喘着白气；松针和血迹，雾里透出一点冷光。
- English: Gloomy Black Pine Ridge: Lu Qing stands among several fallen bandit cultivators, right hand wrapped in blood-soaked cloth, sword already switched to his left, sharp brows and cold eyes, breathing white mist; pine needles and blood, a thin cold light through fog.

---
## 七、天灾链（29 到 30）

### 29. 引水还是保井
- 文件名：xc_zai4.webp　卡 id：xc_zai4
- 画面：大旱，后山泉眼改道，水从山下王家村的井里冒出来；钱伯和弟子站在龟裂的灵田边，往山下那口井望。情绪：两难。
- 中文：龟裂的灵田边，钱伯和几个弟子拿着锄头站着，一起望向山下村口的一口石井，井边挤满提桶的村民；天空刺眼发白，田土裂成龟背纹，一株枯苗倒向裂缝。
- English: Beside cracked spirit fields, Qian Bo and several disciples with hoes look down at a stone well at the village below, villagers crowding it with buckets; the sky glaring white, soil split like turtle shell, a withered seedling toppled into a crack.

### 30. 四十个孩子留在山上
- 文件名：w1_tianzai2a.webp　卡 id：w1_tianzai2a
- 画面：入冬，瘟疫退后，里正带着四十多个失去爹娘的孩子站在山门，请求留下。情绪：沉重的希望。
- 中文：初冬的山门前，山下里正搓着手，身后挤着四十多个衣衫单薄的孩子，大小不一，有的牵着更小的；他们脸冻得发红，眼睛却一齐望向山门里的人；背景是山脚下新添的一片小坟。
- English: Early winter at the sect gate: the village headman rubs his hands, behind him crowd forty-odd thinly clad children of all sizes, some holding smaller ones' hands, faces red with cold, all eyes fixed on whoever stands inside; behind them at the foot of the hill a field of new small graves.

---
## 备注（我没拿准的）
- 人物特征已按 style.md 和 cast-*.webp 立绘校正。原稿里的"陆青左眼角疤""谢孤黑衣额发遮眼、一只眼红""阿蘅杏眼木簪""松月素白道袍""钱伯驼背山羊须"与立绘冲突，已删。
- 出图时务必把对应 cast-*.webp 立绘一起上传当参考图。

---
## 八、要改的 5 幅（已有图的小修，来自 review-36.md）

把原图（art/scroll/<id>.webp）上传给 ChatGPT，说"保持原图构图和画风，只改下面这点"。

- lg_chang3a（常顺马厩里手在抖）：脸太像照片。改："面部画成插画质感，略简化，减少皱纹与毛孔，其余不变。"
- lg_chang5（常顺递册子）：特写太近太真。改："半身构图而非大特写，面部插画质感，不要摄影感，册子仍在双手递出。"
- lg_ji5b（纪长川提棋盘）：缺空袖。改："他的右袖空荡荡地垂着/掖在腰带里，只用左手拎着旧棋盘，其余不变。"
- lg_teng5（滕七之妻跪山门）：表情不对。改："天刚蒙蒙亮，妇人抱着孩子跪在山门外石阶上，满脸泪痕，神情焦急，孩子手里攥着一根草茎，不要笑。"
- lg_wen4c（阵里困着劫修）：画成了闻九被绑。改："雾气弥漫的石阵，一个穿深色劫修衣的金丹修士被困在中间，鞋磨穿，疲惫、嗓子喊哑，岩石上插着竹签，晨雾未散。"
