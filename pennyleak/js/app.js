(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function c(v){return v==null||v===''?null:Math.round(Number(v)*100)}
function money(cents,opts){if(cents==null)return '';var neg=cents<0;cents=Math.abs(cents);var s='$'+(Math.floor(cents/100)).toLocaleString('en-US')+'.'+String(cents%100).padStart(2,'0');return neg?'−'+s:s}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]})}
function fdate(iso){if(!iso)return '';var p=iso.split('-');return p[2]+' '+MON[+p[1]-1]+' '+p[0]}
function fmonth(ym){var p=ym.split('-');return MON[+p[1]-1]+' '+p[0]}
function dayNum(iso){return Math.round(Date.UTC(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10))/864e5)}
function isoFromDay(n){var d=new Date(n*864e5);return d.toISOString().slice(0,10)}
function sleep(ms){return new Promise(function(r){setTimeout(r,RM?0:ms)})}
function parseAmount(s){if(s==null)return null;s=String(s).trim();if(!s)return null;var neg=/^\(.*\)$/.test(s)||/^-/.test(s)||/DR$/i.test(s);s=s.replace(/[^\d.]/g,'');if(!s)return null;var v=Math.round(parseFloat(s)*100);return neg?-v:v}
function parseDate(s,order){
  s=String(s||'').trim();if(!s)return null;var m;
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)))return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  if((m=s.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{2,4})/))){var mi=MON.findIndex(function(x){return m[2].slice(0,3).toLowerCase()===x.toLowerCase()});if(mi<0)return null;var y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+String(mi+1).padStart(2,'0')+'-'+m[1].padStart(2,'0')}
  if((m=s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})/))){var mj=MON.findIndex(function(x){return m[1].slice(0,3).toLowerCase()===x.toLowerCase()});if(mj<0)return null;return m[3]+'-'+String(mj+1).padStart(2,'0')+'-'+m[2].padStart(2,'0')}
  if((m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/))){var a=+m[1],b=+m[2],yy=m[3].length===2?'20'+m[3]:m[3];var dmy=order==='dmy'||(order!=='mdy'&&a>12);var d=dmy?a:b,mo=dmy?b:a;if(mo>12||d>31)return null;return yy+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
  return null}
function setStatus(el,html,err){el.innerHTML=html;el.classList.toggle('err',!!err)}
async function agentLog(el,steps){el.classList.remove('err');el.innerHTML='<ul class="agentlog"></ul>';var ul=el.firstChild;for(var i=0;i<steps.length;i++){var li=document.createElement('li');li.textContent=steps[i];ul.appendChild(li);await sleep(170)}}
function dl(rows,name){XLSXLite.download(XLSXLite.toCsv(rows),name)}
function dlx(sheets,name){XLSXLite.download(XLSXLite.toXlsx(sheets),name)}
function card(k,v,s,hl){return '<div class="card'+(hl?' hl':'')+'"><div class="k">'+esc(k)+'</div><div class="v">'+v+'</div>'+(s?'<div class="s">'+s+'</div>':'')+'</div>'}
function th(cols){return '<thead><tr>'+cols.map(function(x){return '<th'+(x[1]?' class="n"':'')+'>'+esc(x[0])+'</th>'}).join('')+'</tr></thead>'}

/* ---------- tabs ---------- */
function showTab(name){$$('.tabs button').forEach(function(b){b.setAttribute('aria-selected',b.dataset.tab===name?'true':'false')});$$('.panel').forEach(function(p){p.hidden=p.id!=='panel-'+name})}
$$('.tabs button').forEach(function(b){b.addEventListener('click',function(){showTab(b.dataset.tab)})});
$$('[data-goto]').forEach(function(a){a.addEventListener('click',function(){showTab(a.dataset.goto);if(a.dataset.autorun)setTimeout(function(){$('#st-sample').click()},50)})});
document.addEventListener('keydown',function(e){var t=e.target;if(!t.matches||!t.matches('.tabs button'))return;var bs=$$('.tabs button'),i=bs.indexOf(t);if(e.key==='ArrowRight'||e.key==='ArrowLeft'){var n=bs[(i+(e.key==='ArrowRight'?1:bs.length-1))%bs.length];n.focus();n.click()}});

