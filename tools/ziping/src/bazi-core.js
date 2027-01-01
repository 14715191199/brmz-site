/*! ziping-engine | MIT License
 * Four Pillars calendar core: solar terms, IANA time zones, true solar time, luck cycles.
 * 排盘事实层：节气换年换月、历史时区与夏令时还原、真太阳时、大运。 */
(function (root) {
  var LJ = (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports)
    ? require('lunar-javascript') : root;
  var Solar = LJ.Solar, Lunar = LJ.Lunar;
  /* 时区历史规则（IANA，锁定版本，见 tz-data.js）。只有输入带 timeZone 时才用到；
     浏览器端可晚于本文件加载，故每次调用时再取。 */
  function tzData() {
    if (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports) return require('./tz-data.js');
    return root && root.BaziTzData;
  }

  /* 排盘内核版本：供「排盘依据」摊开口径时标明盘是哪一版算的——
     说「同输入同规则可复现」而拿不出版本号，这话是空的。
     🔴 改动排盘结果（而非纯增字段）时必须进位。 */
  var ENGINE_VERSION = 'bazi-engine-1.1.0';

  var GAN_WX = { 甲:'wood',乙:'wood',丙:'fire',丁:'fire',戊:'earth',己:'earth',庚:'metal',辛:'metal',壬:'water',癸:'water' };
  var WX_CN = { wood:'木',fire:'火',earth:'土',metal:'金',water:'水' };
  var WX_ORDER = ['wood','fire','earth','metal','water'];

  function pad(n){ return (n<10?'0':'')+n; }

  /* 阴阳 / 相生 / 相克。十神以立极干为「我」自算，不用 lunar 的日干版输出。 */
  var YANG = { 甲:1,丙:1,戊:1,庚:1,壬:1 };
  var SHENG = { wood:'fire',fire:'earth',earth:'metal',metal:'water',water:'wood' }; // 我生
  var KE = { wood:'earth',earth:'water',water:'fire',fire:'metal',metal:'wood' };    // 我克

  var GAN_ORDER='甲乙丙丁戊己庚辛壬癸', ZHI_ORDER='子丑寅卯辰巳午未申酉戌亥';
  function ganZhiStep(gz, n){
    var gi=((GAN_ORDER.indexOf(gz[0])+n)%10+10)%10;
    var zi=((ZHI_ORDER.indexOf(gz[1])+n)%12+12)%12;
    return GAN_ORDER[gi]+ZHI_ORDER[zi];
  }

  /* 地支藏干（membership 用，顺序无关） */
  var ZHI_HIDE = { 子:'癸',丑:'己癸辛',寅:'甲丙戊',卯:'乙',辰:'戊乙癸',巳:'丙戊庚',
                   午:'丁己',未:'己丁乙',申:'庚壬戊',酉:'辛',戌:'戊辛丁',亥:'壬甲' };

  /* 六十甲子序号（0=甲子…59=癸亥）：干支所在旬（每 10 一旬，旬首为甲x）。 */
  function ganZhiIndex(gz){
    var gi=GAN_ORDER.indexOf(gz[0]), zi=ZHI_ORDER.indexOf(gz[1]);
    for (var n=gi; n<60; n+=10){ if (n%12===zi) return n; }
    return -1;
  }

  function yearGanZhiOf(y){ return ganZhiStep('甲子', y - 1984); }

  /* ===== 钟表算术：一律走 Date.UTC + getUTC*，严禁本地 Date =====
     🔴 排盘跑在使用者自己的浏览器里，宿主时区任意。本地 `new Date(y,m-1,d,h,mi)` 会把
        「年月日时分」这种纯钟表读数按**宿主**时区折算；宿主自身有夏令时时还会多/少一小时，
        于是同一张盘在不同机器上算出不同的四柱。实测同一批 4000 盘：
        宿主 UTC vs America/New_York 有 1165 盘不同（4 盘四柱不同、185 盘起运不同、976 盘分钟级不同），
        vs Asia/Shanghai 145 盘不同（6 盘四柱不同）。
     下面这几个函数只把 Date 当「钟表读数的容器」用：它的 UTC 字段就是钟表读数本身，
     与宿主时区无关，故同输入在任何机器上逐字节相同。
     ⚠ 新增任何涉及年月日时分的算术，都要用这三个，不要再写 new Date(y, m-1, …)。 */
  function clockMs(y, m, d, h, mi){ return Date.UTC(y, m - 1, d, h || 0, mi || 0); }
  function clockOf(ms){
    var t = new Date(ms);
    return { y:t.getUTCFullYear(), m:t.getUTCMonth()+1, d:t.getUTCDate(), h:t.getUTCHours(), mi:t.getUTCMinutes() };
  }
  function clockDow(y, m, d){ return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }   // 0=周日

  /* 某公历年的二十四节气交节时刻（lunar 天文精算；含前后年重叠，故用拼音键补中文名） */
  var JQ_PINYIN = { DA_XUE:'大雪', DONG_ZHI:'冬至', XIAO_HAN:'小寒', DA_HAN:'大寒', LI_CHUN:'立春', YU_SHUI:'雨水', JING_ZHE:'惊蛰' };
  function jieQiOfYear(year){
    var t = Solar.fromYmdHms(year, 6, 1, 12, 0, 0).getLunar().getJieQiTable(), out = [];
    Object.keys(t).forEach(function(k){
      var s = t[k];
      if (s.getYear() === year) out.push({ name: JQ_PINYIN[k] || k,
        text: s.toYmd() + ' ' + pad(s.getHour()) + ':' + pad(s.getMinute()),
        ms: clockMs(s.getYear(), s.getMonth(), s.getDay(), s.getHour(), s.getMinute()) });
    });
    out.sort(function(a, b){ return a.ms - b.ms; });
    out.forEach(function(j){ delete j.ms; });
    return out;
  }

  /* ===== IANA 时区（inp.timeZone）=====
     钟表时 → 真实瞬间 → 当地标准时。历史偏移（新加坡 1982 年前 +7:30 等）与夏令时一并按当年规则还原。
     春季拨快时不存在的钟点抛 NON_EXISTENT_LOCAL_TIME；秋季重复的钟点默认取夏令时读法并标 ambiguous。 */
  var _tzCache = {};
  function tzError(code, message) { var e = new Error(message); e.code = code; return e; }
  function tzTable(name) {
    if (_tzCache[name]) return _tzCache[name];
    var D = tzData();
    if (!D) throw tzError('TZ_DATA_MISSING', '未加载时区数据 tz-data.js');
    var id = Object.prototype.hasOwnProperty.call(D.links, name) ? D.links[name] : name;
    if (!Object.prototype.hasOwnProperty.call(D.zones, id)) throw tzError('UNKNOWN_TIME_ZONE', '不支持的时区：' + name);
    var raw = D.zones[id], at = D.epoch, segs = [{ from: -Infinity, off: raw[0][0][0], dst: raw[0][0][1] }];
    (raw[1] ? raw[1].split(' ') : []).forEach(function (x) {
      var a = x.split('.'), st = raw[0][parseInt(a[1], 36)];
      at += parseInt(a[0], 36) * 60000;
      segs.push({ from: at, off: st[0], dst: st[1] });
    });
    for (var i = 0; i < segs.length; i++) segs[i].to = i + 1 < segs.length ? segs[i + 1].from : Infinity;
    return (_tzCache[name] = { id: id, segs: segs });
  }
  /* wallMs＝把钟表读数当 UTC 得到的毫秒数。reading：'dst' 记录的是夏令时间 / 'std' 记录的已是标准时间 / 其余自动。 */
  function resolveZone(name, wallMs, reading) {
    var T = tzTable(name), hits, std = false;
    function find(offOf) {
      return T.segs.filter(function (g) { var u = wallMs - offOf(g) * 60000; return u >= g.from && u < g.to; });
    }
    hits = find(function (g) { return g.off; });
    var ambiguous = hits.length > 1;
    var isDstPair = ambiguous && hits[0].dst !== hits[1].dst;
    if (reading === 'std') {
      // 已是标准时间：按各段的标准偏移（总偏移减夏令时）去找，夏令时期间也不再扣减
      var h2 = find(function (g) { return g.off - g.dst; });
      if (h2.length) { hits = h2; std = true; }
    }
    if (!hits.length) throw tzError('NON_EXISTENT_LOCAL_TIME', '当地夏令时拨快或改换时区，这个钟点不存在（' + name + '）');
    var g = hits[0];
    if (reading === 'dst') {
      var d = hits.filter(function (x) { return x.dst > 0; })[0];
      if (!d) throw tzError('NOT_IN_DST', '该日期当地没有实行夏令时（' + name + '）');
      g = d;
    }
    var dst = std ? 0 : g.dst, stdOff = g.off - g.dst;
    return { zone: T.id, stdOffset: stdOff, dstMinutes: dst, inDstPeriod: g.dst > 0,
             ambiguous: ambiguous, ambiguousDst: isDstPair, stdMs: wallMs - dst * 60000 };
  }


  // 任意干支纳音 / 任意干支十二长生（都用 lunar 自带的表，别手写遁表）
  function naYinOf(gz){ return (LJ.LunarUtil && LJ.LunarUtil.NAYIN[gz]) || ''; }
  function diShiOf(gan, zhi){
    var U = LJ.LunarUtil;
    var offset = U.CHANG_SHENG_OFFSET[gan];
    var zi = ZHI_ORDER.indexOf(zhi);
    var index = offset + (GAN_ORDER.indexOf(gan) % 2 === 0 ? zi : -zi);
    if (index >= 12) index -= 12;
    if (index < 0) index += 12;
    return U.CHANG_SHENG[index];
  }

  function shiShenOf(self, other){
    var se=GAN_WX[self], oe=GAN_WX[other];
    var same = (!!YANG[self]) === (!!YANG[other]);
    if (se===oe)        return same ? '比肩' : '劫财';
    if (SHENG[se]===oe) return same ? '食神' : '伤官';
    if (SHENG[oe]===se) return same ? '偏印' : '正印';
    if (KE[se]===oe)    return same ? '偏财' : '正财';
    return same ? '七杀' : '正官';
  }

  // 均时差(分钟)近似
  // 🔴 日序 N 必须走 Date.UTC 作差再 round：原先两端都是本地 Date，宿主自身跨夏令时时
  //    差值会是 23.96 / 24.04 天的倍数，Math.floor 下取整就少一天（NY 宿主下 931/4000 盘的
  //    eotMin 因此与 UTC 宿主不同）。UTC 两端相差恒为整天，round 与 floor 等价，故 UTC 下结果不变。
  function equationOfTime(y,m,d){
    var N=Math.round((Date.UTC(y,m-1,d) - Date.UTC(y,0,0))/86400000);
    var B=2*Math.PI*(N-81)/364;
    return 9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  }
  // std：所在时区的标准经线（度，东经正/西经负）＝ UTC偏移×15。默认 120（中国 UTC+8）。
  // 回传把合计拆开的两项（lngMin 经度修正 / eotMin 均时差），供界面逐项列出让人自己验算；
  // deltaMin 仍是两者之和、口径一字未动。
  function trueSolar(y,m,d,h,mi,lng,std){
    if (std == null) std = 120;
    var lngMin=(lng-std)*4;            // 经度修正：每偏离标准经线 1° 差 4 分钟
    var eotMin=equationOfTime(y,m,d);  // 均时差：地球轨道偏心率与黄赤交角所致
    var deltaMin=lngMin + eotMin;
    // date 只是「钟表读数的容器」：其 UTC 字段即校正后的钟表时刻，读取时必须用 getUTC*。
    var t=new Date(clockMs(y,m,d,h,mi)+deltaMin*60000);
    return { date:t, deltaMin:deltaMin, lngMin:lngMin, eotMin:eotMin, stdMeridian:std, lng:lng };
  }

  /* input: { calendar:'solar'|'lunar', year,month,day,hour,minute,
             leap:false, gender:1|0, longitude:120,
             useTrueSolarTime:false, lateZiNextDay:false } */
  /* 时间归一：农历→公历、夏令时还原（中国自动/美国自动+州豁免/其余手动）、真太阳时换算（按所选时区标准子午线）。
     返回最终用于排盘的公历时刻 {y,m,d,h,mi, solar, tstInfo, dstInfo, lng, utcOffset}。
     compute 内部即用此函数；亦导出为 adjustTime 供紫微/奇门等按时辰直排的系统共用同一套真太阳时/夏令时口径。 */
  /* 这个钟表时刻是不是落在「秋季回拨、同一读数出现两次」的那一小时里？
     判据：本刻按规则算夏令时、而钟表 +1 小时后算标准时 —— 那么 W 与 W+1h 在真实时间轴上读数相同。
     🔴 钟表算术必须走 Date.UTC：本地 Date 在宿主自身处于夏令时区（如 America/New_York）时，
     +1 小时会被宿主时区再调整一次，2000-10-29 01:30 这类时刻会被整个跳过。
     'manual' 规则（无逐年逐地表可查）一律不判歧义。 */
  function resolveSolar(inp) {
    var y=inp.year, m=inp.month, d=inp.day, h=inp.hour||0, mi=inp.minute||0;
    var lng = (inp.longitude==null?120:inp.longitude);
    var utcOffset = (inp.utcOffset==null?8:inp.utcOffset);  // 所在时区标准偏移；默认中国+8
    var stdMeridian = utcOffset*15;
    var tstInfo = null, solar;

    if (inp.calendar === 'lunar') {
      var lm = inp.leap ? -m : m;
      var lun0 = Lunar.fromYmdHms(y, lm, d, h, mi, 0);
      var s0 = lun0.getSolar();
      y=s0.getYear(); m=s0.getMonth(); d=s0.getDay(); h=s0.getHour(); mi=s0.getMinute();
    }
    // 原始钟表时（农历已折公历、夏令时尚未还原）＝出生证上写的那个时刻，供界面显示「钟表 X → 真太阳时 Y」。
    // 勾了真太阳时后 r.solar 已是校正后的时刻，r 上原本取不到这个原始值。
    var clock = { y: y, m: m, d: d, h: h, mi: mi };
    // 夏令时校正在真太阳时之前：先把钟表时还原为标准北京时间，再做天文换算
    var dstInfo = null;
    function _minusHour(){ var c0=clockOf(clockMs(y,m,d,h,mi)-3600000);
      y=c0.y; m=c0.m; d=c0.d; h=c0.h; mi=c0.mi; }
    if (inp.timeZone) {
      var zr = resolveZone(inp.timeZone, clockMs(y, m, d, h, mi), inp.dstChoice);
      var zc = clockOf(zr.stdMs);
      y = zc.y; m = zc.m; d = zc.d; h = zc.h; mi = zc.mi;
      utcOffset = zr.stdOffset / 60; stdMeridian = zr.stdOffset / 4;
      dstInfo = { applied: zr.dstMinutes !== 0, zone: zr.zone, minutes: zr.dstMinutes, inDstPeriod: zr.inDstPeriod,
                  choice: inp.dstChoice || 'auto', ambiguous: zr.ambiguous };
    } else {
    if (inp.dstChoice === 'dst') {   // 只有数字时区、没有时区名：由调用方断定钟表时含夏令时
      _minusHour();
      dstInfo = { applied: true, minutes: 60, manual: true, choice: 'dst', ambiguous: false };
    }
    }
    if (inp.useTrueSolarTime) {
      var c = trueSolar(y,m,d,h,mi,lng,stdMeridian); tstInfo=c;
      var t=c.date;   // 钟表读数容器，取值必须 getUTC*（见 clockMs 注）
      solar = Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth()+1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0);
    } else {
      solar = Solar.fromYmdHms(y,m,d,h,mi,0);
    }

    return { y: solar.getYear(), m: solar.getMonth(), d: solar.getDay(), h: solar.getHour(), mi: solar.getMinute(),
             solar: solar, tstInfo: tstInfo, dstInfo: dstInfo, lng: lng, utcOffset: utcOffset, clock: clock,
             // stdClock＝夏令时已还原、真太阳时未换算的钟表时刻，即「当地标准时」。
             // 节气frame 以它为准（见 _computeWith 的 jieqiFrame）：交节是全球同一瞬间的天文事件，
             // 要拿真实时刻去比，不是拿真太阳时比。
             stdClock: { y: y, m: m, d: d, h: h, mi: mi } };
  }
  /* 真太阳时的对外形状（compute 与 adjustTime 共用一处，免得两边字段漂移）。
     deltaMin 保持整分、口径一字未动。
     🔴 deltaExact 必须由**已舍入的两个分项相加**得出，不能对原始合计单独舍入——否则页面上
     「经度 −27.0 ＋ 均时差 −14.6 ＝ −41.5」会自己对不上（各自舍入累积 0.1），
     而这一栏存在的全部意义就是让人能自己验算。取两位小数（经度每 0.01° 差 0.04 分，够分辨）。 */
  function tstShape(o) {
    if (!o.tstInfo) return null;
    var r2 = function (x) { return Math.round(x * 100) / 100; };
    var lngMin = r2(o.tstInfo.lngMin), eotMin = r2(o.tstInfo.eotMin);
    return { h: o.h, mi: o.mi, deltaMin: Math.round(o.tstInfo.deltaMin), utcOffset: o.utcOffset,
             lngMin: lngMin, eotMin: eotMin, deltaExact: r2(lngMin + eotMin),
             stdMeridian: o.tstInfo.stdMeridian, longitude: o.tstInfo.lng,
             // 🔴 clock 是夏令时**还原前**的原始钟表时，而 h/mi 是还原后再做真太阳时换算的结果——
             // 两端之差里还含夏令时那 60 分钟。不把它一并回传，界面那条算式就会少 60 分、自己对不上
             // （实测：1990-07-04 00:30 纽约 标 +1 分却看起来倒退 23 小时）。
             dstMin: (o.dstInfo && o.dstInfo.applied) ? -(o.dstInfo.minutes || 60) : 0,
             clockH: o.clock.h, clockMi: o.clock.mi,
             clockY: o.clock.y, clockM: o.clock.m, clockD: o.clock.d };
  }
  function adjustTime(inp) {
    var o = resolveSolar(inp);
    return { year: o.y, month: o.m, day: o.d, hour: o.h, minute: o.mi,
             trueSolar: tstShape(o),
             clock: o.clock, std: o.stdClock, utcOffset: o.utcOffset,   // 当地标准时（夏令时已还原、未做真太阳时）与其偏移
             dst: o.dstInfo };
  }

  function zhiEl(zhi){
    var m={子:'water',丑:'earth',寅:'wood',卯:'wood',辰:'earth',巳:'fire',午:'fire',未:'earth',申:'metal',酉:'metal',戌:'earth',亥:'water'};
    return m[zhi];
  }

  /* 通行神煞：缺省取同仓的 shensha-common（若尚未装配则为空表）。
     流派层通过 hooks.shensha 换成自己那一套。 */
  var ShenshaCommon = (function () {
    if (typeof require !== 'undefined' && typeof module !== 'undefined' && module.exports) {
      try { return require('./shensha-common.js'); } catch (e) { return null; }
    }
    return root && root.ShenshaCommon;
  })();
  function defaultShensha(g, z, yearNaYinEl) {
    return (ShenshaCommon && ShenshaCommon.calcShenSha) ? ShenshaCommon.calcShenSha(g, z, yearNaYinEl) : [];
  }

  /* 命宫 / 身宫：照录 lunar 的算法（lunar.js EightChar.getMingGong / getShenGong），
     但允许「月支取节气frame、时支取本地frame」这种跨 frame 组合——lunar 自己只能在单一 frame 内算。
     🔴 回归锁死：两 frame 重合时本实现与 ec.getMingGong()/getShenGong() 逐字相同。 */
  var MONTH_ZHI_TBL = ['','寅','卯','辰','巳','午','未','申','酉','戌','亥','子','丑'];
  function _mingGongOf(monthZhi, timeZhi, yearGanIdxExact){
    var mi = MONTH_ZHI_TBL.indexOf(monthZhi), ti = MONTH_ZHI_TBL.indexOf(timeZhi);
    var offset = mi + ti;
    offset = (offset >= 14 ? 26 : 14) - offset;
    var gi = (yearGanIdxExact + 1) * 2 + offset;
    while (gi > 10) gi -= 10;
    return GAN_ORDER[gi - 1] + MONTH_ZHI_TBL[offset];
  }
  function _shenGongOf(monthZhi, timeZhi, yearGanIdxExact){
    var mi = MONTH_ZHI_TBL.indexOf(monthZhi), ti = ZHI_ORDER.indexOf(timeZhi) + 1;
    var offset = mi + ti;
    if (offset > 12) offset -= 12;
    var gi = (yearGanIdxExact + 1) * 2 + offset;
    while (gi > 10) gi -= 10;
    return GAN_ORDER[gi - 1] + MONTH_ZHI_TBL[offset];
  }

  /* ===== 排盘主体 =====
     _computeWith(inp, hooks) 是本内核唯一的扩展接缝，hooks 全部可省（省则为通行口径）：
       refStem(P, inp)               -> { gan, col:'Year'|'Month'|'Day'|'Time', mode, reason }  立极柱
       refLabel                      -> 立极柱在十神行上显示的字样（缺省「日主」）
       luckPlan(P, gender, ref, inp)  -> { dirGan, anchorGZ, startFrom, startFromCN }           大运顺逆与起柱锚
       shensha(g, z, yearNaYinEl)    -> 神煞数组
     钩子拿到的 P 是**复合四柱访问器**（见下 jieqiFrame），不是裸 ec —— 裸 ec 只属于某一个 frame，
     在钩子里取 ec.getYearGan() 会在跨 frame 时取到错的年干。
     返回 { chart, ctx }：chart 是对外命盘，ctx 是供包裹层续算的中间量。
     compute(inp) = _computeWith(inp).chart。 */
  function _computeWith(inp, H) {
    H = H || {};
    var gender = (inp.gender===0?0:1);
    var sect = inp.lateZiNextDay ? 1 : 2;
    var _rs = resolveSolar(inp);
    var solar = _rs.solar;                      // 本地frame：日柱、时柱、农历日期按它
    var lunar = solar.getLunar();
    var ec = lunar.getEightChar(); ec.setSect(sect);

    /* ===== 节气frame（jieqiFrame）=====
       交节是全球同一瞬间的天文事件，而 lunar 的交节时刻表是**北京时间**。
       原先把「当地钟表时」或「当地真太阳时」直接拿去比这张表，是两种时间混比：
         · 境外：纽约 2026-02-03 18:00（美东标准时）那一刻北京已是 02-04 07:00、早过了立春，
           却被排成乙巳己丑；正确是丙午庚寅。偏差窗口＝每个节前后 |8 − utcOffset| 小时。
         · 境内勾真太阳时：拿真太阳时比北京交节时刻，交节前后几十分钟内也会错一柱。
       现改为：**年柱、月柱、prevJie、起运天数** 用「当地标准时折算到北京时」的真实瞬间比交节；
       **日柱、时柱、农历日期** 仍按本地（真太阳时若勾选则用真太阳时）。
       jieqiFrame:'legacy' 保留旧口径，只用于差异比对与回滚，默认 'instant'。
       utcOffset=8 且未勾真太阳时时两 frame 重合，走同一个 ec，输出逐字节不变。 */
    var jieqiFrame = (inp.jieqiFrame === 'legacy') ? 'legacy' : 'instant';
    var ecJ = ec, lunarJ = lunar, solarJ = solar, frameShiftMin = 0;
    if (jieqiFrame === 'instant') {
      frameShiftMin = Math.round((8 - _rs.utcOffset) * 60);
      var sc = _rs.stdClock;
      var jc = clockOf(clockMs(sc.y, sc.m, sc.d, sc.h, sc.mi) + frameShiftMin * 60000);
      if (jc.y !== solar.getYear() || jc.m !== solar.getMonth() || jc.d !== solar.getDay()
          || jc.h !== solar.getHour() || jc.mi !== solar.getMinute()) {
        solarJ = Solar.fromYmdHms(jc.y, jc.m, jc.d, jc.h, jc.mi, 0);
        lunarJ = solarJ.getLunar();
        ecJ = lunarJ.getEightChar(); ecJ.setSect(sect);
      }
    }

    /* 复合四柱访问器：年/月取节气frame，日/时取本地frame。
       🔴 diShi 不能读 ec['get'+c+'DiShi']()——lunar 的 _getDiShi 内部取 **自己那个 frame 的日干**，
          跨 frame 时年柱、月柱的长生会按错的日干算。一律用 core 的 diShiOf(本地日干, 该柱支)，
          公式与 lunar 同表同式，两 frame 重合时逐字相同。 */
    var EC_OF = { Year: ecJ, Month: ecJ, Day: ec, Time: ec };
    var P = {
      yearGan: ecJ.getYearGan(), yearZhi: ecJ.getYearZhi(),
      monthGan: ecJ.getMonthGan(), monthZhi: ecJ.getMonthZhi(),
      dayGan: ec.getDayGan(), dayZhi: ec.getDayZhi(),
      timeGan: ec.getTimeGan(), timeZhi: ec.getTimeZhi(),
      yearHideGan: ecJ.getYearHideGan(),
      jieqiFrame: jieqiFrame, frameShiftMin: frameShiftMin, framesCoincide: ecJ === ec
    };

    // 立极点（通行＝日主立极）。十神一律以立极干为「我」。
    var ref = H.refStem ? H.refStem(P, inp)
                        : { gan: P.dayGan, col: 'Day', mode: 'day', reason: '通行·日主立极' };
    var refGan = ref.gan, refCol = ref.col;
    var refLabel = H.refLabel || '日主';
    var yearGZ = P.yearGan + P.yearZhi;

    var COLS=['Year','Month','Day','Time'], NAMES=['年','月','日','时'];
    var pillars = COLS.map(function(c,i){
      var E = EC_OF[c];
      var gan=E['get'+c+'Gan'](), zhi=E['get'+c+'Zhi']();
      var hg=E['get'+c+'HideGan']();
      return {
        name:NAMES[i], gan:gan, zhi:zhi,
        ganElement:GAN_WX[gan], zhiElement:zhiEl(zhi),
        shiShenGan: (c===refCol ? refLabel : shiShenOf(refGan, gan)),
        hideGan: hg.map(function(x){ return { gan:x, shiShen:shiShenOf(refGan, x), element:GAN_WX[x] }; }),
        naYin: E['get'+c+'NaYin'](),
        diShi: diShiOf(P.dayGan, zhi),
        ziZuo: diShiOf(gan, zhi),
        xunKong: E['get'+c+'XunKong'](),
        isDayMaster: c==='Day'
      };
    });

    // 简易五行打分：天干各1，地支藏干主气1、余气0.5（粗览用；判断层另有自己的份额模型）
    // 🔴 按复合 pillars 累加，不要再按单一 ec 的 getter——跨 frame 时年月柱会取到错的 frame。
    var scores={wood:0,fire:0,earth:0,metal:0,water:0};
    pillars.forEach(function(p){
      scores[GAN_WX[p.gan]] += 1;
      p.hideGan.forEach(function(hg,idx){ scores[GAN_WX[hg.gan]] += idx===0?1:0.5; });
    });
    var tot=WX_ORDER.reduce(function(a,w){return a+scores[w];},0);
    var percent={}, strongest=WX_ORDER[0];
    WX_ORDER.forEach(function(w){ percent[w]= tot? Math.round(scores[w]/tot*100):0; if(scores[w]>scores[strongest]) strongest=w; });

    // 神煞
    var g={年:P.yearGan,月:P.monthGan,日:P.dayGan,时:P.timeGan};
    var z={年:P.yearZhi,月:P.monthZhi,日:P.dayZhi,时:P.timeZhi};
    var yearNaYin = ecJ.getYearNaYin();
    var yearNaYinEl = yearNaYin.charAt(yearNaYin.length - 1);
    var shensha = H.shensha ? H.shensha(g, z, yearNaYinEl) : defaultShensha(g, z, yearNaYinEl);

    /* 距上一节：按「日历天」算（节入当天=0，逐日+1，不看交节/出生的时刻）。
       用 Date.UTC 取两日零点作差，避免时区/夏令时把一天算成 23/25 小时。
       🔴 节气frame：prevJie、daysAfter、jieQiList 一律按 lunarJ / solarJ（真实瞬间折到北京时），
          与年柱月柱同一把尺；否则会出现月柱与节后天数口径不一的错配。 */
    var prevJie=lunarJ.getPrevJieQi(true);
    var pjs=prevJie.getSolar();
    var daysAfter=Math.round((Date.UTC(solarJ.getYear(),solarJ.getMonth()-1,solarJ.getDay())
      - Date.UTC(pjs.getYear(),pjs.getMonth()-1,pjs.getDay()))/86400000);
    // 24 节气交节时刻 + 距生日天数（供页面「节令」展开）
    var JQ_PY = { DA_XUE:'大雪', DONG_ZHI:'冬至', XIAO_HAN:'小寒', DA_HAN:'大寒', LI_CHUN:'立春', YU_SHUI:'雨水', JING_ZHE:'惊蛰' };
    var _birthUTC = Date.UTC(solarJ.getYear(), solarJ.getMonth()-1, solarJ.getDay());
    var _pjMs = clockMs(pjs.getYear(), pjs.getMonth(), pjs.getDay(), pjs.getHour(), pjs.getMinute());
    var _jqTable = lunarJ.getJieQiTable();
    var jieQiList = Object.keys(_jqTable).map(function(k){
      var s = _jqTable[k];
      return { name: JQ_PY[k] || k, text: s.toYmd()+' '+pad(s.getHour())+':'+pad(s.getMinute()),
               ms: clockMs(s.getYear(), s.getMonth(), s.getDay(), s.getHour(), s.getMinute()),
               days: Math.round((Date.UTC(s.getYear(), s.getMonth()-1, s.getDay()) - _birthUTC) / 86400000) };
    }).sort(function(a,b){ return a.ms - b.ms; });
    jieQiList.forEach(function(j){ j.current = Math.abs(j.ms - _pjMs) < 60000; delete j.ms; });

    /* 大运（通行口径）：一律月柱起排，顺逆看年干阴阳＋性别——阳男阴女顺、阴男阳女逆。
       起运数随顺逆（顺数至下节／逆数至上节），借 lunar 的 Yun 计时：其内部方向由
       「年干阴阳＋性别」定，目标方向与之不符时翻转性别参数借它计时，大运干支再按锚柱自排。 */
    // 🔴 起运天数＝生时到上/下一节的距离，属节气口径，故 getYun 走 ecJ（节气frame）。
    //    年干阴阳（naturalForward、通行的 dirGan）同样取 ecJ 的年柱。
    var plan = H.luckPlan ? H.luckPlan(P, gender, ref, inp)
      : { dirGan: P.yearGan, anchorGZ: P.monthGan + P.monthZhi,
          startFrom: 'month', startFromCN: '月柱' };
    var dirGan = plan.dirGan, anchorGZ = plan.anchorGZ;
    var wantForward = (!!YANG[dirGan]) === (gender === 1);
    var naturalForward = (!!YANG[P.yearGan]) === (gender === 1);
    // 起运折算法：'minutes'＝分钟折算；不传＝沿用旧耦合（晚子换日时用天数法）
    var yun = ecJ.getYun(wantForward === naturalForward ? gender : 1 - gender, inp.qiyunMethod === 'minutes' ? 2 : sect);
    // 精确交运时刻：恒用分钟折算法(Yun sect=2，3天=1年→4320分=1年)另算一份，
    // 得「出生后X年X月X天X小时」与交运的公历年月日+小时；每逢 +10 年同月日时交脱下一运。
    var yunPrec = ecJ.getYun(wantForward === naturalForward ? gender : 1 - gender, 2);
    var jiaoSolar = yunPrec.getStartSolar();
    // 虚岁按「年柱所属公历年」算（出生年柱=1虚岁，随立春递增）。
    // lunar 的 getAge/getStartAge 按公历出生年，会让「公历年头、立春前」出生者少一岁——此处修正。
    var solarY = solar.getYear();
    var birthPillarYear = (yearGanZhiOf(solarY) === yearGZ) ? solarY : solarY - 1;
    var xuAge = function(gregYear){ return gregYear - birthPillarYear + 1; };
    var list=yun.getDaYun().map(function(du, idx){
      var gz = idx === 0 ? du.getGanZhi() : ganZhiStep(anchorGZ, wantForward ? idx : -idx);
      return {
        ganZhi:gz, gan:gz?gz[0]:'', zhi:gz?gz[1]:'',
        naYin: gz ? naYinOf(gz) : '',
        shiShen: gz ? shiShenOf(refGan, gz[0]) : '',   // 十神按立极干
        diShi: gz ? diShiOf(P.dayGan, gz[1]) : '',     // 长生按日干（与星运一致）
        startAge:xuAge(du.getStartYear()), startYear:du.getStartYear(), endYear:du.getEndYear(),
        liunian: du.getLiuNian().map(function(ln){ return { ganZhi:ln.getGanZhi(), year:ln.getYear(), age:xuAge(ln.getYear()) }; })
      };
    });

    var _yrGanIdxExact = lunarJ.getYearGanIndexExact();
    var _mgCache = { mg: _mingGongOf(P.monthZhi, P.timeZhi, _yrGanIdxExact),
                     sg: _shenGongOf(P.monthZhi, P.timeZhi, _yrGanIdxExact) };

    var chart = {
      solar:{ y:solar.getYear(), m:solar.getMonth(), d:solar.getDay(), h:solar.getHour(), mi:solar.getMinute(), text:solar.toYmd()+' '+pad(solar.getHour())+':'+pad(solar.getMinute()) },
      lunarText: lunar.toString(),
      shengXiao: lunar.getYearShengXiao(),
      dayMaster:{ gan:P.dayGan, element:GAN_WX[P.dayGan], elementCN:WX_CN[GAN_WX[P.dayGan]] },
      tongxing: true,   // 通行口径标记：日主立极 + 大运年干顺逆月柱起（判断层据此拒绝非通行命盘）
      trueSolar: tstShape(_rs),
      dst: _rs.dstInfo,
      prevJie:{ name:prevJie.getName(), daysAfter:daysAfter },
      jieQiList: jieQiList,
      zaoCN: gender === 1 ? '乾造' : '坤造',
      gender: gender,
      // 胎元只由月柱推（月干进一、月支进三）→ 节气frame；
      // 命宫/身宫要月支（节气frame）＋时支（本地frame），跨 frame，故用本文件的 _mingGongOf/_shenGongOf。
      taiYuan: ecJ.getTaiYuan(), taiYuanNaYin: ecJ.getTaiYuanNaYin(),
      mingGong: _mgCache.mg, mingGongNaYin: naYinOf(_mgCache.mg),
      shenGong: _mgCache.sg, shenGongNaYin: naYinOf(_mgCache.sg),
      pillars: pillars,
      wuxing:{ scores:scores, percent:percent, strongest:strongest, strongestCN:WX_CN[strongest] },
      shensha: shensha,
      yun:{ startText: yun.getStartYear()+'年'+yun.getStartMonth()+'个月'+yun.getStartDay()+'天后起运',
            startSolar: yun.getStartSolar().toYmd(), list:list,
            // 精确交运（分钟折算恒 sect2）：出生后偏移 + 首次交运公历时刻（时级）；此后每 +10 年同月日时交脱。
            // lunarText 为该时刻农历（大写数字，含时辰）。
            jiao: (function(){
              var jl = jiaoSolar.getLunar();
              return { y: jiaoSolar.getYear(), m: jiaoSolar.getMonth(), d: jiaoSolar.getDay(), h: jiaoSolar.getHour(),
                       lunarText: jl.toString() + jl.getTimeZhi() + '时',
                       offYear: yunPrec.getStartYear(), offMonth: yunPrec.getStartMonth(),
                       offDay: yunPrec.getStartDay(), offHour: yunPrec.getStartHour() };
            })(),
            startFrom: plan.startFrom, startFromCN: plan.startFromCN,
            forward: wantForward, directionCN: wantForward ? '顺行' : '逆行' }
    };

    return { chart: chart, ctx: {
      // 本地frame（日柱、时柱、农历日期、真太阳时）
      ec: ec, lunar: lunar, solar: solar,
      // 节气frame（年柱、月柱、节/中气、起运）——utcOffset=8 且未勾真太阳时时与上面是同一对象
      ecJ: ecJ, lunarJ: lunarJ, solarJ: solarJ, jieqiFrame: jieqiFrame, frameShiftMin: frameShiftMin,
      P: P,                                   // 复合四柱访问器：包裹层一律用它取干支
      rs: _rs, gender: gender, sect: sect,
      g: g, z: z, yearNaYin: yearNaYin, yearNaYinEl: yearNaYinEl, yearGZ: yearGZ,
      daysAfter: daysAfter, xuAge: xuAge, birthPillarYear: birthPillarYear,
      ref: ref, refGan: refGan, refCol: refCol, plan: plan,
      wantForward: wantForward, naturalForward: naturalForward, anchorGZ: anchorGZ,
      yun: yun, yunPrec: yunPrec, jiaoSolar: jiaoSolar
    } };
  }

  function compute(inp) { return _computeWith(inp).chart; }

  var api = { ENGINE_VERSION:ENGINE_VERSION,
              compute:compute, _computeWith:_computeWith,
              GAN_WX:GAN_WX, WX_CN:WX_CN, WX_ORDER:WX_ORDER, zhiElement:zhiEl,
              shiShenOf:shiShenOf, ganZhiIndex:ganZhiIndex, ganZhiStep:ganZhiStep,
              naYinOf:naYinOf, diShiOf:diShiOf, adjustTime:adjustTime,
              resolveZone:resolveZone,
              yearGanZhiOf:yearGanZhiOf, jieQiOfYear:jieQiOfYear,
              // 内部原语：供同仓其它模块复用，不属对外契约
              _: { YANG:YANG, SHENG:SHENG, KE:KE, GAN_ORDER:GAN_ORDER, ZHI_ORDER:ZHI_ORDER,
                   ZHI_HIDE:ZHI_HIDE, pad:pad, equationOfTime:equationOfTime, trueSolar:trueSolar,
                   resolveSolar:resolveSolar, tstShape:tstShape,
                   clockMs:clockMs, clockOf:clockOf, clockDow:clockDow } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BaziCore = api;
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
