/* Relay app. Nothing in this file sends anything to any network. */
(function () {
  var CH = {}; RELAY_CHANNELS.forEach(function (c) { CH[c.id] = c; });
  var T = RELAY_THREADS.slice();
  var byId = {}; T.forEach(function (t) { byId[t.id] = t; });
  var V = window.RelayVault;
  var store = { drafts: {} };
  var vault = { mode: 'loading', warned: false, sel: null };
  var state = { screen: 'briefing', filter: 'all', q: '', thread: null, prevScreen: 'inbox', speakReplies: false };

  /* Nothing is written to the device. Drafts live in this page's memory; each save also serializes (Avro) and encrypts (AES-256-GCM) them in memory. */
  function save() {
    if (vault.mode === 'ready') { V.sealAll(store.drafts).then(function () { if (pipeOpen()) paintPipeline(); }); return; }
    if (!vault.warned) { vault.warned = true; toast('Encryption is not available on this page. Nothing is saved.'); }
  }
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function initials(n) { return n.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  function first(n) { return n.split(/[\s,(]/)[0]; }
  function count(t) { return t.unread || t.messages.filter(function (m) { return !m.me; }).length; }
  function bucket(b) { return T.filter(function (t) { return t.bucket === b; }).sort(function (a, z) { return a.order - z.order; }); }
  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 3.5 13.8 9l5.7.2-4.5 3.5 1.6 5.6L12 15l-4.6 3.3L9 12.7 4.5 9.2l5.7-.2z"/></svg>';
  /* Simple original channel marks (not the companies' logo files). */
  var ICON = {
    whatsapp:  '<path d="M12 4a8 8 0 0 0-6.9 12L4 20l4.1-1.1A8 8 0 1 0 12 4z"/><path d="M9.3 9c.2 2.9 2.8 5.5 5.7 5.7l.9-1.4-1.7-.9-.8.7a4 4 0 0 1-2.3-2.3l.7-.8-.9-1.7z" fill="#fff" stroke="none"/>',
    telegram:  '<path d="M20.5 4.5 3.5 11l5.5 2 2 6 3.2-3.8 4.3 3.3z"/><path d="m9 13 7.5-5.5"/>',
    instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".6" fill="#fff"/>',
    messenger: '<path d="M12 4c-4.6 0-8 3.3-8 7.6 0 2.3 1 4.3 2.6 5.7V20l2.7-1.5c.8.2 1.7.4 2.7.4 4.6 0 8-3.3 8-7.6S16.6 4 12 4z"/><path d="m8 13.2 2.8-3 2.2 2 3-2.2-2.8 3-2.2-2z"/>',
    teams:     '<circle cx="9.5" cy="8" r="2.8"/><path d="M4 19c0-3.1 2.4-5.3 5.5-5.3S15 15.9 15 19"/><circle cx="17" cy="9" r="2"/><path d="M16 13.8c2.4-.2 4.3 1.5 4.3 4.2"/>',
    gmail:     '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7.5 7.5 6 7.5-6"/>',
    outlook:   '<rect x="3.5" y="5" width="11" height="14" rx="2"/><ellipse cx="9" cy="12" rx="2.6" ry="3"/><path d="M14.5 8h6v8h-6"/><path d="m14.5 9 3 2.3 3-2.3"/>'
  };
  function chIcon(id) { var c = CH[id] || { mark: '?', color: '#333' }; return '<span class="ch ch-' + id + '" style="background:' + c.color + '"><i>' + c.mark + '</i></span>'; }
  var AVC = ['#2b3547', '#33304a', '#2a3d3a', '#3d3330', '#2f3a4d', '#3a2f3f', '#33402f'];
  function avColor(n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return AVC[h % AVC.length]; }
  function avatar(t) { return '<span class="av" style="background:' + avColor(t.name) + '">' + esc(initials(t.name)) + chIcon(t.channel).replace('class="ch ', 'class="ch chb ') + '</span>'; }
  function wide() { return window.matchMedia('(min-width: 900px)').matches; }
  function toast(msg) { var el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 2200); }

  /* ---------- clock ---------- */
  (function () {
    var d = new Date();
    var day = d.toLocaleDateString('en-US', { weekday: 'long' });
    $('#today-label').textContent = (window.RELAY_WORK ? RELAY_WORK.now.label : day) + ' · since Friday';
    
  })();

  /* ---------- navigation ---------- */
  var app = document.getElementById('app');
  function go(name) {
    if (name === 'thread') { app.classList.add('thread-open'); return; }
    state.screen = name; app.dataset.screen = name;
    if (!wide()) app.classList.remove('thread-open');
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.dataset.screen === name); });
    $$('.tab, .nav-item').forEach(function (b) { b.classList.toggle('active', b.dataset.go === name); });
    if (name === 'connections') renderApproved();
    if (window.RelayWork) RelayWork.onScreen(name);
    var sc = document.querySelector('.screen.active .scroll'); if (sc && name !== 'inbox' && name !== 'briefing') sc.scrollTop = 0;
    if (name === 'inbox') { $('#inbox-dot').style.display = 'none'; }
  }
  $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.go); }); });

  /* ---------- thread item ---------- */
  function item(t) {
    var c = CH[t.channel], d = store.drafts[t.id];
    var tag = d && d.approved ? '<span class="state-tag ok">Approved</span>' : d ? '<span class="state-tag">Draft</span>' : '';
    var sel = state.thread && state.thread.id === t.id && wide() ? ' sel' : '';
    return '<button class="titem' + sel + (t.unread ? ' has-unread' : '') + '" data-thread="' + t.id + '">' + avatar(t) +
      '<span class="tbody"><span class="trow"><span class="tname">' + esc(t.name) + tag + '</span><span class="ttime">' + t.time + '</span></span>' +
      '<span class="tmeta">' + c.name + (t.place ? ' ' + esc(t.place) : '') + ' · ' + esc(t.org) + (window.RelayWork ? RelayWork.badges(t) : '') + '</span>' +
      '<span class="tsum-row"><span class="tsum">' + esc(t.summary) + '</span>' + (t.unread ? '<span class="unread">' + t.unread + '</span>' : '') + '</span></span></button>';
  }
  function bindItems(root) {
    root.querySelectorAll('[data-thread]').forEach(function (b) { b.addEventListener('click', function () { openThread(b.dataset.thread); }); });
  }

  /* ---------- briefing ---------- */
  var GROUPS = [
    { id: 'reply', label: 'Needs a reply from you', cls: 'g-reply' },
    { id: 'waiting', label: 'Waiting on someone else', cls: 'g-waiting' },
    { id: 'ignore', label: 'Can ignore for now', cls: 'g-ignore' }
  ];
  function renderBriefing() {
    var total = T.reduce(function (s, t) { return s + count(t); }, 0);
    var chans = {}; T.forEach(function (t) { chans[t.channel] = 1; });
    animateNum($('#b-total'), total);
    $('#b-chan').textContent = Object.keys(chans).length;
    var r = bucket('reply');
    $('#sum-chans').innerHTML = RELAY_CHANNELS.filter(function (c) { return chans[c.id]; }).map(function (c) { return chIcon(c.id); }).join('');
    $('#rail-count').textContent = r.length;
    $('#c-reply').textContent = r.length; $('#c-wait').textContent = bucket('waiting').length; $('#c-ignore').textContent = bucket('ignore').length;
    $('#b-line').innerHTML = '<b>' + r.length + ' need you.</b> Most urgent: ' + esc(first(r[0].name)) + ' ' + esc(lower(r[0].summary));
    var html = GROUPS.map(function (g) {
      return '<div class="group ' + g.cls + '" id="g-' + g.id + '"><div class="group-h"><span class="gdot"></span>' + g.label + '</div>' + bucket(g.id).map(item).join('') + '</div>';
    }).join('');
    var root = $('#brief-groups'); root.innerHTML = html; bindItems(root);
    var de = $('#de-list');
    de.innerHTML = r.slice(0, 3).map(function (t) { return '<button class="de-item" data-thread="' + t.id + '">' + chIcon(t.channel) + '<span><b>' + esc(t.name) + '</b><small>' + esc(t.summary) + '</small></span><i>' + t.time + '</i></button>'; }).join('');
    bindItems(de);
  }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function animateNum(el, n) {
    var start = performance.now();
    (function step(now) { var p = Math.min((now - start) / 900, 1); el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(start);
  }
  $$('[data-jump]').forEach(function (b) { b.addEventListener('click', function () { var g = $('#g-' + b.dataset.jump); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });

  function briefingText() {
    var r = bucket('reply'), w = bucket('waiting'), ig = bucket('ignore');
    var total = T.reduce(function (s, t) { return s + count(t); }, 0);
    var parts = ['Good morning Alex. ' + total + ' messages came in while you were away. ' + r.length + ' need a reply from you.'];
    r.slice(0, 3).forEach(function (t) { parts.push(first(t.name) + ' on ' + CH[t.channel].name + ': ' + t.summary); });
    if (r.length > 3) parts.push('And ' + (r.length - 3) + ' more that can wait a little.');
    parts.push(w.length + ' threads are waiting on someone else, and ' + ig.length + ' you can ignore, including the family group and newsletters.');
    parts.push('Want me to draft a reply to ' + first(r[0].name) + '?');
    return parts.join(' ');
  }

  /* ---------- speech out ---------- */
  var synth = window.speechSynthesis;
  var voice = null;
  function pickVoice() {
    if (!synth) return;
    var vs = synth.getVoices(); if (!vs.length) return;
    var pref = ['Samantha', 'Google UK English Female', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Karen', 'Daniel'];
    for (var i = 0; i < pref.length; i++) { var v = vs.find(function (x) { return x.name.indexOf(pref[i]) >= 0; }); if (v) { voice = v; return; } }
    voice = vs.find(function (x) { return /^en/i.test(x.lang); }) || vs[0];
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
  function clean(s) { return s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/\n+/g, '. ').replace(/\s+/g, ' '); }
  function speak(text, onend) {
    if (!synth) { toast('Speaking isn’t available in this browser'); return false; }
    synth.cancel();
    var u = new SpeechSynthesisUtterance(clean(text));
    if (voice) u.voice = voice; u.rate = 1.02; u.pitch = 1;
    setMode('speaking');
    u.onend = u.onerror = function () { setMode('idle'); if (onend) onend(); };
    synth.speak(u); return true;
  }
  function stopSpeaking() { if (synth) synth.cancel(); setMode('idle'); }
  function setMode(m) {
    if (window.RelayOrb) RelayOrb.setMode(m);
    var z = $('.mic-zone'); z.classList.toggle('speaking', m === 'speaking'); z.classList.toggle('listening', m === 'listening');
    var pb = $('#play-brief span'); if (pb) pb.textContent = m === 'speaking' && playing ? 'Stop' : 'Play briefing';
    if (m === 'idle') playing = false;
  }
  var playing = false;
  $('#play-brief').addEventListener('click', function () {
    if (playing) { stopSpeaking(); return; }
    playing = true; if (!speak(briefingText())) playing = false; else setMode('speaking');
  });

  /* ---------- inbox ---------- */
  function renderChips() {
    var html = '<button class="chip on" data-f="all">All <span class="n">' + T.length + '</span></button>' +
      RELAY_CHANNELS.map(function (c) {
        var n = T.filter(function (t) { return t.channel === c.id; }).length;
        return '<button class="chip" data-f="' + c.id + '">' + chIcon(c.id) + c.name + ' <span class="n">' + n + '</span></button>';
      }).join('');
    var root = $('#chan-chips'); root.innerHTML = html;
    root.querySelectorAll('.chip').forEach(function (b) { b.addEventListener('click', function () { setFilter(b.dataset.f); }); });
  }
  function setFilter(f) {
    state.filter = f;
    $$('#chan-chips .chip').forEach(function (b) { b.classList.toggle('on', b.dataset.f === f); });
    renderInbox();
  }
  function renderInbox() {
    var q = state.q.toLowerCase();
    var list = T.filter(function (t) {
      return (state.filter === 'all' || t.channel === state.filter) &&
        (!q || (t.name + ' ' + t.org + ' ' + t.summary + ' ' + CH[t.channel].name).toLowerCase().indexOf(q) >= 0);
    }).sort(function (a, z) { return a.order - z.order; });
    var root = $('#thread-list');
    root.innerHTML = list.length ? list.map(item).join('') : '<p class="empty">Nothing here.</p>';
    bindItems(root);
  }
  $('#search').addEventListener('input', function (e) { state.q = e.target.value; renderInbox(); });

  /* ---------- thread ---------- */
  var FULL = ['talk', 'connections', 'autopilot', 'work', 'meetings', 'security', 'more', 'profile', 'jobs', 'insights', 'mail'];
  function openThread(id, withDraft) {
    var t = byId[id]; if (!t) return;
    state.thread = t;
    if (wide() && FULL.indexOf(state.screen) >= 0) go('inbox');
    state.prevScreen = state.screen;
    var c = CH[t.channel];
    $('#detail-empty').hidden = true; $('#s-thread').hidden = false;
    $('#t-av').outerHTML = avatar(t).replace('<span class="av"', '<span class="av" id="t-av"');
    $('#t-name').textContent = t.name;
    $('#t-meta').innerHTML = c.name + (t.place ? ' ' + esc(t.place) : '') + ' · ' + esc(t.org);
    $('#t-summary').innerHTML = '<b>' + STAR + 'Relay’s read</b>' + esc(t.summary) + '<div class="why">' + esc(t.why) + '</div>';
    $('#t-msgs').innerHTML = '<div class="day"><span>Conversation</span></div>' + t.messages.map(function (m) { var txt = window.RelayWork ? RelayWork.showText(m.text) : esc(m.text); return '<div class="m' + (m.me ? ' me' : '') + '">' + (m.by ? '<b class="m-by">' + esc(m.by) + '</b>' : '') + txt + (m.react ? '<span class="m-react">' + m.react.map(function (r) { return '<i>' + r[0] + ' ' + r[1] + '</i>'; }).join('') + (m.thread ? '<i>' + m.thread + ' replies</i>' : '') + '</span>' : '') + '<small>' + (m.me ? 'You · ' : '') + m.t + '</small></div>'; }).join('');
    if (window.RelayWork) RelayWork.renderAssist(t, $('#t-assist'));
    t.unread = 0;
    if (withDraft || store.drafts[id]) showDraft(t); else { $('#draft').hidden = true; $('#thread-cta').style.display = ''; }
    go('thread'); refreshLists();
    $('#t-scroll').scrollTop = 0;
    if (withDraft) setTimeout(function () { $('#draft-text').focus({ preventScroll: true }); }, 300);
  }
  function ensureDraft(t) {
    if (!store.drafts[t.id]) { store.drafts[t.id] = { text: composeFor(t, 'base'), tone: 'base', approved: false }; save(); if (window.RelayWork) RelayWork.audit('Drafted a reply to ' + t.name, 'draft'); }
    return store.drafts[t.id];
  }
  function composeFor(t, tone) {
    if (window.RelayWork && t.assist) return RelayWork.compose(t, tone);
    var d = t.draft || {}; return d[tone] || d.base || ('Hi ' + first(t.name) + ', thanks for the message. I’ll get back to you shortly.\n\nAlex');
  }
  function setDraft(id, text) {
    var t = byId[id]; if (!t) return; var d = ensureDraft(t); d.text = text; d.tone = 'base'; d.approved = false; save();
    if (state.thread && state.thread.id === id && !$('#draft').hidden) { $('#draft-text').value = text; fitDraft(); paintDraftState(d); $$('.tones .chip').forEach(function (b) { b.classList.toggle('on', b.dataset.tone === 'base'); }); }
  }
  function showDraft(t) {
    var d = ensureDraft(t);
    $('#draft').hidden = false; $('#thread-cta').style.display = 'none';
    $('#draft-text').value = d.text; fitDraft();
    paintDraftState(d);
    $$('.tones .chip').forEach(function (b) { b.classList.toggle('on', b.dataset.tone === d.tone); });
  }
  function fitDraft() {
    var ta = $('#draft-text');
    if (wide()) { ta.style.height = ''; return; }
    ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px';
  }
  function paintDraftState(d) {
    var st = $('#draft-state'), ab = $('#draft-approve');
    st.textContent = d.approved ? 'Approved · not sent' : 'Draft'; st.classList.toggle('ok', d.approved);
    ab.textContent = d.approved ? '✓ Approved' : 'Approve'; ab.classList.toggle('done', d.approved);
    refreshLists();
  }
  $('#thread-back').addEventListener('click', function () { stopSpeaking(); app.classList.remove('thread-open'); refreshLists(); });
  $('#make-draft').addEventListener('click', function () {
    var t = state.thread; var b = this; b.querySelector('span').textContent = 'Writing…';
    setTimeout(function () { b.querySelector('span').textContent = 'Draft a reply'; showDraft(t); if (!wide()) $('#draft').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 650);
  });
  $('#draft-text').addEventListener('input', function (e) {
    var d = ensureDraft(state.thread); d.text = e.target.value; d.tone = 'custom'; fitDraft();
    if (d.approved) { d.approved = false; paintDraftState(d); }
    $$('.tones .chip').forEach(function (b) { b.classList.remove('on'); });
    save();
  });
  $$('.tones .chip').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = state.thread, d = ensureDraft(t);
      d.tone = b.dataset.tone; d.text = composeFor(t, d.tone); d.approved = false; save();
      $('#draft-text').value = d.text; fitDraft(); paintDraftState(d);
      $$('.tones .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
    });
  });
  $('#draft-approve').addEventListener('click', function () {
    var d = ensureDraft(state.thread);
    d.text = $('#draft-text').value; d.approved = !d.approved; d.at = Date.now(); save(); paintDraftState(d);
    toast(d.approved ? 'Approved for this session. Nothing was sent.' : 'Back to draft');
    if (window.RelayWork) RelayWork.audit((d.approved ? 'You approved the reply to ' : 'You reopened the reply to ') + state.thread.name + ' (not sent)', d.approved ? 'approve' : 'edit');
  });
  $('#draft-speak').addEventListener('click', function () { speak($('#draft-text').value); });
  $('#t-speak').addEventListener('click', function () { var t = state.thread; speak(t.name + ' on ' + CH[t.channel].name + '. ' + t.summary); });

  function refreshLists() { renderBriefing(); renderInbox(); }

  /* ---------- talk ---------- */
  var convo = $('#convo');
  function say(who, html, plain) {
    var el = document.createElement('div'); el.className = 'say ' + who; el.innerHTML = html;
    convo.appendChild(el); convo.scrollTop = convo.scrollHeight;
    el.querySelectorAll('[data-open]').forEach(function (b) { b.addEventListener('click', function () { openThread(b.dataset.open, b.dataset.draft === '1'); }); });
    return el;
  }
  function mini(list) {
    return '<div class="mini">' + list.map(function (t) {
      return '<button data-open="' + t.id + '">' + chIcon(t.channel) + '<span><b>' + esc(t.name) + '</b> · ' + esc(lower(t.summary)) + '</span></button>';
    }).join('') + '</div>';
  }
  function findSender(q) {
    q = q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
    var best = null, score = 0;
    T.forEach(function (t) {
      var words = (t.name + ' ' + t.org).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2; });
      var s = 0; words.forEach(function (w) { if (new RegExp('\\b' + w + '\\b').test(q)) s += (t.name.toLowerCase().indexOf(w) >= 0 ? 2 : 1); });
      if (t.bucket === 'reply') s += s ? 0.5 : 0;
      if (s > score) { score = s; best = t; }
    });
    return best;
  }
  var CH_ALIASES = { whatsapp: ['whatsapp', 'whats app', 'watsapp'], telegram: ['telegram'], instagram: ['instagram', 'insta', ' ig'], messenger: ['messenger', 'facebook'], teams: ['teams', 'team chat'], gmail: ['gmail', 'g mail'], outlook: ['outlook'] };
  function findChannels(q) {
    var out = [];
    Object.keys(CH_ALIASES).forEach(function (id) { if (CH_ALIASES[id].some(function (a) { return (' ' + q).indexOf(a) >= 0; })) out.push(id); });
    if (!out.length && /\b(e-?mail|mail)\b/.test(q)) out = ['gmail', 'outlook'];
    return out;
  }

  function handle(raw, viaVoice) {
    var q = raw.trim(); if (!q) return;
    say('me', esc(q));
    var l = q.toLowerCase();
    var reply = { html: '', speak: '' };
    var r = bucket('reply');

    if (window.RelayWork && (reply = RelayWork.talk(l) || reply).html) {
      /* handled by work tools */
    } else if (/draft|reply|respond|write back|answer/.test(l)) {
      var t = findSender(l);
      if (!t) {
        reply.html = 'Sure. Who should I draft for? Here’s who is waiting on you:' + mini(r);
        reply.speak = 'Sure. Who should I draft for? ' + r.map(function (x) { return first(x.name); }).join(', ') + ' are waiting on you.';
      } else {
        var d = ensureDraft(t);
        reply.html = 'Here’s a draft for <b>' + esc(t.name) + '</b> on ' + CH[t.channel].name + ':<div class="m" style="margin-top:10px;max-width:100%;background:var(--bg)">' + esc(d.text) + '</div>' +
          '<button class="btn ghost open" data-open="' + t.id + '" data-draft="1">Open to edit or approve</button>' +
          '<div class="nosend" style="margin-top:8px">Nothing is sent. You approve it first.</div>';
        reply.speak = 'Here’s a draft for ' + first(t.name) + '. ' + d.text + '. Nothing is sent until you approve it.';
        refreshLists();
      }
    } else if (findChannels(l).length && /(came|what|new|any|show|check|on|in)/.test(l)) {
      var ids = findChannels(l);
      var list = T.filter(function (t) { return ids.indexOf(t.channel) >= 0; }).sort(function (a, z) { return a.order - z.order; });
      var names = ids.map(function (i) { return CH[i].name; }).join(' and ');
      var n = list.reduce(function (s, t) { return s + count(t); }, 0);
      reply.html = '<b>' + n + ' messages</b> on ' + names + ' across ' + list.length + ' chats:' + mini(list);
      reply.speak = n + ' messages on ' + names + '. ' + list.map(function (t) { return first(t.name) + ': ' + t.summary; }).join(' ');
    } else if (/need|urgent|important|priority|reply to|waiting on me|attention/.test(l)) {
      reply.html = '<b>' + r.length + ' things need you</b>, most urgent first:' + mini(r);
      reply.speak = r.length + ' things need you. ' + r.slice(0, 3).map(function (t) { return first(t.name) + ' on ' + CH[t.channel].name + ': ' + t.summary; }).join(' ') + (r.length > 3 ? ' Plus ' + (r.length - 3) + ' smaller ones.' : '');
    } else if (/summar|today|brief|overnight|catch me up|what.*(happen|miss)/.test(l)) {
      var w = bucket('waiting'), ig = bucket('ignore');
      var total = T.reduce(function (s, t) { return s + count(t); }, 0);
      var top = r.slice(0, 3).map(function (t) { return '• <b>' + esc(first(t.name)) + '</b> (' + CH[t.channel].name + '): ' + esc(lower(t.summary)); }).join('<br>');
      reply.html = '<b>' + total + ' messages</b> came in across ' + Object.keys(T.reduce(function (o, t) { o[t.channel] = 1; return o; }, {})).length + ' apps.<br><br>' + top +
        '<br><br>' + w.length + ' threads are waiting on others (Priya’s fix is in QA, Kamran confirms dinner by Wednesday). ' + ig.length + ' you can skip: family group, promos, newsletters, alerts.';
      reply.speak = briefingText();
    } else if (/thank|cheers|great|nice/.test(l)) {
      reply.html = 'Anytime. I’m here when you need me.'; reply.speak = 'Anytime.';
    } else {
      reply.html = 'I can help with:<br>• What needs me?<br>• Summarize today<br>• Draft a reply to Sara, Omar, Lena…<br>• Any update on the checkout bug?<br>• When am I free Thursday?<br>• Where is order 1048?<br>• Run my Monday catch-up';
      reply.speak = 'Try asking what needs you, summarize today, or draft a reply to someone.';
    }
    var typing = say('agent', '<span style="opacity:.6">…</span>');
    setTimeout(function () {
      typing.remove(); say('agent', reply.html);
      if ((viaVoice || state.speakReplies) && reply.speak && synth) speak(reply.speak);
    }, 420);
  }
  $$('#cmds .chip').forEach(function (b) { b.addEventListener('click', function () { handle(b.dataset.cmd, false); }); });
  $('#typebox').addEventListener('submit', function (e) { e.preventDefault(); var i = $('#typed'); handle(i.value, false); i.value = ''; });

  /* ---------- speech in ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null, listening = false;
  var label = $('#mic-label');
  if (SR) {
    rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = function (e) {
      var txt = '', fin = false;
      for (var i = e.resultIndex; i < e.results.length; i++) { txt += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; }
      label.textContent = '“' + txt + '”';
      if (fin) { stopListen(); handle(txt, true); }
    };
    rec.onerror = function (e) {
      stopListen();
      label.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Mic blocked here. Type below instead.' : e.error === 'no-speech' ? 'Didn’t catch that. Tap and try again.' : 'Voice isn’t available right now. Type below instead.';
      if (e.error !== 'no-speech') $('#typed').focus();
    };
    rec.onend = function () { if (listening) stopListen(); };
  }
  function stopListen() { listening = false; setMode('idle'); if (label.textContent === 'Listening…') label.textContent = 'Tap the mic to talk'; }
  $('#mic').addEventListener('click', function () {
    stopSpeaking();
    if (!rec) { label.textContent = 'Voice input isn’t supported in this browser. Type below, it works the same.'; $('#typed').focus(); return; }
    if (listening) { rec.stop(); stopListen(); return; }
    try { rec.start(); listening = true; setMode('listening'); label.textContent = 'Listening…'; } catch (e) { label.textContent = 'Tap again to talk'; }
  });

  /* ---------- connections ---------- */
  function renderConnections() {
    $('#conn-list').innerHTML = RELAY_CHANNELS.map(function (c) {
      return '<div class="conn">' + chIcon(c.id) + '<div><b>' + c.name + '</b><small>Official ' + c.name + ' sign-in</small></div><span class="state off">Not linked</span></div>';
    }).join('');
    $('#v-listen').textContent = SR ? 'Browser speech recognition' : 'Not supported here, typing works the same';
    $('#v-listen-pill').textContent = SR ? 'Browser' : 'Unavailable'; $('#v-listen-pill').className = 'state' + (SR ? '' : ' off');
    $('#v-speak').textContent = synth ? 'Browser voice' + (voice ? ' (' + voice.name + ')' : '') : 'Not supported here';
    $('#v-speak-pill').textContent = synth ? 'Browser' : 'Unavailable'; $('#v-speak-pill').className = 'state' + (synth ? '' : ' off');
  }
  function renderApproved() {
    renderConnections();
    var ids = Object.keys(store.drafts).filter(function (k) { return store.drafts[k].approved; });
    $('#approved-list').innerHTML = ids.length ? ids.map(function (k) {
      var t = byId[k] || { name: (window.RelayWork ? RelayWork.label(k) : k), channel: null }; return '<div class="ap-item"><b>' + esc(t.name) + '</b> · ' + (t.channel ? CH[t.channel].name : 'Work app') + ' <span class="state-tag ok">Approved · not sent</span><p>' + esc(store.drafts[k].text) + '</p></div>';
    }).join('') : '<p class="muted">None yet.</p>';
  }
  $('#reset-session').addEventListener('click', function () {
    store = { drafts: {} }; if (window.RelayWork) RelayWork.reset();
    V.clear().then(function () { if (pipeOpen()) paintPipeline(); });
    renderApproved(); refreshLists(); toast('Session drafts cleared');
  });

  /* ---------- security: in-memory pipeline ---------- */
  function pipeOpen() { return !$('#pipe').hidden; }
  function paintPipeline() {
    var ids = V.ids(), box = $('#pipe-body'), sel = $('#pipe-sel');
    if (ids.indexOf(vault.sel) < 0) vault.sel = ids[0] || null;
    sel.hidden = ids.length < 2;
    sel.innerHTML = ids.map(function (id) { return '<option value="' + id + '"' + (id === vault.sel ? ' selected' : '') + '>' + esc(byId[id] ? byId[id].name : (window.RelayWork ? RelayWork.label(id) : id)) + '</option>'; }).join('');
    if (!vault.sel) { box.innerHTML = '<p class="muted">No draft in memory yet. Open a thread and tap “Draft a reply”, then come back.</p>'; return; }
    var r = V.record(vault.sel), plain = r.plain, name = byId[vault.sel] ? byId[vault.sel].name : (window.RelayWork ? RelayWork.label(vault.sel) : vault.sel);
    box.innerHTML =
      step(1, 'Draft in memory', 'Plain text, only in this page', '<div class="pv-plain"><b>' + esc(name) + '</b><br>' + esc(plain.text) + '</div>' +
        '<div class="pv-meta">approved: ' + plain.approved + ' · at: ' + plain.at + '</div>') +
      step(2, 'Serialized with Avro', r.avro.length + ' bytes · RelayDraft schema', '<pre class="stored">' + V.hex(r.avro) + '</pre>') +
      step(3, 'Encrypted with AES-256-GCM', r.ct.length + ' bytes · 12-byte IV', '<div class="pv-meta">IV (base64)</div><pre class="stored">' + V.b64(r.iv) + '</pre><div class="pv-meta">Ciphertext (base64)</div><pre class="stored">' + V.b64(r.ct) + '</pre>') +
      '<p class="pv-check" id="pv-check">Checking round trip…</p>' +
      '<details class="pv-schema"><summary>Avro schema</summary><pre class="stored">' + esc(JSON.stringify(V.schema, null, 1)) + '</pre></details>';
    var shown = vault.sel;
    V.open(shown).then(function (d) {
      var el = $('#pv-check'); if (!el) return;
      var same = d && d.text === plain.text && d.approved === plain.approved && d.threadId === plain.threadId;
      el.textContent = same ? '✓ Decrypted and decoded in memory: matches the draft. The ciphertext is not the text.' : 'Round trip did not match.';
    });
  }
  function step(n, title, sub, html) { return '<div class="pv-step"><div class="pv-n">' + n + '</div><div class="pv-main"><b>' + title + '</b><small>' + sub + '</small>' + html + '</div></div>'; }
  $('#show-pipe').addEventListener('click', function () {
    var open = $('#pipe').hidden; $('#pipe').hidden = !open; this.textContent = open ? 'Hide pipeline' : 'Show pipeline';
    if (open) paintPipeline();
  });
  $('#pipe-sel').addEventListener('change', function () { vault.sel = this.value; paintPipeline(); });

  function renderSecurity() {
    var ok = vault.mode === 'ready', loading = vault.mode === 'loading';
    var pill = $('#sec-pill');
    pill.textContent = ok ? 'Nothing saved' : loading ? 'Checking…' : 'Not active';
    pill.className = 'state' + (ok ? '' : ' off');
    $('#sec-unavail').hidden = ok || loading;
    $('#sec-unavail').textContent = 'Encryption needs a secure page (https or localhost). Without it Relay does not encrypt, and still saves nothing. Everything else works as usual.';
    $('#show-pipe').parentNode.hidden = !ok;
    if (!ok) $('#pipe').hidden = true;
    var de = $('#draft-enc');
    de.querySelector('span').textContent = ok ? 'Serialized with Avro, encrypted with AES-256-GCM in memory. Nothing is saved.' : loading ? 'Checking encryption…' : 'Encryption is not available on this page. Nothing is saved.';
    var eb = $('#enc-badge');
    eb.dataset.state = ok ? 'on' : loading ? 'loading' : 'off';
    $('#eb-main').textContent = ok ? 'Encrypted' : loading ? 'Checking' : 'Not active';
    $('#eb-sub').textContent = ok ? 'Nothing saved' : loading ? 'encryption' : 'needs https';
    $('#rail-sec').dataset.state = eb.dataset.state;
    $('#rs-main').textContent = ok ? 'Encrypted in memory' : loading ? 'Checking' : 'Encryption off';
    $('#rs-sub').textContent = ok ? 'Nothing saved' : loading ? 'encryption' : 'needs https';
  }
  $('#rail-sec').addEventListener('click', function () { $('#enc-badge').click(); });
  $('#enc-badge').addEventListener('click', function () {
    state.prevScreen = 'inbox'; go('security');
  });

  /* ---------- install (PWA) ---------- */
  /* Only a hint inside Connections. The browser's own install prompt is shown only if the person taps "Install". */
  (function () {
    var deferred = null, btn = $('#install-btn'), pill = $('#install-pill');
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (standalone) { $('#install-lead').textContent = 'Relay is installed on this device.'; $('#install-steps').hidden = true; pill.textContent = 'Installed'; pill.className = 'state'; }
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (!standalone) btn.hidden = false; });
    btn.addEventListener('click', function () {
      if (!deferred) return; deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; btn.hidden = true; });
    });
    window.addEventListener('appinstalled', function () { btn.hidden = true; toast('Relay installed'); });
    /* Service worker caches the static app shell only. It never sees drafts or keys. */
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    }
  })();

  /* ---------- boot ---------- */
  renderBriefing(); renderChips(); renderInbox(); renderConnections(); renderSecurity();
  V.init().then(function (r) { vault.mode = r.status; renderSecurity(); });
  window.Relay = { go: go, openThread: openThread, handle: handle, setDraft: setDraft, ensureDraft: ensureDraft, refresh: refreshLists, toast: toast, save: save, store: function () { return store; }, byId: byId, CH: CH, chIcon: chIcon, esc: esc, wide: wide };
  if (window.RelayWork) RelayWork.boot();
})();
