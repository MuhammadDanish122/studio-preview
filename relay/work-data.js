/* Example work records Relay reads. All fictional. Example "now": Monday 7 Dec 2026, 8:40 AM. */
window.RELAY_WORK = {
  now: { label: 'Monday 7 Dec', iso: '2026-12-07T08:40', dayIndex: 0 },
  me: { name: 'Alex Morgan', initials: 'AM', role: 'Delivery lead', org: 'Larkfield Studio' },
  team: {
    'Priya Shah':  { role: 'Payments engineer', owns: ['payments', 'checkout'], capacity: 6 },
    'Jonas Weber': { role: 'Backend engineer',  owns: ['export', 'api', 'reporting'], capacity: 6 },
    'Mei Lin':     { role: 'QA',                owns: ['qa'], capacity: 6 },
    'Tomás Ruiz':  { role: 'Kiosk firmware',    owns: ['printer', 'kiosk', 'firmware'], capacity: 5 },
    'Sam Reyes':   { role: 'Field technician',  owns: ['install', 'onsite'], capacity: 7 },
    'Ana Costa':   { role: 'Mobile engineer',   owns: ['auth', 'android', 'staff-app'], capacity: 6 }
  },
  /* customer org -> Jira project + customer field, used for "sender's project" matching */
  orgs: {
    'Bloom Bakery': { project: 'LRK', customer: 'Bloom Bakery' },
    'Bloom Bakery · Elm St': { project: 'LRK', customer: 'Bloom Bakery' },
    'Northgate Logistics': { project: 'NGX', customer: 'Northgate Logistics' },
    'Crescent Clinic': { project: 'LRK', customer: 'Crescent Clinic' },
    'Maple & Co': { project: 'LRK', customer: 'Maple & Co' },
    'Kiosk customer': { project: 'LRK' }
  },
  sprint: { name: 'Sprint 24', start: 'Mon 30 Nov', end: 'Thu 10 Dec', workingDaysLeft: 4 },
  /* finished sprints: planned vs finished hours and what rolled over (example data) */
  sprintHistory: [
    { name: 'Sprint 21', end: 'Thu 29 Oct', committedH: 62, doneH: 48, rolled: ['LRK-120', 'NGX-131'] },
    { name: 'Sprint 22', end: 'Thu 12 Nov', committedH: 58, doneH: 41, rolled: ['NGX-131', 'LRK-128', 'LRK-140'] },
    { name: 'Sprint 23', end: 'Thu 26 Nov', committedH: 55, doneH: 44, rolled: ['LRK-128', 'LRK-147'] }
  ],
  /* new tickets from the helpdesk and forms, not triaged yet (example data) */
  incoming: [
    { key: 'LRK-161', summary: 'Card payment declined at kiosk for returning customers with a saved card since Tuesday', reporter: 'Zendesk support', labels: ['kiosk', 'payments'], customers: ['Copper Kettle'], created: 'Mon 7 Dec 8:10 AM' },
    { key: 'NGX-152', summary: 'Client list CSV export times out for large accounts', reporter: 'Omar Siddiqui', labels: ['export', 'csv'], customers: ['Northgate Logistics'], created: 'Mon 7 Dec 9:02 AM' },
    { key: 'LRK-162', summary: 'Receipt shows wrong VAT line on split bills', reporter: 'Zendesk support', labels: ['receipts', 'vat'], customers: ['Bloom Bakery'], created: 'Mon 7 Dec 9:40 AM' }
  ],
  /* code reviews done in the last 30 days, per person and repo (example data) */
  reviewHistory: { 'kiosk-app': { 'Tomás Ruiz': 6, 'Mei Lin': 3, 'Ana Costa': 2 }, 'kiosk-firmware': { 'Priya Shah': 2 }, 'northgate-portal': { 'Priya Shah': 4, 'Ana Costa': 1 } },
  jira: [
    { key: 'LRK-142', type: 'Bug', summary: 'Saved-card payments fail at kiosk checkout after token vault migration', status: 'In progress', priority: 'Highest',
      assignee: 'Priya Shah', reporter: 'Alex Morgan', project: 'LRK', labels: ['checkout', 'payments', 'saved-card'], customers: ['Bloom Bakery', 'Maple & Co'],
      sprint: 'Sprint 24', idleDays: 0, updated: 'Today 8:30 AM',
      subtasks: [ ['Reproduce with saved cards', 1, 2], ['Find token mismatch', 1, 3], ['Fetch fresh token on retry (PR #318)', 1, 4], ['QA saved-card suite', 0, 3], ['Release 2.3.2 to kiosks', 0, 2] ],
      comments: [ ['Priya Shah', 'Fri 6:40 PM', 'Root cause: kiosk sent the old card token after the vault migration. Fix in PR #318, waiting on QA.'], ['Mei Lin', 'Today 8:31 AM', 'Running the saved-card suite this afternoon.'] ],
      links: { prs: ['#318'], docs: [], blockedBy: [] } },
    { key: 'LRK-128', type: 'Bug', summary: 'Apple Pay button missing on web checkout in Safari 17', status: 'To do', priority: 'Medium',
      assignee: 'Priya Shah', reporter: 'Mei Lin', project: 'LRK', labels: ['checkout', 'web'], customers: [], sprint: 'Backlog', idleDays: 12, updated: '25 Nov',
      subtasks: [ ['Check Safari payment request support', 0, 2], ['Fix button render', 0, 3] ],
      comments: [ ['Mei Lin', '25 Nov', 'Only on web, kiosk not affected.'] ], links: { prs: [], docs: [], blockedBy: [] } },
    { key: 'NGX-139', type: 'Story', summary: 'Client list export to CSV for account managers', status: 'Blocked', priority: 'High',
      assignee: 'Jonas Weber', reporter: 'Omar Siddiqui', project: 'NGX', labels: ['export', 'csv', 'reporting'], customers: ['Northgate Logistics'],
      sprint: 'Sprint 24', idleDays: 4, updated: 'Thu 3 Dec',
      subtasks: [ ['CSV format agreed with Northgate', 1, 2], ['Export endpoint', 1, 6], ['Bulk export over 10k rows', 0, 6], ['Download button in portal', 0, 3], ['QA with Northgate sample data', 0, 3] ],
      comments: [ ['Jonas Weber', 'Thu 3 Dec', 'Bulk export hits the partner API rate limit at ~2k rows. Blocked on NGX-150.'] ],
      links: { prs: ['#309'], docs: ['Export format v2'], blockedBy: ['NGX-150'] } },
    { key: 'NGX-150', type: 'Task', summary: 'Raise partner API rate limit for bulk export', status: 'To do', priority: 'High',
      assignee: null, reporter: 'Jonas Weber', project: 'NGX', labels: ['api', 'export'], customers: ['Northgate Logistics'], sprint: 'Sprint 24', idleDays: 4, updated: 'Thu 3 Dec',
      subtasks: [ ['Request higher limit from partner', 0, 1], ['Batch requests at 500 rows', 0, 4] ],
      comments: [ ['Jonas Weber', 'Thu 3 Dec', 'Partner support says a limit raise takes 2 to 3 working days once requested.'] ], links: { prs: [], docs: [], blockedBy: [] } },
    { key: 'LRK-153', type: 'Bug', summary: 'Receipt printer goes offline after first order since kiosk 2.3', status: 'In progress', priority: 'High',
      assignee: 'Tomás Ruiz', reporter: 'Sam Reyes', project: 'LRK', labels: ['printer', 'kiosk', 'firmware'], customers: ['Bloom Bakery'], sprint: 'Sprint 24', idleDays: 1, updated: 'Sun 5:20 PM',
      subtasks: [ ['Reproduce on Model R2 printer', 1, 2], ['Patch USB sleep setting', 1, 3], ['Field test at 2 stores', 0, 4] ],
      comments: [ ['Tomás Ruiz', 'Sun 5:20 PM', 'USB power-saving puts the printer to sleep. Patch in 2.3.1. Workaround: Settings → Printer → Keep awake.'] ],
      links: { prs: ['#321'], docs: ['Kiosk printer troubleshooting'], blockedBy: [] } },
    { key: 'LRK-147', type: 'Bug', summary: 'Loyalty points not syncing on kiosk until app restart', status: 'In review', priority: 'Medium',
      assignee: 'Priya Shah', reporter: 'Mei Lin', project: 'LRK', labels: ['loyalty', 'kiosk', 'sync'], customers: ['Copper Kettle'], sprint: 'Sprint 24', idleDays: 2, updated: 'Sat 11:00 AM',
      subtasks: [ ['Sync on resume', 1, 3], ['Review', 0, 1] ], comments: [ ['Priya Shah', 'Sat 11:00 AM', 'PR #316 approved by one reviewer.'] ], links: { prs: ['#316'], docs: [], blockedBy: [] } },
    { key: 'LRK-131', type: 'Bug', summary: 'Menu images load slowly on first open', status: 'Done', priority: 'Low',
      assignee: 'Ana Costa', reporter: 'Sara Malik', project: 'LRK', labels: ['menu', 'performance'], customers: ['Bloom Bakery'], sprint: 'Sprint 23', idleDays: 9, updated: '28 Nov',
      subtasks: [ ['Cache thumbnails', 1, 3] ], comments: [ ['Ana Costa', '28 Nov', 'Released in 2.2.4.'] ], links: { prs: ['#301'], docs: [], blockedBy: [] } },
    { key: 'LRK-158', type: 'Story', summary: 'Kiosk refunds: allow manager PIN for card refunds', status: 'Done', priority: 'Medium',
      assignee: 'Priya Shah', reporter: 'Alex Morgan', project: 'LRK', labels: ['refunds', 'kiosk'], customers: ['Crescent Clinic'], sprint: 'Sprint 22', idleDays: 20, updated: '17 Nov',
      subtasks: [ ['Manager PIN screen', 1, 4], ['Refund to original card', 1, 4] ], comments: [ ['Priya Shah', '17 Nov', 'Shipped in 2.2.0. Card refunds need a manager PIN; staff can refund cash.'] ], links: { prs: ['#288'], docs: ['Kiosk refunds runbook'], blockedBy: [] } }
  ],
  github: [
    { pr: '#318', title: 'Fetch fresh card token on retry', repo: 'kiosk-app', author: 'Priya Shah', state: 'Open', reviews: '1 approval, QA pending', ticket: 'LRK-142' },
    { pr: '#321', title: 'Keep printer USB awake', repo: 'kiosk-firmware', author: 'Tomás Ruiz', state: 'Merged Sun', reviews: 'Released as 2.3.1 beta', ticket: 'LRK-153' },
    { pr: '#309', title: 'Client export endpoint', repo: 'northgate-portal', author: 'Jonas Weber', state: 'Merged Wed', reviews: '2 approvals', ticket: 'NGX-139' },
    { pr: '#316', title: 'Sync loyalty on resume', repo: 'kiosk-app', author: 'Priya Shah', state: 'Open', reviews: '1 approval', ticket: 'LRK-147' }
  ],
  commits: [
    ['Priya Shah', 'Fri', 'kiosk-app', 'Retry payment with fresh vault token (LRK-142)'],
    ['Priya Shah', 'Fri', 'kiosk-app', 'Add saved-card retry tests (LRK-142)'],
    ['Tomás Ruiz', 'Sun', 'kiosk-firmware', 'Disable USB selective suspend for printers (LRK-153)'],
    ['Jonas Weber', 'Thu', 'northgate-portal', 'Paginate export at 500 rows (NGX-139)'],
    ['Ana Costa', 'Fri', 'staff-app', 'Bump auth library to 3.2'],
    ['Alex Morgan', 'Fri', 'docs', 'Update kiosk refunds runbook']
  ],
  docs: [
    { id: 'Kiosk refunds runbook', app: 'Confluence', space: 'Support', updated: '17 Nov', owner: 'Alex Morgan',
      lines: [ 'Cash refunds: any staff member can refund from Orders → Refund.', 'Card refunds: need a manager PIN (set in Admin → Staff → Manager PIN). The refund goes back to the original card.', 'Refunds over £200 also need the owner’s approval in the admin app.', 'Card refunds take 3 to 5 working days to reach the customer.' ] },
    { id: 'Kiosk printer troubleshooting', app: 'Confluence', space: 'Support', updated: 'Sun', owner: 'Tomás Ruiz',
      lines: [ 'If the printer shows offline after the first order: Settings → Printer → Keep awake → On.', 'Version 2.3.1 sets this automatically.' ] },
    { id: 'Export format v2', app: 'Google Drive', space: 'Northgate', updated: '24 Nov', owner: 'Jonas Weber', lines: [ 'Columns: client id, name, account manager, region, last order date.' ] }
  ],
  slackHistory: [
    { where: 'Slack · #support', when: '19 Nov', who: 'Priya Shah', text: 'For clinics: front desk can refund cash; card refunds need the manager PIN. Refund lands on the same card in 3 to 5 days.' }
  ],
  /* Calendar, Mon 7 to Fri 11 Dec. Busy blocks as [day, startHour, endHour, title]. Working hours 9 to 18. */
  calendar: {
    days: ['Mon 7', 'Tue 8', 'Wed 9', 'Thu 10', 'Fri 11'],
    busy: [
      [0, 9, 9.5, 'Standup'], [0, 11, 12, 'Bloom Bakery sale prep'], [0, 14, 16, 'Sprint review'],
      [1, 9, 9.5, 'Standup'], [1, 10, 12, 'Design review'], [1, 15, 16.5, 'Hiring panel'],
      [2, 9, 9.5, 'Standup'], [2, 13, 14, 'Lunch with Kamran'], [2, 16, 17, 'Crescent check-in'],
      [3, 9, 9.5, 'Standup'], [3, 9.5, 11, 'Sprint 24 demo'], [3, 14, 15, 'Northgate board (Omar)'],
      [4, 9, 9.5, 'Standup'], [4, 12, 13, 'Retro'], [4, 15, 18, 'Focus: proposals']
    ],
    others: { 'Omar Siddiqui': [[1, 9, 11], [2, 10, 12], [2, 14, 15]], 'Jonas Weber': [[1, 13, 14], [2, 11, 12]], 'Lena Fischer': [[3, 9, 11], [3, 15, 17]] }
  },
  orders: [
    { id: '#1048', customer: 'Ben Carter', items: 'Kiosk stand (white) ×1, Card reader dock ×1', total: '£318.00', placed: 'Mon 30 Nov', promised: 'Fri 4 Dec',
      status: 'Delayed in transit', carrier: 'ParcelLine', tracking: 'PL 7731 9902 41', lastScan: 'Sat 5 Dec 6:14 PM · Northfield depot · "Missed connection, rerouted"', newEta: 'Tue 8 Dec by 6 PM' }
  ],
  invoices: [
    { id: 'INV-2041', client: 'Northgate Logistics', amount: '£7,500.00', due: 'Thu 10 Dec', status: 'Paid', bank: 'Received Fri 4 Dec · £7,500.00 · ref NGL INV2041 · Business current a/c', matchedBy: 'Pennyleak: amount + reference match, 1 of 1' },
    { id: 'INV-2044', client: 'Northgate Logistics', amount: '£4,200.00', due: 'Thu 24 Dec', status: 'Sent', bank: 'Not yet due', matchedBy: '' }
  ],
  /* Fictional city map, SVG units. 1 unit ≈ 10 m. */
  map: {
    w: 1000, h: 620,
    river: 'M-20 410 C 160 360, 300 470, 470 420 S 760 330, 1020 380',
    parks: [ [120, 90, 150, 100, 'North Park'], [620, 470, 170, 90, 'Harbor Green'] ],
    districts: [ [150, 60, 'NORTH PARK'], [520, 140, 'OLD TOWN'], [800, 220, 'ELM STREET'], [300, 520, 'RIVERSIDE'], [760, 560, 'THE HARBOR'] ],
    nodes: {
      A: [80, 250], B: [260, 240], C: [430, 230], D: [600, 210], E: [780, 190], F: [930, 170],
      G: [250, 330], H: [440, 320], I: [620, 300], J: [800, 290], K: [940, 280],
      L: [300, 500], M: [470, 470], N: [650, 480], O: [820, 520], P: [480, 120], Q: [700, 110], R: [120, 520], S: [560, 380]
    },
    /* [from, to, kind] kind: a = arterial (40 km/h), s = street (25 km/h), b = bridge (30 km/h) */
    edges: [ ['A','B','a'],['B','C','a'],['C','D','a'],['D','E','a'],['E','F','a'], ['G','H','s'],['H','I','s'],['I','J','s'],['J','K','s'],
      ['B','G','s'],['C','H','s'],['D','I','s'],['E','J','s'],['F','K','s'], ['P','C','s'],['P','Q','s'],['Q','D','s'],['Q','E','s'],
      ['H','S','s'],['S','M','b'],['I','S','s'],['G','L','b'],['L','M','s'],['M','N','a'],['N','O','a'],['J','N','b'],['R','L','a'],['A','R','s'] ],
    places: {
      tech:   { node: 'B', label: 'Sam Reyes (technician)', kind: 'live', note: 'Location shared from the field app 2 min ago' },
      elm:    { node: 'J', label: 'Bloom Bakery, Elm St', kind: 'dest', address: '14 Elm Street' },
      office: { node: 'C', label: 'Larkfield Studio', kind: 'home', address: '2 Market Row, Old Town' },
      harborpine: { node: 'O', label: 'Harbor & Pine', kind: 'other', address: '9 Quay Road, The Harbor' },
      riverside: { node: 'L', label: 'Riverside showroom', kind: 'shop', address: '31 River Walk' },
      cafe1: { node: 'S', label: 'Ferry House Café', kind: 'meet', note: 'Quiet tables, Wi-Fi, booths for 4' },
      cafe2: { node: 'I', label: 'The Granary', kind: 'meet', note: 'Meeting room bookable by the hour' },
      cafe3: { node: 'M', label: 'Lantern Coffee', kind: 'meet', note: 'Busy at lunch' }
    },
    traffic: { 'B-C': 1.35, 'C-D': 1.2, 'D-E': 1.1 }
  },
  locations: [
    { name: 'Riverside showroom', address: '31 River Walk', hours: { 'Mon–Fri': '9:00–18:00', 'Sat': '10:00–16:00', 'Sun': 'Closed' }, note: 'Kiosk demo stations: 2. Book a slot for groups of 4+.', exceptions: 'Sat 12 Dec: closes early at 14:00 (staff training).' },
    { name: 'Old Town studio', address: '2 Market Row', hours: { 'Mon–Fri': '9:00–17:30', 'Sat': 'Closed', 'Sun': 'Closed' }, note: 'Meetings by appointment.' }
  ],
  meetingNotes: {
    title: 'Northgate export check-in', when: 'Fri 4 Dec · 2:00–2:45 PM', length: 45, attendees: ['Alex Morgan', 'Jonas Weber', 'Omar Siddiqui'],
    transcript: [
      ['Omar', 'Account managers need the full client list, about 14,000 rows.'],
      ['Jonas', 'The endpoint works up to two thousand. Above that the partner API rate-limits us.'],
      ['Alex', 'Jonas, can you request the higher limit from the partner today?'],
      ['Jonas', 'Yes. I’ll also batch it at 500 rows so it finishes either way.'],
      ['Omar', 'If it slips past Thursday I need to know before the board.'],
      ['Alex', 'I’ll send you the timeline by Tuesday.']
    ]
  }
};

