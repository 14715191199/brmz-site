/* Emotion Compass — 情绪觉察实验室 · 大玄
   Free & open source. Personal and commercial use allowed, including derivative
   works, provided the author credit （大玄） and source address remain in the
   page footer. See LICENSE. */
(function () {
  'use strict';
  var A = window.ECAnalytics, S = window.ECStorage;
  var EMO = window.EMOTION_DB || { basics: [], extended: [], composites: [] };
  var BODY = window.BODY_DB || { regions: [], sensations: [] };
  var EX = window.EXERCISE_DB || { exercises: [] };
  var AFF = window.AFFIRMATION_DB || { themes: [] };
  var I18N = window.I18N || { zh: {}, tw: {}, en: {} };


  function detectLang() {
    var nav = (navigator.language || 'zh').toLowerCase();
    if (nav.indexOf('zh') === 0) {
      return /tw|hk|mo|hant/.test(nav) ? 'tw' : 'zh';
    }
    return 'en';
  }

  var state = {
    lang: (S.settings.get().lang) || detectLang(),
    view: (location.hash || '').replace('#','') || 'today',
    records: [], customWords: [], favorites: [], practices: [], reflections: [],
    draft: null, wheelFocus: null, bodySide: 'front', bodyRegion: null,
    labTab: 'calendar', calCursor: null, trendDays: 30, reportDays: 30,
    breath: null, explore: null, encyQuery: '', historyQuery: ''
  };

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function t(key) {
    var dict = I18N[state.lang] || {};
    return dict[key] || (I18N.zh || {})[key] || key;
  }
  function L(obj) { /* localized {zh,tw,en} */
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[state.lang] || obj.zh || obj.en || '';
  }
  function nameOf(node) { return node ? (node[state.lang] || node.zh || node.en || node.id) : ''; }
  function todayKey() { return A.dateKey(new Date()); }
  function nowTime() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._h); toast._h = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }
  function modal(html) {
    $('#modal-root').innerHTML = '<div class="modal-bg" id="modal-bg"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    $('#modal-bg').addEventListener('click', function (e) { if (e.target.id === 'modal-bg') closeModal(); });
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }

  /* ---------- emotion index ---------- */
  var emoIndex = {};   // id -> {node, basic, level}
  EMO.basics.forEach(function (b) {
    emoIndex[b.id] = { node: b, basic: b, level: 1 };
    (b.mids || []).forEach(function (m) {
      emoIndex[m.id] = { node: m, basic: b, level: 2 };
      (m.leaves || []).forEach(function (lf) { emoIndex[lf.id] = { node: lf, basic: b, level: 3 }; });
    });
  });
  (EMO.extended || []).forEach(function (x) { emoIndex[x.id] = { node: x, basic: null, level: 0, extended: true }; });
  function resolveBasic(id) { var e = emoIndex[id]; return e && e.basic ? e.basic.id : null; }
  function emoName(id) {
    var e = emoIndex[id];
    if (e) return nameOf(e.node);
    var c = state.customWords.find(function (w) { return w.id === id; });
    return c ? c.label : id;
  }
  function emoColor(id) {
    var e = emoIndex[id];
    return e && e.basic ? e.basic.color : '#c9a45c';
  }

  var FACTORS = ['sleep', 'work', 'study', 'family', 'partner', 'social', 'money', 'health', 'food', 'exercise', 'weather', 'alone', 'fun', 'travel', 'env', 'moon', 'solarterm'];

  /* ---------- navigation ---------- */
  var NAV = [
    ['today', '◎', 'nav_today'], ['record', '✿', 'nav_record'], ['lab', '◐', 'nav_lab'],
    ['breath', '☽', 'nav_breath'], ['explore', '✦', 'nav_explore'], ['growth', '❀', 'nav_growth'],
    ['history', '☰', 'nav_history'], ['more', '⚙', 'nav_settings']
  ];
  function renderNav() {
    $('#tabbar').innerHTML = NAV.map(function (n) {
      return '<button data-view="' + n[0] + '" class="' + (state.view === n[0] ? 'on' : '') + '"><span class="ic">' + n[1] + '</span>' + esc(t(n[2])) + '</button>';
    }).join('');
    document.querySelectorAll('#tabbar button').forEach(function (b) {
      b.addEventListener('click', function () { go(b.dataset.view); });
    });
    document.querySelectorAll('.lang-switch button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.lang === state.lang);
    });
    $('#app-title').textContent = t('appTitle');
    $('#app-subtitle').textContent = t('subtitle');
    document.documentElement.lang = state.lang === 'en' ? 'en' : (state.lang === 'tw' ? 'zh-TW' : 'zh-CN');
  }
  function go(view) {
    stopBreath();
    state.view = view;
    try { history.replaceState(null, '', '#' + view); } catch (e) {}
    render();
    window.scrollTo(0, 0);
  }
  function render() {
    renderNav();
    var v = $('#view');
    var fn = VIEWS[state.view] || VIEWS.today;
    v.innerHTML = fn();
    if (BIND[state.view]) BIND[state.view]();
  }

  /* ---------- shared bits ---------- */
  function dailyQuote() {
    var all = [];
    AFF.themes.forEach(function (th) { th.items.forEach(function (it) { all.push(it); }); });
    if (!all.length) return '';
    var dayNum = Math.floor(Date.now() / 86400000);
    return L(all[dayNum % all.length]);
  }
  function recommendedExercise() {
    var today = state.records.filter(function (r) { return r.date === todayKey(); });
    var prim = today.length ? A.primaryEmotion(today[today.length - 1]) : null;
    var basic = prim ? resolveBasic(prim.id) : null;
    var map = { fear: 'longer-exhale', anger: 'box-breathing', sadness: 'body-scan', disgust: 'five-senses-grounding', joy: 'gratitude-awareness', trust: 'natural-breath', surprise: 'natural-breath', anticipation: 'rhythmic-breathing' };
    var id = map[basic] || 'natural-breath';
    return EX.exercises.find(function (e) { return e.id === id; }) || EX.exercises[0];
  }
  function recordSummary(r) {
    var prim = A.primaryEmotion(r);
    var names = (r.emotions || []).map(function (e) { return emoName(e.id) + '·' + e.intensity; }).join('、');
    return '<div class="list-item"><div><strong>' + esc(r.date) + ' ' + esc(r.time || '') + '</strong> ' +
      (prim ? '<span class="chip" style="margin:0"><span class="dot" style="background:' + emoColor(prim.id) + '"></span>' + esc(emoName(prim.id)) + '</span>' : '') +
      '<div class="small muted">' + esc(names) + (r.diary ? ' — ' + esc(r.diary) : '') + '</div></div>' +
      '<div class="row"><button class="btn small" data-edit="' + r.id + '">' + esc(t('edit')) + '</button>' +
      '<button class="btn small danger" data-del="' + r.id + '">' + esc(t('delete')) + '</button></div></div>';
  }
  function bindRecordActions(root) {
    (root || document).querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () { startEdit(b.dataset.edit); });
    });
    (root || document).querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm(t('confirm_delete'))) return;
        S.store.remove('records', b.dataset.del).then(function () {
          state.records = state.records.filter(function (r) { return r.id !== b.dataset.del; });
          render(); toast(t('save_success'));
        });
      });
    });
  }
  function trendSVG(series, color, height) {
    height = height || 120;
    var w = 640, pad = 26;
    var pts = series.map(function (s, i) {
      var x = pad + (w - pad * 2) * (series.length === 1 ? 0.5 : i / (series.length - 1));
      var y = s.value == null ? null : height - 14 - (s.value / 10) * (height - 34);
      return { x: x, y: y, s: s };
    });
    var path = '', started = false;
    pts.forEach(function (p) {
      if (p.y == null) { started = false; return; }
      path += (started ? ' L' : ' M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
      started = true;
    });
    var dots = pts.filter(function (p) { return p.y != null; }).map(function (p) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="3.4" fill="' + color + '"><title>' + p.s.date + ': ' + p.s.value + '</title></circle>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + height + '" style="width:100%;height:auto" role="img">' +
      '<line x1="' + pad + '" y1="' + (height - 14) + '" x2="' + (w - pad) + '" y2="' + (height - 14) + '" stroke="rgba(255,255,255,.18)"/>' +
      (path ? '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round"/>' : '') + dots + '</svg>';
  }

  var VIEWS = {}, BIND = {};

  /* 今日工作台 */
  VIEWS.today = function () {
    var tk = todayKey();
    var today = state.records.filter(function (r) { return r.date === tk; });
    var streak = A.streakDays(state.records, tk);
    var last = state.records.slice().sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); })[0];
    var prim = today.length ? A.primaryEmotion(today[today.length - 1]) : null;
    var series = A.dailySeries(state.records, 7, tk, function (r) {
      var p = A.primaryEmotion(r); return p ? p.intensity : null;
    });
    var rec = recommendedExercise();
    return '<section class="card hero"><div class="quote">「' + esc(dailyQuote()) + '」</div>' +
      '<div class="small muted">' + esc(t('affirmation_daily')) + '</div>' +
      '<div style="margin-top:18px"><button class="btn primary big" id="quick-record">✿ ' + esc(t('quick_record')) + '</button></div></section>' +
      '<div class="grid c3">' +
      '<div class="card stat"><div class="num">' + (today.length ? '✓' : '—') + '</div><div class="lab">' + esc(today.length ? t('today_recorded') : t('today_no_record')) + '</div></div>' +
      '<div class="card stat"><div class="num">' + streak + '</div><div class="lab">' + esc(t('streak_days')) + '</div></div>' +
      '<div class="card stat"><div class="num">' + state.records.length + '</div><div class="lab">' + esc(t('records_count')) + '</div></div></div>' +
      (prim ? '<section class="card"><h3>' + esc(t('primary_emotion')) + '</h3><div class="row"><span class="chip on"><span class="dot" style="background:' + emoColor(prim.id) + '"></span>' + esc(emoName(prim.id)) + ' · ' + prim.intensity + '/10</span></div></section>' : '') +
      '<section class="card"><h3>' + esc(t('last7days')) + '</h3>' + trendSVG(series, '#e8c987') +
      '<div class="small muted">' + esc(series[0].date) + ' → ' + esc(series[series.length - 1].date) + '</div></section>' +
      (rec ? '<section class="card"><h3>' + esc(t('recommended_practice')) + '</h3><p><strong>' + esc(nameOf(rec)) + '</strong> · ' + rec.minutes + ' ' + esc(t('minutes')) + '</p><p class="muted small">' + esc(L(rec.purpose)) + '</p><button class="btn primary" id="go-practice">' + esc(t('start')) + '</button></section>' : '') +
      (last ? '<section class="card"><h3>' + esc(t('last_record')) + '</h3>' + recordSummary(last) + '</section>' : '');
  };
  BIND.today = function () {
    var q = $('#quick-record'); if (q) q.addEventListener('click', function () { startDraft(); go('record'); });
    var g = $('#go-practice'); if (g) g.addEventListener('click', function () { go('breath'); });
    bindRecordActions();
  };

  /* 记录页：轮盘 + 身体 + 日记 */
  function startDraft() {
    state.draft = {
      id: null, date: todayKey(), time: nowTime(), emotions: [], body: [],
      event: '', thoughts: '', needs: '', action: '', outcome: '', diary: '',
      factors: [], sleepHours: '', sleepQuality: 7, energy: 6, stress: 5, durationMin: ''
    };
    state.wheelFocus = null; state.bodyRegion = null;
  }
  function startEdit(id) {
    var r = state.records.find(function (x) { return x.id === id; });
    if (!r) return;
    state.draft = {
      id: r.id, date: r.date, time: r.time || '', emotions: JSON.parse(JSON.stringify(r.emotions || [])),
      body: JSON.parse(JSON.stringify(r.body || [])), event: r.event || '', thoughts: r.thoughts || '',
      needs: r.needs || '', action: r.action || '', outcome: r.outcome || '', diary: r.diary || '',
      factors: (r.factors || []).slice(),
      sleepHours: r.sleep && r.sleep.hours != null ? r.sleep.hours : '',
      sleepQuality: r.sleep && r.sleep.quality != null ? r.sleep.quality : 7,
      energy: r.energy != null ? r.energy : 6, stress: r.stress != null ? r.stress : 5,
      durationMin: r.durationMin != null ? r.durationMin : '',
      createdAt: r.createdAt, moonPhase: r.moonPhase || '', solarTerm: r.solarTerm || '', dream: r.dream || ''
    };
    state.wheelFocus = null; state.bodyRegion = null;
    go('record');
  }
  function draftSelected(id) { return state.draft.emotions.find(function (e) { return e.id === id; }); }
  function toggleEmotion(id) {
    var d = state.draft;
    var i = d.emotions.findIndex(function (e) { return e.id === id; });
    if (i >= 0) {
      var wasPrimary = d.emotions[i].primary;
      d.emotions.splice(i, 1);
      if (wasPrimary && d.emotions.length) d.emotions[0].primary = true;
    } else {
      d.emotions.push({ id: id, intensity: 5, primary: d.emotions.length === 0 });
    }
  }

  function sectorPath(cx, cy, r0, r1, a0, a1) {
    function pt(r, a) { return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); }
    var large = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M' + pt(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 ' + large + ' 1 ' + pt(r1, a1) +
      ' L' + pt(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 ' + large + ' 0 ' + pt(r0, a0) + ' Z';
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.round(((n >> 16) & 255) * f));
    var g = Math.min(255, Math.round(((n >> 8) & 255) * f));
    var b = Math.min(255, Math.round((n & 255) * f));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function wheelSVG() {
    var cx = 280, cy = 280, parts = [];
    var focus = state.wheelFocus;
    EMO.basics.forEach(function (b, bi) {
      var a0 = (bi / 8) * Math.PI * 2 - Math.PI / 2, a1 = ((bi + 1) / 8) * Math.PI * 2 - Math.PI / 2;
      var dim = focus && focus !== b.id;
      parts.push('<path class="sector' + (dim ? ' dim' : '') + (draftSelected(b.id) ? ' sel' : '') + '" data-emo="' + b.id + '" data-basic="' + b.id + '" fill="' + b.color + '" d="' + sectorPath(cx, cy, 58, 118, a0 + 0.012, a1 - 0.012) + '"><title>' + esc(nameOf(b)) + '</title></path>');
      var am = (a0 + a1) / 2;
      parts.push('<text class="wheel-label" font-size="17" x="' + (cx + 88 * Math.cos(am)) + '" y="' + (cy + 88 * Math.sin(am)) + '">' + esc(nameOf(b)) + '</text>');
      (b.mids || []).forEach(function (m, mi) {
        var m0 = a0 + (mi / 3) * (a1 - a0), m1 = a0 + ((mi + 1) / 3) * (a1 - a0);
        parts.push('<path class="sector' + (dim ? ' dim' : '') + (draftSelected(m.id) ? ' sel' : '') + '" data-emo="' + m.id + '" data-basic="' + b.id + '" fill="' + shade(b.color, 1.14) + '" d="' + sectorPath(cx, cy, 122, 184, m0 + 0.008, m1 - 0.008) + '"><title>' + esc(nameOf(m)) + '</title></path>');
        var mm = (m0 + m1) / 2;
        parts.push('<text class="wheel-label" font-size="13.5" x="' + (cx + 153 * Math.cos(mm)) + '" y="' + (cy + 153 * Math.sin(mm)) + '">' + esc(nameOf(m)) + '</text>');
        (m.leaves || []).forEach(function (lf, li) {
          var l0 = m0 + (li / 4) * (m1 - m0), l1 = m0 + ((li + 1) / 4) * (m1 - m0);
          parts.push('<path class="sector' + (dim ? ' dim' : '') + (draftSelected(lf.id) ? ' sel' : '') + '" data-emo="' + lf.id + '" data-basic="' + b.id + '" fill="' + shade(b.color, 1.3) + '" d="' + sectorPath(cx, cy, 188, 252, l0 + 0.006, l1 - 0.006) + '"><title>' + esc(nameOf(lf)) + '</title></path>');
          if (!dim) {
            var lm = (l0 + l1) / 2;
            var lx = cx + 220 * Math.cos(lm), ly = cy + 220 * Math.sin(lm);
            var rot = lm * 180 / Math.PI + 90;
            if (rot > 90 && rot < 270) rot += 180;
            parts.push('<text class="wheel-label" font-size="11.5" transform="rotate(' + rot.toFixed(1) + ' ' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ')" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '">' + esc(nameOf(lf)) + '</text>');
          }
        });
      });
    });
    parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="52" fill="rgba(11,16,38,.92)" stroke="rgba(243,217,164,.5)"/>');
    parts.push('<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" fill="#e8c987" font-size="15" font-weight="700">Emotion</text>');
    parts.push('<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" fill="#e8c987" font-size="15" font-weight="700">Compass</text>');
    return '<svg viewBox="0 0 560 560" role="group" aria-label="emotion wheel">' + parts.join('') + '</svg>';
  }

  function bodySVG() {
    var side = state.bodySide;
    var regions = BODY.regions.filter(function (r) { return r.side === side || r.side === 'both'; });
    var heat = {};
    A.bodyHeatmap(state.records).forEach(function (h) { heat[h.region] = h.count; });
    var maxHeat = Math.max(1, Math.max.apply(null, Object.values(heat).concat([0])));
    var dots = regions.map(function (r) {
      var on = state.draft.body.some(function (b) { return b.region === r.id; });
      var h = heat[r.id] ? (0.35 + 0.6 * heat[r.id] / maxHeat) : 0;
      var fill = on ? '' : (h ? 'fill:rgba(255,150,110,' + h.toFixed(2) + ')' : '');
      return '<circle class="region-dot' + (on ? ' on' : '') + '" data-region="' + r.id + '" cx="' + (r.x * 3) + '" cy="' + (r.y * 5.6) + '" r="13" style="' + fill + '"><title>' + esc(nameOf(r)) + '</title></circle>';
    }).join('');
    var silhouette = side === 'front'
      ? '<ellipse cx="150" cy="42" rx="34" ry="40"/><path d="M118 92 Q150 78 182 92 L196 150 L188 300 L172 300 L166 190 L160 330 L176 520 L146 520 L150 360 L154 520 L124 520 L140 330 L134 190 L128 300 L112 300 L104 150 Z"/>'
      : '<ellipse cx="150" cy="42" rx="34" ry="40"/><path d="M118 92 Q150 78 182 92 L198 150 L190 300 L174 300 L167 195 L161 330 L177 520 L147 520 L150 362 L153 520 L123 520 L139 330 L133 195 L126 300 L110 300 L102 150 Z"/>';
    return '<svg viewBox="0 0 300 560" role="group" aria-label="body map"><g fill="rgba(139,127,212,.20)" stroke="rgba(243,217,164,.45)" stroke-width="1.6">' + silhouette + '</g>' + dots + '</svg>';
  }

  VIEWS.record = function () {
    if (!state.draft) startDraft();
    var d = state.draft;
    var selHtml = d.emotions.length ? d.emotions.map(function (e) {
      return '<div class="sel-item"><span class="dot" style="width:11px;height:11px;border-radius:50%;background:' + emoColor(e.id) + '"></span>' +
        '<strong>' + esc(emoName(e.id)) + '</strong>' +
        '<input type="range" min="1" max="10" value="' + e.intensity + '" data-intensity="' + e.id + '" aria-label="intensity">' +
        '<span>' + e.intensity + '</span>' +
        '<button class="btn small' + (e.primary ? ' primary' : '') + '" data-primary="' + e.id + '">' + esc(t('primary_emotion')) + '</button>' +
        '<button class="btn small" data-remove-emo="' + e.id + '">✕</button></div>';
    }).join('') : '<p class="muted small">' + esc(t('no_data')) + '</p>';
    var regionPanel = '';
    if (state.bodyRegion) {
      var reg = BODY.regions.find(function (r) { return r.id === state.bodyRegion; });
      var entry = d.body.find(function (b) { return b.region === state.bodyRegion; });
      regionPanel = '<div class="card" style="margin-top:14px"><h3>' + esc(reg ? nameOf(reg) : '') + ' · ' + esc(t('sensation')) + '</h3><div>' +
        BODY.sensations.map(function (s) {
          var on = entry && entry.sensations.indexOf(s.id) >= 0;
          return '<button class="chip' + (on ? ' on' : '') + '" data-sensation="' + s.id + '">' + esc(nameOf(s)) + '</button>';
        }).join('') + '</div>' +
        (entry ? '<label class="f">' + esc(t('intensity')) + ' <span id="body-int-val">' + entry.intensity + '</span></label><input type="range" min="1" max="10" value="' + entry.intensity + '" id="body-intensity">' : '') +
        '</div>';
    }
    var factorChips = FACTORS.map(function (f) {
      return '<button class="chip' + (d.factors.indexOf(f) >= 0 ? ' on' : '') + '" data-factor="' + f + '">' + esc(t('factor_' + f)) + '</button>';
    }).join('');
    return '<h2 class="page">' + esc(t('record_title')) + '</h2><p class="sub">' + esc(t('intensity_hint')) + '</p>' +
      '<section class="card"><h3>' + esc(t('nav_wheel')) + '</h3>' +
      '<div class="row"><input type="search" id="emo-search" placeholder="' + esc(t('search_emotion')) + '" style="flex:1;min-width:180px">' +
      '<input type="text" id="custom-label" placeholder="' + esc(t('custom_label')) + '" style="flex:1;min-width:140px">' +
      '<button class="btn" id="add-custom">' + esc(t('add_custom')) + '</button></div>' +
      '<div id="search-results" style="margin-top:10px"></div>' +
      '<div class="wheel-wrap">' + wheelSVG() + '</div>' +
      '<div class="row"><button class="btn small" id="wheel-reset">' + esc(t('back')) + '</button><span class="small muted">' + esc(t('intensity_1_2')) + ' · ' + esc(t('intensity_9_10')) + '</span></div>' +
      '<div class="sel-list">' + selHtml + '</div><div id="emo-desc"></div></section>' +
      '<section class="card"><h3>' + esc(t('body_title')) + '</h3>' +
      '<div class="row"><button class="btn small' + (state.bodySide === 'front' ? ' primary' : '') + '" data-side="front">' + esc(t('front')) + '</button>' +
      '<button class="btn small' + (state.bodySide === 'back' ? ' primary' : '') + '" data-side="back">' + esc(t('back_side')) + '</button></div>' +
      '<div class="body-wrap"><div class="body-fig">' + bodySVG() + '</div></div>' + regionPanel + '</section>' +
      '<section class="card"><h3>' + esc(t('diary_title')) + '</h3>' +
      '<div class="grid c3"><div><label class="f">' + esc(t('date') || 'Date') + '</label><input type="date" id="f-date" value="' + d.date + '"></div>' +
      '<div><label class="f">' + esc(t('time') || 'Time') + '</label><input type="time" id="f-time" value="' + esc(d.time) + '"></div>' +
      '<div><label class="f">' + esc(t('duration_min')) + '</label><input type="number" id="f-duration" min="0" value="' + esc(d.durationMin) + '"></div></div>' +
      '<label class="f">' + esc(t('event')) + '</label><textarea id="f-event">' + esc(d.event) + '</textarea>' +
      '<label class="f">' + esc(t('thoughts')) + '</label><textarea id="f-thoughts">' + esc(d.thoughts) + '</textarea>' +
      '<div class="grid c2"><div><label class="f">' + esc(t('needs')) + '</label><textarea id="f-needs">' + esc(d.needs) + '</textarea></div>' +
      '<div><label class="f">' + esc(t('action')) + '</label><textarea id="f-action">' + esc(d.action) + '</textarea></div></div>' +
      '<label class="f">' + esc(t('outcome')) + '</label><textarea id="f-outcome">' + esc(d.outcome) + '</textarea>' +
      '<label class="f">' + esc(t('one_line')) + '</label><div class="row"><input type="text" id="f-diary" value="' + esc(d.diary) + '" style="flex:1;min-width:200px">' +
      '<button class="btn" id="voice-btn" type="button">🎙</button></div><div class="small muted" id="voice-note"></div>' +
      '<label class="f">' + esc(t('factors')) + '</label><div>' + factorChips + '</div>' +
      '<div class="grid c2"><div><label class="f">' + esc(t('sleep')) + ' (h)</label><input type="number" id="f-sleep-hours" min="0" max="24" step="0.5" value="' + esc(d.sleepHours) + '"></div>' +
      '<div><label class="f">' + esc(t('sleep_quality')) + ' <span id="sq-val">' + d.sleepQuality + '</span></label><input type="range" id="f-sleep-quality" min="1" max="10" value="' + d.sleepQuality + '"></div>' +
      '<div><label class="f">' + esc(t('energy')) + ' <span id="en-val">' + d.energy + '</span></label><input type="range" id="f-energy" min="1" max="10" value="' + d.energy + '"></div>' +
      '<div><label class="f">' + esc(t('stress')) + ' <span id="st-val">' + d.stress + '</span></label><input type="range" id="f-stress" min="1" max="10" value="' + d.stress + '"></div></div>' +
      '<div style="margin-top:20px" class="row"><button class="btn primary big" id="save-record">' + esc(t('save')) + '</button>' +
      '<button class="btn" id="cancel-record">' + esc(t('cancel')) + '</button></div></section>';
  };

  function collectDraftForm() {
    var d = state.draft;
    var g = function (id) { var el = $(id); return el ? el.value : ''; };
    d.date = g('#f-date') || d.date; d.time = g('#f-time');
    d.durationMin = g('#f-duration') === '' ? '' : Number(g('#f-duration'));
    d.event = g('#f-event'); d.thoughts = g('#f-thoughts'); d.needs = g('#f-needs');
    d.action = g('#f-action'); d.outcome = g('#f-outcome'); d.diary = g('#f-diary');
    d.sleepHours = g('#f-sleep-hours') === '' ? '' : Number(g('#f-sleep-hours'));
    d.sleepQuality = Number(g('#f-sleep-quality') || 7);
    d.energy = Number(g('#f-energy') || 6); d.stress = Number(g('#f-stress') || 5);
  }
  function rerenderKeepForm() { collectDraftForm(); render(); }

  BIND.record = function () {
    document.querySelectorAll('.sector').forEach(function (p) {
      p.addEventListener('click', function () {
        collectDraftForm();
        state.wheelFocus = p.dataset.basic;
        toggleEmotion(p.dataset.emo);
        render();
        var e = emoIndex[p.dataset.emo];
        if (e && e.node.desc) {
          var box = $('#emo-desc');
          if (box) box.innerHTML = '<div class="notice"><strong>' + esc(nameOf(e.node)) + '</strong> — ' + esc(L(e.node.desc)) + '</div>';
        }
      });
    });
    var wr = $('#wheel-reset');
    if (wr) wr.addEventListener('click', function () { collectDraftForm(); state.wheelFocus = null; render(); });
    document.querySelectorAll('[data-intensity]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var e = draftSelected(inp.dataset.intensity);
        if (e) { e.intensity = Number(inp.value); inp.nextElementSibling.textContent = inp.value; }
      });
    });
    document.querySelectorAll('[data-primary]').forEach(function (b) {
      b.addEventListener('click', function () {
        collectDraftForm();
        state.draft.emotions.forEach(function (e) { e.primary = e.id === b.dataset.primary; });
        render();
      });
    });
    document.querySelectorAll('[data-remove-emo]').forEach(function (b) {
      b.addEventListener('click', function () { collectDraftForm(); toggleEmotion(b.dataset.removeEmo); render(); });
    });
    var search = $('#emo-search');
    if (search) search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      var box = $('#search-results');
      if (!q) { box.innerHTML = ''; return; }
      var hits = Object.values(emoIndex).filter(function (e) {
        var n = e.node;
        return [n.zh, n.tw, n.en].join(' ').toLowerCase().indexOf(q) >= 0;
      }).slice(0, 24);
      box.innerHTML = hits.map(function (e) {
        return '<button class="chip" data-search-emo="' + e.node.id + '"><span class="dot" style="background:' + emoColor(e.node.id) + '"></span>' + esc(nameOf(e.node)) + '</button>';
      }).join('') || '<span class="muted small">' + esc(t('no_data')) + '</span>';
      box.querySelectorAll('[data-search-emo]').forEach(function (b) {
        b.addEventListener('click', function () { collectDraftForm(); toggleEmotion(b.dataset.searchEmo); render(); });
      });
    });
    var addCustom = $('#add-custom');
    if (addCustom) addCustom.addEventListener('click', function () {
      var label = $('#custom-label').value.trim();
      if (!label) return;
      collectDraftForm();
      var id = 'custom_' + S.uid();
      var word = { id: id, label: label, createdAt: new Date().toISOString() };
      state.customWords.push(word);
      S.store.put('customWords', word);
      toggleEmotion(id);
      render();
    });
    document.querySelectorAll('[data-side]').forEach(function (b) {
      b.addEventListener('click', function () { collectDraftForm(); state.bodySide = b.dataset.side; render(); });
    });
    document.querySelectorAll('.region-dot').forEach(function (c) {
      c.addEventListener('click', function () { collectDraftForm(); state.bodyRegion = c.dataset.region; render(); });
    });
    document.querySelectorAll('[data-sensation]').forEach(function (b) {
      b.addEventListener('click', function () {
        collectDraftForm();
        var d = state.draft, region = state.bodyRegion;
        var entry = d.body.find(function (x) { return x.region === region; });
        if (!entry) { entry = { region: region, sensations: [], intensity: 5, note: '' }; d.body.push(entry); }
        var i = entry.sensations.indexOf(b.dataset.sensation);
        if (i >= 0) entry.sensations.splice(i, 1); else entry.sensations.push(b.dataset.sensation);
        if (!entry.sensations.length) d.body = d.body.filter(function (x) { return x.region !== region; });
        render();
      });
    });
    var bi = $('#body-intensity');
    if (bi) bi.addEventListener('input', function () {
      var entry = state.draft.body.find(function (x) { return x.region === state.bodyRegion; });
      if (entry) { entry.intensity = Number(bi.value); $('#body-int-val').textContent = bi.value; }
    });
    document.querySelectorAll('[data-factor]').forEach(function (b) {
      b.addEventListener('click', function () {
        collectDraftForm();
        var f = b.dataset.factor, i = state.draft.factors.indexOf(f);
        if (i >= 0) state.draft.factors.splice(i, 1); else state.draft.factors.push(f);
        render();
      });
    });
    [['#f-sleep-quality', '#sq-val'], ['#f-energy', '#en-val'], ['#f-stress', '#st-val']].forEach(function (pair) {
      var inp = $(pair[0]);
      if (inp) inp.addEventListener('input', function () { $(pair[1]).textContent = inp.value; });
    });
    var voice = $('#voice-btn');
    if (voice) voice.addEventListener('click', function () {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      var note = $('#voice-note');
      if (!SR) { note.textContent = t('voice_unsupported') || 'Speech recognition is not supported in this browser; please type instead.'; return; }
      var rec = new SR();
      rec.lang = state.lang === 'en' ? 'en-US' : (state.lang === 'tw' ? 'zh-TW' : 'zh-CN');
      rec.interimResults = false;
      note.textContent = '🎙 …';
      rec.onresult = function (ev) {
        var text = ev.results[0][0].transcript;
        var input = $('#f-diary');
        input.value = (input.value ? input.value + ' ' : '') + text;
        note.textContent = '';
      };
      rec.onerror = function () { note.textContent = t('voice_unsupported') || 'Voice input unavailable; please type instead.'; };
      rec.start();
    });
    $('#cancel-record').addEventListener('click', function () { state.draft = null; go('today'); });
    $('#save-record').addEventListener('click', function () {
      collectDraftForm();
      var d = state.draft;
      if (!d.emotions.length) { toast(t('primary_emotion') + ' ?'); return; }
      var record = S.normalizeRecord({
        id: d.id || undefined, date: d.date, time: d.time, emotions: d.emotions, body: d.body,
        event: d.event, thoughts: d.thoughts, needs: d.needs, action: d.action, outcome: d.outcome,
        diary: d.diary, factors: d.factors,
        sleep: d.sleepHours === '' ? null : { hours: d.sleepHours, quality: d.sleepQuality },
        energy: d.energy, stress: d.stress,
        durationMin: d.durationMin === '' ? null : d.durationMin,
        createdAt: d.createdAt, moonPhase: d.moonPhase || '', solarTerm: d.solarTerm || '', dream: d.dream || ''
      });
      var check = S.validateRecord(record);
      if (!check.ok) { toast(check.errors.join('; ')); return; }
      S.store.put('records', record).then(function () {
        var i = state.records.findIndex(function (r) { return r.id === record.id; });
        if (i >= 0) state.records[i] = record; else state.records.push(record);
        state.draft = null;
        toast(t('save_success'));
        showAfterRecord(record);
      });
    });
  };
  function showAfterRecord(record) {
    var prim = A.primaryEmotion(record);
    var basic = prim ? resolveBasic(prim.id) : null;
    var basicNode = EMO.basics.find(function (b) { return b.id === basic; });
    var rec = recommendedExercise();
    var crisis = record.emotions.some(function (e) { return resolveBasic(e.id) === 'sadness' && e.intensity >= 9; });
    modal('<h3 style="color:var(--gold);margin-top:0">' + esc(t('save_success')) + '</h3>' +
      (basicNode ? '<p><strong>' + esc(nameOf(basicNode)) + '</strong> — ' + esc(L(basicNode.desc)) + '</p>' +
        '<div class="notice">' + esc(L(basicNode.questions)) + '</div>' +
        '<p class="small muted">' + esc(L(basicNode.practice)) + '</p>' : '') +
      (crisis ? '<div class="notice crisis">' + esc(t('crisis_hint')) + '</div>' : '') +
      '<p>「' + esc(dailyQuote()) + '」</p>' +
      '<div class="row"><button class="btn primary" id="after-practice">' + esc(t('recommended_practice')) + (rec ? '：' + esc(nameOf(rec)) : '') + '</button>' +
      '<button class="btn" id="after-home">' + esc(t('nav_today')) + '</button></div>');
    $('#after-practice').addEventListener('click', function () { closeModal(); go('breath'); });
    $('#after-home').addEventListener('click', function () { closeModal(); go('today'); });
  }

  /* 规律实验室 */
  function calendarHTML() {
    var cursor = state.calCursor || todayKey().slice(0, 7);
    var y = Number(cursor.slice(0, 4)), m = Number(cursor.slice(5, 7));
    var first = new Date(y, m - 1, 1);
    var startDow = (first.getDay() + 6) % 7; // Monday first
    var daysInMonth = new Date(y, m, 0).getDate();
    var byDay = {};
    state.records.forEach(function (r) { (byDay[r.date] = byDay[r.date] || []).push(r); });
    var dows = state.lang === 'en' ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['一', '二', '三', '四', '五', '六', '日'];
    var cells = dows.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < startDow; i++) cells += '<div class="day empty"></div>';
    for (var day = 1; day <= daysInMonth; day++) {
      var key = y + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      var recs = byDay[key] || [];
      var prim = recs.length ? A.primaryEmotion(recs[recs.length - 1]) : null;
      cells += '<button class="day' + (key === todayKey() ? ' today' : '') + '" data-cal-day="' + key + '">' +
        '<span>' + day + '</span>' +
        (prim ? '<span class="cdot" style="background:' + emoColor(prim.id) + '" title="' + esc(emoName(prim.id)) + '"></span>' : '<span class="cdot"></span>') +
        (recs.length > 1 ? '<span class="small muted">×' + recs.length + '</span>' : '') + '</button>';
    }
    return '<div class="row between"><button class="btn small" id="cal-prev">‹</button><strong>' + cursor + '</strong>' +
      '<button class="btn small" id="cal-next">›</button></div><div class="cal" style="margin-top:12px">' + cells + '</div>' +
      '<div id="cal-detail" style="margin-top:14px"></div>';
  }
  function distributionHTML() {
    var dist = A.emotionDistribution(state.records, resolveBasic);
    if (!dist.length) return '<p class="muted">' + esc(t('no_data')) + '</p>';
    var max = dist[0].count;
    var bars = dist.map(function (d) {
      var node = EMO.basics.find(function (b) { return b.id === d.basicId; });
      return '<div class="bar-row"><span>' + esc(node ? nameOf(node) : emoName(d.basicId)) + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + Math.round(d.count / max * 100) + '%;background:' + emoColor(d.basicId) + '"></div></div>' +
        '<span class="small muted">' + d.count + ' · ' + d.percent + '% · Ø' + d.avgIntensity + '</span></div>';
    }).join('');
    var composites = A.compositeFrequency(state.records).slice(0, 10).map(function (c) {
      var ids = c.pair.split('+');
      return '<span class="chip">' + esc(emoName(ids[0])) + ' + ' + esc(emoName(ids[1])) + ' ×' + c.count + '</span>';
    }).join('');
    var factors = A.factorFrequency(state.records).slice(0, 12).map(function (f) {
      return '<span class="chip">' + esc(t('factor_' + f.factor)) + ' ×' + f.count + ' (' + f.percent + '%)</span>';
    }).join('');
    var body = A.bodyHeatmap(state.records).slice(0, 12).map(function (h) {
      var reg = BODY.regions.find(function (r) { return r.id === h.region; });
      return '<span class="chip">' + esc(reg ? nameOf(reg) : h.region) + ' ×' + h.count + ' · Ø' + h.avgIntensity + '</span>';
    }).join('');
    return bars +
      (composites ? '<h3 style="margin-top:20px">' + esc(t('composite_emotions') || 'Composite emotions') + '</h3><div>' + composites + '</div>' : '') +
      (factors ? '<h3 style="margin-top:20px">' + esc(t('factors')) + '</h3><div>' + factors + '</div>' : '') +
      (body ? '<h3 style="margin-top:20px">' + esc(t('body_title')) + '</h3><div>' + body + '</div>' : '');
  }
  function trendHTML() {
    var days = state.trendDays, tk = todayKey();
    var mk = function (label, pick, color) {
      var series = A.dailySeries(state.records, days, tk, pick);
      return '<h3 style="margin-top:18px">' + esc(label) + '</h3>' + trendSVG(series, color);
    };
    return '<div class="row">' + [7, 30, 90, 365].map(function (n) {
      return '<button class="btn small' + (days === n ? ' primary' : '') + '" data-trend="' + n + '">' + n + ' ' + esc(t('days')) + '</button>';
    }).join('') + '</div>' +
      mk(t('intensity'), function (r) { var p = A.primaryEmotion(r); return p ? p.intensity : null; }, '#e8c987') +
      mk(t('energy'), function (r) { return r.energy; }, '#9fd8a8') +
      mk(t('stress'), function (r) { return r.stress; }, '#f2a0a0') +
      mk(t('sleep') + ' (h)', function (r) { return r.sleep ? r.sleep.hours : null; }, '#8fb7e8');
  }
  function observationText(cmp, labelA, labelB, emotionName) {
    if (cmp.level === 'insufficient') {
      return '<div class="notice">' + esc(labelA) + ' / ' + esc(labelB) + ' — ' + esc(t('insufficient_data')) +
        ' (' + esc(t('sample_size')) + ': ' + cmp.nA + ' / ' + cmp.nB + ')</div>';
    }
    return '<div class="notice"><strong>' + esc(emotionName) + '</strong> · ' +
      esc(labelA) + ': ' + cmp.rateA + '% (n=' + cmp.nA + ') · ' + esc(labelB) + ': ' + cmp.rateB + '% (n=' + cmp.nB + ')' +
      (cmp.level === 'preliminary' ? ' · ' + esc(t('preliminary')) : '') +
      '<div class="small muted">' + esc(t('not_causal')) + '</div></div>';
  }
  function correlationHTML() {
    var out = '';
    ['fear', 'anger', 'sadness', 'joy'].forEach(function (basic) {
      var cmp = A.sleepEmotionObservation(state.records, basic, resolveBasic);
      var node = EMO.basics.find(function (b) { return b.id === basic; });
      out += observationText(cmp, t('sleep') + ' <6h', t('sleep') + ' ≥6h', node ? nameOf(node) : basic);
    });
    [['exercise', 'joy'], ['work', 'anger'], ['alone', 'sadness'], ['social', 'joy'], ['weather', 'sadness']].forEach(function (pair) {
      var cmp = A.factorEmotionObservation(state.records, pair[0], pair[1], resolveBasic);
      var node = EMO.basics.find(function (b) { return b.id === pair[1]; });
      out += observationText(cmp, t('factor_' + pair[0]), '—', node ? nameOf(node) : pair[1]);
    });
    var sleepHours = state.records.map(function (r) { return r.sleep ? r.sleep.hours : null; });
    var energies = state.records.map(function (r) { return r.energy; });
    var stresses = state.records.map(function (r) { return r.stress; });
    var p1 = A.pearson(sleepHours, energies), s1 = A.spearman(sleepHours, stresses);
    out += '<div class="card" style="margin-top:14px"><h3>Pearson / Spearman</h3>' +
      '<p class="small">' + esc(t('sleep')) + ' ↔ ' + esc(t('energy')) + ': r=' + (p1.r == null ? '—' : p1.r) + ' (n=' + p1.n + ', missing=' + p1.missing + ')<br>' +
      esc(t('sleep')) + ' ↔ ' + esc(t('stress')) + ': ρ=' + (s1.r == null ? '—' : s1.r) + ' (n=' + s1.n + ', missing=' + s1.missing + ')</p>' +
      '<p class="small muted">' + esc(t('not_causal')) + '</p></div>';
    return out;
  }
  function reportHTML() {
    var days = state.reportDays;
    var rep = A.periodReport(state.records, days, todayKey(), resolveBasic);
    var head = '<div class="row">' + [7, 30, 90, 365].map(function (n) {
      return '<button class="btn small' + (days === n ? ' primary' : '') + '" data-report="' + n + '">' + n + ' ' + esc(t('days')) + '</button>';
    }).join('') + '</div>';
    if (!rep.sufficient) {
      return head + '<div class="notice">' + esc(t('insufficient_data')) + ' (' + rep.recordCount + ')</div>';
    }
    var top = rep.distribution[0];
    var topNode = top ? EMO.basics.find(function (b) { return b.id === top.basicId; }) : null;
    return head + '<p>' + esc(rep.from) + ' → ' + esc(rep.to) + ' · ' + rep.recordCount + ' ' + esc(t('records_count')) +
      ' · ' + rep.activeDays + ' ' + esc(t('days')) + '</p>' +
      (topNode ? '<p>' + esc(t('primary_emotion')) + ': <strong>' + esc(nameOf(topNode)) + '</strong> (' + top.percent + '%)</p>' : '') +
      '<div class="grid c3">' +
      '<div class="card stat"><div class="num">' + (rep.avgEnergy == null ? '—' : rep.avgEnergy.toFixed(1)) + '</div><div class="lab">' + esc(t('energy')) + '</div></div>' +
      '<div class="card stat"><div class="num">' + (rep.avgStress == null ? '—' : rep.avgStress.toFixed(1)) + '</div><div class="lab">' + esc(t('stress')) + '</div></div>' +
      '<div class="card stat"><div class="num">' + (rep.avgSleepHours == null ? '—' : rep.avgSleepHours.toFixed(1)) + 'h</div><div class="lab">' + esc(t('sleep')) + '</div></div></div>' +
      '<h3>' + esc(t('distribution')) + '</h3>' + distributionHTML();
  }
  VIEWS.lab = function () {
    var tabs = [['calendar', 'calendar'], ['distribution', 'distribution'], ['trend', 'trend'], ['correlation', 'correlation'], ['report', 'report']];
    var body = state.labTab === 'calendar' ? calendarHTML()
      : state.labTab === 'distribution' ? distributionHTML()
      : state.labTab === 'trend' ? trendHTML()
      : state.labTab === 'correlation' ? correlationHTML() : reportHTML();
    return '<h2 class="page">' + esc(t('lab_title')) + '</h2><p class="sub">' + esc(t('not_causal')) + '</p>' +
      '<div class="row" style="margin-bottom:14px">' + tabs.map(function (x) {
        return '<button class="btn small' + (state.labTab === x[0] ? ' primary' : '') + '" data-lab="' + x[0] + '">' + esc(t(x[1])) + '</button>';
      }).join('') + '</div><section class="card">' + body + '</section>';
  };
  BIND.lab = function () {
    document.querySelectorAll('[data-lab]').forEach(function (b) {
      b.addEventListener('click', function () { state.labTab = b.dataset.lab; render(); });
    });
    document.querySelectorAll('[data-trend]').forEach(function (b) {
      b.addEventListener('click', function () { state.trendDays = Number(b.dataset.trend); render(); });
    });
    document.querySelectorAll('[data-report]').forEach(function (b) {
      b.addEventListener('click', function () { state.reportDays = Number(b.dataset.report); render(); });
    });
    var shiftCal = function (delta) {
      var cursor = state.calCursor || todayKey().slice(0, 7);
      var y = Number(cursor.slice(0, 4)), m = Number(cursor.slice(5, 7)) + delta;
      if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
      state.calCursor = y + '-' + String(m).padStart(2, '0');
      render();
    };
    var prev = $('#cal-prev'), next = $('#cal-next');
    if (prev) prev.addEventListener('click', function () { shiftCal(-1); });
    if (next) next.addEventListener('click', function () { shiftCal(1); });
    document.querySelectorAll('[data-cal-day]').forEach(function (b) {
      b.addEventListener('click', function () {
        var recs = state.records.filter(function (r) { return r.date === b.dataset.calDay; });
        $('#cal-detail').innerHTML = '<h3>' + esc(b.dataset.calDay) + ' · ' + recs.length + '</h3>' +
          (recs.length ? recs.map(recordSummary).join('') : '<p class="muted small">' + esc(t('no_data')) + '</p>');
        bindRecordActions($('#cal-detail'));
      });
    });
  };

  /* 练习与肯定语 */
  function stopBreath() {
    if (state.breath && state.breath.timer) clearTimeout(state.breath.timer);
    state.breath = null;
  }
  VIEWS.breath = function () {
    var cards = EX.exercises.map(function (e) {
      return '<div class="card"><h3>' + esc(nameOf(e)) + '</h3>' +
        '<p class="small muted">' + esc(L(e.scene)) + ' · ' + e.minutes + ' ' + esc(t('minutes')) + '</p>' +
        '<p class="small">' + esc(L(e.purpose)) + '</p>' +
        '<button class="btn primary small" data-exercise="' + e.id + '">' + esc(t('start')) + '</button></div>';
    }).join('');
    var favIds = state.favorites.map(function (f) { return f.id; });
    var aff = AFF.themes.map(function (th) {
      return '<details><summary>' + esc(nameOf(th)) + '</summary>' + th.items.map(function (it, i) {
        var fid = th.id + '_' + i;
        return '<div class="list-item"><span>' + esc(L(it)) + '</span>' +
          '<button class="btn small" data-fav="' + fid + '">' + (favIds.indexOf(fid) >= 0 ? '★' : '☆') + '</button></div>';
      }).join('') + '</details>';
    }).join('');
    return '<h2 class="page">' + esc(t('breathing_title')) + '</h2><p class="sub">' + esc(t('nav_mindful')) + '</p>' +
      '<section class="card hero"><div class="quote">「' + esc(dailyQuote()) + '」</div><div class="small muted">' + esc(t('affirmation_daily')) + '</div></section>' +
      '<div class="grid c2">' + cards + '</div>' +
      '<section class="card"><h3>' + esc(t('affirmations_title') || 'Affirmations') + '</h3>' + aff + '</section>';
  };
  BIND.breath = function () {
    document.querySelectorAll('[data-exercise]').forEach(function (b) {
      b.addEventListener('click', function () { openExercise(b.dataset.exercise); });
    });
    document.querySelectorAll('[data-fav]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.fav;
        var i = state.favorites.findIndex(function (f) { return f.id === id; });
        if (i >= 0) { state.favorites.splice(i, 1); S.store.remove('favorites', id); }
        else { var f = { id: id, createdAt: new Date().toISOString() }; state.favorites.push(f); S.store.put('favorites', f); }
        render();
      });
    });
  };
  function openExercise(id) {
    var e = EX.exercises.find(function (x) { return x.id === id; });
    if (!e) return;
    var steps = (e.steps && (e.steps[state.lang] || e.steps.zh)) || [];
    modal('<h3 style="color:var(--gold);margin-top:0">' + esc(nameOf(e)) + '</h3>' +
      '<p class="small muted">' + esc(L(e.scene)) + ' · ' + e.minutes + ' ' + esc(t('minutes')) + '</p>' +
      '<ol>' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<div class="notice">' + esc(L(e.caution)) + '</div>' +
      '<div class="breath-stage"><div class="breath-circle" id="breath-circle">' + esc(t('start')) + '</div>' +
      '<div class="small muted" id="breath-clock" style="margin-top:12px"></div></div>' +
      '<div class="row" style="justify-content:center">' +
      '<button class="btn primary" id="breath-start">' + esc(t('start')) + '</button>' +
      '<button class="btn" id="breath-pause" disabled>' + esc(t('pause')) + '</button>' +
      '<button class="btn" id="breath-stop" disabled>' + esc(t('finish')) + '</button>' +
      '<button class="btn" id="breath-close">' + esc(t('cancel')) + '</button></div>' +
      '<div id="breath-feedback"></div>');
    var totalSec = e.minutes * 60;
    var session = { exercise: e, elapsed: 0, running: false, timer: null, phaseIdx: 0 };
    state.breath = session;
    var circle = $('#breath-circle'), clock = $('#breath-clock');
    function phases() {
      if (!e.pattern) return [{ label: t('nav_mindful'), sec: 10, scale: 1.08 }];
      var p = e.pattern, out = [{ label: t('inhale'), sec: p.inhale || 4, scale: 1.32 }];
      if (p.hold) out.push({ label: t('hold'), sec: p.hold, scale: 1.32 });
      out.push({ label: t('exhale'), sec: p.exhale || 4, scale: 0.86 });
      if (p.holdAfter) out.push({ label: t('hold'), sec: p.holdAfter, scale: 0.86 });
      return out;
    }
    function tickPhase() {
      if (!session.running) return;
      var ph = phases()[session.phaseIdx % phases().length];
      circle.textContent = ph.label;
      circle.style.transitionDuration = ph.sec + 's';
      circle.style.transform = 'scale(' + ph.scale + ')';
      session.phaseIdx += 1;
      session.timer = setTimeout(function () {
        session.elapsed += ph.sec;
        clock.textContent = Math.floor(session.elapsed / 60) + ':' + String(session.elapsed % 60).padStart(2, '0') + ' / ' + e.minutes + ':00';
        if (session.elapsed >= totalSec) { finish(); return; }
        tickPhase();
      }, ph.sec * 1000);
    }
    function finish() {
      session.running = false;
      clearTimeout(session.timer);
      circle.style.transitionDuration = '1s'; circle.style.transform = 'scale(1)';
      circle.textContent = '✓';
      var practice = { id: S.uid(), exerciseId: e.id, date: todayKey(), seconds: session.elapsed, createdAt: new Date().toISOString() };
      state.practices.push(practice);
      S.store.put('practices', practice);
      $('#breath-feedback').innerHTML = '<label class="f">' + esc(t('practice_feedback') || 'How do you feel now?') + '</label>' +
        '<div class="row">' + [1, 2, 3, 4, 5].map(function (n) {
          return '<button class="btn small" data-feedback="' + n + '">' + n + '</button>';
        }).join('') + '</div>';
      document.querySelectorAll('[data-feedback]').forEach(function (b) {
        b.addEventListener('click', function () {
          practice.feedback = Number(b.dataset.feedback);
          S.store.put('practices', practice);
          toast(t('save_success'));
          closeModal(); stopBreath();
        });
      });
    }
    $('#breath-start').addEventListener('click', function () {
      session.running = true;
      $('#breath-start').disabled = true; $('#breath-pause').disabled = false; $('#breath-stop').disabled = false;
      tickPhase();
    });
    $('#breath-pause').addEventListener('click', function () {
      if (session.running) {
        session.running = false; clearTimeout(session.timer);
        this.textContent = t('resume');
      } else {
        session.running = true; this.textContent = t('pause'); tickPhase();
      }
    });
    $('#breath-stop').addEventListener('click', finish);
    $('#breath-close').addEventListener('click', function () { stopBreath(); closeModal(); });
  }

  /* 探索问答与情绪百科 */
  var EXPLORE_PATHS = ['event', 'emotion', 'needs', 'relationship', 'self_eval', 'stress', 'expectation'];
  VIEWS.explore = function () {
    var q = state.encyQuery.toLowerCase();
    var basics = EMO.basics.filter(function (b) {
      return !q || [b.zh, b.tw, b.en].join(' ').toLowerCase().indexOf(q) >= 0;
    }).map(function (b) {
      return '<details><summary><span class="dot" style="display:inline-block;width:11px;height:11px;border-radius:50%;background:' + b.color + ';margin-right:8px"></span>' +
        esc(nameOf(b)) + ' · ' + esc(b.en) + '</summary>' +
        '<p>' + esc(L(b.desc)) + '</p>' +
        '<p class="small"><strong>' + esc(t('typical_experience') || 'Typical experience') + ':</strong> ' + esc(L(b.experience)) + '<br>' +
        '<strong>' + esc(t('body_title')) + ':</strong> ' + esc(L(b.body)) + '<br>' +
        '<strong>' + esc(t('needs')) + ':</strong> ' + esc(L(b.needs)) + '<br>' +
        '<strong>' + esc(t('triggers') || 'Common triggers') + ':</strong> ' + esc(L(b.triggers)) + '</p>' +
        '<div class="notice">' + esc(L(b.questions)) + '</div>' +
        '<p class="small muted">' + esc(L(b.practice)) + '</p>' +
        '<p class="small">' + (b.mids || []).map(function (m) {
          return '<strong>' + esc(nameOf(m)) + '</strong>：' + (m.leaves || []).map(function (lf) { return esc(nameOf(lf)); }).join('、');
        }).join('<br>') + '</p></details>';
    }).join('');
    var composites = (EMO.composites || []).map(function (c) {
      return '<span class="chip">' + esc(emoName(c.a)) + ' + ' + esc(emoName(c.b)) + ' = ' + esc(nameOf(c)) + '</span>';
    }).join('');
    var extended = (EMO.extended || []).filter(function (x) {
      return !q || [x.zh, x.tw, x.en].join(' ').toLowerCase().indexOf(q) >= 0;
    }).slice(0, 60).map(function (x) {
      return '<details><summary>' + esc(nameOf(x)) + ' <span class="small muted">' + esc(x.category) + '</span></summary><p class="small">' + esc(L(x.desc)) + '</p></details>';
    }).join('');
    return '<h2 class="page">' + esc(t('explore_title')) + '</h2><p class="sub">' + esc(t('explore_sub') || '') + '</p>' +
      '<section class="card"><h3>' + esc(t('why_feel') || 'Why do I feel this way?') + '</h3><div>' +
      EXPLORE_PATHS.map(function (p) {
        return '<button class="chip" data-explore-path="' + p + '">' + esc(t('explore_path_' + p) || p) + '</button>';
      }).join('') + '</div><div id="explore-box"></div></section>' +
      '<section class="card"><h3>' + esc(t('encyclopedia_title')) + '</h3>' +
      '<input type="search" id="ency-search" placeholder="' + esc(t('search')) + '" value="' + esc(state.encyQuery) + '">' +
      '<div style="margin-top:14px">' + basics + '</div>' +
      (composites ? '<h3 style="margin-top:18px">' + esc(t('composite_emotions') || 'Composite emotions') + '</h3><div>' + composites + '</div>' +
        '<p class="small muted">' + esc(t('composite_note') || '') + '</p>' : '') +
      (extended ? '<h3 style="margin-top:18px">' + esc(t('extended_words') || 'Extended vocabulary') + '</h3>' + extended : '') +
      '</section>';
  };
  BIND.explore = function () {
    var search = $('#ency-search');
    if (search) search.addEventListener('input', function () {
      state.encyQuery = search.value;
      var pos = search.selectionStart;
      render();
      var s2 = $('#ency-search'); s2.focus(); s2.setSelectionRange(pos, pos);
    });
    document.querySelectorAll('[data-explore-path]').forEach(function (b) {
      b.addEventListener('click', function () { startExplore(b.dataset.explorePath); });
    });
  };
  function startExplore(path) {
    var answers = [], step = 0;
    var box = $('#explore-box');
    function draw() {
      if (step >= 7) {
        var reflection = {
          id: S.uid(), path: path, date: todayKey(), answers: answers,
          createdAt: new Date().toISOString()
        };
        state.reflections.push(reflection);
        S.store.put('reflections', reflection);
        box.innerHTML = '<div class="notice"><strong>' + esc(t('reflection_report') || 'Reflection') + '</strong>' +
          answers.map(function (a, i) {
            return '<p class="small"><strong>' + esc(t('reflection_q' + (i + 1))) + '</strong><br>' + esc(a || '—') + '</p>';
          }).join('') + '<p class="small muted">' + esc(t('reflection_note') || '') + '</p></div>';
        return;
      }
      box.innerHTML = '<label class="f">' + (step + 1) + ' / 7 · ' + esc(t('reflection_q' + (step + 1))) + '</label>' +
        '<textarea id="explore-answer"></textarea>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" id="explore-next">' + esc(t('next')) + '</button>' +
        (step > 0 ? '<button class="btn" id="explore-prev">' + esc(t('back')) + '</button>' : '') + '</div>';
      $('#explore-next').addEventListener('click', function () {
        answers[step] = $('#explore-answer').value.trim();
        step += 1; draw();
      });
      var prev = $('#explore-prev');
      if (prev) prev.addEventListener('click', function () { step -= 1; draw(); });
    }
    draw();
  }

  /* 成长与自然节律 */
  function moonPhase(date) {
    var synodic = 29.53058867;
    var known = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
    var days = date.getTime() / 86400000 - known;
    var age = ((days % synodic) + synodic) % synodic;
    var names = {
      zh: ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'],
      tw: ['新月', '娥眉月', '上弦月', '盈凸月', '滿月', '虧凸月', '下弦月', '殘月'],
      en: ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent']
    };
    var idx = Math.floor(((age / synodic) * 8) + 0.5) % 8;
    return { age: Math.round(age * 10) / 10, name: (names[state.lang] || names.zh)[idx], illumination: Math.round((1 - Math.cos(2 * Math.PI * age / synodic)) / 2 * 100) };
  }
  var SOLAR_TERMS = [
    ['01-05', '小寒', '小寒', 'Minor Cold'], ['01-20', '大寒', '大寒', 'Major Cold'],
    ['02-04', '立春', '立春', 'Start of Spring'], ['02-19', '雨水', '雨水', 'Rain Water'],
    ['03-05', '惊蛰', '驚蟄', 'Awakening of Insects'], ['03-20', '春分', '春分', 'Spring Equinox'],
    ['04-04', '清明', '清明', 'Pure Brightness'], ['04-20', '谷雨', '穀雨', 'Grain Rain'],
    ['05-05', '立夏', '立夏', 'Start of Summer'], ['05-21', '小满', '小滿', 'Grain Buds'],
    ['06-05', '芒种', '芒種', 'Grain in Ear'], ['06-21', '夏至', '夏至', 'Summer Solstice'],
    ['07-07', '小暑', '小暑', 'Minor Heat'], ['07-22', '大暑', '大暑', 'Major Heat'],
    ['08-07', '立秋', '立秋', 'Start of Autumn'], ['08-23', '处暑', '處暑', 'End of Heat'],
    ['09-07', '白露', '白露', 'White Dew'], ['09-23', '秋分', '秋分', 'Autumn Equinox'],
    ['10-08', '寒露', '寒露', 'Cold Dew'], ['10-23', '霜降', '霜降', 'Frost Descent'],
    ['11-07', '立冬', '立冬', 'Start of Winter'], ['11-22', '小雪', '小雪', 'Minor Snow'],
    ['12-07', '大雪', '大雪', 'Major Snow'], ['12-21', '冬至', '冬至', 'Winter Solstice']
  ];
  function currentSolarTerm(date) {
    var md = String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
    var cur = SOLAR_TERMS[SOLAR_TERMS.length - 1];
    SOLAR_TERMS.forEach(function (s) { if (md >= s[0]) cur = s; });
    return state.lang === 'en' ? cur[3] : (state.lang === 'tw' ? cur[2] : cur[1]);
  }
  VIEWS.growth = function () {
    var tk = todayKey();
    var streak = A.streakDays(state.records, tk);
    var total = state.records.length;
    var practiceCount = state.practices.length;
    var reflectionCount = state.reflections.length;
    var milestones = [
      [t('milestone_1'), total >= 1], [t('milestone_2'), total >= 7],
      [t('milestone_3'), state.records.some(function (r) { return (r.body || []).length; })],
      [t('milestone_4'), total >= 30], [t('milestone_5'), practiceCount >= 7],
      [t('milestone_6'), total >= 90]
    ];
    var moon = moonPhase(new Date());
    var weekCount = A.lastNDays(state.records, 7, tk).length;
    return '<h2 class="page">' + esc(t('growth_title')) + '</h2><p class="sub">' + esc(t('growth_sub') || '') + '</p>' +
      '<div class="grid c3">' +
      '<div class="card stat"><div class="num">' + streak + '</div><div class="lab">' + esc(t('streak_days')) + '</div></div>' +
      '<div class="card stat"><div class="num">' + weekCount + '</div><div class="lab">' + esc(t('last7days')) + '</div></div>' +
      '<div class="card stat"><div class="num">' + practiceCount + '</div><div class="lab">' + esc(t('breathing_title')) + '</div></div></div>' +
      '<section class="card"><h3>' + esc(t('milestones') || 'Milestones') + '</h3>' +
      milestones.map(function (m) {
        return '<div class="list-item"><span>' + (m[1] ? '✦' : '○') + ' ' + esc(m[0]) + '</span><span class="small muted">' + (m[1] ? '✓' : '') + '</span></div>';
      }).join('') +
      '<div class="progress" style="margin-top:12px"><div style="width:' + Math.min(100, Math.round(total / 90 * 100)) + '%"></div></div>' +
      '<p class="small muted">' + total + ' / 90 · ' + esc(t('explore_title')) + ' ×' + reflectionCount + '</p></section>' +
      '<section class="card"><h3>' + esc(t('nature_rhythm') || 'Inner experience & natural rhythm') + '</h3>' +
      '<p class="small muted">' + esc(t('culture_note') || '') + '</p>' +
      '<div class="grid c2"><div class="card stat"><div class="num" style="font-size:22px">☽ ' + esc(moon.name) + '</div><div class="lab">' + esc(t('moon_phase')) + ' · ' + moon.age + 'd · ' + moon.illumination + '%</div></div>' +
      '<div class="card stat"><div class="num" style="font-size:22px">' + esc(currentSolarTerm(new Date())) + '</div><div class="lab">' + esc(t('solar_term')) + '</div></div></div>' +
      '<label class="f">' + esc(t('dream_record')) + '</label><textarea id="dream-text" placeholder=""></textarea>' +
      '<label class="f">' + esc(t('gratitude')) + '</label><textarea id="gratitude-text"></textarea>' +
      '<div style="margin-top:14px"><button class="btn primary" id="save-nature">' + esc(t('save')) + '</button></div>' +
      '<div id="nature-list">' + state.reflections.filter(function (r) { return r.path === 'nature'; }).slice(-5).reverse().map(function (r) {
        return '<div class="list-item"><span class="small">' + esc(r.date) + ' · ' + esc((r.answers || []).join(' / ')) + '</span></div>';
      }).join('') + '</div></section>';
  };
  BIND.growth = function () {
    var btn = $('#save-nature');
    if (btn) btn.addEventListener('click', function () {
      var dream = $('#dream-text').value.trim(), grat = $('#gratitude-text').value.trim();
      if (!dream && !grat) return;
      var item = {
        id: S.uid(), path: 'nature', date: todayKey(),
        answers: [moonPhase(new Date()).name, currentSolarTerm(new Date()), dream, grat].filter(Boolean),
        createdAt: new Date().toISOString()
      };
      state.reflections.push(item);
      S.store.put('reflections', item).then(function () { toast(t('save_success')); render(); });
    });
  };

  /* 历史档案 */
  VIEWS.history = function () {
    var q = state.historyQuery.toLowerCase();
    var list = state.records.slice().sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); })
      .filter(function (r) {
        if (!q) return true;
        var hay = [r.date, r.diary, r.event, (r.emotions || []).map(function (e) { return emoName(e.id); }).join(' ')].join(' ').toLowerCase();
        return hay.indexOf(q) >= 0;
      });
    return '<h2 class="page">' + esc(t('history_title')) + '</h2><p class="sub">' + list.length + ' ' + esc(t('records_count')) + '</p>' +
      '<section class="card"><input type="search" id="history-search" placeholder="' + esc(t('search')) + '" value="' + esc(state.historyQuery) + '">' +
      '<div style="margin-top:10px">' + (list.length ? list.map(recordSummary).join('') : '<p class="muted">' + esc(t('no_data')) + '</p>') + '</div></section>';
  };
  BIND.history = function () {
    var s = $('#history-search');
    s.addEventListener('input', function () {
      state.historyQuery = s.value;
      var pos = s.selectionStart; render();
      var s2 = $('#history-search'); s2.focus(); s2.setSelectionRange(pos, pos);
    });
    bindRecordActions();
  };

  /* 数据、设置、隐私 */
  function demoRecords() {
    var basics = EMO.basics.map(function (b) { return b.id; });
    var out = [], tk = todayKey();
    var seed = 42;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var i = 41; i >= 0; i--) {
      if (rnd() < 0.18) continue;
      var basic = basics[Math.floor(rnd() * basics.length)];
      var sleep = Math.round((5.5 + rnd() * 3.5) * 2) / 2;
      out.push(S.normalizeRecord({
        date: A.addDays(tk, -i), time: '21:30',
        emotions: [{ id: basic, intensity: 3 + Math.floor(rnd() * 6), primary: true }],
        body: rnd() > 0.5 ? [{ region: 'chest', sensations: ['tightness'], intensity: 4 }] : [],
        diary: 'demo', factors: rnd() > 0.5 ? ['exercise'] : ['work'],
        sleep: { hours: sleep, quality: 4 + Math.floor(rnd() * 6) },
        energy: Math.max(1, Math.min(10, Math.round(sleep))), stress: 3 + Math.floor(rnd() * 6)
      }));
    }
    return out;
  }
  VIEWS.more = function () {
    return '<h2 class="page">' + esc(t('settings_title')) + '</h2>' +
      '<section class="card"><h3>' + esc(t('language')) + '</h3><div class="row">' +
      [['zh', '简体中文'], ['tw', '繁體中文'], ['en', 'English']].map(function (l) {
        return '<button class="btn small' + (state.lang === l[0] ? ' primary' : '') + '" data-set-lang="' + l[0] + '">' + l[1] + '</button>';
      }).join('') + '</div></section>' +
      '<section class="card"><h3>' + esc(t('data_title')) + '</h3>' +
      '<p class="small muted">' + esc(t('privacy_body') || '') + '</p>' +
      '<div class="row"><button class="btn" id="export-btn">' + esc(t('export_json')) + '</button>' +
      '<label class="btn" for="import-file">' + esc(t('import_json')) + '</label>' +
      '<input type="file" id="import-file" accept="application/json" style="display:none">' +
      '<button class="btn" id="demo-btn">' + esc(t('load_demo')) + '</button>' +
      '<button class="btn danger" id="clear-btn">' + esc(t('clear_data')) + '</button></div>' +
      '<div id="data-msg" class="small" style="margin-top:10px"></div></section>' +
      '<section class="card"><h3>' + esc(t('privacy_title')) + '</h3><p class="small">' + esc(t('privacy_body') || '') + '</p></section>' +
      '<section class="card"><h3>' + esc(t('disclaimer_title')) + '</h3><p class="small">' + esc(t('disclaimer_body')) + '</p>' +
      '<div class="notice crisis">' + esc(t('crisis_hint')) + '</div></section>' +
      '<section class="card"><h3>' + esc(t('about_title')) + '</h3>' +
      '<p class="small">' + esc(t('footer_credit')) + '</p>' +
      '<p class="small"><a href="https://github.com/14715191199/emotion-compass" target="_blank" rel="noopener">github.com/14715191199/emotion-compass</a></p></section>';
  };
  BIND.more = function () {
    document.querySelectorAll('[data-set-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.dataset.setLang); });
    });
    $('#export-btn').addEventListener('click', function () {
      var payload = S.buildExport({
        records: state.records, customWords: state.customWords, favorites: state.favorites,
        practices: state.practices, reflections: state.reflections, settings: S.settings.get()
      });
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'emotion-compass-backup-' + todayKey() + '.json';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    $('#import-file').addEventListener('change', function (ev) {
      var file = ev.target.files[0];
      if (!file) return;
      file.text().then(function (text) {
        var obj;
        try { obj = JSON.parse(text); } catch (e) { $('#data-msg').textContent = '✕ JSON'; return; }
        var check = S.validateImport(obj);
        if (!check.ok) { $('#data-msg').textContent = '✕ ' + check.errors.join('; '); return; }
        if (!confirm(t('import_confirm') || ('Import ' + check.recordCount + ' records?'))) return;
        var merged = S.mergeRecords(state.records, obj.records);
        state.records = merged.merged;
        Promise.all(state.records.map(function (r) { return S.store.put('records', r); })).then(function () {
          $('#data-msg').textContent = '✓ +' + merged.added + ' / ' + merged.skippedDuplicates + ' duplicate';
          toast(t('save_success'));
        });
      });
    });
    $('#demo-btn').addEventListener('click', function () {
      if (!confirm(t('demo_confirm') || 'Load demo data?')) return;
      var demo = demoRecords();
      var merged = S.mergeRecords(state.records, demo);
      state.records = merged.merged;
      Promise.all(demo.map(function (r) { return S.store.put('records', r); })).then(function () {
        toast(t('save_success')); render();
      });
    });
    $('#clear-btn').addEventListener('click', function () {
      if (!confirm(t('confirm_delete'))) return;
      if (!confirm(t('clear_confirm2') || t('confirm_delete'))) return;
      S.store.clearAll().then(function () {
        state.records = []; state.customWords = []; state.favorites = [];
        state.practices = []; state.reflections = [];
        toast(t('save_success')); render();
      });
    });
  };

  /* 启动 */
  function setLang(lang) {
    state.lang = lang;
    S.settings.set({ lang: lang });
    render();
  }
  document.querySelectorAll('.lang-switch button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang); });
  });
  function showDisclaimerIfNeeded() {
    if (S.settings.get().disclaimerSeen) return;
    modal('<h3 style="color:var(--gold);margin-top:0">' + esc(t('disclaimer_title')) + '</h3>' +
      '<p class="small">' + esc(t('disclaimer_body')) + '</p>' +
      '<div class="notice crisis">' + esc(t('crisis_hint')) + '</div>' +
      '<button class="btn primary" id="disclaimer-ok">' + esc(t('understood') || 'OK') + '</button>');
    $('#disclaimer-ok').addEventListener('click', function () {
      S.settings.set({ disclaimerSeen: true });
      closeModal();
    });
  }
  render();
  Promise.all([
    S.store.getAll('records').catch(function () { return []; }),
    S.store.getAll('customWords').catch(function () { return []; }),
    S.store.getAll('favorites').catch(function () { return []; }),
    S.store.getAll('practices').catch(function () { return []; }),
    S.store.getAll('reflections').catch(function () { return []; })
  ]).then(function (all) {
    state.records = all[0] || []; state.customWords = all[1] || [];
    state.favorites = all[2] || []; state.practices = all[3] || []; state.reflections = all[4] || [];
    render();
    showDisclaimerIfNeeded();
  });
})();
