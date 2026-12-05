/* Relay example data. Every person, business, ticket, order and message here is fictional.
   Example day: Monday 7 Dec 2026. Persona: Alex Morgan, delivery lead at Larkfield Studio
   (builds ordering apps and in-store kiosks for cafes and shops). */
window.RELAY_CHANNELS = [
  { id: 'slack',     name: 'Slack',        mark: 'Sl', color: '#4a2a55', group: 'team' },
  { id: 'discord',   name: 'Discord',      mark: 'Dc', color: '#4a4fb0', group: 'community' },
  { id: 'teams',     name: 'Teams',        mark: 'Tm', color: '#5b5fc7', group: 'team' },
  { id: 'gchat',     name: 'Google Chat',  mark: 'GC', color: '#1f7a4d', group: 'team' },
  { id: 'whatsapp',  name: 'WhatsApp',     mark: 'Wa', color: '#17773f', group: 'chat' },
  { id: 'telegram',  name: 'Telegram',     mark: 'Tg', color: '#1f6fa3', group: 'chat' },
  { id: 'signal',    name: 'Signal',       mark: 'Si', color: '#3a64c8', group: 'chat' },
  { id: 'messenger', name: 'Messenger',    mark: 'Ms', color: '#5a5fe0', group: 'social' },
  { id: 'instagram', name: 'Instagram',    mark: 'Ig', color: '#b03a6a', group: 'social' },
  { id: 'linkedin',  name: 'LinkedIn',     mark: 'In', color: '#1d5fa0', group: 'social' },
  { id: 'x',         name: 'X',            mark: 'X',  color: '#2b2f36', group: 'social' },
  { id: 'sms',       name: 'SMS',          mark: 'Tx', color: '#3d6b5a', group: 'chat' },
  { id: 'gmail',     name: 'Gmail',        mark: 'Gm', color: '#b8463b', group: 'email' },
  { id: 'outlook',   name: 'Outlook',      mark: 'Ol', color: '#1468b8', group: 'email' },
  { id: 'intercom',  name: 'Intercom',     mark: 'Ic', color: '#2a6f86', group: 'support' },
  { id: 'zendesk',   name: 'Zendesk',      mark: 'Zd', color: '#2f5d50', group: 'support' }
];

