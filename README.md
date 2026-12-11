# TRACE — Footprinting Explainer

Live: **01 Enumeration Principles** · **02 Enumeration Methodology** · **03 Domain Information** · **04 Cloud Resources** · **05 Staff** · **06 FTP** · **07 SMB** · **08 NFS** · **09 DNS** · **10 SMTP** · **11 IMAP / POP3** · **12 SNMP** · **13 MySQL** · **14 MSSQL** · **15 Oracle TNS**.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Language rule

Every abbreviation **expands first, then explains**: `TNS — Transparent Network Substrate. …`.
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

- `js/core/stage-mssql.js` — lesson 14
- `js/core/stage-oracle.js` — lesson 15

## Oracle scene

The **listener sits in front of the databases**. A TNS wire runs pentester → listener; a second
handoff wire runs listener → instance only after a SID is chosen. One instance stays a dashed
ghost, proving the lesson's core idea: _the listener answering does not mean the database is up._

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x.
Lesson 15 reads version, services, SIDs and account status. It guesses no password beyond one
documented default check, opens no data dictionary row of business data, and writes nothing.