/* Central profile: one source every agent reads. Editable in Profile. Memory only. */
RELAY_WORK.profiles = {
  person: { id: 'person', kind: 'Person', name: 'Alex Morgan', headline: 'Delivery lead · ordering apps and in-store kiosks', about: 'I run delivery at Larkfield Studio: I turn client requests into shipped kiosk and ordering-app releases, and keep clients updated in plain language.',
    skills: ['Delivery management', 'Jira', 'Scrum', 'Payments (card-present)', 'Client communication', 'Kiosk rollouts', 'SQL', 'Figma'],
    services: ['Kiosk rollout planning', 'Release management', 'Client workshops'],
    tone: 'Friendly and direct. Short sentences. No jargon with clients.', greeting: 'Hi', signoff: 'Thanks,', signature: 'Alex',
    hours: 'Mon–Fri 9:00–17:30', timezone: 'Europe/London (GMT)', location: 'Old Town, Larkfield', rate: '£85/hour (consulting)', availability: '2 days a week for outside consulting from January',
    languages: ['English', 'Spanish (working)'], experience: '9 years', links: { portfolio: '', linkedin: '' } },
  company: { id: 'company', kind: 'Company', name: 'Larkfield Studio', headline: 'Ordering apps and self-service kiosks for cafes and shops', about: 'A 14-person studio that builds ordering apps, kiosks and the payments behind them. Installs and repairs by our own field team.',
    services: ['Kiosk hardware + software', 'Ordering apps (iOS, Android, web)', 'Card payments setup', 'On-site install and repair'],
    rates: [['Kiosk (hardware + setup)', 'from £2,400 per kiosk'], ['Monthly software', '£49 per kiosk'], ['On-site repair', '£95 call-out, first hour included'], ['Custom work', '£650 per day']],
    tone: 'Warm, plain English, we name a time and keep it.', hours: 'Mon–Fri 9:00–17:30 · field team 7:00–19:00', timezone: 'Europe/London (GMT)', location: '2 Market Row, Old Town', skills: ['Payments', 'Kiosk firmware', 'Android', 'iOS', 'APIs'] },
  team: { id: 'team', kind: 'Team', name: 'Kiosk team', headline: 'Builds and supports the kiosk app and firmware', about: 'Owns kiosk app, printer firmware and field installs.', tone: 'Concise. Ticket keys in every update.', hours: 'Standup 9:00 daily', timezone: 'Europe/London (GMT)', location: 'Old Town + field', skills: ['Kiosk firmware', 'Payments', 'QA'] }
};
RELAY_WORK.roles = {
  Owner:  ['Manage billing and members', 'Change permissions', 'Approve write-backs', 'Edit profiles', 'Use all agents', 'View audit log'],
  Admin:  ['Change permissions', 'Approve write-backs', 'Edit profiles', 'Use all agents', 'View audit log'],
  Member: ['Approve own write-backs', 'Edit own profile', 'Use assigned agents'],
  Viewer: ['Read drafts and insights']
};
RELAY_WORK.allPerms = ['Manage billing and members', 'Change permissions', 'Approve write-backs', 'Approve own write-backs', 'Edit profiles', 'Edit own profile', 'Use all agents', 'Use assigned agents', 'View audit log', 'Read drafts and insights'];
RELAY_WORK.members = [
  ['Alex Morgan', 'Owner', 'Delivery lead'], ['Priya Shah', 'Admin', 'Payments engineer'], ['Jonas Weber', 'Member', 'Backend engineer'],
  ['Mei Lin', 'Member', 'QA'], ['Tomás Ruiz', 'Member', 'Kiosk firmware'], ['Sam Reyes', 'Member', 'Field technician'], ['Ana Costa', 'Member', 'Mobile engineer'], ['Nora Quinn', 'Viewer', 'Finance (part-time)']
];