/* ---------- shared: merchant key ---------- */
function mkey(desc){return String(desc).toUpperCase().replace(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|SEPT|OCT|NOV|DEC)\b/g,' ').replace(/#?\b[A-Z]{0,3}-?\d[\d-]*\b/g,' ').replace(/[^A-Z& ]/g,' ').replace(/\s+/g,' ').trim()}
var FEE_RE=/\bFEES?\b|SERVICE CHARGE|OVERDRAFT|\bNSF\b|INTEREST CHARGED|RETURNED ITEM/i;
var NOT_SUB_RE=/RENT|PAYROLL|SALARY|TRANSFER|\bTAX\b|LOAN|MORTGAGE|CLIENT PAYMENT|DEPOSIT|REFUND/i;

/* ---------- STATEMENTS ---------- */
var stState=null;
function analyzeStatement(st){
  var rows=st.rows.map(function(r,i){return {i:i,date:r.date,description:r.description,debit:c(r.debit),credit:c(r.credit),balance:c(r.balance)}});
  var opening=c(st.opening),closing=c(st.closing);
  if(opening==null&&rows.length&&rows[0].balance!=null)opening=rows[0].balance+(rows[0].debit||0)-(rows[0].credit||0);
  if(closing==null&&rows.length)closing=rows[rows.length-1].balance;
  var deb=0,cre=0,prev=opening,gaps=[];
  rows.forEach(function(r){deb+=r.debit||0;cre+=r.credit||0;var exp=prev-(r.debit||0)+(r.credit||0);if(r.balance!=null){if(exp!==r.balance){gaps.push({row:r,expected:exp,printed:r.balance,diff:r.balance-exp,after:prev});r.gapBefore=r.balance-exp}prev=r.balance}else prev=exp});
  var computed=opening-deb+cre,diff=closing!=null?closing-computed:0;
  return {meta:st,rows:rows,opening:opening,closing:closing,deb:deb,cre:cre,computed:computed,diff:diff,gaps:gaps,ok:diff===0&&gaps.length===0,leaks:leakScan(rows)};
}
function leakScan(rows){
  var debits=rows.filter(function(r){return r.debit});
  var months={};rows.forEach(function(r){months[r.date.slice(0,7)]=1});var nMonths=Math.max(1,Object.keys(months).length);
  var fees=debits.filter(function(r){return FEE_RE.test(r.description)});
  var feeTotal=fees.reduce(function(s,r){return s+r.debit},0);
  var dups=[];
  for(var a=0;a<debits.length;a++)for(var b=a+1;b<debits.length;b++){var x=debits[a],y=debits[b];if(y.dupOf)continue;if(mkey(x.description)===mkey(y.description)&&x.debit===y.debit&&Math.abs(dayNum(y.date)-dayNum(x.date))<=3){y.dupOf=x;dups.push({first:x,second:y})}}
  var groups={};debits.forEach(function(r){if(r.dupOf||FEE_RE.test(r.description)||NOT_SUB_RE.test(r.description))return;var k=mkey(r.description);(groups[k]=groups[k]||[]).push(r)});
  var subs=[],ups=[];
  Object.keys(groups).forEach(function(k){var g=groups[k];var ms={};g.forEach(function(r){ms[r.date.slice(0,7)]=(ms[r.date.slice(0,7)]||0)+1});var mk=Object.keys(ms);if(mk.length<2||mk.some(function(m){return ms[m]>1}))return;var amts=g.map(function(r){return r.debit}),mx=Math.max.apply(null,amts),mn=Math.min.apply(null,amts);if(mx/mn>1.3)return;
    var first=g[0],last=g[g.length-1];var s={key:k,name:last.description,rows:g,monthly:last.debit,firstMonth:first.date.slice(0,7),isNew:first.date.slice(0,7)!==Object.keys(months).sort()[0]};subs.push(s);
    for(var i=1;i<g.length;i++){if(g[i].debit>g[i-1].debit){ups.push({sub:s,from:g[i-1].debit,to:g[i].debit,date:g[i].date});break}}});
  var dupTotal=dups.reduce(function(s,d){return s+d.second.debit},0);
  var upYear=ups.reduce(function(s,u){return s+(u.to-u.from)*12},0);
  var feeYear=Math.round(feeTotal/nMonths*12);
  var subMonthly=subs.reduce(function(s,x){return s+x.monthly},0);
  return {fees:fees,feeTotal:feeTotal,feeYear:feeYear,dups:dups,dupTotal:dupTotal,subs:subs,subMonthly:subMonthly,ups:ups,upYear:upYear,nMonths:nMonths,avoidable:dupTotal+upYear+feeYear};
}
function renderStatement(A){
  stState=A;$('#st-result').hidden=false;var L=A.leaks;
  $('#st-cards').innerHTML=card('Rows extracted',A.rows.length,esc(A.meta.period||''))+card('Balance proof',A.ok?'Passed':'Gap found',A.ok?'to the cent':money(A.diff)+' unexplained')+card('Money in',money(A.cre))+card('Money out',money(A.deb))+card('Leaks to check, per year',money(L.avoidable),'fees + duplicates + price rises',true);
  var gapHtml=A.gaps.map(function(g){return '<div class="leak dup"><span class="amt">'+money(g.diff)+'</span><b>Gap before '+fdate(g.row.date)+' · '+esc(g.row.description)+'</b><p>After the previous row the balance should be '+money(g.expected)+', but the statement prints '+money(g.printed)+'. Something between these rows is missing (a skipped page or row).</p></div>'}).join('');
  $('#st-proof').innerHTML='<h3>Balance proof</h3><div class="proof-eq">Opening balance<span class="r">'+money(A.opening)+'</span><br>+ Credits ('+A.rows.filter(function(r){return r.credit}).length+')<span class="r">'+money(A.cre)+'</span><br>− Debits ('+A.rows.filter(function(r){return r.debit}).length+')<span class="r">'+money(A.deb)+'</span><br>= Calculated closing<span class="r">'+money(A.computed)+'</span><br>Printed closing<span class="r">'+money(A.closing)+'</span></div>'+
   (A.ok?'<div class="verdict ok">✓ Balances to the cent. Every running balance matches its row.</div>':'<div class="verdict bad">✕ Doesn\'t balance: '+money(A.diff)+' difference, '+A.gaps.length+' gap'+(A.gaps.length===1?'':'s')+' in the running balance.</div>'+gapHtml);
  var h='<h3>Leak report</h3>';
  L.ups.forEach(function(u){var pct=Math.round((u.to-u.from)/u.from*100);h+='<div class="leak up"><span class="amt">+'+money((u.to-u.from)*12)+'/yr</span><b><span class="tag up">Price rise</span>'+esc(u.sub.name)+'</b><p>Went from '+money(u.from)+' to '+money(u.to)+' in '+fmonth(u.date.slice(0,7))+' (+'+pct+'%). If nothing changes that\'s '+money((u.to-u.from)*12)+' more a year. Worth asking for the old price or a cheaper plan.</p></div>'});
  L.dups.forEach(function(d){h+='<div class="leak dup"><span class="amt">'+money(d.second.debit)+'</span><b><span class="tag dup">Double charge</span>'+esc(d.second.description)+'</b><p>Charged '+money(d.second.debit)+' on '+fdate(d.first.date)+(d.first.date===d.second.date?' and again the same day':' and again on '+fdate(d.second.date))+'. If you only bought once, ask them to refund '+money(d.second.debit)+'.</p></div>'});
  if(L.fees.length){var byType={};L.fees.forEach(function(f){var k=mkey(f.description);byType[k]=(byType[k]||0)+f.debit});h+='<div class="leak fee"><span class="amt">≈'+money(L.feeYear)+'/yr</span><b><span class="tag fee">Bank fees</span>'+money(L.feeTotal)+' over '+L.nMonths+' month'+(L.nMonths>1?'s':'')+'</b><p>'+Object.keys(byType).map(function(k){return esc(k.toLowerCase())+' '+money(byType[k])}).join(' · ')+'. Many banks waive service fees on a different account type; card late fees usually mean a missed due date.</p></div>'}
  if(L.subs.length){h+='<div class="leak"><span class="amt">'+money(L.subMonthly)+'/mo</span><b><span class="tag">Subscriptions</span>'+L.subs.length+' recurring charges · '+money(L.subMonthly*12)+' a year</b><p>'+L.subs.map(function(s){return esc(s.name)+' '+money(s.monthly)+(s.isNew?' <span class="tag">new since '+fmonth(s.firstMonth)+'</span>':'')}).join('<br>')+'</p><p>Check each one is still used. New ones are often free trials that quietly turned paid.</p></div>'}
  if(!L.ups.length&&!L.dups.length&&!L.fees.length&&!L.subs.length)h+='<p class="empty">No leaks found with the current rules.</p>';
  $('#st-leaks').innerHTML=h;
  var dupSet=new Set(L.dups.map(function(d){return d.second.i}));
  var t=th([['Date'],['Description'],['Debit',1],['Credit',1],['Balance',1],['Flag']])+'<tbody>';
  A.rows.forEach(function(r){if(r.gapBefore!=null)t+='<tr class="gaprow"><td colspan="6">⚠ Missing money here: running balance jumps by '+money(r.gapBefore)+'</td></tr>';var f=[];if(dupSet.has(r.i))f.push('<span class="tag dup">duplicate</span>');if(r.debit&&FEE_RE.test(r.description))f.push('<span class="tag fee">fee</span>');L.ups.forEach(function(u){if(u.date===r.date&&u.sub.rows.indexOf(r)>=0)f.push('<span class="tag up">price rise</span>')});
    t+='<tr class="'+(dupSet.has(r.i)?'flag':'')+'"><td>'+fdate(r.date)+'</td><td>'+esc(r.description)+'</td><td class="n">'+money(r.debit)+'</td><td class="n">'+money(r.credit)+'</td><td class="n">'+money(r.balance)+'</td><td>'+f.join('')+'</td></tr>'});
  $('#st-table').innerHTML=t+'</tbody>';
}
function stRows(){var A=stState,L=A.leaks,dupSet=new Set(L.dups.map(function(d){return d.second.i}));return [['Date','Description','Debit','Credit','Balance','Flag']].concat(A.rows.map(function(r){return [r.date,r.description,r.debit!=null?r.debit/100:'',r.credit!=null?r.credit/100:'',r.balance!=null?r.balance/100:'',[dupSet.has(r.i)?'duplicate':'',r.debit&&FEE_RE.test(r.description)?'fee':'',r.gapBefore!=null?'gap before row':''].filter(Boolean).join('; ')]}))}
function leakRows(){var A=stState,L=A.leaks,r=[['Type','Item','Detail','Amount','Per year']];L.ups.forEach(function(u){r.push(['Price rise',u.sub.name,'from '+u.from/100+' to '+u.to/100+' on '+u.date,(u.to-u.from)/100,(u.to-u.from)*12/100])});L.dups.forEach(function(d){r.push(['Double charge',d.second.description,d.first.date+' and '+d.second.date,d.second.debit/100,''])});L.fees.forEach(function(f){r.push(['Bank fee',f.description,f.date,f.debit/100,''])});L.subs.forEach(function(s){r.push(['Subscription',s.name,'since '+s.firstMonth,s.monthly/100,s.monthly*12/100])});
  r.push([]);r.push(['Balance proof',A.ok?'PASSED':'GAP FOUND','opening '+A.opening/100+' + credits '+A.cre/100+' - debits '+A.deb/100+' = '+A.computed/100+' vs printed '+A.closing/100,A.diff/100,'']);return r}
$('#st-csv').addEventListener('click',function(){dl(stRows(),'pennyleak-statement.csv')});
$('#st-xlsx').addEventListener('click',function(){dlx([{name:'Transactions',rows:stRows()},{name:'Leak report',rows:leakRows()}],'pennyleak-statement.xlsx')});
async function runSample(gap){var s=$('#st-status');await agentLog(s,['Reading '+(gap?'sample statement (with a missing page)':'sample statement')+'…','Found '+(gap?PL_SAMPLE_STATEMENT_GAP:PL_SAMPLE_STATEMENT).rows.length+' transaction rows across 3 months','Checking every running balance against its row…','Scanning for subscriptions, double charges, fees and price rises…','Done. Results below.']);renderStatement(analyzeStatement(gap?PL_SAMPLE_STATEMENT_GAP:PL_SAMPLE_STATEMENT));$('#st-result').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}
$('#st-sample').addEventListener('click',function(){runSample(false)});
$('#st-sample-gap').addEventListener('click',function(){runSample(true)});

/* PDF text extraction */
async function pdfLines(file){
  if(!window.pdfjsLib)throw new Error('PDF reader failed to load.');
  try{pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js'}catch(e){}
  var buf=await file.arrayBuffer();var doc=await pdfjsLib.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise;var lines=[];
  for(var p=1;p<=doc.numPages;p++){var page=await doc.getPage(p);var tc=await page.getTextContent();var items=tc.items.filter(function(it){return it.str&&it.str.trim()}).map(function(it){return {s:it.str.trim(),x:it.transform[4],y:it.transform[5],r:it.transform[4]+(it.width||0)}});
    items.sort(function(a,b){return b.y-a.y||a.x-b.x});var cur=null;items.forEach(function(it){if(!cur||Math.abs(cur.y-it.y)>2.5){cur={y:it.y,page:p,items:[]};lines.push(cur)}cur.items.push(it)});}
  lines.forEach(function(l){l.items.sort(function(a,b){return a.x-b.x});l.text=l.items.map(function(i){return i.s}).join(' ')});return {lines:lines,pages:doc.numPages};
}
var AMT_RE=/^-?\(?\$?\d{1,3}(,\d{3})*(\.\d{2})\)?(\s?(CR|DR))?$|^-?\(?\$?\d+\.\d{2}\)?(\s?(CR|DR))?$/i;
var DATE_START=/^(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\.?,?\s+\d{2,4}|[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+\d{4})/;
function parseStatementLines(lines){
  var cols={};lines.some(function(l){var found=0;l.items.forEach(function(it){var s=it.s.toLowerCase();if(/^(debits?|withdrawals?|paid out|money out|debit amount)$/.test(s)){cols.debit=it.r;found++}else if(/^(credits?|deposits?|paid in|money in|credit amount)$/.test(s)){cols.credit=it.r;found++}else if(/^balance$/.test(s)){cols.balance=it.r;found++}});return found>=2});
  var order='mdy';lines.forEach(function(l){var m=l.text.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.]/);if(m&&+m[1]>12)order='dmy'});
  var opening=null,closing=null,rows=[],skipped=0;
  lines.forEach(function(l){var amts=l.items.filter(function(i){return AMT_RE.test(i.s)});var t=l.text;
    if(/(opening|beginning|starting|previous) balance|balance (brought )?forward|balance b\/f/i.test(t)&&amts.length){opening=parseAmount(amts[amts.length-1].s);return}
    if(/(closing|ending|new) balance|balance carried forward|balance c\/f/i.test(t)&&amts.length){closing=parseAmount(amts[amts.length-1].s);return}
    var dm=t.match(DATE_START);if(!dm){return}var date=parseDate(dm[1],order);if(!date||!amts.length){if(date)skipped++;return}
    var desc=l.items.filter(function(i){return amts.indexOf(i)<0}).map(function(i){return i.s}).join(' ').replace(dm[1],'').trim();
    var row={date:date,description:desc||'(no description)',debit:null,credit:null,balance:null};
    if(cols.debit!=null&&cols.credit!=null){amts.forEach(function(a){var best=null,bd=1e9;['debit','credit','balance'].forEach(function(k){if(cols[k]==null)return;var d=Math.abs(cols[k]-a.r);if(d<bd){bd=d;best=k}});var v=parseAmount(a.s);row[best]=best==='balance'?v:Math.abs(v)})}
    else{var vals=amts.map(function(a){return parseAmount(a.s)});if(vals.length>=2){row.balance=vals[vals.length-1];var amt=vals[vals.length-2];row._amt=amt}else row._amt=vals[0]}
    rows.push(row)});
  // resolve sign for rows without column info using running balance
  var prev=opening;rows.forEach(function(r,i){if(r._amt!=null){var a=Math.abs(r._amt);if(r._amt<0)r.debit=a;else if(prev!=null&&r.balance!=null&&prev+a===r.balance)r.credit=a;else if(prev!=null&&r.balance!=null&&prev-a===r.balance)r.debit=a;else if(/payment received|deposit|credit|refund|interest paid|client payment/i.test(r.description))r.credit=a;else r.debit=a;delete r._amt}
    if(r.balance!=null)prev=r.balance;else if(prev!=null)prev=prev-(r.debit||0)+(r.credit||0)});
  var toNum=function(v){return v==null?null:v/100};
  return {opening:toNum(opening),closing:toNum(closing),rows:rows.map(function(r){return {date:r.date,description:r.description,debit:toNum(r.debit),credit:toNum(r.credit),balance:toNum(r.balance)}}),skipped:skipped,cols:cols};
}
$('#st-file').addEventListener('change',async function(e){var f=e.target.files[0];if(!f)return;var s=$('#st-status');try{await agentLog(s,['Reading '+f.name+' in your browser (nothing is uploaded)…']);var P=await pdfLines(f);if(!P.lines.length){setStatus(s,'No text found in this PDF. It is probably a scanned image; this version can only read text-based PDFs.',true);return}
  var st=parseStatementLines(P.lines);if(!st.rows.length){setStatus(s,'Read '+P.pages+' page(s) but found no dated transaction rows. The layout may not be supported yet. Try exporting the statement as CSV from your bank, or use the sample.',true);return}
  if(st.opening==null)setStatus(s,'Found '+st.rows.length+' rows. No "opening balance" line found, so the opening balance was worked out from the first row.');
  var periodRows=st.rows.map(function(r){return r.date}).sort();st.period=fdate(periodRows[0])+' to '+fdate(periodRows[periodRows.length-1]);
  renderStatement(analyzeStatement(st));if(st.opening!=null)await agentLog(s,['Read '+P.pages+' page(s), '+st.rows.length+' rows'+(st.cols.debit!=null?' (debit/credit columns detected)':' (signs worked out from the running balance)')+'.','Balance check and leak scan done.'])}catch(err){setStatus(s,'Could not read that PDF: '+esc(err.message||err),true)}e.target.value=''});

/* ---------- INVOICES ---------- */
var invState=null;var todayIso=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);$('#inv-asof').value=todayIso;
function sampleInvoices(asof){var t=dayNum(asof);return PL_SAMPLE_INVOICES.map(function(s){var due=isoFromDay(t-s.daysLate);return {invoice:s.invoice,client:s.client,email:s.email,issue_date:isoFromDay(t-s.daysLate-30),due_date:due,amount:s.amount,paid:s.paid}})}
var invSource='sample',invUploaded=null;
function analyzeInvoices(list,asof){var t=dayNum(asof);var rows=list.map(function(x){var amt=c(x.amount)||0,paid=c(x.paid)||0,open=amt-paid,late=x.due_date?t-dayNum(x.due_date):0;var bucket=open<=0?'Paid':late<=0?'Not yet due':late<=30?'1–30 days':late<=60?'31–60 days':late<=90?'61–90 days':'90+ days';return Object.assign({},x,{amt:amt,paidC:paid,open:open,late:late,bucket:bucket})});
  var overdue=rows.filter(function(r){return r.open>0&&r.late>0});var byClient={};overdue.forEach(function(r){(byClient[r.client]=byClient[r.client]||[]).push(r)});return {rows:rows,overdue:overdue,byClient:byClient,total:overdue.reduce(function(s,r){return s+r.open},0),asof:asof}}
