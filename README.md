# TRACE — Footprinting Explainer

Live: **01 Enumeration Principles** · **02 Enumeration Methodology** · **03 Domain Information** · **04 Cloud Resources**.

## Run

    python3 -m http.server 8000     # http://localhost:8000

## Behaviour rules

- Nothing plays on load. The learner presses Play (or the big start pill in the viewport).
- **Drift** = ambient life (on). **Orbit** = camera turntable (off).
- **Scene settings** live in a pinned panel opened by the topbar _Scene_ button, beside Sound / Fullscreen / Tour.
  It opens on load, stays open while you adjust, and closes only via the button, its ✕, or Esc.
- Compact control deck: transport, time read-out, speed, Labels · Trails · Drift · Orbit, High/Eco.

## Scenes

`edge` (01) · `tower` (02) · `domain` (03) · `cloud` (04, provider region with buckets, SaaS tenant, orphan CNAME).

## Add a lesson

1. Copy `pages/cloud-resources.html` → `pages/<slug>.html`.
2. Add `css/<slug>.css` + `js/lessons/<slug>.js`.
3. Give the item an `href` in `js/core/nav.js`. Sidebar, progress **and the prev/next pager** update themselves.

## Before going public

Swap `assets/logo.svg`; replace `https://trace-explainer.app` in HTML, robots.txt, sitemap.xml.

## Shortcuts

Space · ←/→ step · T terminal · M mute · F fullscreen · Esc close

## Ethics

Simulated traffic only · documentation IPs 203.0.113.x / 198.51.100.x · enumerate the asset, never the platform.
