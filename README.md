# TRACE — Footprinting Explainer

Live: **01 Enumeration Principles** · **02 Enumeration Methodology** · **03 Domain Information** · **04 Cloud Resources** · **05 Staff** · **06 FTP** · **07 SMB** · **08 NFS** · **09 DNS** · **10 SMTP** · **11 IMAP / POP3** · **12 SNMP** · **13 MySQL** · **14 MSSQL** · **15 Oracle TNS** · **16 IPMI**.

**Host-Based Enumeration is complete.** Next: Remote Management Protocols.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Language rule

Every abbreviation **expands first, then explains**: `IPMI — Intelligent Platform Management Interface. …`.
Page titles and jargon section headings are hoverable (`.term[data-term]`), and each lesson prints
the expansion in plain text under the H1 so meaning never depends on hover alone.

## Behaviour rules

- Nothing plays on load. The learner presses Play (or the start pill in the viewport).
- **Drift** = ambient life (on). **Orbit** = camera turntable (off).
- **Scene settings** live in a pinned panel opened by the topbar _Scene_ button. Stays open until dismissed.
- Compact deck: transport, time, speed, Labels · Trails · Drift · Orbit, High/Eco.

## Stage architecture

`js/core/stage.js` holds scenes 01–13. From lesson 14 onward each lesson ships a **dedicated scene
module** with the identical API (`startLoop`, `setGlow`, `setFocus`, `snapshot`, …), so adding a
lesson never risks the existing ones.

- `stage-mssql.js` — 14 · `stage-oracle.js` — 15 · `stage-ipmi.js` — 16

## IPMI scene — the computer beneath the computer

The **host chassis stays dark for the entire lesson**: dashed edges, no LEDs, no glow.
The **BMC board below it is alive**, pulsing on its own IP. A red dashed bridge runs from the
living BMC up into the dead host and is never traversed — that is the console door we do not open.

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x.
Lesson 16 dumps one RAKP hash and cracks it offline. It never logs in as the cracked account,
never activates Serial-over-LAN, never mounts virtual media, and never touches chassis power.