function tone(days){return days<=30?'friendly':days<=60?'firm':'final'}
function draft(client,list,biz,name){var maxLate=Math.max.apply(null,list.map(function(r){return r.late}));var tn=tone(maxLate),total=list.reduce(function(s,r){return s+r.open},0);var inv=list.map(function(r){return '• '+r.invoice+' — '+money(r.open)+(r.paidC?' remaining (of '+money(r.amt)+')':'')+', due '+fdate(r.due_date)+' ('+r.late+' day'+(r.late===1?'':'s')+' ago)'}).join('\n');var nums=list.map(function(r){return r.invoice}).join(', ');var subj,body;
  if(tn==='friendly'){subj='Quick reminder: '+nums;body='Hi '+client+' team,\n\nHope things are going well. Just a quick nudge that this is still open on our side:\n\n'+inv+'\n\nIf it\'s already on its way, thank you and please ignore this. If anything\'s unclear on the invoice, just reply and I\'ll sort it.\n\nThanks,\n'+name+'\n'+biz}
  else if(tn==='firm'){subj='Overdue: '+nums+' ('+money(total)+')';body='Hi '+client+' team,\n\nI\'m following up on the following, which is now more than '+(maxLate>45?'six':'four')+' weeks overdue:\n\n'+inv+'\n\nTotal outstanding: '+money(total)+'.\n\nCould you let me know by the end of this week when payment will be made? If there\'s a problem with the invoice or you need to split the payment, tell me and we can agree a plan.\n\nThanks,\n'+name+'\n'+biz}
  else{subj='Final reminder before next steps: '+money(total)+' overdue';body='Hi '+client+' team,\n\nI\'ve reached out about this before and haven\'t seen payment yet:\n\n'+inv+'\n\nTotal outstanding: '+money(total)+'. The oldest of these is '+maxLate+' days past due.\n\nPlease pay or reply with a payment date within 7 days. If I don\'t hear back I\'ll need to pause further work and move this to formal collection, which I\'d really rather avoid.\n\nRegards,\n'+name+'\n'+biz}
  return {client:client,email:list[0].email||'',tone:tn,subj:subj,body:body,total:total,maxLate:maxLate}}
