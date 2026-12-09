/* Scene settings: a pinned panel owned by the topbar "Scene" button.
   Opens on load, stays open while you adjust, closes only on the button, its ✕, or Esc.
   The page's authored #scene-lab strip is adopted into the panel (never left under the stage). */
import { toast } from "./ui.js";
import { audio } from "./audio.js";

const KEY = "trace.lab";
const OPEN_KEY = "trace.scene.open";
const $ = (id) => document.getElementById(id);

const SLIDERS = [
  {
    id: "lab-glow",
    def: 1,
    fmt: (v) => v.toFixed(2),
    apply: (s, v) => s.setGlow(v),
  },
  {
    id: "lab-dust",
    def: 0.7,
    fmt: (v) => Math.round(v * 100) + "%",
    apply: (s, v) => s.setDust(v),
  },
  {
    id: "lab-light",
    def: 1,
    fmt: (v) => v.toFixed(2),
    apply: (s, v) => s.setLight(v),
  },
  {
    id: "lab-zoom",
    def: 1,
    fmt: (v) => v.toFixed(2) + "×",
    apply: (s, v) => s.setZoom(v),
  },
];
const TOGGLES = [
  { id: "lab-grid", def: true, apply: (s, v) => s.setGrid(v) },
  { id: "lab-xray", def: false, apply: (s, v) => s.setXray(v) },
];
const PRESETS = [
  {
    name: "Blueprint",
    glow: 0.85,
    dust: 0.5,
    light: 1.15,
    zoom: 1,
    grid: true,
    xray: true,
  },
  {
    name: "Neon",
    glow: 1.7,
    dust: 0.9,
    light: 1.2,
    zoom: 1.05,
    grid: true,
    xray: false,
  },
  {
    name: "Calm",
    glow: 0.55,
    dust: 0.2,
    light: 0.85,
    zoom: 0.92,
    grid: false,
    xray: false,
  },
  {
    name: "Cinema",
    glow: 1.3,
    dust: 1,
    light: 0.6,
    zoom: 1.25,
    grid: true,
    xray: false,
  },
];

const ICON_SLIDERS = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.3"/><circle cx="9" cy="17" r="2.3"/></svg>`;
const ICON_X = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const ICON_REPLAY = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 107.5-7.5c-2.8 0-5.2 1.5-6.5 3.7"/><path d="M5 3.5v4.8h4.8"/></svg>`;
const ICON_DICE = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.3" fill="currentColor"/><circle cx="15" cy="15" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>`;
const ICON_DOWN = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11M7.5 10.5l4.5 4.5 4.5-4.5M4.5 19.5h15"/></svg>`;

/* Used only if a page ships without the authored strip. */
function fallbackStrip() {
  const el = document.createElement("div");
  el.id = "scene-lab";
  el.className = "scene-lab";
  el.innerHTML = `
    <label class="lab-ctl">Glow<input type="range" id="lab-glow" min="0" max="2" step="0.05" value="1"><output id="lab-glow-v">1.00</output></label>
    <label class="lab-ctl">Dust<input type="range" id="lab-dust" min="0" max="1" step="0.05" value="0.7"><output id="lab-dust-v">70%</output></label>
    <label class="lab-ctl">Light<input type="range" id="lab-light" min="0.3" max="2" step="0.05" value="1"><output id="lab-light-v">1.00</output></label>
    <label class="lab-ctl">Zoom<input type="range" id="lab-zoom" min="0.6" max="1.8" step="0.02" value="1"><output id="lab-zoom-v">1.00×</output></label>
    <button class="switch" id="lab-grid" role="switch" aria-checked="true"><span class="knob"></span><span class="sw-txt">Grid</span></button>
    <button class="switch" id="lab-xray" role="switch" aria-checked="false"><span class="knob"></span><span class="sw-txt">X-ray</span></button>
    <button class="btn lab-btn" id="lab-reset">Reset view</button>
    <button class="btn lab-btn" id="lab-shot">Snapshot</button>`;
  return el;
}

