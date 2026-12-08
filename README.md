# TRACE — Footprinting Explainer

3D, beginner-first footprinting lessons. Lesson 01 (Enumeration Principles) is live.

## Run
ES modules require http://, not file://

    python3 -m http.server 8000
    # open http://localhost:8000

## Add a new lesson (pattern)
1. Copy `index.html` → `pages/<slug>.html` (fix relative paths: `../css/...`, `../js/...`).
2. Create `css/<slug>.css` + `js/lessons/<slug>.js` (copy the lesson file, edit STEPS/EVENTS).
3. In `js/core/nav.js`, give the matching NAV item an `href`. Sidebar updates everywhere.

## Before going public
- Replace `assets/logo.svg` (referenced via a plain <img> tag).
- Replace `https://trace-explainer.app` in index.html, robots.txt, sitemap.xml with your domain.
- Swap `assets/og-cover.svg` for a 1200×630 PNG for maximum social support.

## Shortcuts
Space play/pause · ←/→ step · T terminal · M mute · F fullscreen · Esc close overlays

## Ethics
All traffic is simulated. Documentation IPs only (203.0.113.x). Test nothing without written permission.