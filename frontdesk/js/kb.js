/* Saved business knowledge. The agent may only answer from these fields. Fictional businesses. */
window.FD_KB={
plumbing:{
 id:'plumbing',name:'Copperline Plumbing & Heating',short:'Copperline',kind:'plumber',city:'Riverton',
 tagline:'Fast, tidy plumbing for Riverton homes since 2009.',
 phone:'(555) 014-2290',
 hours:'Monday to Friday 7:30am–6pm, Saturday 8am–2pm, closed Sunday. Emergency call-outs 24/7.',
 hoursDays:{mon:1,tue:1,wed:1,thu:1,fri:1,sat:1,sun:0},
 area:['Riverton','Millbrook','Eastgate','Oak Hollow','Pine Ridge'],zips:['55101','55102','55104','55107','55110'],
 services:[
  {id:'leak',name:'Leak repair',price:'from $129',desc:'Find and fix leaks under sinks, behind toilets, and on exposed pipes.',kw:['leak','leaking','drip','dripping','water under','wet floor','pipe','damp']},
  {id:'drain',name:'Blocked drain',price:'from $149',desc:'Clear blocked sinks, showers, toilets and outside drains, with a camera check if needed.',kw:['blocked','clog','clogged','drain','backing up','slow drain','won\'t drain','overflowing']},
  {id:'heater',name:'Water heater repair',price:'$179 diagnostic, parts quoted on site',desc:'Repair tank and tankless water heaters. Replacement from $1,450 installed.',kw:['water heater','hot water','no hot water','boiler','tankless','heater','cold shower']},
  {id:'toilet',name:'Toilet repair',price:'from $110',desc:'Running, leaking, loose or wobbly toilets fixed.',kw:['toilet','running toilet','flush','cistern']},
  {id:'faucet',name:'Faucet install',price:'$95 labour plus parts',desc:'Install or replace kitchen and bathroom faucets.',kw:['faucet','tap','mixer','install a faucet','new faucet']},
  {id:'burst',name:'Emergency burst pipe',price:'$195 after-hours call-out plus repair',desc:'24/7 response for burst pipes and flooding.',kw:['burst','flooding','flood','gushing','spraying','water everywhere','emergency']}
 ],
 policies:[
  {id:'callout',topic:'Call-out fee',kw:['call out','call-out','callout','visit fee','come out','trip fee','charge to come'],a:'There\'s a $79 call-out fee during business hours, and it\'s waived if you go ahead with the repair.'},
  {id:'estimate',topic:'Free estimates',kw:['estimate','quote','free quote'],a:'Estimates are free for jobs over $500. Smaller jobs are priced on site before any work starts.'},
  {id:'payment',topic:'Payment',kw:['pay','payment','card','cash','cheque','check','financing'],a:'We take card and bank transfer. We don\'t take cheques. Payment is due when the job is done.'},
  {id:'warranty',topic:'Warranty',kw:['warranty','guarantee','guaranteed'],a:'All labour comes with a 12-month warranty. Parts carry the manufacturer\'s warranty.'},
  {id:'license',topic:'Licensed & insured',kw:['licensed','license','insured','insurance','certified'],a:'Copperline is licensed and insured. The license number is shown on every invoice.'},
  {id:'cancel',topic:'Cancellations',kw:['cancel','reschedule','change my booking'],a:'Please give at least 2 hours\' notice to cancel or move a visit. There\'s no fee if you do.'},
  {id:'arrival',topic:'Arrival window',kw:['arrive','arrival','what time','how soon','how fast','how quickly'],a:'We give a 2-hour arrival window and text when the plumber is on the way. Emergencies get the next free plumber.'},
  {id:'gas',topic:'Gas smell (safety)',kw:['gas smell','smell gas','smells like gas','gas leak'],a:'If you smell gas, leave the building now and call your gas company\'s emergency line from outside. Copperline doesn\'t do gas line work.'}
 ],
 emergencyTip:'While you wait: if water is spreading and you can do it safely, turn off the main stop valve (usually under the kitchen sink or where the water pipe enters the house).',
 urgentKw:['burst','flood','flooding','gushing','spraying','water everywhere','sewage','no water','emergency','ceiling is dripping'],
 script:['Hi, water is leaking under my kitchen sink','Today if possible, it\'s dripping into the cabinet','Do you charge to come out?','I\'m in Millbrook','Do you install solar panels too?','Maria Lopez, 555-0134'],
 chips:['Water is leaking under my kitchen sink','How much for a blocked drain?','Are you open Saturday?','Do you install solar panels?','Emergency, a pipe just burst!']
},
salon:{
 id:'salon',name:'Fern & Fade Salon',short:'Fern & Fade',kind:'hair salon',city:'Riverton',
 tagline:'Cuts, colour and fades in central Riverton.',
 phone:'(555) 014-7781',
 hours:'Tuesday to Friday 9am–7pm, Saturday 9am–5pm, closed Sunday and Monday.',
 hoursDays:{mon:0,tue:1,wed:1,thu:1,fri:1,sat:1,sun:0},
 area:['Riverton','Millbrook','Eastgate'],zips:['55101','55102','55104'],
 services:[
  {id:'wcut',name:'Cut & style',price:'$55',desc:'Wash, cut and blow-dry, about 45 minutes.',kw:['haircut','cut','trim','cut and style','hair cut','layers']},
  {id:'fade',name:'Men\'s cut / skin fade',price:'$32',desc:'Clipper or scissor cut, skin fade, line-up. About 30 minutes.',kw:['fade','skin fade','mens cut','men\'s cut','barber','beard','line up','buzz']},
  {id:'colour',name:'Colour',price:'from $95',desc:'All-over colour or roots. Patch test needed 48 hours before.',kw:['colour','color','dye','roots','grey','gray','highlights']},
  {id:'balayage',name:'Balayage',price:'from $160',desc:'Hand-painted lightening, around 3 hours.',kw:['balayage','ombre','lighten','blonde']},
  {id:'blowdry',name:'Blow-dry',price:'$38',desc:'Wash and blow-dry styling.',kw:['blow dry','blow-dry','blowout','blow out','styling','wedding','event','prom']},
  {id:'kids',name:'Kids\' cut (under 12)',price:'$22',desc:'Quick cuts for under-12s.',kw:['kid','kids','child','son','daughter','children']}
 ],
 policies:[
  {id:'deposit',topic:'Deposits',kw:['deposit','pay upfront','prepay'],a:'Colour and balayage bookings need a 20% deposit. Cuts don\'t.'},
  {id:'cancel',topic:'Cancellations',kw:['cancel','reschedule','late','no show','no-show'],a:'Please give 24 hours\' notice to cancel or move. Late cancellations lose the deposit.'},
  {id:'patch',topic:'Patch test',kw:['patch test','allergy','allergic','sensitive scalp'],a:'Anyone new to colour with us needs a quick patch test at least 48 hours before the appointment.'},
  {id:'walkin',topic:'Walk-ins',kw:['walk in','walk-in','walkin','without appointment','drop in'],a:'Walk-ins are welcome Tuesday to Friday when a chair is free. Saturdays are booking only.'},
  {id:'parking',topic:'Parking',kw:['park','parking'],a:'There\'s free 2-hour street parking on Elm Row, right outside.'},
  {id:'payment',topic:'Payment',kw:['pay','payment','card','cash'],a:'Card and cash are both fine. Tips can go on the card.'}
 ],
 urgentKw:[],
 script:['Hi, can I get a skin fade this week?','Thursday after 5pm if you have it','Do you take walk-ins?','Do you do eyelash extensions?','Jay, jay@fernvisitor.example'],
 chips:['I need a skin fade this week','How much is balayage?','Do you take walk-ins?','Do you do eyelash extensions?','Can I get a blow-dry today for a wedding?']
}};
