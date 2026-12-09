# TRACE — Footprinting Explainer

3D, beginner-first footprinting lessons.
Live: **01 Enumeration Principles**, **02 Enumeration Methodology**.

## Run

    python3 -m http.server 8000
    # http://localhost:8000

## Motion model (important)

- **Drift** = ambient life (dust, float, shimmer). **ON by default.**
- **Orbit** = camera auto-rotation. **OFF by default** — the scene never spins unless you ask.

## Blueprint scene lab (always visible, under the viewport)

Glow · Dust · Light · Zoom sliders · Grid · X-ray toggles · Reset view · Snapshot (PNG/SVG download).
Deck: prev / play / stop / next, scrubber, speed, Labels · Trails · Drift · Orbit, High/Eco, camera reset.

## Add a lesson

1. Copy `pages/enumeration-methodology.html` → `pages/<slug>.html`.
2. Add `css/<slug>.css` + `js/lessons/<slug>.js` (edit STEPS / EVENTS / LAYERS).
3. Give the item an `href` in `js/core/nav.js`. Sidebar, progress and pager follow automatically.

## Before going public

- Swap `assets/logo.svg` (plain `<img>` tag).
- Replace `https://trace-explainer.app` in HTML, robots.txt, sitemap.xml.

## Shortcuts

Space play/pause · ←/→ step · T terminal · M mute · F fullscreen · Esc close

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x · written permission required for real targets.