export function initSceneLab() {
  const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
  let stage = null;

  /* ---- topbar button, next to sound / fullscreen / tour ---- */
  const btn = document.createElement("button");
  btn.id = "scene-toggle";
  btn.className = "btn chip-btn scene-btn";
  btn.setAttribute("aria-expanded", "true");
  btn.setAttribute("aria-controls", "scene-panel");
  btn.innerHTML = `${ICON_SLIDERS}<span class="btn-txt">Scene</span>`;
  (document.querySelector(".tb-actions") || document.body).appendChild(btn);

  /* ---- pinned panel ---- */
  const panel = document.createElement("section");
  panel.id = "scene-panel";
  panel.className = "scene-panel";
  panel.setAttribute("aria-label", "3D scene settings");
  panel.innerHTML = `
    <header class="sp-head">
      <div><strong>Scene settings</strong><small>Stays open — press Scene again to close</small></div>
      <button class="sp-close" aria-label="Close scene settings">${ICON_X}</button>
    </header>
    <div class="sp-body"></div>`;
  document.body.appendChild(panel);
  const body = panel.querySelector(".sp-body");

  /* adopt the page's strip so there is exactly one set of controls */
  const strip = $("scene-lab") || fallbackStrip();
  strip.classList.add("sp-controls");
  body.appendChild(strip);
  strip.querySelector(".lab-title")?.remove();

  /* label text nodes → grid cells */
  strip.querySelectorAll(".lab-ctl").forEach((ctl) => {
    const text = [...ctl.childNodes].find(
      (n) => n.nodeType === 3 && n.textContent.trim(),
    );
    if (text) {
      const name = document.createElement("span");
      name.className = "lab-name";
      name.textContent = text.textContent.trim();
      ctl.replaceChild(name, text);
    }
  });

  /* presets */
  const presets = document.createElement("div");
  presets.className = "sp-presets";
  presets.setAttribute("role", "group");
  presets.setAttribute("aria-label", "Scene presets");
  presets.innerHTML = PRESETS.map(
    (p, i) => `<button type="button" data-preset="${i}">${p.name}</button>`,
  ).join("");
  strip.appendChild(presets);

  /* toggles row */
  const togglesRow = document.createElement("div");
  togglesRow.className = "sp-row sp-toggles";
  TOGGLES.forEach((t) => {
    const el = $(t.id);
    if (el) togglesRow.appendChild(el);
  });
  strip.appendChild(togglesRow);

  /* actions row */
  const actions = document.createElement("div");
  actions.className = "sp-row sp-actions";
  const resetBtn = $("lab-reset"),
    shotBtn = $("lab-shot");
  const randBtn = document.createElement("button");
  randBtn.type = "button";
  randBtn.id = "lab-random";
  randBtn.className = "btn lab-btn";
  randBtn.innerHTML = `${ICON_DICE}Random`;
  randBtn.setAttribute("aria-label", "Randomize scene settings");
  if (resetBtn) {
    resetBtn.innerHTML = `${ICON_REPLAY}Reset`;
    resetBtn.setAttribute("aria-label", "Reset camera and zoom");
    actions.appendChild(resetBtn);
  }
  actions.appendChild(randBtn);
  if (shotBtn) {
    shotBtn.innerHTML = `${ICON_DOWN}Snapshot`;
    shotBtn.setAttribute("aria-label", "Download a snapshot of the scene");
    actions.appendChild(shotBtn);
  }
  strip.appendChild(actions);

  /* ---- live state ---- */
  const paintRange = (el) => {
    const min = +el.min,
      max = +el.max;
    el.style.setProperty(
      "--fill",
      ((el.value - min) / (max - min)) * 100 + "%",
    );
  };
  const persist = () => {
    const out = {};
    SLIDERS.forEach((s) => {
      const el = $(s.id);
      if (el) out[s.id] = +el.value;
    });
    TOGGLES.forEach((t) => {
      const el = $(t.id);
      if (el) out[t.id] = el.getAttribute("aria-checked") === "true";
    });
    localStorage.setItem(KEY, JSON.stringify(out));
  };
  const applyAll = () => {
    if (!stage) return;
    SLIDERS.forEach((s) => {
      const el = $(s.id);
      if (el) s.apply(stage, +el.value);
    });
    TOGGLES.forEach((t) => {
      const el = $(t.id);
      if (el) t.apply(stage, el.getAttribute("aria-checked") === "true");
    });
  };
  const setSlider = (s, v) => {
    const el = $(s.id),
      out = $(s.id + "-v");
    if (!el) return;
    el.value = v;
    if (out) out.textContent = s.fmt(+el.value);
    paintRange(el);
    if (stage) s.apply(stage, +el.value);
  };
  const setToggle = (t, on) => {
    const el = $(t.id);
    if (!el) return;
    el.setAttribute("aria-checked", on);
    if (stage) t.apply(stage, on);
  };

  SLIDERS.forEach((s) => {
    const el = $(s.id),
      out = $(s.id + "-v");
    if (!el) return;
    el.value = saved[s.id] ?? s.def;
    if (out) out.textContent = s.fmt(+el.value);
    paintRange(el);
    el.addEventListener("input", () => {
      const v = +el.value;
      if (out) out.textContent = s.fmt(v);
      paintRange(el);
      if (stage) s.apply(stage, v);
      persist();
    });
  });

  TOGGLES.forEach((t) => {
    const el = $(t.id);
    if (!el) return;
    el.setAttribute("aria-checked", saved[t.id] ?? t.def);
    el.addEventListener("click", () => {
      const on = el.getAttribute("aria-checked") !== "true";
      el.setAttribute("aria-checked", on);
      if (stage) t.apply(stage, on);
      persist();
      audio.play("click");
    });
  });

  presets.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = PRESETS[+b.dataset.preset];
      setSlider(SLIDERS[0], p.glow);
      setSlider(SLIDERS[1], p.dust);
      setSlider(SLIDERS[2], p.light);
      setSlider(SLIDERS[3], p.zoom);
      setToggle(TOGGLES[0], p.grid);
      setToggle(TOGGLES[1], p.xray);
      presets
        .querySelectorAll("button")
        .forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      persist();
      audio.play("gate");
      toast(`Scene preset: ${p.name}.`);
    }),
  );

  resetBtn?.addEventListener("click", () => {
    setSlider(SLIDERS[3], 1);
    stage?.resetCamera();
    persist();
    audio.play("click");
    toast(
      stage?.mode === "2d" ? "View reset (2D mode)." : "Camera and zoom reset.",
    );
  });

  randBtn.addEventListener("click", () => {
    const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) * 100) / 100;
    setSlider(SLIDERS[0], rnd(0.4, 1.9));
    setSlider(SLIDERS[1], rnd(0.1, 1));
    setSlider(SLIDERS[2], rnd(0.5, 1.7));
    setSlider(SLIDERS[3], rnd(0.8, 1.5));
    setToggle(TOGGLES[0], Math.random() > 0.3);
    setToggle(TOGGLES[1], Math.random() > 0.6);
    presets.querySelectorAll("button").forEach((x) => x.classList.remove("on"));
    persist();
    audio.play("good");
    toast("Scene randomized — every control updated live.");
  });

  shotBtn?.addEventListener("click", () => {
    if (!stage) {
      toast("Scene is still booting.");
      return;
    }
    const shot = stage.snapshot();
    if (!shot) {
      toast("Snapshot unavailable in this browser.");
      return;
    }
    const a = document.createElement("a");
    a.href = shot.url;
    a.download = shot.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (shot.revoke) setTimeout(() => URL.revokeObjectURL(shot.url), 4000);
    audio.play("good");
    toast("Blueprint snapshot saved.");
  });

  /* ---- open / close: pinned, never dismissed by outside clicks ---- */
  let open = localStorage.getItem(OPEN_KEY) !== "0";
  function place() {
    const r = btn.getBoundingClientRect();
    const w = panel.offsetWidth || 288;
    const left = Math.min(Math.max(12, r.right - w), innerWidth - w - 12);
    panel.style.left = left + "px";
    panel.style.top = r.bottom + 10 + "px";
    panel.style.maxHeight = Math.max(220, innerHeight - r.bottom - 26) + "px";
    panel.style.setProperty(
      "--caret",
      Math.max(16, Math.min(w - 16, r.left + r.width / 2 - left)) + "px",
    );
  }
  function setOpen(v) {
    open = v;
    panel.classList.toggle("open", v);
    btn.classList.toggle("on", v);
    btn.setAttribute("aria-expanded", String(v));
    localStorage.setItem(OPEN_KEY, v ? "1" : "0");
    if (v) place();
  }
  btn.addEventListener("click", () => {
    setOpen(!open);
    audio.play("click");
  });
  panel.querySelector(".sp-close").addEventListener("click", () => {
    setOpen(false);
    audio.play("click");
    btn.focus();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open) {
      setOpen(false);
      btn.focus();
    }
  });
  addEventListener("resize", () => {
    if (open) place();
  });
  document.addEventListener("fullscreenchange", () => {
    if (open) setTimeout(place, 60);
  });

  setOpen(open);
  requestAnimationFrame(place);

  return {
    attach(s) {
      stage = s;
      applyAll();
      if (open) place();
    },
  };
}