function renderInvoices(){var list=invSource==='sample'?sampleInvoices($('#inv-asof').value||todayIso):invUploaded;var A=analyzeInvoices(list,$('#inv-asof').value||todayIso);invState=A;$('#inv-result').hidden=false;var biz=$('#inv-biz').value||'[Your business]',nm=$('#inv-name').value||'[Your name]';
  var oldest=A.overdue.reduce(function(m,r){return Math.max(m,r.late)},0);
  $('#inv-cards').innerHTML=card('Unpaid & overdue',money(A.total),A.overdue.length+' invoices · '+Object.keys(A.byClient).length+' clients',true)+card('Oldest overdue',oldest+' days')+card('Not yet due',money(A.rows.filter(function(r){return r.bucket==='Not yet due'}).reduce(function(s,r){return s+r.open},0)))+card('Reminder drafts',Object.keys(A.byClient).length,'nothing sent');
  var B=['1–30 days','31–60 days','61–90 days','90+ days'];var bt={};B.forEach(function(b){bt[b]={n:0,v:0}});A.overdue.forEach(function(r){bt[r.bucket].n++;bt[r.bucket].v+=r.open});
  $('#inv-buckets').innerHTML=B.map(function(b){return '<div class="bucket"><div class="k muted">'+b+' late</div><div class="v">'+money(bt[b].v)+'</div><div class="muted" style="font-size:12px">'+bt[b].n+' invoice'+(bt[b].n===1?'':'s')+'</div><div class="bar"><i style="width:'+(A.total?Math.round(bt[b].v/A.total*100):0)+'%"></i></div></div>'}).join('');
  var ds=Object.keys(A.byClient).map(function(k){return draft(k,A.byClient[k],biz,nm)}).sort(function(a,b){return b.maxLate-a.maxLate});invState.drafts=ds;
  $('#inv-drafts').innerHTML=ds.length?ds.map(function(d,i){return '<article class="draft"><header><div><div class="subj">'+esc(d.subj)+'</div><div class="to">To: '+esc(d.client)+(d.email?' &lt;'+esc(d.email)+'&gt;':'')+' · '+money(d.total)+' · oldest '+d.maxLate+' days</div></div><div class="actions"><span class="tone '+d.tone+'">'+d.tone+'</span><button class="btn btn-small btn-ghost" data-copy="'+i+'">Copy email</button></div></header><textarea aria-label="Reminder draft to '+esc(d.client)+'" id="draft-'+i+'">'+esc(d.body)+'</textarea></article>'}).join(''):'<p class="empty">Nothing overdue. Nice.</p>';
  var t=th([['Invoice'],['Client'],['Due'],['Amount',1],['Paid',1],['Open',1],['Status']])+'<tbody>';A.rows.slice().sort(function(a,b){return b.late-a.late}).forEach(function(r){t+='<tr class="'+(r.open>0&&r.late>60?'flag':'')+'"><td>'+esc(r.invoice)+'</td><td>'+esc(r.client)+'</td><td>'+fdate(r.due_date)+'</td><td class="n">'+money(r.amt)+'</td><td class="n">'+money(r.paidC)+'</td><td class="n">'+money(r.open)+'</td><td>'+(r.bucket==='Paid'?'<span class="tag">paid</span>':r.bucket==='Not yet due'?'<span class="tag">not due</span>':'<span class="tag '+(r.late>60?'dup':'fee')+'">'+esc(r.bucket)+' late</span>')+'</td></tr>'});$('#inv-table').innerHTML=t+'</tbody>';}