/* Job and project openings, as example connections. Relay drafts; the person submits on the site. */
RELAY_WORK.jobs = [
  { id: 'j1', src: 'Upwork', title: 'Project manager for café ordering kiosk rollout (12 sites)', client: 'Client in Manchester · 4.9★ · $38k spent', type: 'Contract · 3 months', pay: '$70–95/hr', remote: 'Remote + 2 site visits', posted: '2 h ago', proposals: '5 to 10',
    needs: ['Kiosk rollouts', 'Delivery management', 'Payments (card-present)', 'Client communication', 'Jira'], tz: 'GMT' },
  { id: 'j2', src: 'LinkedIn', title: 'Senior Delivery Manager, Retail Tech', client: 'Fictional retailer “Crate & Corner” · 1,200 staff', type: 'Full-time', pay: '£70–80k', remote: 'Hybrid · Larkfield', posted: '1 d ago', proposals: '48 applicants',
    needs: ['Delivery management', 'Scrum', 'Stakeholder management', 'Budgeting', 'Jira'], tz: 'GMT' },
  { id: 'j3', src: 'Wellfound', title: 'Head of Delivery (seed-stage payments startup)', client: '“Tillpoint” · 18 people', type: 'Full-time · equity', pay: '£85k + 0.4%', remote: 'Remote (UK)', posted: '3 d ago', proposals: '—',
    needs: ['Payments (card-present)', 'Delivery management', 'Hiring', 'Scrum', 'SQL'], tz: 'GMT' },
  { id: 'j4', src: 'Indeed', title: 'IT Project Coordinator', client: 'Fictional council services', type: 'Full-time', pay: '£34k', remote: 'On-site', posted: '5 d ago', proposals: '120+ applicants',
    needs: ['Scheduling', 'MS Project', 'Procurement'], tz: 'GMT' },
  { id: 'j5', src: 'Upwork', title: 'Fix Android login loop in React Native staff app', client: 'Client in Austin · 4.6★', type: 'Fixed price', pay: '$600', remote: 'Remote', posted: '6 h ago', proposals: '20 to 50',
    needs: ['React Native', 'Android', 'Auth'], tz: 'CST' },
  { id: 'j6', src: 'Rozee', title: 'Technical Project Manager, fintech (remote, PK hours overlap)', client: 'Fictional “Paylane” · 300 staff', type: 'Contract', pay: 'PKR 650k/month', remote: 'Remote', posted: '1 d ago', proposals: '—',
    needs: ['Payments (card-present)', 'Jira', 'Scrum', 'Client communication'], tz: 'PKT' },
  { id: 'j7', src: 'LinkedIn', title: 'Kiosk rollout consultant (2 days/week)', client: 'Fictional bakery chain “Hearth & Co” · 40 stores', type: 'Part-time contract', pay: '£600/day', remote: 'Hybrid · North', posted: '4 h ago', proposals: 'Message the hiring manager',
    needs: ['Kiosk rollouts', 'Client workshops', 'Payments (card-present)', 'Release management'], tz: 'GMT' }
];
/* Past outreach for win/loss patterns (fictional). [source, daysAgo, personalised(0/1), words, sentHour, replied(0/1), won(0/1)] */
RELAY_WORK.outreach = [
  ['Upwork',3,1,140,9,1,1],['Upwork',5,0,320,22,0,0],['Upwork',8,1,160,10,1,0],['LinkedIn',9,1,90,8,1,1],['Upwork',11,0,280,23,0,0],['Wellfound',12,1,180,11,1,0],
  ['LinkedIn',14,0,60,21,0,0],['Upwork',15,1,150,9,1,1],['Indeed',17,0,250,14,0,0],['Upwork',18,1,130,10,1,0],['LinkedIn',20,1,110,9,1,1],['Upwork',22,0,300,20,0,0],
  ['Upwork',23,1,170,11,0,0],['Rozee',25,1,160,10,1,0],['LinkedIn',26,0,70,22,0,0],['Upwork',28,1,145,8,1,1],['Upwork',29,0,350,23,0,0],['Wellfound',30,1,120,9,1,1]
];

