# TRACE — Footprinting Explainer

Live: **01 Enumeration Principles** · **02 Enumeration Methodology** · **03 Domain Information** · **04 Cloud Resources** · **05 Staff** · **06 FTP** · **07 SMB** · **08 NFS** · **09 DNS** · **10 SMTP** · **11 IMAP / POP3** · **12 SNMP**.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Language rule

Every abbreviation **expands first, then explains**: `SNMP — Simple Network Management Protocol. …`.
Page titles and jargon section headings are hoverable (`.term[data-term]`), and each lesson prints
the expansion in plain text under the H1 so meaning never depends on hover alone.

## Behaviour rules

- Nothing plays on load. The learner presses Play (or the start pill in the viewport).
- **Drift** = ambient life (on). **Orbit** = camera turntable (off).
- **Scene settings** live in a pinned panel opened by the topbar _Scene_ button. Stays open until dismissed.
- Compact deck: transport, time, speed, Labels · Trails · Drift · Orbit, High/Eco.

## Scenes

`edge` · `tower` · `domain` · `cloud` · `staff` · `ftp` · `smb` · `nfs` · `dns` · `smtp` · `mail` · `snmp`
(a community-string gate, an OID tree that grows branch by branch as the walk descends,
and a trap listener that receives unsolicited traffic on 162).

## Add a lesson

1. Copy `pages/snmp.html` → `pages/<slug>.html`.
2. Add `css/<slug>.css` + `js/lessons/<slug>.js`.
3. Give the item an `href` in `js/core/nav.js`. Sidebar, progress and pager update themselves.

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x.
Lesson 12 reads the MIB. It never issues `snmpset`, never changes a device, and downloads no configuration.