document.addEventListener('click',function(e){var b=e.target.closest('[data-copy]');if(!b)return;var d=invState.drafts[+b.dataset.copy];var txt='Subject: '+d.subj+'\n\n'+$('#draft-'+b.dataset.copy).value;(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){b.textContent='Copied ✓'},function(){var ta=$('#draft-'+b.dataset.copy);ta.select();document.execCommand('copy');b.textContent='Copied ✓'});setTimeout(function(){b.textContent='Copy email'},1800)});
$('#inv-sample').addEventListener('click',async function(){invSource='sample';await agentLog($('#inv-status'),['Loading 12 sample invoices…','Working out how late each one is as of '+fdate($('#inv-asof').value||todayIso)+'…','Drafting one reminder per client (friendly → firm → final). Nothing is sent.']);renderInvoices()});
['#inv-asof','#inv-biz','#inv-name'].forEach(function(s){$(s).addEventListener('change',function(){if(invState)renderInvoices()})});
function mapCsv(text,want){var rows=XLSXLite.parseCsv(text);if(rows.length<2)throw new Error('CSV has no data rows.');var hdr=rows[0].map(function(h){return h.trim().toLowerCase().replace(/[^a-z]/g,'')});var idx={};Object.keys(want).forEach(function(k){idx[k]=hdr.findIndex(function(h){return want[k].indexOf(h)>=0})});return {idx:idx,rows:rows.slice(1)}}
$('#inv-file').addEventListener('change',async function(e){var f=e.target.files[0];if(!f)return;try{var M=mapCsv(await f.text(),{invoice:['invoice','invoiceno','invoicenumber','number','inv'],client:['client','customer','name','company'],email:['email','emailaddress','contactemail'],issue_date:['issuedate','date','invoicedate','issued'],due_date:['duedate','due'],amount:['amount','total','invoiceamount','amountdue'],paid:['paid','amountpaid','payments']});if(M.idx.due_date<0||M.idx.amount<0)throw new Error('Need at least due_date and amount columns.');
  invUploaded=M.rows.map(function(r){var g=function(k){return M.idx[k]>=0?(r[M.idx[k]]||'').trim():''};return {invoice:g('invoice')||'—',client:g('client')||'Client',email:g('email'),issue_date:parseDate(g('issue_date')),due_date:parseDate(g('due_date')),amount:(parseAmount(g('amount'))||0)/100,paid:(parseAmount(g('paid'))||0)/100}}).filter(function(r){return r.due_date});invSource='upload';setStatus($('#inv-status'),'Loaded '+invUploaded.length+' invoices from '+esc(f.name)+'. Nothing left your browser.');renderInvoices()}catch(err){setStatus($('#inv-status'),'Could not read CSV: '+esc(err.message),true)}e.target.value=''});
