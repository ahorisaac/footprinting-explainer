# TRACE — Footprinting Explainer

Live: **01 Enumeration Principles** · **02 Enumeration Methodology** · **03 Domain Information** · **04 Cloud Resources** · **05 Staff** · **06 FTP** · **07 SMB** · **08 NFS** · **09 DNS** · **10 SMTP**.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Language rule

Every abbreviation **expands first, then explains**: `SMTP — Simple Mail Transfer Protocol. …`.
Page titles and jargon section headings are hoverable (`.term[data-term]`), and each lesson prints
the expansion in plain text under the H1 so meaning never depends on hover alone.

## Behaviour rules

- Nothing plays on load. The learner presses Play (or the start pill in the viewport).
- **Drift** = ambient life (on). **Orbit** = camera turntable (off).
- **Scene settings** live in a pinned panel opened by the topbar _Scene_ button. Stays open until dismissed.
- Compact deck: transport, time, speed, Labels · Trails · Drift · Orbit, High/Eco.

## Scenes

`edge` · `tower` · `domain` · `cloud` · `staff` · `ftp` · `smb` · `nfs` · `dns` · `smtp`
(one persistent conversation wire that STARTTLS re-colours, a 25/587/465 port triad, an envelope plate,
a recipient directory and a relay gate).

## Add a lesson

1. Copy `pages/smtp.html` → `pages/<slug>.html`.
2. Add `css/<slug>.css` + `js/lessons/<slug>.js`.
3. Give the item an `href` in `js/core/nav.js`. Sidebar, progress and pager update themselves.

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x / 198.51.100.x.
Lesson 10 stops at `RCPT TO`. It sends no message body, relays nothing and mails no one.