/* Messages: me = sent by Alex. Optional: by (sender in a group), react [[emoji,count]], thread (reply count), mention. */
window.RELAY_THREADS = [
  { id: 't1', channel: 'whatsapp', name: 'Sara Malik', org: 'Bloom Bakery', time: '7:42 AM', order: 1, bucket: 'reply', unread: 2, urgency: 92,
    summary: 'Asks for news on the checkout bug. Saved-card payments failed again on Saturday.',
    why: 'A client with live customer impact. You promised her an update this morning.',
    assist: 'jira',
    messages: [
      { me: true,  t: 'Fri 5:10 PM', text: 'Thanks Sara. The team is on it. I’ll update you Monday morning on the fix.' },
      { me: false, t: '7:40 AM', text: 'Morning Alex. Any news on the checkout bug? Four customers on Saturday couldn’t pay with a saved card again.' },
      { me: false, t: '7:42 AM', text: 'Is it going to be fixed before the weekend sale?' }
    ] },
  { id: 't2', channel: 'sms', name: 'Nadia Hassan', org: 'Bloom Bakery · Elm St', time: '8:05 AM', order: 2, bucket: 'reply', unread: 1, urgency: 88,
    summary: 'Kiosk is down at the Elm St branch. Asks where the technician is and what time he’ll arrive.',
    why: 'A store is losing orders now. A clear arrival time answers it.',
    assist: 'eta',
    messages: [
      { me: false, t: '8:05 AM', text: 'Hi, is the technician still coming today? The kiosk is down and we open at 9. What time will he be here?' }
    ] },
  { id: 't3', channel: 'gmail', name: 'Omar Siddiqui', org: 'Northgate Logistics', time: '7:15 AM', order: 3, bucket: 'reply', unread: 1, urgency: 84,
    summary: 'Wants to know where the client export stands before his board meeting.',
    why: 'Paid client, board deadline. The work it depends on is blocked.',
    assist: 'jira',
    messages: [
      { me: true,  t: 'Thu 4:30 PM', text: 'Hi Omar, I’ll send you the export timeline by Tuesday.\n\nAlex' },
      { me: false, t: '7:15 AM', text: 'Hi Alex,\n\nWhere are we with the client export? I need to tell the board on Thursday whether our account managers can download their client lists this month.\n\nThanks,\nOmar' }
    ] },
  { id: 't4', channel: 'teams', name: 'Hina Raza', org: 'Crescent Clinic', time: '7:58 AM', order: 4, bucket: 'reply', unread: 1, urgency: 61,
    summary: 'Asks for a call to discuss how refunds work on the kiosk.',
    why: 'The answer already exists in your runbook and a past thread, so a meeting may not be needed.',
    assist: 'answer',
    messages: [
      { me: false, t: '7:58 AM', text: 'Hi Alex, can we jump on a call this week to discuss how refunds work on the kiosk? Our front desk staff keep asking whether they can refund a card payment themselves.' }
    ] },
  { id: 't5', channel: 'discord', name: '#help · Larkfield Kiosk community', org: 'kiosk_owner_ray', place: '#help', time: 'Sun 9:12 AM', order: 5, bucket: 'reply', unread: 4, urgency: 79,
    summary: 'Receipt printer stops after the 2.3 update. Asked 23 hours ago, three people reacted, nobody answered.',
    why: 'Public channel, unanswered for 23 hours, and it is a known bug with a fix in progress.',
    assist: 'dup', unanswered: 23,
    messages: [
      { me: false, by: 'kiosk_owner_ray', t: 'Sun 9:12 AM', text: 'Since the 2.3 update our receipt printer stops printing after the first order of the day. Restarting the kiosk fixes it for one order. Anyone else?', react: [['👀', 3], ['➕', 2]], thread: 2 },
      { me: false, by: 'cafe_lina', t: 'Sun 11:40 AM', text: 'Same here on two kiosks. Printer shows offline.' },
      { me: false, by: 'kiosk_owner_ray', t: 'Sun 6:02 PM', text: 'Anyone from Larkfield? We have a market day tomorrow.' }
    ] },
  { id: 't6', channel: 'slack', name: '#staff-app', org: 'Jonas Weber', place: '#staff-app', time: '8:20 AM', order: 6, bucket: 'reply', unread: 3, urgency: 72,
    summary: 'Two stores report staff getting stuck in a login loop on Android after a password reset. No ticket exists yet.',
    why: 'A new bug with no ticket. It needs an owner before it spreads.',
    assist: 'newticket',
    messages: [
      { me: false, by: 'Jonas Weber', t: '8:12 AM', text: 'Heads up: two stores (Copper Kettle, Bloom Elm St) say staff get stuck in a login loop on the Android staff app right after a password reset. Sign-in page → spinner → back to sign-in.', react: [['👀', 2]], thread: 3 },
      { me: false, by: 'Mei Lin', t: '8:16 AM', text: 'Reproduced on a Pixel 7 with app 4.8.1. iOS is fine. Clearing app data fixes it.' },
      { me: false, by: 'Jonas Weber', t: '8:20 AM', text: '@alex can you make sure this lands somewhere? Not sure who owns auth this sprint.', mention: true }
    ] },
  { id: 't7', channel: 'linkedin', name: 'Lena Fischer', org: 'Harbor & Pine', time: '7:31 AM', order: 7, bucket: 'reply', unread: 1, urgency: 58,
    summary: 'Asks to meet on Thursday somewhere between your two offices to go over the kiosk proposal.',
    why: 'A new deal. She asked for a specific day and a halfway place.',
    assist: 'meet',
    messages: [
      { me: true,  t: 'Fri 3:05 PM', text: 'Great to hear from you, Lena. I’ll send the Harbor & Pine proposal on Friday.' },
      { me: false, t: '7:31 AM', text: 'Hi Alex, could we meet on Thursday to go through the kiosk proposal in person? Somewhere between our offices would be ideal. I’m near the Harbor.' }
    ] },
  { id: 't8', channel: 'sms', name: 'Ben Carter', org: 'Shop customer', time: '6:55 AM', order: 8, bucket: 'reply', unread: 2, urgency: 66,
    summary: 'Asks where his order #1048 is. He also sent his full card number, which Relay hid.',
    why: 'Customer waiting on a delivery. The carrier shows a delay.',
    assist: 'order',
    messages: [
      { me: false, t: '6:52 AM', text: 'Hi, where is my order #1048? It said Friday and nothing came.' },
      { me: false, t: '6:55 AM', text: 'If you need to check, my card is 4242 4242 4242 4242 exp 08/28.' }
    ] },
  { id: 't9', channel: 'outlook', name: 'Accounts, Northgate', org: 'Northgate Logistics · Finance', time: '8:01 AM', order: 9, bucket: 'reply', unread: 1, urgency: 48,
    summary: 'Says invoice INV-2041 was paid on Friday and asks you to confirm.',
    why: 'Quick confirmation. Pennyleak can match the payment to the bank feed.',
    assist: 'invoice',
    messages: [
      { me: false, t: '8:01 AM', text: 'Hello,\n\nWe paid invoice INV-2041 (£7,500.00) by bank transfer on Friday 4 Dec. Could you confirm it has arrived?\n\nKind regards,\nNorthgate Accounts' }
    ] },
  { id: 't10', channel: 'gchat', name: 'Tomás Ruiz', org: 'Larkfield · Kiosk team', time: '8:24 AM', order: 10, bucket: 'reply', unread: 1, urgency: 55,
    summary: 'Suggests a call with Omar’s team this week about the export timeline.',
    why: 'A meeting request. Relay can find a time and write the agenda from the tickets.',
    assist: 'schedule',
    messages: [
      { me: false, t: '8:24 AM', text: 'Alex, let’s discuss the export timeline with Omar’s team this week. 30 min is enough. Can you set it up?' }
    ] },
  { id: 't11', channel: 'intercom', name: 'Maple & Co', org: 'Kiosk customer', time: 'Sun 4:48 PM', order: 11, bucket: 'reply', unread: 1, urgency: 63,
    summary: 'Saved-card checkout failed for two customers. Same bug as Bloom Bakery’s.',
    why: 'Second customer hitting the same ticket. Relay linked both chats to it.',
    assist: 'jira',
    messages: [
      { me: false, t: 'Sun 4:48 PM', text: 'Hi, two customers today got "payment could not be completed" when paying with a saved card at the kiosk. Cash and new cards work. Is this a known problem?' }
    ] },
  { id: 't12', channel: 'instagram', name: 'Copper Kettle Café', org: 'Instagram DM', time: '7:05 AM', order: 12, bucket: 'reply', unread: 1, urgency: 40,
    summary: 'Asks if the Riverside showroom is open on Saturday to see a kiosk.',
    why: 'A lead asking for opening hours at one location.',
    assist: 'hours',
    messages: [
      { me: false, t: '7:05 AM', text: 'Hey! Is your Riverside showroom open this Saturday? We’d love to try the kiosk before we order.' }
    ] },
  { id: 't13', channel: 'slack', name: '#payments', org: 'Priya Shah', place: '#payments', time: '8:30 AM', order: 13, bucket: 'waiting', unread: 2, urgency: 35,
    summary: 'Priya: the saved-card fix (PR #318) is ready for QA. Mei is testing it today.',
    why: 'Waiting on QA. Relay used this thread as a source for the checkout updates.',
    messages: [
      { me: false, by: 'Priya Shah', t: 'Fri 6:40 PM', text: 'PR #318 is up: we were sending the old card token after the vault migration. Retry now fetches a fresh token.', react: [['🙌', 3]] },
      { me: false, by: 'Priya Shah', t: '8:30 AM', text: 'Ready for QA. @Mei can you run the saved-card suite today?', react: [['👀', 1]] },
      { me: false, by: 'Mei Lin', t: '8:31 AM', text: 'On it this afternoon.' }
    ],
    draft: { base: 'Thanks Priya. I’ve told Bloom Bakery and Maple & Co the fix is in testing today. Mei, ping me when the suite passes and I’ll confirm the release time with them.' } },
  { id: 't14', channel: 'signal', name: 'Kamran Ali', org: 'Friend', time: 'Sun 9:20 PM', order: 14, bucket: 'waiting', unread: 0, urgency: 12,
    summary: 'Will confirm Friday dinner plans by Wednesday.',
    why: 'Personal. Waiting on him.',
    messages: [ { me: false, t: 'Sun 9:20 PM', text: 'Friday dinner still on? I’ll confirm the place by Wednesday.' } ],
    draft: { base: 'Still on! Let me know the place when you can.' } },
  { id: 't15', channel: 'telegram', name: 'Freelance devs', org: 'Group · 38 members', time: 'Sun 11:02 PM', order: 15, bucket: 'ignore', unread: 17, urgency: 8,
    summary: '17 messages about a conference ticket swap. Nothing for you.',
    why: 'No mention of you or your work.',
    messages: [ { me: false, by: 'Bilal', t: 'Sun 11:02 PM', text: 'Anyone want my conference ticket? Can’t make it.' } ],
    draft: { base: '' } },
  { id: 't16', channel: 'x', name: '5 brand accounts', org: 'DM requests', time: 'Sun 2:30 PM', order: 16, bucket: 'ignore', unread: 5, urgency: 3,
    summary: 'Promotions and collaboration pitches.',
    why: 'Marketing messages.',
    messages: [ { me: false, t: 'Sun 2:30 PM', text: 'Boost your reach 10x with our growth package!' } ],
    draft: { base: '' } },
  { id: 't17', channel: 'zendesk', name: 'Zendesk digest', org: '3 solved', time: '6:00 AM', order: 17, bucket: 'ignore', unread: 3, urgency: 5,
    summary: 'Three support tickets were solved over the weekend by the support team.',
    why: 'Already handled by your team.',
    messages: [ { me: false, t: '6:00 AM', text: '3 tickets solved: #8812 menu sync, #8815 receipt logo, #8819 password reset email.' } ],
    draft: { base: '' } }
];
