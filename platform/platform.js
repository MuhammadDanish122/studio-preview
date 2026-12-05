/* Shared platform layer for all 36 agents: setup, central profile, connections + scopes, automations review,
   insights, security (audit, approvals, redaction) and hand-offs. Runs in the browser on example records.
   Memory only: no localStorage, sessionStorage, IndexedDB or cookies. Nothing is sent anywhere. */
(function () {
  'use strict';
  var D = window.PLATFORM_DATA;
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/platform\.js(\?.*)?$/, '') : '../platform/'; })();
  var ROOT = BASE.replace(/platform\/$/, '');
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fresh() {
    return { setup: null, profiles: clone(D.profile), active: 'person', scopes: {}, audit: [], approvals: {}, edits: {}, members: clone(D.members), roles: clone(D.roles),
      invites: [], rules: D.teamRules.map(function (r) { return { on: true, r: r }; }), twoPerson: false, extracted: [], seq: 0, listeners: [] };
  }
  /* Shared memory: the Workspace hub (parent page) holds one state for every agent opened inside it. */
  var S = (function () {
    try { if (window.parent !== window && window.parent.PLATFORM_STATE) return window.parent.PLATFORM_STATE; } catch (e) {}
    return window.PLATFORM_STATE || (window.PLATFORM_STATE = fresh());
  })();
  var inHub = (function () { try { return window.parent !== window && !!window.parent.PLATFORM_STATE; } catch (e) { return false; } })();
  /* Setup can ride along in the URL hash (#ws=freelancer.engineering). It holds only two choices, no personal data. */
  (function () { var m = /ws=([a-z]+)\.([a-z]+)/.exec(location.hash); if (m && !S.setup) S.setup = { kind: m[1], industry: m[2], custom: {} }; })();

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function now() { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

  /* ---------- agent identity ---------- */
  var AG = window.PF_AGENTS || [];
  var byAgent = {}; AG.forEach(function (a) { byAgent[a[0]] = { id: a[0], name: a[1], job: a[2], group: a[3], hue: a[4], href: a[5] }; });
  var agentId = window.PF_AGENT || (window.P && window.P.id) || (function () { var m = /\/([a-z]+)\/(index\.html)?$/.exec(location.pathname); return m ? m[1] : 'relay'; })();
  var agent = byAgent[agentId] || { id: agentId, name: agentId, job: '', hue: 200 };

  /* ---------- audit + events ---------- */
  function audit(text, kind, who) {
    S.audit.unshift({ t: now(), text: text, kind: kind || 'read', agent: who || agent.name });
    if (S.audit.length > 300) S.audit.length = 300;
    emit('audit');
  }
  function on(fn) { S.listeners.push({ w: window, fn: fn }); }
  function emit(type) { S.listeners = S.listeners.filter(function (l) { try { return !l.w.closed; } catch (e) { return false; } }); S.listeners.forEach(function (l) { try { l.fn(type); } catch (e) {} }); }

  /* ---------- redaction (before anything is drafted or handed to an agent) ---------- */
  var RX = [
    ['card number', /\b(?:\d[ -]?){13,19}\b/g, function (m) { var d = m.replace(/\D/g, ''); return luhn(d) ? '[card ••••' + d.slice(-4) + ']' : null; }],
    ['card expiry', /\bexp(?:iry|\.|ires)?\s*:?\s*\d{2}\s*\/\s*\d{2,4}\b/gi, function () { return '[expiry hidden]'; }],
    ['API key', /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}\b|\bAKIA[0-9A-Z]{16}\b|\bghp_[A-Za-z0-9]{20,}\b|\bxox[bpa]-[A-Za-z0-9-]{10,}\b/g, function () { return '[secret removed]'; }],
    ['password', /\b(pass(?:word)?|pwd|pin)\s*(?:is|:|=)\s*\S+/gi, function (m, k) { return k + ': [hidden]'; }],
    ['one-time code', /\b(?:otp|code|verification code)\s*(?:is|:)?\s*\d{4,8}\b/gi, function () { return '[code hidden]'; }],
    ['IBAN', /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}\b/g, function (m) { return '[IBAN ••' + m.replace(/\s/g, '').slice(-4) + ']'; }],
    ['national ID', /\b\d{5}-\d{7}-\d\b|\b\d{3}-\d{2}-\d{4}\b/g, function () { return '[ID hidden]'; }]
  ];
  function luhn(d) { if (d.length < 13 || d.length > 19) return false; var s = 0, alt = false; for (var i = d.length - 1; i >= 0; i--) { var n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; }
  function redact(text) {
    var hits = [], out = String(text || '');
    RX.forEach(function (r) { out = out.replace(r[1], function () { var rep = r[2].apply(null, arguments); if (rep == null) return arguments[0]; hits.push(r[0]); return rep; }); });
    return { text: out, hits: hits };
  }

  /* ---------- profile (central memory) ---------- */
  function profile(kind) { return S.profiles[kind || S.active] || S.profiles.person; }
  /* fact(): read a profile fact for a draft and remember it was used, so the draft can show its sources. */
  function facts() { var used = []; return { get: function (key, label, kind) { var p = profile(kind), v = p[key]; if (v == null || v === '') return ''; used.push((label || key) + (kind && kind !== S.active ? ' (' + profile(kind).kind.toLowerCase() + ')' : '')); return v; }, used: used }; }

  /* ---------- setup ---------- */
  function industry(id) { return D.industries.filter(function (x) { return x.id === id; })[0]; }
  function setupInfo() {
    var s = S.setup; if (!s) return null;
    var ind = industry(s.industry) || D.industries[0], kind = D.kinds.filter(function (k) { return k.id === s.kind; })[0] || D.kinds[0];
    var agents = ind.agents.slice();
    if (s.kind === 'freelancer' && !agents.some(function (a) { return a[0] === 'proposal'; })) agents.push(['proposal', 'Freelancers win work with fast, specific proposals']);
    if (s.kind === 'freelancer' && !agents.some(function (a) { return a[0] === 'collect'; })) agents.push(['collect', 'Late client payments hurt freelancers most']);
    if ((s.kind === 'team' || s.kind === 'enterprise' || s.kind === 'small') && !agents.some(function (a) { return a[0] === 'relay'; })) agents.push(['relay', 'One shared inbox with routing rules for the team']);
    if (s.kind === 'enterprise') agents.push(['assure', 'Enterprise buyers send security reviews']);
    var custom = s.custom || {};
    return { kind: kind, ind: ind, agents: agents.filter(function (a) { return custom['a:' + a[0]] !== false; }), allAgents: agents, chains: ind.chains, conns: ind.conns, tone: custom.tone || ind.tone,
      home: ind.home, insights: ind.insights, autos: ind.autos, team: s.kind === 'team' || s.kind === 'enterprise' || s.kind === 'small', enterprise: s.kind === 'enterprise' };
  }
  function applySetup(kind, ind, custom) {
    S.setup = { kind: kind, industry: ind, custom: custom || {} };
    var info = setupInfo();
    ['person', 'company', 'team'].forEach(function (k) { if (!S.profiles[k]._toneEdited) S.profiles[k].tone = info.tone; });
    S.twoPerson = info.enterprise;
    info.conns.forEach(function (c) { var conn = connById(c); if (conn) conn[4].forEach(function (sc) { if (!sc[2]) setScope(c, sc[0], true, true); }); });
    audit('Workspace set up for ' + info.kind.name + ' · ' + info.ind.name, 'setup');
    emit('setup');
  }

  /* ---------- connections + scopes ---------- */
  function connById(id) { return D.connections.filter(function (c) { return c[0] === id; })[0]; }
  function scopeOn(conn, sc) { var k = conn + ':' + sc; if (k in S.scopes) return S.scopes[k]; var c = connById(conn); var def = c && c[4].filter(function (x) { return x[0] === sc; })[0]; return def ? !def[2] : false; }
  function setScope(conn, sc, val, quiet) { S.scopes[conn + ':' + sc] = !!val; if (!quiet) { var c = connById(conn); var def = c[4].filter(function (x) { return x[0] === sc; })[0]; audit((val ? 'Allowed ' : 'Turned off ') + c[1] + ' · ' + def[1] + (def[2] ? ' (write)' : ' (read)'), 'scope'); emit('scope'); } }

  /* ---------- approvals ---------- */
  /* Every write needs a person's approval. Approving records it here and in the audit trail. Nothing is posted or sent. */
  function approve(id, label, needs) {
    if (needs) { var p = needs.split(':'); if (!scopeOn(p[0], p[1])) return { blocked: true, conn: connById(p[0]), scope: p[1] }; }
    var a = S.approvals[id];
    if (S.twoPerson && needs && (!a || !a.first)) { S.approvals[id] = { first: 'Alex Morgan', at: now(), label: label, second: null }; audit('First approval: ' + label + ' (waiting for a second approver)', 'approve'); emit('approve'); return { half: true }; }
    S.approvals[id] = { first: 'Alex Morgan', second: S.twoPerson && needs ? 'Priya Shah (example)' : null, at: now(), label: label, done: true };
    audit('Approved: ' + label + ' · not sent', 'approve'); emit('approve'); return { ok: true };
  }
  function unapprove(id) { var a = S.approvals[id]; delete S.approvals[id]; if (a) audit('Reopened: ' + a.label, 'edit'); emit('approve'); }
  function approved(id) { var a = S.approvals[id]; return a && a.done ? a : null; }

  /* ---------- small zip reader (DOCX and LinkedIn data export), in memory ---------- */
  function unzip(buf) {
    var u = new Uint8Array(buf), dv = new DataView(buf), i = u.length - 22;
    while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) return Promise.reject(new Error('not a zip'));
    var n = dv.getUint16(i + 10, true), off = dv.getUint32(i + 16, true), files = [];
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      var method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lo = dv.getUint32(off + 42, true);
      var name = new TextDecoder().decode(u.subarray(off + 46, off + 46 + nl));
      var start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      files.push({ name: name, method: method, data: u.subarray(start, start + csize) });
      off += 46 + nl + el + cl;
    }
    return Promise.all(files.map(function (f) {
      if (f.method === 0) return Promise.resolve([f.name, new TextDecoder().decode(f.data)]);
      if (f.method !== 8 || !window.DecompressionStream) return Promise.resolve([f.name, '']);
      var ds = new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
      return ds.text().then(function (t) { return [f.name, t]; }).catch(function () { return [f.name, '']; });
    })).then(function (pairs) { var o = {}; pairs.forEach(function (p) { o[p[0]] = p[1]; }); return o; });
  }
  function loadPdf() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = BASE + 'vendor/pdf.min.js'; s.onload = function () { try { pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'vendor/pdf.worker.min.js'; } catch (e) {} res(window.pdfjsLib); }; s.onerror = function () { rej(new Error('PDF reader did not load')); }; document.head.appendChild(s); });
  }
  function readFile(file) {
    var name = (file.name || '').toLowerCase();
    if (/\.pdf$/.test(name)) return file.arrayBuffer().then(function (b) { return loadPdf().then(function (lib) { return lib.getDocument({ data: new Uint8Array(b), isEvalSupported: false }).promise; }).then(function (doc) {
      var pages = [], n = Math.min(doc.numPages, 8), p = Promise.resolve();
      for (var i = 1; i <= n; i++) (function (i) { p = p.then(function () { return doc.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { var line = [], lastY = null; tc.items.forEach(function (it) { var y = Math.round(it.transform[5]); if (lastY !== null && Math.abs(y - lastY) > 3) line.push('\n'); line.push(it.str); lastY = y; }); pages.push(line.join(' ')); }); }); })(i);
      return p.then(function () { return { kind: 'pdf', text: pages.join('\n') }; });
    }); });
    if (/\.docx$/.test(name)) return file.arrayBuffer().then(unzip).then(function (fs) { var x = fs['word/document.xml'] || ''; return { kind: 'docx', text: x.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>') }; });
    if (/\.zip$/.test(name)) return file.arrayBuffer().then(unzip).then(function (fs) { return { kind: 'linkedin', files: fs, text: Object.keys(fs).filter(function (k) { return /\.csv$/i.test(k); }).map(function (k) { return '## ' + k + '\n' + fs[k]; }).join('\n') }; });
    if (/\.csv$/.test(name)) return file.text().then(function (t) { var o = {}; o[file.name] = t; return { kind: 'linkedin', files: o, text: t }; });
    return file.text().then(function (t) { return { kind: 'text', text: t }; });
  }
  var SKILLS = ['Python', 'SQL', 'Spark', 'Airflow', 'dbt', 'Kafka', 'ClickHouse', 'Postgres', 'Snowflake', 'BigQuery', 'AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'JavaScript', 'TypeScript', 'React', 'React Native', 'Node.js', 'Java', 'Go', 'Swift', 'Kotlin', 'Android', 'iOS',
    'Jira', 'Scrum', 'Kanban', 'Agile', 'Delivery management', 'Project management', 'Product management', 'Stakeholder management', 'Budgeting', 'Hiring', 'Client communication', 'Figma', 'UX research', 'Excel', 'Power BI', 'Tableau', 'Looker',
    'Bookkeeping', 'Xero', 'QuickBooks', 'IFRS', 'Payroll', 'Tax returns', 'Contract review', 'Compliance', 'GDPR', 'Recruiting', 'Sourcing', 'Customer support', 'Zendesk', 'Salesforce', 'HubSpot', 'SEO', 'Copywriting', 'Sales', 'Negotiation', 'Payments (card-present)', 'Kiosk rollouts', 'Data modelling', 'ETL', 'Machine learning'];
  function extractFacts(text, kind, files) {
    var out = [], t = String(text || '').replace(/\r/g, '');
    if (kind === 'linkedin' && files) {
      var csv = function (name) { var k = Object.keys(files).filter(function (f) { return f.toLowerCase().indexOf(name) >= 0; })[0]; if (!k) return []; var rows = files[k].trim().split(/\n/).map(function (r) { return r.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(function (c) { return c.replace(/^"|"$/g, '').trim(); }); }); var h = rows.shift() || []; return rows.map(function (r) { var o = {}; h.forEach(function (x, i) { o[x] = r[i] || ''; }); return o; }); };
      var pr = csv('profile.csv')[0]; if (pr) { if (pr['First Name']) out.push(['name', 'Name', (pr['First Name'] + ' ' + (pr['Last Name'] || '')).trim()]); if (pr.Headline) out.push(['headline', 'Headline', pr.Headline]); if (pr.Summary) out.push(['about', 'About', pr.Summary]); if (pr['Geo Location']) out.push(['location', 'Location', pr['Geo Location']]); }
      var sk = csv('skills.csv').map(function (r) { return r.Name; }).filter(Boolean); if (sk.length) out.push(['skills', 'Skills', sk.slice(0, 20)]);
      var pos = csv('positions.csv')[0]; if (pos && pos.Title) out.push(['headline2', 'Latest role', pos.Title + (pos['Company Name'] ? ' at ' + pos['Company Name'] : '')]);
      if (out.length) return out;
    }
    var lines = t.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    if (t.replace(/\s/g, '').length < 40) return out;
    var nm = lines.filter(function (l) { return /^[A-Z][a-z’'-]+(?: [A-Z][a-z’'-]+){1,3}$/.test(l); })[0]; if (nm) out.push(['name', 'Name', nm]);
    var title = lines.filter(function (l) { return l.length < 80 && /\b(engineer|developer|manager|lead|analyst|designer|consultant|director|accountant|recruiter|architect|scientist|specialist|coordinator|officer|founder|owner)\b/i.test(l); })[0]; if (title) out.push(['headline', 'Headline', title.replace(/\s+/g, ' ')]);
    var yrs = /(\d{1,2})\+?\s*(?:years|yrs)/i.exec(t); if (yrs) out.push(['experience', 'Experience', yrs[1] + ' years']);
    var low = t.toLowerCase(), found = SKILLS.filter(function (s) { return new RegExp('(^|[^a-z])' + s.toLowerCase().replace(/[.+()]/g, '\\$&') + '([^a-z]|$)').test(low); }); if (found.length) out.push(['skills', 'Skills', found.slice(0, 18)]);
    var loc = /(?:based in|location:?|lives in)\s*([A-Z][A-Za-z ,]+)/.exec(t); if (loc) out.push(['location', 'Location', loc[1].trim().replace(/[.,]$/, '')]);
    var lang = /languages?:?\s*([A-Za-z ,()]+)/i.exec(t); if (lang) out.push(['languages', 'Languages', lang[1].split(/,|\band\b/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 5)]);
    var sumI = lines.findIndex(function (l) { return /^(summary|profile|about( me)?)\b/i.test(l); }); if (sumI >= 0 && lines[sumI + 1]) out.push(['about', 'About', lines[sumI + 1].slice(0, 400)]);
    var pii = []; if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) pii.push('email'); if (/\+?\d[\d ()-]{8,}\d/.test(t)) pii.push('phone');
    if (pii.length) out.push(['_private', 'Kept private', 'Found ' + pii.join(' and ') + '. Kept out of drafts unless you add them.']);
    return out;
  }

  /* ---------- UI ---------- */
  var UI = { open: false, tab: 'foryou' };
  var ICO = {
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 13.8 9l5.7.2-4.5 3.5 1.6 5.6L12 15l-4.6 3.3L9 12.7 4.5 9.2l5.7-.2z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
  };
  var TABS = [['foryou', 'For you'], ['autos', 'Automations'], ['insights', 'Insights'], ['profile', 'Profile'], ['conns', 'Connections'], ['security', 'Security'], ['handoffs', 'Hand-offs']];
  function mountShell() {
    if ($('#pf-root')) return;
    document.documentElement.style.setProperty('--pf-hue', agent.hue || 200);
    var root = document.createElement('div'); root.id = 'pf-root';
    root.innerHTML = (window.PF_NO_LAUNCHER ? '' : '<button class="pf-launch" id="pf-launch" aria-haspopup="dialog" aria-controls="pf-drawer">' + ICO.spark + '<span>Workspace</span><b id="pf-launch-n"></b></button>') +
      '<div class="pf-scrim" id="pf-scrim" hidden></div>' +
      '<aside class="pf-drawer" id="pf-drawer" role="dialog" aria-modal="true" aria-labelledby="pf-title" hidden>' +
      '<header class="pf-dh"><div><small>' + esc(agent.name) + ' · Workspace</small><h2 id="pf-title">For you</h2></div><button class="pf-icon" id="pf-close" aria-label="Close workspace panel">' + ICO.x + '</button></header>' +
      '<nav class="pf-tabs" role="tablist" aria-label="Workspace sections">' + TABS.map(function (t) { return '<button role="tab" class="pf-tab" data-tab="' + t[0] + '" aria-selected="false">' + t[1] + '</button>'; }).join('') + '</nav>' +
      '<div class="pf-body" id="pf-body" tabindex="-1"></div></aside>' +
      '<div class="pf-modal" id="pf-onb" role="dialog" aria-modal="true" aria-labelledby="pf-onb-title" hidden></div>' +
      '<div class="pf-toast" id="pf-toast" role="status" aria-live="polite"></div>';
    document.body.appendChild(root);
    if ($('#pf-launch')) $('#pf-launch').addEventListener('click', function () { openDrawer(); });
    $('#pf-close').addEventListener('click', closeDrawer); $('#pf-scrim').addEventListener('click', closeDrawer);
    $$('.pf-tab').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (!$('#pf-onb').hidden) closeOnb(); else if (UI.open) closeDrawer(); }
      if (e.key === 'Tab' && (UI.open || !$('#pf-onb').hidden)) trap(e, !$('#pf-onb').hidden ? $('#pf-onb') : $('#pf-drawer'));
    });
    on(function (type) { if (UI.open && UI.tab === 'autos' && /approve|scope/.test(type)) { /* keep the run view in place; cards update themselves */ } else if (UI.open && type !== 'audit') render(); else if (UI.open && UI.tab === 'security') render(); badge(); });
    badge();
  }
  function trap(e, box) { var f = $$('button:not([disabled]),input,select,textarea,a[href],[tabindex="0"]', box).filter(function (x) { return x.offsetParent !== null; }); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  var lastFocus = null;
  function openDrawer(tab) { lastFocus = document.activeElement; UI.open = true; if (tab) UI.tab = tab; $('#pf-drawer').hidden = false; $('#pf-scrim').hidden = false; requestAnimationFrame(function () { $('#pf-drawer').classList.add('on'); }); render(); setTimeout(function () { var t = $('.pf-tab[aria-selected="true"]'); if (t) t.focus(); }, 30); }
  function closeDrawer() { UI.open = false; var d = $('#pf-drawer'); d.classList.remove('on'); $('#pf-scrim').hidden = true; setTimeout(function () { if (!UI.open) d.hidden = true; }, 220); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function setTab(t) { UI.tab = t; render(); var b = $('#pf-body'); if (b) b.scrollTop = 0; }
  function badge() { var n = $('#pf-launch-n'); if (!n) return; var k = Object.keys(S.approvals).filter(function (k) { return S.approvals[k].done; }).length; n.textContent = k ? k : ''; n.hidden = !k; }
  function toast(m) { var t = $('#pf-toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2400); }

  function render() {
    var body = $('#pf-body'); if (!body) return;
    $$('.pf-tab').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === UI.tab ? 'true' : 'false'); });
    var tabName = TABS.filter(function (t) { return t[0] === UI.tab; })[0][1]; $('#pf-title').textContent = tabName;
    var fn = { foryou: renderForYou, autos: renderAutos, insights: renderInsights, profile: renderProfile, conns: renderConns, security: renderSecurity, handoffs: renderHandoffs }[UI.tab];
    fn(body);
  }

  /* ----- For you ----- */
  function renderForYou(el) {
    var info = setupInfo(), I = intel();
    var h = '';
    if (!info) {
      h += '<div class="pf-card pf-hero"><h3>Set ' + esc(agent.name) + ' up for how you work</h3><p>Answer two questions. ' + esc(agent.name) + ' and the other agents pick their automations, connections, tone and home screen for you. You can change anything.</p><button class="pf-btn pri" data-act="onb">Start setup</button></div>';
    } else {
      var rec = info.agents.filter(function (a) { return a[0] === agent.id; })[0];
      h += '<div class="pf-card"><div class="pf-row"><div><small class="pf-k">Your setup</small><b>' + esc(info.kind.name) + ' · ' + esc(info.ind.name) + '</b></div><button class="pf-btn" data-act="onb">Change</button></div>' +
        (rec ? '<p class="pf-why">' + ICO.ok + '<span><b>' + esc(agent.name) + ' is recommended for you.</b> ' + esc(rec[1]) + '.</span></p>' : '<p class="pf-mute">' + esc(agent.name) + ' isn’t in your recommended set, but it works the same. Your picks: ' + info.agents.map(function (a) { return esc(name(a[0])); }).join(', ') + '.</p>') + '</div>';
    }
    var autos = (I.autos || []).slice(0, 3);
    if (autos.length) h += '<h4 class="pf-h">Best automations here</h4>' + autos.map(function (a, i) { return autoCard(a, i, true); }).join('');
    var ins = (I.insights ? I.insights(ctx()) : []).slice(0, 2);
    if (ins.length) h += '<h4 class="pf-h">What stands out</h4>' + ins.map(insightCard).join('');
    h += '<p class="pf-foot">' + ICO.lock + ' Runs in this browser on example records. Memory only. Nothing is sent or posted.</p>';
    el.innerHTML = h; bind(el);
  }
  function name(id) { return byAgent[id] ? byAgent[id].name : id; }
  function ctx() { return { P: window.P, profile: profile, facts: facts, redact: redact, setup: setupInfo(), agent: agent, S: S }; }
  function intel() { var R = window.PF_INTEL || {}; return (R[agent.id] || (R._generic && R._generic(agent, window.P))) || {}; }

  /* ----- Automations ----- */
  function autoCard(a, i, compact) {
    return '<div class="pf-card pf-auto"><div class="pf-row"><div><b>' + esc(a.name) + '</b><small class="pf-sub">' + esc(a.line) + '</small></div>' +
      '<span class="pf-save" title="' + esc(a.saves[1]) + '">Saves ~' + esc(a.saves[0]) + ' <i>est.</i></span></div>' +
      (compact ? '' : '<p class="pf-research"><b>Why this one:</b> ' + esc(a.research) + '</p>') +
      '<button class="pf-btn pri" data-act="run" data-i="' + i + '">Run on example records</button></div>';
  }
  function renderAutos(el) {
    var I = intel(), list = I.autos || [];
    el.innerHTML = (list.length ? list.map(function (a, i) { return autoCard(a, i, false); }).join('') : '<p class="pf-mute">No automations for this agent yet.</p>') +
      '<p class="pf-foot">Time saved is an estimate from the basis shown on each card, over example data.</p>';
    bind(el);
  }
  function runAuto(i) {
    var a = (intel().autos || [])[i]; if (!a) return;
    var res = a.run(ctx());
    audit('Ran “' + a.name + '” on example records', 'run');
    var el = $('#pf-body');
    var h = '<button class="pf-link" data-act="back">← All automations</button><div class="pf-card"><h3>' + esc(a.name) + '</h3><p class="pf-sub">' + esc(a.line) + '</p>' +
      '<div class="pf-steps">' + res.steps.map(function (s, k) { return '<div class="pf-step" style="animation-delay:' + (k * 90) + 'ms"><i>' + (k + 1) + '</i><span>' + esc(s) + '</span></div>'; }).join('') + '</div>' +
      (res.sources && res.sources.length ? '<div class="pf-src"><small class="pf-k">Sources</small>' + res.sources.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="pf-save big">Saves ~' + esc(a.saves[0]) + ' <i>estimate</i><small>' + esc(a.saves[1]) + '</small></div></div>' +
      '<h4 class="pf-h">' + res.outputs.length + ' drafts to review</h4>' + res.outputs.map(outCard).join('') +
      (res.outputs.length > 1 ? '<button class="pf-btn" data-act="approve-all">Approve all that need no write access</button>' : '');
    el.innerHTML = h; UI.lastRun = res; bind(el); el.scrollTop = 0;
  }
  function outCard(o) {
    var ap = approved(o.id), half = S.approvals[o.id] && !S.approvals[o.id].done;
    var need = o.needs ? o.needs.split(':') : null, conn = need ? connById(need[0]) : null, sc = need ? conn[4].filter(function (x) { return x[0] === need[1]; })[0] : null;
    var red = redact(S.edits[o.id] != null ? S.edits[o.id] : o.text);
    return '<div class="pf-card pf-out' + (ap ? ' ok' : '') + '" data-out="' + esc(o.id) + '"><div class="pf-row"><b>' + esc(o.title) + '</b><span class="pf-st">' + (ap ? ICO.ok + 'Approved · not sent' : half ? 'Needs second approver' : 'Draft') + '</span></div>' +
      (o.to ? '<small class="pf-sub">' + esc(o.to) + '</small>' : '') +
      '<textarea class="pf-ta" aria-label="Edit draft: ' + esc(o.title) + '" rows="' + Math.min(10, Math.max(3, Math.ceil(red.text.length / 60))) + '">' + esc(red.text) + '</textarea>' +
      (red.hits.length ? '<p class="pf-red">' + ICO.lock + ' Hidden before drafting: ' + esc(uniq(red.hits).join(', ')) + '</p>' : '') +
      (o.used && o.used.length ? '<div class="pf-used"><small class="pf-k">Used from profile</small>' + o.used.map(function (u) { return '<span>' + esc(u) + '</span>'; }).join('') + '</div>' : '') +
      (o.why ? '<p class="pf-mute small">' + esc(o.why) + '</p>' : '') +
      '<div class="pf-row end">' + (sc ? '<small class="pf-need ' + (scopeOn(need[0], need[1]) ? 'on' : '') + '">Needs ' + esc(conn[1]) + ' · ' + esc(sc[1]) + '</small>' : '<small class="pf-need on">Read-only draft</small>') +
      '<button class="pf-btn ' + (ap ? '' : 'pri') + '" data-act="approve" data-id="' + esc(o.id) + '">' + (ap ? 'Undo' : 'Approve') + '</button></div></div>';
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function doApprove(id, card) {
    var o = (UI.lastRun && UI.lastRun.outputs || []).filter(function (x) { return x.id === id; })[0] || { id: id, title: id };
    if (approved(id)) { unapprove(id); rerunCard(o); return; }
    var ta = card && card.querySelector('textarea'); if (ta) S.edits[id] = ta.value;
    var r = approve(id, o.title, o.needs);
    if (r.blocked) {
      var sc = r.conn[4].filter(function (x) { return x[0] === r.scope; })[0];
      var box = document.createElement('div'); box.className = 'pf-ask';
      box.innerHTML = '<p>' + esc(r.conn[1]) + ' can’t <b>' + esc(sc[1].toLowerCase()) + '</b> yet. Allow it for this session? You can turn it off in Security.</p><div class="pf-row end"><button class="pf-btn" data-x="no">Not now</button><button class="pf-btn pri" data-x="yes">Allow and approve</button></div>';
      card.appendChild(box);
      box.querySelector('[data-x="no"]').onclick = function () { box.remove(); };
      box.querySelector('[data-x="yes"]').onclick = function () { setScope(r.conn[0], r.scope, true); approve(id, o.title, o.needs); rerunCard(o); toast('Approved. Nothing was posted.'); };
      box.querySelector('[data-x="yes"]').focus();
      return;
    }
    toast(r.half ? 'First approval recorded. A second approver is needed.' : 'Approved. Nothing was sent or posted.');
    rerunCard(o);
  }
  function rerunCard(o) { var c = $('[data-out="' + cssEsc(o.id) + '"]'); if (!c) return; var ta = c.querySelector('textarea'); var txt = ta ? ta.value : o.text; var o2 = Object.assign({}, o, { text: txt }); var tmp = document.createElement('div'); tmp.innerHTML = outCard(o2); var n = tmp.firstChild; c.replaceWith(n); bind(n); }
  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  /* ----- Insights ----- */
  function insightCard(x) {
    return '<div class="pf-card pf-ins"><div class="pf-row"><div><small class="pf-k">' + esc(x.kind || 'Insight') + '</small><b>' + esc(x.title) + '</b></div><span class="pf-val">' + esc(x.value) + '</span></div>' +
      (x.bars ? '<div class="pf-bars" role="img" aria-label="' + esc(x.title) + '">' + x.bars.map(function (b) { var max = Math.max.apply(null, x.bars.map(function (y) { return y[1]; })) || 1; return '<div><span>' + esc(b[0]) + '</span><i style="width:' + Math.round(b[1] / max * 100) + '%"></i><b>' + esc(b[2] || b[1]) + '</b></div>'; }).join('') + '</div>' : '') +
      '<ul class="pf-ev">' + x.evidence.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' +
      '<p class="pf-act"><b>Suggested:</b> ' + esc(x.action) + '</p><small class="pf-est">Estimate over example data</small></div>';
  }
  function renderInsights(el) {
    var I = intel(), list = I.insights ? I.insights(ctx()) : [];
    el.innerHTML = list.length ? list.map(insightCard).join('') : '<p class="pf-mute">No insights yet.</p>';
  }

  /* ----- Profile ----- */
  function renderProfile(el) {
    var p = profile(), team = S.active !== 'person';
    var fld = function (k, l, multi) { var v = p[k]; if (Array.isArray(v)) v = v.join(', '); return '<label class="pf-f"><span>' + l + '</span>' + (multi ? '<textarea data-pf="' + k + '" rows="3">' + esc(v || '') + '</textarea>' : '<input data-pf="' + k + '" value="' + esc(v || '') + '">') + '</label>'; };
    var h = '<div class="pf-seg" role="tablist" aria-label="Profile type">' + [['person', 'Person'], ['company', 'Company'], ['team', 'Team']].map(function (x) { return '<button role="tab" aria-selected="' + (S.active === x[0]) + '" data-prof="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<p class="pf-mute small">One profile every agent reads: replies, meeting answers, outreach, proposals, applications and Front Desk answers. Drafts list the facts they used.</p>' +
      '<div class="pf-card">' + fld('name', 'Name') + fld('headline', 'Headline') + fld('about', 'About', true) + fld('skills', 'Skills (comma separated)') + fld('services', 'Services') + fld('tone', 'Tone of voice') +
      '<div class="pf-2">' + fld('hours', 'Working hours') + fld('timezone', 'Time zone') + '</div><div class="pf-2">' + fld('location', 'Location') + (S.active === 'person' ? fld('rate', 'Rate') : fld('signoff', 'Sign-off')) + '</div>' +
      (S.active === 'person' ? '<div class="pf-2">' + fld('availability', 'Availability') + fld('experience', 'Experience') + '</div>' : '') +
      (p.rates ? '<div class="pf-f"><span>Pricing</span><table class="pf-tb">' + p.rates.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div>' : '') + '</div>';
    h += '<h4 class="pf-h">Add from your CV, portfolio or LinkedIn</h4><div class="pf-card"><div class="pf-drop">' +
      '<label class="pf-btn">CV or resume<input type="file" id="pf-cv" accept=".pdf,.docx,.txt,.md" hidden></label>' +
      '<label class="pf-btn">Portfolio file<input type="file" id="pf-pf" accept=".pdf,.docx,.txt" hidden></label>' +
      '<label class="pf-btn">LinkedIn data export<input type="file" id="pf-li" accept=".zip,.csv" hidden></label></div>' +
      '<label class="pf-f"><span>Or paste your LinkedIn profile text</span><textarea id="pf-paste" rows="3" placeholder="Paste the About, Experience and Skills sections"></textarea></label>' +
      '<div class="pf-row"><label class="pf-f grow"><span>Portfolio link</span><input id="pf-url" placeholder="https://" value="' + esc((p.links && p.links.portfolio) || '') + '"></label><button class="pf-btn" data-act="read-paste">Read pasted text</button></div>' +
      '<p class="pf-mute small">Files are read in this browser and kept in memory only. A portfolio link is saved as a link; reading another website needs a server, because browsers block it.</p>' +
      '<div id="pf-extract">' + extractHtml() + '</div></div>';
    if (team) {
      h += '<h4 class="pf-h">Members and roles</h4><div class="pf-card"><table class="pf-tb"><thead><tr><th>Member</th><th>Role</th></tr></thead><tbody>' +
        S.members.map(function (m, i) { return '<tr><td><b>' + esc(m[0]) + '</b><small>' + esc(m[2]) + ' · ' + esc(m[3]) + '</small></td><td><select data-mem="' + i + '" aria-label="Role for ' + esc(m[0]) + '">' + Object.keys(S.roles).map(function (r) { return '<option' + (r === m[1] ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></td></tr>'; }).join('') + '</tbody></table>' +
        '<div class="pf-row"><input id="pf-inv" placeholder="name@company.example" aria-label="Invite email"><select id="pf-invr" aria-label="Invite role">' + Object.keys(S.roles).map(function (r) { return '<option' + (r === 'Member' ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select><button class="pf-btn" data-act="invite">Draft invite</button></div>' +
        (S.invites.length ? '<p class="pf-mute small">Invites drafted (not sent): ' + S.invites.map(function (x) { return esc(x[0]) + ' as ' + esc(x[1]); }).join(', ') + '</p>' : '') + '</div>' +
        '<h4 class="pf-h">What each role can do</h4><div class="pf-card pf-scroll-x"><table class="pf-tb pf-perm"><thead><tr><th>Permission</th>' + Object.keys(S.roles).map(function (r) { return '<th>' + r + '</th>'; }).join('') + '</tr></thead><tbody>' +
        D.perms.map(function (pm) { return '<tr><td>' + esc(pm) + '</td>' + Object.keys(S.roles).map(function (r) { var has = S.roles[r].indexOf(pm) >= 0; return '<td><input type="checkbox" aria-label="' + esc(r + ': ' + pm) + '" data-perm="' + esc(r) + '|' + esc(pm) + '"' + (has ? ' checked' : '') + (r === 'Owner' ? ' disabled' : '') + '></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
        '<h4 class="pf-h">Shared inbox rules and routing</h4><div class="pf-card">' + S.rules.map(function (x, i) { return '<label class="pf-rule"><input type="checkbox" data-rule="' + i + '"' + (x.on ? ' checked' : '') + '><span><b>' + esc(x.r[0]) + '</b><small>' + esc(x.r[1]) + ' · by ' + esc(x.r[2]) + '</small></span></label>'; }).join('') + '</div>';
    }
    el.innerHTML = h; bind(el);
    $$('[data-pf]', el).forEach(function (inp) { inp.addEventListener('change', function () { var k = inp.dataset.pf, v = inp.value; if (/skills|services|languages/.test(k)) v = v.split(',').map(function (x) { return x.trim(); }).filter(Boolean); profile()[k] = v; if (k === 'tone') profile()._toneEdited = true; audit('Edited profile · ' + k, 'profile'); emit('profile'); toast('Profile updated. Every agent uses it now.'); }); });
    $$('[data-prof]', el).forEach(function (b) { b.addEventListener('click', function () { S.active = b.dataset.prof; emit('profile'); render(); }); });
    $$('[data-mem]', el).forEach(function (s) { s.addEventListener('change', function () { var m = S.members[+s.dataset.mem]; m[1] = s.value; audit('Changed role · ' + m[0] + ' → ' + s.value, 'scope'); }); });
    $$('[data-perm]', el).forEach(function (c) { c.addEventListener('change', function () { var p2 = c.dataset.perm.split('|'), list = S.roles[p2[0]]; if (c.checked) { if (list.indexOf(p2[1]) < 0) list.push(p2[1]); } else S.roles[p2[0]] = list.filter(function (x) { return x !== p2[1]; }); audit((c.checked ? 'Granted ' : 'Removed ') + p2[0] + ' · ' + p2[1], 'scope'); }); });
    $$('[data-rule]', el).forEach(function (c) { c.addEventListener('change', function () { S.rules[+c.dataset.rule].on = c.checked; audit((c.checked ? 'Turned on' : 'Turned off') + ' rule · ' + S.rules[+c.dataset.rule].r[0], 'scope'); }); });
    [['#pf-cv', 'CV'], ['#pf-pf', 'Portfolio'], ['#pf-li', 'LinkedIn export']].forEach(function (x) { var f = $(x[0], el); if (f) f.addEventListener('change', function () { if (f.files[0]) ingest(f.files[0], x[1]); f.value = ''; }); });
    var url = $('#pf-url', el); if (url) url.addEventListener('change', function () { var v = url.value.trim(); if (v && !/^https?:\/\/[^\s.]+\.[^\s]+$/.test(v)) { toast('That doesn’t look like a web address.'); return; } profile().links = profile().links || {}; profile().links.portfolio = v; audit('Saved portfolio link', 'profile'); });
  }
  function extractHtml() {
    var X = S.extracted; if (!X.length) return '';
    return '<div class="pf-ex"><small class="pf-k">' + esc(X.src) + ': found ' + X.length + ' facts. Pick what to add.</small>' + X.map(function (f, i) {
      var v = Array.isArray(f[2]) ? f[2].join(', ') : f[2];
      return f[0] === '_private' ? '<p class="pf-red">' + ICO.lock + ' ' + esc(v) + '</p>' : '<label class="pf-rule"><input type="checkbox" data-ex="' + i + '" checked><span><b>' + esc(f[1]) + '</b><small>' + esc(v) + '</small></span></label>';
    }).join('') + '<button class="pf-btn pri" data-act="apply-ex">Add selected to profile</button></div>';
  }
  function ingest(file, src) {
    var box = $('#pf-extract'); if (box) box.innerHTML = '<p class="pf-mute">Reading ' + esc(file.name) + ' in this browser…</p>';
    if (file.size > 15e6) { box.innerHTML = '<p class="pf-warn">That file is over 15 MB. Try a smaller export or paste the text.</p>'; return; }
    readFile(file).then(function (r) {
      var f = extractFacts(r.text, r.kind, r.files);
      if (!f.filter(function (x) { return x[0] !== '_private'; }).length) { S.extracted = []; box.innerHTML = '<p class="pf-warn">' + (r.text.replace(/\s/g, '').length < 40 ? 'No readable text in ' + esc(file.name) + '. If it’s a scanned image, paste the text instead. Reading scans needs text recognition on a server.' : 'Read ' + esc(file.name) + ' but found no profile facts. Paste the sections you want used.') + '</p>'; audit('Read ' + src + ' (' + file.name + '): nothing usable', 'profile'); return; }
      S.extracted = f; S.extracted.src = src + ' · ' + file.name; box.innerHTML = extractHtml(); bind(box);
      audit('Read ' + src + ' in memory (' + file.name + ')', 'profile');
      profile().sources = (profile().sources || []).concat([src + ' · ' + file.name]);
    }).catch(function (e) { box.innerHTML = '<p class="pf-warn">Couldn’t read ' + esc(file.name) + '. ' + (/zip/.test(e.message) ? 'It isn’t a valid DOCX or ZIP file.' : 'The file may be damaged or password-protected.') + ' Paste the text instead.</p>'; audit('Could not read ' + file.name, 'profile'); });
  }

  /* ----- Connections ----- */
  var CF = { q: '', cat: 'Suggested' };
  function renderConns(el) {
    var info = setupInfo(), suggested = (info ? info.conns : []).concat((intel().conns || []));
    var cats = ['Suggested', 'All'].concat(uniq(D.connections.map(function (c) { return c[2]; })));
    var list = D.connections.filter(function (c) {
      var q = CF.q.toLowerCase();
      if (q && (c[1] + ' ' + c[2]).toLowerCase().indexOf(q) < 0) return false;
      if (CF.cat === 'Suggested') return suggested.indexOf(c[0]) >= 0 || !suggested.length;
      return CF.cat === 'All' || c[2] === CF.cat;
    });
    el.innerHTML = '<div class="pf-search"><input id="pf-cq" placeholder="Search ' + D.connections.length + ' apps" aria-label="Search apps" value="' + esc(CF.q) + '"></div>' +
      '<div class="pf-chips" role="tablist" aria-label="App categories">' + cats.map(function (c) { return '<button class="pf-chip' + (c === CF.cat ? ' on' : '') + '" data-cat="' + esc(c) + '" aria-pressed="' + (c === CF.cat) + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '<div class="pf-grid">' + (list.length ? list.map(connCard).join('') : '<p class="pf-mute">No apps match.</p>') + '</div>' +
      '<details class="pf-how"><summary>How connecting works</summary><p>These are example connections on example records. A real link uses each app’s official sign-in (OAuth) and a small server that keeps the app secret and tokens out of the page. Jira, for example, needs an Atlassian OAuth app plus that server, because Jira doesn’t accept direct calls from a web page on another site. Where an app has no API for this (Signal, LinkedIn messages, most job sites), the card says what works instead.</p></details>';
    var q = $('#pf-cq', el); q.addEventListener('input', function () { CF.q = q.value; var pos = q.selectionStart; renderConns(el); var q2 = $('#pf-cq', el); q2.focus(); q2.setSelectionRange(pos, pos); });
    $$('[data-cat]', el).forEach(function (b) { b.addEventListener('click', function () { CF.cat = b.dataset.cat; renderConns(el); }); });
    $$('[data-scope]', el).forEach(function (c) { c.addEventListener('change', function () { var p = c.dataset.scope.split(':'); setScope(p[0], p[1], c.checked); }); });
  }
  function connCard(c) {
    return '<div class="pf-conn"><div class="pf-row"><span class="pf-mark" aria-hidden="true">' + esc(c[3]) + '</span><div class="grow"><b>' + esc(c[1]) + '</b><small>' + esc(c[2]) + ' · Example connection</small></div></div>' +
      '<div class="pf-scopes">' + c[4].map(function (s) { var id = c[0] + ':' + s[0]; return '<label class="pf-scope"><input type="checkbox" data-scope="' + id + '"' + (scopeOn(c[0], s[0]) ? ' checked' : '') + '><span>' + esc(s[1]) + '</span><em class="' + (s[2] ? 'w' : 'r') + '">' + (s[2] ? 'write' : 'read') + '</em></label>'; }).join('') + '</div>' +
      '<small class="pf-hownote">' + esc(c[5]) + '</small></div>';
  }

  /* ----- Security ----- */
  var SF = { kind: 'all' };
  function renderSecurity(el) {
    var on = Object.keys(S.scopes).filter(function (k) { return S.scopes[k]; }), writes = on.filter(function (k) { var p = k.split(':'), c = connById(p[0]); var s = c && c[4].filter(function (x) { return x[0] === p[1]; })[0]; return s && s[2]; });
    var log = S.audit.filter(function (a) { return SF.kind === 'all' || a.kind === SF.kind; });
    el.innerHTML = '<div class="pf-card"><div class="pf-kpis"><div><b>' + on.length + '</b><small>scopes allowed</small></div><div><b>' + writes.length + '</b><small>write scopes</small></div><div><b>' + Object.keys(S.approvals).filter(function (k) { return S.approvals[k].done; }).length + '</b><small>approvals</small></div><div><b>' + S.audit.length + '</b><small>audit entries</small></div></div>' +
      '<ul class="pf-sec">' +
      '<li><b>Approval for every write.</b> Replies, comments, work logs, invites and status changes are drafts until a person approves. Approving here only records it; nothing is sent or posted.</li>' +
      '<li><b>Least privilege.</b> Read scopes for suggested apps; every write scope starts off and asks first.</li>' +
      '<li><b>Redaction first.</b> Card numbers, expiry dates, passwords, one-time codes, API keys, IBANs and ID numbers are hidden before any agent drafts with the text.</li>' +
      '<li><b>Memory only.</b> Nothing is stored on this device. Closing the page clears it.' + (agent.id === 'relay' ? ' Relay also serializes each draft with Avro and encrypts it with AES-256-GCM in memory.' : '') + '</li>' +
      '<li><b>No keys in the page.</b> Real connections keep secrets on a server.</li></ul>' +
      '<label class="pf-rule"><input type="checkbox" id="pf-2p"' + (S.twoPerson ? ' checked' : '') + '><span><b>Two-person approval for writes</b><small>Recommended for enterprise. A second approver must confirm.</small></span></label></div>' +
      '<h4 class="pf-h">Try redaction</h4><div class="pf-card"><textarea id="pf-rt" rows="3" aria-label="Text to redact">My card is 4242 4242 4242 4242 exp 08/28 and the staging key is sk_live_51Hx9QeTqLmN</textarea><div id="pf-ro" class="pf-ro"></div></div>' +
      '<h4 class="pf-h">Audit trail</h4><div class="pf-chips">' + [['all', 'All'], ['run', 'Runs'], ['draft', 'Drafts'], ['approve', 'Approvals'], ['scope', 'Permissions'], ['profile', 'Profile'], ['read', 'Reads']].map(function (k) { return '<button class="pf-chip' + (SF.kind === k[0] ? ' on' : '') + '" data-ak="' + k[0] + '" aria-pressed="' + (SF.kind === k[0]) + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pf-card pf-log">' + (log.length ? log.slice(0, 80).map(function (a) { return '<div><time>' + esc(a.t) + '</time><span><b>' + esc(a.agent) + '</b> ' + esc(a.text) + '</span></div>'; }).join('') : '<p class="pf-mute">Nothing yet. Every read, draft, approval and permission change appears here.</p>') + '</div>' +
      '<button class="pf-btn danger" data-act="wipe">Delete everything in this session</button>';
    var rt = $('#pf-rt', el), ro = $('#pf-ro', el); var paint = function () { var r = redact(rt.value); ro.innerHTML = '<small class="pf-k">What agents see</small><p>' + esc(r.text) + '</p>' + (r.hits.length ? '<small class="pf-red">' + ICO.lock + ' Hidden: ' + esc(uniq(r.hits).join(', ')) + '</small>' : '<small class="pf-mute">Nothing to hide.</small>'); }; rt.addEventListener('input', paint); paint();
    $('#pf-2p', el).addEventListener('change', function () { S.twoPerson = this.checked; audit((this.checked ? 'Turned on' : 'Turned off') + ' two-person approval', 'scope'); });
    $$('[data-ak]', el).forEach(function (b) { b.addEventListener('click', function () { SF.kind = b.dataset.ak; renderSecurity(el); }); });
    bind(el);
  }

  /* ----- Hand-offs ----- */
  function renderHandoffs(el) {
    var N = window.PF_NET || { edges: [], chains: [] };
    var out = N.edges.filter(function (e) { return e[0] === agent.id; }), inn = N.edges.filter(function (e) { return e[1] === agent.id; });
    var chains = N.chains.filter(function (c) { return c.steps.some(function (s) { return s.a === agent.id; }); });
    var link = function (id) { var a = byAgent[id]; return a ? '<a href="' + esc(ROOT + a.href) + '">' + esc(a.name) + '</a>' : esc(id); };
    el.innerHTML = '<p class="pf-mute small">Agents pass work to each other. Every hand-off is a draft a person approves.</p>' +
      '<h4 class="pf-h">' + esc(agent.name) + ' hands to</h4><div class="pf-card">' + (out.length ? out.map(function (e) { return '<div class="pf-ho">→ ' + link(e[1]) + '<small>' + esc(e[2]) + '</small></div>'; }).join('') : '<p class="pf-mute">No outgoing hand-offs.</p>') + '</div>' +
      '<h4 class="pf-h">Receives from</h4><div class="pf-card">' + (inn.length ? inn.map(function (e) { return '<div class="pf-ho">← ' + link(e[0]) + '<small>' + esc(e[2]) + '</small></div>'; }).join('') : '<p class="pf-mute">Starts work on its own.</p>') + '</div>' +
      (chains.length ? '<h4 class="pf-h">Chains with ' + esc(agent.name) + '</h4>' + chains.map(function (c) { return '<a class="pf-card pf-chain" href="' + esc(ROOT + 'network/index.html?run=' + c.id) + '"><b>' + esc(c.name) + '</b><small>' + c.steps.map(function (s) { return esc(name(s.a)); }).join(' → ') + '</small></a>'; }).join('') : '') +
      '<a class="pf-btn pri" href="' + esc(ROOT + 'network/index.html?focus=' + agent.id) + '">Open the agent network</a>';
  }

  /* ----- onboarding ----- */
  var OB = { step: 0, kind: null, ind: null, q: '', custom: {} };
  function openOnb() { lastFocus = document.activeElement; var s = S.setup; OB = { step: 0, kind: s ? s.kind : null, ind: s ? s.industry : null, q: '', custom: s ? clone(s.custom || {}) : {} }; $('#pf-onb').hidden = false; paintOnb(); }
  function closeOnb() { $('#pf-onb').hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function paintOnb() {
    var m = $('#pf-onb'), h = '<div class="pf-mbox"><header class="pf-dh"><div><small>Step ' + (OB.step + 1) + ' of ' + (OB.kind === 'team' || OB.kind === 'enterprise' || OB.kind === 'small' ? 4 : 3) + '</small><h2 id="pf-onb-title">' + ['Who is this workspace for?', 'What work do you do?', 'Recommended for you', 'Team setup'][OB.step] + '</h2></div><button class="pf-icon" data-ob="close" aria-label="Close setup">' + ICO.x + '</button></header><div class="pf-mbody">';
    if (OB.step === 0) h += '<div class="pf-kinds">' + D.kinds.map(function (k) { return '<button class="pf-kind' + (OB.kind === k.id ? ' on' : '') + '" data-kind="' + k.id + '" aria-pressed="' + (OB.kind === k.id) + '"><b>' + esc(k.name) + '</b><small>' + esc(k.line) + '</small></button>'; }).join('') + '</div>';
    if (OB.step === 1) {
      var q = OB.q.toLowerCase(), list = D.industries.filter(function (x) { return !q || x.name.toLowerCase().indexOf(q) >= 0 || x.id.indexOf(q) >= 0; });
      h += '<input class="pf-in" id="pf-iq" placeholder="Search, e.g. recruiting, clinic, e-commerce" aria-label="Search professions" value="' + esc(OB.q) + '"><div class="pf-inds" role="listbox" aria-label="Professions">' + (list.length ? list.map(function (x) { return '<button role="option" aria-selected="' + (OB.ind === x.id) + '" class="pf-ind' + (OB.ind === x.id ? ' on' : '') + '" data-ind="' + x.id + '">' + esc(x.name) + '</button>'; }).join('') : '<p class="pf-mute">No match. Pick the closest, or “Agency or consulting” for general client work.</p>') + '</div>';
    }
    if (OB.step === 2) {
      S.setup = S.setup || null; var prev = S.setup; S.setup = { kind: OB.kind, industry: OB.ind, custom: OB.custom }; var info = setupInfo(); S.setup = prev;
      h += '<p class="pf-mute">Picked from your answers. Untick anything you don’t want.</p><h4 class="pf-h">Agents</h4>' + info.allAgents.map(function (a) { var k = 'a:' + a[0]; return '<label class="pf-rule"><input type="checkbox" data-cus="' + k + '"' + (OB.custom[k] === false ? '' : ' checked') + '><span><b>' + esc(name(a[0])) + '</b><small>' + esc(a[1]) + '</small></span></label>'; }).join('') +
        '<h4 class="pf-h">Chains</h4><p class="pf-small">' + info.chains.map(function (c) { var ch = (window.PF_NET && PF_NET.chains.filter(function (x) { return x.id === c; })[0]); return esc(ch ? ch.name : c); }).join(' · ') + '</p>' +
        '<h4 class="pf-h">Automations to start with</h4><p class="pf-small">' + info.autos.map(function (a) { return esc(D.autos[a] || a); }).join(' · ') + '</p>' +
        '<h4 class="pf-h">Apps to connect</h4><p class="pf-small">' + info.conns.map(function (c) { var x = connById(c); return esc(x ? x[1] : c); }).join(' · ') + ' <span class="pf-mute">(read-only to start)</span></p>' +
        '<h4 class="pf-h">Insights on your home screen</h4><p class="pf-small">' + info.insights.map(function (i) { return esc(D.insightNames[i] || i); }).join(' · ') + '</p>' +
        '<label class="pf-f"><span>Reply tone</span><input id="pf-tone" value="' + esc(OB.custom.tone || info.ind.tone) + '"></label>' +
        '<p class="pf-mute small">Home screen: ' + esc({ autopilot: 'Autopilot', mail: 'Mail', briefing: 'Briefing', jobs: 'Jobs', work: 'Work' }[info.home]) + (info.enterprise ? ' · Two-person approval on' : '') + '.</p>';
    }
    if (OB.step === 3) {
      h += '<p class="pf-mute">Invite people with a role, then pick how the shared inbox routes messages. Invites are drafts; nothing is sent.</p>' +
        '<div class="pf-row"><input class="pf-in" id="pf-oinv" placeholder="name@company.example" aria-label="Invite email"><select id="pf-oinvr" aria-label="Role"><option>Admin</option><option selected>Member</option><option>Viewer</option></select><button class="pf-btn" data-ob="inv">Add</button></div>' +
        (S.invites.length ? '<p class="pf-small">' + S.invites.map(function (x) { return esc(x[0]) + ' · ' + esc(x[1]); }).join('<br>') + '</p>' : '') +
        '<h4 class="pf-h">Routing</h4>' + S.rules.map(function (x, i) { return '<label class="pf-rule"><input type="checkbox" data-orule="' + i + '"' + (x.on ? ' checked' : '') + '><span><b>' + esc(x.r[0]) + '</b><small>' + esc(x.r[1]) + '</small></span></label>'; }).join('');
    }
    var last = OB.step === 2 && !(OB.kind === 'team' || OB.kind === 'enterprise' || OB.kind === 'small') || OB.step === 3;
    h += '</div><footer class="pf-mfoot">' + (OB.step ? '<button class="pf-btn" data-ob="back">Back</button>' : '<span></span>') +
      '<button class="pf-btn pri" data-ob="next"' + ((OB.step === 0 && !OB.kind) || (OB.step === 1 && !OB.ind) ? ' disabled' : '') + '>' + (last ? 'Use this setup' : 'Continue') + '</button></footer></div>';
    m.innerHTML = h;
    $$('[data-kind]', m).forEach(function (b) { b.onclick = function () { OB.kind = b.dataset.kind; paintOnb(); $('[data-ob="next"]', m).focus(); }; });
    $$('[data-ind]', m).forEach(function (b) { b.onclick = function () { OB.ind = b.dataset.ind; paintOnb(); $('[data-ob="next"]', m).focus(); }; });
    var iq = $('#pf-iq', m); if (iq) { iq.oninput = function () { OB.q = iq.value; var p = iq.selectionStart; paintOnb(); var n = $('#pf-iq', m); n.focus(); n.setSelectionRange(p, p); }; }
    $$('[data-cus]', m).forEach(function (c) { c.onchange = function () { OB.custom[c.dataset.cus] = c.checked; }; });
    var tone = $('#pf-tone', m); if (tone) tone.onchange = function () { OB.custom.tone = tone.value; };
    $$('[data-orule]', m).forEach(function (c) { c.onchange = function () { S.rules[+c.dataset.orule].on = c.checked; }; });
    $$('[data-ob]', m).forEach(function (b) { b.onclick = function () {
      var a = b.dataset.ob;
      if (a === 'close') return closeOnb();
      if (a === 'back') { OB.step--; return paintOnb(); }
      if (a === 'inv') { var e = $('#pf-oinv', m).value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { toast('Enter an email address'); return; } S.invites.push([e, $('#pf-oinvr', m).value]); audit('Drafted invite for ' + e + ' (not sent)', 'draft'); return paintOnb(); }
      if (a === 'next') { if (tone) OB.custom.tone = tone.value; if (!last) { OB.step++; return paintOnb(); } applySetup(OB.kind, OB.ind, OB.custom); closeOnb(); toast('Workspace set up. Change it any time.'); if (UI.open) render(); }
    }; });
    setTimeout(function () { var f = $('.pf-kind.on, .pf-ind.on, #pf-iq, .pf-kind, [data-ob="next"]', m); if (f && OB.step < 2) f.focus(); else { var n = $('[data-ob="next"]', m); if (n) n.focus(); } }, 20);
  }

  /* ----- shared bindings ----- */
  function bind(el) {
    $$('[data-act]', el).forEach(function (b) { b.onclick = function (e) {
      var a = b.dataset.act;
      if (a === 'onb') openOnb();
      else if (a === 'run') runAuto(+b.dataset.i);
      else if (a === 'back') setTab('autos');
      else if (a === 'approve') doApprove(b.dataset.id, b.closest('.pf-out'));
      else if (a === 'approve-all') { (UI.lastRun.outputs || []).forEach(function (o) { if (!o.needs && !approved(o.id)) { var c = $('[data-out="' + cssEsc(o.id) + '"]'); var ta = c && c.querySelector('textarea'); if (ta) S.edits[o.id] = ta.value; approve(o.id, o.title); rerunCard(o); } }); toast('Approved the read-only drafts. Nothing was sent.'); }
      else if (a === 'apply-ex') { var p = profile(); $$('[data-ex]', el).forEach(function (c) { if (!c.checked) return; var f = S.extracted[+c.dataset.ex]; var k = f[0] === 'headline2' ? 'headline' : f[0]; if (k === 'skills') p.skills = uniq((p.skills || []).concat(f[2])); else if (k === 'languages') p.languages = f[2]; else p[k] = f[2]; }); S.extracted = []; audit('Added extracted facts to profile', 'profile'); emit('profile'); toast('Added to your profile'); render(); }
      else if (a === 'read-paste') { var t = $('#pf-paste').value; var f2 = extractFacts(t, 'text'); var box = $('#pf-extract'); if (!f2.filter(function (x) { return x[0] !== '_private'; }).length) { box.innerHTML = '<p class="pf-warn">' + (t.trim() ? 'Couldn’t find profile facts in that text. Include your headline, skills or experience.' : 'Paste some text first.') + '</p>'; return; } S.extracted = f2; S.extracted.src = 'Pasted LinkedIn text'; box.innerHTML = extractHtml(); bind(box); audit('Read pasted profile text in memory', 'profile'); }
      else if (a === 'invite') { var e2 = $('#pf-inv').value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e2)) { toast('Enter an email address'); return; } S.invites.push([e2, $('#pf-invr').value]); audit('Drafted invite for ' + e2 + ' (not sent)', 'draft'); render(); }
      else if (a === 'wipe') { var keep = S.listeners; var f3 = fresh(); Object.keys(f3).forEach(function (k) { S[k] = f3[k]; }); S.listeners = keep; emit('wipe'); toast('Session cleared'); render(); }
    }; });
  }

  window.Platform = { state: S, inHub: inHub, agent: agent, agents: byAgent, audit: audit, redact: redact, profile: profile, facts: facts, setup: setupInfo, applySetup: applySetup, approve: approve, approved: approved, unapprove: unapprove,
    scopeOn: scopeOn, setScope: setScope, connById: connById, on: on, emit: emit, open: function (t) { mountShell(); openDrawer(t); }, onboard: function () { mountShell(); openOnb(); }, toast: toast, esc: esc, root: ROOT,
    render: { profile: renderProfile, conns: renderConns, security: renderSecurity, insights: renderInsights, autos: renderAutos, out: outCard, insight: insightCard, bind: bind },
    readFile: readFile, extractFacts: extractFacts };
  function boot() { mountShell(); if (/[?&]onboard=1/.test(location.search)) openOnb(); var m = /[?&]pf=([a-z]+)/.exec(location.search); if (m) openDrawer(m[1]); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
