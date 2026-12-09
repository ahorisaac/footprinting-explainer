# TRACE — Footprinting Explainer

Live lessons: **01 Enumeration Principles**, **02 Enumeration Methodology**, **03 Domain Information**.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Motion model

- **Drift** = ambient life (dust, float, shimmer) — ON by default.
- **Orbit** = camera turntable — OFF by default. The scene never spins unasked.

## Every lesson page carries

- Draggable / detachable / hideable terminal (typed at 26 cps, keys press in 3D).
- **Command anatomy** strip: every token of the current command decoded in plain English, live.
- Scene lab (9 tools): Glow, Dust, Light, Zoom, Grid, X-ray, Reset view, Snapshot.
- Deck: prev / play / stop / next, scrubber, speed, Labels · Trails · Drift · Orbit, High/Eco.
- Mission log (click = seek), study cards, field notes, recall strip, checkpoint, numbered Pentester rule.

## Scenes

`edge` (lesson 01) · `tower` (lesson 02) · `domain` (lesson 03, growing DNS namespace tree).

## Add a lesson

1. Copy `pages/domain-information.html` → `pages/<slug>.html`.
2. Add `css/<slug>.css` + `js/lessons/<slug>.js` (edit STEPS / EVENTS / scene options).
3. Give the item an `href` in `js/core/nav.js`.

## Before going public

Swap `assets/logo.svg`; replace `https://trace-explainer.app` in HTML, robots.txt, sitemap.xml.

## Shortcuts

Space · ←/→ step · T terminal · M mute · F fullscreen · Esc close

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x / 198.51.100.x · written permission required.
