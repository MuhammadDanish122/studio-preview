(function(){
'use strict';
var $=function(s){return document.querySelector(s)},$$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]})}
function sleep(ms){return new Promise(function(r){setTimeout(r,RM?0:ms)})}
var KB=FD_KB.plumbing,S=null,STORE='fd-leads-v1';
var mem={};/* memory only */function load(){return mem[STORE]||null}function save(v){mem[STORE]=v}
function seed(){var now=Date.now();return [
 {id:'s1',biz:'plumbing',sample:true,created:now-3600e3*5,name:'Priya N.',contact:'(555) 010-4471',service:'Water heater repair',price:'$179 diagnostic, parts quoted on site',urgency:'Today',location:'Eastgate',inArea:true,details:'No hot water since this morning. Tank is about 10 years old.',answered:['Price guide','Arrival window'],handoffs:[],status:'new',transcript:[]},
 {id:'s2',biz:'plumbing',sample:true,created:now-3600e3*26,name:'Tom B.',contact:'tom.b@visitor.example',service:'Blocked drain',price:'from $149',urgency:'This week',location:'Lakeside (not in saved list)',inArea:false,details:'Outside drain overflowing when it rains.',answered:['Price guide','Payment'],handoffs:[{q:'Do you clean gutters as well?',note:'Visitor asked "Do you clean gutters as well?" This isn\'t in the saved info, so the agent didn\'t answer. Suggested: reply yes/no when you call, and add it to your services list if you offer it.'}],status:'new',transcript:[]},
 {id:'s3',biz:'salon',sample:true,created:now-3600e3*3,name:'Alicia R.',contact:'(555) 019-2206',service:'Balayage',price:'from $160',urgency:'Flexible',location:'Prefers Saturday morning',inArea:true,details:'Wants to go lighter for summer, first time at the salon.',answered:['Price guide','Patch test','Deposits'],handoffs:[],status:'new',transcript:[]}]}
var leads=load();if(!leads){leads=seed();save(leads)}
function fresh(){return {need:null,needText:'',urgency:null,location:null,inArea:null,name:null,contact:null,asked:{},lead:null,handoffs:[],answered:[],transcript:[]}}

/* ---------- site ---------- */
function renderSite(){var s=$('#site');s.className='site '+KB.id;$('#site-url').textContent=KB.short.toLowerCase().replace(/[^a-z]+/g,'')+'.example';$('#chat-title').textContent=KB.short+' front desk';
  s.innerHTML='<div class="s-hero"><h2>'+esc(KB.name)+'</h2><p>'+esc(KB.tagline)+'</p><span class="s-phone">☎ '+esc(KB.phone)+'</span></div><h3>Services &amp; prices</h3><div class="svc">'+KB.services.map(function(x){return '<div><b>'+esc(x.name)+'</b><span>'+esc(x.price)+'</span><p>'+esc(x.desc)+'</p></div>'}).join('')+'</div><h3>Good to know</h3><div class="s-info"><div><b>Hours</b><br>'+esc(KB.hours)+'</div><div><b>'+(KB.id==='plumbing'?'Areas we cover':'Where we are')+'</b><br>'+esc(KB.id==='plumbing'?KB.area.join(', '):'Central '+KB.city+'. We see clients from '+KB.area.join(', ')+'.')+'</div>'+KB.policies.slice(0,4).map(function(p){return '<div><b>'+esc(p.topic)+'</b><br>'+esc(p.a)+'</div>'}).join('')+'</div>';
  $('#chips').innerHTML=KB.chips.map(function(c){return '<button type="button">'+esc(c)+'</button>'}).join('')}

