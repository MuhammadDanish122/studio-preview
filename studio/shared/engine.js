/* Studio agent engine: renders one agent dashboard from window.P. Static, local only. */
(function(){
const P=window.P, KEY='studio:'+P.id;
const qs=new URLSearchParams(location.search);
const fresh=()=>({run:{},status:{},drafts:{},log:[],used:{}});
let S=fresh(); /* memory only: refresh resets */
if(qs.has('auto')) S=fresh();
const save=()=>{};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=s=>document.querySelector(s);
let view=qs.get('view')||'queue', tab='all', sel=P.records[0].id, query='', running=null;
document.documentElement.style.setProperty('--hue',P.hue||220);
document.title=P.name+' · '+P.job;
const I={
 queue:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M2 6.5h12"/></svg>',
 ok:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 8.5l3 3 7-7"/></svg>',
 act:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 8h3l2-5 2 10 2-5h3"/></svg>',
 rules:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 1.8l5 2v4c0 3-2.2 5.2-5 6.4C5.2 13 3 10.8 3 7.8v-4z"/></svg>',
 grid:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>',
 search:'<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>',
 lock:'<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 016 0v2"/></svg>'
};
const statusOf=r=>S.status[r.id]||(S.run[r.id]?'ready':'new');
const chip=st=>({new:'<span class="chip new">To review</span>',ready:'<span class="chip ready">Draft ready</span>',approved:'<span class="chip approved">Approved</span>',changes:'<span class="chip changes">Changes requested</span>'}[st]);
const sevName={high:'High',med:'Medium',low:'Low'};
const now=()=>new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
function log(t){S.log.unshift([now(),t]);S.log=S.log.slice(0,60);save()}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2200)}

