# TRACE — Footprinting Explainer

Live: **01 Enumeration Principles** · **02 Enumeration Methodology** · **03 Domain Information** · **04 Cloud Resources** · **05 Staff** · **06 FTP** · **07 SMB** · **08 NFS** · **09 DNS** · **10 SMTP** · **11 IMAP / POP3**.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Language rule

Every abbreviation **expands first, then explains**: `IMAP — Internet Message Access Protocol. …`.
Page titles and jargon section headings are hoverable (`.term[data-term]`), and each lesson prints
the expansion in plain text under the H1 so meaning never depends on hover alone.

## Behaviour rules

- Nothing plays on load. The learner presses Play (or the start pill in the viewport).
- **Drift** = ambient life (on). **Orbit** = camera turntable (off).
- **Scene settings** live in a pinned panel opened by the topbar _Scene_ button. Stays open until dismissed.
- Compact deck: transport, time, speed, Labels · Trails · Drift · Orbit, High/Eco.

## Scenes

`edge` · `tower` · `domain` · `cloud` · `staff` · `ftp` · `smb` · `nfs` · `dns` · `smtp` · `mail`
(four-port panel, a capability plate that flips from LOGINDISABLED to AUTH after STARTTLS,
a server message store, and a client copy that shows what POP3 removes).

## Add a lesson

1. Copy `pages/imap-pop3.html` → `pages/<slug>.html`.
2. Add `css/<slug>.css` + `js/lessons/<slug>.js`.
3. Give the item an `href` in `js/core/nav.js`. Sidebar, progress and pager update themselves.

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x.
Lesson 11 reads capabilities and certificates. It logs in as no one, opens no mailbox and retrieves no message.
