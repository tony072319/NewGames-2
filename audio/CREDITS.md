# 背景音乐来源

按情绪分池，配置在 `content/music.json`；播放逻辑在 `src/ui/sound.js`。

| 文件 | 曲名 | 作者 | 许可 | 情绪 | 来源 |
|---|---|---|---|---|---|
| lotus-pond.mp3 | Lotus Pond (Loop) | BiteMe Games | CC0 1.0（无需署名） | 市井 | https://bitemegames.itch.io/chinese-game-music |
| wuxia-1.mp3 | 画桥雨下 | 乌鸦 Producer（Crowbacillus） | 免费商用，须署名"Music by 乌鸦Producer"，不得改编、不得单独转售 | 江湖行路 | https://crowbacillus.itch.io/crows-free-commercial-music-pack-chinese-style-music-pack |
| wuxia-2.mp3 | 从此江渚春水尽（氛围版） | 同上 | 同上 | 山野清寂、宗门 | 同上 |
| wuxia-3.mp3 | 姽婳剑歌 | 同上 | 同上 | 剑气对峙 | 同上 |
| wuxia-4.mp3 | 故敌愁 | 同上 | 同上 | 离别哀思 | 同上 |
| rg-tanghulu.mp3 | 糖葫芦 | Richard Guo（理查锅） | 免费用于商业/非商业游戏，可剪辑循环；须署名"Music by Richard Guo"；不得单独转售、转传或上架素材商店 | 市井 | https://richardguo.itch.io/chines-style-bgm |
| rg-biboming.mp3 | 碧波茗 | 同上 | 同上 | 山野清寂 | 同上 |
| rg-jianxia.mp3 | 剑侠无双 | 同上 | 同上 | 剑气对峙 | 同上 |
| rg-xianchou.mp3 | 仙愁 | 同上 | 同上 | 离别哀思 | 同上 |
| rg-hanyexue.mp3 | 寒夜雪 | 同上 | 同上 | 灭门夜/大难 | 同上 |
| rg-pangbo.mp3 | 磅礴 | 同上 | 同上 | 天裂终局 | 同上 |
| hitctrl-misty-mountains.mp3 | RPG - Misty Mountains | HitCtrl | CC BY 3.0（须署名作者，注明许可并链接） | 宗门肃穆 | https://opengameart.org/content/rpg-misty-mountains |

## 处理方式

全部只做技术处理：转成 MP3（112 kbps）、两遍 loudnorm 统一到 -18 LUFS（真峰值 ≤ -1.5 dBTP）、去掉文件里的元数据。没有剪辑、没有改编。乌鸦 Producer 与 BiteMe 的曲子从原包 WAV 转出；Misty Mountains 从作者上传的 OGG 转出。

## 署名格式（菜单"音乐来源"）

- Music by 乌鸦Producer：画桥雨下、从此江渚春水尽、姽婳剑歌、故敌愁（crowbacillus.itch.io）
- Music by Richard Guo：糖葫芦、碧波茗、剑侠无双、仙愁、寒夜雪、磅礴（richardguo.itch.io）
- "RPG - Misty Mountains" by HitCtrl，CC BY 3.0（opengameart.org/content/rpg-misty-mountains）
- Lotus Pond — BiteMe Games（CC0）

CC BY 3.0 原文：https://creativecommons.org/licenses/by/3.0/