/* Mail depth: Gmail + Outlook. kind: reply | waiting | noise. */
RELAY_WORK.mail = [
  { id: 'm1', box: 'Gmail', from: 'Omar Siddiqui', subj: 'Client export: where are we?', thread: 't3', kind: 'reply', when: '7:15 AM', summary: 'Needs export status before Thursday’s board.', atts: [] },
  { id: 'm2', box: 'Outlook', from: 'Accounts, Northgate', subj: 'Remittance: INV-2041', thread: 't9', kind: 'reply', when: '8:01 AM', summary: 'Says INV-2041 was paid Friday; asks to confirm.',
    atts: [ { name: 'Remittance_INV-2041.pdf', type: 'PDF · 1 page', read: 'Remittance advice: £7,500.00 to Larkfield Studio, paid 04/12/2026, reference NGL INV2041.' } ] },
  { id: 'm3', box: 'Gmail', from: 'Lena Fischer', subj: 'Kiosk proposal: questions', kind: 'reply', when: 'Sun 6:10 PM', summary: 'Three questions on the Harbor & Pine proposal: warranty length, install dates, monthly fee.',
    atts: [ { name: 'HP_questions.docx', type: 'Word · 1 page', read: '1) How long is the hardware warranty? 2) Can installs happen before 15 Jan? 3) Is the £49 monthly fee per kiosk or per store?' } ],
    draft: 'Hi Lena,\n\nGood questions. Quick answers:\n1) Hardware warranty is 24 months, parts and labour.\n2) Yes. We can install from Mon 11 Jan; our field team works 7:00–19:00.\n3) It’s £49 per kiosk per month.\n\nHappy to walk through the rest on Thursday.\n\nThanks,\nAlex', used: ['Company rates: £49 per kiosk', 'Company hours: field team 7:00–19:00', 'Signature: Alex'] },
  { id: 'm4', box: 'Outlook', from: 'You → Hearth & Co', subj: 'Intro: kiosk rollout support', kind: 'waiting', when: 'Tue 1 Dec', summary: 'You sent an intro 6 days ago. No reply yet.', followDue: 'Today',
    atts: [ { name: 'Larkfield_case_study.pdf', type: 'PDF · 4 pages', read: 'Case study: 9 bakery kiosks installed in 3 weeks, queue time down 31%.' } ],
    draft: 'Hi Marta,\n\nFollowing up on my note last Tuesday. Happy to share how we rolled out 9 bakery kiosks in 3 weeks (case study attached earlier). Would a 20-minute call Thursday or Friday afternoon work?\n\nThanks,\nAlex', used: ['Case study (from your attachment)', 'Availability: Thu/Fri afternoon free', 'Tone: friendly and direct'] },
  { id: 'm5', box: 'Gmail', from: 'You → Crescent Clinic', subj: 'Refund steps for front desk', kind: 'waiting', when: 'Wed 2 Dec', summary: 'You said you’d send updated steps; Hina asked again today in Teams.', followDue: 'Overdue' },
  { id: 'm6', box: 'Gmail', from: '4 newsletters', subj: 'Product Weekly, Retail Tech Digest, +2', kind: 'noise', when: 'Overnight', summary: 'Filtered: newsletters. One mentions a card-scheme rule change on 1 Feb (saved below).' },
  { id: 'm7', box: 'Outlook', from: '6 notifications', subj: 'Calendar, Drive shares, Jira watch', kind: 'noise', when: 'Overnight', summary: 'Filtered: automated. Nothing needs you.' },
  { id: 'm8', box: 'Gmail', from: '3 cold pitches', subj: 'SEO, lead lists, offshore dev', kind: 'noise', when: 'Sun', summary: 'Filtered: sales pitches.' }
];
