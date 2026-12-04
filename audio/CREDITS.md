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
| rg-yangchun.mp3 | 阳春 | Richard Guo（理查锅） | 同上（免费用于商业/非商业游戏，可剪辑循环；须署名"Music by Richard Guo"） | 少年（第一章） | https://richardguo.itch.io/chines-style-bgm |
| rg-huangque.mp3 | 黄雀在后 | 同上 | 同上 | 灭门夜/大难 | 同上 |
| rg-heidongdong.mp3 | 那边黑洞洞 | 同上 | 同上 | 灭门夜/大难 | 同上 |
| hitctrl-jade-throne.mp3 | Views From Atop the Jade Kings Throne | HitCtrl | CC BY 3.0（须署名作者，注明许可并链接；本作做了响度与淡入淡出处理） | 天裂终局 | https://opengameart.org/content/views-from-atop-the-jade-kings-throne |
| tozan-asianoriental2.mp3 | Asianoriental2 | Tozan | CC0 1.0（无需署名） | 江湖行路 | https://opengameart.org/content/asianoriental2 |

## 处理方式

全部只做技术处理：转成 MP3（112 kbps）、两遍 loudnorm 统一到 -18 LUFS（真峰值 ≤ -1.5 dBTP）、去掉文件里的元数据。没有剪辑、没有改编。乌鸦 Producer 与 BiteMe 的曲子从原包 WAV 转出；Misty Mountains 从作者上传的 OGG 转出。

2026-12-04 新增的五首（阳春、黄雀在后、那边黑洞洞、Views From Atop the Jade Kings Throne、Asianoriental2）另加了首尾淡入淡出（开头 0.3 秒；结尾 Richard Guo 三首 1.5 秒、OpenGameArt 两首 1 秒），其余同上，旋律、配器、长度都没动。Richard Guo 三首从原包 WAV 转出（许可允许剪辑、循环）；HitCtrl 与 Tozan 两首从 OpenGameArt 上作者上传的 OGG 转出。CC BY 3.0 要求注明改动：对 Jade Kings Throne 的改动只有上述响度统一、淡入淡出和转码。

## 署名格式（菜单"音乐来源"）

- Music by 乌鸦Producer：画桥雨下、从此江渚春水尽、姽婳剑歌、故敌愁（crowbacillus.itch.io）
- Music by Richard Guo：糖葫芦、碧波茗、剑侠无双、仙愁、寒夜雪、磅礴、阳春、黄雀在后、那边黑洞洞（richardguo.itch.io）
- "RPG - Misty Mountains" by HitCtrl，CC BY 3.0（opengameart.org/content/rpg-misty-mountains）
- "Views From Atop the Jade Kings Throne" by HitCtrl，CC BY 3.0，响度与淡入淡出有改动（opengameart.org/content/views-from-atop-the-jade-kings-throne）
- Lotus Pond — BiteMe Games（CC0）
- Asianoriental2 — Tozan（CC0，可不署名，写上以示感谢）

CC BY 3.0 原文：https://creativecommons.org/licenses/by/3.0/

## 看过但没用的

- alkakrab《Free 20 Asian Fantasy Tracks》：免费商用，但许可写明"用在开源游戏里要先联系作者取得许可"。本作放在 GitHub 上、网页公开发布，算不算"开源"说不清，为免授权纠纷先没用；作者想用可以发邮件问。
- OpenGameArt 上 Tozan 的其他几首（koto、尺八、三味线）偏日本风；Spring Spring 等几首是 CC BY-SA 或合成器味重；Richard Guo 的《剑拔弩张》《酸》《学舌》节奏偏密或太短。
