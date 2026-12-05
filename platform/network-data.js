/* Agent network: who hands work to whom, and 10 end-to-end chains on example records.
   In each step {sig} becomes the profile signature and {co} the company name when the run is shown. */
window.PF_NET = {
  edges: [
    ['frontdesk','quote','Job scope from a qualified lead'],['frontdesk','proposal','Qualified lead card'],['quote','proposal','Chosen supplier price and extras'],['proposal','clause','Contract terms to check'],
    ['clause','collect','Payment terms and due dates'],['clause','docket','Dates to put on the calendar'],['collect','pennyleak','Payments to reconcile'],['pennyleak','collect','Unpaid invoices found'],
    ['relay','dispatch','“Where is my order?” with tracking'],['dispatch','returns','Customer asks for a refund'],['returns','stock','Returned items to restock'],['stock','vendor','New supplier for a reorder'],
    ['relay','triage','Bug report from a chat'],['triage','relay','Known-issue answer'],['relay','brief','Ticket status for the client brief'],['brief','follow','Actions with owners and dates'],
    ['brief','relay','Action items as Jira drafts'],['follow','proposal','Warm lead ready for a proposal'],['screen','onboard','Hired candidate'],['onboard','payslip','New starter pay details'],
    ['renew','clause','Contract up for renewal'],['docket','evidence','Evidence due'],['evidence','assure','Controls evidence'],['upkeep','quote','Contractor quotes'],['upkeep','relay','Arrival time for the tenant'],
    ['quote','match','Accepted quote as a PO'],['match','pennyleak','Approved invoices'],['claim','pennyleak','Approved expenses'],['warranty','returns','Not covered, handle as a return'],
    ['reply','triage','Review that mentions a bug'],['pulse','follow','At-risk account outreach'],['watch','cited','Competitor is being cited'],['cited','frontdesk','New FAQ answers'],
    ['recall','relay','Reminder replies'],['handover','upkeep','Equipment fault in the shift log'],['tender','proposal','Reusable answers'],['grant','docket','Report deadlines'],
    ['vendor','match','Verified supplier bank details'],['adjust','evidence','Claim photos and proof'],['policy','relay','Policy answer for a staff chat'],['listing','cited','Clearer product facts'],
    ['payslip','pennyleak','Payroll totals'],['relay','follow','Promises with due dates'],['triage','reply','Public reply for a known issue'],['match','brief','Month-end exceptions'],['pennyleak','brief','Month-end numbers']
  ],
  chains: [
    { id: 'lead-to-cash', name: 'New lead to paid invoice', line: 'A website visitor becomes a signed, invoiced and reconciled client.', saves: '2.5 h per new client',
      steps: [
        { a: 'frontdesk', got: 'Website chat from Marta Ruiz, Hearth & Co (40 bakeries)', did: ['Answered from saved company info only', 'Asked budget, sites and timing', 'Scored the lead: fit 86/100'], draft: 'Lead card: Hearth & Co, 40 stores, wants kiosks in 6 pilot stores before March. Budget “around £20k”. Decision maker: Marta Ruiz (Ops). Next: quote for 6 kiosks + install.', to: 'quote' },
        { a: 'quote', got: 'Lead card: 6 kiosks + install', did: ['Normalised 3 hardware supplier quotes to the same scope', 'Found £640 of delivery extras in the cheapest quote', 'Recommended Supplier B'], draft: 'Use Supplier B: £9,960 for 6 kiosk units incl. delivery and 2-year warranty. Supplier A looks cheaper (£9,480) but adds £640 delivery and only 12 months warranty.', to: 'proposal' },
        { a: 'proposal', got: 'Supplier B price + lead card', did: ['Priced from your company rates', 'Reused your bakery case study', 'Kept to one page'], draft: 'Proposal for Hearth & Co: 6-store kiosk pilot.\nHardware and setup: 6 × £2,400 = £14,400. Software £49 per kiosk per month. Install in 2 weeks from sign-off.\nResult elsewhere: queue time down 31% at 9 bakery kiosks.\n{signoff}\n{sig}', to: 'clause', usesProfile: ['Company rates', 'Sign-off', 'Signature'] },
        { a: 'clause', got: 'Hearth & Co’s purchase terms (returned with comments)', did: ['Compared their terms with your playbook', 'Flagged net-90 payment and uncapped liability'], draft: 'Two changes before signing: payment terms net 90 → ask for net 30 (your standard); liability “unlimited” → cap at 12 months of fees. Everything else matches the playbook.', to: 'collect' },
        { a: 'collect', got: 'Signed at net 30 · first invoice £7,200 due 15 Jan', did: ['Set the chase plan: friendly at day 1, firm at day 10', 'Added a payment-plan option for day 20'], draft: 'Day-1 reminder (only if unpaid): Hi Marta, a quick reminder that invoice LRK-INV-2101 for £7,200 was due yesterday. The pay link is on the invoice. {signoff} {sig}', to: 'pennyleak', usesProfile: ['Sign-off', 'Signature'] },
        { a: 'pennyleak', got: 'Bank feed + invoice LRK-INV-2101', did: ['Matched £7,200 on 14 Jan by amount and reference', 'Closed the chase plan'], draft: 'Reconciled: LRK-INV-2101 paid in full on 14 Jan (ref HEARTH 2101). The day-1 reminder is cancelled. No action needed.', to: null }
      ] },
    { id: 'order-rescue', name: 'Where is my order?', line: 'A customer chat becomes tracking, a carrier claim, a fair refund and a restock.', saves: '35 min per delayed order',
      steps: [
        { a: 'relay', got: 'SMS from Ben Carter: “where is my order #1048?” (card number hidden)', did: ['Matched order #1048 in Shopify', 'Read carrier tracking: missed connection Sat', 'Hid the card number he sent'], draft: 'Hi Ben, sorry, your order #1048 missed a connection at the Northfield depot on Saturday. The carrier now expects to deliver it by 6 PM on Tue 8 Dec. Tracking: PL 7731 9902 41. Please don’t send card details by text; we never need them. {sig}', to: 'dispatch', usesProfile: ['Signature'] },
        { a: 'dispatch', got: 'Order #1048 · delayed 3 days', did: ['Checked the carrier’s late-delivery terms', 'Drafted the carrier claim'], draft: 'Carrier claim (ParcelLine): shipment PL 7731 9902 41 delivered late against a 2-day service. Requesting a refund of the £14.90 delivery charge under section 6.2.', to: 'returns' },
        { a: 'returns', got: 'Ben replies: “I need it Monday, otherwise cancel”', did: ['Checked your policy: refund allowed before delivery for late orders', 'Order value £318, eligible'], draft: 'Decision: if Ben still wants to cancel after the new date, refund £318 to the original card once the parcel is returned to us. Suggest a £15 credit if he keeps it.', to: 'stock' },
        { a: 'stock', got: 'Possible return: kiosk stand (white) ×1', did: ['On hand: 3 · reorder point: 4', 'Next PO already due Friday'], draft: 'No new order needed. If the stand comes back, stock returns to 4; add 2 to Friday’s PO to stay above the reorder point.', to: null }
      ] },
    { id: 'update-loop', name: 'Client asks for an update', line: 'A vague “any news?” becomes a cited status reply, a client brief and a follow-up date.', saves: '40 min per update request',
      steps: [
        { a: 'relay', got: 'WhatsApp from Sara Malik: “any news on the checkout bug?”', did: ['Matched LRK-142 (confidence 0.86): summary, labels and customer field', 'Read PR #318 and the last comment', 'Estimated release Wed 9 Dec from remaining sub-tasks'], draft: 'Morning Sara. The saved-card bug (LRK-142) is fixed in testing. QA runs today; if it passes we release to your kiosks on Wednesday 9 Dec, before the weekend sale. I’ll confirm Wednesday by noon. {sig}', to: 'triage', usesProfile: ['Signature', 'Tone'] },
        { a: 'triage', got: 'Second report from Maple & Co (Intercom) on the same bug', did: ['Linked it to LRK-142 instead of a new ticket', 'Raised impact: 2 customers'], draft: 'Comment for LRK-142: Second customer affected (Maple & Co, 2 failed payments Sun). Linked Intercom conversation. Please keep priority Highest.', to: 'brief' },
        { a: 'brief', got: 'LRK-142, NGX-139 and Sprint 24 status', did: ['Separated done, in progress and blocked', 'Gave each open item an owner and a date'], draft: 'Client brief, Mon 7 Dec: Checkout fix in QA (Priya, release Wed). Printer fix in beta (Tomás, field test Tue). Northgate export blocked on partner rate limit (Jonas, request sent Mon).', to: 'follow' },
        { a: 'follow', got: 'Promise to Sara: confirm Wednesday by noon', did: ['Set a reminder for Wed 11:00', 'Pre-drafted the confirmation'], draft: 'Wed 11:00 reminder → draft: Hi Sara, quick confirmation: the checkout fix is live on your kiosks. {sig}', to: null, usesProfile: ['Signature'] }
      ] },
    { id: 'meeting-to-tickets', name: 'Meeting to tickets', line: 'A 45-minute call becomes notes, Jira drafts, a work log and the follow-up.', saves: '30 min per meeting',
      steps: [
        { a: 'brief', got: 'Transcript: Northgate export check-in (45 min)', did: ['Found 3 decisions and 3 actions', 'Matched actions to NGX-139 and NGX-150'], draft: 'Decisions: batch at 500 rows; request partner limit raise; tell Omar before Thursday if it slips.\nActions: Jonas requests the limit (Mon). Jonas adds batching (Tue). Alex sends the timeline (Tue).', to: 'relay' },
        { a: 'relay', got: '3 actions + meeting length', did: ['Drafted a Jira comment on NGX-139', 'Drafted a 45 min work log for Alex', 'Assigned NGX-150 to Jonas'], draft: 'Jira drafts: comment on NGX-139 with the decisions · work log 45m “Northgate export check-in” · assign NGX-150 to Jonas Weber.', to: 'follow' },
        { a: 'follow', got: 'Alex’s promise: timeline to Omar by Tuesday', did: ['Pre-drafted the timeline email for Tue 9:00'], draft: 'Hi Omar, timeline for the client export: rate-limit raise requested Mon; batching in place Tue; full export ready Fri 11 Dec at the latest. I’ll tell you Wednesday if anything moves. {signoff} {sig}', to: null, usesProfile: ['Sign-off', 'Signature'] }
      ] },
    { id: 'hire', name: 'Applicant to first payslip', line: 'A shortlist becomes a fair interview plan, onboarding and a checked first payroll.', saves: '3 h per hire',
      steps: [
        { a: 'screen', got: '42 applications for Field technician', did: ['Scored on job criteria only (licence, kiosk repair, on-call)', 'Shortlisted 5, with reasons'], draft: 'Shortlist: 5 candidates. Top: R. Okafor (meets all 6 criteria, 4 years kiosk repair). Interview questions focus on fault-finding and customer handling.', to: 'onboard' },
        { a: 'onboard', got: 'Offer accepted: R. Okafor, start 4 Jan', did: ['Built the first-week plan', 'Listed equipment and access'], draft: 'Week 1: Mon safety + van check; Tue shadow Sam on 3 jobs; Wed printer training; Thu solo job with review; Fri retro. Order: van kit, field app login.', to: 'payslip' },
        { a: 'payslip', got: 'January payroll run', did: ['Prorated from 4 Jan', 'Checked against the offer letter'], draft: 'New starter pay is correct: £2,615.38 for 4–31 Jan (prorated from £34,000). No unexplained changes this month.', to: null }
      ] },
    { id: 'contract-renewal', name: 'Contract renewal', line: 'A notice window is caught in time, reviewed and put on the calendar.', saves: '1 h per contract',
      steps: [
        { a: 'renew', got: '12 contracts and subscriptions', did: ['Found 1 notice window closing in 9 days', 'Found 3 unused seats'], draft: 'Act by 16 Dec: card terminal lease auto-renews 15 Mar with 90 days notice. 3 of 10 seats unused (£54/month).', to: 'clause' },
        { a: 'clause', got: 'Terminal lease (11 pages)', did: ['Extracted price-rise and exit clauses'], draft: 'The lease allows a 7% price rise on renewal (§4.3). Exit needs written notice to the address in §14. Suggest asking for a 12-month price freeze.', to: 'docket' },
        { a: 'docket', got: 'Dates from the lease', did: ['Added the notice deadline and a reminder'], draft: 'Calendar: 9 Dec reminder; 16 Dec notice deadline (terminal lease). Owner: Nora Quinn.', to: null }
      ] },
    { id: 'repair', name: 'Repair request to arrival time', line: 'A fault report becomes a routed job, a fair quote and a live ETA for the customer.', saves: '25 min per job',
      steps: [
        { a: 'upkeep', got: 'Bloom Bakery Elm St: “kiosk screen frozen, can’t take orders”', did: ['Urgency: high (store opens 9:00)', 'Matched technician by skill and distance: Sam Reyes'], draft: 'Work order: Elm St kiosk frozen. Priority high. Technician: Sam Reyes (kiosk repair, 2.1 km away). Bring spare touch controller.', to: 'quote' },
        { a: 'quote', got: 'Part needed: touch controller', did: ['Compared 2 suppliers'], draft: 'Use the in-van spare (no cost to the client, under warranty). Reorder from Supplier B: £86, next-day.', to: 'relay' },
        { a: 'relay', got: 'Nadia (SMS): “what time will he be here?”', did: ['Routed Sam’s shared location to Elm St', 'Traffic on Market Row adds 4 min'], draft: 'Hi Nadia, Sam is on his way and should arrive at about 8:57, before you open. He has the part with him. {sig}', to: null, usesProfile: ['Signature'] }
      ] },
    { id: 'month-end', name: 'Month-end close', line: 'Invoices, expenses and the bank feed reconciled, with one brief for the owner.', saves: '4 h per month',
      steps: [
        { a: 'match', got: '64 supplier invoices', did: ['3-way matched 61', 'Held 3: 1 duplicate, 2 price differences'], draft: 'Hold 3 invoices: INV-9921 is a duplicate of INV-9917 (£1,240). Two invoices are 6% above PO price.', to: 'pennyleak' },
        { a: 'claim', got: '38 expense claims', did: ['Checked against policy'], draft: '2 claims need a receipt; 1 hotel over the £140 cap by £36.', to: 'pennyleak' },
        { a: 'pennyleak', got: 'Bank feed + approved invoices and expenses', did: ['Balance proof: opening + in − out = closing', 'Found £96/month in duplicate subscriptions'], draft: 'Books balance to £0.00 difference. Leaks: two design-tool subscriptions for the same seat (£48 × 2).', to: 'brief' },
        { a: 'brief', got: 'Close results', did: ['Wrote the owner’s one-page brief'], draft: 'November close: done, balanced. Decisions for you: approve 2 held invoices after supplier credit; cancel duplicate subscription (£96/month).', to: null }
      ] },
    { id: 'support-escalation', name: 'Unanswered community question', line: 'A Discord question nobody answered becomes a known-issue reply and a public fix note.', saves: '20 min per thread',
      steps: [
        { a: 'relay', got: 'Discord #help: printer stops after 2.3 (23 h, 👀×3, no reply)', did: ['Flagged: unanswered for 23 h, 3 people affected', 'Owner by skill: Tomás Ruiz (printer)'], draft: 'Internal ping to Tomás: Discord #help has 3 kiosk owners hitting LRK-153. Can I post the Keep-awake workaround and say 2.3.1 fixes it?', to: 'triage' },
        { a: 'triage', got: 'Thread + LRK-153', did: ['Duplicate of LRK-153, not a new bug', 'Added the 2 stores to the ticket'], draft: 'Comment for LRK-153: 2 more stores affected (from Discord #help). Workaround confirmed by users.', to: 'reply' },
        { a: 'reply', got: 'Known issue + workaround', did: ['Wrote the public reply in your tone'], draft: 'Thanks for flagging this, and sorry for the slow reply. It’s a known issue in 2.3: the printer goes to sleep. Quick fix: Settings → Printer → Keep awake → On. Version 2.3.1, rolling out this week, fixes it for good. {sig}', to: null, usesProfile: ['Signature', 'Tone'] }
      ] },
    { id: 'job-hunt', name: 'Opening to interview prep', line: 'A matched opening becomes a tailored application, a timely follow-up and interview notes.', saves: '50 min per application',
      steps: [
        { a: 'relay', got: 'LinkedIn: Kiosk rollout consultant (2 days/week)', did: ['Match 91: kiosk rollouts, client workshops, payments', 'Fits your availability from January'], draft: 'Hi, I lead kiosk and ordering-app rollouts at {co} and have shipped kiosks to bakery chains. I’m available 2 days a week from January. Happy to share how we cut queue times 31% across 9 stores. {sig}', to: 'follow', usesProfile: ['Headline', 'Availability', 'Signature'] },
        { a: 'follow', got: 'Application sent by you on LinkedIn', did: ['Set a polite follow-up for day 6'], draft: 'Day 6 follow-up: Hi, just checking you received my note about the rollout role. I can do a 20-minute call Thursday or Friday afternoon. {sig}', to: 'brief', usesProfile: ['Signature', 'Availability'] },
        { a: 'brief', got: 'Interview booked', did: ['Pulled the 3 most relevant projects from your profile'], draft: 'Interview prep: 1) 9-store bakery rollout (queue −31%). 2) Saved-card payment fix under deadline. 3) Field team scheduling. Ask them: how many stores in phase 1, and who owns in-store training?', to: null }
      ] }
  ]
};
