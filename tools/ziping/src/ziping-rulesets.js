/*! ziping-engine | MIT License
 * Rule packs and profile for the Ziping judgment layer (data only).
 * 子平判断层的规则包与配置（纯数据）。权重与阈值是工程参数，不是古籍常数；调候引文出自《穷通宝鉴》，病药原则出自《神峰通考》。 */
(function (global, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else global.ZipingRulesets = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var VERSION = 'ziping-rulesets-1.0.0';

  /* ═══════════ 流派配置（完整示例照录，字段语义不改） ═══════════ */
  var PROFILE = {
    schemaVersion: 1,
    profileId: 'ziping-balanced-v1',
    calendar: {
      civilCalendar: 'proleptic_gregorian',
      timezoneDatabase: 'iana',
      yearBoundary: 'lichun',
      monthBoundary: 'twelve_jie',
      dayBoundary: 'split_zi',                  // midnight | zi_start
      hourClock: 'apparent_solar',              // civil | mean_solar | apparent_solar（由排盘输入 useTrueSolarTime 决定）
      solarTime: { enabled: true, equationOfTimeAlgorithm: 'sinusoidal-approx-v1', dstMeridianPolicy: 'standard_offset' },
      ephemeris: { provider: 'lunar-javascript', model: 'bundled', rootToleranceSeconds: 60 }
    },
    fundamentals: { hiddenStemTable: 'common-v1', hiddenStemWeights: 'strength.weights.hiddenStems', changshengMode: 'yin_reverse' },
    relations: {
      enableDarkCombinations: false,            // 暗合（寅丑/卯申/午亥）
      enableArchCombinations: false,            // 拱合
      enableHalfCombinations: false,            // 半合：默认关闭
      remoteCombinationMaxDistance: 1,
      transformationRuleset: 'common-transform-v1'
    },
    strength: {
      ruleset: 'evidence-strength-v1',
      scoreModel: 'evidence-weighted-v1',
      thresholds: { extremelyWeak: -6, weak: -2, balancedLow: -2, balancedHigh: 2, strong: 2, extremelyStrong: 6 },
      boundaryAmbiguityMargin: 0.25,
      specialStructures: { enabled: true, ruleset: 'follow-structures-v1' }
    },
    pattern: { school: 'month-command', ruleset: 'ziping-pattern-v1', keepRejectedCandidates: true },
    usefulGod: {
      engines: ['pattern', 'balance', 'climate', 'bridge', 'disease_medicine'],
      precedence: ['pattern', 'climate', 'bridge', 'balance', 'disease_medicine'],
      allowUnresolvedConflict: true
    },
    luck: { directionBasis: 'year_stem', directionRule: 'yang_male_yin_female_forward', qiyunBoundary: 'jie', conversion: 'three_days_one_year', luckCycleYears: 10, annualBoundary: 'lichun' },
    shensha: { enabled: true, ruleset: 'shensha-common-v1', affectsCoreDecision: false },
    interpretation: { aiEnabled: false, disclaimerRequired: true, prohibitEventCertainty: true }
  };

  /* 配置 Schema（：未知字段报错）——每段允许的键 */
  var SCHEMA = {
    root: ['schemaVersion', 'profileId', 'calendar', 'fundamentals', 'relations', 'strength', 'pattern', 'usefulGod', 'luck', 'shensha', 'interpretation'],
    calendar: ['civilCalendar', 'timezoneDatabase', 'yearBoundary', 'monthBoundary', 'dayBoundary', 'hourClock', 'solarTime', 'ephemeris'],
    fundamentals: ['hiddenStemTable', 'hiddenStemWeights', 'changshengMode'],
    relations: ['enableDarkCombinations', 'enableArchCombinations', 'enableHalfCombinations', 'remoteCombinationMaxDistance', 'transformationRuleset'],
    strength: ['ruleset', 'scoreModel', 'thresholds', 'boundaryAmbiguityMargin', 'specialStructures'],
    pattern: ['school', 'ruleset', 'keepRejectedCandidates'],
    usefulGod: ['engines', 'precedence', 'allowUnresolvedConflict'],
    luck: ['directionBasis', 'directionRule', 'qiyunBoundary', 'conversion', 'luckCycleYears', 'annualBoundary'],
    shensha: ['enabled', 'ruleset', 'affectsCoreDecision'],
    interpretation: ['aiEnabled', 'disclaimerRequired', 'prohibitEventCertainty'],
    enums: {
      yearBoundary: ['lichun', 'lunar_new_year'], monthBoundary: ['twelve_jie'], dayBoundary: ['midnight', 'zi_start', 'split_zi'],
      hourClock: ['civil', 'mean_solar', 'apparent_solar'], changshengMode: ['yin_reverse', 'all_forward'],
      directionBasis: ['year_stem', 'day_stem'], school: ['month-command'],
      engines: ['pattern', 'balance', 'climate', 'bridge', 'disease_medicine']
    }
  };

  /* ═══════════ common-transform-v1（合化裁决条件，条件模型照录） ═══════════ */
  var TRANSFORM = {
    requireSeasonalSupport: true,     // 化神须得月令（旺/相）或月支在局中
    requireTargetElementExposed: false,
    requireTargetElementRoot: true,   // 化神须有根（局外地支本气或天干透出）
    allowRemoteCombination: false,
    blocking: { severeClash: 'hard', competingCombination: 'downgrade' },
    liuheTarget: { 子丑: '土', 寅亥: '木', 卯戌: '火', 辰酉: '金', 巳申: '水', 午未: '土' },   // 六合化神（午未化土从通行；CFG）
    darkCombos: [['寅', '丑', '土'], ['卯', '申', '金'], ['午', '亥', '木']]                     // 暗合（藏干五合：甲己/乙庚/丁壬）
  };

  /* ═══════════ evidence-strength-v1（旺衰权重·全部 HEU 占位值） ═══════════ */
  var STRENGTH = {
    ruleset: 'evidence-strength-v1',
    season: { 旺: 2.5, 相: 1.5, 休: -0.5, 囚: -1.5, 死: -2.5 },            // 月令旺相休囚死（日主五行）
    stem: { resource: 1.0, companion: 1.0, output: -0.8, wealth: -0.8, officer: -1.0 },   // 天干（不含日干）按五神方向
    hiddenStems: { main: 0.8, middle: 0.45, residual: 0.25 },              // 藏干气级
    stemPosition: { year: 0.8, month: 1.2, day: 0, hour: 1.0 },            // 柱位（日干自身不计）
    branchPosition: { year: 0.8, month: 1.0, day: 1.2, hour: 1.0 },        // 月令旺衰已单列，月支藏干不再加成；日支坐下加成
    multipliers: { clashed: 0.7, combinedAway: 0.5, transformedBranch: 0.8, remoteStem: 1.0 },
    shareModel: { stem: 1.0, main: 0.8, middle: 0.45, residual: 0.25 },    // 五行份额（通关/病药/从格用）
    rootExact: 0.3,                                                          // 同干根（本气且同干）额外 +0.3
    changshengParticipates: false
  };

  /* ═══════════ follow-structures-v1（特殊结构资格与否决，HEU/CFG） ═══════════ */
  var FOLLOW = {
    dominantShare: 0.50,           // 从格：所从之神五行份额 ≥ 50%
    dominantCount: 3,              // 或干支现 ≥3 处
    dayMasterMaxShare: 0.12,       // 日主（同五行）份额 ≤ 12% 视为"无根/弱极"候选（配合无本气根）
    fakeFollowShare: 0.20,         // 假从：日主份额 12%~20% 且无本气根
    zhuanwangShare: 0.55,          // 专旺：日主五行份额 ≥ 55% 或 三合/三会全
    earthStoreCount: 3,            // 稼穑：土日主生于土月且四库支（辰戌丑未）≥ 3 处
    names: { 木: '曲直格', 火: '炎上格', 土: '稼穑格', 金: '从革格', 水: '润下格' }
  };

  /* ═══════════ ziping-pattern-v1（月令格局·成格/破格/救应，CFG，据《子平真诠》顺用逆用；条件谓词由引擎解释） ═══════════
   * when 谓词：has:[十神…]（任一透干，不含日干）｜hasAll｜not:[…]｜cond:'monthClashed'|'bodyWeak'|'bodyStrong'|'jinShuiShangGuan'|'noWealthOfficer'
   * damage.rescue：任一命中即"救应"。useful：该格的 用/喜/忌（五神组名：比劫/食伤/财/官杀/印）。 */
  var PATTERN = {
    正官格: { use: '顺', useful: { yong: ['官杀'], xi: ['财', '印'], ji: ['食伤'] },
      formation: [
        { id: 'PATTERN.OFFICER.FORM.001', when: { has: ['正财', '偏财'] }, text: '财生官（官逢财生）' },
        { id: 'PATTERN.OFFICER.FORM.002', when: { has: ['正印', '偏印'] }, text: '印护官（官印相生）' },
        { id: 'PATTERN.OFFICER.FORM.003', when: { cond: 'bodyStrong' }, text: '身强任官' }],
      damage: [
        { id: 'PATTERN.OFFICER.DAMAGE.001', when: { has: ['伤官'] }, text: '伤官见官（官逢伤克）', rescue: [{ when: { has: ['正印', '偏印'] }, text: '印制伤官' }, { when: { has: ['正财', '偏财'] }, text: '财通关（伤官生财、财生官）' }] },
        { id: 'PATTERN.OFFICER.DAMAGE.002', when: { has: ['七杀'] }, text: '官杀混杂', rescue: [{ when: { has: ['食神', '伤官'] }, text: '食伤制杀取清' }, { when: { has: ['劫财'] }, text: '劫财合杀（阴干合杀）' }] },
        { id: 'PATTERN.OFFICER.DAMAGE.003', when: { cond: 'monthClashed' }, text: '官星坐月令被冲刑', rescue: [{ when: { cond: 'monthCombined' }, text: '月支逢合解冲' }] },
        { id: 'PATTERN.OFFICER.DAMAGE.004', when: { cond: 'bodyWeak', not: ['正印', '偏印'] }, text: '身弱官旺无印', rescue: [] }] },
    七杀格: { use: '逆', useful: { yong: ['食伤', '印'], xi: ['比劫'], ji: ['财'] },
      formation: [
        { id: 'PATTERN.KILLER.FORM.001', when: { has: ['食神', '伤官'] }, text: '食伤制杀（食神制杀/伤官驾杀）' },
        { id: 'PATTERN.KILLER.FORM.002', when: { has: ['正印', '偏印'] }, text: '印化杀（杀印相生）' },
        { id: 'PATTERN.KILLER.FORM.003', when: { has: ['劫财', '比肩'] }, text: '比劫（羊刃）合杀/敌杀' }],
      damage: [
        { id: 'PATTERN.KILLER.DAMAGE.001', when: { has: ['正财', '偏财'], not: ['食神', '伤官', '正印', '偏印'] }, text: '财生杀而无制（财党杀）', rescue: [{ when: { has: ['比肩', '劫财'] }, text: '比劫夺财去党' }] },
        { id: 'PATTERN.KILLER.DAMAGE.002', when: { cond: 'bodyWeak', not: ['正印', '偏印', '食神', '伤官'] }, text: '身弱杀旺无印无制', rescue: [] },
        { id: 'PATTERN.KILLER.DAMAGE.003', when: { has: ['正官'] }, text: '官杀混杂', rescue: [{ when: { has: ['食神', '伤官'] }, text: '食伤制去取清' }] }] },
    正财格: { use: '顺', useful: { yong: ['财'], xi: ['食伤', '官杀'], ji: ['比劫'] },
      formation: [
        { id: 'PATTERN.WEALTH.FORM.001', when: { has: ['食神', '伤官'] }, text: '食伤生财' },
        { id: 'PATTERN.WEALTH.FORM.002', when: { has: ['正官'] }, text: '财旺生官（官护财）' },
        { id: 'PATTERN.WEALTH.FORM.003', when: { cond: 'bodyStrong' }, text: '身强任财' }],
      damage: [
        { id: 'PATTERN.WEALTH.DAMAGE.001', when: { has: ['比肩', '劫财'] }, text: '比劫夺财', rescue: [{ when: { has: ['正官', '七杀'] }, text: '官杀制比劫护财' }, { when: { has: ['食神', '伤官'] }, text: '食伤通关（比劫生食伤生财）' }] },
        { id: 'PATTERN.WEALTH.DAMAGE.002', when: { has: ['七杀'], not: ['食神', '伤官'] }, text: '财党七杀无制', rescue: [] },
        { id: 'PATTERN.WEALTH.DAMAGE.003', when: { cond: 'bodyWeak' }, text: '身弱不任财（财多身弱）', rescue: [{ when: { has: ['比肩', '劫财'] }, text: '比劫帮身分财' }, { when: { has: ['正印', '偏印'] }, text: '印绶生身（须财印不相碍）' }] }] },
    偏财格: { use: '顺', useful: { yong: ['财'], xi: ['食伤', '官杀'], ji: ['比劫'] },
      formation: [
        { id: 'PATTERN.WEALTH2.FORM.001', when: { has: ['食神', '伤官'] }, text: '食伤生财' },
        { id: 'PATTERN.WEALTH2.FORM.002', when: { has: ['正官', '七杀'] }, text: '财生官杀（财官相护）' },
        { id: 'PATTERN.WEALTH2.FORM.003', when: { cond: 'bodyStrong' }, text: '身强任财' }],
      damage: [
        { id: 'PATTERN.WEALTH2.DAMAGE.001', when: { has: ['比肩', '劫财'] }, text: '比劫夺财', rescue: [{ when: { has: ['正官', '七杀'] }, text: '官杀制比劫护财' }, { when: { has: ['食神', '伤官'] }, text: '食伤通关' }] },
        { id: 'PATTERN.WEALTH2.DAMAGE.002', when: { cond: 'bodyWeak' }, text: '身弱不任财', rescue: [{ when: { has: ['比肩', '劫财'] }, text: '比劫帮身' }, { when: { has: ['正印', '偏印'] }, text: '印绶生身' }] }] },
    正印格: { use: '顺', useful: { yong: ['印'], xi: ['官杀', '比劫'], ji: ['财'] },
      formation: [
        { id: 'PATTERN.SEAL.FORM.001', when: { has: ['正官', '七杀'] }, text: '官杀生印' },
        { id: 'PATTERN.SEAL.FORM.002', when: { cond: 'bodyStrong', has: ['食神', '伤官'] }, text: '身强印旺透食伤吐秀' }],
      damage: [
        { id: 'PATTERN.SEAL.DAMAGE.001', when: { has: ['正财', '偏财'] }, text: '财破印（贪财坏印）', rescue: [{ when: { has: ['比肩', '劫财'] }, text: '比劫制财护印' }, { when: { has: ['正官', '七杀'] }, text: '官杀通关（财生官、官生印）' }] },
        { id: 'PATTERN.SEAL.DAMAGE.002', when: { cond: 'monthClashed' }, text: '印星坐月令被冲刑', rescue: [{ when: { cond: 'monthCombined' }, text: '月支逢合解冲' }] }] },
    偏印格: { use: '逆', useful: { yong: ['财'], xi: ['官杀'], ji: ['食伤'] },
      formation: [
        { id: 'PATTERN.SEAL2.FORM.001', when: { has: ['正财', '偏财'] }, text: '财制偏印（枭神有制）' },
        { id: 'PATTERN.SEAL2.FORM.002', when: { has: ['七杀', '正官'] }, text: '官杀生印（杀印相生）' }],
      damage: [
        { id: 'PATTERN.SEAL2.DAMAGE.001', when: { has: ['食神'] }, text: '偏印夺食（枭神夺食）', rescue: [{ when: { has: ['正财', '偏财'] }, text: '财制枭护食' }] },
        { id: 'PATTERN.SEAL2.DAMAGE.002', when: { cond: 'monthClashed' }, text: '印星坐月令被冲刑', rescue: [{ when: { cond: 'monthCombined' }, text: '月支逢合解冲' }] }] },
    食神格: { use: '顺', useful: { yong: ['食伤'], xi: ['财'], ji: ['印'] },
      formation: [
        { id: 'PATTERN.EATING.FORM.001', when: { has: ['正财', '偏财'] }, text: '食神生财' },
        { id: 'PATTERN.EATING.FORM.002', when: { has: ['七杀'], not: ['正财', '偏财'] }, text: '食神制杀（不见财）' }],
      damage: [
        { id: 'PATTERN.EATING.DAMAGE.001', when: { has: ['偏印'] }, text: '偏印夺食（枭神夺食）', rescue: [{ when: { has: ['正财', '偏财'] }, text: '财制枭护食' }] },
        { id: 'PATTERN.EATING.DAMAGE.002', when: { has: ['七杀'], hasAny2: [['正财', '偏财']] }, text: '食神带杀又见财（财生杀、食不能制）', rescue: [] },
        { id: 'PATTERN.EATING.DAMAGE.003', when: { cond: 'bodyWeak', not: ['正印', '偏印'] }, text: '身弱食旺泄气太过', rescue: [{ when: { has: ['比肩', '劫财'] }, text: '比劫帮身' }] }] },
    伤官格: { use: '逆', useful: { yong: ['财', '印'], xi: ['比劫'], ji: ['官杀'] },
      formation: [
        { id: 'PATTERN.HURT.FORM.001', when: { has: ['正财', '偏财'] }, text: '伤官生财' },
        { id: 'PATTERN.HURT.FORM.002', when: { has: ['正印', '偏印'] }, text: '伤官佩印' },
        { id: 'PATTERN.HURT.FORM.003', when: { has: ['七杀'], hasAny2: [['正印', '偏印']] }, text: '伤官驾杀（有印）' }],
      damage: [
        { id: 'PATTERN.HURT.DAMAGE.001', when: { has: ['正官'], notCond: 'jinShuiShangGuan' }, text: '伤官见官', rescue: [{ when: { has: ['正印', '偏印'] }, text: '印制伤官护官' }, { when: { has: ['正财', '偏财'] }, text: '财通关（伤官生财生官）' }] },
        { id: 'PATTERN.HURT.DAMAGE.002', when: { cond: 'bodyWeak', not: ['正印', '偏印', '比肩', '劫财'] }, text: '身弱伤旺无印比', rescue: [] }] },
    建禄格: { use: '顺', useful: { yong: ['官杀', '财'], xi: ['食伤', '印'], ji: ['比劫'] },
      formation: [
        { id: 'PATTERN.LU.FORM.001', when: { has: ['正官'], hasAny2: [['正财', '偏财'], ['正印', '偏印']] }, text: '禄劫用官·有财印相辅' },
        { id: 'PATTERN.LU.FORM.002', when: { has: ['正财', '偏财'], hasAny2: [['食神', '伤官']] }, text: '禄劫用财·带食伤生财' },
        { id: 'PATTERN.LU.FORM.003', when: { has: ['七杀'], hasAny2: [['食神', '伤官', '正印', '偏印']] }, text: '禄劫用杀·杀有制化' }],
      damage: [
        { id: 'PATTERN.LU.DAMAGE.001', when: { cond: 'noWealthOfficer' }, text: '月令建禄而无财官可取', rescue: [] },
        { id: 'PATTERN.LU.DAMAGE.002', when: { has: ['七杀'], not: ['食神', '伤官', '正印', '偏印', '正财', '偏财'] }, text: '透杀孤露无制', rescue: [] }] },
    月劫格: { use: '顺', useful: { yong: ['官杀', '财'], xi: ['食伤', '印'], ji: ['比劫'] },
      formation: [
        { id: 'PATTERN.JIE.FORM.001', when: { has: ['正官', '七杀'] }, text: '月劫用官杀制劫' },
        { id: 'PATTERN.JIE.FORM.002', when: { has: ['正财', '偏财'], hasAny2: [['食神', '伤官']] }, text: '月劫用财·食伤通关' }],
      damage: [
        { id: 'PATTERN.JIE.DAMAGE.001', when: { cond: 'noWealthOfficer' }, text: '月劫无财官可取', rescue: [] },
        { id: 'PATTERN.JIE.DAMAGE.002', when: { has: ['正财', '偏财'], not: ['食神', '伤官', '正官', '七杀'] }, text: '劫财见财无食伤官杀（劫夺）', rescue: [] }] },
    阳刃格: { use: '逆', useful: { yong: ['官杀'], xi: ['财', '印'], ji: ['比劫'] },
      formation: [
        { id: 'PATTERN.BLADE.FORM.001', when: { has: ['正官', '七杀'] }, text: '官杀制刃（刃有所制）' }],
      damage: [
        { id: 'PATTERN.BLADE.DAMAGE.001', when: { not: ['正官', '七杀'] }, text: '阳刃无官杀制', rescue: [] },
        { id: 'PATTERN.BLADE.DAMAGE.002', when: { has: ['正财', '偏财'], not: ['正官', '七杀'] }, text: '刃旺见财无官杀（刃夺财）', rescue: [] }] }
  };
  /* 特殊结构（外格）用神（pattern 引擎用） */
  var SPECIAL_USEFUL = {
    专旺: { xi: ['印', '比劫', '食伤'], ji: ['官杀'], note: '一方秀气：喜印比助旺、食伤泄秀，忌官杀逆其旺势' },
    从财: { xi: ['财', '食伤'], ji: ['比劫', '印'], note: '弃命从财：喜财乡食伤，忌比劫印绶' },
    从官杀: { xi: ['官杀', '财'], ji: ['食伤', '比劫', '印'], note: '弃命从杀：喜财官，忌身旺食伤' },
    从儿: { xi: ['食伤', '财'], ji: ['印', '官杀'], note: '从儿：喜食伤财，忌印官杀' },
    化气: { note: '化气：喜化神与生化神者，忌克化神者（引擎按化神五行现算）' }
  };

  /* ═══════════ climate-qiongtong-v1（调候：日干×月支 → 用神，逐格照录《穷通宝鉴》原句） ═══════════ */
  var CLIMATE = {
    甲: {
      寅: { use: ['丙', '癸'], src: '正月甲木，初春尚有余寒，得丙癸逢，富贵双全' },
      卯: { use: ['庚', '戊', '丁'], src: '二月甲木，庚金得所…总之正二月甲木，有庚戊者上命，如有丁透，大富大贵' },
      辰: { use: ['庚', '壬'], src: '三月甲木，木气相竭。先取庚金，次用壬水' },
      巳: { use: ['癸', '丁', '庚'], src: '四月甲木退气，丙火司权，先癸后丁…或癸丁与庚齐透天干，此命可言科甲' },
      午: { use: ['癸', '丁', '庚'], src: '五月先癸后丁，庚金次之' },
      未: { use: ['丁', '庚', '癸'], src: '六月三伏生寒，丁火退气。先丁后庚，无癸亦可' },
      申: { use: ['丁', '庚'], src: '七月甲木，丁火为尊，庚金次之，庚金不可少' },
      酉: { use: ['丁', '丙', '庚'], src: '八月甲木，木囚金旺。丁火为先，次用丙火，庚金再次' },
      戌: { use: ['丁', '癸', '庚'], src: '九月甲木，耑用丁癸，见戊透必贵…凡四季甲木，总不外乎庚金' },
      亥: { use: ['庚', '丁', '丙'], src: '十月甲木，庚丁为要，丙火次之。忌壬水泛身，须戊土制之' },
      子: { use: ['丁', '庚', '丙'], src: '十一月甲木，木性生寒，丁先庚后，丙火佐之' },
      丑: { use: ['庚', '丁'], src: '十二月甲木，天寒气冻…先用庚噼甲，方引丁火…故丁次之' }
    },
    乙: {
      寅: { use: ['丙', '癸'], src: '正月乙木，必须用丙…故以丙火为先，癸水次之' },
      卯: { use: ['丙', '癸'], src: '二月乙木，阳气渐升，木不寒矣，以丙为君，癸为臣' },
      辰: { use: ['癸', '丙'], src: '三月乙木，阳气愈炽，先癸后丙' },
      巳: { use: ['癸'], src: '四月乙木，自有丙火，耑取癸水为尊' },
      午: { use: ['癸', '丙'], src: '五月乙木…上半月属阳，仍用癸水。下半月属阴，三伏生寒，丙癸齐用' },
      未: { use: ['丙', '癸'], src: '六月乙木，木性且寒，柱多金水，丙火为尊…癸水透干，大富大贵', note: '三夏总则：五六月先丙后癸' },
      申: { use: ['丙', '癸', '己'], src: '三秋乙木，金神司令，先丙后癸…七月喜己土为用…己土必不可少' },
      酉: { use: ['癸', '丙'], src: '八月乙木…白露之后…耑用癸水以滋桂萼。若秋分后…又宜用丙，癸水次之' },
      戌: { use: ['癸', '辛'], src: '九月乙木，根枯叶落，必赖癸水滋养…又遇辛金发水之源，定主科甲' },
      亥: { use: ['丙', '戊'], src: '十月乙木，木不受气，而壬水司令，取丙为用，戊土次之' },
      子: { use: ['丙'], src: '十一月乙木，花木寒冻…不宜用癸以冻花木，故耑用丙火' },
      丑: { use: ['丙'], src: '冬月之木，虽取戊制水，不可作用，耑取丙火则可', note: '十二月无专条，从三冬总则' }
    },
    丙: {
      寅: { use: ['壬', '庚'], src: '正月丙火，三阳开泰，火气渐炎，取壬为尊，庚金佐之' },
      卯: { use: ['壬'], src: '二月丙火，阳气舒升，耑用壬水。壬透天干，不见丁化，加以庚辛己亦透' },
      辰: { use: ['壬', '甲'], src: '三月丙火，气渐炎升，用壬水。或成土局，取甲为辅，壬不可离' },
      巳: { use: ['壬', '庚'], src: '四月丙火，建禄于巳，火势炎炎，宜专用壬水…得庚发水源，方为有根之水' },
      午: { use: ['壬', '庚'], src: '五月丙火，得壬高透，方为上命。或一壬无庚，亦主贡监' },
      未: { use: ['壬', '庚'], src: '六月丙火退气，三伏生寒，壬水为用，取庚辅佐' },
      申: { use: ['壬', '戊'], src: '七月丙火…故仍用壬水，辅映光辉。如壬多，取戊制方妙' },
      酉: { use: ['壬', '癸'], src: '八月丙火，日近黄昏…仍用壬水辅映…若无壬水，癸亦可用，但功名不久' },
      戌: { use: ['甲', '壬'], src: '九月丙火，火气愈退，所忌土晦光火，必须先用甲木，次取壬水' },
      亥: { use: ['甲', '戊', '庚', '壬'], src: '十月丙火，太阳失令，得见甲戊庚出干，可云科甲…木旺宜庚，水旺宜戊，火旺用壬' },
      子: { use: ['壬', '戊'], src: '十一月丙火，冬至一阳生，弱中复强，壬水为最，戊土佐之' },
      丑: { use: ['壬', '甲'], src: '十二月丙火，气进二阳…喜壬为用。己土司令，土多又不可少甲' }
    },
    丁: {
      寅: { use: ['庚', '甲'], src: '正月丁火，甲木当权，乃为母旺，非庚不能噼甲，何以引丁，姑用庚金' },
      卯: { use: ['庚', '甲'], src: '二月丁火，溼乙伤丁，先庚后甲，非庚不能去乙，非甲不能引丁' },
      辰: { use: ['甲', '庚'], src: '三月丁火，戊土司令，洩弱丁气，先用甲木引丁制土，次看庚金' },
      巳: { use: ['甲', '庚'], src: '四月丁火乘旺，虽取甲引丁，必用庚噼甲…甲多，又取庚为先' },
      午: { use: ['壬', '庚', '癸'], src: '五月丁火，时归建禄，不宜乱用甲木…得庚壬两透者，科甲定然…得一癸透，名独杀当权' },
      未: { use: ['甲', '壬'], src: '六月之丁，阴柔退气，但值三伏生寒，丁弱极矣，专取甲木，壬水次之' },
      申: { use: ['甲', '庚', '丙'], src: '七月丁火，退气柔弱，端用甲木…仍取庚劈甲，为引火之物，或借丙暖金晒甲' },
      酉: { use: ['甲', '庚', '丙'], src: '三秋甲庚丙并用…八月甲丙庚皆用' },
      戌: { use: ['甲', '庚'], src: '九月耑用甲庚。大扺甲不离庚' },
      亥: { use: ['甲', '庚'], src: '三冬丁火微寒，耑用庚甲…甲木为尊，庚金佐之' },
      子: { use: ['甲', '庚'], src: '三冬丁火，甲木为尊，庚金佐之，癸戊权宜酌用可也' },
      丑: { use: ['甲', '庚'], src: '三冬丁火微寒，耑用庚甲…无庚无甲，何能引丁', note: '十二月从三冬总则' }
    },
    戊: {
      寅: { use: ['丙', '甲', '癸'], src: '三春戊土…正二月先丙后甲，癸又次之' },
      卯: { use: ['丙', '甲', '癸'], src: '正二月先丙后甲，癸又次之' },
      辰: { use: ['甲', '丙', '癸'], src: '三月先甲后丙，癸又次之，因戊土司权故也' },
      巳: { use: ['甲', '丙', '癸'], src: '四月戊土…故先用甲疏噼，次取丙癸为佐' },
      午: { use: ['壬', '甲', '丙'], src: '五月戊土，仲夏火炎，先看壬水，次取甲木，丙火酌用，用癸力微' },
      未: { use: ['癸', '丙', '甲'], src: '六月戊土，遇夏干枯，先看癸水，次用丙火甲木' },
      申: { use: ['丙', '癸', '甲'], src: '七月戊土，阳气渐入，寒气渐出，先丙后癸，甲木次之' },
      酉: { use: ['丙', '癸'], src: '八月戊土，金洩身寒，赖丙照暖，喜水滋润，先丙后癸，不必木疏' },
      戌: { use: ['甲', '癸', '丙'], src: '九月戊土当权，不可专用丙，先看甲木，次取癸水…见金先用癸水，后取丙火' },
      亥: { use: ['甲', '丙'], src: '十月戊土，时值小阳，阳气略出，先用甲木，次取丙火' },
      子: { use: ['丙', '甲'], src: '十一二月严寒冰冻，丙火为专，甲木为佐' },
      丑: { use: ['丙', '甲'], src: '十一二月严寒冰冻，丙火为专，甲木为佐' }
    },
    己: {
      寅: { use: ['丙'], src: '正月己土，田园犹冻…故丙为尊…忌见壬水，反为己病…壬多要见戊制' },
      卯: { use: ['甲', '癸', '丙'], src: '二月己土…先取甲木疏之，忌合。次取癸水润之…加以一丙出透，势压百僚' },
      辰: { use: ['丙', '癸', '甲'], src: '三月己土，正栽培禾稼之时，先丙后癸，土暖而润，随用甲疏' },
      巳: { use: ['癸', '丙'], src: '三夏己土…取癸为要，次用丙火。夏无太阳，禾稼不长' },
      午: { use: ['癸', '丙'], src: '三夏己土…取癸为要，次用丙火' },
      未: { use: ['癸', '丙'], src: '三夏己土…取癸为要，次用丙火' },
      申: { use: ['癸', '丙', '辛'], src: '三秋己土…须丙火温之，癸水润之…先癸后丙，取辛辅癸' },
      酉: { use: ['癸', '丙', '辛'], src: '八月支成金局，无丙丁出救，此人零丁孤苦…总之，三秋己土，先癸后丙，取辛辅癸' },
      戌: { use: ['甲', '癸', '丙'], src: '九月土盛，宜甲木疏之，余皆酌用', note: '三秋先癸后丙' },
      亥: { use: ['丙', '甲', '戊'], src: '三冬己土…取丙为尊，甲木参酌…惟初冬壬旺，取戊制之' },
      子: { use: ['丙', '甲'], src: '三冬己土，溼泥寒冻，非丙暖不生，取丙为尊，甲木参酌。戊土癸水不用' },
      丑: { use: ['丙', '甲'], src: '三冬己土…取丙为尊，甲木参酌', note: '十二月从三冬总则' }
    },
    庚: {
      寅: { use: ['丙', '甲', '丁'], src: '正月庚金…先用丙暖庚性，又虑土厚埋金，须甲疏洩…丙甲为上，丁火次之' },
      卯: { use: ['丁', '甲', '庚'], src: '二月庚金…专用丁火，借甲引丁，借庚噼甲。无丁用丙者，富贵多出于勉强' },
      辰: { use: ['甲', '丁'], src: '三月庚金，戊土司令…故先甲后丁，不用庚噼甲' },
      巳: { use: ['壬', '戊', '丙'], src: '四月庚金…但先壬水，方得中和…次取戊土，丙火佐之' },
      午: { use: ['壬', '癸'], src: '五月庚金，丁火旺烈，庚金败地，专用壬水，癸又次之' },
      未: { use: ['丁', '甲'], src: '六月庚金，三伏生寒，顽钝极矣，先用丁火，次取甲木' },
      申: { use: ['丁', '甲'], src: '七月庚金，刚锐极矣。专用丁火煅炼，次取甲木引丁' },
      酉: { use: ['丁', '甲', '丙'], src: '八月庚金，刚锐未退，用丁用甲，丙不可少' },
      戌: { use: ['甲', '壬'], src: '九月庚金，戊土司令，最怕土厚埋金，宜先用甲疏，后用壬洗' },
      亥: { use: ['丁', '丙', '甲'], src: '十月庚金，水冷性寒，非丁莫造，非丙不暖。丁甲两透，支无水局，一榜有之' },
      子: { use: ['丁', '甲', '丙'], src: '十一月庚金，天气严寒，仍取丁甲，次取丙火照暖' },
      丑: { use: ['丙', '丁', '甲'], src: '十二月庚金，寒气太重…先取丙火解冻，次取丁火炼金，甲亦不可少' }
    },
    辛: {
      寅: { use: ['己', '壬', '庚'], src: '正月辛金，先己后壬。己为君，庚为佐' },
      卯: { use: ['壬', '甲'], src: '二月辛金，阳和之际，壬水为尊，见戊己为病。得甲制伏' },
      辰: { use: ['壬', '甲'], src: '三月辛金，戊土司令，辛承正气，母旺子相，先壬后甲' },
      巳: { use: ['壬', '甲', '癸'], src: '四月辛金…忌丙火之燥烈，喜壬水之洗淘…有木制戊…癸透壬藏，富真贵假' },
      午: { use: ['壬', '己', '癸'], src: '五月辛金，壬、癸、己、三者皆用' },
      未: { use: ['壬', '庚', '甲'], src: '六月辛金，己土当权…先用壬水，取庚佐之…但忌戊出，得甲制之，方吉' },
      申: { use: ['壬', '甲', '戊'], src: '七月辛金…壬水为尊，甲戊酌用可也，癸水不可为用' },
      酉: { use: ['壬', '甲'], src: '八月辛金，当权得令…专用壬水淘洗…以土为病，见甲制土、方妙' },
      戌: { use: ['壬', '甲'], src: '九月辛金，戊土司令，母旺子相，须甲疏土，壬洩旺金，先壬后甲' },
      亥: { use: ['壬', '丙'], src: '十月辛金…先用壬水，次取丙火，壬丙两透，金榜题名' },
      子: { use: ['壬', '丙'], src: '十一月辛金，癸水司令…壬丙两透，不见戊癸，衣锦腰金' },
      丑: { use: ['丙', '壬', '戊', '己'], src: '十二月辛金，寒冻之极，先丙后壬…丙先壬后，戊己次之' }
    },
    壬: {
      寅: { use: ['庚', '丙', '戊'], src: '正月壬水，汪洋之象…宜用庚金之源…有庚丙戊三者齐透，科甲功名' },
      卯: { use: ['戊', '辛', '庚'], src: '二月壬水，寒气初除…不用丙暖，专取戊土辛金…先戊后辛，庚金次之' },
      辰: { use: ['甲', '庚'], src: '三月壬水，戊土司权，恐有推山填海之患，先用甲疏季土，次取庚金' },
      巳: { use: ['壬', '辛', '庚'], src: '四月壬水，丙火司权，水弱极矣，专取壬水比肩为助，次取辛金发源…庚金为佐' },
      午: { use: ['癸', '庚', '辛'], src: '五月壬水，丁旺壬弱，取癸为用，取庚为佐…辛癸亦可参用' },
      未: { use: ['辛', '甲', '癸'], src: '六月壬水，己土当权，丁火退气…先辛后甲，次取癸水' },
      申: { use: ['戊', '丁'], src: '七月壬水，庚金司令…专用戊土，次取丁火佐戊制庚' },
      酉: { use: ['甲', '庚'], src: '八月壬水，辛金司权，正金白水清，忌戊土为病，专用甲木…八月壬水，专用甲木，庚金次之' },
      戌: { use: ['甲', '丙'], src: '九月壬水，专用甲木，次用丙火' },
      亥: { use: ['戊', '丙', '庚'], src: '十月壬水司权，至旺之极，取戊为用…专用戊丙，次取庚金' },
      子: { use: ['戊', '丙'], src: '十一月壬水，阳刃帮身，较前更旺，先取戊土，次用丙火' },
      丑: { use: ['丙', '甲'], src: '十二月壬水，旺极复衰…专用丙火。下半月己土主事…亦用丙火，甲木佐之' }
    },
    癸: {
      寅: { use: ['辛', '丙', '庚'], src: '正月癸水…先用辛金，生癸水之源，次用丙火照暖…辛金为主，庚金次之，丙亦不可少' },
      卯: { use: ['庚', '辛'], src: '二月癸水，不刚不柔，乙木司令，洩弱元神，专以庚金为用，辛金次之' },
      辰: { use: ['丙', '辛', '甲'], src: '三月癸水，要分清明谷雨。清明后…专用丙火…谷雨后，虽用丙火，尚宜辛甲佐之' },
      巳: { use: ['辛', '庚'], src: '四月癸水，喜辛金为用，无辛用庚' },
      午: { use: ['庚', '辛', '壬'], src: '五月癸水，至弱无根，必须庚辛为生身之本…庚辛壬参酌并用可也' },
      未: { use: ['庚', '辛'], src: '六月癸水…故癸水不能从杀，所以专用庚辛' },
      申: { use: ['丁', '甲'], src: '七月癸水…但庚司令刚锐极矣，必取丁火为用。或丁透有甲，名有燄之火' },
      酉: { use: ['辛', '丙'], src: '八月癸水，辛金虚灵…正金白水清，故取辛金为用，丙火佐之。名水暖金温' },
      戌: { use: ['辛', '甲', '癸'], src: '九月癸水，失令无根，戊土司权…专用辛金发水之源，要比肩滋甲制戊方妙' },
      亥: { use: ['庚', '辛'], src: '十月癸水，旺中有弱…因亥摇木，洩散元神，宜用庚辛为妙' },
      子: { use: ['丙', '辛'], src: '十一月癸水，值冰冻之时…专用丙火解冻，庶不致成冰，又要辛金滋扶' },
      丑: { use: ['丙', '壬'], src: '十二月癸水，寒极成冰…宜丙火解冻。或丙透年时，加以壬透，支中多戊，名水辅阳光' }
    }
  };

  /* ═══════════ bridge-v1（通关：主要相克链 → 中介五行；阈值 HEU 占位） ═══════════ */
  var BRIDGE = {
    // 五神组相克链（A 克 B，中介 via：A 生 via、via 生 B）
    chains: [
      { a: '官杀', b: '比劫', via: '印', text: '官杀克身，以印通关（杀印相生）' },
      { a: '财', b: '印', via: '官杀', text: '财破印，以官杀通关（财生官、官生印）' },
      { a: '食伤', b: '官杀', via: '财', text: '食伤克官杀，以财通关（食伤生财、财生官）' },
      { a: '比劫', b: '财', via: '食伤', text: '比劫夺财，以食伤通关（比劫生食伤、食伤生财）' },
      { a: '印', b: '食伤', via: '比劫', text: '枭印夺食，以比劫通关（印生比劫、比劫生食伤）' }
    ],
    minShareA: 0.24, minShareB: 0.18, maxShareVia: 0.12,   // 两方皆重、中介缺位 → 通关
    minIntensity: 0.42                                     // shareA+shareB 合计门槛
  };

  /* ═══════════ disease-medicine-v1（病药：《神峰通考·病药说》原则；HEU） ═══════════ */
  var DISEASE = {
    source: '《神峰通考》病药说',
    quotes: [
      '何以为之病？原八字中原所害之神也；何以为之药？如八字原有所害之字，而得一字以去之谓了',
      '有病方为贵，无伤不是奇；格中如去病，财禄两相随',
      '如用财见比肩为病，喜见官杀为药也。如用食神伤官，以印为病，喜财为药也',
      '四柱纯土水…是则土为诸格之病，俱喜木为医药，以去其病也'
    ],
    // 格局之病（用神被害）→ 药：按五神组
    patternDisease: { 官杀: { bing: '食伤', yao: ['印', '财'] }, 财: { bing: '比劫', yao: ['官杀', '食伤'] }, 印: { bing: '财', yao: ['比劫', '官杀'] }, 食伤: { bing: '印', yao: ['财'] } },
    extremeShare: 0.40,          // 某五行份额 ≥40% 即"太过"为病，药＝克之者
    weakShare: 0.05              // 用神/日主份额 ≤5% 为"不及"之病（药＝生之者）
  };

  /* ═══════════ shensha-common-v1（：标签层，默认不参与核心裁决） ═══════════ */
  var SHENSHA = { ruleset: 'shensha-common-v1', affectsCoreDecision: false, source: 'shensha-common-v1',
    v1List: ['天乙贵人', '文昌贵人', '桃花', '驿马', '华盖', '将星', '羊刃', '禄神', '空亡', '红鸾', '天喜', '孤辰', '寡宿', '亡神', '劫煞'] };

  /* ═══════════ display-v1（纯展示层：触发强度分档） ═══════════
     🔴 这不是古籍明文，是**展示层参数**，`affectsCoreDecision:false` ——
     强度只写进 relations[].intensity 供界面标注，旺衰/格局/用神一律不读它。
     取法：柱位越近作用越直接（距离为主），关系本身的力量为辅（破最弱、害次之）。
     参数层与规则层分离，校准只改这里。
     ⚠ 合类（六合/三合/三会/天干五合）在现行配置下 adjacency≥2 一律已判「遥隔不作合」，
     所以分档实际只对 冲/刑/自刑/害/破 有意义。 */
  var DISPLAY = {
    ruleset: 'display-v1', affectsCoreDecision: false,
    note: '触发强度为展示层参数（柱距为主、关系力量为辅），非古籍明文，不参与任何裁决',
    /* 关系自身力量：3 强 / 2 中 / 1 弱。
       🔴 键名必须用引擎**实际产出**的 type，不是古籍叫法也不是凭印象——写错的键不会报错，只会静默没有强度。
       三合＝triple、三会＝directional。
       generate/control 不列（引擎侧已跳过，那是逐对生克、不是合冲刑害）。 */
    intensityBase: {
      six_clash: 3, punish: 3, self_punish: 3,
      harm: 2, break: 1,
      six_harmony: 3, triple: 3, directional: 3, combine: 3
    },
    intensityByDistance: [0, 0, -1, -2],  // 下标＝adjacency（相邻 1 不降、隔 1 位降一档、隔 2 位降两档）
    intensityLabels: { 3: '明显触发', 2: '中等触发', 1: '轻微触发' },

  };

  /* ═══════════ 规则登记表 ═══════════ */
  var RULES = [
    { id: 'REL.STEM.GENERATE.001', class: 'DET', phase: 'relations', priority: 500, description: '天干相生发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.STEM.CONTROL.001', class: 'DET', phase: 'relations', priority: 500, description: '天干相克发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.STEM.COMBINE.001', class: 'DET', phase: 'relations', priority: 510, description: '天干五合发现（甲己土/乙庚金/丙辛水/丁壬木/戊癸火）', sources: ['渊海子平'] },
    { id: 'REL.STEM.COMPETE.001', class: 'DET', phase: 'relations', priority: 511, description: '争合/妒合发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.SIX_HARMONY.001', class: 'DET', phase: 'relations', priority: 520, description: '地支六合发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.SIX_CLASH.001', class: 'DET', phase: 'relations', priority: 520, description: '地支六冲发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.TRIPLE.001', class: 'DET', phase: 'relations', priority: 521, description: '三合局（三支齐全）发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.DIRECTIONAL.001', class: 'DET', phase: 'relations', priority: 521, description: '三会方（三支齐全）发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.HALF.001', class: 'CFG', phase: 'relations', priority: 522, description: '半合候选（含中神；enableHalfCombinations）', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.PUNISH.001', class: 'DET', phase: 'relations', priority: 523, description: '三刑/自刑发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.HARM.001', class: 'DET', phase: 'relations', priority: 523, description: '六害发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.BREAK.001', class: 'DET', phase: 'relations', priority: 524, description: '六破发现', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'REL.BRANCH.DARK.001', class: 'CFG', phase: 'relations', priority: 525, description: '暗合候选（enableDarkCombinations）', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'TRANS.ADJ.001', class: 'CFG', phase: 'relations', priority: 600, description: '合化/会化裁决：得令·有根·相邻·受冲·争合 → active/weakened/blocked/transformed', sources: ['common-transform-v1'] },
    { id: 'TRANS.CLASH.EFFECTIVE.001', class: 'CFG', phase: 'relations', priority: 601, description: '六冲有效性：参与支被六合/三合牵制则减力', sources: ['common-transform-v1'] },
    { id: 'SEASON.STATE.001', class: 'DET', phase: 'strength', priority: 605, description: '月令旺相休囚死（节月；辰戌丑未土旺）', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'STRENGTH.ROOT.001', class: 'DET', phase: 'strength', priority: 610, description: '通根发现（同干根/同五行根·气级·位置·派生状态）', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'STRENGTH.EXPOSE.001', class: 'DET', phase: 'strength', priority: 611, description: '透干发现（同干才算透；月令透干单独标记）', sources: ['子平真诠'] },
    { id: 'STRENGTH.CONTRIB.SEASON.001', class: 'HEU', phase: 'strength', priority: 620, description: '旺衰贡献：月令', sources: ['evidence-strength-v1'] },
    { id: 'STRENGTH.CONTRIB.STEM.001', class: 'HEU', phase: 'strength', priority: 621, description: '旺衰贡献：天干（生扶克泄耗×柱位×派生状态）', sources: ['evidence-strength-v1'] },
    { id: 'STRENGTH.CONTRIB.HIDDEN.001', class: 'HEU', phase: 'strength', priority: 622, description: '旺衰贡献：藏干（气级×柱位×派生状态）', sources: ['evidence-strength-v1'] },
    { id: 'STRENGTH.BAND.001', class: 'HEU', phase: 'strength', priority: 630, description: '五级旺衰分档 + 阈值模糊带出相邻候选', sources: ['evidence-strength-v1'] },
    { id: 'SPECIAL.ZHUANWANG.001', class: 'CFG', phase: 'strength', priority: 640, description: '专旺资格（一方秀气、无官杀逆旺）', sources: ['follow-structures-v1'] },
    { id: 'SPECIAL.FOLLOW.001', class: 'CFG', phase: 'strength', priority: 641, description: '从财/从官杀/从儿资格与否决（日主无根·无印比救应·所从独旺）', sources: ['follow-structures-v1'] },
    { id: 'SPECIAL.HUAQI.001', class: 'CFG', phase: 'strength', priority: 642, description: '化气资格（日干合月/时干、化神得令、无克化神、日主无本气根）', sources: ['follow-structures-v1'] },
    { id: 'PATTERN.CANDIDATE.001', class: 'CFG', phase: 'pattern', priority: 700, description: '月令取格候选（本气/中气/余气×透干；建禄/月劫/阳刃）', sources: ['子平真诠'] },
    { id: 'PATTERN.ADJUDICATE.001', class: 'CFG', phase: 'pattern', priority: 710, description: '成格/破格/救应裁决与候选排序', sources: ['ziping-pattern-v1'] },
    { id: 'UG.PATTERN.001', class: 'CFG', phase: 'useful-god', priority: 800, description: '格局用神（顺用/逆用·相神）', sources: ['子平真诠'] },
    { id: 'UG.BALANCE.001', class: 'HEU', phase: 'useful-god', priority: 801, description: '扶抑用神（身强克泄耗/身弱生扶/中和补不足）', sources: ['evidence-strength-v1'] },
    { id: 'UG.CLIMATE.001', class: 'CFG', phase: 'useful-god', priority: 802, description: '调候用神（日干×月支查表，照录穷通宝鉴）', sources: ['穷通宝鉴'] },
    { id: 'UG.BRIDGE.001', class: 'HEU', phase: 'useful-god', priority: 803, description: '通关用神（主要相克链→中介五行）', sources: ['bridge-v1'] },
    { id: 'UG.DISEASE.001', class: 'HEU', phase: 'useful-god', priority: 804, description: '病药用神（格局之病/太过不及→药）', sources: ['神峰通考·病药说'] },
    { id: 'UG.FUSION.001', class: 'CFG', phase: 'useful-god', priority: 810, description: '多路融合：按优先策略取领先意见、冲突显式报告、不强裁', sources: ['ziping-balanced-v1'] },
    { id: 'CHANGSHENG.TAG.001', class: 'CFG', phase: 'changsheng', priority: 850, description: '十二长生标签（日干·阴干逆行；不入旺衰分）', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'LUCK.DIRECTION.001', class: 'CFG', phase: 'luck', priority: 900, description: '大运顺逆（年干阴阳×性别）与起运（3 天 1 年）', sources: ['TRADITIONAL_CONVENTION'] },
    { id: 'LUCK.LAYER.001', class: 'DET', phase: 'luck', priority: 910, description: '岁运临时层：与原局的干支关系（原局不可变）', sources: ['ziping-balanced-v1'] },
    { id: 'SHENSHA.LABEL.001', class: 'CFG', phase: 'shensha', priority: 950, description: '神煞标签（affectsCoreDecision=false）', sources: ['shensha-common-v1'] },
    { id: 'CANDIDATE.BOUNDARY.001', class: 'DET', phase: 'input', priority: 100, description: '出生时间不确定区间按时辰/日界/节气边界切分出候选盘', sources: ['ziping-balanced-v1'] }
  ];


  return {
    VERSION: VERSION,
    PROFILE: PROFILE,
    PROFILES: { 'ziping-balanced-v1': PROFILE },
    SCHEMA: SCHEMA,
    RULEPACKS: { TRANSFORM: TRANSFORM, STRENGTH: STRENGTH, FOLLOW: FOLLOW, PATTERN: PATTERN, SPECIAL_USEFUL: SPECIAL_USEFUL, CLIMATE: CLIMATE, BRIDGE: BRIDGE, DISEASE: DISEASE, SHENSHA: SHENSHA, DISPLAY: DISPLAY },
    RULES: RULES
  };
});
