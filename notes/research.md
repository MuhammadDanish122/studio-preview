# Research notes behind Relay's work automations (cycle 1, 5 Dec 2026)

| Finding | Source | What Relay does about it |
|---|---|---|
| ~43% of PMs name "chasing people for status updates" as the task they'd most like to drop | Elizabeth Harrin PM survey (LinkedIn post, Feb 2025) | Ticket-aware status replies: matches "any update?" to the Jira ticket with no key, drafts status + what's left + a dated estimate with sources |
| 59% lose 5+ hours a week collating status; 42% say reports are outdated when read | Lunav Project Governance Survey 2026 | Monday catch-up and one-pass review read Jira, PRs, commits, chats and calendar live, so the update is current |
| 73% see status reports "painted greener than reality"; 68% of leaders learn about trouble late | Lunav 2026 | Honest verdicts ("Only makes Thursday with plan B", "Nobody owns NGX-150") and slip risk sorted first |
| 58% of a PM's week is admin | ClickUp Manager Survey 2025 (12,847 PMs) | Work logs, standups, meeting follow-ups and invites drafted from data that already exists |
| Knowledge workers say they'd work faster if information were easier to find (43%) | Atlassian State of Teams 2025 | Cross-app linking: every chat about the same issue is linked to one ticket; answers pulled from runbooks/Slack history instead of booking calls |
| "The status updates became the actual work" (engineering manager, Jul 2026) | r/EngineeringManagers | Standup written from commits/PRs; status replies drafted in seconds; leadership-ready summary in Work |

## Ranked automations (time saved × frequency × trust)
1. Ticket-aware status replies (built)
2. Monday catch-up / one-pass review (built)
3. Promise tracker, incl. promises made in meetings (built)
4. Unowned-blocker and slip-risk detection with plan B (built)
5. Standup from commits and ticket moves (built)
6. New-ticket drafting from chat with likely-cause commit (built)
7. Answer-instead-of-meeting from runbooks and past threads (built)
8. Meet-halfway + calendar slots + travel time (built)

## Next research ideas
- Duplicate-ticket detection across projects (same topic, different reporters).
- Customer-impact counter on tickets from chats ("4 customers on Saturday").
- Leadership weekly digest with only changes since last week.

## Cycle 4: sprint risk and stale work (07:20 PKT)
- Easy Agile, State of Team Alignment 2026 (419 engineers/PMs): 80% of teams roll unfinished work into the next sprint; over a third roll 26-50%. https://www.easyagile.com/downloads/state-of-team-alignment-report-2026
- Retro "State of Sprints 2026": leaders want a rollup of delivery-risk signals, not raw detail; recurring blockers reach leadership late. https://letretro.com/reports/the-state-of-sprints-2026-full-report.pdf
- Competitor signal designs (Avium, TKTIDE): pace gap (work done % vs sprint elapsed %), over-allocation above ~105% of capacity, stuck-in-review and stale thresholds (7/14 days), unassigned work. https://www.getavium.com/learn/sprint-risk-forecast , https://tktide.com/features/sprint-health-risk
- What Relay does differently: each risk comes with a specific fix (who should own it, plan B) and a drafted, per-person nudge; nothing is sent without approval.

## Cycle 5 (5 Dec 2026)
- Auto-enrolment 2026/27: earnings trigger £10,000/yr = £833/month, age 22 to State Pension age (The Pensions Regulator, Nest, People's Pension pages, checked 5 Dec 2026). Used in the payslip y3 finding.
- Other new agent findings are general, well-established rules stated cautiously (holiday pay including regular overtime, Consumer Rights Act 2015 six-year limit, Late Payment of Commercial Debts interest, not admitting liability under motor policies, call-back on known numbers for changed bank details, WCAG 2.2 AA as a named standard, damp and mould as a hazard). No legal advice; wording says "usually", "may" or "check".
- Relay: rollover planning to the 3-sprint average finished hours follows the cycle-4 sources (Easy Agile 2026: about 80% of teams roll work over; Retro State of Sprints 2026). Reviewer suggestion uses ownership + recent reviews in the repo + spare capacity, the same signals as GitHub CODEOWNERS and load-balanced review assignment.