$('#inv-template').addEventListener('click',function(){var L=sampleInvoices(todayIso);dl([['invoice','client','email','issue_date','due_date','amount','paid']].concat(L.map(function(r){return [r.invoice,r.client,r.email,r.issue_date,r.due_date,r.amount,r.paid]})),'pennyleak-invoices-template.csv')});
function invRows(){return [['Invoice','Client','Email','Due date','Days late','Amount','Paid','Open','Bucket']].concat(invState.rows.filter(function(r){return r.open>0&&r.late>0}).map(function(r){return [r.invoice,r.client,r.email,r.due_date,r.late,r.amt/100,r.paidC/100,r.open/100,r.bucket]}))}
$('#inv-csv').addEventListener('click',function(){dl(invRows(),'pennyleak-overdue.csv')});
$('#inv-xlsx').addEventListener('click',function(){dlx([{name:'Overdue',rows:invRows()},{name:'Reminder drafts',rows:[['Client','Email','Tone','Subject','Body']].concat(invState.drafts.map(function(d){return [d.client,d.email,d.tone,d.subj,d.body]}))}],'pennyleak-invoices.xlsx')});

/* ---------- RECEIPTS ---------- */
var rcState=null,rcExtra=[];
var CATS=[['Marketing & ads',/\bads?\b|advert|brochure|marketing|promo|flyer/i],['Software & subscriptions',/cloud|design|software|subscription|\bplan\b|saas|\bapp\b|storage|hosting|license/i],['Office supplies',/office|paper|toner|\bpens?\b|stationery|printer|folder/i],['Fuel & vehicle',/fuel|diesel|petrol|gasoline|parking|toll/i],['Travel',/rail|train|taxi|ride|hotel|flight|airline|airport|night/i],['Meals',/cafe|coffee|bistro|restaurant|lunch|dinner|meal/i],['Utilities',/energy|electric|water|internet|phone|utility|broadband/i]];
function categorize(r){var t=r.merchant+' '+(r.notes||'');for(var i=0;i<CATS.length;i++)if(CATS[i][1].test(t))return CATS[i][0];return r.category||'Other'}
function analyzeReceipts(list){var rows=list.map(function(r,i){return Object.assign({},r,{i:i,cents:c(r.total),cat:r.category||categorize(r),flags:[]})});
  var seen={};rows.forEach(function(r){if(r.receipt_no){var k=r.receipt_no.toUpperCase();if(seen[k]){r.flags.push({t:'dup',msg:'Same receipt number as an earlier one ('+r.receipt_no+'). Probably entered twice.',of:seen[k]});r.dup=true}else seen[k]=r}});
  for(var a=0;a<rows.length;a++)for(var b=a+1;b<rows.length;b++){var x=rows[a],y=rows[b];if(y.dup)continue;if(mkey(x.merchant)===mkey(y.merchant)&&x.cents===y.cents&&x.date===y.date){y.flags.push({t:'dup',msg:'Same merchant, amount and day as '+(x.receipt_no||'another receipt')+'. Could be a real second purchase (e.g. a return trip), worth a check.',of:x});y.dup=true;y.possible=true}}
  var VAR_CATS=/Fuel|Meals|Travel|Utilities/;var g={};rows.forEach(function(r){if(r.dup||VAR_CATS.test(r.cat))return;var k=mkey(r.merchant);(g[k]=g[k]||[]).push(r)});var repeats=[],ups=[];
  Object.keys(g).forEach(function(k){var L=g[k].slice().sort(function(a,b){return a.date<b.date?-1:1});var ms=new Set(L.map(function(r){return r.date.slice(0,7)}));if(ms.size<2)return;var amts=L.map(function(r){return r.cents}),mx=Math.max.apply(null,amts),mn=Math.min.apply(null,amts);if(mx/mn>1.3)return;repeats.push({merchant:L[L.length-1].merchant,rows:L,last:L[L.length-1].cents});for(var i=1;i<L.length;i++)if(L[i].cents>L[i-1].cents){ups.push({merchant:L[i].merchant,from:L[i-1].cents,to:L[i].cents,date:L[i].date,row:L[i]});L[i].flags.push({t:'up',msg:'Price went up from '+money(L[i-1].cents)+' to '+money(L[i].cents)+'.'});break}
    L.forEach(function(r){r.repeat=true})});
  var cats={};rows.forEach(function(r){if(r.dup&&!r.possible)return;cats[r.cat]=(cats[r.cat]||0)+r.cents});
  return {rows:rows,repeats:repeats,ups:ups,cats:cats,dups:rows.filter(function(r){return r.dup}),total:rows.filter(function(r){return !(r.dup&&!r.possible)}).reduce(function(s,r){return s+r.cents},0)}}
