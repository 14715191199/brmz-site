/* Emotion Compass — analytics layer (pure functions, local only) */
(function (global) {
  'use strict';

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function mean(arr) {
    var xs = arr.filter(isNum);
    if (!xs.length) return null;
    return xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
  }
  function pct(part, total) {
    if (!total) return null;
    return Math.round((part / total) * 1000) / 10;
  }
  function dateKey(d) {
    if (typeof d === 'string') return d.slice(0, 10);
    var y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }
  function addDays(key, n) {
    var p = key.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1, p[2] + n);
    return dateKey(d);
  }
  function daysBetween(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) - new Date(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }

  /* Records in [fromKey, toKey] inclusive. Missing dates stay missing (never zero-filled as data). */
  function filterRange(records, fromKey, toKey) {
    return records.filter(function (r) { return r && r.date >= fromKey && r.date <= toKey; });
  }
  function lastNDays(records, n, todayKey) {
    return filterRange(records, addDays(todayKey, -(n - 1)), todayKey);
  }

  function primaryEmotion(record) {
    if (!record || !Array.isArray(record.emotions) || !record.emotions.length) return null;
    var p = record.emotions.find(function (e) { return e.primary; });
    return p || record.emotions[0];
  }

  /* Distribution over basic-emotion ids. resolveBasic(emotionId) -> basicId or null */
  function emotionDistribution(records, resolveBasic) {
    var counts = {}, intensitySum = {}, total = 0;
    records.forEach(function (r) {
      (r.emotions || []).forEach(function (e) {
        var b = resolveBasic(e.id) || e.id;
        counts[b] = (counts[b] || 0) + 1;
        if (isNum(e.intensity)) intensitySum[b] = (intensitySum[b] || 0) + e.intensity;
        total += 1;
      });
    });
    return Object.keys(counts).map(function (b) {
      return {
        basicId: b, count: counts[b], percent: pct(counts[b], total),
        avgIntensity: counts[b] ? Math.round((intensitySum[b] || 0) / counts[b] * 10) / 10 : null
      };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function compositeFrequency(records) {
    var map = {};
    records.forEach(function (r) {
      var ids = (r.emotions || []).map(function (e) { return e.id; }).sort();
      for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) {
        var k = ids[i] + '+' + ids[j];
        map[k] = (map[k] || 0) + 1;
      }
    });
    return Object.keys(map).map(function (k) { return { pair: k, count: map[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
  }

  /* Daily series for last n days: value null when no record that day (gap, not zero). */
  function dailySeries(records, n, todayKey, pick) {
    var byDay = {};
    records.forEach(function (r) { (byDay[r.date] = byDay[r.date] || []).push(r); });
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var key = addDays(todayKey, -i);
      var day = byDay[key] || [];
      var vals = day.map(pick).filter(isNum);
      out.push({ date: key, count: day.length, value: vals.length ? Math.round(mean(vals) * 10) / 10 : null });
    }
    return out;
  }

  function streakDays(records, todayKey) {
    var days = {};
    records.forEach(function (r) { days[r.date] = true; });
    var streak = 0, cur = todayKey;
    if (!days[cur]) cur = addDays(cur, -1); // streak can include yesterday if today not yet recorded
    while (days[cur]) { streak += 1; cur = addDays(cur, -1); }
    return streak;
  }

  function factorFrequency(records) {
    var map = {};
    records.forEach(function (r) { (r.factors || []).forEach(function (f) { map[f] = (map[f] || 0) + 1; }); });
    return Object.keys(map).map(function (f) { return { factor: f, count: map[f], percent: pct(map[f], records.length) }; })
      .sort(function (a, b) { return b.count - a.count; });
  }

  function bodyHeatmap(records) {
    var map = {};
    records.forEach(function (r) {
      (r.body || []).forEach(function (b) {
        if (!map[b.region]) map[b.region] = { region: b.region, count: 0, intensitySum: 0, sensations: {} };
        map[b.region].count += 1;
        if (isNum(b.intensity)) map[b.region].intensitySum += b.intensity;
        (b.sensations || []).forEach(function (s) { map[b.region].sensations[s] = (map[b.region].sensations[s] || 0) + 1; });
      });
    });
    return Object.values(map).map(function (x) {
      x.avgIntensity = x.count ? Math.round(x.intensitySum / x.count * 10) / 10 : null;
      return x;
    }).sort(function (a, b) { return b.count - a.count; });
  }

  /*
   * Group comparison with sample-size guardrails.
   * groupA/groupB: arrays of booleans (outcome present) or numbers.
   * Returns {level:'insufficient'|'preliminary'|'descriptive', nA, nB, rateA, rateB, note}
   * Rules: either group <5 -> insufficient (no conclusion); min group 5-9 -> preliminary; >=10 -> descriptive.
   * Always observational, never causal.
   */
  function compareGroups(groupA, groupB) {
    var nA = groupA.length, nB = groupB.length;
    var rate = function (g) {
      if (!g.length) return null;
      var hits = g.filter(function (v) { return v === true || (isNum(v) && v > 0); }).length;
      return pct(hits, g.length);
    };
    var min = Math.min(nA, nB);
    var level = min < 5 ? 'insufficient' : (min < 10 ? 'preliminary' : 'descriptive');
    return {
      level: level, nA: nA, nB: nB,
      rateA: level === 'insufficient' ? null : rate(groupA),
      rateB: level === 'insufficient' ? null : rate(groupB),
      causal: false
    };
  }

  function pearson(xs, ys) {
    var pairs = [];
    for (var i = 0; i < Math.min(xs.length, ys.length); i++) {
      if (isNum(xs[i]) && isNum(ys[i])) pairs.push([xs[i], ys[i]]);
    }
    if (pairs.length < 3) return { r: null, n: pairs.length, missing: Math.min(xs.length, ys.length) - pairs.length };
    var mx = mean(pairs.map(function (p) { return p[0]; }));
    var my = mean(pairs.map(function (p) { return p[1]; }));
    var num = 0, dx = 0, dy = 0;
    pairs.forEach(function (p) { num += (p[0] - mx) * (p[1] - my); dx += (p[0] - mx) * (p[0] - mx); dy += (p[1] - my) * (p[1] - my); });
    if (!dx || !dy) return { r: null, n: pairs.length, missing: Math.min(xs.length, ys.length) - pairs.length };
    return { r: Math.round((num / Math.sqrt(dx * dy)) * 100) / 100, n: pairs.length, missing: Math.min(xs.length, ys.length) - pairs.length };
  }

  function ranks(arr) {
    var sorted = arr.map(function (v, i) { return [v, i]; }).sort(function (a, b) { return a[0] - b[0]; });
    var out = new Array(arr.length), i = 0;
    while (i < sorted.length) {
      var j = i;
      while (j + 1 < sorted.length && sorted[j + 1][0] === sorted[i][0]) j++;
      var avgRank = (i + j) / 2 + 1;
      for (var k = i; k <= j; k++) out[sorted[k][1]] = avgRank;
      i = j + 1;
    }
    return out;
  }
  function spearman(xs, ys) {
    var pairs = [];
    for (var i = 0; i < Math.min(xs.length, ys.length); i++) {
      if (isNum(xs[i]) && isNum(ys[i])) pairs.push([xs[i], ys[i]]);
    }
    if (pairs.length < 3) return { r: null, n: pairs.length, missing: Math.min(xs.length, ys.length) - pairs.length };
    var rx = ranks(pairs.map(function (p) { return p[0]; }));
    var ry = ranks(pairs.map(function (p) { return p[1]; }));
    var res = pearson(rx, ry);
    res.missing = Math.min(xs.length, ys.length) - pairs.length;
    return res;
  }

  /* Sleep vs negative-affect observation, guardrailed. hasEmotion(record, basicId) -> bool */
  function sleepEmotionObservation(records, basicId, resolveBasic) {
    var low = [], enough = [];
    records.forEach(function (r) {
      if (!r.sleep || !isNum(r.sleep.hours)) return;
      var has = (r.emotions || []).some(function (e) { return (resolveBasic(e.id) || e.id) === basicId; });
      (r.sleep.hours < 6 ? low : enough).push(has);
    });
    var cmp = compareGroups(low, enough);
    cmp.basicId = basicId;
    cmp.groupLabels = ['sleep<6h', 'sleep>=6h'];
    return cmp;
  }

  function factorEmotionObservation(records, factor, basicId, resolveBasic) {
    var withF = [], withoutF = [];
    records.forEach(function (r) {
      var has = (r.emotions || []).some(function (e) { return (resolveBasic(e.id) || e.id) === basicId; });
      ((r.factors || []).indexOf(factor) >= 0 ? withF : withoutF).push(has);
    });
    var cmp = compareGroups(withF, withoutF);
    cmp.factor = factor; cmp.basicId = basicId;
    return cmp;
  }

  function periodReport(records, days, todayKey, resolveBasic) {
    var scoped = lastNDays(records, days, todayKey);
    return {
      days: days,
      from: addDays(todayKey, -(days - 1)), to: todayKey,
      recordCount: scoped.length,
      activeDays: new Set(scoped.map(function (r) { return r.date; })).size,
      distribution: emotionDistribution(scoped, resolveBasic),
      factors: factorFrequency(scoped).slice(0, 8),
      body: bodyHeatmap(scoped).slice(0, 8),
      avgEnergy: mean(scoped.map(function (r) { return r.energy; })),
      avgStress: mean(scoped.map(function (r) { return r.stress; })),
      avgSleepHours: mean(scoped.map(function (r) { return r.sleep && r.sleep.hours; })),
      sufficient: scoped.length >= 5
    };
  }

  var api = {
    isNum: isNum, mean: mean, pct: pct, dateKey: dateKey, addDays: addDays, daysBetween: daysBetween,
    filterRange: filterRange, lastNDays: lastNDays, primaryEmotion: primaryEmotion,
    emotionDistribution: emotionDistribution, compositeFrequency: compositeFrequency,
    dailySeries: dailySeries, streakDays: streakDays, factorFrequency: factorFrequency,
    bodyHeatmap: bodyHeatmap, compareGroups: compareGroups, pearson: pearson, spearman: spearman,
    sleepEmotionObservation: sleepEmotionObservation, factorEmotionObservation: factorEmotionObservation,
    periodReport: periodReport
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ECAnalytics = api;
})(typeof window !== 'undefined' ? window : globalThis);
