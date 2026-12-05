(function(){
'use strict';
var $=function(s){return document.querySelector(s)},$$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]})}
function sleep(ms){return new Promise(function(r){setTimeout(r,RM?0:ms)})}
function clip(s,n){s=s.replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s}
var VAGUE=['world-class','world class','best-in-class','cutting-edge','cutting edge','innovative','passionate','solutions','excellence','synergy','holistic','leading','premier','state-of-the-art','next-level','unparalleled','full potential','the difference','journey','one-stop'];
var DAYS=/\b(mon|tue|wed|thu|fri|sat|sun)(day|s|sday|nesday|rsday|urday)?\b/i;

function analyze(name,kind,text){
  var lines=text.split(/\n+/).map(function(l){return l.trim()}).filter(Boolean);
  var sents=text.replace(/\n+/g,'\n').split(/(?<=[.!?])\s+|\n/).map(function(s){return s.trim()}).filter(Boolean);
  if(!name)name=(lines[0]||'Your business').replace(/\s[—–-].*$/,'').slice(0,60);
  if(!kind)kind='business';
  var find=function(re){for(var i=0;i<sents.length;i++)if(re.test(sents[i]))return sents[i];return null};
  var bullets=lines.filter(function(l){return /^[-•*·]\s+/.test(l)}).map(function(l){return l.replace(/^[-•*·]\s+/,'')});
  var R={name:name,kind:kind,checks:[],facts:{}};
  function add(id,label,weight,status,evidence,tip,why){R.checks.push({id:id,label:label,weight:weight,status:status,evidence:evidence,tip:tip,why:why,pts:status==='pass'?weight:status==='partial'?weight/2:0})}
  // 1 what
  var svcBul=bullets.filter(function(b){return !/^\$|^£/.test(b)});
  var whatS=find(/\b(provides?|offers?|specialis\w*|specializ\w*|we (groom|fix|repair|install|build|design|teach|clean|treat|do))\b/i);
  var kindWord=(kind.split(/\s+/)[0]||'').toLowerCase();
  if(svcBul.length>=2||whatS){R.facts.services=svcBul.length>=2?svcBul.map(function(b){var x=b.replace(/[:–—-]\s*(from\s*)?[$£€].*$/i,'').split(',')[0].trim();return /^[A-Z][a-z]/.test(x)?x.charAt(0).toLowerCase()+x.slice(1):x}):[whatS];add('what','What you do',18,'pass',svcBul.length>=2?svcBul.slice(0,3).join(' · '):whatS,'','Assistants match a request like "find me a '+kind+' that does X" against named services.')}
  else{var hint=find(new RegExp('\\b('+kindWord.replace(/[^a-z]/g,'')+'|appointment|session|service)','i'));add('what','What you do',18,hint?'partial':'miss',hint,'List your actual services by name, one per line (e.g. "sports injury rehab", "post-surgery physio"). Slogans like "move better" give an assistant nothing to match.','Assistants match requests against named services.')}
  // 2 who
  var whoS=find(/\b(especially good with|ideal for|perfect for|designed for|we work with|we help|specialis\w* in|specializ\w* in|for (small|local|busy|independent|new|first-time|families|businesses|homeowners|runners|athletes|seniors|parents|startups|tradespeople|dogs|people))\b/i);
  if(whoS){var m=whoS.match(/(?:especially good with|ideal for|perfect for|designed for|we work with|we help|speciali[sz]e?\w* in|for)\s+([^.;]+)/i);R.facts.audience=m?m[1].replace(/\s+with under.*$/,'').trim():null;add('who',"Who it's for",14,'pass',whoS)}
  else add('who',"Who it's for",14,'miss',null,'Say who you\'re best for in one plain sentence: "We mostly treat runners, office workers with back pain, and people recovering from surgery."','"Best X for Y" questions are common. Without a Y, you\'re not in the running.');
  // 3 where
  var whereSig=[],locS=null;
  [/\b(based in|located in|we're in|we are in)\s+[A-Z][\w ]+/,/\bneighbou?rhood\b/i,/\b(serve|serving|covering|across)\s+[A-Z][a-z]+/,/\b(anywhere in|nationwide|remotely)\b/i,/\d{2,5}\s+[A-Z]{0,2}\s?[A-Z][a-z]+\s(St|Street|Ave|Avenue|Road|Rd|Lane|Blvd|Way)\b/,/\b[A-Z]{2}\s\d{5}\b/,/\b[A-Z]{1,2}\d{1,2}[A-Z]?\s\d[A-Z]{2}\b/,/\bin [A-Z][a-z]+,\s[A-Z][a-z]+/].forEach(function(re){var s=find(re);if(s){whereSig.push(s);locS=locS||s}});
  var cityM=text.match(/\b(?:based in|located in|in the \w+ neighbou?rhood of|grooming in|clinic in)\s+([A-Z][a-z]+(?:[ ,]+[A-Z][a-z]+)?)/);R.facts.city=cityM?cityM[1].replace(/,\s*$/,''):null;
  var areaM=text.match(/\b(?:serve|serving|work with clients across|across)\s+([A-Z][^.]+)/);R.facts.area=areaM?areaM[1].trim():null;
  add('where','Where you operate',14,whereSig.length>=2?'pass':whereSig.length?'partial':'miss',locS,whereSig.length>=2?'':'State your city and the areas you cover in text (not only in a map image): "Based in [city]. We see clients from [areas]."','"Near me" and "in [city]" questions are filtered by location first.');
  // 4 pricing
  var prices=text.match(/[$£€]\s?\d[\d,.]*/g)||[];var priceS=find(/[$£€]\s?\d/);var softP=find(/\b(free (quote|consultation|call|estimate|\d+-minute call)|pricing|prices? (start|from)|per hour|hourly|fixed fee|price list)\b/i);
  R.facts.prices=prices;if(prices.length){var nums=prices.map(function(p){return parseFloat(p.replace(/[^\d.]/g,''))});R.facts.priceRange=prices[0][0]+Math.min.apply(null,nums)+'–'+prices[0][0]+Math.max.apply(null,nums)}
  add('price','Pricing',16,prices.length>=2?'pass':(prices.length||softP)?'partial':'miss',priceS||softP,prices.length>=2?'':'Give at least starting prices or a range ("from £150 a month"), and say how quotes work. "Contact us for pricing" is the most common reason an assistant says it doesn\'t know.','Cost is one of the first follow-up questions people ask an assistant.');
  // 5 proof
  var proofRes=[/since (19|20)\d\d/i,/\b\d+\s+years\b/i,/\b\d(\.\d)?\s*stars?\b/i,/\b\d+\s+reviews\b/i,/\b(certified|licensed|accredited|insured|registered with|award)/i,/\b(more than|over)\s+\d+\s+(clients|customers|businesses|families|dogs|patients|homes)/i,/["“][^"”]{12,}["”]\s*[—–-]/];
  var proofHits=[];proofRes.forEach(function(re){var s=find(re);if(s&&proofHits.indexOf(s)<0)proofHits.push(s)});R.facts.proof=proofHits;
  add('proof','Proof',14,proofHits.length>=2?'pass':proofHits.length?'partial':'miss',proofHits[0],proofHits.length>=2?'':'Add checkable proof in text: years in business, number of clients, ratings with review counts, credentials, and one or two short customer quotes with a first name.','Assistants prefer businesses with concrete, repeatable evidence.');
  // 6 FAQ
  var qs=sents.filter(function(s){return /\?$/.test(s)&&s.split(' ').length>=3});R.facts.faqs=qs;
  add('faq','FAQs',12,qs.length>=3?'pass':qs.length?'partial':'miss',qs[0],qs.length>=3?'':'Add 5–8 real questions customers ask you, each with a two-sentence answer. Use the customer\'s words as the question.','Assistants often answer with a near-copy of a clear Q&A.');
  // 7 contact & hours
  var phone=(text.match(/(\+?\d[\d ().-]{7,}\d)/)||[])[1],email=((text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)||[])[0]||'').replace(/\.+$/,'')||null;var hoursS=find(/\b(\d{1,2}\s?(am|pm)|open 24|24\/7)\b/i);if(hoursS&&!DAYS.test(hoursS)&&!/hours/i.test(hoursS))hoursS=null;
  R.facts.phone=phone;R.facts.email=email;R.facts.hours=hoursS;
  add('contact','Contact & hours',7,(phone||email)&&hoursS?'pass':(phone||email||hoursS)?'partial':'miss',[phone,email,hoursS&&clip(hoursS,60)].filter(Boolean).join(' · ')||null,(phone||email)&&hoursS?'':'Write your opening hours and at least one contact method as plain text.','"Are they open Saturday?" is a common assistant question.');
  // 8 name
  var cnt=(text.match(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'))||[]).length;var early=text.slice(0,160).toLowerCase().indexOf(name.toLowerCase())>=0;
  add('name','A clear name',5,cnt>=2&&early?'pass':cnt>=1?'partial':'miss',cnt?'"'+name+'" appears '+cnt+' time'+(cnt>1?'s':''):null,cnt>=2&&early?'':'Use your full business name ("'+name+'") in the first sentence and again near your services and contact details, exactly the same each time.','Assistants need to be sure all these facts belong to the same business.');
  // vague
  var low=text.toLowerCase();R.vague=VAGUE.filter(function(v){return low.indexOf(v)>=0});R.penalty=Math.min(8,R.vague.length*2);
  R.score=Math.max(0,Math.round(R.checks.reduce(function(s,c){return s+c.pts},0)-R.penalty));
  R.grade=R.score>=85?'Assistant-ready':R.score>=60?'Close — a few gaps':R.score>=35?'Hard to recommend':'Nearly invisible to assistants';
  return R;
}
function ck(R,id){return R.checks.filter(function(c){return c.id===id})[0]}
function ph(t){return '['+t+']'}
function drafts(R){var f=R.facts,n=R.name,loc=f.city?'in '+f.city:ph('in your city'),area=f.area?f.area.replace(/\.$/,''):null;
  var svc=f.services&&f.services.length?(f.services.length>1?f.services.slice(0,5).join(', ').replace(/, ([^,]*)$/,' and $1'):f.services[0]):null;
  var about=n+' is a '+R.kind+' '+loc+'. '+(svc?(f.services.length>1?'We offer '+svc+'.':svc.replace(/\.$/,'')+'.'):'We offer '+ph('list 3–5 services by name')+'.')+' '+(f.audience?'We\'re best for '+f.audience.replace(/\.$/,'')+'.':'We\'re best for '+ph('who you mostly help')+'.')+' '+(f.prices&&f.prices.length>=2?'Prices start from '+f.prices[0]+'.':f.prices&&f.prices.length===1?'Prices start from '+f.prices[0]+'.':'Prices start from '+ph('starting price')+'.')+' '+(f.proof&&f.proof.length?clip(f.proof[0],140).replace(/\.?$/,'.'):ph('years in business, number of clients, or rating with review count')+'.')+' '+(f.phone||f.email?'Book by '+[f.phone&&'calling '+f.phone,f.email&&'emailing '+f.email].filter(Boolean).join(' or ')+'.':'Book by '+ph('phone or email')+'.');
  var faq=[
   ['What does '+n+' do?',svc?n+' is a '+R.kind+' '+loc+'. We offer '+(f.services.length>1?svc.charAt(0).toLowerCase()+svc.slice(1):svc.replace(/\.$/,''))+'.':ph('Two sentences: what you do and your main services.')],
   ['Who is '+n+' best for?',f.audience?'We\'re best for '+f.audience.replace(/\.$/,'')+'.':ph('Name the 2–3 kinds of customers you help most.')],
   ['Where is '+n+' and what areas do you cover?',(f.city?'We\'re based in '+f.city+'.':ph('City/neighbourhood.'))+' '+(area?'We serve '+area+'.':ph('Areas you serve, or "online/remote".'))],
   ['How much does '+n+' cost?',f.prices&&f.prices.length?'Prices start from '+f.prices[0]+(R.facts.priceRange&&f.prices.length>1?' (range '+R.facts.priceRange+')':'')+'. '+ph('Say what changes the price and how quotes work.'):ph('Starting prices or a range, and how quotes work.')],
   ['How do I book, and when are you open?',(f.phone||f.email?'Call '+(f.phone||ph('phone'))+' or email '+(f.email||ph('email'))+'.':ph('Phone/email/booking link.'))+' '+(f.hours?clip(f.hours,120):ph('Opening hours, e.g. Mon–Fri 9am–5pm.'))],
   ['Why choose '+n+'?',f.proof&&f.proof.length?f.proof.slice(0,2).map(function(p){return clip(p,140)}).join(' '):ph('Years in business, client count, rating with number of reviews, credentials.')]];
  var faqTxt=faq.map(function(q){return 'Q: '+q[0]+'\nA: '+q[1]}).join('\n\n');if(f.faqs&&f.faqs.length)faqTxt+='\n\n(Already on your site, keep these: '+f.faqs.slice(0,4).join(' / ')+')';
  var schema={'@context':'https://schema.org','@graph':[{'@type':'LocalBusiness',name:n,description:about.replace(/\s+/g,' ').trim(),areaServed:area||f.city||ph('area served'),priceRange:R.facts.priceRange||ph('price range, e.g. from $50'),telephone:f.phone||ph('phone'),email:f.email||ph('email'),openingHours:f.hours?clip(f.hours,80):ph('e.g. Tu-Sa 08:00-17:00')},{'@type':'FAQPage',mainEntity:faq.map(function(q){return {'@type':'Question',name:q[0],acceptedAnswer:{'@type':'Answer',text:q[1]}}})}]};
  return {about:about.replace(/\s+/g,' ').trim(),faq:faqTxt,schema:'<script type="application/ld+json">\n'+JSON.stringify(schema,null,2)+'\n<\/script>\n<!-- Replace every [bracket] before publishing. -->'};
}
function questions(R){var city=R.facts.city||'my area',n=R.name,k=R.kind;var st=function(id){return ck(R,id).status};
  var both=function(a,b){var x=st(a),y=st(b);return x==='pass'&&y==='pass'?'yes':(x==='miss'&&y==='miss')?'no':'half'};
  return [['Who\'s a good '+k+' in '+city+'?',both('what','where'),'Needs: named services + location'],['How much does '+n+' charge?',st('price')==='pass'?'yes':st('price')==='partial'?'half':'no','Needs: prices or a range'],['Is '+n+' a good fit for someone like me?',st('who')==='pass'?'yes':'no','Needs: who you\'re best for'],['Is '+n+' any good? What do people say?',st('proof')==='pass'?'yes':st('proof')==='partial'?'half':'no','Needs: reviews, years, credentials'],['When is '+n+' open and how do I book?',st('contact')==='pass'?'yes':st('contact')==='partial'?'half':'no','Needs: hours + phone/email'],['What should I know before my first visit to '+n+'?',st('faq')==='pass'?'yes':st('faq')==='partial'?'half':'no','Needs: an FAQ']]}
var current=null;
async function run(){var name=$('#biz-name').value.trim(),kind=$('#biz-kind').value.trim(),text=$('#biz-text').value;
  if(text.trim().split(/\s+/).length<15){$('#idle').hidden=false;$('#idle').querySelector('p').textContent='Paste at least a paragraph of website text (or pick a sample).';return}
  var R=analyze(name,kind,text);current=R;$('#idle').hidden=true;$('#result').hidden=true;$('#deep').hidden=true;var log=$('#log');log.hidden=false;log.innerHTML='';
  var words=text.trim().split(/\s+/).length;var steps=['Reading '+words+' words of website text for '+R.name+'…','Identifying the business, its services and location…','Checking 8 facts an assistant needs before recommending a '+R.kind+'…','Testing 6 typical customer questions against your text…','Drafting missing answers: about paragraph, FAQ, structured data…','Review complete.'];
  for(var i=0;i<steps.length;i++){var li=document.createElement('li');li.textContent=steps[i];log.appendChild(li);await sleep(30);li.classList.add('on');await sleep(260)}
  render(R);if(window.CitedScene)window.CitedScene.setScore(R.score)}
function render(R){$('#result').hidden=false;$('#deep').hidden=false;
  var target=R.score,el=$('#score');if(RM)el.textContent=target;else{var t0=performance.now();(function tick(now){var p=Math.min(1,(now-t0)/1100);el.textContent=Math.round(target*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick)})(t0)}
  var bar=$('#ring-bar');bar.style.stroke=target>=85?'#7ee0a5':target>=60?'#ffb547':'#ff7e8e';requestAnimationFrame(function(){bar.style.strokeDashoffset=326.7*(1-target/100)});
  $('#grade').textContent=R.grade;var miss=R.checks.filter(function(c){return c.status!=='pass'});
  $('#verdict').textContent=miss.length?miss.length+' of 8 facts are missing or unclear in your text'+(R.vague.length?', and '+R.vague.length+' vague phrase'+(R.vague.length>1?'s':'')+' cost '+R.penalty+' points':'')+'. Fix the top one first.':'Your text answers every core question an assistant needs. Keep it current.';
  $('#checks').innerHTML=R.checks.map(function(c){return '<div class="chk '+(c.status==='pass'?'pass':c.status==='partial'?'partial':'miss')+'"><span class="ic">'+(c.status==='pass'?'✓':c.status==='partial'?'~':'✕')+'</span><div><b>'+esc(c.label)+'</b><p>'+(c.evidence?'Found: <q>'+esc(clip(c.evidence,110))+'</q>':'Not found in your text.')+'</p>'+(c.status!=='pass'?'<p>'+esc(c.tip)+'</p>':'')+'</div><span class="pts">'+(c.pts%1?c.pts.toFixed(1):c.pts)+'/'+c.weight+'</span></div>'}).join('')+(R.vague.length?'<div class="chk partial"><span class="ic">!</span><div><b>Vague phrases</b><p>'+esc(R.vague.map(function(v){return '"'+v+'"'}).join(', '))+'. Assistants can\'t quote these as facts. Swap each for something checkable.</p></div><span class="pts">−'+R.penalty+'</span></div>':'');
  $('#questions').innerHTML=questions(R).map(function(q){return '<div class="q '+q[1]+'"><div class="t">“'+esc(q[0])+'”</div><div class="a">'+(q[1]==='yes'?'✓ Your text answers this':q[1]==='half'?'~ Partly answered':'✕ Your text can\'t answer this')+' · <span style="color:var(--muted)">'+esc(q[2])+'</span></div></div>'}).join('');
  var order=R.checks.filter(function(c){return c.status!=='pass'}).sort(function(a,b){return (b.weight-b.pts)-(a.weight-a.pts)});
  $('#steps').innerHTML=order.length?order.map(function(c){return '<li><b>'+esc(c.label)+' (+'+(c.weight-c.pts)+' pts).</b> '+esc(c.tip)+' <span style="color:var(--muted)">'+esc(c.why||'')+'</span></li>'}).join('')+(R.vague.length?'<li><b>Cut vague phrases (+'+R.penalty+' pts).</b> Replace "'+esc(R.vague[0])+'" and similar with a fact: a number, a place, a named service.</li>':'')+'<li><b>Publish, then re-check monthly.</b> Paste the updated text back in to confirm the score moved.</li>':'<li>Nothing urgent. Re-check whenever you change services or prices.</li>';
  var D=drafts(R);current.drafts=D;var hl=function(s){return esc(s).replace(/\[([^\]]+)\]/g,'<mark>[$1]</mark>')};$('#d-about').innerHTML=hl(D.about);$('#d-faq').innerHTML=hl(D.faq);$('#d-schema').textContent=D.schema}
$$('.sample').forEach(function(b){b.addEventListener('click',function(){var s=CITED_SAMPLES[+b.dataset.sample];$$('.sample').forEach(function(x){x.setAttribute('aria-checked',x===b?'true':'false')});$('#biz-name').value=s.name;$('#biz-kind').value=s.kind;$('#biz-text').value=s.text;run()})});
$('#run').addEventListener('click',run);
$('#hero-run').addEventListener('click',function(){setTimeout(function(){$$('.sample')[0].click()},300)});
document.addEventListener('click',function(e){var b=e.target.closest('[data-copy]');if(!b)return;var txt=$('#'+b.dataset.copy).textContent;(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){b.textContent='Copied ✓'},function(){var r=document.createRange();r.selectNode($('#'+b.dataset.copy));getSelection().removeAllRanges();getSelection().addRange(r);document.execCommand('copy');b.textContent='Copied ✓'});setTimeout(function(){b.textContent='Copy'},1600)});
$('#export').addEventListener('click',function(){var R=current;if(!R)return;var md='# Cited readiness report: '+R.name+'\n\nScore: **'+R.score+'/100** ('+R.grade+')\n\nThis checks the business\'s own website text for the facts AI assistants need. It did not query any assistant.\n\n## Checks\n'+R.checks.map(function(c){return '- '+(c.status==='pass'?'✅':c.status==='partial'?'🟡':'❌')+' **'+c.label+'** ('+c.pts+'/'+c.weight+')'+(c.evidence?' — found: "'+clip(c.evidence,120)+'"':'')+(c.status!=='pass'?'\n  - Fix: '+c.tip:'')}).join('\n')+(R.vague.length?'\n- ⚠️ Vague phrases (−'+R.penalty+'): '+R.vague.join(', '):'')+'\n\n## Draft about paragraph\n\n'+R.drafts.about+'\n\n## Draft FAQ\n\n'+R.drafts.faq+'\n\n## Structured data\n\n```html\n'+R.drafts.schema+'\n```\n';var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown'}));a.download='cited-report-'+R.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.md';document.body.appendChild(a);a.click();a.remove()});
window.Cited={analyze:analyze};
})();
