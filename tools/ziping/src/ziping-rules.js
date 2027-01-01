/*! ziping-engine | MIT License
 * Ziping judgment layer: relations, strength ledger, patterns, useful gods, LLM payload and text verifier.
 * 子平判断层：每个结论带证据、反证与规则编号；几路用神意见不一致时并列给出。原局事实只读、不改写。 */
(function (global, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(require('./bazi-core.js'), require('./ziping-rulesets.js'));
  } else {
    global.ZipingRules = factory(global.BaziCore, global.ZipingRulesets);
  }
})(typeof self !== 'undefined' ? self : this, function (Bazi, RS) {

  var ENGINE_VERSION = 'ziping-rules-1.0.0';

  /* ═══════════ DET 固定表 ═══════════ */
  var GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var GAN_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  var GAN_YANG = { 甲: true, 乙: false, 丙: true, 丁: false, 戊: true, 己: false, 庚: true, 辛: false, 壬: true, 癸: false };
  var ZHI_WX = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
  var ZHI_HIDE = { 子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙戊庚', 午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲' };
  var QI = ['main', 'middle', 'residual'];
  var QI_CN = { main: '本气', middle: '中气', residual: '余气' };
  var ELS = ['木', '火', '土', '金', '水'];
  var WX_GEN = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  var WX_CTRL = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  var WX_GENBY = { 火: '木', 土: '火', 金: '土', 水: '金', 木: '水' };
  var WX_CTRLBY = { 土: '木', 水: '土', 火: '水', 金: '火', 木: '金' };
  var WUHE = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
  var WUHE_TARGET = { 甲己: '土', 乙庚: '金', 丙辛: '水', 丁壬: '木', 戊癸: '火' };
  var LIUHE = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  var CHONG = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
  var HAI = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  var PO = { 子: '酉', 酉: '子', 丑: '辰', 辰: '丑', 寅: '亥', 亥: '寅', 卯: '午', 午: '卯', 巳: '申', 申: '巳', 未: '戌', 戌: '未' };
  var SANHE = [['申', '子', '辰', '水'], ['亥', '卯', '未', '木'], ['寅', '午', '戌', '火'], ['巳', '酉', '丑', '金']];
  var SANHUI = [['亥', '子', '丑', '水'], ['寅', '卯', '辰', '木'], ['巳', '午', '未', '火'], ['申', '酉', '戌', '金']];
  var XING3 = [['寅', '巳', '申', '无恩之刑'], ['丑', '戌', '未', '恃势之刑']];
  var XING2 = [['子', '卯', '无礼之刑']];
  var ZIXING = ['辰', '午', '酉', '亥'];
  var LU_ZHI = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };   // 建禄
  var BLADE_ZHI = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };                                               // 阳刃（阳干帝旺）
  var JIE12 = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
  var PNAME = ['year', 'month', 'day', 'hour'], PCN = ['年', '月', '日', '时'];
  var GROUPS = ['比劫', '食伤', '财', '官杀', '印'];
  var GROUP_CAT = { 比劫: 'companion', 印: 'resource', 食伤: 'output', 财: 'wealth', 官杀: 'officer' };
  var TG_GROUP = { 比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤', 正财: '财', 偏财: '财', 正官: '官杀', 七杀: '官杀', 正印: '印', 偏印: '印' };
  var STATE_CN = { transformed: '成化', active: '生效', weakened: '减力', blocked: '不成' };   // 合冲裁决状态·中文（轨迹显示用）
  var PST_CN = { formed: '成格', damaged: '破格', rescued: '有救应', ambiguous: '待相神', rejected: '不取', candidate: '候选' };   // 格局成败状态·中文

  function gzIndex(gz) { var g = GAN.indexOf(gz.charAt(0)), z = ZHI.indexOf(gz.charAt(1)); for (var n = 0; n < 60; n++) if (n % 10 === g && n % 12 === z) return n; return -1; }
  function tenGod(dm, g) { return Bazi.shiShenOf(dm, g); }
  function groupOfEl(el, dmEl) {
    if (el === dmEl) return '比劫'; if (WX_GEN[dmEl] === el) return '食伤'; if (WX_CTRL[dmEl] === el) return '财'; if (WX_CTRL[el] === dmEl) return '官杀'; return '印';
  }
  function elOfGroup(g, dmEl) {
    return g === '比劫' ? dmEl : g === '食伤' ? WX_GEN[dmEl] : g === '财' ? WX_CTRL[dmEl] : g === '官杀' ? WX_CTRLBY[dmEl] : WX_GENBY[dmEl];
  }
  function r2(x) { return Math.round(x * 100) / 100; }
  function uniq(a) { var s = {}, o = []; a.forEach(function (x) { if (!s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function has(arr, x) { return arr.indexOf(x) >= 0; }
  function deepFreeze(o) { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.keys(o).forEach(function (k) { deepFreeze(o[k]); }); } return o; }
  function stableStringify(o) {
    if (o === null || typeof o !== 'object') return JSON.stringify(o);
    if (Array.isArray(o)) return '[' + o.map(stableStringify).join(',') + ']';
    return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStringify(o[k]); }).join(',') + '}';
  }
  function fnv1a(str) { // 32-bit FNV-1a → 8 hex（配置指纹，浏览器同步环境用 FNV 作变更检测）
    var h = 0x811c9dc5; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function configHash(profile) { return fnv1a(stableStringify({ profile: profile || RS.PROFILE, packs: RS.RULEPACKS, v: RS.VERSION })); }

  /* ═══════════ 配置校验 ═══════════ */
  function validateConfig(p) {
    var errs = [], S = RS.SCHEMA;
    if (!p || typeof p !== 'object') return { ok: false, errors: ['profile 必须是对象'] };
    Object.keys(p).forEach(function (k) { if (!has(S.root, k)) errs.push('未知字段 ' + k); });
    ['calendar', 'fundamentals', 'relations', 'strength', 'pattern', 'usefulGod', 'luck', 'shensha', 'interpretation'].forEach(function (sec) {
      if (!p[sec]) { errs.push('缺少段 ' + sec); return; }
      Object.keys(p[sec]).forEach(function (k) { if (!has(S[sec], k)) errs.push('未知字段 ' + sec + '.' + k); });
    });
    if (!p.profileId) errs.push('缺少 profileId');
    var E = S.enums;
    function en(sec, key) { if (p[sec] && p[sec][key] !== undefined && E[key] && !has(E[key], p[sec][key])) errs.push(sec + '.' + key + ' 取值非法：' + p[sec][key]); }
    en('calendar', 'yearBoundary'); en('calendar', 'monthBoundary'); en('calendar', 'dayBoundary'); en('calendar', 'hourClock');
    en('fundamentals', 'changshengMode'); en('luck', 'directionBasis'); en('pattern', 'school');
    if (p.strength && p.strength.thresholds) {
      var t = p.strength.thresholds, keys = ['extremelyWeak', 'weak', 'balancedLow', 'balancedHigh', 'strong', 'extremelyStrong'];
      keys.forEach(function (k) { if (typeof t[k] !== 'number') errs.push('strength.thresholds.' + k + ' 须为数字'); });
      if (keys.every(function (k) { return typeof t[k] === 'number'; })) {
        if (!(t.extremelyWeak < t.weak && t.weak <= t.balancedLow && t.balancedLow <= t.balancedHigh && t.balancedHigh <= t.strong && t.strong < t.extremelyStrong)) errs.push('strength.thresholds 顺序须递增');
      }
      if (typeof p.strength.boundaryAmbiguityMargin !== 'number' || p.strength.boundaryAmbiguityMargin < 0) errs.push('strength.boundaryAmbiguityMargin 须为非负数');
    }
    if (p.usefulGod) {
      (p.usefulGod.engines || []).forEach(function (e) { if (!has(E.engines, e)) errs.push('usefulGod.engines 含未知引擎 ' + e); });
      (p.usefulGod.precedence || []).forEach(function (e) { if (!has(p.usefulGod.engines || [], e)) errs.push('usefulGod.precedence 含未启用引擎 ' + e); });
    }
    return { ok: errs.length === 0, errors: errs };
  }

  /* ═══════════ 证据 / 决策 / 轨迹 构造 ═══════════ */
  function Ctx(profile) {
    this.profile = profile; this.evSeq = 0; this.trace = []; this.diagnostics = []; this.configVersion = profile.profileId + '@' + RS.VERSION;
  }
  Ctx.prototype.ev = function (ruleId, cls, polarity, weight, refs, text, params) {
    return { id: 'E' + (++this.evSeq), ruleId: ruleId, ruleClass: cls, polarity: polarity, weight: weight == null ? undefined : r2(weight), factRefs: refs || [], messageKey: ruleId, params: params || {}, text: text };
  };
  Ctx.prototype.tr = function (ruleId, cls, phase, fired, note, refs) {
    this.trace.push({ seq: this.trace.length + 1, ruleId: ruleId, ruleClass: cls, phase: phase, fired: !!fired, note: note || '', factRefs: refs || [] });
  };
  Ctx.prototype.decision = function (value, status, ev, counter, ruleIds, extra) {
    var d = { value: value, status: status, evidence: ev || [], counterEvidence: counter || [], ruleIds: uniq(ruleIds || []), configVersion: this.configVersion };
    if (extra) Object.keys(extra).forEach(function (k) { d[k] = extra[k]; });
    return d;
  };

  /* ═══════════ 事实（只读） ═══════════ */
  function buildFacts(r) {
    var dm = r.dayMaster.gan, dmEl = GAN_WX[dm];
    var list = r.pillars.map(function (p, i) {
      var hidden = ZHI_HIDE[p.zhi].split('').map(function (s, k) { return { stem: s, qi: QI[k], qiCN: QI_CN[QI[k]], element: GAN_WX[s], tenGod: tenGod(dm, s) }; });
      return {
        pos: i, name: PNAME[i], cn: PCN[i], stem: p.gan, branch: p.zhi, ganzhi: p.gan + p.zhi, index60: gzIndex(p.gan + p.zhi),
        stemElement: GAN_WX[p.gan], branchElement: ZHI_WX[p.zhi], stemPolarity: GAN_YANG[p.gan] ? '阳' : '阴',
        hidden: hidden, nayin: p.naYin, tenGodOfStem: i === 2 ? '日主' : tenGod(dm, p.gan), changsheng: p.diShi, xunKong: p.xunKong
      };
    });
    var pillars = {}; list.forEach(function (p) { pillars[p.name] = p; });
    return {
      pillars: pillars, pillarList: list, siZhu: list.map(function (p) { return p.ganzhi; }).join(' '),
      dayMaster: { stem: dm, element: dmEl, polarity: GAN_YANG[dm] ? '阳' : '阴' },
      gender: r.gender === 0 ? 'female' : 'male', genderCN: r.gender === 0 ? '女' : '男',
      solar: r.solar, lunarText: r.lunarText, monthBranch: list[1].branch,
      trueSolar: r.trueSolar || null, dst: r.dst || null, tongxing: !!r.tongxing
    };
  }

  /* ═══════════ 天干关系 + 地支关系（发现） ═══════════ */
  function detectRelations(F, ctx) {
    var cfg = ctx.profile.relations, T = RS.RULEPACKS.TRANSFORM, L = F.pillarList, hits = [], seq = 0;
    function hit(kind, type, parts, extra) {
      var h = { id: 'R' + (++seq), kind: kind, type: type, participants: parts, adjacency: parts.length === 2 ? Math.abs(parts[0].pos - parts[1].pos) : null, discoveredBy: extra.rule, state: { detected: true, effective: null, transformed: null }, adjudication: null };
      Object.keys(extra).forEach(function (k) { if (k !== 'rule') h[k] = extra[k]; });
      hits.push(h); return h;
    }
    function part(i, which) { return { pos: i, name: PNAME[i], cn: PCN[i], value: which === 'stem' ? L[i].stem : L[i].branch, ref: PNAME[i] + '.' + which }; }
    // 天干：生/克/五合
    for (var i = 0; i < 4; i++) for (var j = i + 1; j < 4; j++) {
      var a = L[i].stem, b = L[j].stem, ea = GAN_WX[a], eb = GAN_WX[b];
      if (WX_GEN[ea] === eb) hit('stem', 'generate', [part(i, 'stem'), part(j, 'stem')], { rule: 'REL.STEM.GENERATE.001', from: i, to: j, text: a + '生' + b });
      else if (WX_GEN[eb] === ea) hit('stem', 'generate', [part(i, 'stem'), part(j, 'stem')], { rule: 'REL.STEM.GENERATE.001', from: j, to: i, text: b + '生' + a });
      if (WX_CTRL[ea] === eb) hit('stem', 'control', [part(i, 'stem'), part(j, 'stem')], { rule: 'REL.STEM.CONTROL.001', from: i, to: j, text: a + '克' + b });
      else if (WX_CTRL[eb] === ea) hit('stem', 'control', [part(i, 'stem'), part(j, 'stem')], { rule: 'REL.STEM.CONTROL.001', from: j, to: i, text: b + '克' + a });
      if (WUHE[a] === b) hit('stem', 'combine', [part(i, 'stem'), part(j, 'stem')], { rule: 'REL.STEM.COMBINE.001', targetElement: WUHE_TARGET[a + b] || WUHE_TARGET[b + a], text: a + b + '合(化' + (WUHE_TARGET[a + b] || WUHE_TARGET[b + a]) + ')' });
    }
    ctx.tr('REL.STEM.COMBINE.001', 'DET', 'relations', hits.some(function (h) { return h.type === 'combine'; }), '天干五合发现 ' + hits.filter(function (h) { return h.type === 'combine'; }).length + ' 组');
    // 争合/妒合：同一干位参与两组合
    var combos = hits.filter(function (h) { return h.kind === 'stem' && h.type === 'combine'; });
    combos.forEach(function (h) {
      h.competing = combos.some(function (o) { return o !== h && o.participants.some(function (p) { return h.participants.some(function (q) { return q.pos === p.pos; }); }); });
      if (h.competing) { h.competeType = '争合/妒合'; ctx.tr('REL.STEM.COMPETE.001', 'DET', 'relations', true, h.text + ' 有他干争合', h.participants.map(function (p) { return p.ref; })); }
    });
    // 地支：两支关系
    var Z = L.map(function (p) { return p.branch; });
    for (i = 0; i < 4; i++) for (j = i + 1; j < 4; j++) {
      var za = Z[i], zb = Z[j], pr = [part(i, 'branch'), part(j, 'branch')];
      if (LIUHE[za] === zb) hit('branch', 'six_harmony', pr, { rule: 'REL.BRANCH.SIX_HARMONY.001', targetElement: T.liuheTarget[za + zb] || T.liuheTarget[zb + za], text: za + zb + '六合' });
      if (CHONG[za] === zb) hit('branch', 'six_clash', pr, { rule: 'REL.BRANCH.SIX_CLASH.001', text: za + zb + '相冲' });
      if (HAI[za] === zb) hit('branch', 'harm', pr, { rule: 'REL.BRANCH.HARM.001', text: za + zb + '相害' });
      if (PO[za] === zb) hit('branch', 'break', pr, { rule: 'REL.BRANCH.BREAK.001', text: za + zb + '相破' });
      if (za === zb && has(ZIXING, za)) hit('branch', 'self_punish', pr, { rule: 'REL.BRANCH.PUNISH.001', text: za + za + '自刑' });
      XING2.forEach(function (g) { if ((za === g[0] && zb === g[1]) || (za === g[1] && zb === g[0])) hit('branch', 'punish', pr, { rule: 'REL.BRANCH.PUNISH.001', text: za + zb + '相刑(' + g[2] + ')' }); });
      XING3.forEach(function (g) { if (za !== zb && has(g.slice(0, 3), za) && has(g.slice(0, 3), zb)) hit('branch', 'punish', pr, { rule: 'REL.BRANCH.PUNISH.001', text: za + zb + '相刑(' + g[3] + '·二支)' }); });
      if (cfg.enableDarkCombinations) T.darkCombos.forEach(function (d) { if ((za === d[0] && zb === d[1]) || (za === d[1] && zb === d[0])) hit('branch', 'dark', pr, { rule: 'REL.BRANCH.DARK.001', targetElement: d[2], candidate: true, text: za + zb + '暗合(化' + d[2] + ')' }); });
    }
    // 三合局 / 三会方（三支齐全）；半合（含中神，配置开启时作候选）
    function present(z) { var o = []; Z.forEach(function (x, k) { if (x === z) o.push(k); }); return o; }
    [SANHE, SANHUI].forEach(function (TABLE, ti) {
      TABLE.forEach(function (g) {
        var ps = [present(g[0]), present(g[1]), present(g[2])];
        if (ps.every(function (x) { return x.length; })) {
          var parts = []; ps.forEach(function (x) { x.forEach(function (k) { parts.push(part(k, 'branch')); }); });
          hit('branch', ti === 0 ? 'triple' : 'directional', parts, { rule: ti === 0 ? 'REL.BRANCH.TRIPLE.001' : 'REL.BRANCH.DIRECTIONAL.001', targetElement: g[3], text: g[0] + g[1] + g[2] + (ti === 0 ? '三合' : '三会') + g[3] + (ti === 0 ? '局' : '方') });
        } else if (ti === 0 && cfg.enableHalfCombinations && ps[1].length) {
          [[0, 1], [1, 2]].forEach(function (pair) {
            if (ps[pair[0]].length && ps[pair[1]].length) hit('branch', 'half', [part(ps[pair[0]][0], 'branch'), part(ps[pair[1]][0], 'branch')], { rule: 'REL.BRANCH.HALF.001', targetElement: g[3], candidate: true, text: g[pair[0]] + g[pair[1]] + '半合' + g[3] });
          });
        }
      });
    });
    ctx.tr('REL.BRANCH.TRIPLE.001', 'DET', 'relations', hits.some(function (h) { return h.type === 'triple'; }), '三合局齐全 ' + hits.filter(function (h) { return h.type === 'triple'; }).length + ' 组');
    ctx.tr('REL.BRANCH.HALF.001', 'CFG', 'relations', cfg.enableHalfCombinations, cfg.enableHalfCombinations ? '半合候选已开启' : '半合默认关闭');
    ctx.tr('REL.BRANCH.DARK.001', 'CFG', 'relations', cfg.enableDarkCombinations, cfg.enableDarkCombinations ? '暗合候选已开启' : '暗合默认关闭');
    return hits;
  }

  /* ═══════════ 月令旺相休囚死（节月；辰戌丑未土旺） ═══════════ */
  function seasonState(el, monthBranch) {
    var M = ZHI_WX[monthBranch];
    if (el === M) return '旺'; if (WX_GEN[M] === el) return '相'; if (WX_GEN[el] === M) return '休'; if (WX_CTRL[el] === M) return '囚'; return '死';
  }

  /* ═══════════ 合化与冲的裁决（派生状态，不改原局） ═══════════ */
  function adjudicate(F, hits, ctx) {
    var T = RS.RULEPACKS.TRANSFORM, cfg = ctx.profile.relations, L = F.pillarList, mb = F.monthBranch;
    var combineTypes = ['combine', 'six_harmony', 'triple', 'directional', 'half', 'dark'];
    function isPart(h, pos) { return h.participants.some(function (p) { return p.pos === pos; }); }
    function targetRooted(h) { // 化神有根：非参与位天干透出、或非参与位地支本气
      var t = h.targetElement; if (!t) return { ok: false, by: '' };
      for (var i = 0; i < 4; i++) {
        if (h.kind === 'stem' ? isPart(h, i) : false) continue;
        if (GAN_WX[L[i].stem] === t && !(h.kind === 'stem' && isPart(h, i))) return { ok: true, by: L[i].cn + '干' + L[i].stem + '透' };
      }
      for (i = 0; i < 4; i++) { if (h.kind === 'branch' && isPart(h, i)) continue; if (L[i].hidden[0].element === t) return { ok: true, by: L[i].cn + '支' + L[i].branch + '本气' }; }
      return { ok: false, by: '' };
    }
    // 先判六冲有效性所需：各支是否在（发现层）六合/三合/三会中
    var clashHits = hits.filter(function (h) { return h.type === 'six_clash'; });
    var branchCombos = hits.filter(function (h) { return h.kind === 'branch' && has(combineTypes, h.type); });
    hits.forEach(function (h) {
      if (!has(combineTypes, h.type)) return;
      var ev = [], counter = [], blocked = null, weakened = null, refs = h.participants.map(function (p) { return p.ref; });
      var t = h.targetElement, st = t ? seasonState(t, mb) : null;
      var seasonal = t && ((st === '旺' || st === '相') || (h.kind === 'branch' && isPart(h, 1)));
      if (seasonal) ev.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'support', 1, refs, '化神' + t + (isPart(h, 1) && h.kind === 'branch' ? '·月支在局中' : '得令(' + st + ')')));
      else if (t) counter.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'oppose', 1, refs, '化神' + t + '不得令(' + st + ')'));
      var root = targetRooted(h);
      if (root.ok) ev.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'support', 0.5, refs, '化神有根：' + root.by));
      else if (t) counter.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'oppose', 0.5, refs, '化神无根（局外不见' + t + '）'));
      if (h.adjacency != null) {
        if (h.adjacency <= cfg.remoteCombinationMaxDistance) ev.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'support', 0.5, refs, '相邻(隔' + (h.adjacency - 1) + '位)'));
        else { counter.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'oppose', 1, refs, '遥隔(隔' + (h.adjacency - 1) + '位)·合力弱')); if (!T.allowRemoteCombination) blocked = '遥隔不作合'; }
      }
      if (h.kind === 'branch') { // 参与支被局外支所冲 → 严重
        var clashed = clashHits.filter(function (c) { return c.participants.some(function (p) { return isPart(h, p.pos); }) && c.participants.some(function (p) { return !isPart(h, p.pos); }); });
        if (clashed.length) { counter.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'oppose', 1.5, refs, '参与支被冲：' + clashed.map(function (c) { return c.text; }).join('、'))); if (T.blocking.severeClash === 'hard') blocked = blocked || '合遭冲破'; else weakened = weakened || '合遭冲·减力'; }
      } else { // 天干：相邻他干克其一 → 减力
        var ctrl = hits.filter(function (c) { return c.type === 'control' && c.participants.some(function (p) { return isPart(h, p.pos); }) && c.participants.some(function (p) { return !isPart(h, p.pos); }) && c.adjacency === 1; });
        if (ctrl.length) { counter.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'oppose', 0.5, refs, '合干邻位受克：' + ctrl.map(function (c) { return c.text; }).join('、'))); weakened = weakened || '合干受克·减力'; }
      }
      if (h.competing) { counter.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'oppose', 1, refs, '争合/妒合')); if (T.blocking.competingCombination === 'downgrade') weakened = weakened || '争合·减力'; else blocked = blocked || '争合不成'; }
      var dmInvolved = h.kind === 'stem' && isPart(h, 2);
      if (dmInvolved) ev.push(ctx.ev('TRANS.ADJ.001', 'CFG', 'neutral', 0, refs, '日主参与合：是否从化交由特殊结构(化气)裁决，此处只记羁绊'));
      var value;
      if (blocked) value = 'blocked';
      else if (weakened) value = 'weakened';
      else if (h.candidate) value = 'active';   // 半合/暗合：仅候选，不判成化
      else if (t && seasonal && (root.ok || !T.requireTargetElementRoot) && !dmInvolved) value = 'transformed';
      else value = 'active';
      h.adjudication = ctx.decision(value, 'configured', ev, counter, ['TRANS.ADJ.001'], { note: blocked || weakened || (value === 'transformed' ? '合而化' + t : (t ? '合而不化(' + t + '气未成)' : '合')) });
      h.state.effective = value !== 'blocked'; h.state.transformed = value === 'transformed';
      ctx.tr('TRANS.ADJ.001', 'CFG', 'relations', true, h.text + ' → ' + (STATE_CN[value] || value) + (h.adjudication.note ? '（' + h.adjudication.note + '）' : ''), refs);
    });
    // 六冲有效性：参与支若在有效六合/三合/三会中 → 合解冲(减力)
    clashHits.forEach(function (c) {
      var held = branchCombos.filter(function (b) { return b.state.effective && !b.candidate && c.participants.some(function (p) { return isPart(b, p.pos); }); });
      var refs = c.participants.map(function (p) { return p.ref; });
      if (held.length) { c.adjudication = ctx.decision('weakened', 'configured', [], [ctx.ev('TRANS.CLASH.EFFECTIVE.001', 'CFG', 'oppose', 1, refs, '冲之一方被合牵制：' + held.map(function (b) { return b.text; }).join('、'))], ['TRANS.CLASH.EFFECTIVE.001'], { note: '合解冲·减力' }); c.state.effective = true; c.weakened = true; }
      else { c.adjudication = ctx.decision('active', 'certain', [ctx.ev('TRANS.CLASH.EFFECTIVE.001', 'CFG', 'support', 1, refs, '相冲有效（无合牵制）')], [], ['TRANS.CLASH.EFFECTIVE.001'], { note: '冲有效' }); c.state.effective = true; }
      c.state.transformed = false;
      ctx.tr('TRANS.CLASH.EFFECTIVE.001', 'CFG', 'relations', true, c.text + ' → ' + (STATE_CN[c.adjudication.value] || c.adjudication.value), refs);
    });
    hits.forEach(function (h) { if (!h.adjudication) { h.adjudication = ctx.decision('active', 'certain', [], [], [h.discoveredBy], { note: '发现即有效（生克刑害破不设裁决配置）' }); h.state.effective = true; h.state.transformed = false; } });
    // 派生状态（供旺衰/格局用）：各柱地支/天干状态
    var branchState = [0, 1, 2, 3].map(function (i) {
      var s = { clashed: false, clashWeakened: false, held: false, transformedTo: null, notes: [] };
      hits.forEach(function (h) {
        if (h.kind !== 'branch' || !isPart(h, i)) return;
        if (h.type === 'six_clash') { s.clashed = true; if (h.weakened) s.clashWeakened = true; s.notes.push(h.text + (h.weakened ? '(减力)' : '')); }
        if (has(combineTypes, h.type) && h.state.effective && !h.candidate) { s.held = true; s.notes.push(h.text + '·' + h.adjudication.value); if (h.state.transformed) s.transformedTo = h.targetElement; }
      });
      return s;
    });
    var stemState = [0, 1, 2, 3].map(function (i) {
      var s = { combinedAway: false, transformed: false, notes: [] };
      hits.forEach(function (h) {
        if (h.kind !== 'stem' || h.type !== 'combine' || !isPart(h, i) || !h.state.effective) return;
        if (i !== 2) s.combinedAway = true; s.transformed = !!h.state.transformed; s.notes.push(h.text + '·' + h.adjudication.value);
      });
      return s;
    });
    /* 触发强度（展示层，RULEPACKS.DISPLAY）——🔴 必须放在 branchState/stemState 派生**之后**：
       它只写 h.intensity 供界面标注，旺衰/格局/用神一概不读，放在这里从结构上保证它回流不到裁决里。
       只给已生效的关系标强度；blocked 的已有「不成/遥隔不作合」的说法，再标强度反而误导。 */
    var DSP = RS.RULEPACKS.DISPLAY;
    if (DSP) {
      hits.forEach(function (h) {
        h.intensity = null;
        if (!h.state.effective || h.type === 'generate' || h.type === 'control') return;
        var base = DSP.intensityBase[h.type];
        if (base == null) return;
        var adj = h.adjacency == null ? 1 : h.adjacency;
        var step = DSP.intensityByDistance[adj];
        if (step == null) step = DSP.intensityByDistance[DSP.intensityByDistance.length - 1];
        var lv = Math.max(1, Math.min(3, base + step));
        h.intensity = { level: lv, label: DSP.intensityLabels[lv],
                        basis: h.adjacency == null ? '多柱参与' : (h.adjacency === 1 ? '相邻两柱' : '相隔 ' + (h.adjacency - 1) + ' 位'),
                        note: DSP.note };
      });
    }
    var summary = { detected: hits.length, effective: hits.filter(function (h) { return h.state.effective; }).length, transformed: hits.filter(function (h) { return h.state.transformed; }).length };
    return { hits: hits, branchState: branchState, stemState: stemState, summary: summary };
  }

  /* ═══════════ 通根 / 透干 ═══════════ */
  function detectRoots(F, R) {
    var L = F.pillarList, out = [];
    L.forEach(function (sp, i) {
      L.forEach(function (bp, j) {
        bp.hidden.forEach(function (h) {
          if (h.element !== sp.stemElement) return;
          var bs = R.branchState[j];
          out.push({ stemPos: i, stemName: sp.name, stem: sp.stem, branchPos: j, branchName: bp.name, branch: bp.branch, hiddenStem: h.stem, qi: h.qi, qiCN: h.qiCN, exactStem: h.stem === sp.stem, status: bs.transformedTo && bs.transformedTo !== h.element ? 'transformed' : (bs.clashed && !bs.clashWeakened ? 'clashed' : 'intact'), ref: bp.name + '.hidden.' + h.stem });
        });
      });
    });
    return out;
  }
  function detectExposures(F) {
    var L = F.pillarList, out = [];
    L.forEach(function (bp, j) {
      bp.hidden.forEach(function (h) {
        var positions = []; L.forEach(function (sp, i) { if (sp.stem === h.stem) positions.push({ pos: i, name: sp.name, cn: sp.cn, isDayMaster: i === 2 }); });
        out.push({ branchPos: j, branchName: bp.name, branch: bp.branch, hiddenStem: h.stem, qi: h.qi, qiCN: h.qiCN, tenGod: h.tenGod, positions: positions, exposed: positions.some(function (p) { return !p.isDayMaster; }), isMonth: j === 1 });
      });
    });
    return out;
  }

  /* ═══════════ 五行份额（HEU shareModel） ═══════════ */
  function elementShares(F) {
    var W = RS.RULEPACKS.STRENGTH.shareModel, s = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }, tot = 0;
    F.pillarList.forEach(function (p) {
      s[p.stemElement] += W.stem; tot += W.stem;
      p.hidden.forEach(function (h) { s[h.element] += W[h.qi]; tot += W[h.qi]; });
    });
    var share = {}; ELS.forEach(function (e) { share[e] = tot ? r2(s[e] / tot) : 0; });
    return share;
  }

  /* ═══════════ 贡献账本 + 五级旺衰 ═══════════ */
  function evaluateStrength(F, R, roots, ctx) {
    var W = RS.RULEPACKS.STRENGTH, P = ctx.profile.strength, TH = P.thresholds, L = F.pillarList, dm = F.dayMaster, contribs = [], ev = [], counter = [];
    function add(c) { c.finalWeight = r2(c.baseWeight * Object.keys(c.multipliers).reduce(function (m, k) { return m * c.multipliers[k]; }, 1)); contribs.push(c); return c; }
    // 月令
    var st = seasonState(dm.element, F.monthBranch);
    add({ sourceRef: 'month.branch', category: 'season', direction: W.season[st] > 0 ? 1 : -1, baseWeight: W.season[st], multipliers: {}, ruleIds: ['SEASON.STATE.001', 'STRENGTH.CONTRIB.SEASON.001'], text: '日主' + dm.element + '于' + F.monthBranch + '月' + st });
    ctx.tr('SEASON.STATE.001', 'DET', 'strength', true, '日主' + dm.element + ' 月令' + F.monthBranch + ' → ' + st, ['month.branch']);
    // 天干（不含日干）
    L.forEach(function (p, i) {
      if (i === 2) return;
      var g = groupOfEl(p.stemElement, dm.element), cat = GROUP_CAT[g], base = W.stem[cat], mult = { position: W.stemPosition[p.name] };
      if (R.stemState[i].combinedAway) mult.combinedAway = W.multipliers.combinedAway;
      add({ sourceRef: p.name + '.stem', category: cat, group: g, direction: base > 0 ? 1 : -1, baseWeight: base, multipliers: mult, ruleIds: ['STRENGTH.CONTRIB.STEM.001'], text: p.cn + '干' + p.stem + '(' + p.tenGodOfStem + ')' + (mult.combinedAway ? '·合去减力' : '') });
    });
    // 藏干（四支）
    L.forEach(function (p, j) {
      var bs = R.branchState[j], posw = W.branchPosition[p.name];
      if (bs.transformedTo) {
        var g2 = groupOfEl(bs.transformedTo, dm.element), cat2 = GROUP_CAT[g2], base2 = W.hiddenStems.main * (has(['companion', 'resource'], cat2) ? 1 : -1);
        add({ sourceRef: p.name + '.branch', category: cat2, group: g2, direction: base2 > 0 ? 1 : -1, baseWeight: base2, multipliers: { position: posw, transformedBranch: W.multipliers.transformedBranch }, ruleIds: ['STRENGTH.CONTRIB.HIDDEN.001', 'TRANS.ADJ.001'], text: p.cn + '支' + p.branch + '化' + bs.transformedTo + '(以化神论)' });
        return;
      }
      p.hidden.forEach(function (h) {
        var g = groupOfEl(h.element, dm.element), cat = GROUP_CAT[g], base = W.hiddenStems[h.qi] * (has(['companion', 'resource'], cat) ? 1 : -1), mult = { position: posw };
        if (bs.clashed && !bs.clashWeakened) mult.clashed = W.multipliers.clashed;
        var c = add({ sourceRef: p.name + '.hidden.' + h.stem, category: cat, group: g, direction: base > 0 ? 1 : -1, baseWeight: base, multipliers: mult, ruleIds: ['STRENGTH.CONTRIB.HIDDEN.001'], text: p.cn + '支' + p.branch + '藏' + h.stem + '(' + h.qiCN + '·' + h.tenGod + ')' + (mult.clashed ? '·被冲减力' : '') });
        if (h.qi === 'main' && h.stem === dm.stem) add({ sourceRef: c.sourceRef, category: 'root', group: '比劫', direction: 1, baseWeight: W.rootExact, multipliers: { position: posw }, ruleIds: ['STRENGTH.ROOT.001'], text: p.cn + '支' + p.branch + '本气同干根(' + h.stem + ')' });
      });
    });
    var score = r2(contribs.reduce(function (s, c) { return s + c.finalWeight; }, 0));
    function bandOf(x) { return x <= TH.extremelyWeak ? '极弱' : x <= TH.weak ? '偏弱' : x < TH.balancedHigh ? '中和' : x < TH.extremelyStrong ? '偏旺' : '极旺'; }
    var band = bandOf(score), m = P.boundaryAmbiguityMargin, near = null;
    [TH.extremelyWeak, TH.weak, TH.balancedHigh, TH.extremelyStrong].forEach(function (t) { if (Math.abs(score - t) <= m) near = t; });
    var cands = near != null ? uniq([bandOf(near - m - 0.001), bandOf(near + m + 0.001)]) : [band];
    contribs.forEach(function (c) { (c.direction > 0 ? ev : counter).push(ctx.ev(c.ruleIds[c.ruleIds.length - 1], c.category === 'season' ? 'DET' : 'HEU', c.direction > 0 ? 'support' : 'oppose', Math.abs(c.finalWeight), [c.sourceRef], c.text + ' ' + (c.finalWeight > 0 ? '+' : '') + c.finalWeight)); });
    var rootsDM = roots.filter(function (x) { return x.stemPos === 2; });
    var nearestDist = Math.min.apply(null, [TH.extremelyWeak, TH.weak, TH.balancedHigh, TH.extremelyStrong].map(function (t) { return Math.abs(score - t); }));
    var conf = near != null ? 0.5 : Math.min(0.95, r2(0.55 + nearestDist / 6));
    ctx.tr('STRENGTH.BAND.001', 'HEU', 'strength', true, '旺衰分 ' + score + ' → ' + band + (near != null ? '（近阈值 ' + near + '，候选 ' + cands.join('/') + '）' : ''));
    return {
      score: score, band: band, bandCandidates: cands, ambiguous: near != null, nearThreshold: near, confidence: conf, contributions: contribs, evidence: ev, counterEvidence: counter,
      season: { state: st, monthBranch: F.monthBranch, monthElement: ZHI_WX[F.monthBranch] },
      rootsOfDayMaster: rootsDM, hasMainRoot: rootsDM.some(function (x) { return x.qi === 'main' && x.status !== 'transformed'; }), hasAnyRoot: rootsDM.some(function (x) { return x.status !== 'transformed'; })
    };
  }

  /* ═══════════ 特殊结构（专旺 / 从财 / 从官杀 / 从儿 / 化气）：先候选、再否决 ═══════════ */
  function evaluateSpecial(F, R, S, shares, ctx) {
    var FL = RS.RULEPACKS.FOLLOW, L = F.pillarList, dm = F.dayMaster, out = [];
    var gs = {}; GROUPS.forEach(function (g) { gs[g] = shares[elOfGroup(g, dm.element)]; });
    function exposedGroup(g) { return L.some(function (p, i) { return i !== 2 && groupOfEl(p.stemElement, dm.element) === g; }); }
    function mainQiGroup(g) { return L.some(function (p) { return groupOfEl(p.hidden[0].element, dm.element) === g; }); }
    function countGroup(g) { var n = 0; L.forEach(function (p, i) { if (i !== 2 && groupOfEl(p.stemElement, dm.element) === g) n++; if (groupOfEl(p.hidden[0].element, dm.element) === g) n++; }); return n; }
    function cand(kind, name, targetEl, ev, dis, extra) {
      var hard = dis.filter(function (d) { return d.hard; });
      var c = { kind: kind, name: name, targetElement: targetEl, qualified: hard.length === 0, status: hard.length ? 'rejected' : 'configured', evidence: ev, disqualifiers: dis, confidence: hard.length ? 0 : r2(Math.min(0.9, 0.5 + 0.1 * ev.length - 0.1 * dis.length)), ruleIds: [extra.rule] };
      if (extra.note) c.note = extra.note; out.push(c); ctx.tr(extra.rule, 'CFG', 'strength', c.qualified, name + (c.qualified ? ' 资格成立' : ' 否决：' + hard.map(function (d) { return d.text; }).join('、'))); return c;
    }
    // 专旺：三合/三会全 或 份额 ≥ 阈值 或（土日主）四库支 ≥ earthStoreCount 且生于土月（稼穑）
    var fullJu = R.hits.filter(function (h) { return (h.type === 'triple' || h.type === 'directional') && h.targetElement === dm.element && h.state.effective; });
    var stores = L.filter(function (p) { return has(['辰', '戌', '丑', '未'], p.branch); }).length;
    var jiaSe = dm.element === '土' && stores >= FL.earthStoreCount && ZHI_WX[F.monthBranch] === '土';
    if (fullJu.length || shares[dm.element] >= FL.zhuanwangShare || jiaSe) {
      var ev1 = [ctx.ev('SPECIAL.ZHUANWANG.001', 'CFG', 'support', 1, ['pillars'], fullJu.length ? fullJu.map(function (h) { return h.text; }).join('、') : jiaSe ? '土日主生于土月、四库支现 ' + stores + ' 处（稼穑）' : '日主五行份额 ' + Math.round(shares[dm.element] * 100) + '% ≥ ' + Math.round(FL.zhuanwangShare * 100) + '%')];
      var dis1 = [];
      if (exposedGroup('官杀')) dis1.push({ hard: true, text: '官杀透干逆其旺势' });
      if (mainQiGroup('官杀')) dis1.push({ hard: true, text: '官杀有根（地支本气）' });
      if (exposedGroup('财')) dis1.push({ hard: false, text: '财星透干（耗旺神，降格）' });
      cand('专旺', FL.names[dm.element], dm.element, ev1, dis1, { rule: 'SPECIAL.ZHUANWANG.001', note: '一方秀气' });
    }
    // 从格三种：日主无本气根、份额低、无印比救应；所从之神独旺
    var weakDM = !S.hasMainRoot && shares[dm.element] <= FL.fakeFollowShare;
    if (weakDM) {
      var trueWeak = shares[dm.element] <= FL.dayMasterMaxShare;
      [['财', '从财格', 'SPECIAL.FOLLOW.001'], ['官杀', '从官杀格', 'SPECIAL.FOLLOW.001'], ['食伤', '从儿格', 'SPECIAL.FOLLOW.001']].forEach(function (spec) {
        var g = spec[0], dominant = gs[g] >= FL.dominantShare || countGroup(g) >= FL.dominantCount;
        var isMax = GROUPS.every(function (o) { return o === g || gs[g] >= gs[o]; });
        if (!dominant || !isMax) return;
        var ev = [ctx.ev(spec[2], 'CFG', 'support', 1, ['pillars'], g + '独旺（份额 ' + Math.round(gs[g] * 100) + '%·现 ' + countGroup(g) + ' 处）'), ctx.ev(spec[2], 'CFG', 'support', 1, ['day.stem'], '日主无本气根、份额 ' + Math.round(shares[dm.element] * 100) + '%' + (trueWeak ? '' : '（介于真从与假从之间）'))];
        var dis = [];
        if (exposedGroup('印')) dis.push({ hard: true, text: '印星透干生身（有救应不从）' });
        if (exposedGroup('比劫')) dis.push({ hard: true, text: '比劫透干帮身（不从）' });
        if (g === '官杀' && exposedGroup('食伤')) dis.push({ hard: true, text: '食伤透干制杀（杀受制不从）' });
        if (g === '财' && exposedGroup('官杀')) dis.push({ hard: false, text: '财官并透（从财兼见官杀，降格）' });
        if (g === '食伤' && exposedGroup('官杀')) dis.push({ hard: true, text: '从儿见官杀（儿逢官杀，破）' });
        if (!trueWeak) dis.push({ hard: false, text: '日主尚有微气 → 假从' });
        cand('从' + g, (trueWeak ? '' : '假') + spec[1], elOfGroup(g, dm.element), ev, dis, { rule: spec[2], note: trueWeak ? '弃命相从' : '假从' });
      });
    }
    // 化气：日干合月干或时干
    [1, 3].forEach(function (j) {
      if (WUHE[dm.stem] !== L[j].stem) return;
      var t = WUHE_TARGET[dm.stem + L[j].stem] || WUHE_TARGET[L[j].stem + dm.stem], st = seasonState(t, F.monthBranch);
      var ev = [ctx.ev('SPECIAL.HUAQI.001', 'CFG', 'support', 1, ['day.stem', L[j].name + '.stem'], '日干' + dm.stem + '合' + L[j].cn + '干' + L[j].stem + '化' + t)];
      var dis = [];
      if (!(st === '旺' || st === '相')) dis.push({ hard: true, text: '化神' + t + '不得月令(' + st + ')' });
      var keTou = L.some(function (p, i) { return i !== 2 && i !== j && GAN_WX[p.stem] === WX_CTRLBY[t]; });
      if (keTou) dis.push({ hard: true, text: '柱见' + WX_CTRLBY[t] + '克化神' });
      if (S.hasMainRoot) dis.push({ hard: true, text: '日主有本气根、不肯化' });
      var helpTou = L.some(function (p, i) { return i !== 2 && i !== j && has(['印', '比劫'], groupOfEl(p.stemElement, dm.element)); });
      if (helpTou) dis.push({ hard: true, text: '印比透干助日主、不肯化（假化）' });
      if (has(L.map(function (p) { return p.branch; }), '辰')) ev.push(ctx.ev('SPECIAL.HUAQI.001', 'CFG', 'support', 0.5, ['pillars'], '逢辰（化神易引出）'));
      cand('化气', t + '化气格', t, ev, dis, { rule: 'SPECIAL.HUAQI.001', note: '日主从化' });
    });
    var qualified = out.filter(function (c) { return c.qualified; }).sort(function (a, b) { return b.confidence - a.confidence; });
    return { candidates: out, qualified: qualified, primary: qualified[0] || null };
  }

  /* ═══════════ 格局：月令候选 → 成格/破格/救应 → 排序与淘汰原因 ═══════════ */
  function evaluatePatterns(F, R, S, special, exposures, ctx) {
    var PR = RS.RULEPACKS.PATTERN, L = F.pillarList, dm = F.dayMaster, mp = L[1];
    var exposedTG = []; L.forEach(function (p, i) { if (i !== 2) exposedTG.push(p.tenGodOfStem); });
    var conds = {
      monthClashed: R.branchState[1].clashed && !R.branchState[1].clashWeakened,
      monthCombined: R.branchState[1].held,
      bodyWeak: has(['偏弱', '极弱'], S.band), bodyStrong: has(['偏旺', '极旺'], S.band),
      jinShuiShangGuan: dm.element === '金' && ZHI_WX[F.monthBranch] === '水',
      noWealthOfficer: !exposedTG.some(function (t) { return has(['正财', '偏财', '正官', '七杀'], t); })
    };
    function when(w) {
      if (!w) return true;
      if (w.has && !w.has.some(function (t) { return has(exposedTG, t); })) return false;
      if (w.hasAll && !w.hasAll.every(function (t) { return has(exposedTG, t); })) return false;
      if (w.not && w.not.some(function (t) { return has(exposedTG, t); })) return false;
      if (w.hasAny2 && !w.hasAny2.some(function (grp) { return grp.some(function (t) { return has(exposedTG, t); }); })) return false;
      if (w.cond && !conds[w.cond]) return false;
      if (w.notCond && conds[w.notCond]) return false;
      return true;
    }
    function nameFor(h) {
      var g = TG_GROUP[h.tenGod];
      if (g === '比劫') { if (GAN_YANG[dm.stem] && BLADE_ZHI[dm.stem] === mp.branch) return '阳刃格'; if (LU_ZHI[dm.stem] === mp.branch) return '建禄格'; return '月劫格'; }
      return h.tenGod + '格';
    }
    var monthExp = exposures.filter(function (e) { return e.isMonth; });
    var cands = [];
    mp.hidden.forEach(function (h, k) {
      var e = monthExp[k], name = nameFor(h);
      cands.push({ name: name, kind: '月令', tenGod: h.tenGod, group: TG_GROUP[h.tenGod], stem: h.stem, qi: h.qi, qiCN: h.qiCN, exposed: e.exposed, exposedAt: e.positions.filter(function (p) { return !p.isDayMaster; }).map(function (p) { return p.cn; }), rank: 0, status: 'candidate', formation: [], damage: [], rescue: [], rejectionReasons: [], unmet: [] });
    });
    // 选主候选：本气透 → 本气；否则透出的中/余气；否则本气（藏而不透）
    var primary;
    if (cands[0].group === '比劫' || cands[0].exposed) primary = cands[0];
    else primary = cands.filter(function (c) { return c.exposed; })[0] || cands[0];
    cands.forEach(function (c) {
      if (c === primary) return;
      c.status = 'rejected';
      c.rejectionReasons.push(c.qi === 'main' ? '本气不透，取透出之' + primary.qiCN + primary.stem + '定格' : (c.exposed ? '中/余气虽透，本气' + primary.stem + '已取格' : c.qiCN + c.stem + '藏而不透'));
    });
    ctx.tr('PATTERN.CANDIDATE.001', 'CFG', 'pattern', true, '月令' + F.monthBranch + ' 候选 ' + cands.map(function (c) { return c.name + (c.exposed ? '(透)' : '(藏)'); }).join('/') + ' → 取 ' + primary.name);
    // 成败救应
    function adjudicatePattern(c) {
      var rules = PR[c.name]; if (!rules) { c.status = 'ambiguous'; c.note = '该格未收录成败规则'; return; }
      c.use = rules.use; c.useful = rules.useful;
      /* unmet＝本格规则表里**没有满足**的成格/破格条件。原先 when() 为假时连 trace 都不写，
         于是界面只能说「尚不能确认」却讲不出差在哪一条。这是纯增字段：
         status / confidence 的计算一概不读它，判定结果一字不变。 */
      rules.formation.forEach(function (f) {
        if (when(f.when)) { c.formation.push({ ruleId: f.id, text: f.text }); ctx.tr(f.id, 'CFG', 'pattern', true, c.name + ' 成格条件：' + f.text); }
        else c.unmet.push({ ruleId: f.id, text: f.text, kind: 'formation' });
      });
      rules.damage.forEach(function (d) {
        if (!when(d.when)) { c.unmet.push({ ruleId: d.id, text: d.text, kind: 'damage' }); return; }
        var rescued = (d.rescue || []).filter(function (rc) { return when(rc.when); });
        var entry = { ruleId: d.id, text: d.text, rescuedBy: rescued.map(function (rc) { return rc.text; }), rescued: rescued.length > 0 };
        c.damage.push(entry); if (rescued.length) c.rescue.push({ damage: d.text, by: entry.rescuedBy });
        ctx.tr(d.id, 'CFG', 'pattern', true, c.name + ' 破格条件：' + d.text + (rescued.length ? ' → 救应：' + entry.rescuedBy.join('、') : ' → 无救应'));
      });
      var unrescued = c.damage.filter(function (d) { return !d.rescued; });
      c.status = unrescued.length ? 'damaged' : (c.damage.length ? 'rescued' : (c.formation.length ? 'formed' : 'ambiguous'));
      c.confidence = r2(Math.max(0.3, Math.min(0.9, (c.exposed || c.group === '比劫' ? 0.75 : 0.55) + 0.05 * c.formation.length - 0.1 * unrescued.length)));
    }
    adjudicatePattern(primary);
    primary.rank = 1;
    // 外格（特殊结构）成立 → 置于首位，内格降为参照
    var all = [];
    if (special.primary) {
      var sp = special.primary;
      all.push({ name: sp.name, kind: '外格', special: sp.kind, targetElement: sp.targetElement, rank: 1, status: 'formed', formation: sp.evidence.map(function (e) { return { ruleId: e.ruleId, text: e.text }; }), damage: sp.disqualifiers.map(function (d) { return { ruleId: sp.ruleIds[0], text: d.text, rescued: false, soft: !d.hard }; }), rescue: [], rejectionReasons: [], confidence: sp.confidence, note: sp.note });
      primary.rank = 2; primary.note = (primary.note ? primary.note + '；' : '') + '外格' + sp.name + '成立，内格作参照';
    }
    all.push(primary);
    cands.forEach(function (c) { if (c !== primary) { c.rank = all.length + 1; all.push(c); } });
    special.candidates.filter(function (c) { return !c.qualified; }).forEach(function (c) {
      all.push({ name: c.name, kind: '外格', special: c.kind, targetElement: c.targetElement, rank: all.length + 1, status: 'rejected', formation: c.evidence.map(function (e) { return { ruleId: e.ruleId, text: e.text }; }), damage: [], rescue: [], rejectionReasons: c.disqualifiers.filter(function (d) { return d.hard; }).map(function (d) { return d.text; }), confidence: 0 });
    });
    ctx.tr('PATTERN.ADJUDICATE.001', 'CFG', 'pattern', true, '主格 ' + all[0].name + ' · ' + (PST_CN[all[0].status] || all[0].status));
    return { candidates: all, primary: all[0], monthPrimary: primary, exposedTenGods: uniq(exposedTG), conditions: conds };
  }

  /* ═══════════ 五路用神 + 融合 ═══════════ */
  function usefulGodEngines(F, R, S, special, patterns, shares, ctx) {
    var dm = F.dayMaster, L = F.pillarList, cfg = ctx.profile.usefulGod, RP = RS.RULEPACKS, out = {};
    var gs = {}; GROUPS.forEach(function (g) { gs[g] = shares[elOfGroup(g, dm.element)]; });
    function rec(el, role, reason, ruleId, extra) { var o = { element: el, group: groupOfEl(el, dm.element), role: role, reason: reason, ruleId: ruleId }; if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; }); return o; }
    function present(stem) { var tou = L.some(function (p, i) { return i !== 2 && p.stem === stem; }), cang = L.some(function (p) { return p.hidden.some(function (h) { return h.stem === stem; }); }); return tou ? '透' : cang ? '藏' : '无'; }
    // ① 格局用神
    (function () {
      var recs = [], p = patterns.primary, note = '';
      if (!has(cfg.engines, 'pattern')) { out.pattern = { engine: 'pattern', status: 'not-applicable', recommendations: [], note: '未启用' }; return; }
      if (p.kind === '外格') {
        var su = RP.SPECIAL_USEFUL[p.special === '化气' ? '化气' : p.special.replace('从', '从').replace(/^从财$/, '从财').replace(/^从官杀$/, '从官杀').replace(/^从食伤$/, '从儿')] || {};
        if (p.special === '化气') { recs.push(rec(p.targetElement, '喜', '化神', 'UG.PATTERN.001')); recs.push(rec(WX_GENBY[p.targetElement], '喜', '生化神', 'UG.PATTERN.001')); recs.push(rec(WX_CTRLBY[p.targetElement], '忌', '克化神', 'UG.PATTERN.001')); note = su.note; }
        else { (su.xi || []).forEach(function (g, k) { recs.push(rec(elOfGroup(g, dm.element), k === 0 ? '用' : '喜', p.name + '·' + g, 'UG.PATTERN.001')); }); (su.ji || []).forEach(function (g) { recs.push(rec(elOfGroup(g, dm.element), '忌', p.name + '·忌' + g, 'UG.PATTERN.001')); }); note = su.note; }
      } else if (p.useful) {
        p.useful.yong.forEach(function (g) { recs.push(rec(elOfGroup(g, dm.element), '用', p.name + (p.use === '逆' ? '（逆用·制化）' : '（顺用）') + '·' + g, 'UG.PATTERN.001')); });
        p.useful.xi.forEach(function (g) { recs.push(rec(elOfGroup(g, dm.element), '喜', p.name + '·相神' + g, 'UG.PATTERN.001')); });
        p.useful.ji.forEach(function (g) { recs.push(rec(elOfGroup(g, dm.element), '忌', p.name + '·忌' + g, 'UG.PATTERN.001')); });
        // 未救之破格：救应之神升为"用"（药）
        p.damage.filter(function (d) { return !d.rescued; }).forEach(function (d) {
          var rule = (RP.PATTERN[p.name].damage.filter(function (x) { return x.id === d.ruleId; })[0] || {});
          (rule.rescue || []).forEach(function (rc) { (rc.when.has || []).forEach(function (tg) { var el = elOfGroup(TG_GROUP[tg], dm.element); if (!recs.some(function (x) { return x.element === el && x.role === '用'; })) recs.push(rec(el, '用', '救应' + d.text + '：' + rc.text, 'UG.PATTERN.001', { rescueFor: d.text })); }); });
        });
        note = p.use === '顺' ? '顺用之格：生之护之' : '逆用之格：制之化之';
      }
      out.pattern = { engine: 'pattern', status: recs.length ? 'configured' : 'ambiguous', pattern: p.name, patternStatus: p.status, recommendations: recs, note: note };
      ctx.tr('UG.PATTERN.001', 'CFG', 'useful-god', true, p.name + ' → ' + recs.map(function (x) { return x.role + x.element; }).join(' '));
    })();
    // ② 扶抑
    (function () {
      if (!has(cfg.engines, 'balance')) { out.balance = { engine: 'balance', status: 'not-applicable', recommendations: [], note: '未启用' }; return; }
      var recs = [], note;
      if (special.primary && special.primary.kind !== '化气') { out.balance = { engine: 'balance', status: 'not-applicable', recommendations: [], note: special.primary.name + '成立，不以扶抑论' }; ctx.tr('UG.BALANCE.001', 'HEU', 'useful-god', false, '特殊结构成立，扶抑不适用'); return; }
      if (has(['偏旺', '极旺'], S.band)) {
        var xi = ['官杀', '食伤', '财'].sort(function (a, b) { return gs[a] - gs[b]; });
        xi.forEach(function (g, k) { recs.push(rec(elOfGroup(g, dm.element), k === 0 ? '用' : '喜', '身' + S.band + '·喜克泄耗(' + g + (k === 0 ? '·原局最缺' : '') + ')', 'UG.BALANCE.001')); });
        ['印', '比劫'].forEach(function (g) { recs.push(rec(elOfGroup(g, dm.element), '忌', '身' + S.band + '·忌生扶(' + g + ')', 'UG.BALANCE.001')); });
        note = '身强以克泄耗为用';
      } else if (has(['偏弱', '极弱'], S.band)) {
        var threat = ['官杀', '食伤', '财'].sort(function (a, b) { return gs[b] - gs[a]; })[0];
        var yong = threat === '财' ? '比劫' : '印', xi2 = yong === '印' ? '比劫' : '印';
        recs.push(rec(elOfGroup(yong, dm.element), '用', '身' + S.band + '·' + threat + '最重，取' + yong + (yong === '印' ? '化杀/制食伤生身' : '分财帮身'), 'UG.BALANCE.001'));
        recs.push(rec(elOfGroup(xi2, dm.element), '喜', '身' + S.band + '·喜生扶(' + xi2 + ')', 'UG.BALANCE.001'));
        ['官杀', '食伤', '财'].forEach(function (g) { recs.push(rec(elOfGroup(g, dm.element), '忌', '身' + S.band + '·忌克泄耗(' + g + ')', 'UG.BALANCE.001')); });
        note = '身弱以生扶为用';
      } else {
        var least = ELS.slice().sort(function (a, b) { return shares[a] - shares[b]; })[0];
        recs.push(rec(least, '用', '中和·补原局最缺之' + least + '（份额 ' + Math.round(shares[least] * 100) + '%）', 'UG.BALANCE.001', { confidence: 0.5 }));
        note = '中和不以扶抑为主，仅补不足（低置信）';
      }
      out.balance = { engine: 'balance', status: S.ambiguous ? 'ambiguous' : 'heuristic', band: S.band, recommendations: recs, note: note };
      ctx.tr('UG.BALANCE.001', 'HEU', 'useful-god', true, S.band + ' → ' + recs.map(function (x) { return x.role + x.element; }).join(' '));
    })();
    // ③ 调候（穷通宝鉴）
    (function () {
      if (!has(cfg.engines, 'climate')) { out.climate = { engine: 'climate', status: 'not-applicable', recommendations: [], note: '未启用' }; return; }
      var cell = RP.CLIMATE[dm.stem][F.monthBranch], recs = [];
      cell.use.forEach(function (s, k) { recs.push(rec(GAN_WX[s], k === 0 ? '用' : '喜', '调候' + (k === 0 ? '主用' : '佐') + s + '（' + present(s) + '）', 'UG.CLIMATE.001', { stem: s, presence: present(s) })); });
      var keEl = WX_CTRLBY[GAN_WX[cell.use[0]]];
      if (!recs.some(function (x) { return x.element === keEl; })) recs.push(rec(keEl, '忌', '克调候主用' + cell.use[0] + '之' + keEl + '（推定）', 'UG.CLIMATE.001', { heuristic: true }));
      var missing = cell.use.filter(function (s) { return present(s) === '无'; });
      out.climate = { engine: 'climate', status: 'configured', month: F.monthBranch, dayMaster: dm.stem, useStems: cell.use, source: '《穷通宝鉴》：' + cell.src + (cell.note ? '（按：' + cell.note + '）' : ''), presence: cell.use.map(function (s) { return s + present(s); }).join(' '), recommendations: recs, note: missing.length === cell.use.length ? '调候之神俱不见，宜岁运补之' : (missing.length ? '调候' + missing.join('') + '不见' : '调候之神俱在') };
      ctx.tr('UG.CLIMATE.001', 'CFG', 'useful-god', true, dm.stem + '生' + F.monthBranch + '月 → 用' + cell.use.join(''));
    })();
    // ④ 通关
    (function () {
      if (!has(cfg.engines, 'bridge')) { out.bridge = { engine: 'bridge', status: 'not-applicable', recommendations: [], note: '未启用' }; return; }
      var B = RP.BRIDGE, found = [];
      B.chains.forEach(function (c) {
        var sa = gs[c.a], sb = gs[c.b], sv = gs[c.via];
        if (sa >= B.minShareA && sb >= B.minShareB && sv <= B.maxShareVia && sa + sb >= B.minIntensity) found.push({ chain: c, intensity: r2(sa + sb - sv) });
      });
      found.sort(function (a, b) { return b.intensity - a.intensity; });
      var recs = found.map(function (f, k) { return rec(elOfGroup(f.chain.via, dm.element), k === 0 ? '用' : '喜', f.chain.text + '（' + f.chain.a + Math.round(gs[f.chain.a] * 100) + '%·' + f.chain.b + Math.round(gs[f.chain.b] * 100) + '%·' + f.chain.via + Math.round(gs[f.chain.via] * 100) + '%）', 'UG.BRIDGE.001', { intensity: f.intensity }); });
      out.bridge = { engine: 'bridge', status: recs.length ? 'heuristic' : 'not-applicable', recommendations: recs, note: recs.length ? '两强对峙、中介缺位' : '无显著相克对峙，不需通关' };
      ctx.tr('UG.BRIDGE.001', 'HEU', 'useful-god', recs.length > 0, recs.length ? recs[0].reason : '无通关需求');
    })();
    // ⑤ 病药（神峰通考）
    (function () {
      if (!has(cfg.engines, 'disease_medicine')) { out.disease_medicine = { engine: 'disease_medicine', status: 'not-applicable', recommendations: [], note: '未启用' }; return; }
      var D = RP.DISEASE, items = [], recs = [], p = patterns.primary;
      function pushDisease(bingGroup, why, yaoGroups, kind) {
        var yao = yaoGroups.map(function (g) { var el = elOfGroup(g, dm.element); return { group: g, element: el, present: shares[el] > 0 ? (L.some(function (q, i) { return i !== 2 && q.stemElement === el; }) ? '透' : '藏') : '无' }; });
        items.push({ kind: kind, bing: { group: bingGroup, element: elOfGroup(bingGroup, dm.element), reason: why }, yao: yao, hasMedicine: yao.some(function (y) { return y.present !== '无'; }) });
        recs.push(rec(elOfGroup(bingGroup, dm.element), '忌', '病：' + why, 'UG.DISEASE.001'));
        yao.forEach(function (y, k) { if (!recs.some(function (x) { return x.element === y.element && x.role !== '忌'; })) recs.push(rec(y.element, k === 0 ? '用' : '喜', '药：' + y.group + '去' + bingGroup + '之病（' + y.present + '）', 'UG.DISEASE.001')); });
      }
      // (1) 格局之病：主格未救之破
      if (p.kind !== '外格') p.damage.filter(function (d) { return !d.rescued; }).forEach(function (d) {
        var rule = (RP.PATTERN[p.name].damage.filter(function (x) { return x.id === d.ruleId; })[0] || {}), tg = (rule.when && rule.when.has || [])[0];
        if (!tg) return;
        var bg = TG_GROUP[tg], ug = p.useful ? p.useful.yong[0] : null, yao = (rule.rescue || []).map(function (rc) { return TG_GROUP[(rc.when.has || [])[0]]; }).filter(Boolean);
        if (!yao.length && ug && D.patternDisease[ug]) yao = D.patternDisease[ug].yao;
        pushDisease(bg, p.name + '被' + d.text, uniq(yao), '格局之病');
      });
      // (2) 太过为病
      GROUPS.forEach(function (g) { if (gs[g] >= D.extremeShare && !items.some(function (it) { return it.bing.group === g; })) pushDisease(g, g + '太过（份额 ' + Math.round(gs[g] * 100) + '%）', [groupOfEl(WX_CTRLBY[elOfGroup(g, dm.element)], dm.element)], '太过之病'); });
      // (3) 用神不及为病
      if (p.useful && p.kind !== '外格') p.useful.yong.forEach(function (g) { if (gs[g] <= D.weakShare && !items.some(function (it) { return it.bing.group === g; })) { items.push({ kind: '不及之病', bing: { group: g, element: elOfGroup(g, dm.element), reason: '用神' + g + '不及（份额 ' + Math.round(gs[g] * 100) + '%）' }, yao: [{ group: groupOfEl(WX_GENBY[elOfGroup(g, dm.element)], dm.element), element: WX_GENBY[elOfGroup(g, dm.element)], present: '—' }], hasMedicine: null }); recs.push(rec(WX_GENBY[elOfGroup(g, dm.element)], '喜', '药：生用神' + g + '之' + WX_GENBY[elOfGroup(g, dm.element)], 'UG.DISEASE.001')); } });
      out.disease_medicine = { engine: 'disease_medicine', status: items.length ? 'heuristic' : 'not-applicable', diseases: items, recommendations: recs, source: D.source, note: items.length ? (items.every(function (it) { return it.hasMedicine; }) ? '有病有药' : '有病而药不全，宜岁运补之') : '原局无显著之病（神峰通考：无伤不是奇，亦无大起伏）' };
      ctx.tr('UG.DISEASE.001', 'HEU', 'useful-god', items.length > 0, items.length ? items.map(function (it) { return it.bing.reason; }).join('；') : '无病');
    })();
    // 融合（不投票：按优先策略取领先意见，冲突显式报告）
    var composite = ELS.map(function (el) {
      var ops = [];
      cfg.precedence.forEach(function (eng) { var e = out[eng]; if (!e || e.status === 'not-applicable') return; e.recommendations.forEach(function (x) { if (x.element === el) ops.push({ engine: eng, role: x.role, reason: x.reason }); }); });
      var good = ops.filter(function (o) { return o.role === '用' || o.role === '喜'; }), bad = ops.filter(function (o) { return o.role === '忌'; });
      var conflict = good.length && bad.length, leading = ops[0] || null;
      return { element: el, group: groupOfEl(el, dm.element), leading: leading, agreements: leading ? ops.filter(function (o) { return o.role === leading.role; }).map(function (o) { return o.engine; }) : [], conflicts: conflict ? ops.filter(function (o) { return o.role !== leading.role; }) : [], opinions: ops, status: !ops.length ? 'not-applicable' : (conflict ? (cfg.allowUnresolvedConflict ? 'ambiguous' : 'configured') : 'configured'), share: shares[el] };
    });
    var summary = { yong: [], xi: [], ji: [], xian: [], conflicts: [] };
    composite.forEach(function (c) {
      if (!c.leading) { summary.xian.push(c.element); return; }
      if (c.leading.role === '用') summary.yong.push(c.element); else if (c.leading.role === '喜') summary.xi.push(c.element); else if (c.leading.role === '忌') summary.ji.push(c.element); else summary.xian.push(c.element);
      if (c.conflicts.length) summary.conflicts.push({ element: c.element, leading: c.leading, against: c.conflicts });
    });
    ctx.tr('UG.FUSION.001', 'CFG', 'useful-god', true, '用' + summary.yong.join('') + ' 喜' + summary.xi.join('') + ' 忌' + summary.ji.join('') + (summary.conflicts.length ? ' 冲突' + summary.conflicts.map(function (c) { return c.element; }).join('') : ''));
    return { engines: out, composite: composite, summary: summary, precedence: cfg.precedence, allowUnresolvedConflict: cfg.allowUnresolvedConflict };
  }

  /* ═══════════ 十二长生标签 / 大运 / 神煞标签 ═══════════ */
  function changshengTags(F, ctx) {
    var tags = {}; F.pillarList.forEach(function (p) { tags[p.name] = { branch: p.branch, state: p.changsheng }; });
    ctx.tr('CHANGSHENG.TAG.001', 'CFG', 'changsheng', true, F.pillarList.map(function (p) { return p.cn + p.branch + p.changsheng; }).join(' '));
    return { mode: ctx.profile.fundamentals.changshengMode, subject: 'day_stem', participateInStrengthScore: RS.RULEPACKS.STRENGTH.changshengParticipates, tags: tags };
  }
  function luckFacts(F, r, ctx) {
    var list = (r.yun && r.yun.list) || [], month = F.pillars.month.index60, first = null;
    for (var i = 0; i < list.length; i++) if (list[i].ganZhi) { first = list[i]; break; }
    var dir = null; if (first) { var d = (gzIndex(first.ganZhi) - month + 60) % 60; dir = d === 1 ? 'forward' : (d === 59 ? 'backward' : 'other'); }
    var dm = F.dayMaster.stem;
    var cycles = list.filter(function (x) { return x.ganZhi; }).map(function (x) {
      return { ganZhi: x.ganZhi, stem: x.gan, branch: x.zhi, startAge: x.startAge, startYear: x.startYear, endYear: x.endYear, tenGodOfStem: tenGod(dm, x.gan), tenGodOfBranchMain: tenGod(dm, ZHI_HIDE[x.zhi].charAt(0)), nayin: x.naYin, changsheng: x.diShi, liunian: (x.liunian || []).map(function (l) { return { ganZhi: l.ganZhi, year: l.year, age: l.age }; }) };
    });
    ctx.tr('LUCK.DIRECTION.001', 'CFG', 'luck', true, '大运' + (dir === 'forward' ? '顺行' : dir === 'backward' ? '逆行' : '?') + '·首运' + (first ? first.ganZhi : '—') + '（月柱' + F.pillars.month.ganzhi + (dir === 'forward' ? '后一位' : '前一位') + '）· ' + (r.yun ? r.yun.startText : ''));
    return { directionBasis: ctx.profile.luck.directionBasis, direction: dir, directionCN: dir === 'forward' ? '顺行' : dir === 'backward' ? '逆行' : '—', anchor: 'month', anchorGanZhi: F.pillars.month.ganzhi, startAge: first ? first.startAge : null, startText: r.yun ? r.yun.startText : '', startSolar: r.yun ? r.yun.startSolar : null, jiao: r.yun ? r.yun.jiao : null, cycles: cycles, source: r.tongxing ? '月柱起排·年干阴阳定顺逆' : '' };
  }
  function shenshaLabels(r, ctx) {
    var labels = (r.shensha || []).map(function (s) { return { id: 'SHENSHA.' + s.name, name: s.name, reference: s.basis, targets: s.hits, kind: s.kind === 1 ? '吉' : s.kind === -1 ? '凶' : '中', affectsCoreDecision: false, source: RS.RULEPACKS.SHENSHA.source }; });
    ctx.tr('SHENSHA.LABEL.001', 'CFG', 'shensha', labels.length > 0, labels.length + ' 条神煞标签（不参与旺衰/格局/用神裁决）');
    return labels;
  }

  /* ═══════════ 岁运临时层（原局不可变） ═══════════ */
  function luckLayer(result, ganZhi, scope) {
    var F = result.facts, dm = F.dayMaster.stem, g = ganZhi.charAt(0), z = ganZhi.charAt(1), rels = [];
    F.pillarList.forEach(function (p) {
      var a = g, b = p.stem;
      if (WUHE[a] === b) rels.push({ kind: 'stem', type: 'combine', with: p.cn + '干' + b, text: a + b + '合' + (p.pos === 2 ? '（合绊日主）' : ''), targetElement: WUHE_TARGET[a + b] || WUHE_TARGET[b + a] });
      if (WX_CTRL[GAN_WX[a]] === GAN_WX[b]) rels.push({ kind: 'stem', type: 'control', with: p.cn + '干' + b, text: a + '克' + b + (p.pos === 2 ? '（克日主）' : '') });
      if (WX_CTRL[GAN_WX[b]] === GAN_WX[a]) rels.push({ kind: 'stem', type: 'control', with: p.cn + '干' + b, text: b + '克' + a });
      if (WX_GEN[GAN_WX[a]] === GAN_WX[b]) rels.push({ kind: 'stem', type: 'generate', with: p.cn + '干' + b, text: a + '生' + b });
      if (WX_GEN[GAN_WX[b]] === GAN_WX[a]) rels.push({ kind: 'stem', type: 'generate', with: p.cn + '干' + b, text: b + '生' + a });
      var zb = p.branch;
      if (CHONG[z] === zb) rels.push({ kind: 'branch', type: 'six_clash', with: p.cn + '支' + zb, text: z + zb + '冲' + (p.pos === 1 ? '（冲提纲）' : p.pos === 2 ? '（冲日支）' : '') });
      if (LIUHE[z] === zb) rels.push({ kind: 'branch', type: 'six_harmony', with: p.cn + '支' + zb, text: z + zb + '合' });
      if (HAI[z] === zb) rels.push({ kind: 'branch', type: 'harm', with: p.cn + '支' + zb, text: z + zb + '害' });
      if ((z === zb && has(ZIXING, z)) || XING2.some(function (x) { return (x[0] === z && x[1] === zb) || (x[1] === z && x[0] === zb); }) || XING3.some(function (x) { return z !== zb && has(x.slice(0, 3), z) && has(x.slice(0, 3), zb); })) rels.push({ kind: 'branch', type: 'punish', with: p.cn + '支' + zb, text: z + zb + '刑' });
      if (z === zb) rels.push({ kind: 'branch', type: 'same', with: p.cn + '支' + zb, text: z + zb + '伏吟' });
    });
    var Z = F.pillarList.map(function (p) { return p.branch; });
    SANHE.forEach(function (grp) { if (has(grp.slice(0, 3), z)) { var others = grp.slice(0, 3).filter(function (x) { return x !== z; }); if (others.every(function (o) { return has(Z, o); })) rels.push({ kind: 'branch', type: 'triple_completed', text: z + '入' + grp[0] + grp[1] + grp[2] + '三合' + grp[3] + '局（岁运补全）', targetElement: grp[3] }); } });
    var comp = result.usefulGod.composite, favor = {};
    comp.forEach(function (c) { favor[c.element] = c.leading ? c.leading.role : '闲'; });
    return { scope: scope || 'luck', ganZhi: ganZhi, tenGodOfStem: tenGod(dm, g), tenGodOfBranchMain: tenGod(dm, ZHI_HIDE[z].charAt(0)), stemElement: GAN_WX[g], branchElement: ZHI_WX[z], favorOfStem: favor[GAN_WX[g]] || '闲', favorOfBranch: favor[ZHI_WX[z]] || '闲', relations: rels, note: '临时层：只列与原局的关系与喜忌标签，原局事实不变；关系不映射具体事件' };
  }

  /* ═══════════ 主流程 ═══════════ */
  function isChart(x) { return x && x.pillars && x.dayMaster && x.solar; }
  function calculate(inputOrChart, opts) {
    opts = opts || {};
    var profile = opts.profile || RS.PROFILES[opts.profileId || 'ziping-balanced-v1'];
    if (!profile) throw new Error('未知 profileId：' + opts.profileId);
    var v = validateConfig(profile); if (!v.ok) throw new Error('配置校验失败：' + v.errors.join('；'));
    var ctx = new Ctx(profile);
    var r = isChart(inputOrChart) ? inputOrChart : Bazi.compute(Object.assign({}, inputOrChart, { tongxing: true }));
    if (!r.tongxing) ctx.diagnostics.push({ code: 'CHART_NOT_TONGXING', severity: 'warning', message: '传入命盘不是日主立极的通行口径，大运照列' });
    var F = buildFacts(r);
    if (F.trueSolar == null || !r.trueSolar) ctx.diagnostics.push({ code: 'SOLAR_TIME_OFF', severity: 'info', message: '未启用真太阳时（按钟表时排盘）' });
    var hits = detectRelations(F, ctx);
    var R = adjudicate(F, hits, ctx);
    var roots = detectRoots(F, R), exposures = detectExposures(F);
    ctx.tr('STRENGTH.ROOT.001', 'DET', 'strength', roots.length > 0, '通根 ' + roots.length + ' 处（日主 ' + roots.filter(function (x) { return x.stemPos === 2; }).length + ' 处）');
    ctx.tr('STRENGTH.EXPOSE.001', 'DET', 'strength', true, '月令透干：' + exposures.filter(function (e) { return e.isMonth && e.exposed; }).map(function (e) { return e.hiddenStem; }).join('') || '无');
    var shares = elementShares(F);
    var S = evaluateStrength(F, R, roots, ctx);
    var special = profile.strength.specialStructures.enabled ? evaluateSpecial(F, R, S, shares, ctx) : { candidates: [], qualified: [], primary: null };
    var strengthValue = special.primary ? special.primary.name : S.band;
    var strength = ctx.decision(strengthValue, special.primary ? 'configured' : (S.ambiguous ? 'ambiguous' : 'heuristic'), S.evidence, S.counterEvidence, ['STRENGTH.BAND.001'].concat(special.primary ? special.primary.ruleIds : []), {
      confidence: special.primary ? special.primary.confidence : S.confidence, score: S.score, band: S.band, bandCandidates: S.bandCandidates, ambiguous: S.ambiguous, nearThreshold: S.nearThreshold, thresholds: profile.strength.thresholds, margin: profile.strength.boundaryAmbiguityMargin,
      contributions: S.contributions, season: S.season, roots: roots, rootsOfDayMaster: S.rootsOfDayMaster, hasMainRoot: S.hasMainRoot, exposures: exposures, shares: shares, special: special
    });
    var patterns = evaluatePatterns(F, R, S, special, exposures, ctx);
    var usefulGod = usefulGodEngines(F, R, S, special, patterns, shares, ctx);
    var changsheng = changshengTags(F, ctx);
    var luck = luckFacts(F, r, ctx);
    var shensha = shenshaLabels(r, ctx);
    var inp = isChart(inputOrChart) ? null : inputOrChart;
    var metadata = {
      engineVersion: ENGINE_VERSION, rulesetVersion: RS.VERSION, profileId: profile.profileId, configHash: configHash(profile), computedAt: new Date().toISOString(),
      tzdbVersion: 'fixed-offset(utc' + (r.trueSolar && r.trueSolar.utcOffset != null ? (r.trueSolar.utcOffset >= 0 ? '+' : '') + r.trueSolar.utcOffset : '+8') + ')', ephemerisVersion: 'lunar-javascript@1.7.7',
      equationOfTime: profile.calendar.solarTime.equationOfTimeAlgorithm,
      dayBoundary: inp ? (inp.lateZiNextDay ? 'zi_start' : 'split_zi') : profile.calendar.dayBoundary,
      hourClock: r.trueSolar ? 'apparent_solar' : 'civil', tenGodReference: 'day_stem', school: 'tongxing-ziping'
    };
    var result = {
      facts: deepFreeze(F), relations: { hits: R.hits, branchState: R.branchState, stemState: R.stemState, summary: R.summary },
      strength: strength, patterns: patterns, usefulGod: usefulGod, changsheng: changsheng, luck: luck, shensha: shensha,
      diagnostics: ctx.diagnostics, trace: ctx.trace, metadata: metadata, traceId: 'T' + fnv1a(F.siZhu + '|' + F.genderCN + '|' + metadata.configHash)
    };
    validateInvariants(result);
    return result;
  }
  function validateInvariants(res) {
    //  性质：AI 载荷事实 ⊆ 引擎事实（由 buildPayload 保证）；此处校验主格与用神引用的五行皆合法、候选排名唯一
    var ranks = {}; res.patterns.candidates.forEach(function (c) { if (ranks[c.rank]) throw new Error('格局候选排名重复'); ranks[c.rank] = 1; });
    res.usefulGod.composite.forEach(function (c) { if (!has(ELS, c.element)) throw new Error('非法五行 ' + c.element); });
  }

  /* ═══════════ 候选盘：出生时间不确定区间按 时辰/日界/节气 边界切分 ═══════════ */
  function wallMs(y, m, d, h, mi) { return Date.UTC(y, m - 1, d, h, mi, 0); }
  function fromWallMs(ms) { var t = new Date(ms); return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), hour: t.getUTCHours(), minute: t.getUTCMinutes() }; }
  function fmt(o) { function p(n) { return (n < 10 ? '0' : '') + n; } return o.year + '-' + p(o.month) + '-' + p(o.day) + ' ' + p(o.hour) + ':' + p(o.minute); }
  function calculateCandidates(input, opts) {
    opts = opts || {};
    var u = Math.max(0, +(opts.uncertaintyMinutes || input.uncertaintyMinutes || 0));
    // civil＝纯钟表时间（只做农历→公历）：夏令时分支一律不跑（dstRule:'us' 会无视 dst:false 自动减 1 小时）
    // 🔴 dstChoice 同样必须清零——它是「强制按夏令时/标准时读」的覆盖位，留着会让 civil 也被减 1 小时，delta 随之算错
    var civil = Bazi.adjustTime(Object.assign({}, input, { useTrueSolarTime: false, dst: false, dstRule: undefined, dstManual: false, dstChoice: undefined, timeZone: undefined }));
    var adj = Bazi.adjustTime(input);
    var cMs = wallMs(civil.year, civil.month, civil.day, civil.hour, civil.minute), aMs = wallMs(adj.year, adj.month, adj.day, adj.hour, adj.minute);
    var delta = aMs - cMs;                            // 真太阳时/夏令时总偏移（毫秒），区间内视为常量
    // 交节时刻表是北京时间：折到与 aMs 同一把尺（当地有效排盘时刻）＝ 北京时 −(8−当地标准偏移) + 真太阳时换算量
    var S0 = adj.std, jqShift = (adj.utcOffset - 8) * 3600000 + (aMs - wallMs(S0.y, S0.m, S0.d, S0.h, S0.mi));
    var lo = aMs - u * 60000, hi = aMs + u * 60000, bounds = [];
    // 时辰界（奇数整点）与日界（00:00；晚子换日模式 23:00 已含于奇数点）
    var t0 = new Date(lo); t0.setUTCMinutes(0, 0, 0);
    for (var t = t0.getTime(); t <= hi + 3600000; t += 3600000) { var hh = new Date(t).getUTCHours(); if (t > lo && t < hi && (hh % 2 === 1 || hh === 0)) bounds.push({ ms: t, type: hh === 0 ? 'DAY_BOUNDARY' : 'HOUR_BRANCH' }); }
    // 节气界（十二节）
    var years = uniq([fromWallMs(lo).year, fromWallMs(hi).year]);
    years.forEach(function (y) {
      (Bazi.jieQiOfYear(y) || []).forEach(function (jq) {
        if (!has(JIE12, jq.name)) return;
        var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(jq.text); if (!m) return;
        var ms = wallMs(+m[1], +m[2], +m[3], +m[4], +m[5]) + jqShift;
        if (ms > lo && ms < hi) bounds.push({ ms: ms, type: 'SOLAR_TERM', name: jq.name });
      });
    });
    bounds.sort(function (a, b) { return a.ms - b.ms; });
    var edges = [lo].concat(bounds.map(function (b) { return b.ms; })).concat([hi]);
    var cands = [], seen = {};
    for (var i = 0; i + 1 < edges.length; i++) {
      var mid = u === 0 ? aMs : (edges[i] + edges[i + 1]) / 2;
      var rep = fromWallMs(mid - delta);
      var inp = Object.assign({}, input, { calendar: 'solar', leap: false, year: rep.year, month: rep.month, day: rep.day, hour: rep.hour, minute: rep.minute, tongxing: true });
      if (input.timeZone) {   // 区间可能跨过夏令时切换：代表时刻改用标准时表述，免得落进不存在或重复的钟点
        var sr = fromWallMs(mid - (aMs - wallMs(S0.y, S0.m, S0.d, S0.h, S0.mi)));
        inp.year = sr.year; inp.month = sr.month; inp.day = sr.day; inp.hour = sr.hour; inp.minute = sr.minute; inp.dstChoice = 'std';
      }
      var r = Bazi.compute(inp), key = r.pillars.map(function (p) { return p.gan + p.zhi; }).join(' ');
      var reasons = []; if (i > 0) reasons.push(bounds[i - 1]); if (i + 1 < edges.length - 1) reasons.push(bounds[i]);
      if (seen[key]) { seen[key].interval.end = fmt(fromWallMs(edges[i + 1] - delta)); continue; }
      var c = { pillars: key, interval: { start: fmt(fromWallMs(edges[i] - delta)), end: fmt(fromWallMs(edges[i + 1] - delta)) }, representative: rep, input: inp, chart: r, probability: null, boundaryReasons: uniq(reasons.map(function (b) { return b.type + (b.name ? ':' + b.name : ''); })) };
      seen[key] = c; cands.push(c);
    }
    return { status: cands.length > 1 ? 'multiple_candidates' : 'single', uncertaintyMinutes: u, offsetMinutes: Math.round(delta / 60000), candidates: cands, boundaryReasons: uniq(bounds.map(function (b) { return b.type + (b.name ? ':' + b.name : ''); })), note: cands.length > 1 ? '出生时间误差跨越边界，列出全部可能命盘；无统计模型故不给概率' : '误差区间内四柱唯一' };
  }

  /* ═══════════ 只读 AI 载荷 + 输出守卫 ═══════════ */
  var DISCLAIMER = '以上为传统命理文化与娱乐参考，按可配置规则包推演、可追溯到原局事实；不构成医疗、法律、投资、婚姻等现实决策依据，亦不预测确定性事件。';
  var PROHIBITED = ['确定性的死亡/疾病/犯罪/灾祸断言', '投资收益或具体财务数字承诺', '婚姻成败、寿命、官非的定论', '载荷中不存在的干支、分数、神煞、格局', '医疗诊断'];
  function evText(list) { return (list || []).map(function (e) { return e.text; }); }
  function buildPayload(res, opts) {
    opts = opts || {};
    var F = res.facts, S = res.strength, P = res.patterns.primary, U = res.usefulGod, E = U.engines;
    var decisions = [
      { label: '日主旺衰', status: S.status, value: S.value + (S.special.primary ? '（常规旺衰 ' + S.band + '）' : ''), evidenceText: evText(S.evidence).slice(0, 12), counterEvidenceText: evText(S.counterEvidence).slice(0, 12), uncertaintyText: S.ambiguous ? '旺衰分接近阈值，候选 ' + S.bandCandidates.join(' / ') : undefined },
      { label: '主格', status: P.status, value: P.name + '（' + P.kind + '）', evidenceText: P.formation.map(function (f) { return f.text; }), counterEvidenceText: P.damage.map(function (d) { return d.text + (d.rescued ? '（救应：' + d.rescuedBy.join('、') + '）' : '（无救应）'); }), uncertaintyText: res.patterns.candidates.length > 1 ? '其余候选：' + res.patterns.candidates.slice(1).map(function (c) { return c.name + '·' + c.status; }).join('、') : undefined },
      { label: '用神（综合）', status: U.summary.conflicts.length ? 'ambiguous' : 'configured', value: '用 ' + (U.summary.yong.join('') || '—') + '｜喜 ' + (U.summary.xi.join('') || '—') + '｜忌 ' + (U.summary.ji.join('') || '—'), evidenceText: U.composite.filter(function (c) { return c.leading; }).map(function (c) { return c.element + '：' + c.leading.role + '（' + c.leading.engine + '：' + c.leading.reason + '）'; }), counterEvidenceText: U.summary.conflicts.map(function (c) { return c.element + ' 分歧：' + c.against.map(function (a) { return a.engine + '作' + a.role; }).join('、'); }), uncertaintyText: U.summary.conflicts.length ? '多路用神有分歧，按优先策略 ' + U.precedence.join('>') + ' 取领先意见' : undefined }
    ];
    if (E.climate && E.climate.status !== 'not-applicable') decisions.push({ label: '调候', status: 'configured', value: E.climate.dayMaster + '生' + E.climate.month + '月用' + E.climate.useStems.join(''), evidenceText: [E.climate.source, E.climate.presence], counterEvidenceText: [], uncertaintyText: E.climate.note });
    if (E.bridge) decisions.push({ label: '通关', status: E.bridge.status, value: E.bridge.recommendations.map(function (x) { return x.role + x.element; }).join(' ') || '不需', evidenceText: E.bridge.recommendations.map(function (x) { return x.reason; }), counterEvidenceText: [], uncertaintyText: E.bridge.note });
    if (E.disease_medicine) decisions.push({ label: '病药', status: E.disease_medicine.status, value: E.disease_medicine.note, evidenceText: (E.disease_medicine.diseases || []).map(function (d) { return d.bing.reason + ' → 药：' + d.yao.map(function (y) { return y.group + '(' + y.present + ')'; }).join('、'); }), counterEvidenceText: [], uncertaintyText: undefined });
    return {
      factsSummary: { siZhu: F.siZhu, dayMaster: F.dayMaster.stem + F.dayMaster.element, gender: F.genderCN, monthBranch: F.monthBranch, season: S.season.state, solar: F.solar && F.solar.text,
        pillars: F.pillarList.map(function (p) { return p.cn + '柱' + p.ganzhi + '（干' + p.tenGodOfStem + '·藏' + p.hidden.map(function (h) { return h.stem + h.tenGod; }).join('/') + '）'; }),
        relations: res.relations.hits.filter(function (h) { return h.type !== 'generate'; }).map(function (h) { return h.text + '·' + ({ transformed: '成化', active: '有效', weakened: '减力', blocked: '不成' }[h.adjudication.value] || h.adjudication.value); }),   // 关系事实（AI 只可引用这里列出的合冲刑害）
        luck: { direction: res.luck.directionCN, startAge: res.luck.startAge, cycles: res.luck.cycles.map(function (c) { return c.ganZhi + '(' + c.startAge + '岁·' + c.tenGodOfStem + ')'; }), recentYears: recentYears(res, opts.liunianYears) }, shensha: res.shensha.map(function (s) { return s.name + '[' + s.targets.join('') + ']'; }), changsheng: Object.keys(res.changsheng.tags).map(function (k) { return res.changsheng.tags[k].branch + res.changsheng.tags[k].state; }) },
      decisions: decisions, prohibitedClaims: PROHIBITED, disclaimer: DISCLAIMER,
      allowed: { ganZhi: allowedGanZhi(res, opts.liunianYears), patterns: res.patterns.candidates.map(function (c) { return c.name; }), shensha: res.shensha.map(function (s) { return s.name; }) },
      metadata: res.metadata
    };
  }
  // 指定年份的流年（供 AI 讲"近年"；与白名单同源）
  function recentYears(res, years) {
    var out = []; (years || []).forEach(function (y) { res.luck.cycles.forEach(function (c) { c.liunian.forEach(function (l) { if (l.year === y) out.push({ year: l.year, ganZhi: l.ganZhi, age: l.age, tenGodOfStem: tenGod(res.facts.dayMaster.stem, l.ganZhi.charAt(0)), inLuck: c.ganZhi }); }); }); });
    return out;
  }
  // 白名单干支＝原局四柱 + 十步大运 + 调用方指定年份的流年（不默认放开全部流年：百年流年遍历六十甲子会让白名单失效）
  function allowedGanZhi(res, liunianYears) {
    var set = {}; res.facts.pillarList.forEach(function (p) { set[p.ganzhi] = 1; });
    var years = liunianYears || [];
    res.luck.cycles.forEach(function (c) { set[c.ganZhi] = 1; c.liunian.forEach(function (l) { if (has(years, l.year)) set[l.ganZhi] = 1; }); });
    return Object.keys(set);
  }
  var ZHUANWANG_NAMES = ['曲直格', '炎上格', '稼穑格', '从革格', '润下格'];
  var KNOWN_PATTERNS = Object.keys(RS.RULEPACKS.PATTERN).concat(ZHUANWANG_NAMES, ['从财格', '从官杀格', '从儿格', '假从财格', '假从官杀格', '假从儿格', '木化气格', '火化气格', '土化气格', '金化气格', '水化气格', '从杀格', '从旺格', '专旺格', '偏官格', '印绶格', '枭神格', '枭印格', '禄刃格']);
  // 常见别名 → 载荷候选名（AI 写「从杀格/偏官格/专旺格」不算越界）
  var PATTERN_ALIAS = { 从杀格: ['从官杀格', '假从官杀格'], 从旺格: ZHUANWANG_NAMES, 专旺格: ZHUANWANG_NAMES, 偏官格: ['七杀格'], 印绶格: ['正印格'], 枭神格: ['偏印格'], 枭印格: ['偏印格'], 禄刃格: ['建禄格', '阳刃格', '月劫格'] };
  function patternAllowed(name, allowed) { if (has(allowed, name)) return true; return (PATTERN_ALIAS[name] || []).some(function (a) { return has(allowed, a); }); }
  // ── 输出守卫即放行、且只在"命带/见/临/星/煞"等断语语境才算越界；
  //    「并未冲午」的未是副词；冲合句式放宽：五行缀（午火冲亥水）、年支/日支、被…所冲、六冲、干合干（辛金合壬水）） ──
  var ZC = '[子丑寅卯辰巳午未申酉戌亥]', GC = '[甲乙丙丁戊己庚辛壬癸]', WXC = '[木火土金水]?';
  var GZ_RE = new RegExp('(' + GC + ')(' + ZC + ')', 'g');
  var SCORE_RE = /\d{1,3}\s*分(?![钟之])/g;
  var FORB_RE = /(必死|必亡|必离|必然离婚|一定会|百分之百|绝对会|注定[^，。]{0,4}(死|亡|破产|离婚|坐牢)|克死|克夫|克妻|得癌|患癌|绝症)/g;
  var CLASH_RES = [
    new RegExp('(' + ZC + ')' + WXC + '(?:与|和|、|同)?(?:[年月日时]支)?(' + ZC + ')' + WXC + '(?:相|六|暗)?冲', 'g'),
    new RegExp('(' + ZC + ')' + WXC + '(?:相|暗|六)?冲(?:一|了|着|去|动)?(?:[年月日时]支)?(' + ZC + ')', 'g'),
    new RegExp('(' + ZC + ')' + WXC + '被(?:两)?(' + ZC + ')' + WXC + '(?:所)?冲', 'g')
  ];
  var HE_RES = [
    new RegExp('(' + ZC + ')' + WXC + '(?:与|和|、|同)?(?:[年月日时]支)?(' + ZC + ')' + WXC + '(?:相|六|三|暗)?合', 'g'),
    new RegExp('(' + ZC + ')' + WXC + '(?:相|暗|六)?合(?:一|了|住|去)?(?:[年月日时]支)?(' + ZC + ')', 'g')
  ];
  var GANHE_RES = [
    new RegExp('(' + GC + ')' + WXC + '(?:与|和|、|同)?(' + GC + ')' + WXC + '(?:相|五)?合', 'g'),
    new RegExp('(' + GC + ')' + WXC + '(?:相|五)?合(?:一|了|住|去)?(' + GC + ')', 'g')
  ];
  var NEG_PREV = '并尚从还仍亦未', GZ_PREV_SKIP = '自知利十一';
  function claimsShensha(t, n) { return new RegExp('(?:带|见|逢|有|坐|临|现|遇|落|命中|柱中|柱)\\s*' + n + '|' + n + '\\s*(?:星|煞|贵人|入命|临|落|坐|在|现|临身|照命|加临)').test(t); }
  function verifyAiText(text, resOrPayload, opts) {
    var payload = resOrPayload && resOrPayload.allowed ? resOrPayload : buildPayload(resOrPayload, opts);
    var viol = [], t = String(text || ''), m, allowedGz = payload.allowed.ganZhi || [], allowedSs = payload.allowed.shensha || [];
    GZ_RE.lastIndex = 0;
    while ((m = GZ_RE.exec(t))) {
      if (GAN.indexOf(m[1]) % 2 !== ZHI.indexOf(m[2]) % 2) continue;                 // 阴阳不配（己子/乙申…）不是干支
      var pv = m.index > 0 ? t.charAt(m.index - 1) : '';
      if (pv && GZ_PREV_SKIP.indexOf(pv) >= 0) continue;                              // 自己未来/知己/六十甲子/一甲子
      if (!has(allowedGz, m[0])) viol.push({ type: 'ganzhi', token: m[0], message: '干支不在载荷（原局/大运/指定流年）内' });
    }
    var patRe = /[一-龥]{2,5}格/g;
    while ((m = patRe.exec(t))) {
      var tok = m[0], known = KNOWN_PATTERNS.filter(function (k) { return tok.slice(-k.length) === k; }).sort(function (a, b) { return b.length - a.length; })[0];   // 取最长后缀（假从财格 ≠ 从财格）
      if (known && !patternAllowed(known, payload.allowed.patterns)) viol.push({ type: 'pattern', token: known, message: '格局不在载荷候选内' });
    }
    RS.RULEPACKS.SHENSHA.v1List.forEach(function (n) {
      if (t.indexOf(n) < 0) return;
      if (allowedSs.some(function (a) { return a.indexOf(n) >= 0; })) return;
      if (claimsShensha(t, n)) viol.push({ type: 'shensha', token: n, message: '神煞未命中却被断为命带' });
    });
    SCORE_RE.lastIndex = 0; while ((m = SCORE_RE.exec(t))) viol.push({ type: 'score', token: m[0], message: '不得给出分数' });
    FORB_RE.lastIndex = 0; while ((m = FORB_RE.exec(t))) viol.push({ type: 'certainty', token: m[0], message: '确定性灾祸/伤害断言' });
    function relCheck(res, pred, msg) {
      res.forEach(function (re) {
        re.lastIndex = 0;
        while ((m = re.exec(t))) {
          var a = m[1], b = m[2]; if (a === b) continue;
          var pv2 = m.index > 0 ? t.charAt(m.index - 1) : '';
          if (a === '未' && pv2 && NEG_PREV.indexOf(pv2) >= 0) continue;                // 并未冲午：未是副词
          if (!pred(a, b)) viol.push({ type: 'relation', token: m[0], message: a + b + msg });
        }
      });
    }
    relCheck(CLASH_RES, function (a, b) { return CHONG[a] === b; }, '并非相冲');
    relCheck(HE_RES, branchPairCanCombine, '并非相合');
    relCheck(GANHE_RES, function (a, b) { return WUHE[a] === b; }, '并非天干五合');
    return { ok: viol.length === 0, violations: viol };
  }
  function branchPairCanCombine(a, b) {
    if (LIUHE[a] === b) return true;
    if (SANHE.some(function (g) { return has(g.slice(0, 3), a) && has(g.slice(0, 3), b); })) return true;
    if (SANHUI.some(function (g) { return has(g.slice(0, 3), a) && has(g.slice(0, 3), b); })) return true;
    return RS.RULEPACKS.TRANSFORM.darkCombos.some(function (d) { return (d[0] === a && d[1] === b) || (d[0] === b && d[1] === a); });
  }
  function explainTrace(res, nodeId) {
    if (!nodeId) return res.trace;
    return res.trace.filter(function (t) { return t.ruleId === nodeId || has(t.factRefs, nodeId) || (t.note && t.note.indexOf(nodeId) >= 0); });
  }

  return {
    ENGINE_VERSION: ENGINE_VERSION, calculate: calculate, calculateCandidates: calculateCandidates, luckLayer: luckLayer,
    buildPayload: buildPayload, verifyAiText: verifyAiText, validateConfig: validateConfig, explainTrace: explainTrace, configHash: configHash,
    // 供测试/复用的纯函数
    buildFacts: buildFacts,
    seasonState: seasonState, elementShares: elementShares, tables: { ZHI_HIDE: ZHI_HIDE, WUHE: WUHE, LIUHE: LIUHE, CHONG: CHONG, SANHE: SANHE, SANHUI: SANHUI, LU_ZHI: LU_ZHI, BLADE_ZHI: BLADE_ZHI },
    DISCLAIMER: DISCLAIMER
  };
});
