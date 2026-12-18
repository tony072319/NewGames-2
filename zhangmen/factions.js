// ids 是已编入 EXTRA 的相关帖子。flags 只记实际写入的往事，不能从缺少标记推断另一条结局。
export const factions = [
  {
    name: '青崖派',
    desc: '山上有祖师堂、藏经阁，山下有条引水渠。晨钟一响，内外门弟子各有各的功课。',
    ids: ['lg_teng1', 'lg_teng3', 'lg_chang1', 'lg_chang2a', 'lg_chang5', 'lg_chang7', 'lg_chang8', 'lg_wen1', 'lg_wen8', 'g4_reform', 'g4_reform2', 'g4_name_book', 'p11_wb_list', 'p11_wl_bell', 'p11_wg_kitchen'],
    flags: {
      c_lg_teng_good: '山洪那夜，青崖扒堤泄水救村。',
      c_lg_teng_bad: '山洪那夜，青崖先保了灵田。',
      c_lg_chang_rule: '应常顺之请，外门有了大考。',
      c_g4_oldcourt: '庞守一搬到山腰，立了守规堂。'
    }
  },
  {
    name: '栖云剑派',
    desc: '与青崖隔河相望。论剑会上，两家年轻掌门挤在末席，纪长川在指节间翻着一枚铜钱。',
    ids: ['lg_ji1', 'lg_ji2', 'lg_ji3a', 'lg_ji3b', 'lg_ji4', 'lg_ji4b', 'lg_ji5a', 'lg_ji5b', 'lg_ji5c', 'lg_ji6a', 'lg_ji6b', 'lg_ji6c', 'lg_ji6d', 'lg_ji6e', 'lg_ji7'],
    flags: {
      c_lg_ji_1: '论剑会末席，结识纪长川。',
      c_lg_ji_son: '从栖云山带回了纪云舟。',
      c_lg_ji_meng: '两家结盟，盟约刻进祖师堂。',
      c_lg_ji_stay: '纪云舟十七岁那年，青崖留他在山上。'
    }
  },
  {
    name: '天衍宗',
    desc: '大宗门，管事常带着盟书上山。山界上的矿脉、落霞台上的座次，处处见得着天衍的人。',
    ids: ['g2_ty_again', 'g2_ty_tribute', 'p8_first_shen_ty', 'p8_first_lu_vassal', 'p8_first_man_kept', 'p11_wp_leave', 'p11_wm_gate', 'p4_ty_furnace', 'p4_ty_furnace_no', 'p4_ty_pact', 'p4_ty_cede', 'p4_ty_lease', 'w1_dabi1a', 'w1_lingmai0', 'w1_mijing0', 'w1_mijing1a', 'w1_mijing1b', 'lt_tianyan_hui'],
    flags: {
      refused_ty: '青崖曾拒绝依附天衍。',
      vassal: '青崖在天衍的盟书上落过印。',
      ty_war: '青崖曾与天衍兵戎相见。',
      ty_won: '天衍在青崖山下吃过亏。',
      kept_genius: '天衍出价二百灵石，青崖留下了小满。'
    }
  },
  {
    name: '药王谷',
    desc: '谷里种紫参，山下药铺看谷里的收成定价。闻素和柴苓同出老谷主门下。',
    ids: ['f1_heng_lure', 'f1_heng_back', 'p10_w_yw0', 'p10_w_yw1a', 'p10_w_yw1b', 'p10_w_yw2a', 'p10_w_yw2b', 'p10_yw_lin', 'p10_yw_friend'],
    flags: {
      yw_go: '青崖应下了开谷议事的见证席。',
      c_yw_friend: '青崖与闻素这边保有交情。'
    }
  },
  {
    name: '璇玑阁',
    desc: '灰袍长老执玉牌行事。二十年前一场布阵的旧案，牵出了青崖屋顶上的闻九。',
    ids: ['lg_wen3', 'lg_wen6b'],
    flags: {
      c_lg_wen_3: '璇玑阁派三名灰袍人上山讨人。',
      c_lg_wen_gone: '青崖把闻九交给了璇玑阁。'
    }
  },
  {
    name: '白鹤门',
    desc: '旧俗最重冬至。门里的人要在祖师跟前敲足九下铜钟，那钟比青崖的低半个调。',
    ids: ['g4_merge', 'g4_merge2', 'n3_g_will'],
    flags: {}
  },
  {
    name: '青松观',
    desc: '与青崖相邻，两家都不肯在剑法上服输。观主的女儿松月，一身青袍，能把观旗插到断崖上。',
    ids: ['s2_qs1', 's2_qs2', 's2_qs3', 's2_qs4', 's2_qs5', 's2_qs6', 'p8_first_song_qs', 'p1_qs_last', 'p1_qs_ty_flag', 'p1_qs_shrine', 'p1_song_oneyear', 'p1_song_repay', 'w1_dabi1b', 'w1_dabi2b', 'w1_lingmai0'],
    flags: {
      c_qs_feud: '松月曾在断崖上向青崖问剑。',
      c_songyue: '青崖接纳了松月和青松观旧人。'
    }
  },
  {
    name: '黑莲教',
    desc: '曾聚三百余众围住栖云山。隔河的青崖看得见狼烟，过不过河，得由掌门拿主意。',
    ids: ['lg_ji4', 'lg_ji4b', 'lg_ji6b', 'lg_ji6c'],
    flags: {
      c_lg_ji_4: '围山第七日，青崖接到栖云求援信。',
      c_lg_ji_went: '青崖点了二十名弟子过河救援。'
    }
  },
  {
    name: '正道盟',
    desc: '三十年一回的落霞台大比，由盟里发帖。平日分灵石、排席位，战时巡察使也带着征召令上山。',
    ids: ['w1_dabi0', 'w1_dabi1a', 'w1_dabi1b', 'w1_dabi2a', 'w1_dabi2b', 'w1_zhengmo0', 'w1_zhengmo1a', 'w1_zhengmo1b', 'w1_zhengmo2a', 'w1_zhengmo2b', 'w1_zhengmo2c', 'w1_mijing0', 'g4_name_seat', 'p8_first_xie_took', 'n5_zm_seat', 'n5_zm_kids', 'n5_zm_shirk'],
    flags: {
      c_dabi_win: '落霞台上，青崖弟子赢了这一场。',
      c_dabi_yield: '落霞台上，青崖认输接回弟子。',
      c_zm_seat: '守桥之后，青崖向盟里要了议事席。',
      c_zm_kids: '青崖没有交出后山的孩子，收他们做了弟子。',
      lied_xueyi: '为了血衣客，青崖向巡察使说过谎。'
    }
  }
];
