# Relay — one agent, one inbox

## What Relay is
Relay is a phone app with one AI agent sitting on top of all my chats and inboxes: WhatsApp, Telegram, Instagram, Messenger, Teams, Gmail and Outlook. When I wake up it tells me what came in overnight, sorted into what actually needs me, what's waiting on someone else, and what I can ignore. I can just talk to it ("what needs me?", "draft a reply to Sara") and it writes the reply in my voice. I edit it, approve it, and nothing goes out without me.

## Who it's for
Freelancers, founders, agency owners and small business people who run their work across five or more chat apps and lose clients in the noise. Basically people like me.

## Short pitch (~120 words)
I'm on WhatsApp with clients, Gmail for contracts, Teams for one team, Instagram DMs for leads, and Telegram for dev groups. Every morning I open seven apps just to figure out who I owe a reply. So I built Relay. One agent reads everything and gives me a ten-second briefing: six people need you, here's the most urgent, the family group and newsletters can wait. I tap the mic, say "draft a reply to Omar," and it writes it the way I'd write it. Shorter, warmer, more formal, one tap. I approve it and I'm done. Relay never sends anything on its own. It's like having an assistant who's already read your phone before you wake up.

## Honest limits (right now)
- This is a prototype with **sample chats only**. Every name and message is made up.
- **No real logins.** None of the seven apps is connected. Real connections would need each service's official login or business API, and some (like personal WhatsApp and Instagram) are tightly limited.
- **Drafts are never sent.** "Approve" only marks a draft ready on this device. There's no send button wired to anything.
- Voice uses the browser's built-in speech for now. ElevenLabs could be added later for a more natural voice, but it isn't connected.
- The "agent" in the demo uses prepared drafts and simple command matching, not a live AI model yet.
