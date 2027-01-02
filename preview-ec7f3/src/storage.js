/* Emotion Compass — local storage layer (IndexedDB primary, localStorage for light settings) */
(function (global) {
  'use strict';
  var DB_NAME = 'emotion-compass';
  var DB_VERSION = 1;
  var DATA_VERSION = 1;
  var STORES = ['records', 'customWords', 'favorites', 'practices', 'reflections', 'meta'];

  
  function uid() {
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  }
  function validateRecord(r) {
    var errors = [];
    if (!r || typeof r !== 'object') return { ok: false, errors: ['not an object'] };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || '')) errors.push('date must be YYYY-MM-DD');
    if (!Array.isArray(r.emotions) || !r.emotions.length) errors.push('emotions required');
    (r.emotions || []).forEach(function (e, i) {
      if (!e.id) errors.push('emotions[' + i + '].id required');
      if (typeof e.intensity !== 'number' || e.intensity < 1 || e.intensity > 10) errors.push('emotions[' + i + '].intensity 1-10');
    });
    ['energy', 'stress'].forEach(function (k) {
      if (r[k] != null && (typeof r[k] !== 'number' || r[k] < 1 || r[k] > 10)) errors.push(k + ' 1-10');
    });
    if (r.sleep && r.sleep.hours != null && (r.sleep.hours < 0 || r.sleep.hours > 24)) errors.push('sleep.hours 0-24');
    return { ok: errors.length === 0, errors: errors };
  }
  function normalizeRecord(r) {
    var now = new Date().toISOString();
    return {
      id: r.id || uid(),
      date: r.date,
      time: r.time || '',
      emotions: (r.emotions || []).map(function (e) {
        return { id: e.id, intensity: Math.min(10, Math.max(1, Math.round(e.intensity || 5))), primary: !!e.primary };
      }),
      body: Array.isArray(r.body) ? r.body : [],
      event: r.event || '', thoughts: r.thoughts || '', needs: r.needs || '',
      action: r.action || '', outcome: r.outcome || '', diary: r.diary || '',
      factors: Array.isArray(r.factors) ? r.factors : [],
      sleep: r.sleep || null,
      energy: r.energy != null ? r.energy : null,
      stress: r.stress != null ? r.stress : null,
      durationMin: r.durationMin != null ? r.durationMin : null,
      moonPhase: r.moonPhase || '', solarTerm: r.solarTerm || '', dream: r.dream || '',
      createdAt: r.createdAt || now, updatedAt: now
    };
  }
  function buildExport(payload) {
    return {
      app: 'emotion-compass',
      dataVersion: DATA_VERSION,
      exportedAt: new Date().toISOString(),
      records: payload.records || [],
      customWords: payload.customWords || [],
      favorites: payload.favorites || [],
      practices: payload.practices || [],
      reflections: payload.reflections || [],
      settings: payload.settings || {}
    };
  }
  function validateImport(obj) {
    var errors = [];
    if (!obj || typeof obj !== 'object') return { ok: false, errors: ['file is not a JSON object'] };
    if (obj.app !== 'emotion-compass') errors.push('app field mismatch');
    if (typeof obj.dataVersion !== 'number') errors.push('dataVersion missing');
    if (obj.dataVersion > DATA_VERSION) errors.push('dataVersion newer than supported');
    if (!Array.isArray(obj.records)) errors.push('records must be an array');
    var bad = 0;
    (obj.records || []).forEach(function (r) { if (!validateRecord(r).ok) bad += 1; });
    if (bad) errors.push(bad + ' invalid record(s)');
    return { ok: errors.length === 0, errors: errors, recordCount: (obj.records || []).length };
  }
  /* Merge import into existing by id; returns {merged, added, skippedDuplicates} */
  function mergeRecords(existing, incoming) {
    var seen = {};
    existing.forEach(function (r) { seen[r.id] = true; });
    var merged = existing.slice(), added = 0, skipped = 0;
    incoming.forEach(function (r) {
      if (r.id && seen[r.id]) { skipped += 1; return; }
      merged.push(normalizeRecord(r)); added += 1;
    });
    return { merged: merged, added: added, skippedDuplicates: skipped };
  }

  
  var dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB unavailable')); return; }
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        STORES.forEach(function (s) {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
        });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }
  function tx(store, mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(store, mode);
        var os = t.objectStore(store);
        var req = fn(os);
        t.oncomplete = function () { resolve(req && req.result); };
        t.onerror = function () { reject(t.error); };
      });
    });
  }
  var store = {
    getAll: function (name) { return tx(name, 'readonly', function (os) { return os.getAll(); }); },
    put: function (name, item) { return tx(name, 'readwrite', function (os) { return os.put(item); }); },
    remove: function (name, id) { return tx(name, 'readwrite', function (os) { return os.delete(id); }); },
    clear: function (name) { return tx(name, 'readwrite', function (os) { return os.clear(); }); },
    clearAll: function () {
      return Promise.all(STORES.map(function (s) { return store.clear(s); }));
    }
  };

  
  var settings = {
    get: function () {
      try { return JSON.parse(localStorage.getItem('ec-settings') || '{}'); } catch (e) { return {}; }
    },
    set: function (patch) {
      var cur = settings.get();
      Object.keys(patch).forEach(function (k) { cur[k] = patch[k]; });
      try { localStorage.setItem('ec-settings', JSON.stringify(cur)); } catch (e) { /* ignore */ }
      return cur;
    }
  };

  var api = {
    DATA_VERSION: DATA_VERSION, STORES: STORES, uid: uid,
    validateRecord: validateRecord, normalizeRecord: normalizeRecord,
    buildExport: buildExport, validateImport: validateImport, mergeRecords: mergeRecords,
    store: store, settings: settings
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.ECStorage = api;
})(typeof window !== 'undefined' ? window : globalThis);
