# TRACE — Footprinting Explainer

Live: **01 Enumeration Principles** · **02 Enumeration Methodology** · **03 Domain Information** · **04 Cloud Resources** · **05 Staff** · **06 FTP** · **07 SMB** · **08 NFS** · **09 DNS**.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Language rule

Every abbreviation **expands first, then explains**: `DNS — Domain Name System. …`.
Page titles and jargon section headings are hoverable (`.term[data-term]`), and each lesson prints
the expansion in plain text under the H1 so meaning never depends on hover alone.

## Behaviour rules

- Nothing plays on load. The learner presses Play (or the start pill in the viewport).
- **Drift** = ambient life (on). **Orbit** = camera turntable (off).
- **Scene settings** live in a pinned panel opened by the topbar _Scene_ button. Stays open until dismissed.
- Compact deck: transport, time, speed, Labels · Trails · Drift · Orbit, High/Eco.

## Lesson 03 vs Lesson 09

03 reads DNS **passively** through public resolvers and registries.
09 interrogates the target's **own name server** on 53 — version, recursion, AXFR, NSEC walking, cache snooping.

## Scenes

`edge` · `tower` · `domain` · `cloud` · `staff` · `ftp` · `smb` · `nfs` · `dns`
(UDP query wire and TCP transfer wire on the same port, a zone-record stack that dumps at once, and a recursion gate).

## Add a lesson

1. Copy `pages/dns.html` → `pages/<slug>.html`.
2. Add `css/<slug>.css` + `js/lessons/<slug>.js`.
3. Give the item an `href` in `js/core/nav.js`. Sidebar, progress and pager update themselves.

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x / 198.51.100.x.
Lesson 09 transfers a zone that the server offered. It sends no amplification traffic and runs no flood.
