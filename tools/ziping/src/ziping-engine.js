/*! ziping-engine | MIT License
 * Public API. 对外接口：输入校验 + 对内部结果做字段投影，不含任何排盘或判断算法。 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(require('lunar-javascript'), require('./bazi-core.js'), require('./ziping-rules.js'), require('./ziping-rulesets.js'), require('./tz-data.js'));
  } else root.ZipingEngine = factory(root, root.BaziCore, root.ZipingRules, root.ZipingRulesets, root.BaziTzData);
})(typeof self !== 'undefined' ? self : this, function (LJ, Core, Rules, RS, TZ) {
  'use strict';
  var VERSION = '0.1.0', SCHEMA_VERSION = 1, DEFAULT_PROFILE_ID = 'ziping-balanced-v1';
  var STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥', ANIMALS = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
  var EL = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
  var POSITION = ['year', 'month', 'day', 'hour'];
  var ALIAS = { 桃花: ['咸池'] };
  var versions = { package: VERSION, core: Core.ENGINE_VERSION, rules: Rules.ENGINE_VERSION, rulesets: RS.VERSION, tzdb: TZ.version, schema: SCHEMA_VERSION };

  function ZipingError(code, message, field) { var e = new Error(message); e.name = 'ZipingError'; e.code = code; if (field) e.field = field; return e; }
  function ganzhiIndex(gz) {
    if (typeof gz !== 'string' || gz.length !== 2) return -1;
    var s = STEMS.indexOf(gz.charAt(0)), b = BRANCHES.indexOf(gz.charAt(1));
    if (s < 0 || b < 0 || s % 2 !== b % 2) return -1;
    for (var n = s; n < 60; n += 10) if (n % 12 === b) return n;
    return -1;
  }
  function clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }

  /* ── 输入 ── */
  var KEYS = ['calendar', 'year', 'month', 'day', 'hour', 'minute', 'leapMonth', 'gender', 'timeZone', 'utcOffset', 'longitude', 'trueSolarTime', 'lateZiNextDay', 'dst'];
  function validateInput(input) {
    var errors = [], n = {};
    function err(code, field, message) { errors.push({ code: code, field: field, message: message }); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, errors: [{ code: 'INVALID_INPUT', field: '', message: '输入须为对象' }] };
    Object.keys(input).forEach(function (k) { if (KEYS.indexOf(k) < 0) err('INVALID_INPUT', k, '未知字段 ' + k); });
    n.calendar = input.calendar === undefined || input.calendar === 'solar' ? 'gregorian' : input.calendar;
    if (n.calendar !== 'gregorian' && n.calendar !== 'lunar') err('INVALID_INPUT', 'calendar', "calendar 须为 'gregorian' 或 'lunar'");
    function int(k, lo, hi, dflt) {
      var v = input[k]; if (v === undefined && dflt !== undefined) v = dflt;
      if (typeof v !== 'number' || Math.floor(v) !== v) err('INVALID_INPUT', k, k + ' 须为整数' + (v === undefined ? '（必填）' : ''));
      else if (v < lo || v > hi) err('OUT_OF_RANGE', k, k + ' 须在 ' + lo + '–' + hi + ' 之间');
      n[k] = v;
    }
    int('year', 1800, 2199); int('month', 1, 12); int('day', 1, 31); int('hour', 0, 23); int('minute', 0, 59, 0);
    ['leapMonth', 'trueSolarTime', 'lateZiNextDay'].forEach(function (k) {
      n[k] = input[k] === undefined ? false : input[k];
      if (typeof n[k] !== 'boolean') err('INVALID_INPUT', k, k + ' 须为布尔值');
    });
    n.gender = input.gender;
    if (n.gender !== 'male' && n.gender !== 'female') err('INVALID_INPUT', 'gender', "gender 须为 'male' 或 'female'（决定大运顺逆，必填）");
    function num(k, lo, hi) {
      if (input[k] === undefined || input[k] === null) return;
      if (typeof input[k] !== 'number' || !isFinite(input[k])) err('INVALID_INPUT', k, k + ' 须为数字');
      else if (input[k] < lo || input[k] > hi) err('OUT_OF_RANGE', k, k + ' 须在 ' + lo + ' 到 ' + hi + ' 之间');
      n[k] = input[k];
    }
    num('utcOffset', -12, 14); num('longitude', -180, 180);
    if (input.timeZone !== undefined && input.timeZone !== null) {
      n.timeZone = input.timeZone;
      var has = Object.prototype.hasOwnProperty;
      if (typeof n.timeZone !== 'string' || !(has.call(TZ.zones, n.timeZone) || has.call(TZ.links, n.timeZone))) err('UNKNOWN_TIME_ZONE', 'timeZone', '不支持的时区：' + n.timeZone + '。可改传 utcOffset（当地标准时偏移，不含夏令时）');
      if (n.utcOffset !== undefined) err('INVALID_INPUT', 'utcOffset', 'timeZone 与 utcOffset 只能给一个');
    } else if (n.utcOffset === undefined) err('INVALID_INPUT', 'timeZone', '须给 timeZone（如 Asia/Shanghai）或 utcOffset');
    if (n.trueSolarTime === true && n.longitude === undefined) err('INVALID_INPUT', 'longitude', '用真太阳时须给出生地经度');
    n.dst = input.dst === undefined ? 'auto' : input.dst;
    if (['auto', 'daylight', 'standard'].indexOf(n.dst) < 0) err('INVALID_INPUT', 'dst', "dst 须为 'auto'、'daylight' 或 'standard'");
    if (n.leapMonth === true && n.calendar === 'gregorian') err('INVALID_INPUT', 'leapMonth', 'leapMonth 只用于农历');
    if (!errors.length) {
      if (n.calendar === 'gregorian') {
        var t = new Date(Date.UTC(n.year, n.month - 1, n.day));
        if (t.getUTCMonth() !== n.month - 1 || t.getUTCDate() !== n.day) err('INVALID_INPUT', 'day', n.year + ' 年 ' + n.month + ' 月没有 ' + n.day + ' 日');
      } else {
        try { LJ.Lunar.fromYmd(n.year, n.leapMonth ? -n.month : n.month, n.day); }
        catch (e) { err('INVALID_INPUT', 'day', '农历 ' + n.year + ' 年' + (n.leapMonth ? '闰' : '') + n.month + ' 月没有这一天（或没有这个闰月）'); }
      }
    }
    if (!errors.length && n.timeZone) {
      try { Core.adjustTime(toCore(n)); } catch (e) { err(e.code || 'INVALID_INPUT', 'hour', e.message); }
    }
    return errors.length ? { ok: false, errors: errors } : { ok: true, input: n, errors: [] };
  }
  function toCore(n) {
    var o = { calendar: n.calendar === 'lunar' ? 'lunar' : 'solar', year: n.year, month: n.month, day: n.day, hour: n.hour, minute: n.minute, leap: n.leapMonth,
      gender: n.gender === 'male' ? 1 : 0, useTrueSolarTime: n.trueSolarTime, lateZiNextDay: n.lateZiNextDay, qiyunMethod: 'minutes', tongxing: true };
    if (n.longitude !== undefined) o.longitude = n.longitude;
    if (n.timeZone) o.timeZone = n.timeZone; else o.utcOffset = n.utcOffset;
    if (n.dst !== 'auto') o.dstChoice = n.dst === 'daylight' ? 'dst' : 'std';
    return o;
  }
  function normalize(input) {
    if (LJ.LunarUtil.GAN[1] !== '甲') throw ZipingError('LUNAR_LANGUAGE', 'lunar-javascript 的语言被改成了非中文，请先恢复为 chs');
    var v = validateInput(input);
    if (!v.ok) throw ZipingError(v.errors[0].code, v.errors.map(function (e) { return e.message; }).join('；'), v.errors[0].field);
    return v.input;
  }

  /* ── 排盘事实 ── */
  function siZhuOf(r) { return r.pillars.map(function (p) { return p.gan + p.zhi; }).join(' '); }
  function shenshaOf(list) {
    return list.map(function (s) {
      var o = { name: s.name, basis: s.basis, targets: s.hits.map(function (h) { return POSITION['年月日时'.indexOf(h)]; }), polarity: s.kind === 1 ? '吉' : s.kind === -1 ? '凶' : '中' };
      if (ALIAS[s.name]) o.aliases = ALIAS[s.name].slice();
      return o;
    });
  }
  function diagnosticsOf(n, r, adj) {
    var out = [], d = r.dst;
    function add(code, severity, message) { out.push({ code: code, severity: severity, message: message }); }
    if (!n.trueSolarTime) add('SOLAR_TIME_OFF', 'info', '未用真太阳时，按当地标准时排盘');
    if (d && d.applied) add('DST_APPLIED', 'info', '该时刻当地实行夏令时，已减 ' + d.minutes + ' 分钟还原为标准时');
    if (d && d.ambiguous && n.dst === 'auto') add('AMBIGUOUS_LOCAL_TIME', 'warning', '这个钟点当天出现过两次，现取夏令时那一次；另一读法请传 dst:"standard"');
    if (needsDstConfirmation(n, d)) add('DST_CONFIRM', 'warning', '中国 1986–1991 年夏令时期间出生：请确认所填是否为当时钟表的原始读数。若已自行减过一小时，请传 dst:"standard"');
    if (!n.timeZone && n.dst === 'auto') add('DST_NOT_CHECKED', 'info', '只给了 utcOffset，未检查夏令时与历史时区变化；建议改传 timeZone');
    if (n.year < 1901 || n.year > 2099) add('OUT_OF_TESTED_RANGE', 'warning', '1901–2099 年以外的时区规则未经核对');
    var near = Rules.calculateCandidates(toCore(n), { uncertaintyMinutes: 10 });
    if (near.status !== 'single') add('NEAR_BOUNDARY', 'warning', '出生时间前后 10 分钟内跨过时辰、日或节气分界，四柱可能不同，建议用 candidates() 查看');
    return out;
  }
  function needsDstConfirmation(n, d) {
    return !!(n.timeZone && n.dst === 'auto' && d && d.zone === 'Asia/Shanghai' && d.applied && n.year >= 1986 && n.year <= 1991);
  }
  function projectChart(n, r) {
    var F = Rules.buildFacts(r), adj = Core.adjustTime(toCore(n)), T = r.trueSolar, y = r.yun;
    function hm(o) { return { year: o.y, month: o.m, day: o.d, hour: o.h, minute: o.mi }; }
    var clock = adj.clock;
    var chart = {
      schemaVersion: SCHEMA_VERSION, input: clone(n),
      time: {
        clock: hm(clock), standard: hm(adj.std), effective: { year: r.solar.y, month: r.solar.m, day: r.solar.d, hour: r.solar.h, minute: r.solar.mi, text: r.solar.text },
        utcOffset: adj.utcOffset, lunarText: r.lunarText, dayBoundary: n.lateZiNextDay ? 'zi_start' : 'split_zi',
        trueSolar: T ? { correctionMinutes: T.deltaMin, correctionExact: T.deltaExact, longitudeMinutes: T.lngMin, equationOfTimeMinutes: T.eotMin, standardMeridian: T.stdMeridian, longitude: T.longitude } : null,
        dst: r.dst ? { applied: r.dst.applied, minutes: r.dst.applied ? r.dst.minutes : 0, ambiguous: !!r.dst.ambiguous, reading: n.dst } : null
      },
      gender: n.gender, zodiac: ANIMALS.charAt(BRANCHES.indexOf(F.pillarList[0].branch)),
      dayMaster: { stem: F.dayMaster.stem, element: F.dayMaster.element, polarity: STEMS.indexOf(F.dayMaster.stem) % 2 ? '阴' : '阳' },
      siZhu: F.siZhu, monthBranch: F.monthBranch,
      pillars: F.pillarList.map(function (p, i) {
        return { position: p.name, label: p.cn, stem: p.stem, branch: p.branch, ganzhi: p.ganzhi, index60: p.index60, stemElement: p.stemElement, branchElement: p.branchElement, stemPolarity: p.stemPolarity,
          tenGod: p.tenGodOfStem, hidden: p.hidden.map(function (h) { return { stem: h.stem, qi: h.qi, element: h.element, tenGod: h.tenGod }; }),
          nayin: p.nayin, changsheng: p.changsheng, selfSeat: r.pillars[i].ziZuo, xunKong: p.xunKong, isDayMaster: i === 2 };
      }),
      auxiliary: { taiYuan: { ganzhi: r.taiYuan, nayin: r.taiYuanNaYin } },
      solarTerm: { previous: { name: r.prevJie.name, daysAfter: r.prevJie.daysAfter } },
      luck: {
        direction: y.forward ? 'forward' : 'backward', anchor: 'month', startText: y.startText, startDate: y.startSolar,
        startOffset: { years: y.jiao.offYear, months: y.jiao.offMonth, days: y.jiao.offDay, hours: y.jiao.offHour },
        handover: { year: y.jiao.y, month: y.jiao.m, day: y.jiao.d, hour: y.jiao.h, lunarText: y.jiao.lunarText },
        preLuck: { startYear: y.list[0].startYear, endYear: y.list[0].endYear, annual: y.list[0].liunian.map(annual) },
        cycles: y.list.slice(1).map(function (c) {
          return { ganzhi: c.ganZhi, stem: c.gan, branch: c.zhi, nayin: c.naYin, tenGod: c.shiShen, changsheng: c.diShi, startAge: c.startAge, startYear: c.startYear, endYear: c.endYear, annual: c.liunian.map(annual) };
        })
      },
      shensha: shenshaOf(r.shensha),
      diagnostics: diagnosticsOf(n, r, adj), versions: clone(versions)
    };
    if (r.solar.h === 23) {
      var alt = Object.assign({}, n, { lateZiNextDay: !n.lateZiNextDay });
      chart.alternateDayBoundary = { lateZiNextDay: alt.lateZiNextDay, siZhu: siZhuOf(Core.compute(toCore(alt))) };
    }
    return chart;
  }
  function annual(l) { return { year: l.year, ganzhi: l.ganZhi, age: l.age }; }
  function chart(input) { var n = normalize(input); return projectChart(n, Core.compute(toCore(n))); }

  /* ── 判断层 ── */
  var internals = new WeakMap();
  var DROP = { qiCN: 1, genderCN: 1, directionCN: 1, computedAt: 1 };
  var RENAME = { ganZhi: 'ganzhi' };
  function tidy(o) {
    if (Array.isArray(o)) return o.map(tidy);
    if (!o || typeof o !== 'object') return o;
    var r = {}; Object.keys(o).forEach(function (k) { if (!DROP[k] && o[k] !== undefined) r[RENAME[k] || k] = tidy(o[k]); }); return r;
  }
  function profileOf(opts) {
    if (opts.profile) { var v = validateProfile(opts.profile); if (!v.ok) throw ZipingError('INVALID_PROFILE', v.errors.join('；'), 'profile'); return opts.profile; }
    var id = opts.profileId || DEFAULT_PROFILE_ID;
    if (!Object.prototype.hasOwnProperty.call(RS.PROFILES, id)) throw ZipingError('UNKNOWN_PROFILE', '未知 profileId：' + id, 'profileId');
    return RS.PROFILES[id];
  }
  function analyze(inputOrChart, opts) {
    opts = opts || {};
    var n = normalize(inputOrChart && inputOrChart.schemaVersion ? inputOrChart.input : inputOrChart), profile = profileOf(opts);
    var r = Core.compute(toCore(n)), raw = Rules.calculate(r, { profile: profile });
    var rel = tidy(raw.relations);
    rel.hits.forEach(function (h) { h.participants.forEach(function (p) { p.position = p.name; p.label = p.cn; delete p.name; delete p.cn; delete p.pos; }); });
    var out = {
      chart: projectChart(n, r), relations: rel, strength: tidy(raw.strength), patterns: tidy(raw.patterns), usefulGod: tidy(raw.usefulGod),
      metadata: { packageVersion: VERSION, schemaVersion: SCHEMA_VERSION, coreVersion: Core.ENGINE_VERSION, engineVersion: raw.metadata.engineVersion, rulesetVersion: raw.metadata.rulesetVersion,
        profileId: profile.profileId, configHash: raw.metadata.configHash, tzdbVersion: n.timeZone ? TZ.version : 'fixed-offset', ephemerisVersion: raw.metadata.ephemerisVersion, equationOfTime: raw.metadata.equationOfTime,
        dayBoundary: n.lateZiNextDay ? 'zi_start' : 'split_zi', hourClock: n.trueSolarTime ? 'apparent_solar' : 'civil' },
      traceId: raw.traceId
    };
    if (opts.trace !== false) out.trace = tidy(raw.trace);
    internals.set(out, raw);
    return out;
  }
  function rawOf(a, opts) {
    if (!a || !a.metadata || !a.chart) throw ZipingError('INVALID_INPUT', '须传入 analyze() 的结果');
    var raw = internals.get(a); if (raw) return raw;
    // 经 JSON 往返后没有内部结果：按原输入与配置重算
    if (!(opts && opts.profile) && !Object.prototype.hasOwnProperty.call(RS.PROFILES, a.metadata.profileId)) throw ZipingError('PROFILE_REQUIRED', '该结果用了自定义配置，请在选项里再传一次 profile');
    var again = analyze(a.chart, { profile: opts && opts.profile, profileId: a.metadata.profileId });
    if (again.metadata.configHash !== a.metadata.configHash) throw ZipingError('PROFILE_REQUIRED', '配置与当时不一致，请传入当时所用的 profile');
    return internals.get(again);
  }
  function candidates(input, opts) {
    opts = opts || {}; var n = normalize(input), u = opts.uncertaintyMinutes;
    if (typeof u !== 'number' || !(u >= 0 && u <= 240)) throw ZipingError('OUT_OF_RANGE', 'uncertaintyMinutes 须在 0–240 之间', 'uncertaintyMinutes');
    var c = Rules.calculateCandidates(toCore(n), { uncertaintyMinutes: u });
    return { status: c.status, uncertaintyMinutes: u, boundaryReasons: c.boundaryReasons, probability: null, note: c.note,
      candidates: c.candidates.map(function (x) {
        var i = x.input, m = Object.assign({}, n, { calendar: 'gregorian', leapMonth: false, year: i.year, month: i.month, day: i.day, hour: i.hour, minute: i.minute });
        if (n.timeZone) m.dst = 'standard';
        var o = { siZhu: x.pillars, interval: x.interval, representative: x.representative, boundaryReasons: x.boundaryReasons, input: m };
        if (opts.analyze) o.analysis = analyze(m, opts.analyze === true ? { trace: false } : opts.analyze);
        return o;
      }) };
  }
  function luck(analysis, ganzhi, scope, opts) {
    if (ganzhiIndex(ganzhi) < 0) throw ZipingError('INVALID_GANZHI', '不是有效干支：' + ganzhi, 'ganzhi');
    scope = scope || 'decade';
    if (['decade', 'year', 'month', 'day'].indexOf(scope) < 0) throw ZipingError('INVALID_INPUT', 'scope 须为 decade / year / month / day', 'scope');
    return tidy(Rules.luckLayer(rawOf(analysis, opts), ganzhi, scope));
  }
  function toLLMPayload(analysis, opts) {
    opts = opts || {};
    var p = tidy(Rules.buildPayload(rawOf(analysis, opts), { liunianYears: opts.years }));
    p.allowed.shensha = p.allowed.shensha.filter(function (x, i, a) { return a.indexOf(x) === i; });
    p.metadata = clone(analysis.metadata);
    return p;
  }
  function verifyLLMText(text, analysis, opts) {
    if (typeof text !== 'string') throw ZipingError('INVALID_INPUT', 'text 须为字符串', 'text');
    opts = opts || {};
    var v = Rules.verifyAiText(text, rawOf(analysis, opts), { liunianYears: opts.years });
    return { ok: v.ok, violations: v.violations };
  }
  /* 声明性字段：只描述口径，改了不会改变计算 */
  var DECLARATIVE = ['relations.enableArchCombinations', 'relations.transformationRuleset', 'pattern.school', 'pattern.keepRejectedCandidates', 'luck.directionBasis', 'luck.directionRule', 'luck.qiyunBoundary', 'luck.conversion', 'luck.luckCycleYears', 'luck.annualBoundary',
    'fundamentals.hiddenStemTable', 'fundamentals.hiddenStemWeights', 'fundamentals.changshengMode', 'strength.scoreModel'];
  function validateProfile(p) {
    var v = Rules.validateConfig(p), warnings = [], base = RS.PROFILES[DEFAULT_PROFILE_ID];
    if (v.ok) {
      DECLARATIVE.forEach(function (path) { var a = path.split('.'); if (JSON.stringify(p[a[0]][a[1]]) !== JSON.stringify(base[a[0]][a[1]])) warnings.push(path + ' 只作说明，改动不影响计算'); });
      ['calendar', 'shensha', 'interpretation'].forEach(function (s) { if (JSON.stringify(p[s]) !== JSON.stringify(base[s])) warnings.push(s + ' 段只作说明，改动不影响计算'); });
    }
    return { ok: v.ok, errors: v.errors, warnings: warnings };
  }
  function explain(analysis, ref) {
    var t = analysis && analysis.trace; if (!t) throw ZipingError('INVALID_INPUT', '该结果没有推导轨迹（trace:false）');
    return ref ? t.filter(function (x) { return x.ruleId === ref || x.factRefs.indexOf(ref) >= 0; }) : t;
  }
  function gzArg(gz) { if (ganzhiIndex(gz) < 0) throw ZipingError('INVALID_GANZHI', '不是有效干支：' + gz); return gz; }
  function pick(s, table) { if (typeof s !== 'string' || s.length !== 1 || table.indexOf(s) < 0) throw ZipingError('INVALID_GANZHI', '不是有效的干或支：' + s); return s; }
  var util = {
    tenGod: function (dayStem, stem) { return Core.shiShenOf(pick(dayStem, STEMS), pick(stem, STEMS)); },
    nayin: function (gz) { return Core.naYinOf(gzArg(gz)); },
    changsheng: function (stem, branch) { return Core.diShiOf(pick(stem, STEMS), pick(branch, BRANCHES)); },
    ganzhiOfYear: function (year) { return Core.yearGanZhiOf(year); },
    solarTerms: function (year) { return Core.jieQiOfYear(year).map(function (j) { return { name: j.name, beijingTime: j.text }; }); },
    timeZones: function () { return Object.keys(TZ.zones).concat(Object.keys(TZ.links)); }
  };
  return { VERSION: VERSION, versions: versions, DEFAULT_PROFILE_ID: DEFAULT_PROFILE_ID, PROFILES: clone(RS.PROFILES), DISCLAIMER: Rules.DISCLAIMER,
    chart: chart, analyze: analyze, candidates: candidates, luck: luck, toLLMPayload: toLLMPayload, verifyLLMText: verifyLLMText,
    validateInput: validateInput, validateProfile: validateProfile, explain: explain, util: util,
    needsDstConfirmation: function (input) { var n = normalize(input); return needsDstConfirmation(n, Core.adjustTime(toCore(n)).dst); } };
});