/* ---------- chat ---------- */
function addMsg(who,html,src){var d=document.createElement('div');d.className='m '+who;d.innerHTML=html+(src?'<span class="src'+(src.unk?' unk':'')+'">'+esc(src.t)+'</span>':'');$('#msgs').appendChild(d);$('#msgs').scrollTop=1e6;return d}
function lc(t){return ' '+t.toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9'@.+\-\s]/g,' ').replace(/\s+/g,' ')+' '}
function has(t,k){return t.indexOf(' '+k+' ')>=0||(k.length>4&&t.indexOf(k)>=0)}
function matchService(t){var best=null,bs=0;KB.services.forEach(function(s){var sc=0;s.kw.forEach(function(k){if(has(t,k))sc+=k.split(' ').length});if(sc>bs){bs=sc;best=s}});return best}
function matchPolicies(t){return KB.policies.filter(function(p){return p.kw.some(function(k){return has(t,k)})})}
var DAYN={mon:'monday',tue:'tuesday',wed:'wednesday',thu:'thursday',fri:'friday',sat:'saturday',sun:'sunday'};
function urgencyOf(t){if(KB.urgentKw.some(function(k){return has(t,k)}))return 'Emergency';if(/ (today|asap|right now|tonight|urgent|urgently|as soon as|immediately) /.test(t)||/as soon as possible/.test(t))return 'Today';if(/ (tomorrow|this week|weekend|next few days|monday|tuesday|wednesday|thursday|friday|saturday|in a couple of days) /.test(t))return 'This week';if(/ (no rush|whenever|next week|flexible|not urgent|next month|any time|anytime) /.test(t))return 'Flexible';return null}
function locationOf(t){for(var i=0;i<KB.area.length;i++)if(t.indexOf(' '+KB.area[i].toLowerCase()+' ')>=0)return {place:KB.area[i],in:true};var z=t.match(/ (\d{5}) /);if(z)return {place:z[1],in:KB.zips.indexOf(z[1])>=0};return null}
function contactOf(raw){var e=(raw.match(/[\w.+-]+@[\w-]+\.[\w.]+/)||[])[0];var p=(raw.match(/(\+?\(?\d[\d\s().-]{5,}\d)/)||[])[1];return e||p?(e||p).trim():null}
function nameOf(raw,awaiting){var m=raw.match(/(?:[Mm]y name is|[Nn]ame's|[Tt]his is|I am|I'm|[Ii]t's)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/);if(m&&!locationOf(lc(m[1])))return m[1];if(!awaiting)return null;var rest=raw.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,' ').replace(/(\+?\(?\d[\d\s().-]{5,}\d)/g,' ').replace(/\b(my|name|is|it's|i'm|im|this|and|number|phone|email|call|me|on|at|you|can|reach|the|hi|hello|sure|ok|okay|yes)\b/gi,' ').replace(/[^A-Za-z\s'-]/g,' ').trim().split(/\s+/).filter(Boolean).slice(0,2);if(!rest.length)return null;return rest.map(function(w){return w.charAt(0).toUpperCase()+w.slice(1)}).join(' ')}
function isQ(raw,t){return /\?/.test(raw)||/^ (what|how|when|where|who|why|do|does|can|could|is|are|will|would|any) /.test(t)}

async function botSay(html,src){var ty=addMsg('bot','<span class="typing"><i></i><i></i><i></i></span>');await sleep(420+Math.min(600,html.length*3));ty.remove();var d=addMsg('bot',html,src);S.transcript.push({who:'agent',text:d.textContent});return d}
function slotOrder(){return KB.id==='plumbing'?['need','urgency','location','contact']:['need','urgency','location','contact']}
function askFor(slot){if(slot==='need')return KB.id==='plumbing'?'What can we help with? A quick description is fine, like "leaking pipe" or "no hot water".':'What would you like booked? A cut, a fade, colour, or something else?';
  if(slot==='urgency')return KB.id==='plumbing'?'How soon do you need a plumber: is it an emergency right now, today, this week, or are you flexible?':'When would you like to come in: today, this week, or are you flexible?';
  if(slot==='location')return KB.id==='plumbing'?'Which area are you in? We cover '+KB.area.join(', ')+'.':'Which day and time would suit you best? The team will check the diary.';
  return 'Who should the team get back to? Your name and a phone number or email is enough.'}
function missing(){return slotOrder().filter(function(s){if(s==='need')return !S.need;if(s==='urgency')return !S.urgency;if(s==='location')return !S.location;return !(S.name&&S.contact)})}
function nextStep(L){var b=L.urgency==='Emergency'?'Call back now':L.urgency==='Today'?'Call back within the hour':L.urgency==='This week'?'Call today and offer a slot':'Reply within one business day';return b+(L.inArea===false?'. Outside your saved service area, so decide whether to take it.':'.')+(L.handoffs.length?' Answer '+L.handoffs.length+' question'+(L.handoffs.length>1?'s':'')+' the agent couldn\'t.':'')}
function leadHtml(L,owner){var t=new Date(L.created);return '<article class="lead'+(L.status==='reviewed'?' reviewed':'')+'" data-id="'+L.id+'"><header><div><h4>'+esc(L.name||'Visitor')+(L.sample?' <span class="tag">sample</span>':'')+'</h4><span class="when">'+t.toLocaleString([], {weekday:'short',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'})+' · via website chat</span></div><span class="badge '+esc((L.urgency||'Unknown').replace(' ','-'))+'">'+esc(L.urgency||'Unknown')+'</span></header>'+
 '<dl><dt>Needs</dt><dd>'+esc(L.service||'Not clear yet')+'</dd><dt>Price guide</dt><dd>'+esc(L.price||'—')+'</dd><dt>'+(L.biz==='salon'?'Preferred':'Location')+'</dt><dd>'+esc(L.location||'—')+(L.biz==='plumbing'&&L.location?(L.inArea?' <span class="inarea">✓ in area</span>':' <span class="outarea">✕ not in saved area</span>'):'')+'</dd><dt>Contact</dt><dd>'+esc(L.contact||'—')+'</dd><dt>In their words</dt><dd>'+esc(L.details||'—')+'</dd>'+(L.answered&&L.answered.length?'<dt>Agent told them</dt><dd>'+esc(L.answered.join(', '))+'</dd>':'')+'</dl>'+
 '<div class="next"><b>Next step:</b> '+esc(nextStep(L))+'</div>'+L.handoffs.map(function(h){return '<div class="ho"><b>Handoff note:</b> '+esc(h.note)+'</div>'}).join('')+
 (owner?'<footer><button class="btn btn-sm" data-act="review">'+(L.status==='reviewed'?'Reviewed ✓':'Mark reviewed')+'</button><button class="btn btn-sm btn-line" data-act="copy">Copy summary</button></footer>':'')+'</article>'}
function makeLead(){var L={id:'l'+Date.now(),biz:KB.id,created:Date.now(),name:S.name,contact:S.contact,service:S.need?S.need.name:null,price:S.need?S.need.price:null,urgency:S.urgency,location:S.location,inArea:S.inArea,details:S.needText,answered:S.answered.slice(),handoffs:S.handoffs.slice(),status:'new',transcript:S.transcript.slice()};leads.unshift(L);save(leads);S.lead=L;renderOwner();return L}
function updateLead(){if(!S.lead)return;S.lead.handoffs=S.handoffs.slice();S.lead.answered=S.answered.slice();S.lead.transcript=S.transcript.slice();save(leads);renderOwner()}

async function handle(raw){raw=raw.trim();if(!raw)return;addMsg('me',esc(raw));S.transcript.push({who:'visitor',text:raw});var t=lc(raw),parts=[],srcs=[];var awaiting=S.awaiting;
  var gas=matchPolicies(t).filter(function(p){return p.id==='gas'})[0];
  var svc=matchService(t),pols=matchPolicies(t).filter(function(p){return p.id!=='gas'}),u=urgencyOf(t),loc=locationOf(t),contact=contactOf(raw);
  var q=isQ(raw,t),answered=false;var nm=nameOf(raw,awaiting==='contact'&&!q&&!svc&&!pols.length&&!gas&&(!!contact||raw.split(/\s+/).length<=3));
  if(gas){parts.push(gas.a);srcs.push('Safety policy');answered=true}
  if(svc&&(!S.need||S.need.id!==svc.id)&&!(q&&/how much|cost|price/.test(t)&&S.need)){S.need=svc;if(!S.needText)S.needText=raw;parts.push((S.needText===raw?'Got it, that sounds like a '+svc.name.toLowerCase()+' job. ':'')+svc.desc+' Price guide: '+svc.price+'.');srcs.push('Services · '+svc.name);answered=true}
  else if(!S.needText&&svc)S.needText=raw;
  if(/how much|cost|price|charge|rates?|expensive|cheap/.test(t)&&!pols.length){var ps=svc||S.need;if(ps&&parts.join('').indexOf(ps.price)<0){parts.push(ps.name+' is '+ps.price+'.');srcs.push('Prices')}else if(!ps){parts.push('Here are our starting prices: '+KB.services.slice(0,4).map(function(s){return s.name+' '+s.price}).join('; ')+'.');srcs.push('Prices')}if(S.answered.indexOf('Price guide')<0)S.answered.push('Price guide');answered=true}
  if(/ (open|hours|close|closed|closing|weekend|sunday|saturday|monday|tuesday|wednesday|thursday|friday) /.test(t)&&q){var dayHit=null;Object.keys(DAYN).forEach(function(k){if(t.indexOf(DAYN[k])>=0)dayHit=k});parts.push(dayHit?(KB.hoursDays[dayHit]?'Yes, we\'re open on '+DAYN[dayHit].charAt(0).toUpperCase()+DAYN[dayHit].slice(1)+'. ':'Sorry, we\'re closed on '+DAYN[dayHit].charAt(0).toUpperCase()+DAYN[dayHit].slice(1)+'. ')+'Our hours: '+KB.hours:'Our hours: '+KB.hours);srcs.push('Hours');S.answered.push('Hours');answered=true}
  if(/ (cover|serve|service area|come to|travel to|areas?) /.test(t)&&q){parts.push(loc?(loc.in?'Yes, '+loc.place+' is in our area.':'Sorry, '+loc.place+' isn\'t in our saved service area. I\'ll note it and the team can tell you if they can make an exception.'):'We cover '+KB.area.join(', ')+'.');srcs.push('Service area');answered=true}
  if(/what (services|do you do|can you do)|do you offer|what do you offer/.test(t)){parts.push('We do: '+KB.services.map(function(s){return s.name}).join(', ')+'.');srcs.push('Services');answered=true}
  pols.forEach(function(p){parts.push(p.a);srcs.push('Policy · '+p.topic);if(S.answered.indexOf(p.topic)<0)S.answered.push(p.topic);answered=true});
  // slot filling
  var gotSlot=false;
  if(u&&!S.urgency){S.urgency=u;gotSlot=true}else if(u==='Emergency'){S.urgency=u}
  if(loc&&!S.location){S.location=loc.place;S.inArea=loc.in;gotSlot=true;if(!answered&&KB.id==='plumbing')parts.push(loc.in?loc.place+' is in our area, good.':loc.place+' isn\'t in our saved service area. I\'ll flag that for the team.')}
  else if(awaiting==='location'&&!S.location&&!q&&!svc){S.location=KB.id==='plumbing'?raw.replace(/^(i'm |i am |we're )?(in |at )?/i,'').slice(0,60)+(KB.id==='plumbing'?' (not in saved list)':''):raw.slice(0,80);S.inArea=KB.id==='plumbing'?false:true;gotSlot=true;if(KB.id==='plumbing')parts.push('That area isn\'t in our saved list ('+KB.area.join(', ')+'). I\'ll flag it so the team can tell you if they can come out.')}
  if(awaiting==='urgency'&&!S.urgency&&!q&&!u){S.asked.urgency=(S.asked.urgency||0)+1;if(S.asked.urgency>1){S.urgency='Flexible';gotSlot=true}}
  if(contact&&!S.contact){S.contact=contact;gotSlot=true}
  if(nm&&(!S.name||contact)){S.name=nm;gotSlot=true}
  if(S.urgency==='Emergency'&&KB.emergencyTip&&!S.asked.tip){S.asked.tip=1;parts.push(KB.emergencyTip);srcs.push('Emergency guidance')}
  if(!answered&&!gotSlot&&q){var note='Visitor asked "'+raw+'". This isn\'t in '+KB.short+'\'s saved info, so the agent didn\'t answer. Suggested: reply when you call back, and add the answer to your saved info if it comes up again.';S.handoffs.push({q:raw,note:note});await botSay('I don\'t have that in '+KB.short+'\'s saved info, so I won\'t guess. I\'ve written a note for the team so they can answer you directly.',{t:'Not in saved info · handoff note drafted',unk:true});updateLead();parts=[]}
  else if(!answered&&!gotSlot){if(!S.needText&&!svc)S.needText=raw;if(!S.need&&awaiting==='need'){S.need={name:'Other: '+raw.slice(0,60),price:'Not in saved price list'};S.handoffs.push({q:raw,note:'Visitor needs "'+raw+'", which doesn\'t match a saved service. Check whether you do this before calling back.'});parts.push('I can\'t match that to one of our saved services, so I\'ll pass it to the team to check.');srcs.push('Not in saved services')}else if(awaiting!=='urgency')parts.push('Sorry, I didn\'t quite get that.')}
  if(parts.length)await botSay(esc(parts.join('\n\n')),srcs.length?{t:'Answered from: '+srcs.join(' · ')}:null);
  if(S.lead){if(gotSlot){if(S.contact)S.lead.contact=S.contact;if(S.name)S.lead.name=S.name}updateLead();S.awaiting=null;return}
  var m=missing();if(m.length){if(m[0]==='contact'&&S.name&&!S.contact){S.awaiting='contact';await botSay('Thanks '+esc(S.name)+'. What\'s the best phone number or email for the team?');return}S.awaiting=m[0];await botSay(esc(askFor(m[0])));return}
  S.awaiting=null;var L=makeLead();var d=await botSay('Thanks '+esc(S.name)+'. I\'ve put this together for the team at '+esc(KB.short)+'. They\'ll get back to you to confirm a time. I can\'t book the calendar or send messages myself, so a real person will follow up.',{t:'Lead card prepared for owner review'});d.insertAdjacentHTML('beforeend',leadHtml(L,false));$('#msgs').scrollTop=1e6}

async function start(){S=fresh();$('#msgs').innerHTML='';await botSay('Hi! I\'m the '+esc(KB.short)+' front desk. I can answer questions about our services, prices, hours and policies, and pass your request to the team. What do you need help with?');S.awaiting='need'}
var busy=false;async function send(text){if(busy)return;busy=true;try{await handle(text)}finally{busy=false}}
$('#composer').addEventListener('submit',function(e){e.preventDefault();var v=$('#msg').value;$('#msg').value='';send(v)});
$('#chips').addEventListener('click',function(e){var b=e.target.closest('button');if(b)send(b.textContent)});
$('#reset').addEventListener('click',start);
$('#autoplay').addEventListener('click',async function(){var btn=this;btn.disabled=true;await start();for(var i=0;i<KB.script.length;i++){await sleep(500);var inp=$('#msg');inp.value='';for(var k=0;k<KB.script[i].length&&!RM;k+=3){inp.value=KB.script[i].slice(0,k);await sleep(16)}inp.value='';await send(KB.script[i])}btn.disabled=false});
$('#hero-demo').addEventListener('click',function(){setView('visitor');setTimeout(function(){$('#autoplay').click()},400)});
$('#biz').addEventListener('change',function(){KB=FD_KB[this.value];renderSite();start();renderOwner();if(window.FDScene)FDScene.setBiz(KB.id)});

/* ---------- owner ---------- */
function renderOwner(){var mine=leads.filter(function(l){return l.biz===KB.id});$('#lead-count').textContent=mine.filter(function(l){return l.status!=='reviewed'}).length;
  $('#leads').innerHTML=mine.length?mine.map(function(l){return leadHtml(l,true)}).join(''):'<p class="empty">No leads yet. Chat in the visitor view to create one.</p>';
  $('#kb').innerHTML='<table><thead><tr><th>Service</th><th>Price</th></tr></thead><tbody>'+KB.services.map(function(s){return '<tr><td><b>'+esc(s.name)+'</b><br><span class="muted">'+esc(s.desc)+'</span></td><td>'+esc(s.price)+'</td></tr>'}).join('')+'</tbody></table><table style="margin-top:10px"><tbody><tr><td><b>Hours</b></td><td>'+esc(KB.hours)+'</td></tr><tr><td><b>Area</b></td><td>'+esc(KB.area.join(', '))+'</td></tr>'+KB.policies.map(function(p){return '<tr><td><b>'+esc(p.topic)+'</b></td><td>'+esc(p.a)+'</td></tr>'}).join('')+'</tbody></table>';
  var hs=[];mine.forEach(function(l){l.handoffs.forEach(function(h){hs.push({l:l,h:h})})});$('#handoffs').innerHTML=hs.length?hs.map(function(x){return '<div class="lead" style="margin-bottom:8px;padding:12px"><b>'+esc(x.h.q)+'</b><p class="muted" style="margin:4px 0 0">From '+esc(x.l.name||'visitor')+'. '+esc(x.h.note)+'</p></div>'}).join(''):'<p class="empty">None yet. Ask the chat something it doesn\'t know, like "'+esc(KB.chips[3])+'".</p>'}
document.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b)return;var ld=b.closest('.lead');if(!ld)return;var id=ld.dataset.id;var L=leads.filter(function(l){return l.id===id})[0];if(!L)return;
  if(b.dataset.act==='review'){L.status=L.status==='reviewed'?'new':'reviewed';save(leads);renderOwner()}
  else{var txt=(L.name||'Visitor')+' · '+(L.contact||'')+'\nNeeds: '+(L.service||'')+' ('+(L.price||'')+')\nUrgency: '+(L.urgency||'')+'\n'+(L.biz==='salon'?'Preferred: ':'Location: ')+(L.location||'')+'\nIn their words: '+(L.details||'')+'\nNext step: '+nextStep(L)+L.handoffs.map(function(h){return '\nHandoff: '+h.note}).join('');(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){b.textContent='Copied ✓'},function(){b.textContent='Copy failed'});setTimeout(function(){b.textContent='Copy summary'},1500)}});
$('#export-leads').addEventListener('click',function(){var rows=[['Created','Business','Name','Contact','Service','Price guide','Urgency','Location/preferred','In area','Details','Handoff questions','Status']].concat(leads.filter(function(l){return l.biz===KB.id}).map(function(l){return [new Date(l.created).toISOString(),KB.name,l.name,l.contact,l.service,l.price,l.urgency,l.location,l.inArea?'yes':'no',l.details,l.handoffs.map(function(h){return h.q}).join(' | '),l.status]}));XLSXLite.download(XLSXLite.toCsv(rows),'front-desk-leads-'+KB.id+'.csv')});
$('#clear-leads').addEventListener('click',function(){leads=seed();save(leads);renderOwner()});
function setView(v){$$('.seg button').forEach(function(b){b.setAttribute('aria-selected',b.dataset.view===v?'true':'false')});$('#visitor').hidden=v!=='visitor';$('#owner').hidden=v!=='owner'}
$$('[data-view]').forEach(function(b){b.addEventListener('click',function(){setView(b.dataset.view);if(b.tagName==='A')$('#demo').scrollIntoView({behavior:RM?'auto':'smooth'})})});
renderSite();renderOwner();start();
window.FrontDesk={send:send,state:function(){return S}};
})();
