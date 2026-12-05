/* Relay in-memory secure pipeline: draft -> Avro binary -> AES-256-GCM.
   Nothing here is written to localStorage, sessionStorage, IndexedDB or cookies. The install service worker (sw.js) caches only static app files and never sees drafts or keys.
   The AES key is generated with Web Crypto as non-extractable and lives only in this page's memory.
   Avro is serialization (a compact binary format), not encryption. Encryption is the AES-256-GCM step. */
(function () {
  var SCHEMA = { type: 'record', name: 'RelayDraft', namespace: 'app.relay', fields: [
    { name: 'threadId', type: 'string' },
    { name: 'text', type: 'string' },
    { name: 'approved', type: 'boolean' },
    { name: 'at', type: 'long' }
  ] };

  var subtle = (window.crypto && window.crypto.subtle) || null;
  var ok = !!subtle && window.isSecureContext !== false;
  var key = null;
  var records = {};      /* threadId -> { plain, avro, iv, ct, seq } , memory only */
  var seq = 0, queue = Promise.resolve();
  var enc = new TextEncoder(), dec = new TextDecoder();

  /* ---------- Avro binary encoding (spec: zigzag varint longs, length-prefixed UTF-8 strings, 1-byte boolean) ---------- */
  function zigzag(n) { n = BigInt(n); return (n << 1n) ^ (n >> 63n); }
  function putLong(out, n) {
    var v = BigInt.asUintN(64, zigzag(n));
    while (v > 0x7fn) { out.push(Number(v & 0x7fn) | 0x80); v >>= 7n; }
    out.push(Number(v));
  }
  function putString(out, s) { var b = enc.encode(s), i; putLong(out, b.length); for (i = 0; i < b.length; i++) out.push(b[i]); }
  function putBool(out, b) { out.push(b ? 1 : 0); }
  function avroEncode(d) {
    var out = [];
    putString(out, String(d.threadId));
    putString(out, String(d.text));
    putBool(out, !!d.approved);
    putLong(out, Math.max(0, Math.floor(Number(d.at) || 0)));
    return new Uint8Array(out);
  }
  function avroDecode(u) {
    var p = 0;
    function getLong() {
      var shift = 0n, v = 0n, b;
      do { b = u[p++]; v |= BigInt(b & 0x7f) << shift; shift += 7n; } while (b & 0x80);
      return (v >> 1n) ^ -(v & 1n);
    }
    function getString() { var n = Number(getLong()), s = dec.decode(u.subarray(p, p + n)); p += n; return s; }
    var o = {}; o.threadId = getString(); o.text = getString(); o.approved = u[p++] === 1; o.at = Number(getLong());
    return o;
  }

  function hex(u) { var s = [], i; for (i = 0; i < u.length; i++) s.push((u[i] < 16 ? '0' : '') + u[i].toString(16)); return s.join(' '); }
  function b64(u) { var s = '', i; u = new Uint8Array(u); for (i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }

  /* ---------- cleanup of the earlier design's leftovers (removal only, nothing is saved) ---------- */
  function cleanup() {
    var removed = [];
    try { ['relay-demo-v1', 'relay-lock-v1'].forEach(function (k) { if (localStorage.getItem(k) !== null) { localStorage.removeItem(k); removed.push(k); } }); } catch (e) {}
    try { if (window.indexedDB) { var r = indexedDB.deleteDatabase('relay-vault'); r.onsuccess = r.onerror = r.onblocked = function () {}; } } catch (e) {}
    return removed;
  }

  var api = {
    schema: SCHEMA,
    available: function () { return ok; },
    avroEncode: avroEncode, avroDecode: avroDecode, hex: hex, b64: b64,

    init: function () {
      var removed = cleanup();
      if (!ok) return Promise.resolve({ status: 'unavailable', removed: removed });
      return subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
        .then(function (k) { key = k; return { status: 'ready', removed: removed }; })
        .catch(function () { ok = false; return { status: 'unavailable', removed: removed }; });
    },

    /* Serialize with Avro, then encrypt with AES-256-GCM (fresh 12-byte IV each time). Memory only. */
    seal: function (d) {
      if (!key) return Promise.resolve(null);
      var plain = { threadId: d.threadId, text: d.text, approved: !!d.approved, at: d.at || 0 };
      var avro = avroEncode(plain), iv = crypto.getRandomValues(new Uint8Array(12)), n = ++seq;
      return subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, avro).then(function (ct) {
        var rec = { plain: plain, avro: avro, iv: iv, ct: new Uint8Array(ct), seq: n };
        records[plain.threadId] = rec; return rec;
      });
    },
    sealAll: function (drafts) {
      var ids = Object.keys(drafts);
      queue = queue.then(function () {
        Object.keys(records).forEach(function (id) { if (!drafts[id]) delete records[id]; });
        return Promise.all(ids.map(function (id) { var d = drafts[id]; return api.seal({ threadId: id, text: d.text, approved: d.approved, at: d.at }); }));
      }).catch(function () {});
      return queue;
    },
    /* Decrypt + Avro-decode what is held in memory (used to show the draft again in the same session). */
    open: function (id) {
      var r = records[id]; if (!r || !key) return Promise.resolve(null);
      return subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, key, r.ct).then(function (pt) { return avroDecode(new Uint8Array(pt)); });
    },
    record: function (id) { return records[id] || null; },
    ids: function () { return Object.keys(records).sort(function (a, z) { return records[z].seq - records[a].seq; }); },
    clear: function () { records = {}; queue = queue.then(function () { records = {}; }); return queue; }
  };
  window.RelayVault = api;
})();