function renderReceipts(list){var A=analyzeReceipts(list);rcState=A;$('#rc-result').hidden=false;var sure=A.dups.filter(function(r){return !r.possible});
  $('#rc-cards').innerHTML=card('Receipts',A.rows.length,'categorized')+card('Spend (deduplicated)',money(A.total))+card('Duplicates',A.dups.length,money(A.dups.reduce(function(s,r){return s+r.cents},0))+' at risk of double-counting',true)+card('Repeat charges',A.repeats.length,A.ups.length+' with a price rise');
  var h='<h3>Flags</h3>';A.dups.forEach(function(r){h+='<div class="leak dup"><span class="amt">'+money(r.cents)+'</span><b><span class="tag dup">'+(r.possible?'Possible duplicate':'Duplicate receipt')+'</span>'+esc(r.merchant)+' · '+fdate(r.date)+'</b><p>'+esc(r.flags.filter(function(f){return f.t==='dup'})[0].msg)+'</p></div>'});
  A.ups.forEach(function(u){h+='<div class="leak up"><span class="amt">+'+money(u.to-u.from)+'</span><b><span class="tag up">Price rise</span>'+esc(u.merchant)+'</b><p>Was '+money(u.from)+', now '+money(u.to)+' since '+fdate(u.date)+'. Over a year that\'s '+money((u.to-u.from)*12)+' more if it bills monthly.</p></div>'});
  A.repeats.forEach(function(r){h+='<div class="leak"><span class="amt">'+money(r.last)+'</span><b><span class="tag">Repeats</span>'+esc(r.merchant)+'</b><p>Charged in '+r.rows.length+' different months ('+r.rows.map(function(x){return fmonth(x.date.slice(0,7))}).join(', ')+'). Is it still needed?</p></div>'});
  if(!A.dups.length&&!A.ups.length&&!A.repeats.length)h+='<p class="empty">No flags.</p>';$('#rc-flags').innerHTML=h;
  var mx=Math.max.apply(null,Object.values(A.cats).concat([1]));$('#rc-cats').innerHTML='<h3>Spend by category</h3>'+Object.keys(A.cats).sort(function(a,b){return A.cats[b]-A.cats[a]}).map(function(k){return '<div class="cat-row"><span class="lbl">'+esc(k)+'</span><span class="bar"><i style="width:'+Math.round(A.cats[k]/mx*100)+'%"></i></span><span class="amt">'+money(A.cats[k])+'</span></div>'}).join('')+'<p class="muted" style="font-size:12px">Confirmed duplicates are left out of these totals.</p>';
  var t=th([['Date'],['Merchant'],['Receipt no.'],['Category'],['Total',1],['Notes'],['Flags']])+'<tbody>';A.rows.forEach(function(r){t+='<tr class="'+(r.dup?'flag':'')+'"><td>'+fdate(r.date)+'</td><td>'+esc(r.merchant)+'</td><td>'+esc(r.receipt_no||'')+'</td><td>'+esc(r.cat)+'</td><td class="n">'+money(r.cents)+'</td><td>'+esc(r.notes||'')+'</td><td>'+(r.dup?'<span class="tag dup">'+(r.possible?'possible dup':'duplicate')+'</span>':'')+(r.flags.some(function(f){return f.t==='up'})?'<span class="tag up">price rise</span>':'')+(r.repeat?'<span class="tag">repeats</span>':'')+'</td></tr>'});$('#rc-table').innerHTML=t+'</tbody>'}