function shell(){
 document.body.insertAdjacentHTML('beforeend',`<div class="app">
 <aside class="rail">
  <div class="brand"><div class="mono">${esc(P.name[0])}</div><div><b>${esc(P.name)}</b><small>${esc(P.job)}</small></div></div>
  <button class="nav" data-v="queue">${I.queue}${esc(P.listName||'Queue')}<span class="ct" id="c-q"></span></button>
  <button class="nav" data-v="approved">${I.ok}Approved<span class="ct" id="c-a"></span></button>
  <button class="nav" data-v="activity">${I.act}Activity</button>
  <button class="nav" data-v="rules">${I.rules}Agent rules</button>
  <div class="navlabel">Studio</div>
  <a class="nav" href="../index.html#catalog">${I.grid}All 36 agents</a>
  <div class="navlabel">Workspace</div>
  <button class="nav" data-pf="autos">${I.act}Automations</button>
  <button class="nav" data-pf="insights">${I.grid}Insights</button>
  <button class="nav" data-pf="profile">${I.queue}Profile</button>
  <button class="nav" data-pf="conns">${I.rules}Connections</button>
  <button class="nav" data-pf="security">${I.lock}Security</button>
  <a class="nav" href="../../network/index.html?focus=${esc(P.id)}">${I.act}Agent network</a>
  <div class="railfoot">
   <div class="ws"><span class="av">${esc(P.initials||'HP')}</span><div><div style="color:var(--text)">${esc(P.workspace)}</div><div>${esc(P.plan||'Workspace')}</div></div></div>
  </div>
 </aside>
 <section class="main">
  <header class="top stage"><div class="ttl"><span class="live"><i></i>${esc(P.workspace)} · ${esc(P.title||P.job)}</span><h1>${esc(P.name)}</h1><p>${esc(P.job)}. ${esc(P.tagline||"Reads your records, shows the evidence, drafts the next step for your approval.")}</p><div class="kpis">${P.kpis.map(k=>`<div class="kpi"><div class="v">${esc(k[1])}</div><div class="l">${esc(k[0])}</div><div class="n">${esc(k[2]||'')}</div></div>`).join('')}</div></div>
   <label class="search">${I.search}<input id="q" placeholder="Search ${esc((P.listName||'items').toLowerCase())}"></label>
   <button class="btn ghost" id="reset" title="Clear approvals and drafts on this page">Reset</button>
  </header>
  <div class="body">
   <div class="split" id="split"></div>
  </div>
  <div class="guard">${I.lock}<b>Draft-only agent.</b> ${esc(P.guard||'It prepares the work and waits for your approval. Approving marks the draft approved here; nothing is sent from this page.')}</div>
 </section></div><div class="toast" id="toast"></div>`);
 document.querySelectorAll('.nav[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;if(view==='approved'){view='queue';tab='approved'}else if(view==='queue')tab='all';render()});
 $('#q').oninput=e=>{query=e.target.value.toLowerCase();renderList()};
 document.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{if(window.Platform)Platform.open(b.dataset.pf)});
 $('#reset').onclick=()=>{S=fresh();save();toast('Cleared');render()};
}
function filtered(){
 return P.records.filter(r=>{
  const st=statusOf(r);
  if(tab==='new'&&st!=='new')return false;
  if(tab==='ready'&&!(st==='ready'||st==='changes'))return false;
  if(tab==='approved'&&st!=='approved')return false;
  if(query&&!(r.title+' '+r.sub+' '+(r.meta||'')).toLowerCase().includes(query))return false;
  return true;});
}
function counts(){
 const q=P.records.filter(r=>statusOf(r)!=='approved').length, a=P.records.length-q;
 $('#c-q').textContent=q;$('#c-a').textContent=a||'';
 document.querySelectorAll('.nav[data-v]').forEach(b=>b.classList.toggle('on',(b.dataset.v===view&&!(view==='queue'&&tab==='approved'))||(b.dataset.v==='approved'&&view==='queue'&&tab==='approved')));
}
function render(){
 counts();
 const sp=$('#split');
 if(view==='activity'||view==='rules'){sp.style.gridTemplateColumns='1fr';sp.innerHTML=`<div class="detail">${view==='rules'?rulesHTML():actHTML()}</div>`;return}
 sp.style.gridTemplateColumns='';
 sp.innerHTML=`<div class="list"><div class="tabs">${[['all','All'],['new','To review'],['ready','Draft ready'],['approved','Approved']].map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="rows" id="rows"></div></div><div class="detail" id="detail"></div>`;
 sp.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()});
 renderList();renderDetail();
}
function renderList(){
 const rs=filtered(), el=$('#rows'); if(!el)return;
 el.innerHTML=rs.length?rs.map(r=>`<button class="row ${r.id===sel?'on':''}" data-id="${r.id}"><div class="t"><i class="dot ${r.risk}"></i><span>${esc(r.title)}</span></div><div class="s">${esc(r.sub)}</div><div class="m">${chip(statusOf(r))}<span class="right">${esc(r.meta||'')}</span></div></button>`).join(''):`<div class="empty">Nothing here.</div>`;
 el.querySelectorAll('.row').forEach(b=>b.onclick=()=>{sel=b.dataset.id;dispatchEvent(new CustomEvent('studio:select'));renderList();renderDetail()});
}
function tableHTML(t){
 return `<div class="sec"><h3>${esc(t.title)}</h3><table class="tb"><thead><tr>${t.cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((row,i)=>`<tr class="${t.pick===i?'pick':''}">${row.map((c,j)=>{c=String(c);const cl=c[0]==='!'?'flag':c[0]==='+'?'good':'';return `<td class="${cl}" data-label="${esc(t.cols[j]||'')}">${esc(cl?c.slice(1):c)}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function srcHTML(s){
 return `<div class="sec" data-sec="src"><h3>${esc(s.title)}</h3><div class="src">${s.lines.map(l=>`<div class="ln ${l[2]?'mk '+l[2]:''}"><span class="ref">${esc(l[0])}</span><span>${esc(l[1])}</span></div>`).join('')}</div></div>`;
}
function renderDetail(){
 const r=P.records.find(x=>x.id===sel), el=$('#detail'); if(!el)return;
 if(!r){el.innerHTML='<div class="empty">Select an item.</div>';return}
 const st=statusOf(r), ran=!!S.run[r.id];
 let h=`<div class="dhead"><div><h2>${esc(r.title)}</h2><p>${esc(r.sub)}</p></div><div class="dact">${chip(st)}</div></div><div class="dwrap">`;
 if(r.fields)h+=`<div class="sec"><h3>${esc(P.fieldsTitle||'Details')}</h3><div class="fields">${r.fields.map(f=>`<div><div class="k">${esc(f[0])}</div><div class="v">${esc(f[1])}</div></div>`).join('')}</div></div>`;
 if(r.source)h+=srcHTML(r.source);
 if(r.table)h+=tableHTML(r.table);
 if(running===r.id){
  h+=`<div class="sec"><h3>Agent working</h3><div class="steps" id="steps">${P.steps.map(s=>`<div class="step"><i></i>${esc(s)}</div>`).join('')}</div></div>`;
 } else if(!ran){
  h+=`<div class="runbox"><div><b>${esc(P.runTitle||'Not reviewed yet')}</b><p>${esc(P.runHint||'The agent reads this item, checks it against your saved rules, and prepares a draft for you to approve.')}</p></div><button class="btn primary" id="run" style="margin-left:auto">${esc(P.runLabel||'Run review')}</button></div>`;
 } else {
  const hi=r.findings.filter(f=>f[0]==='high').length;
  h+=`<div class="sec" id="res"><h3>Agent result</h3><div class="sum"><div class="score">${esc(r.score?r.score[0]:r.findings.length)}<small>${esc(r.score?r.score[1]:'findings')}</small></div><p>${esc(r.summary)}</p></div></div>`;
  h+=`<div class="sec"><h3>${esc(P.findingsTitle||'Findings')} <span style="text-transform:none;letter-spacing:0;color:var(--faint);font-weight:400">· ${r.findings.length} items${hi?', '+hi+' high':''}</span></h3><div class="finds">${r.findings.map(f=>`<div class="find"><div class="sev"><i class="dot ${f[0]}"></i>${sevName[f[0]]}</div><div><b>${esc(f[1])}</b><p>${esc(f[2])}</p></div><div class="rf">${esc(f[3]||'')}</div></div>`).join('')}</div></div>`;
  const d=r.draft, txt=S.drafts[r.id]!=null?S.drafts[r.id]:d.body;
  h+=`<div class="sec"><h3>${esc(d.label||'Draft')}</h3>`;
  if(st==='approved')h+=`<div class="approved-bar" style="margin-bottom:10px">${I.ok} Approved at ${esc(S.status[r.id+':t']||'')}. Nothing was sent. Copy it into your own ${esc(P.sendVia||'email')} when you are ready.</div>`;
  h+=`<div class="draft"><div class="dh">${d.to?`<span>To</span><div>${esc(d.to)}</div>`:''}${d.subject?`<span>Subject</span><div>${esc(d.subject)}</div>`:''}</div><textarea id="dt" ${st==='approved'?'readonly':''}>${esc(txt)}</textarea><div class="df"><span class="note">${I.lock} Edits stay on this page.</span>${window.Platform&&st!=='approved'?`<button class="btn ghost" id="prof" title="Re-sign with the name, sign-off and tone in your profile">Use my profile</button>`:''}${st==='approved'?`<button class="btn" id="copy">Copy text</button><button class="btn ghost" id="undo">Reopen</button>`:`<button class="btn ghost" id="chg">Request changes</button><button class="btn" id="copy">Copy text</button><button class="btn primary" id="ap">Approve draft</button>`}</div></div>${(S.used[r.id]||[]).length?`<div class="used"><span>Used from profile</span>${S.used[r.id].map(u=>`<i>${esc(u)}</i>`).join('')}</div>`:''}${st==='approved'&&window.PF_NET?handoffs(r):''}</div>`;
 }
 h+='</div>';
 el.innerHTML=h;
 const g=id=>el.querySelector('#'+id);
 if(g('run'))g('run').onclick=()=>run(r);
 if(g('dt'))g('dt').oninput=e=>{S.drafts[r.id]=e.target.value;save()};
 if(g('prof'))g('prof').onclick=()=>{const F=Platform.facts();S.drafts[r.id]=PF_INTEL._helpers.resign(g('dt').value,F);S.used[r.id]=F.used.concat(['Tone: '+(Platform.profile().tone||'').split('.')[0]]);Platform.audit('Re-signed draft with profile · '+r.title,'profile');renderDetail();toast('Signed with your profile')};
 document.querySelectorAll('[data-ho]').forEach(b=>b.onclick=()=>{Platform.audit('Handed off “'+r.title+'” to '+b.dataset.ho+' (draft)','approve');b.disabled=true;b.textContent='Handed to '+b.dataset.ho+' ✓';toast('Hand-off drafted. Nothing was sent.')});
 if(g('ap'))g('ap').onclick=()=>{if(window.Platform)Platform.audit('Approved: '+r.title+' · not sent','approve');dispatchEvent(new CustomEvent('studio:approve'));S.status[r.id]='approved';S.status[r.id+':t']=now();log('Approved: '+r.title);toast('Draft approved. Nothing was sent.');counts();renderList();renderDetail()};
 if(g('chg'))g('chg').onclick=()=>{S.status[r.id]='changes';log('Changes requested: '+r.title);save();toast('Marked for changes');renderList();renderDetail()};
 if(g('undo'))g('undo').onclick=()=>{delete S.status[r.id];log('Reopened: '+r.title);save();counts();renderList();renderDetail()};
 if(g('copy'))g('copy').onclick=()=>{const t=g('dt').value;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied'),()=>{g('dt').select();toast('Select and copy')})};
}
function handoffs(r){const E=PF_NET.edges.filter(e=>e[0]===P.id);if(!E.length)return '';return `<div class="handoff"><span>Hand off next</span>${E.map(e=>{const a=(window.Platform&&Platform.agents[e[1]])||{name:e[1]};return `<button class="btn ghost" data-ho="${esc(a.name)}" title="${esc(e[2])}">→ ${esc(a.name)} · ${esc(e[2])}</button>`}).join('')}</div>`}
function run(r,instant){
 if(instant){S.run[r.id]=true;log('Reviewed: '+r.title);save();return}
 running=r.id;renderDetail();dispatchEvent(new CustomEvent('studio:run'));
 let i=0;const steps=()=>document.querySelectorAll('#steps .step');
 const tick=()=>{const ss=steps();ss.forEach((s,j)=>{s.className='step'+(j<i?' done':j===i?' cur':'');if(j<i)s.querySelector('i').innerHTML='&#10003;'});
  if(i>=ss.length){running=null;S.run[r.id]=true;log('Reviewed: '+r.title);save();renderList();renderDetail();return}
  i++;setTimeout(tick,420)};
 tick();
}
function rulesHTML(){
 const R=P.rules;
 return `<div class="dhead"><div><h2>Agent rules</h2><p>What ${esc(P.name)} reads, what it checks, and what it will never do.</p></div></div><div class="dwrap"><div class="rules">
 <div class="card"><h3 style="margin:0;font-size:13px">Reads</h3><ul>${R.reads.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
 <div class="card"><h3 style="margin:0;font-size:13px">Checks</h3><ul>${R.checks.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
 <div class="card"><h3 style="margin:0;font-size:13px">Prepares</h3><ul>${R.prepares.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
 <div class="card"><h3 style="margin:0;font-size:13px">Never</h3><ul>${R.never.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
 </div></div>`;
}
function actHTML(){
 return `<div class="dhead"><div><h2>Activity</h2><p>Everything the agent and you did in this browser.</p></div></div><div class="dwrap"><div class="log">${S.log.length?S.log.map(e=>`<div class="e"><span>${esc(e[0])}</span><div>${esc(e[1])}</div></div>`).join(''):'<div class="empty">No activity yet. Run a review from the queue.</div>'}</div></div>`;
}
shell();
if(qs.has('auto')){
 const n=(qs.get('auto')||'').split(',').filter(Boolean).map(Number);
 const idx=n.length?n:[0];
 idx.forEach(k=>P.records[k]&&run(P.records[k],true));
 sel=P.records[idx[0]].id;
 (qs.get('prerun')||'').split(',').filter(Boolean).forEach(k=>P.records[+k]&&run(P.records[+k],true));
 (qs.get('approve')||'').split(',').filter(Boolean).forEach(k=>{const r=P.records[+k];if(r){S.run[r.id]=true;S.status[r.id]='approved';S.status[r.id+':t']=now()}});
}
render();
if(qs.get('focus')==='src'){const d=document.querySelector('#detail'),t=document.querySelector('[data-sec=src]'),h=document.querySelector('.dhead');if(d&&t)d.scrollTop=Math.max(0,t.offsetTop-(h?h.offsetHeight:0)-18)}
if(qs.get('scroll')){const d=document.querySelector('#detail'),t=document.querySelector('#res');if(d&&t)d.scrollTop=t.offsetTop-(+qs.get('scroll')||90)}
})();
