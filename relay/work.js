/* Relay work tools: reads each chat against Jira, GitHub, Calendar, Maps, orders and invoices; drafts replies and write-backs.
   Example records only. Nothing is sent or written anywhere; approvals stay in this page's memory. */
(function () {
  var W = window.RELAY_WORK, E = window.RelayEngine; if (!W || !E) return;
  var A = { actions: {}, log: [], pick: {}, slot: {}, spot: {} };
  var CHN = {}; RELAY_CHANNELS.forEach(function (c) { CHN[c.id] = c; });
  function R() { return window.Relay; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function first(n) { return String(n).split(/[\s,(]/)[0]; }
  function prof() { var p = window.Platform && Platform.profile ? Platform.profile('person') : null; return p && p.name ? p : W.profiles.person; }
  function sig() { var p = prof(); return { hi: p.greeting || 'Hi', off: p.signoff || 'Thanks,', name: p.signature || first(p.name || W.me.name) }; }
  function audit(text, kind) { A.log.unshift([new Date().toTimeString().slice(0, 5), text, kind || 'read']); if (window.Platform && Platform.audit) try { Platform.audit(text, kind || 'read', 'Relay'); } catch (e) {} }
  function inbound(t) { return t.messages.filter(function (m) { return !m.me; }).map(function (m) { return m.text; }).join(' \n'); }
  var CACHE = {};
  /* ---------- per-thread analysis ---------- */
  function analyse(t) {
    if (CACHE[t.id]) return CACHE[t.id];
    var txt = inbound(t), a = { t: t, kind: t.assist, sources: [], actions: [], text: txt, dl: E.deadline(txt) };
    var m = E.match(E.normalise(txt), t.org); a.match = m;
    if (/jira|dup|answer/.test(t.assist || '') && m.list.length && !m.none) {
      var pick = A.pick[t.id] ? E.byKey(A.pick[t.id]) : m.list[0].j; a.ticket = pick; a.st = E.status(pick); a.verdict = E.verdict(a.st, a.dl);
      a.sources.push(['Jira', pick.key + ' · ' + pick.status]); a.st.prs.forEach(function (p) { a.sources.push(['GitHub', 'PR ' + p.pr + ' · ' + p.state]); });
      if (a.st.commits.length) a.sources.push(['GitHub', a.st.commits.length + ' commits']);
      RELAY_THREADS.forEach(function (o) { if (o.id !== t.id && /#payments|#staff/.test(o.name) && o.messages.some(function (x) { return x.text.indexOf(pick.key) >= 0 || (a.st.prs[0] && x.text.indexOf(a.st.prs[0].pr) >= 0); })) a.sources.push(['Slack', o.name]); });
      a.linked = RELAY_THREADS.filter(function (o) { if (o.id === t.id || !/jira/.test(o.assist || '')) return false; var mm = E.match(E.normalise(inbound(o)), o.org); return mm.list[0] && !mm.none && mm.list[0].j.key === pick.key; });
    }
    var fn = KIND[t.assist]; if (fn) fn(a);
    CACHE[t.id] = a; return a;
  }
  function act(a, id, app, title, text, extra) { var o = Object.assign({ id: 'w-' + a.t.id + '-' + id, app: app, title: title, text: text, thread: a.t.id }, extra || {}); A.actions[o.id] = o; a.actions.push(o); return o; }
  function stagePlain(st) {
    var left = st.left.map(function (s) { return s[0].toLowerCase(); });
    if (left.some(function (x) { return /qa|test/.test(x); })) return 'The fix is written and goes into testing ' + (/afternoon/.test(st.last ? st.last[2] : '') ? 'this afternoon' : 'today');
    if (left.some(function (x) { return /review/.test(x); })) return 'The fix is waiting on a final review';
    if (left.some(function (x) { return /field test/.test(x); })) return 'The fix is built and being tested at stores';
    return 'The team is working on it';
  }
  function cause(st) { var c = (st.j.comments || []).map(function (x) { return x[2]; }).join(' '); var m = /Root cause: ([^.]+)\./.exec(c) || /^([^.]*(puts|because|hits)[^.]+)\./.exec(c); if (!m) return ''; return m[1].replace(/the old card token/, 'an out-of-date saved-card token').replace(/after the vault migration/, 'after a security update').replace(/kiosk sent/, 'the kiosk was sending'); }
  var KIND = {
    jira: function (a) {
      if (!a.st) return; var st = a.st, j = st.j, s = sig(), fn = first(a.t.name), dl = a.dl, v = a.verdict;
      var c = cause(st), stage = stagePlain(st), linked = a.linked || [];
      if (!st.blockers.length) {
        a.reply = s.hi + ' ' + fn + ',\n\n' + (c ? 'Good news: we found the cause. ' + c.charAt(0).toUpperCase() + c.slice(1) + '. ' : '') + stage + '. If it passes, we’ll release it to your kiosks by ' + E.dayLabel(st.hi) + (v && v.level === 'ok' && dl ? ', well before ' + dl.label.replace(/ \(.*\)/, '') : '') + '.\n\n' + (/cash and new cards work/i.test(a.text) || j.key === 'LRK-142' ? 'Until then, new cards and cash work as normal. ' : '') + 'I’ll message you as soon as it’s live.\n\n' + s.off + '\n' + s.name;
        act(a, 'comment', 'Jira', 'Comment on ' + j.key, 'Customer update sent to ' + a.t.org + ' (' + a.t.name + ') via ' + CHN[a.t.channel].name + ': fix in testing, release by ' + E.dayLabel(st.hi) + '.' + (/four|4 customers|two customers/i.test(a.text) ? ' New impact: ' + (/four/i.test(a.text) ? '4' : '2') + ' failed saved-card payments reported.' : ''), { needs: 'jira:write' });
        if (j.customers.indexOf(a.t.org) < 0 && a.t.org) act(a, 'customer', 'Jira', 'Add ' + a.t.org + ' to ' + j.key + ' affected customers', 'Add “' + a.t.org + '” to Customers on ' + j.key + ' so the next update reaches them too.', { needs: 'jira:write' });
      } else {
        var b = st.blockers[0], p = st.plan;
        a.reply = s.hi + ' ' + fn + ',\n\nHonest update before your board on Thursday. The export works today for up to about 2,000 rows. Your full list is about 14,000, and above 2,000 a partner’s rate limit stops it.\n\nWe’re taking two routes at once:\n1) Splitting the export into 500-row batches, which finishes whatever the partner does. Realistic date: ' + E.dayLabel(p ? p.lo : st.lo) + '.\n2) Asking the partner to raise the limit, which takes 2 to 3 working days.\n\nSo for the board: account managers can download their lists by ' + E.dayLabel(p ? p.hi : st.hi) + ' at the latest. I’ll confirm on Wednesday once the batching is tested.\n\n' + s.off + '\n' + s.name;
        act(a, 'assign', 'Jira', 'Assign ' + b.key + ' to Jonas Weber', b.key + ' “' + b.summary + '” has no owner and blocks ' + j.key + '. Jonas agreed in Friday’s call to request the higher limit. Assign to Jonas Weber, priority High.', { needs: 'jira:write' });
        if (p) act(a, 'planb', 'Jira', 'Comment on ' + j.key + ': plan B', 'Plan B so we don’t depend on the partner: “' + p.task + '” (' + p.hours + 'h) first, then the remaining export work. Target: ' + E.dayLabel(p.lo) + '. Customer told ' + E.dayLabel(p.hi) + ' at the latest.', { needs: 'jira:write' });
        act(a, 'nudge', 'Slack', 'Message Jonas in #staff-app', 'Jonas, quick one: Omar’s board is Thursday. Could you start the 500-row batching (NGX-150) today, and send the partner the limit request too? I’ve told Omar ' + E.dayLabel(p ? p.hi : st.hi) + ' at the latest.');
      }
      if (linked.length) a.note = 'Same ticket as ' + linked.map(function (o) { return o.name + ' (' + CHN[o.channel].name + ')'; }).join(', ') + '. One update covers both.';
    },
    dup: function (a) {
      if (!a.st) return; var j = a.st.j, d = W.docs.filter(function (x) { return j.links.docs.indexOf(x.id) >= 0; })[0];
      a.sources.push(['Confluence', d ? d.id : 'Docs']); a.public = true;
      a.reply = 'Hi @kiosk_owner_ray and @cafe_lina, sorry for the slow reply. This is a known issue since 2.3: the printer’s USB power saving puts it to sleep after the first order.\n\nQuick fix today: Settings → Printer → Keep awake → On.\n\nVersion 2.3.1 sets this automatically. It’s being tested at two stores this week, and I’ll post here when it’s out. Good luck with market day!\n\nAlex, Larkfield';
      act(a, 'comment', 'Jira', 'Comment on ' + j.key, '+2 community reports in Discord #help (kiosk_owner_ray, cafe_lina). Workaround posted. Unanswered for ' + (a.t.unanswered || 0) + 'h before this; suggest a pinned FAQ.', { needs: 'jira:write' });
      act(a, 'faq', 'Discord', 'Pin the answer in #help', 'Pin: “Printer offline after first order on 2.3? Settings → Printer → Keep awake → On. Fixed for good in 2.3.1.”', { needs: 'discord:write' });
    },
    answer: function (a) {
      var d = W.docs.filter(function (x) { return /refund/i.test(x.id); })[0], h = W.slackHistory[0], s = sig();
      a.sources.push(['Confluence', d.id + ' · ' + d.updated]); a.sources.push([h.where.split(' · ')[0], h.where.split(' · ')[1] + ' · ' + h.when]); a.sources.push(['Calendar', 'Wed 9 Dec · Crescent check-in']);
      a.reply = s.hi + ' Hina,\n\nShort answer so your front desk doesn’t have to wait for a call:\n• Cash refunds: any staff member can do them from Orders → Refund.\n• Card refunds: need a manager PIN (Admin → Staff → Manager PIN). The money goes back to the same card in 3 to 5 working days.\n\nWe already have our check-in on Wednesday at 4 PM, so I’ve added refunds to that agenda instead of booking a new call. If it’s urgent before then, just say.\n\n' + s.off + '\n' + s.name;
      a.saved = 'Saves a 30-minute call. The answer was already in your runbook and a past Slack thread.';
      a.note = 'Also closes a promise: on Wed 2 Dec you said you’d email Crescent the refund steps (Gmail), and it never went out.';
      act(a, 'agenda', 'Calendar', 'Add “Kiosk refunds” to Wed 9 Dec Crescent check-in', 'Agenda item: kiosk refunds (cash vs card, manager PIN). Link: Kiosk refunds runbook.', { needs: 'gcal:write' });
    },
    eta: function (a) {
      var e = E.technicianEta(), s = sig(); a.eta = e; a.map = { from: 'tech', to: 'elm', path: e.route.path };
      a.sources.push(['Field app', 'Sam’s location · 2 min ago']); a.sources.push(['Maps', e.route.km + ' km · live traffic']);
      a.reply = s.hi + ' Nadia,\n\nYes. Sam is on his way now and about ' + e.route.min + ' minutes out. He should reach Elm St at about ' + e.arrive + ', before you open at 9.\n\nIf the kiosk screen shows “printer offline”, that’s a known bug: Settings → Printer → Keep awake → On usually gets it working straight away.\n\n' + s.off + '\n' + s.name;
      a.note = 'Bloom Bakery is listed on LRK-153 (receipt printer goes offline). The outage may be that bug, so the reply includes the 30-second fix.';
      act(a, 'share', 'SMS', 'Share Sam’s live ETA with Nadia', 'Live arrival link for Sam Reyes → 14 Elm Street (expires when he arrives).');
    },
    newticket: function (a) {
      var owner = Object.keys(W.team).filter(function (n) { return W.team[n].owns.indexOf('auth') >= 0; })[0];
      var commit = W.commits.filter(function (c) { return /auth/i.test(c[3]) && c[0] === owner; })[0];
      var key = 'LRK-' + (Math.max.apply(null, W.jira.filter(function (j) { return j.project === 'LRK'; }).map(function (j) { return +j.key.split('-')[1]; })) + 1);
      a.newKey = key; a.owner = owner; a.commit = commit;
      a.sources.push(['Jira', 'No ticket matches']); a.sources.push(['GitHub', commit ? 'Commit: ' + commit[3] + ' (' + commit[1] + ')' : 'Commits']); a.sources.push(['Team', owner + ' owns auth, android']);
      a.ticketDraft = { key: key, type: 'Bug', priority: 'High', summary: 'Android staff app: login loop after password reset', labels: ['auth', 'android', 'staff-app'], assignee: owner, customers: ['Copper Kettle', 'Bloom Bakery'],
        body: 'Reported in Slack #staff-app by Jonas Weber, reproduced by Mei Lin.\n\nSteps: reset password → sign in on Android staff app 4.8.1 → spinner → back to sign-in.\nDevice: Pixel 7. iOS not affected.\nWorkaround: clear app data.\nImpact: 2 stores (Copper Kettle, Bloom Bakery Elm St).\nLikely cause: ' + (commit ? '“' + commit[3] + '” (' + commit[0] + ', ' + commit[1] + '), shipped just before the first report.' : 'unknown') };
      act(a, 'create', 'Jira', 'Create ' + key + ': Android login loop', a.ticketDraft.summary + '\nType: Bug · Priority: High · Assignee: ' + owner + '\nLabels: auth, android, staff-app\n\n' + a.ticketDraft.body, { needs: 'jira:write', kind: 'create' });
      a.reply = 'Thanks both. Logged as ' + key + ' and assigned to ' + first(owner) + ', since ' + first(owner) + ' owns auth and Friday’s auth library bump to 3.2 is the likely cause. Mei’s repro steps are in the ticket.\n\nStores can clear app data as a workaround for now. I’ll post here when there’s a fix.';
    },
    meet: function (a) {
      var opts = E.meetHalfway('office', 'harborpine'), best = A.spot[a.t.id] ? opts.filter(function (o) { return o.id === A.spot[a.t.id]; })[0] : opts[0];
      var sl = E.slots([W.me.name, 'Lena Fischer'], 1, { days: [3], pad: Math.ceil(Math.max(best.ra.min, best.rb.min) / 15) / 4 });
      var pick = sl.filter(function (x) { return x.text === A.slot[a.t.id]; })[0] || sl[0];
      a.meet = { opts: opts, best: best, slots: sl, pick: pick }; a.map = { from: 'office', to: 'harborpine', via: best.id, path: best.ra.path.concat(best.rb.path.slice().reverse().slice(1)) };
      a.sources.push(['Calendar', 'Your Thu + Lena’s shared free/busy']); a.sources.push(['Maps', 'Travel time from both offices']); a.sources.push(['Gmail', 'Lena’s 3 proposal questions']);
      var s = sig(), when = pick ? pick.text.replace(/^Thu 10 Dec, /, '').split('–')[0] : '11:30 AM';
      a.reply = s.hi + ' Lena,\n\nThursday works. How about ' + when + ' at ' + best.p.label + '? It’s about ' + best.rb.min + ' minutes from you and ' + best.ra.min + ' from us, and it has ' + best.p.note.toLowerCase() + '.\n\nSorry the proposal didn’t reach you on Friday. I’m sending it today so you can read it first, and I’ve answered your three email questions too.\n\n' + s.off + '\n' + s.name;
      a.note = 'You told Lena you’d send the proposal on Friday. Nothing went out, so the reply owns that.';
      if (pick) act(a, 'event', 'Calendar', 'Hold ' + pick.text + ' · ' + best.p.label, 'Kiosk proposal: Harbor & Pine\n' + pick.text + '\n' + best.p.label + '\nGuests: Lena Fischer\nTravel: leave Old Town ' + E.hm(pick.start - best.ra.min / 60 - 0.05) + ' (' + best.ra.min + ' min with traffic)', { needs: 'gcal:write' });
      act(a, 'email', 'Gmail', 'Reply to Lena’s 3 questions (with proposal)', (W.mail.filter(function (m) { return m.id === 'm3'; })[0] || {}).draft || '');
    },
    order: function (a) {
      var o = W.orders[0], s = sig(); a.order = o;
      a.sources.push(['Shopify', 'Order ' + o.id + ' · ' + o.status]); a.sources.push([o.carrier, 'Last scan ' + o.lastScan.split(' · ')[0]]);
      a.reply = s.hi + ' Ben,\n\nSorry about this. Your order ' + o.id + ' missed a connection at the Northfield depot on Saturday and was rerouted. ' + o.carrier + ' now expects to deliver it ' + o.newEta + '. Tracking number: ' + o.tracking + '.\n\nOne more thing: please don’t send card details by text. We never need them, and I’ve removed the number from our chat.\n\n' + s.off + '\n' + s.name;
      a.note = 'Relay hid a card number and expiry date Ben pasted. They never reach a draft, a log or a model.';
      act(a, 'credit', 'Shopify', 'Refund the £6.95 delivery charge on ' + o.id, 'Refund shipping on ' + o.id + ' (£6.95) for the late delivery. Optional.', { needs: 'shopify:write' });
    },
    invoice: function (a) {
      var i = W.invoices[0], i2 = W.invoices[1], s = sig(); a.inv = i;
      a.sources.push(['Pennyleak', i.matchedBy]); a.sources.push(['Bank feed', i.bank.split(' · ').slice(0, 2).join(' · ')]);
      a.reply = 'Hello,\n\nConfirmed: we received ' + i.amount + ' on Fri 4 Dec, reference NGL INV2041. Thank you.\n\nFor your records, ' + i2.id + ' (' + i2.amount + ') is due on ' + i2.due + '.\n\nKind regards,\n' + s.name + ', Larkfield Studio';
      act(a, 'paid', 'Xero', 'Mark ' + i.id + ' as paid', i.id + ' · ' + i.amount + ' · received Fri 4 Dec · matched by Pennyleak (amount + reference).', { needs: 'xero:write' });
    },
    schedule: function (a) {
      var people = [W.me.name, 'Omar Siddiqui', 'Jonas Weber'];
      var sl = E.slots(people, 0.5, { days: [1, 2, 3], noLunch: true, before: 3 + 14 / 24 });
      var pick = sl.filter(function (x) { return x.text === A.slot[a.t.id]; })[0] || sl[0]; a.sched = { slots: sl, pick: pick, people: people };
      var st = E.status(E.byKey('NGX-139')), acts = E.meetingActions(W.meetingNotes);
      a.sources.push(['Calendar', '3 calendars, Tue to Thu']); a.sources.push(['Jira', 'NGX-139, NGX-150']); a.sources.push(['Notes', 'Fri check-in transcript']);
      a.agenda = ['Where the export stands: ' + st.pct + '% done, ' + st.remaining + 'h left', 'Plan B: 500-row batching, target ' + E.dayLabel(st.plan ? st.plan.lo : st.lo), 'Partner limit request (NGX-150): ' + (acts[0] && !acts[0].done ? 'not sent yet, agreed on Friday' : 'sent'), 'What Omar tells the board on Thursday'];
      a.reply = 'On it. Proposed ' + (pick ? pick.text : 'a time this week') + ' with Omar and Jonas, before Omar’s board on Thursday. Agenda:\n' + a.agenda.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n');
      if (pick) act(a, 'invite', 'Calendar', 'Invite: Northgate export timeline · ' + pick.text, 'Northgate export timeline (30 min)\n' + pick.text + '\nGuests: Omar Siddiqui, Jonas Weber, Tomás Ruiz\n\nAgenda:\n' + a.agenda.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n'), { needs: 'gcal:write' });
    },
    hours: function (a) {
      var L = W.locations[0], s = sig();
      a.sources.push(['Locations', L.name + ' · hours + exceptions']); a.sources.push(['Calendar', 'Demo station bookings']);
      a.reply = 'Hi! Yes, our Riverside showroom (' + L.address + ') is open on Saturdays 10:00–16:00. This Saturday, 12 Dec, we close early at 14:00 for staff training.\n\nWe have 2 kiosk demo stations. Want me to save you a slot? 11:00 is free.\n\n' + s.name + ', Larkfield';
      a.note = 'Copper Kettle already shows up in LRK-147 (loyalty sync) and in today’s Android login reports. This may be an existing customer opening a new site, not a new lead.';
      act(a, 'hold', 'Calendar', 'Hold demo station · Sat 12 Dec 11:00', 'Riverside demo · Copper Kettle Café · Sat 12 Dec 11:00–11:45 (tentative until they confirm).', { needs: 'gcal:write' });
    }
  };
  /* ---------- tones ---------- */
  function tone(text, t) {
    if (t === 'short') { var parts = text.split(/\n\n/); var sign = parts.length > 2 ? parts.slice(-1) : []; var body = parts.slice(1, -1).join(' ').split(/(?<=[.!?])\s+/).slice(0, 2).join(' '); return [parts[0], body].concat(sign).join('\n\n'); }
    if (t === 'warm') return text.replace(/^(Hi|Hello) ([^,\n]+),\n\n/, '$1 $2,\n\nThanks for your patience, and sorry for the hassle. ').replace(/\n\n(Thanks,|Kind regards,)/, '\n\nReally appreciate you flagging it.\n\n$1');
    if (t === 'formal') return text.replace(/^Hi /, 'Dear ').replace(/^Hi!/, 'Hello,').replace(/Thanks,\n/, 'Kind regards,\n').replace(/I’ll/g, 'I will').replace(/we’ll/g, 'we will').replace(/it’s/g, 'it is').replace(/It’s/g, 'It is').replace(/don’t/g, 'do not').replace(/I’m/g, 'I am').replace(/ Good luck with market day!/, '');
    return text;
  }
  function compose(t, tn) { var a = analyse(t); return tone(a.reply || (t.draft && t.draft.base) || '', tn || 'base'); }

  /* ---------- rendering inside a thread ---------- */
  var APPC = { Jira: '#2a63c8', GitHub: '#5a6270', Slack: '#4a2a55', Calendar: '#1f7a4d', Maps: '#b0662a', Confluence: '#2a6fb0', 'Field app': '#3d6b5a', Gmail: '#b8463b', Shopify: '#5e8e3e', ParcelLine: '#6b5a3d', Pennyleak: '#2a7d68', 'Bank feed': '#3d5a6b', Xero: '#1f8fb8', Discord: '#4a4fb0', SMS: '#3d6b5a', Team: '#6b4a8e', Notes: '#7a6a2a', Locations: '#8e4a4a' };
  function chip(s) { return '<span class="wk-src"><i style="background:' + (APPC[s[0]] || '#555') + '"></i><b>' + esc(s[0]) + '</b> ' + esc(s[1]) + '</span>'; }
  function bar(p) { return '<span class="wk-bar"><i style="width:' + p + '%"></i></span>'; }
  function ticketCard(st, v, compact) {
    var j = st.j;
    return '<div class="wk-ticket"><div class="wk-th"><b>' + esc(j.key) + '</b><span class="wk-pill s-' + j.status.toLowerCase().replace(/\s/g, '') + '">' + esc(j.status) + '</span>' + (j.assignee ? '<small>' + esc(j.assignee) + '</small>' : '<small class="wk-warn">No owner</small>') + '</div>' +
      '<p class="wk-sum">' + esc(j.summary) + '</p>' + '<div class="wk-prog">' + bar(st.pct) + '<small>' + st.pct + '% · ' + st.remaining + 'h left · ETA ' + esc(st.etaText) + '</small></div>' +
      (compact ? '' : '<ul class="wk-left">' + st.left.map(function (s) { return '<li>' + esc(s[0]) + ' <small>' + s[2] + 'h</small></li>'; }).join('') + '</ul>') +
      (v ? '<p class="wk-verdict v-' + v.level + '">' + esc(v.text) + '</p>' : '') +
      st.risk.map(function (r) { return '<p class="wk-risk">' + esc(r) + '</p>'; }).join('') +
      (st.plan && !compact ? '<p class="wk-plan"><b>Plan B:</b> ' + esc(st.plan.text) + '. New estimate ' + esc(E.dayLabel(st.plan.lo)) + ' to ' + esc(E.dayLabel(st.plan.hi)) + '.</p>' : '') + '</div>';
  }
  function actionCard(o) {
    var st = R().store().drafts[o.id], ok = st && st.approved, txt = st ? st.text : o.text;
    return '<div class="wk-act' + (ok ? ' ok' : '') + '" data-wact="' + o.id + '"><div class="wk-ah"><span class="wk-app" style="background:' + (APPC[o.app] || '#555') + '">' + esc(o.app) + '</span><b>' + esc(o.title) + '</b><span class="wk-st">' + (ok ? 'Approved · not sent' : 'Draft') + '</span></div>' +
      '<textarea rows="' + Math.min(7, Math.max(2, Math.ceil(txt.length / 70) + (txt.split('\n').length - 1))) + '" aria-label="' + esc(o.title) + '"' + (ok ? ' readonly' : '') + '>' + esc(txt) + '</textarea>' +
      '<div class="wk-af">' + (o.needs ? '<small>Needs permission: ' + esc(o.needs.replace(':', ' · ')) + '</small>' : '<small>Read-only, no write access needed</small>') + '<button class="btn ' + (ok ? 'ghost' : 'primary') + ' small" data-wapprove="' + o.id + '">' + (ok ? 'Undo' : 'Approve') + '</button></div></div>';
  }
  function mapSvg(m, w) {
    var M = W.map, N = M.nodes, P = M.places, h = M.h;
    var s = '<svg class="wk-map" viewBox="0 0 ' + M.w + ' ' + h + '" role="img" aria-label="Map: route from ' + esc(P[m.from].label) + ' to ' + esc(P[m.to].label) + '">';
    s += '<rect width="' + M.w + '" height="' + h + '" fill="#10141b"/>' + M.parks.map(function (p) { return '<rect x="' + p[0] + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[3] + '" rx="18" fill="#14261d"/>'; }).join('');
    s += '<path d="' + M.river + '" stroke="#16324a" stroke-width="34" fill="none"/>';
    s += M.edges.map(function (e) { var a = N[e[0]], b = N[e[1]]; var tf = M.traffic[e[0] + '-' + e[1]] || 1; return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + (tf > 1.15 ? '#6b4a2a' : '#273041') + '" stroke-width="' + (e[2] === 'a' ? 9 : 5) + '" stroke-linecap="round"/>'; }).join('');
    s += M.districts.map(function (d) { return '<text x="' + d[0] + '" y="' + d[1] + '" fill="#4a5568" font-size="18" letter-spacing="3" font-family="system-ui">' + d[2] + '</text>'; }).join('');
    var pts = m.path.map(function (n) { return N[n].join(','); }).join(' ');
    s += '<polyline points="' + pts + '" fill="none" stroke="#5fd3ad" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" class="wk-route"/>';
    Object.keys(P).forEach(function (k) { var p = P[k], n = N[p.node], on = k === m.from || k === m.to || k === m.via; if (!on && p.kind !== 'meet') return; var col = k === m.via ? '#5fd3ad' : p.kind === 'live' ? '#e6b35a' : p.kind === 'meet' ? '#7d8796' : '#e8ebf1';
      s += '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="' + (on ? 11 : 7) + '" fill="' + col + '" stroke="#0b0d12" stroke-width="3"/>' + (on ? '<text x="' + (n[0] + 15) + '" y="' + (n[1] - 12) + '" fill="#e8ebf1" font-size="20" font-family="system-ui" font-weight="600">' + esc(p.label) + '</text>' : ''); });
    return s + '</svg>';
  }
  function renderAssist(t, el) {
    if (!el) return; var a = analyse(t); if (!t.assist && !a.st) { el.innerHTML = ''; return; }
    var h = '<div class="wk-assist"><div class="wk-hd"><b>What Relay checked</b><small>' + a.sources.length + ' sources</small></div><div class="wk-srcs">' + a.sources.map(chip).join('') + '</div>';
    if (a.match && a.match.list.length && /jira|dup/.test(t.assist || '')) {
      var m = a.match;
      h += '<p class="wk-why">Matched <b>' + esc(a.ticket.key) + '</b> without a ticket number · ' + Math.round((m.list.filter(function (r) { return r.j.key === a.ticket.key; })[0] || m.list[0]).conf * 100) + '% sure. ' + esc(((m.list.filter(function (r) { return r.j.key === a.ticket.key; })[0] || m.list[0]).why || []).join('. ')) + '.</p>';
      if (m.list.length > 1) h += '<div class="wk-alt"><small>' + (m.ambiguous ? 'Two tickets are close. Pick the right one:' : 'Not this one? Other candidates:') + '</small>' + m.list.map(function (r) { return '<button class="chip' + (r.j.key === a.ticket.key ? ' on' : '') + '" data-wpick="' + r.j.key + '">' + esc(r.j.key) + ' · ' + Math.round(r.conf * 100) + '%</button>'; }).join('') + '</div>';
    }
    if (a.st) h += ticketCard(a.st, a.verdict);
    if (a.ticketDraft) h += '<div class="wk-ticket new"><div class="wk-th"><b>' + esc(a.ticketDraft.key) + '</b><span class="wk-pill">New · draft</span><small>' + esc(a.ticketDraft.assignee) + '</small></div><p class="wk-sum">' + esc(a.ticketDraft.summary) + '</p><p class="wk-why">No existing ticket covers this. Owner picked from who owns auth and Android. ' + (a.commit ? 'Likely cause: <b>' + esc(a.commit[3]) + '</b> (' + esc(a.commit[0]) + ', ' + esc(a.commit[1]) + ').' : '') + '</p></div>';
    if (a.eta) h += '<div class="wk-mapbox">' + mapSvg(a.map) + '<p><b>Sam arrives ' + esc(a.eta.arrive) + '</b> · ' + a.eta.route.min + ' min, ' + a.eta.route.km + ' km' + (a.eta.route.slow ? ' · slow traffic on Market Row included' : '') + '</p></div>';
    if (a.meet) h += '<div class="wk-mapbox">' + mapSvg(a.map) + '<p>Fairest meeting spot: <b>' + esc(a.meet.best.p.label) + '</b> · ' + a.meet.best.ra.min + ' min for you, ' + a.meet.best.rb.min + ' for Lena</p><div class="wk-alt"><small>Other spots:</small>' + a.meet.opts.map(function (o) { return '<button class="chip' + (o.id === a.meet.best.id ? ' on' : '') + '" data-wspot="' + o.id + '">' + esc(o.p.label) + ' · ' + o.ra.min + '/' + o.rb.min + ' min</button>'; }).join('') + '</div>' +
      '<div class="wk-alt"><small>Free for both on Thu, travel included:</small>' + a.meet.slots.slice(0, 5).map(function (s) { return '<button class="chip' + (a.meet.pick && s.text === a.meet.pick.text ? ' on' : '') + '" data-wslot="' + esc(s.text) + '">' + esc(s.text.replace('Thu 10 Dec, ', '')) + '</button>'; }).join('') + '</div></div>';
    if (a.sched) h += '<div class="wk-ticket"><div class="wk-th"><b>Free for Alex, Omar and Jonas</b><small>before Thu 2 PM</small></div><div class="wk-alt">' + a.sched.slots.slice(0, 6).map(function (s) { return '<button class="chip' + (a.sched.pick && s.text === a.sched.pick.text ? ' on' : '') + '" data-wslot="' + esc(s.text) + '">' + esc(s.text) + '</button>'; }).join('') + '</div><ol class="wk-left">' + a.agenda.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
    if (a.order) h += '<div class="wk-ticket"><div class="wk-th"><b>Order ' + esc(a.order.id) + '</b><span class="wk-pill s-blocked">' + esc(a.order.status) + '</span></div><p class="wk-sum">' + esc(a.order.items) + ' · ' + esc(a.order.total) + '</p><p class="wk-why">Last scan: ' + esc(a.order.lastScan) + '. New ETA <b>' + esc(a.order.newEta) + '</b>.</p></div>';
    if (a.inv) h += '<div class="wk-ticket"><div class="wk-th"><b>' + esc(a.inv.id) + '</b><span class="wk-pill s-done">Paid</span></div><p class="wk-why">' + esc(a.inv.bank) + '. ' + esc(a.inv.matchedBy) + '.</p></div>';
    if (a.saved) h += '<p class="wk-good">' + esc(a.saved) + '</p>';
    if (a.note) h += '<p class="wk-note">' + esc(a.note) + '</p>';
    if (a.public) h += '<p class="wk-note">Public channel: the reply leaves out customer names, ticket numbers and internal details.</p>';
    if (a.actions.length) h += '<div class="wk-hd"><b>Write-backs Relay drafted</b><small>' + a.actions.length + ' · each needs your approval</small></div>' + a.actions.map(actionCard).join('');
    el.innerHTML = h + '</div>';
    bindAssist(el, t);
  }
  function bindAssist(el, t) {
    el.querySelectorAll('[data-wpick]').forEach(function (b) { b.onclick = function () { A.pick[t.id] = b.dataset.wpick; delete CACHE[t.id]; audit('Picked ' + b.dataset.wpick + ' for ' + t.name, 'edit'); refreshThread(t); }; });
    el.querySelectorAll('[data-wspot]').forEach(function (b) { b.onclick = function () { A.spot[t.id] = b.dataset.wspot; delete A.slot[t.id]; delete CACHE[t.id]; refreshThread(t); }; });
    el.querySelectorAll('[data-wslot]').forEach(function (b) { b.onclick = function () { A.slot[t.id] = b.dataset.wslot; delete CACHE[t.id]; refreshThread(t); }; });
    bindActs(el, function () { renderAssist(t, el); });
  }
  function bindActs(el, after) {
    el.querySelectorAll('[data-wapprove]').forEach(function (b) { b.onclick = function () {
      var id = b.dataset.wapprove, o = A.actions[id], card = b.closest('.wk-act'), ta = card.querySelector('textarea'), d = R().store().drafts;
      if (d[id] && d[id].approved) { d[id].approved = false; audit('Reopened: ' + o.title, 'edit'); }
      else { var red = E.redact(ta.value); d[id] = { text: red.text, tone: 'base', approved: true }; audit('Approved: ' + o.title + ' (not sent)', 'approve'); R().toast('Approved. Nothing was sent or written.'); }
      R().save(); if (after) after();
    }; });
    el.querySelectorAll('.wk-act textarea').forEach(function (ta) { ta.oninput = function () { var id = ta.closest('.wk-act').dataset.wact; var d = R().store().drafts; d[id] = { text: ta.value, tone: 'base', approved: false }; }; });
  }
  function refreshThread(t) {
    renderAssist(t, document.getElementById('t-assist'));
    var d = R().store().drafts[t.id]; if (d && !d.approved) R().setDraft(t.id, compose(t, 'base'));
  }
  function badges(t) {
    var a = analyse(t), out = '';
    if (a.ticket) out += ' <span class="wk-badge">' + esc(a.ticket.key) + '</span>';
    if (a.ticketDraft) out += ' <span class="wk-badge new">New ticket</span>';
    if (a.eta) out += ' <span class="wk-badge">ETA ' + esc(a.eta.arrive) + '</span>';
    if (/card number/.test(E.redact(inbound(t)).hits.join())) out += ' <span class="wk-badge red">Card hidden</span>';
    return out;
  }
  function showText(text) {
    var r = E.redact(text); var h = esc(r.text).replace(/(•{4} •{4} •{4} \d{4}|••\/••|••••••)/g, '<mark class="wk-red" title="Hidden by Relay">$1</mark>');
    return h + (r.hits.length ? '<span class="wk-redn">Relay hid a ' + esc(r.hits.join(' and ')) + '. It never reaches a draft or log.</span>' : '');
  }
  function label(k) { var o = A.actions[k]; return o ? o.app + ': ' + o.title : k; }
  function reset() { A.log = []; A.pick = {}; A.slot = {}; A.spot = {}; CACHE = {}; if (window.RelayScreens) RelayScreens.paint(); }
  function all() { return RELAY_THREADS.filter(function (t) { return t.assist; }).map(analyse); }
  window.RelayWork = { boot: function () { audit('Read 17 chats, 8 Jira tickets, 4 PRs, 3 calendars and 8 emails (example data)', 'read'); if (window.RelayScreens) RelayScreens.boot(); }, onScreen: function (n) { if (window.RelayScreens) RelayScreens.onScreen(n); },
    badges: badges, showText: showText, renderAssist: renderAssist, compose: compose, audit: audit, label: label, reset: reset,
    talk: function (l) { return window.RelayScreens ? RelayScreens.talk(l) : null; },
    _: { A: A, analyse: analyse, all: all, act: act, actionCard: actionCard, bindActs: bindActs, ticketCard: ticketCard, mapSvg: mapSvg, chip: chip, bar: bar, esc: esc, first: first, prof: prof, sig: sig, tone: tone, inbound: inbound } };
})();