function rcRows(){return [['Date','Merchant','Receipt no','Category','Total','Notes','Flags']].concat(rcState.rows.map(function(r){return [r.date,r.merchant,r.receipt_no||'',r.cat,r.cents/100,r.notes||'',r.flags.map(function(f){return f.msg}).join(' | ')]}))}
$('#rc-csv').addEventListener('click',function(){dl(rcRows(),'pennyleak-receipts.csv')});
$('#rc-xlsx').addEventListener('click',function(){var cats=[['Category','Total']].concat(Object.keys(rcState.cats).map(function(k){return [k,rcState.cats[k]/100]}));dlx([{name:'Expenses',rows:rcRows()},{name:'By category',rows:cats}],'pennyleak-receipts.xlsx')});
var rcBase=null;
$('#rc-sample').addEventListener('click',async function(){rcBase=PL_SAMPLE_RECEIPTS.slice();rcExtra=[];await agentLog($('#rc-status'),['Reading 21 sample receipts…','Sorting into expense categories…','Comparing receipt numbers, merchants, amounts and dates for duplicates and price rises…']);renderReceipts(rcBase)});
$('#rc-file').addEventListener('change',async function(e){var f=e.target.files[0];if(!f)return;try{var M=mapCsv(await f.text(),{date:['date','receiptdate','purchasedate'],merchant:['merchant','vendor','store','supplier','payee'],total:['total','amount','totalamount'],receipt_no:['receiptno','receipt','receiptnumber','ref','reference','number'],notes:['notes','description','items','memo'],category:['category']});if(M.idx.date<0||M.idx.total<0||M.idx.merchant<0)throw new Error('Need date, merchant and total columns.');
  rcBase=M.rows.map(function(r){var g=function(k){return M.idx[k]>=0?(r[M.idx[k]]||'').trim():''};return {date:parseDate(g('date')),merchant:g('merchant'),total:(parseAmount(g('total'))||0)/100,receipt_no:g('receipt_no'),notes:g('notes'),category:g('category')||undefined}}).filter(function(r){return r.date&&r.merchant});setStatus($('#rc-status'),'Loaded '+rcBase.length+' receipts from '+esc(f.name)+'.');renderReceipts(rcBase.concat(rcExtra))}catch(err){setStatus($('#rc-status'),'Could not read CSV: '+esc(err.message),true)}e.target.value=''});
$('#rc-pdf').addEventListener('change',async function(e){var files=Array.prototype.slice.call(e.target.files);var s=$('#rc-status'),ok=0,bad=[];for(var i=0;i<files.length;i++){try{var P=await pdfLines(files[i]);var txt=P.lines.map(function(l){return l.text});if(!txt.length)throw new Error('no text (scanned?)');var full=txt.join('\n');var date=null;txt.some(function(l){var m=l.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})/);if(m){date=parseDate(m[1]);return !!date}return false});
  var tot=null;txt.forEach(function(l){if(/\btotal\b/i.test(l)&&!/sub\s?-?total/i.test(l)){var m=l.match(/(\d{1,3}(,\d{3})*\.\d{2}|\d+\.\d{2})(?!.*\d)/);if(m)tot=parseAmount(m[1])}});if(tot==null){var all=full.match(/\d+\.\d{2}/g)||[];tot=Math.max.apply(null,all.map(parseAmount).concat([0]))}
  var rn=(full.match(/(?:receipt|invoice|order|ref)\s*(?:no\.?|#|number)?\s*[:#]?\s*([A-Z]{0,4}-?\d[\w-]*)/i)||[])[1]||'';var merch=txt[0].replace(/\(sample\)/i,'').trim();
  rcExtra.push({date:date||todayIso,merchant:merch,total:tot/100,receipt_no:rn,notes:'From PDF: '+files[i].name+(date?'':' (date not found, used today)')});ok++}catch(err){bad.push(files[i].name+': '+(err.message||err))}}
  if(!rcBase)rcBase=[];renderReceipts(rcBase.concat(rcExtra));setStatus(s,'Added '+ok+' receipt PDF'+(ok===1?'':'s')+'.'+(bad.length?' Skipped: '+esc(bad.join('; ')):''),!!bad.length&&!ok);e.target.value=''});

window.Pennyleak={analyzeStatement:analyzeStatement,parseStatementLines:parseStatementLines,pdfLines:pdfLines};
})();
