/* Relay work engine. Pure functions over the example records in work-data.js.
   Reads chats, matches them to Jira tickets without a ticket key, works out status, remaining work and a dated estimate,
   finds routes and meeting slots, tracks promises, and drafts replies and write-backs. Nothing here touches the network. */
(function (root) {
  var W = root.RELAY_WORK; if (!W) return;
  var STOP = ' the a an and or but to of in on at for with from by is are was were be been it its this that these those i im i’m you your we our us me my he she they them his her their can could would should will shall do does did any some just still again also there here what when where which who how why not no yes ok okay hi hello hey thanks thank please morning team alex get got going go know let make sure today tomorrow week weekend before after about into than then so as if all one two three four five more most very much many able well need needs want new now ';
  var STOPSET = {}; STOP.split(' ').forEach(function (w) { if (w) STOPSET[w] = 1; });
  /* words people use vs words tickets use */
  var SYN = {
    checkout: ['pay', 'paying', 'payment', 'payments', 'checkout', 'card', 'cards', 'saved', 'saved-card', 'transaction', 'complete', 'completed'],
    login: ['login', 'log', 'sign', 'signin', 'sign-in', 'auth', 'password', 'reset', 'loop', 'spinner', 'locked'],
    export: ['export', 'download', 'csv', 'list', 'lists', 'client', 'clients', 'spreadsheet', 'rows'],
    printer: ['printer', 'print', 'printing', 'receipt', 'receipts', 'offline'],
    loyalty: ['loyalty', 'points', 'rewards', 'stamps'],
    refund: ['refund', 'refunds', 'return', 'money back'],
    menu: ['menu', 'images', 'photos', 'slow', 'loading'],
    applepay: ['apple', 'safari', 'applepay']
  };
  var CANON = {}; Object.keys(SYN).forEach(function (k) { SYN[k].forEach(function (w) { (CANON[w] = CANON[w] || []).push(k); }); });
  function stem(w) { if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3); else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2); else if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1); return w; }
  function toks(s) {
    var out = []; String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9#\-\s]/g, ' ').split(/\s+/).forEach(function (w) {
      w = w.replace(/^-+|-+$/g, ''); if (!w || STOPSET[w] || w.length < 3) return;
      out.push(stem(w)); (CANON[w] || []).forEach(function (c) { out.push('§' + c); });
    }); return out;
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function byKey(k) { return W.jira.filter(function (j) { return j.key === k; })[0]; }

  /* ---------- ticket matching (no ticket key needed) ---------- */
  var DOCS = W.jira.map(function (j) { return { j: j, t: uniq(toks([j.summary, j.labels.join(' '), j.labels.join(' '), (j.comments || []).map(function (c) { return c[2]; }).join(' '), (j.subtasks || []).map(function (s) { return s[0]; }).join(' ')].join(' '))) }; });
  var DF = {}; DOCS.forEach(function (d) { d.t.forEach(function (w) { DF[w] = (DF[w] || 0) + 1; }); });
  function idf(w) { return Math.log(1 + DOCS.length / (1 + (DF[w] || 0))) * (w.charAt(0) === '§' ? 1.6 : 1); }
  function orgInfo(org) { org = String(org || ''); if (!org) return null; var o = W.orgs[org]; if (o) return o; var k = Object.keys(W.orgs).filter(function (x) { return org.indexOf(x) === 0 || x.indexOf(org) === 0; })[0]; return k ? W.orgs[k] : null; }
  function match(text, org) {
    var keyHit = /\b([A-Z]{2,5}-\d{1,5})\b/.exec(text || ''); if (keyHit && byKey(keyHit[1])) return { list: [{ j: byKey(keyHit[1]), score: 99, conf: 0.99, why: ['Ticket key ' + keyHit[1] + ' is in the message'] }], ambiguous: false };
    var q = uniq(toks(text)), oi = orgInfo(org), regress = /\bagain\b|still|came back|back again/i.test(text || '');
    var res = DOCS.map(function (d) {
      var hits = q.filter(function (w) { return d.t.indexOf(w) >= 0; }), s = 0, why = [];
      hits.forEach(function (w) { s += idf(w); });
      var words = hits.filter(function (w) { return w.charAt(0) !== '§'; }); var topics = hits.filter(function (w) { return w.charAt(0) === '§'; }).map(function (w) { return w.slice(1); });
      if (topics.length) why.push('Same topic: ' + uniq(topics).join(', '));
      if (words.length) why.push('Shared words: ' + uniq(words).slice(0, 5).join(', '));
      if (/kiosk/i.test(text) && d.j.labels.indexOf('web') >= 0 && d.j.labels.indexOf('kiosk') < 0) { s *= 0.35; if (s > 1) why.push('Web-only ticket, but the message is about the kiosk'); }
      if (s > 0 && oi && oi.customer && d.j.customers.indexOf(oi.customer) >= 0) { s += 2.2; why.push(oi.customer + ' is listed as an affected customer'); }
      else if (oi && oi.project === d.j.project && s > 0) { s += 0.6; why.push('Sender’s project is ' + d.j.project); }
      if (d.j.status === 'Done') { s *= regress ? 0.9 : 0.55; if (regress && s > 2) why.push('Marked Done, but the message says it happened again'); }
      if (d.j.sprint === 'Sprint 24' && s > 0) s += 0.3;
      return { j: d.j, score: s, why: why };
    }).filter(function (r) { return r.score > 1.2; }).sort(function (a, z) { return z.score - a.score; });
    var top = res.length ? res[0].score : 0, sec = res[1] ? res[1].score : 0;
    res.forEach(function (r) { r.conf = Math.max(0.15, Math.min(0.97, r.score / (top + sec * 0.9 + 1.5) + 0.25 - (top < 4 ? 0.3 : 0))); });
    if (!res.length || top < 4) return { list: res.slice(0, 2), ambiguous: false, none: true };
    return { list: res.slice(0, 3), ambiguous: !!(res[1] && sec >= top * 0.78) };
  }

  /* ---------- calendar maths ---------- */
  var DAYS = ['Mon 7 Dec', 'Tue 8 Dec', 'Wed 9 Dec', 'Thu 10 Dec', 'Fri 11 Dec', 'Mon 14 Dec', 'Tue 15 Dec', 'Wed 16 Dec', 'Thu 17 Dec', 'Fri 18 Dec', 'Mon 21 Dec'];
  var DOW = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 4.5, sun: 4.8 };
  function dayLabel(i) { i = Math.max(0, Math.round(i)); return DAYS[Math.min(i, DAYS.length - 1)]; }
  function hm(h) { var H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H++; M = 0; } var ap = H >= 12 ? 'PM' : 'AM', h12 = H % 12 || 12; return h12 + ':' + (M < 10 ? '0' : '') + M + ' ' + ap; }
  /* deadline the sender cares about, in working-day index from Monday 7 Dec */
  function deadline(text) {
    var l = String(text || '').toLowerCase(), m;
    if (/weekend|saturday|sat\b/.test(l)) return { idx: 4.5, label: l.indexOf('sale') >= 0 ? 'the weekend sale (Sat 12 Dec)' : 'Saturday 12 Dec' };
    if ((m = /(monday|tuesday|wednesday|thursday|friday)/.exec(l))) { var i = DOW[m[1].slice(0, 3)]; var ctx = /board/.test(l) ? ' board meeting' : ''; return { idx: i, label: m[1].charAt(0).toUpperCase() + m[1].slice(1) + ' (' + dayLabel(i) + ')' + ctx }; }
    if (/this month|end of the month/.test(l)) return { idx: 18, label: 'the end of December' };
    if (/today|asap|urgent|now/.test(l)) return { idx: 0, label: 'today' };
    return null;
  }

  /* ---------- status, remaining work and estimate ---------- */
  function status(j) {
    var subs = j.subtasks || [], tot = 0, done = 0, left = [];
    subs.forEach(function (s) { tot += s[2]; if (s[1]) done += s[2]; else left.push(s); });
    var remaining = tot - done, cap = j.assignee && W.team[j.assignee] ? W.team[j.assignee].capacity : 0;
    var prs = W.github.filter(function (p) { return p.ticket === j.key; });
    var commits = W.commits.filter(function (c) { return c[3].indexOf(j.key) >= 0; });
    var last = (j.comments || [])[j.comments.length - 1];
    var blockers = (j.links && j.links.blockedBy || []).map(byKey).filter(Boolean);
    var risk = [], plan = null, lo, hi;
    if (j.status === 'Done') { lo = hi = 0; }
    else if (j.sprint === 'Backlog') { lo = hi = 99; risk.push('In the backlog, not planned in a sprint'); if (j.idleDays >= 7) risk.push('No movement for ' + j.idleDays + ' days'); }
    else {
      var effCap = cap || 5; lo = Math.ceil(remaining / effCap); hi = Math.ceil(remaining * 1.5 / effCap);
      if (!j.assignee) risk.push('Nobody owns it');
      blockers.forEach(function (b) {
        var wait = /(\d+)\s*(?:to|-|–)\s*(\d+)\s*working days/.exec((b.comments || []).map(function (c) { return c[2]; }).join(' '));
        var bLeft = (b.subtasks || []).filter(function (s) { return !s[1]; });
        var bStatus = status(b);
        var w0 = wait ? +wait[1] : bStatus.lo, w1 = wait ? +wait[2] : bStatus.hi;
        var notStarted = bLeft.length && bLeft[0][0].match(/request/i);
        risk.push('Blocked by ' + b.key + (b.assignee ? '' : ' (unassigned)') + (notStarted ? ', and the request hasn’t been made yet' : ''));
        lo += w0; hi += w1;
        /* look for a path that avoids the blocker: a subtask that works around it */
        var alt = bLeft.filter(function (s) { return /batch|split|paginate|workaround/i.test(s[0]); })[0];
        if (alt) { var altDays = Math.ceil((alt[2] + remaining) / effCap); plan = { text: alt[0] + ' (' + alt[2] + 'h) removes the wait on the partner', lo: altDays, hi: altDays + 1, task: alt[0], hours: alt[2] }; }
      });
      if (j.idleDays >= 7) risk.push('No movement for ' + j.idleDays + ' days');
      if (j.status === 'In review' && j.idleDays >= 2) risk.push('Waiting on review for ' + j.idleDays + ' days');
    }
    return { key: j.key, j: j, total: tot, done: done, remaining: remaining, pct: tot ? Math.round(done / tot * 100) : (j.status === 'Done' ? 100 : 0), left: left, prs: prs, commits: commits, last: last, blockers: blockers, risk: risk, plan: plan, lo: lo, hi: hi,
      etaText: j.status === 'Done' ? 'Done' : lo === 99 ? 'Not scheduled' : (lo === hi ? dayLabel(lo) : dayLabel(lo) + ' to ' + dayLabel(hi)) };
  }
  function verdict(st, dl) {
    if (!dl) return null; if (st.j.status === 'Done') return { level: 'ok', text: 'Already done' }; if (st.lo === 99) return { level: 'bad', text: 'Not planned, so it won’t be ready for ' + dl.label };
    if (st.hi <= dl.idx) return { level: 'ok', text: 'On track for ' + dl.label };
    if (st.lo <= dl.idx) return { level: 'warn', text: 'Tight for ' + dl.label };
    if (st.plan && st.plan.hi <= dl.idx + 0.01) return { level: 'warn', text: 'Misses ' + dl.label + ' unless you take the plan B below' };
    if (st.plan && st.plan.lo <= dl.idx) return { level: 'warn', text: 'Only makes ' + dl.label + ' with the plan B below' };
    return { level: 'bad', text: 'Will miss ' + dl.label };
  }

  /* ---------- promises you made in chats ---------- */
  function promises(threads) {
    var out = [];
    threads.forEach(function (t) {
      t.messages.forEach(function (m) {
        if (!m.me) return; var x = /I[’']ll ([^.\n]*?)\b(by|on|this|next)?\s*(monday|tuesday|wednesday|thursday|friday)( morning| afternoon)?/i.exec(m.text); if (!x) return;
        var d = DOW[x[3].slice(0, 3).toLowerCase()]; var sentFri = /^Fri|^Thu/.test(m.t);
        var due = (d === 4 && /^Fri/.test(m.t)) ? -1 : d; /* "on Friday" said on Friday = last Friday */
        var kept = t.messages.some(function (n) { return n.me && n !== m && t.messages.indexOf(n) > t.messages.indexOf(m); });
        out.push({ thread: t.id, who: t.name, text: 'I’ll ' + x[1].trim() + ' ' + (x[2] ? x[2] + ' ' : '') + x[3] + (x[4] || ''), said: m.t, due: due, dueLabel: due < 0 ? 'Fri 4 Dec' : dayLabel(due), state: kept ? 'kept' : due < 0 ? 'overdue' : due === 0 ? 'due today' : 'due ' + dayLabel(due).slice(0, 3) });
        void sentFri;
      });
    });
    return out.sort(function (a, b) { return a.due - b.due; });
  }

  /* ---------- action items from meeting notes ---------- */
  function meetingActions(n) {
    var out = [];
    n.transcript.forEach(function (l, i) {
      var who = l[0], tx = l[1], m;
      if ((m = /^(\w+), can you ([^?]+)\?/.exec(tx))) { var owner = m[1]; var reply = n.transcript[i + 1]; if (reply && /^yes/i.test(reply[1])) out.push({ owner: owner, task: m[2].replace(/\btoday\b/, '(said Fri)'), raw: tx }); }
      else if ((m = /^I[’']ll ([^.]+)/.exec(tx))) out.push({ owner: who, task: m[1], raw: tx });
      else if ((m = /I[’']ll also ([^.]+)/.exec(tx))) out.push({ owner: who, task: m[1], raw: tx });
    });
    /* check each against Jira: was it done? */
    out.forEach(function (a) {
      W.jira.forEach(function (j) { (j.subtasks || []).forEach(function (s) {
        var at = toks(a.task), st = toks(s[0]), ov = at.filter(function (w) { return st.indexOf(w) >= 0; }).length;
        if (ov >= 2 && (!a.ticket || ov > a.ov)) { a.ticket = j.key; a.sub = s[0]; a.done = !!s[1]; a.ov = ov; }
      }); });
    });
    return out;
  }

  /* ---------- map: fastest route with live traffic ---------- */
  var SPEED = { a: 40, s: 25, b: 30 }; /* km/h; 1 map unit = 10 m */
  function graph() { var g = {}; W.map.edges.forEach(function (e) { var A = W.map.nodes[e[0]], B = W.map.nodes[e[1]]; var d = Math.hypot(A[0] - B[0], A[1] - B[1]) * 10 / 1000; var tf = W.map.traffic[e[0] + '-' + e[1]] || W.map.traffic[e[1] + '-' + e[0]] || 1; var min = d / SPEED[e[2]] * 60 * tf; (g[e[0]] = g[e[0]] || []).push([e[1], min, d, tf]); (g[e[1]] = g[e[1]] || []).push([e[0], min, d, tf]); }); return g; }
  function route(from, to) {
    var g = graph(), dist = {}, prev = {}, Q = Object.keys(W.map.nodes); Q.forEach(function (n) { dist[n] = Infinity; }); dist[from] = 0;
    while (Q.length) { Q.sort(function (a, b) { return dist[a] - dist[b]; }); var u = Q.shift(); if (u === to || dist[u] === Infinity) break; (g[u] || []).forEach(function (e) { var alt = dist[u] + e[1]; if (alt < dist[e[0]]) { dist[e[0]] = alt; prev[e[0]] = u; } }); }
    var path = [to]; while (path[0] !== from && prev[path[0]]) path.unshift(prev[path[0]]);
    var km = 0, slow = false; for (var i = 1; i < path.length; i++) { (g[path[i - 1]] || []).forEach(function (e) { if (e[0] === path[i]) { km += e[2]; if (e[3] > 1.15) slow = true; } }); }
    return { path: path, min: Math.round(dist[to]), km: Math.round(km * 10) / 10, slow: slow };
  }
  function place(id) { return W.map.places[id]; }
  function technicianEta() {
    var r = route(place('tech').node, place('elm').node), now = 8 + 40 / 60, arrive = now + r.min / 60;
    return { route: r, arrive: hm(arrive), arriveH: arrive, beforeOpen: arrive < 9, opens: '9:00 AM' };
  }
  function meetHalfway(a, b) {
    var A = place(a).node, B = place(b).node;
    var opts = Object.keys(W.map.places).filter(function (k) { return place(k).kind === 'meet'; }).map(function (k) {
      var ra = route(A, place(k).node), rb = route(B, place(k).node);
      return { id: k, p: place(k), ra: ra, rb: rb, fair: Math.abs(ra.min - rb.min), worst: Math.max(ra.min, rb.min), score: Math.max(ra.min, rb.min) + 0.5 * Math.abs(ra.min - rb.min) };
    }).sort(function (x, y) { return x.score - y.score; });
    return opts;
  }

  /* ---------- free slots across calendars ---------- */
  function busyFor(name, day) { var b = []; if (name === W.me.name) W.calendar.busy.forEach(function (x) { if (x[0] === day) b.push([x[1], x[2]]); }); else (W.calendar.others[name] || []).forEach(function (x) { if (x[0] === day) b.push([x[1], x[2]]); }); return b; }
  function slots(people, len, opts) {
    opts = opts || {}; var out = [], days = opts.days || [1, 2, 3, 4], pad = opts.pad || 0, start = opts.from || 9, end = opts.to || 17.5;
    days.forEach(function (d) {
      for (var h = start; h + len <= end; h += 0.5) {
        var ok = people.every(function (p) { return busyFor(p, d).every(function (b) { return h + len + pad <= b[0] || h - pad >= b[1]; }); });
        if (ok && !(h < 13 && h + len > 12 && opts.noLunch)) out.push({ day: d, label: W.calendar.days[d] + ' Dec', start: h, end: h + len, text: dayLabel(d).slice(0, 3) + ' ' + W.calendar.days[d].split(' ')[1] + ' Dec, ' + hm(h) + '–' + hm(h + len) });
      }
    });
    if (opts.before != null) out = out.filter(function (s) { return s.day + s.start / 24 < opts.before; });
    return out;
  }

  /* ---------- job fit ---------- */
  function jobFit(job, prof) {
    var skills = (prof.skills || []).map(function (s) { return s.toLowerCase(); });
    var have = job.needs.filter(function (n) { return skills.indexOf(n.toLowerCase()) >= 0; }), miss = job.needs.filter(function (n) { return skills.indexOf(n.toLowerCase()) < 0; });
    var s = have.length / job.needs.length * 80;
    var tzOk = /GMT/.test(job.tz) || (/PKT/.test(job.tz) && /flex|PK/i.test(job.remote || '')); s += tzOk ? 10 : 0;
    if (/IT Project Coordinator|£3\dk/.test(job.title + job.pay)) s -= 15;
    if (/Fix|React Native/.test(job.title)) s -= 25;
    var comp = /proposals|applicants/.test(job.proposals || '') ? (parseInt(job.proposals, 10) || 0) : 0; if (comp > 40) s -= 6;
    s = Math.max(5, Math.min(98, Math.round(s)));
    return { score: s, have: have, miss: miss, tzOk: tzOk, why: have.length + ' of ' + job.needs.length + ' needs match' + (miss.length ? '; missing ' + miss.join(', ') : '') + (tzOk ? '' : '; time zone ' + job.tz + ' is far from yours') };
  }
  /* what makes outreach work, from your own history */
  function outreachPatterns(rows) {
    function rate(f) { var s = rows.filter(f); var r = s.filter(function (x) { return x[5]; }).length; return { n: s.length, r: r, pct: s.length ? Math.round(r / s.length * 100) : 0 }; }
    var p1 = rate(function (x) { return x[2]; }), p0 = rate(function (x) { return !x[2]; });
    var short = rate(function (x) { return x[3] <= 180; }), long = rate(function (x) { return x[3] > 180; });
    var morn = rate(function (x) { return x[4] >= 8 && x[4] <= 11; }), eve = rate(function (x) { return x[4] >= 19; });
    var srcs = {}; rows.forEach(function (x) { var s = srcs[x[0]] = srcs[x[0]] || { n: 0, r: 0, w: 0 }; s.n++; s.r += x[5]; s.w += x[6]; });
    var best = rows.filter(function (x) { return x[2] && x[3] <= 180 && x[4] >= 8 && x[4] <= 11; }), bestR = best.filter(function (x) { return x[5]; }).length;
    return { personal: p1, generic: p0, short: short, long: long, morning: morn, evening: eve, sources: srcs, recipe: { n: best.length, r: bestR, pct: best.length ? Math.round(bestR / best.length * 100) : 0 } };
  }

  /* ---------- sensitive data ---------- */
  function luhn(d) { var s = 0, alt = false; for (var i = d.length - 1; i >= 0; i--) { var n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; }
  function redact(text) {
    var hits = [], t = String(text || '');
    t = t.replace(/\b\d(?:[ -]?\d){12,18}\b/g, function (m) { var d = m.replace(/\D/g, ''); if (d.length >= 13 && luhn(d)) { hits.push('card number'); return '•••• •••• •••• ' + d.slice(-4); } return m; });
    t = t.replace(/\b(exp(?:iry|ires)?\.?\s*)(\d{2}\/\d{2,4})/gi, function (m, a) { hits.push('card expiry'); return a + '••/••'; });
    t = t.replace(/\b(cvv|cvc|security code)\s*:?\s*\d{3,4}\b/gi, function (m, a) { hits.push('card security code'); return a + ' •••'; });
    t = t.replace(/\b(password|passcode|pin|otp|code)\s*(is|:|=)\s*\S+/gi, function (m, a, b) { hits.push(a.toLowerCase()); return a + (b === 'is' ? ' is ' : b + ' ') + '••••••'; });
    t = t.replace(/\b(sk|pk|ghp|xox[bp])[_-][A-Za-z0-9_\-]{10,}\b/g, function () { hits.push('API key'); return '••••(key hidden)'; });
    t = t.replace(/\bPK\d{2}[A-Z]{4}\d{16}\b|\bGB\d{2}[A-Z]{4}\d{14}\b/g, function (m) { hits.push('IBAN'); return m.slice(0, 4) + ' •••• ' + m.slice(-4); });
    t = t.replace(/\b\d{5}-\d{7}-\d\b/g, function () { hits.push('CNIC'); return '•••••-•••••••-•'; });
    return { text: t, hits: uniq(hits) };
  }


  /* ---------- sprint forecast: what lands, what is at risk, what slips, and who is overloaded ---------- */
  function suggestOwner(j, load, cap) {
    var best = null;
    Object.keys(W.team).forEach(function (n) {
      var t = W.team[n], fit = j.labels.filter(function (l) { return t.owns.indexOf(l) >= 0; }).length; if (!fit) return;
      var spare = cap[n] - (load[n] || 0);
      if (!best || fit > best.fit || (fit === best.fit && spare > best.spare)) best = { name: n, fit: fit, spare: spare, owns: j.labels.filter(function (l) { return t.owns.indexOf(l) >= 0; }) };
    });
    return best;
  }
  function sprintForecast() {
    var sp = W.sprint, days = sp.workingDaysLeft, load = {}, cap = {};
    Object.keys(W.team).forEach(function (n) { cap[n] = W.team[n].capacity * days; load[n] = 0; });
    var items = W.jira.filter(function (j) { return j.sprint === sp.name && j.status !== 'Done'; }).map(function (j) {
      var st = status(j); if (j.assignee) load[j.assignee] = (load[j.assignee] || 0) + st.remaining;
      var state = st.hi <= days ? 'lands' : st.lo <= days ? 'at risk' : 'slips';
      if (st.plan && state !== 'lands' && st.plan.hi <= days) state = 'at risk';
      if (!j.assignee && state === 'lands') state = 'at risk';
      return { j: j, st: st, state: state, why: !j.assignee ? 'Nobody owns it yet, though it only needs ' + st.lo + '–' + st.hi + ' working days' : state === 'lands' ? 'Needs ' + st.lo + (st.hi !== st.lo ? '–' + st.hi : '') + ' of ' + days + ' working days left' : (st.risk[0] || ('Needs ' + st.lo + '–' + st.hi + ' working days, ' + days + ' left')) };
    });
    items.forEach(function (it) { if (!it.j.assignee) it.suggest = suggestOwner(it.j, load, cap); });
    var tot = 0, safe = 0; items.forEach(function (it) { tot += it.st.remaining; if (it.state === 'lands') safe += it.st.remaining; });
    var people = Object.keys(W.team).filter(function (n) { return load[n] > 0; }).map(function (n) { return { name: n, hours: load[n], cap: cap[n], pct: Math.round(load[n] / cap[n] * 100) }; }).sort(function (a, b) { return b.pct - a.pct; });
    var counts = { lands: 0, 'at risk': 0, slips: 0 }; items.forEach(function (it) { counts[it.state]++; });
    var conf = tot ? Math.round(safe / tot * 100) : 100;
    /* calibrate with the team's track record: share of planned hours actually finished in past sprints */
    var HS = W.sprintHistory || [], rate = HS.length ? HS.reduce(function (a, h) { return a + h.doneH / h.committedH; }, 0) / HS.length : 1;
    var calib = { rate: Math.round(rate * 100), sprints: HS.length, confidence: Math.round(conf * Math.min(1, rate)), note: HS.length ? 'Past ' + HS.length + ' sprints finished ' + Math.round(rate * 100) + '% of planned hours, so ' + conf + '% on track is closer to ' + Math.round(conf * Math.min(1, rate)) + '% in practice.' : 'No sprint history yet, so this is not adjusted.' };
    var all = W.jira.filter(function (j) { return j.sprint === sp.name; }).map(status), dH = 0, tH = 0; all.forEach(function (x) { dH += x.done; tH += x.total; });
    var totalDays = sp.totalDays || 9, elapsed = Math.round((totalDays - days) / totalDays * 100), donePct = tH ? Math.round(dH / tH * 100) : 0;
    var pace = { donePct: donePct, elapsedPct: elapsed, gap: elapsed - donePct };
    people.forEach(function (p) { p.over = p.pct > 105; });
    return { pace: pace, sprint: sp, days: days, items: items, people: people, counts: counts, hoursLeft: tot, confidence: conf, calibrated: calib, unowned: items.filter(function (it) { return !it.j.assignee; }) };
  }
  /* ---------- stale tickets: no movement, waiting on review, or unowned, each with a specific nudge ---------- */
  function staleNudges(minIdle) {
    minIdle = minIdle || 3; var f = sprintForecast(), sug = {}; f.items.forEach(function (it) { if (it.suggest) sug[it.j.key] = it.suggest; });
    return W.jira.filter(function (j) { return j.status !== 'Done'; }).map(function (j) {
      var st = status(j), next = st.left && st.left[0] ? st.left[0][0] : null, reason = null, to = j.assignee, ask = null;
      if (!j.assignee) { var s = sug[j.key]; reason = 'Nobody owns it (idle ' + j.idleDays + ' days)'; to = s ? s.name : j.reporter; ask = s ? 'Could you take ' + j.key + '? It matches your ' + s.owns.join('/') + ' work and you have about ' + s.spare + 'h free this sprint. First step: ' + (next || 'pick it up') + '.' : 'Who should own ' + j.key + '?'; }
      else if (j.status === 'In review' && j.idleDays >= 2) { var rv = reviewerFor(j.key); reason = 'Waiting on review for ' + j.idleDays + ' days'; ask = j.key + ' has been in review for ' + j.idleDays + ' days' + (rv && rv.pick ? '. ' + rv.pick.name.split(' ')[0] + ' looks like the best reviewer for ' + rv.pr.pr + ' (' + rv.pick.why.join(', ') + '). Shall I ask them?' : '. Is anyone reviewing it?'); }
      else if (j.status === 'Blocked' && j.idleDays >= minIdle) { var b = st.blockers && st.blockers[0]; reason = 'Blocked for ' + j.idleDays + ' days' + (b ? ' on ' + b.key : ''); ask = j.key + ' is still blocked' + (b ? ' on ' + b.key + ' (' + b.status.toLowerCase() + (b.assignee ? '' : ', unassigned') + ')' : '') + '.' + (st.plan ? ' Plan B: ' + st.plan.text + '. Want to start it today?' : ' What would unblock it?'); }
      else if (j.sprint === 'Backlog' && j.idleDays >= minIdle) { reason = 'In the backlog with no movement for ' + j.idleDays + ' days'; ask = j.key + ' (' + j.summary + ') has sat in the backlog for ' + j.idleDays + ' days. Plan it into Sprint 25, or close it?'; }
      else if (j.idleDays >= minIdle) { reason = 'No movement for ' + j.idleDays + ' days'; ask = 'Quick check on ' + j.key + ': still on track? Next step looks like ' + (next || 'the next subtask') + '.'; }
      if (!reason) return null;
      return { j: j, reason: reason, to: to, text: 'Hi ' + String(to || 'team').split(' ')[0] + ', ' + (/^[A-Z][a-z]/.test(ask) ? ask.charAt(0).toLowerCase() + ask.slice(1) : ask), idle: j.idleDays, customers: j.customers || [] };
    }).filter(Boolean).sort(function (a, b) { return (b.customers.length - a.customers.length) || (b.idle - a.idle); });
  }


  /* ---------- rollover trend: how much each sprint carried over, chronic rollers, and a realistic plan for the next one ---------- */
  function rolloverTrend() {
    var H = (W.sprintHistory || []).map(function (h) { return { name: h.name, committed: h.committedH, done: h.doneH, pct: Math.round((h.committedH - h.doneH) / h.committedH * 100), rolled: h.rolled }; });
    var f = sprintForecast(), tH = 0, riskH = 0;
    W.jira.filter(function (j) { return j.sprint === f.sprint.name; }).forEach(function (j) { tH += status(j).total; });
    f.items.forEach(function (it) { if (it.state !== 'lands') riskH += it.st.remaining; });
    var cur = { name: f.sprint.name, committed: tH, projectedRolled: riskH, pct: tH ? Math.round(riskH / tH * 100) : 0, keys: f.items.filter(function (it) { return it.state !== 'lands'; }).map(function (it) { return it.j.key; }) };
    var count = {}; H.forEach(function (h) { h.rolled.forEach(function (k) { count[k] = (count[k] || 0) + 1; }); }); cur.keys.forEach(function (k) { count[k] = (count[k] || 0) + 1; });
    var chronic = Object.keys(count).filter(function (k) { return count[k] >= 2; }).map(function (k) { var j = byKey(k); return { key: k, times: count[k], summary: j ? j.summary : 'closed ticket', now: j ? (j.sprint === 'Backlog' ? 'still in the backlog' : j.status) : 'not open' }; }).sort(function (a, b) { return b.times - a.times; });
    var avgDone = H.length ? Math.round(H.reduce(function (s, h) { return s + h.done; }, 0) / H.length) : 0, avgPct = H.length ? Math.round(H.reduce(function (s, h) { return s + h.pct; }, 0) / H.length) : 0;
    var dir = H.length >= 2 ? (H[H.length - 1].pct < H[0].pct ? 'improving' : H[H.length - 1].pct > H[0].pct ? 'getting worse' : 'flat') : 'n/a';
    if (H.length && cur.pct > H[H.length - 1].pct + 5) dir += ' until now: ' + cur.name + ' is forecast at ' + cur.pct + '%';
    return { history: H, current: cur, chronic: chronic, avgDone: avgDone, avgPct: avgPct, direction: dir, advice: 'Plan about ' + avgDone + 'h for the next sprint (what the team actually finished on average), not the ' + Math.round(H.reduce(function (s, h) { return s + h.committed; }, 0) / Math.max(1, H.length)) + 'h usually committed.' };
  }
  /* ---------- duplicate finder: each untriaged ticket against open and recently closed work ---------- */
  function duplicates() {
    return (W.incoming || []).map(function (t) {
      var m = match(t.summary + ' ' + t.labels.join(' '), (t.customers || [])[0]), top = m.list[0];
      var shared = top ? t.labels.filter(function (l) { return top.j.labels.indexOf(l) >= 0; }) : [];
      var sameCust = top ? (t.customers || []).filter(function (c) { return top.j.customers.indexOf(c) >= 0; }) : [];
      var isDup = !!(top && !m.none && top.conf >= 0.55 && shared.length > 0);
      var words = (t.summary + ' ' + top.j.summary).split(/[^A-Za-z]+/); var nice = function (w) { return w.replace(/^Shared words: (.*)$/, function (_, l) { return 'Shared words: ' + l.split(', ').map(function (st) { var f = words.filter(function (x) { return x.toLowerCase().indexOf(st) === 0; })[0]; return f ? f.toLowerCase() : st; }).join(', '); }); };
      return { t: t, dup: isDup ? top.j : null, conf: top ? top.conf : 0, why: isDup ? top.why.map(nice).concat(shared.length ? ['Same labels: ' + shared.join(', ')] : []) : [], alt: !isDup && top && top.conf >= 0.35 ? top.j : null };
    });
  }
  /* ---------- reviewer suggestion for reviews that have stalled ---------- */
  function reviewerFor(key) {
    var j = byKey(key); if (!j) return null; var pr = (W.github || []).filter(function (p) { return p.ticket === key && p.state === 'Open'; })[0]; if (!pr) return null;
    var hist = (W.reviewHistory || {})[pr.repo] || {}, f = sprintForecast(), load = {}; f.people.forEach(function (p) { load[p.name] = p.pct; });
    var cands = Object.keys(W.team).filter(function (n) { return n !== pr.author && !/field|technician/i.test(W.team[n].role); }).map(function (n) {
      var t = W.team[n], owns = j.labels.filter(function (l) { return t.owns.indexOf(l) >= 0; }), rev = hist[n] || 0, l = load[n] || 0;
      var score = rev * 1.2 + owns.length * 3 - l / 25 - (t.role === 'QA' ? 2 : 0);
      var why = []; if (owns.length) why.push('owns ' + owns.join('/')); if (rev) why.push(rev + ' reviews in ' + pr.repo + ' this month'); why.push(l ? l + '% booked this sprint' : 'free this sprint');
      return { name: n, score: score, why: why };
    }).sort(function (a, b) { return b.score - a.score; });
    return { pr: pr, j: j, pick: cands[0], next: cands[1] };
  }

  /* Urdu / Roman Urdu signals, so mixed-language chats still match */
  var ROMAN = { 'kab': 'when', 'tak': 'by', 'theek': 'fixed', 'masla': 'problem', 'payment': 'payment', 'nahi': 'not', 'ho': '', 'raha': '', 'rahi': '', 'hai': '', 'login': 'login', 'kya': 'what', 'update': 'update', 'abhi': 'now', 'jaldi': 'urgent', 'band': 'down', 'chal': 'working', 'card': 'card', 'paisay': 'payment', 'paise': 'payment', 'wapas': 'refund' };
  function normalise(text) { return String(text || '').split(/(\s+)/).map(function (w) { var k = w.toLowerCase().replace(/[^a-z]/g, ''); return ROMAN.hasOwnProperty(k) && ROMAN[k] ? ROMAN[k] : w; }).join(''); }

  root.RelayEngine = { toks: toks, match: match, status: status, verdict: verdict, deadline: deadline, promises: promises, meetingActions: meetingActions, route: route, technicianEta: technicianEta, meetHalfway: meetHalfway, slots: slots, jobFit: jobFit, outreachPatterns: outreachPatterns, redact: redact, normalise: normalise, sprintForecast: sprintForecast, staleNudges: staleNudges, rolloverTrend: rolloverTrend, duplicates: duplicates, reviewerFor: reviewerFor, byKey: byKey, dayLabel: dayLabel, hm: hm, place: place };
})(typeof window !== 'undefined' ? window : global);
