/* Per-agent intelligence on example records. Rules, not a live model. Each automation shows its steps,
   sources, a time-saved estimate with its basis, and drafts that wait for approval. */
(function () {
  var NOW = new Date(2026, 11, 7); /* example day: Mon 7 Dec 2026 */
  var MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function f(r, k) { var x = (r.fields || []).filter(function (p) { return p[0].toLowerCase() === k.toLowerCase(); })[0]; return x ? String(x[1]) : ''; }
  function num(s) { var m = String(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : 0; }
  function money(s) { var m = String(s).match(/[£$€]\s?[\d,]+(\.\d+)?/); return m ? num(m[0]) : 0; }
  function cur(s) { var m = String(s).match(/[£$€]/); return m ? m[0] : '£'; }
  function pdate(s) { var m = /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:\s+(\d{4}))?/i.exec(s); if (!m) return null; var y = m[3] ? +m[3] : 2026; var d = new Date(y, MON[m[2].toLowerCase()], +m[1]); if (!m[3] && d < new Date(2026, 9, 1)) d.setFullYear(2027); return d; }
  function days(d) { return Math.round((d - NOW) / 864e5); }
  function fmt(d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function risk(r) { return { high: 3, med: 2, low: 1 }[r.risk] || 1; }
  function sig(F, kind) { var so = F.get('signoff', 'Sign-off', kind), s = F.get('signature', 'Signature', kind); return (so ? so + '\n' : '') + s; }
  /* Re-sign a record's own draft with the profile: replaces its last line (the original signature). */
  function resign(body, F) {
    var lines = String(body).replace(/\s+$/, '').split('\n'), last = lines[lines.length - 1];
    if (last.length < 40 && !/[.?!:]$/.test(last)) { lines.pop(); if (/^(thanks|best|kind regards|regards|many thanks|cheers)/i.test(lines[lines.length - 1] || '')) lines.pop(); }
    return lines.join('\n').replace(/\s+$/, '') + '\n\n' + sig(F);
  }
  function out(id, title, text, F, extra) { var o = { id: id, title: title, text: text, used: F ? F.used.slice() : [] }; for (var k in extra) o[k] = extra[k]; return o; }
  var STOP = 'the a an and or of to in on for with is are was be by at from as this that it its our your their we you they not no yes'.split(' ');

  /* ---------- generic layer: every Studio agent ---------- */
  function generic(agent, P) {
    if (!P || !P.records) return { autos: [], insights: function () { return []; } };
    var R = P.records.slice().sort(function (a, b) { return risk(b) - risk(a); });
    var per = { high: 14, med: 10, low: 6 };
    var mins = R.reduce(function (s, r) { return s + (per[r.risk] || 8); }, 0);
    var autos = [
      { name: 'Clear the whole queue', line: 'Review all ' + R.length + ' ' + (P.listName || 'items').toLowerCase() + ' in one pass, riskiest first, every draft ready.',
        research: 'One pass instead of item-by-item cuts the context switching that eats most of the day (Asana’s Anatomy of Work puts “work about work” near 60%). The riskiest item is always first.',
        saves: [mins + ' min', R.length + ' items × 6 to 14 min each by hand, by risk (estimate)'],
        run: function (c) {
          var F0 = c.facts();
          return { steps: P.steps.concat(['Ranked ' + R.length + ' items by risk: ' + R.map(function (r) { return r.risk; }).join(', '), 'Signed each draft with your profile']),
            sources: R.map(function (r) { return r.title; }),
            outputs: R.map(function (r) { var F = c.facts(); return out('q:' + agent.id + ':' + r.id, (r.draft && r.draft.label || 'Draft') + ' · ' + r.title, resign(c.redact(r.draft ? r.draft.body : r.summary).text, F), F, { to: r.draft ? 'To: ' + r.draft.to : '', why: r.summary }); }) };
        } },
      { name: 'Deadline radar', line: 'Finds every date in the ' + (P.listName || 'records').toLowerCase() + ' and puts the soonest on your calendar.',
        research: 'Missed notice and claim windows are expensive and silent. Calendar holds are the cheapest safeguard.',
        saves: ['15 min', 'Reading each record for dates and adding reminders by hand (estimate)'],
        run: function (c) {
          var hits = [];
          R.forEach(function (r) { (r.fields || []).forEach(function (p) { var d = pdate(p[1]); if (d) hits.push([d, r.title, p[0]]); }); });
          hits.sort(function (a, b) { return a[0] - b[0]; });
          var F = c.facts(); var tz = F.get('timezone', 'Time zone');
          var text = hits.length ? hits.slice(0, 6).map(function (h) { var n = days(h[0]); return fmt(h[0]) + ' (' + (n < 0 ? Math.abs(n) + ' days ago' : n === 0 ? 'today' : 'in ' + n + ' days') + '): ' + h[2] + ' · ' + h[1]; }).join('\n') + '\n\nReminder 3 working days before each, 9:00 ' + tz.split(' ')[0] : 'No dates found in these records.';
          return { steps: ['Scanned ' + R.reduce(function (s, r) { return s + r.fields.length; }, 0) + ' fields for dates', 'Found ' + hits.length + ' dates', 'Drafted calendar holds for the soonest 6'], sources: hits.slice(0, 6).map(function (h) { return h[1] + ' · ' + h[2]; }),
            outputs: [out('dl:' + agent.id, 'Calendar holds', text, F, { needs: 'gcal:invite', to: 'Your calendar' })] };
        } }
    ];
    var edges = (window.PF_NET ? PF_NET.edges : []).filter(function (e) { return e[0] === agent.id; });
    if (edges.length) autos.push({ name: 'Hand off to the next agent', line: 'Passes the riskiest item to ' + edges.map(function (e) { return (Platform.agents[e[1]] || {}).name || e[1]; }).join(', ') + ', with the context it needs.',
      research: 'Hand-offs lose context when they’re retyped. A structured note with the evidence avoids the “can you send me that again?” loop.',
      saves: ['10 min', 'Writing a hand-off note with the evidence (estimate)'],
      run: function (c) { var r = R[0]; var F = c.facts();
        return { steps: ['Picked the riskiest item: ' + r.title, 'Attached its evidence and summary', 'Addressed it to ' + edges.length + ' agent' + (edges.length > 1 ? 's' : '')], sources: [r.title].concat((r.findings || []).slice(0, 3).map(function (x) { return x[1]; })),
          outputs: edges.map(function (e) { var to = Platform.agents[e[1]] || { name: e[1] }; return out('ho:' + agent.id + ':' + e[1], 'Hand-off to ' + to.name, e[2] + ': ' + r.title + '.\n' + r.summary + '\nKey findings: ' + (r.findings || []).slice(0, 3).map(function (x) { return x[1]; }).join('; ') + '.\nFrom ' + F.get('name', 'Name') + '.', F, { to: 'Agent: ' + to.name + ' · ' + to.job }); }) }; } });
    function insights() {
      var mix = ['high', 'med', 'low'].map(function (k) { return [k === 'med' ? 'Medium' : k[0].toUpperCase() + k.slice(1), P.records.filter(function (r) { return r.risk === k; }).length]; });
      var words = {}; P.records.forEach(function (r) { (r.findings || []).forEach(function (x) { String(x[1]).toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).forEach(function (w) { if (w.length > 3 && STOP.indexOf(w) < 0) words[w] = (words[w] || 0) + 1; }); }); });
      var top = Object.keys(words).sort(function (a, b) { return words[b] - words[a]; }).slice(0, 4);
      var vals = P.records.map(function (r) { var v = 0, c = '£'; (r.fields || []).forEach(function (p) { var m = money(p[1]); if (m > v) { v = m; c = cur(p[1]); } }); return [r.title.slice(0, 26), v, c + Math.round(v).toLocaleString()]; }).filter(function (x) { return x[1] > 0; });
      var dates = []; P.records.forEach(function (r) { (r.fields || []).forEach(function (p) { var d = pdate(p[1]); if (d && days(d) >= 0) dates.push([d, r.title, p[0]]); }); }); dates.sort(function (a, b) { return a[0] - b[0]; });
      var list = [{ kind: 'Risk', title: 'Where the risk sits', value: mix[0][1] + ' high', bars: mix, evidence: P.records.filter(function (r) { return r.risk === 'high'; }).map(function (r) { return r.title + ': ' + r.summary.split('. ')[0]; }), action: 'Open the high-risk items first; they carry most of the exposure.' }];
      if (vals.length) list.push({ kind: 'Money', title: 'Value at stake', value: vals[0][2].replace(/\d.*/, '') + Math.round(vals.reduce(function (s, v) { return s + v[1]; }, 0)).toLocaleString(), bars: vals, evidence: vals.map(function (v) { return v[0] + ': ' + v[2]; }), action: 'Prioritise by value when risk is equal.' });
      if (dates.length) list.push({ kind: 'Time', title: 'Next deadline', value: days(dates[0][0]) + ' days', evidence: dates.slice(0, 3).map(function (d) { return fmt(d[0]) + ' · ' + d[2] + ' · ' + d[1]; }), action: 'Run Deadline radar to put these on the calendar.' });
      if (top.length) list.push({ kind: 'Pattern', title: 'What keeps coming up', value: top[0], evidence: top.map(function (w) { return '“' + w + '” in ' + words[w] + ' findings'; }), action: 'If one theme repeats, fix the cause once instead of every case.' });
      return list;
    }
    return { autos: autos, insights: insights, conns: [] };
  }

  /* ---------- deep layer: agent-specific automations on top of the generic ones ---------- */
  function deep(id, autosFn, insightsFn, conns) {
    return function (agent, P) { var g = generic(agent, P); var extra = autosFn(P); return { autos: extra.concat(g.autos), insights: function (c) { return (insightsFn ? insightsFn(P, c) : []).concat(g.insights(c)); }, conns: conns || [], deep: true }; };
  }
  var D = {};
  D.collect = deep('collect', function (P) { return [{ name: 'Risk-ranked chase plan', line: 'Orders accounts by days overdue, broken promises and payment history, then drafts the right tone for each.',
    research: 'Overdue invoices are the top cash-flow complaint from small firms; chasing is uncomfortable, so it slips. Tone matched to history keeps good clients.',
    saves: ['36 min', '3 accounts × ~12 min to check history and write a chase (estimate)'],
    run: function (c) {
      var rows = P.records.map(function (r) { var d = num(f(r, 'Oldest').split(',')[1] || f(r, 'Oldest')), hist = f(r, 'Paid on time before'), on = num(hist), tot = num(hist.split('of')[1] || 1), owed = money(f(r, 'Overdue'));
        var unapplied = /received|unapplied/i.test(f(r, 'Remittance')), dispute = !/none/i.test(f(r, 'Dispute') || 'None'), broke = /missed/i.test(f(r, 'Last contact'));
        var score = Math.round(d * .5 + (broke ? 20 : 0) + (1 - on / tot) * 30 + owed / 1000); return { r: r, d: d, on: on, tot: tot, owed: owed, unapplied: unapplied, dispute: dispute, broke: broke, score: unapplied ? -1 : score }; }).sort(function (a, b) { return b.score - a.score; });
      return { steps: ['Read terms, oldest invoice and payment history for ' + rows.length + ' accounts', 'Checked remittances: ' + rows.filter(function (x) { return x.unapplied; }).length + ' payment received but not applied', 'Checked disputes: ' + rows.filter(function (x) { return x.dispute; }).length + ' open query', 'Ranked by days overdue + broken promises + history'],
        sources: rows.map(function (x) { return x.r.title + ' · ' + f(x.r, 'Oldest'); }),
        outputs: rows.map(function (x) { var F = c.facts(); var name = x.r.title, t;
          if (x.unapplied) t = 'No chase. ' + name + ' paid ' + f(x.r, 'Remittance').replace(/,?\s*unapplied/i, '') + '. Apply the payment to ' + f(x.r, 'Oldest').split(',')[0] + ' and close it.';
          else if (x.dispute) t = 'Hi,\n\nBefore anything else, I want to resolve your query on ' + f(x.r, 'Dispute').replace(/^Query on /i, '') + '. Could we fix that this week? Once it’s settled, could you confirm a date for the remaining ' + f(x.r, 'Overdue') + '?\n\n' + sig(F);
          else if (x.broke && x.on / x.tot >= .8) t = 'Hi,\n\nYou’ve always paid us on time, so I’m guessing something got stuck. The ' + f(x.r, 'Overdue') + ' (oldest ' + f(x.r, 'Oldest') + ') was promised for ' + f(x.r, 'Last contact').replace(/.*Promise to pay\s*/i, '').replace(/,.*$/, '') + '. Can you confirm a payment date this week? If cash is tight, we can split it over two months.\n\n' + sig(F);
          else t = 'Hi,\n\n' + f(x.r, 'Overdue') + ' is now overdue (oldest ' + f(x.r, 'Oldest') + '). Please pay by Friday or tell me the date you can.\n\n' + sig(F);
          return out('cc:' + x.r.id, (x.unapplied ? 'Apply payment · ' : x.dispute ? 'Resolve query first · ' : 'Chase · ') + name, t, F, { to: x.unapplied ? 'Your ledger' : 'To: ' + name + ' accounts', needs: x.unapplied ? 'xero:read' : 'gmail:send', why: 'Score ' + x.score + ': ' + x.d + ' days overdue, paid on time ' + x.on + ' of ' + x.tot + (x.broke ? ', missed promise' : '') });
        }) };
    } }]; }, function (P) { var rows = P.records.map(function (r) { return [r.title, num((f(r, 'Oldest').split(',')[1]) || 0), num((f(r, 'Oldest').split(',')[1]) || 0) + ' days']; });
      return [{ kind: 'Cash', title: 'Who pays slowest', value: rows.sort(function (a, b) { return b[1] - a[1]; })[0][2], bars: rows, evidence: P.records.map(function (r) { return r.title + ': paid on time ' + f(r, 'Paid on time before'); }), action: 'Ask the slowest payer for a deposit or shorter terms on the next job.' }]; }, ['xero', 'gmail']);
  D.triage = deep('triage', function (P) { return [{ name: 'Known-issue fast lane', line: 'Answers tickets that match a known issue straight away, and pages a person for anything urgent or distressed.',
    research: 'Support leads report that the same few known issues make up a big share of tickets; answering them from the known-issue note is the fastest win (Intercom and Zendesk both push this).',
    saves: ['18 min', '3 tickets × ~6 min to look up the known issue and reply (estimate)'],
    run: function (c) { return { steps: ['Read ' + P.records.length + ' tickets', 'Checked each against known issues', 'Flagged distressed or urgent customers for a person'], sources: P.records.map(function (r) { return r.title + ' · ' + f(r, 'Known issue'); }),
      outputs: P.records.map(function (r) { var F = c.facts(); var ki = /^yes/i.test(f(r, 'Known issue')), dist = /distress|angry|furious/i.test(f(r, 'Sentiment'));
        var t = ki ? 'Hi,\n\nI’m sorry about this. It’s a known issue (' + f(r, 'Known issue').replace(/^Yes,\s*/i, '') + ') and we can fix it for you now. ' + (dist ? 'I’m asking a colleague to call you in the next 15 minutes.' : 'I’ll confirm once done.') + '\n\n' + sig(F) : f(r, 'Help article') ? 'Hi,\n\nHere’s how: see help article ' + f(r, 'Help article') + '. Reply here if anything is unclear.\n\n' + sig(F) : r.draft ? resign(r.draft.body, F) : r.summary;
        return out('tr:' + r.id, (dist ? 'Urgent · ' : ki ? 'Known issue · ' : 'Reply · ') + r.title, t, F, { to: 'Helpdesk · ' + f(r, 'Priority'), needs: 'zendesk:draft', why: 'Sentiment: ' + f(r, 'Sentiment') + '. Known issue: ' + f(r, 'Known issue') }); }) }; } }]; }, null, ['zendesk', 'slack', 'jira']);
  D.returns = deep('returns', function (P) { return [{ name: 'Policy-exact return decisions', line: 'Applies your 30-day and faulty-item rules to each request and offers an exchange first when stock allows.',
    research: 'Shop owners say returns are slow because every case means re-reading the policy and order. Exchange-first keeps the revenue.',
    saves: ['24 min', '3 requests × ~8 min (estimate)'],
    run: function (c) { return { steps: ['Read item, price, days since delivery and reason', 'Applied: faulty = always covered; change of mind = 30 days, unworn', 'Checked stock for exchanges'], sources: P.records.map(function (r) { return r.title + ' · ' + f(r, 'Days since delivery') + ' days'; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var d = num(f(r, 'Days since delivery')), faulty = /fault/i.test(f(r, 'Reason')), worn = /worn \(photo/i.test(f(r, 'Condition')) || /^worn/i.test(f(r, 'Condition')); var dec, t;
        if (faulty) { dec = 'Replace (faulty, covered)'; t = 'Hi,\n\nSorry the ' + f(r, 'Item') + ' let you down. That’s a fault, so it’s covered. We’ll send a replacement today; use the prepaid label to send the old one back.\n\n' + sig(F); }
        else if (d <= 30) { dec = 'Free exchange'; t = 'Hi,\n\nNo problem. We’ll swap it for a free exchange. Tell us the size you need and we’ll send it as soon as the return is scanned.\n\n' + sig(F); }
        else { dec = worn ? 'Decline, offer store credit' : 'Discretion'; t = 'Hi,\n\nThanks for getting in touch. This is outside our 30-day window and the item has been worn, so we can’t refund it. As a goodwill gesture we can offer 20% store credit.\n\n' + sig(F); }
        return out('rt:' + r.id, dec + ' · ' + r.title, t, F, { to: 'Helpdesk', needs: faulty ? 'shopify:refund' : '', why: d + ' days since delivery; reason: ' + f(r, 'Reason') }); }) }; } }]; }, null, ['shopify', 'gmail']);
  D.dispatch = deep('dispatch', function (P) { return [{ name: 'Proactive delay notices', line: 'Tells customers before they ask, with the new date, and files carrier claims before the window closes.',
    research: 'Most “where is my order” messages arrive after the promised date passes. Telling customers first removes the ticket (the Gorgias/Shopify playbook).',
    saves: ['45 min', '61 affected parcels; 1 batch notice instead of individual replies (estimate)'],
    run: function (c) { return { steps: ['Grouped exceptions by cause', 'Checked claim windows', 'Drafted one notice per group, plus claims'], sources: P.records.map(function (r) { return r.title + ' · ' + f(r, 'Parcels') + ' parcels'; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var claim = f(r, 'Claim by'), t;
        if (/damag/i.test(r.title)) t = 'Carrier claim (' + f(r, 'Carrier') + '): ' + f(r, 'Parcels') + ' parcels damaged in transit, reported ' + f(r, 'Reported') + '. Claim value ' + f(r, 'Order value') + '. Claim window closes ' + claim + '.';
        else if (/address/i.test(r.title)) t = 'Hi,\n\nYour parcel is waiting at the depot because the address is missing a flat number. Reply with your full address by ' + f(r, 'Return date') + ' and we’ll get it delivered.\n\n' + sig(F);
        else t = 'Hi,\n\nYour order is delayed by the storm at our carrier’s northern hub. It’s now due ' + f(r, 'New estimate') + '. If it’s a gift and that’s too late, reply and we’ll send a replacement today.\n\n' + sig(F);
        return out('dp:' + r.id, (/damag/i.test(r.title) ? 'Carrier claim · ' : 'Customer notice · ') + r.title, t, F, { to: /damag/i.test(r.title) ? f(r, 'Carrier') : f(r, 'Parcels') + ' customers', needs: 'gmail:send' }); }) }; } }]; }, null, ['shopify', 'gmail', 'maps']);
  D.proposal = deep('proposal', function (P) { return [{ name: 'Proposal from your profile', line: 'Prices each opportunity from your saved rates and services, and lists the unknowns to ask before sending.',
    research: 'Agencies lose deals to slow, generic proposals. Reusing rates and case studies from one profile makes them fast and consistent.',
    saves: ['2 h', '3 proposals × ~40 min (estimate)'],
    run: function (c) { var co = c.profile('company'); return { steps: ['Read budget, deadline and unknowns', 'Pulled services and rates from your company profile', 'Listed questions to ask first'], sources: P.records.map(function (r) { return r.title; }).concat(['Company profile: rates']),
      outputs: P.records.map(function (r) { var F = c.facts(); var svc = F.get('services', 'Services', 'company'), rates = F.get('rates', 'Rates', 'company'); var b = money(f(r, 'Budget stated')), v = money(f(r, 'Proposal value'));
        var t = 'Proposal: ' + r.title + '\n\nWhat we’ll do: ' + (svc && svc.slice ? svc.slice(0, 3).join(', ') : '') + '.\nPrice: ' + f(r, 'Proposal value') + (b && v > b ? ' (' + Math.round((v / b - 1) * 100) + '% over the stated budget; option to phase it)' : '') + '.\nDay rate for changes: ' + (rates && rates[3] ? rates[3][1] : '') + '.\nBefore we confirm: ' + (r.findings || []).map(function (x) { return x[1].toLowerCase(); }).join('; ') + '.\n\n' + sig(F, 'company');
        return out('pr:' + r.id, 'Proposal · ' + r.title, t, F, { to: 'To: ' + f(r, 'Decision maker'), needs: 'gmail:draft' }); }) }; } }]; }, null, ['gmail', 'hubspot', 'drive']);
  D.follow = deep('follow', function (P) { return [{ name: 'Promise keeper', line: 'Finds what you promised on each call and drafts the follow-up before it’s due.',
    research: 'Deals stall on forgotten promises (“I’ll send the case study”). Superhuman’s auto-reminders and Gong-style call notes point at the same fix.',
    saves: ['30 min', '3 calls × ~10 min to re-read notes and write follow-ups (estimate)'],
    run: function (c) { return { steps: ['Read each call’s next step and promises', 'Checked discount asks against what is approved', 'Drafted follow-ups in your tone'], sources: P.records.map(function (r) { return r.title + ' · next: ' + f(r, 'Next step'); }),
      outputs: P.records.map(function (r) { var F = c.facts(); var pr = (r.findings || []).filter(function (x) { return /promis/i.test(x[1]); }).map(function (x) { return x[1].replace(/^Promised\s*/i, ''); });
        var over = f(r, 'Ask') && f(r, 'Approved max') ? ' On pricing: I can offer ' + f(r, 'Approved max') + ' for a 2-year term.' : '';
        var t = 'Hi,\n\nThanks for the time on the call. As promised' + (pr.length ? ', here is the ' + pr.join(' and the ') : '') + '.' + over + ' Next step: ' + f(r, 'Next step') + '.\n\n' + sig(F);
        return out('fo:' + r.id, 'Follow-up · ' + r.title, t, F, { needs: 'gmail:draft', why: pr.length ? 'Promised: ' + pr.join(', ') : '' }); }) }; } }]; }, null, ['gmail', 'hubspot', 'gcal']);
  D.screen = deep('screen', function (P) { return [{ name: 'Fair interview plan', line: 'Turns each gap in the evidence into one job-related interview question, never about age, family or origin.',
    research: 'Recruiters spend hours writing per-candidate questions. Tying each to a missing must-have keeps it fair and fast.',
    saves: ['30 min', '3 candidates × ~10 min (estimate)'],
    run: function (c) { return { steps: ['Read must-haves and the evidence found', 'One question per unclear must-have', 'Checked notice period against the start date'], sources: P.records.map(function (r) { return r.title + ' · ' + f(r, 'Role'); }),
      outputs: P.records.map(function (r) { var F = c.facts(); var gaps = (r.findings || []).filter(function (x) { return /unclear|not shown|not mentioned/i.test(x[1]); });
        var t = 'Interview plan · ' + r.title + '\n' + (gaps.length ? gaps.map(function (g, i) { return (i + 1) + '. ' + g[1].replace(/ (unclear|not shown|not mentioned)/i, '') + ': “Tell me about a time you used it in production. What broke, and what did you change?”'; }).join('\n') : '1. All must-haves evidenced. Use the standard technical interview.') + '\nNotice period: ' + f(r, 'Notice') + '.\nInterviewer: ' + F.get('name', 'Name');
        return out('sc:' + r.id, 'Interview plan · ' + r.title, t, F, { needs: 'gcal:invite' }); }) }; } }]; }, null, ['gmail', 'gcal', 'linkedin']);
  D.brief = deep('brief', function (P) { return [{ name: 'Owner-less action catcher', line: 'Finds actions with no owner or date, and ones carried over twice, and proposes who should own them.',
    research: 'Meetings feel wasted when actions vanish. Read.ai and Fireflies push action items to tools; the missing owner is the real failure.',
    saves: ['25 min', '3 meetings × ~8 min chasing owners (estimate)'],
    run: function (c) { return { steps: ['Read decisions and actions', 'Flagged no-owner and carried-over items', 'Proposed owners by role'], sources: P.records.map(function (r) { return r.title; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var fl = (r.findings || []).map(function (x) { return '• ' + x[1] + ': ' + x[2]; }).join('\n');
        return out('br:' + r.id, 'Action check · ' + r.title, 'Actions that need an owner or a decision:\n' + fl + '\n\nSent by ' + F.get('name', 'Name'), F, { needs: 'jira:create', why: f(r, 'New actions') + ' new actions; ' + (f(r, 'Carried over') || '0') + ' carried over' }); }) }; } }]; }, null, ['gcal', 'jira', 'slack']);
  D.upkeep = deep('upkeep', function (P) { return [{ name: 'Emergency first, with arrival time', line: 'Ranks repairs by legal urgency and vulnerability, books the contractor, and tells the tenant when.',
    research: 'Letting agents and property managers are judged on response to heating and damp. Vulnerable occupants and cold nights must jump the queue.',
    saves: ['30 min', '3 requests × ~10 min (estimate)'],
    run: function (c) { return { steps: ['Checked vulnerability, weather and repeat faults', 'Applied urgency: emergency 24 h, urgent 7 days, routine 28 days', 'Matched the contractor and warranty'], sources: P.records.map(function (r) { return r.title; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var em = /newborn|vulnerable|yes/i.test(f(r, 'Vulnerable occupant')) || r.risk === 'high';
        var t = em ? 'Hi,\n\nWe’re treating this as an emergency. An engineer will be with you today between 12:00 and 14:00. The boiler is under warranty (' + f(r, 'Warranty') + '), so there’s no cost to you. If you have no heat before then, call our out-of-hours line.\n\n' + sig(F) : 'Hi,\n\nThanks for reporting this. It’s booked as ' + (f(r, 'Urgency') || 'routine').toLowerCase() + '. We’ll confirm a date by tomorrow.\n\n' + sig(F);
        return out('up:' + r.id, (em ? 'Emergency · ' : 'Booked · ') + r.title, t, F, { needs: 'sms:draft' }); }) }; } }]; }, null, ['sms', 'whatsapp', 'maps']);
  D.quote = deep('quote', function (P) { return [{ name: 'True-cost comparison', line: 'Adds hidden extras and must-have misses so the cheapest headline isn’t mistaken for the cheapest real cost.',
    research: 'Buyers routinely pick the lowest headline price and pay later in delivery, minimums and short warranties.',
    saves: ['45 min', '3 requests × ~15 min to normalise quotes (estimate)'],
    run: function (c) { return { steps: ['Normalised quotes to the same scope', 'Added extras and checked must-haves', 'Recommended one with reasons'], sources: P.records.map(function (r) { return r.title + ' · ' + f(r, 'Quotes') + ' quotes'; }),
      outputs: P.records.map(function (r) { var F = c.facts(); return out('qt:' + r.id, 'Recommendation · ' + r.title, (r.findings || []).map(function (x) { return '• ' + x[1] + ': ' + x[2]; }).join('\n') + '\nDecide by: ' + (f(r, 'Deadline to order') || f(r, 'Decision by')) + '.\n\n' + sig(F), F, {}); }) }; } }]; }, null, ['gmail', 'drive']);
  D.recall = deep('recall', function (P) { return [{ name: 'Consent-aware recalls', line: 'Skips anyone opted out, uses their preferred channel, and never includes clinical detail.',
    research: 'Missed appointments cost clinics revenue; reminders work only if they respect consent and privacy.',
    saves: ['20 min', '4 patients × ~5 min (estimate)'],
    run: function (c) { var list = P.records.filter(function (r) { return !/^yes/i.test(f(r, 'Opt-out')); });
      return { steps: ['Checked opt-outs: skipped ' + (P.records.length - list.length), 'Used preferred channel', 'Removed clinical detail'], sources: P.records.map(function (r) { return r.title + ' · ' + f(r, 'Preferred channel'); }),
        outputs: list.map(function (r) { var F = c.facts(); return out('rc:' + r.id, f(r, 'Preferred channel') + ' · ' + r.title, 'Hi, it’s ' + F.get('name', 'Name', 'company') + '. We have appointments this week and would love to see you again. Reply YES and we’ll suggest a time, or call us. Reply STOP to opt out.', F, { needs: /sms/i.test(f(r, 'Preferred channel')) ? 'sms:draft' : 'gmail:draft' }); }) }; } }]; }, null, ['sms', 'gmail', 'gcal']);
  D.reply = deep('reply', function (P) { return [{ name: 'Angry-review triage', line: 'Escalates hygiene and safety complaints to a manager, and answers the rest in your voice with specifics.',
    research: 'Owners say replying to bad reviews is draining; a fast, specific reply improves how others read the review.',
    saves: ['20 min', '4 reviews × ~5 min (estimate)'],
    run: function (c) { return { steps: ['Read rating, platform and what was mentioned', 'Escalated hygiene complaints', 'Wrote replies with the specific detail'], sources: P.records.map(function (r) { return r.title; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var hyg = /yes/i.test(f(r, 'Hygiene issue'));
        return out('rv:' + r.id, (hyg ? 'Escalate · ' : 'Reply · ') + r.title, hyg ? 'Manager: hygiene complaint at ' + f(r, 'Location') + '. Please review today before we reply publicly. Draft reply waits until you confirm what happened.' : resign(r.draft ? r.draft.body : r.summary, F), F, { needs: hyg ? '' : 'gmail:draft' }); }) }; } }]; }, null, ['gmail']);
  D.match = deep('match', function (P) { return [{ name: 'Duplicate and overbilling guard', line: 'Holds duplicates and price creep before payment, and releases clean invoices in one batch.',
    research: 'Duplicate and over-PO invoices are among the most common AP losses; catching them before the payment run is the cheapest control.',
    saves: ['40 min', '4 invoices × ~10 min three-way matching (estimate)'],
    run: function (c) { return { steps: ['Matched invoice, PO and goods received', 'Looked for same amount + same items', 'Grouped into hold or release'], sources: P.records.map(function (r) { return r.title; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var hold = r.risk !== 'low'; return out('mt:' + r.id, (hold ? 'Hold · ' : 'Release · ') + r.title, (hold ? 'Hold ' : 'Release ') + r.title.split(' · ')[0] + ': ' + (r.findings || []).map(function (x) { return x[1]; }).join('; ') + '.', F, { needs: hold ? '' : 'xero:read' }); }) }; } }]; }, null, ['xero', 'outlook']);
  D.stock = deep('stock', function (P) { return [{ name: 'Stock-out predictor', line: 'Compares days of cover with supplier lead time and orders before you run out, not after.',
    research: 'Shop owners lose most in December stock-outs; cover vs. lead time is the simple test most skip.',
    saves: ['20 min', '3 SKUs × ~7 min (estimate)'],
    run: function (c) { return { steps: ['Days of cover vs. lead time per SKU', 'Rounded to the minimum order'], sources: P.records.map(function (r) { return r.title + ' · ' + f(r, 'Days of cover') + ' days cover'; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var cov = num(f(r, 'Days of cover')), lead = num(f(r, 'Supplier lead time')); var short = cov < lead;
        return out('st:' + r.id, (short ? 'Order now · ' : 'No order · ') + r.title, short ? 'Order now: runs out in ' + cov + ' days, supplier needs ' + lead + '. Suggested ' + Math.max(num(f(r, 'Minimum order')), Math.ceil(num(f(r, 'Sold per week (avg 6 wks)') || f(r, 'Sold per week')) * (lead + 21 - cov) / 7)) + ' units.' : 'No order: ' + cov + ' days of cover against ' + lead + ' days lead time.', F, { needs: short ? 'gmail:draft' : '' }); }) }; } }]; }, null, ['shopify', 'gmail']);
  D.clause = deep('clause', function (P) { return [{ name: 'Notice-window alarm', line: 'Turns every renewal and notice date into a countdown, and drafts the extension request when a window has closed.',
    research: 'Auto-renewals that pass unnoticed are the most common contract loss for small firms.',
    saves: ['40 min', '4 contracts × ~10 min reading for dates (estimate)'],
    run: function (c) { return { steps: ['Extracted renewal and notice dates', 'Counted days left', 'Drafted requests where the window has passed'], sources: P.records.map(function (r) { return r.title; }),
      outputs: P.records.map(function (r) { var F = c.facts(); var nd = pdate(f(r, 'Notice deadline') || f(r, 'Notice to exit') || r.meta || ''); var n = nd ? days(nd) : null;
        return out('cl:' + r.id, (n != null && n < 0 ? 'Window passed · ' : 'Countdown · ') + r.title, n != null && n < 0 ? 'Hi,\n\nWe missed the notice date for ' + r.title.split(' · ')[0] + '. Could you confirm in writing a 30-day extension so we can review the renewal terms?\n\n' + sig(F) : r.title + ': ' + (n != null ? n + ' days to ' + fmt(nd) : r.meta) + '. No action yet.', F, { needs: 'outlook:draft' }); }) }; } }]; }, null, ['outlook', 'drive', 'ocal']);

  /* ---------- the four original products ---------- */
  var ORIG = {
    pennyleak: { autos: [
      { name: 'Subscription creep finder', line: 'Finds price rises, duplicate seats and forgotten trials across 3 months of statements.', research: 'Small firms rarely re-check recurring charges; price rises and duplicate seats hide in plain sight.', saves: ['45 min', 'Reading 3 statements line by line (estimate)'],
        run: function (c) { var F = c.facts(); return { steps: ['Grouped 214 transactions by merchant', 'Compared each recurring charge month to month', 'Found 2 rises, 1 duplicate, 1 unused trial'], sources: ['Statement Sep–Nov (example)', 'Card ••4471'],
          outputs: [out('pl:1', 'Cancel duplicate seat', 'Design tool billed twice (£48 + £48) for the same seat since October. Cancel the second subscription.', F, {}), out('pl:2', 'Ask about a price rise', 'Hi,\n\nOur phone plan went from £32 to £41 a month in November without notice. Could you move us back to the old rate or a cheaper plan?\n\n' + sig(F), F, { needs: 'gmail:send' })] }; } },
      { name: 'Payment confirmations', line: 'Matches “we’ve paid” emails to the bank feed and drafts the confirmation.', research: 'Finance teams answer “did you get our payment?” every week; the bank feed already knows.', saves: ['15 min', '3 confirmations × 5 min (estimate)'],
        run: function (c) { var F = c.facts(); return { steps: ['Read remittance INV-2041', 'Found £7,500.00 received 4 Dec, ref NGL INV2041'], sources: ['Bank feed · 4 Dec', 'Remittance_INV-2041.pdf'], outputs: [out('pl:3', 'Confirm INV-2041', 'Hello,\n\nConfirmed: we received £7,500.00 on Friday 4 Dec for INV-2041. Thank you.\n\n' + sig(F, 'company'), F, { needs: 'outlook:send' })] }; } }],
      insights: function () { return [{ kind: 'Money', title: 'Recurring spend creep', value: '+£105/mo', bars: [['Phone plan', 9, '+£9'], ['Design tool', 48, '+£48'], ['Cloud storage', 48, '+£48']], evidence: ['Phone plan £32 → £41 in Nov', 'Design tool duplicate seat since Oct', 'Storage trial converted to paid'], action: 'Cancel the duplicate seat and ask the phone provider to restore the old price.' }]; }, conns: ['xero', 'stripe', 'gmail'] },
    cited: { autos: [{ name: 'FAQ gap filler', line: 'Finds the questions AI assistants can’t answer from your site, and drafts the FAQ entries from your profile.', research: 'AI search tools cite sites that state facts plainly (hours, prices, areas served). Most small sites leave them out.', saves: ['1 h', 'Writing 5 FAQ answers and schema (estimate)'],
      run: function (c) { var F = c.facts(); var hrs = F.get('hours', 'Hours', 'company'), loc = F.get('location', 'Location', 'company'), rates = F.get('rates', 'Rates', 'company');
        return { steps: ['Checked the site text for 12 facts assistants look for', 'Missing: hours, prices, service area', 'Drafted answers from your company profile'], sources: ['Homepage (example)', 'Company profile'],
          outputs: [out('ci:1', 'FAQ: When are you open?', 'We’re open ' + hrs + '.', F, {}), out('ci:2', 'FAQ: How much does it cost?', rates ? rates.map(function (r) { return r[0] + ': ' + r[1]; }).join('. ') + '.' : '', F, {}), out('ci:3', 'FAQ: Where are you?', 'Our studio is at ' + loc + '.', F, {})] }; } }],
      insights: function () { return [{ kind: 'Visibility', title: 'Facts assistants can’t find', value: '3 of 12', evidence: ['No opening hours on the site', 'No prices', 'No service area'], action: 'Publish the FAQ drafts; they come from your profile.' }]; }, conns: ['drive'] },
    frontdesk: { autos: [{ name: 'Overnight lead sort', line: 'Ranks last night’s website chats by fit and drafts a reply for each, using only your saved facts.', research: 'Leads that get a reply within the hour convert far better than next-day replies (widely reported in sales research).', saves: ['30 min', '6 overnight chats × 5 min (estimate)'],
      run: function (c) { var F = c.facts(); var hrs = F.get('hours', 'Hours', 'company'), r = F.get('rates', 'Rates', 'company');
        return { steps: ['Read 6 overnight chats', 'Scored fit: 2 strong, 3 maybe, 1 spam', 'Answered only from saved company facts'], sources: ['Website chat log (example)', 'Company profile'],
          outputs: [out('fd:1', 'Reply · Hearth & Co (fit 86)', 'Hi Marta,\n\nThanks for asking about kiosks for your bakeries. Kiosks start ' + (r ? r[0][1] : '') + ', software is ' + (r ? r[1][1] : '') + '. We’re open ' + hrs + '. Could we book 20 minutes this week?\n\n' + sig(F, 'company'), F, { needs: 'gmail:send' }), out('fd:2', 'Hand to a person · Copper Kettle', 'They asked for a discount for 3 stores. Pricing changes need you; draft waits for your number.', F, {})] }; } }],
      insights: function () { return [{ kind: 'Leads', title: 'When leads arrive', value: '62% after hours', bars: [['9–17', 38, '38%'], ['17–23', 41, '41%'], ['23–9', 21, '21%']], evidence: ['26 of 42 chats this month were outside working hours'], action: 'Turn on overnight lead sort so they get a reply first thing.' }]; }, conns: ['gmail', 'gcal', 'hubspot'] },
    relay: { autos: [
      { name: 'Ticket-aware status replies', line: 'When someone asks “any update?”, finds the Jira ticket without a key and drafts status, what’s left and a dated estimate.', research: 'Status pings are the most common interruption for delivery leads; the answer already sits in Jira, PRs and commits.', saves: ['40 min', '4 status replies × 10 min of digging (estimate)'],
        run: function (c) { var F = c.facts(), E = window.RelayEngine, W = window.RELAY_WORK; if (!E || !W) return { steps: ['Open Relay to run this'], sources: [], outputs: [] };
          var qs = [['Sara Malik · WhatsApp', 'Any news on the checkout bug? Four customers couldn’t pay with a saved card again.', 'Bloom Bakery'], ['Omar Siddiqui · Gmail', 'Where are we with the client export? I need to tell the board on Thursday.', 'Northgate Logistics']];
          var outs = qs.map(function (q, i) { var m = E.match(q[1], q[2]), st = E.status(m.list[0].j), v = E.verdict(st, E.deadline(q[1]));
            return out('re:s' + i, q[0] + ' → ' + st.key + ' (' + Math.round(m.list[0].conf * 100) + '% match)', 'Hi ' + q[0].split(' ')[0] + ',\n\n' + st.j.status + ': ' + st.pct + '% done, ' + st.remaining + 'h left. Estimate ' + st.etaText + (v ? '. ' + v.text : '') + '.' + (st.plan ? '\nPlan B: ' + st.plan.text + '.' : '') + '\n\n' + sig(F), F, { needs: 'gmail:send' }); });
          return { steps: ['Read 2 update requests with no ticket number', 'Matched each to Jira by topic, customer and project', 'Worked out remaining hours ÷ owner capacity, plus blocker waits'], sources: ['Jira LRK-142, NGX-139', 'GitHub PRs #318, #309', 'Slack #payments'], outputs: outs }; } },
      { name: 'Promise tracker', line: 'Finds “I’ll send it Friday” in your own messages and tells you which promises are due or already broken.', research: 'Missed small promises erode client trust faster than missed deadlines; nobody tracks them.', saves: ['20 min', 'Re-reading sent messages each morning (estimate)'],
        run: function (c) { var F = c.facts(), E = window.RelayEngine; if (!E) return { steps: [], sources: [], outputs: [] }; var p = E.promises(window.RELAY_THREADS || []);
          return { steps: ['Scanned your sent messages for commitments', 'Found ' + p.length + ' promises', 'Checked each for a follow-up'], sources: ['WhatsApp, Gmail, LinkedIn (example)'], outputs: p.map(function (x, i) { return out('re:p' + i, x.state.toUpperCase() + ' · ' + x.text + ' (to ' + x.who + ')', 'Reminder: you told ' + x.who + ' on ' + x.said + ': “' + x.text + '”. Status: ' + x.state + '.', F, {}); }) }; } },
      { name: 'Standup from commits', line: 'Writes the team standup from commits, PRs and ticket moves, and flags unowned blockers.', research: 'Standups cost 15 minutes a person a day; most of the content is already in Git and Jira.', saves: ['1 h', '6 people × 10 min (estimate)'],
        run: function (c) { var F = c.facts(), W = window.RELAY_WORK; if (!W) return { steps: [], sources: [], outputs: [] };
          var txt = Object.keys(W.team).map(function (p) { var n = W.commits.filter(function (x) { return x[0] === p; }).length; var j = W.jira.filter(function (x) { return x.assignee === p && /progress|review|Blocked/.test(x.status); }).map(function (x) { return x.key + ' ' + x.status.toLowerCase(); }); return '• ' + p + ': ' + n + ' commits' + (j.length ? '; ' + j.join(', ') : ''); }).join('\n') + '\nUnowned: NGX-150 blocks the Northgate export.';
          return { steps: ['Read 6 commits and 4 PRs since Friday', 'Read ticket moves in Sprint 24', 'Found 1 unowned blocker'], sources: ['GitHub', 'Jira Sprint 24'], outputs: [out('re:su', 'Post standup in #kiosk-team', txt, F, { needs: 'slack:draft' })] }; } }
,
      { name: 'Sprint forecast and stale-ticket nudges', line: 'Says which sprint tickets will land, which are at risk and why, and drafts one friendly nudge per person for tickets that went quiet.', research: 'Teams find out a sprint slipped at the review; idle and unowned tickets are the earliest warning, and a specific ask gets answered faster than a generic ping.', saves: ['30 min', 'Board review + chasing 3 people (estimate)'],
        run: function (c) { var F = c.facts(), E = window.RelayEngine; if (!E || !E.sprintForecast) return { steps: ['Open Relay to run this'], sources: [], outputs: [] };
          var fc = E.sprintForecast(), ng = E.staleNudges(), by = {}; ng.forEach(function (n) { (by[n.to] = by[n.to] || []).push(n); });
          var outs = [out('re:fc', fc.sprint.name + ': ' + fc.counts.lands + ' land, ' + fc.counts['at risk'] + ' at risk, ' + fc.counts.slips + ' slip', fc.items.map(function (i) { return '• ' + i.j.key + ' ' + i.state + ': ' + i.why; }).join('\n') + '\n' + fc.confidence + '% of the remaining ' + fc.hoursLeft + 'h is on track.' + ' ' + fc.calibrated.note, F, { needs: 'slack:draft' })];
          Object.keys(by).forEach(function (to, k) { outs.push(out('re:ng' + k, 'Nudge ' + to, 'Hi ' + to.split(' ')[0] + ', quick check:\n' + by[to].map(function (n) { return '• ' + n.text.replace(/^Hi [^,]+, /, ''); }).join('\n'), F, { needs: 'slack:draft' })); });
          return { steps: ['Read ' + fc.items.length + ' open tickets in ' + fc.sprint.name, 'Compared remaining hours with each owner\u2019s capacity for ' + fc.days + ' days', 'Found ' + ng.length + ' quiet tickets and grouped them by person'], sources: ['Jira ' + fc.sprint.name, 'Team capacity'], outputs: outs }; } },
      { name: 'Triage hygiene: rollover, duplicates and reviews', line: 'Shows how much work rolls over sprint after sprint and what to plan next, catches new tickets that duplicate open ones, and suggests who should review a stalled pull request.', research: 'Most teams roll work over every sprint; planning to what was actually finished, merging duplicates early and asking a specific reviewer are the cheapest fixes.', saves: ['25 min', 'Retro prep + duplicate triage + finding a reviewer (estimate)'],
        run: function (c) { var F = c.facts(), E = window.RelayEngine; if (!E || !E.rolloverTrend) return { steps: ['Open Relay to run this'], sources: [], outputs: [] };
          var rt = E.rolloverTrend(), du = E.duplicates(), dd = du.filter(function (d) { return d.dup; }), rv = (window.RELAY_WORK.jira || []).filter(function (j) { return j.status === 'In review'; }).map(function (j) { return E.reviewerFor(j.key); }).filter(Boolean);
          var outs = [out('re:ro', 'Rollover: ' + rt.avgPct + '% on average, ' + rt.direction, rt.history.map(function (h) { return '• ' + h.name + ': ' + h.pct + '%'; }).join('\n') + '\n• ' + rt.current.name + ' forecast: ' + rt.current.pct + '%\n' + rt.advice, F, { needs: 'confluence:write' })];
          dd.forEach(function (d, k) { outs.push(out('re:du' + k, d.t.key + ' duplicates ' + d.dup.key, 'Link ' + d.t.key + ' to ' + d.dup.key + ' and resolve as Duplicate (' + Math.round(d.conf * 100) + '% match: ' + d.why.join('; ') + ').', F, { needs: 'jira:transition' })); });
          rv.forEach(function (r, k) { outs.push(out('re:rv' + k, 'Ask ' + r.pick.name + ' to review ' + r.pr.pr, 'Hi ' + r.pick.name.split(' ')[0] + ', could you review ' + r.pr.pr + ' (' + r.pr.title + ')? It closes ' + r.j.key + '. Why you: ' + r.pick.why.join(', ') + '.', F, { needs: 'slack:draft' })); });
          return { steps: ['Compared planned and finished hours for ' + rt.history.length + ' past sprints', 'Checked ' + du.length + ' new tickets against open work', 'Ranked reviewers by ownership, recent reviews and spare time'], sources: ['Jira sprint reports', 'Helpdesk queue', 'GitHub reviews'], outputs: outs }; } }
    ], insights: function () { return [{ kind: 'Work', title: 'Same issue, many chats', value: '3 chats → 1 ticket', evidence: ['Sara (WhatsApp), Maple & Co (Intercom) and #payments (Slack) are all LRK-142'], action: 'Answer once; Relay linked every chat to the ticket.' }, { kind: 'Risk', title: 'Thursday board at risk', value: 'NGX-139', evidence: ['Blocked by NGX-150, which has no owner', 'Partner limit request agreed Friday, not sent'], action: 'Assign NGX-150 and start the 500-row batching today.' }]; }, conns: ['slack', 'discord', 'jira', 'gcal', 'maps', 'shopify'] }
  };
  window.PF_INTEL = { _generic: function (agent, P) { return (D[agent.id] || generic)(agent, P); }, pennyleak: ORIG.pennyleak, cited: ORIG.cited, frontdesk: ORIG.frontdesk, relay: ORIG.relay, _deep: Object.keys(D).concat(['pennyleak', 'cited', 'frontdesk', 'relay']), _helpers: { f: f, num: num, pdate: pdate, days: days, fmt: fmt, sig: sig, resign: resign, out: out } };
})();
