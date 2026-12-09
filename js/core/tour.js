/* Guided tour of the controls. Auto-offers once; replayable from the topbar. */
import { audio } from "./audio.js";

const STEPS = [
  {
    sel: "#sidebar",
    alt: "#sb-open",
    title: "Your map",
    body: "Every lesson lives here, grouped like the curriculum. Collapse it with the chevron; locked lessons unlock as they ship.",
  },
  {
    sel: "#terminal",
    alt: "#term-restore",
    title: "The command",
    body: "Watch it type in real time — the pentester\u2019s keyboard presses along. Drag the title bar to detach, ⧉ copies, — hides it.",
  },
  {
    sel: "#viewport",
    title: "The live blueprint",
    body: "Drag to orbit, scroll to zoom. It never spins on its own: turn on Orbit only if you want a slow turntable.",
  },
  {
    sel: "#scene-lab",
    title: "Scene lab",
    body: "Nine live tools: Glow, Dust, Light, Zoom, Grid, X-ray, Reset view and Snapshot. X-ray makes every device see-through.",
  },
  {
    sel: "#deck",
    title: "Mission control",
    body: "Play, pause, stop, step, scrub and speed. Labels, Trails, Drift (ambient life) and Orbit (camera spin) are separate.",
  },
  {
    sel: "#feed",
    title: "Mission log",
    body: "Every line is timestamped narration. Click any line to jump the whole simulation to that moment.",
  },
  {
    sel: "#study",
    title: "Make it stick",
    body: "Cards, memory hooks and a checkpoint quiz. They light up as the simulation proves each idea.",
  },
  {
    sel: "#sound-toggle",
    title: "Sound & fullscreen",
    body: "Sounds mirror the packets you see. Mute everything here; the next button enters fullscreen.",
  },
];

export function initTour({ onOpen, onClose } = {}) {
  const spot = document.createElement("div");
  spot.id = "tour-spot";
  spot.hidden = true;
  const pop = document.createElement("div");
  pop.id = "tour-pop";
  pop.hidden = true;
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Control tour");
  document.body.append(spot, pop);
  let idx = 0,
    active = false,
    target = null;

  const pick = (sel, alt) => {
    const el = document.querySelector(sel);
    if (el && el.getClientRects().length && !el.hidden) return el;
    return alt ? document.querySelector(alt) : null;
  };
  function place() {
    if (!active || !target) return;
    const r = target.getBoundingClientRect();
    Object.assign(spot.style, {
      left: r.left - 6 + "px",
      top: r.top - 6 + "px",
      width: r.width + 12 + "px",
      height: r.height + 12 + "px",
    });
    const pw = pop.offsetWidth,
      ph = pop.offsetHeight;
    const x = Math.min(Math.max(12, r.left), innerWidth - pw - 12);
    let y = r.bottom + 16;
    if (y + ph > innerHeight - 12) y = Math.max(12, r.top - ph - 16);
    pop.style.left = x + "px";
    pop.style.top = y + "px";
  }
  function show(i) {
    idx = i;
    const s = STEPS[i];
    target = pick(s.sel, s.alt);
    if (!target) {
      next();
      return;
    }
    target.scrollIntoView({ block: "center", behavior: "smooth" });
    pop.innerHTML = `
      <h3>${s.title}</h3><p>${s.body}</p>
      <div class="tour-dots">${STEPS.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
      <div class="tour-nav">
        <button class="skip">Skip</button>
        ${i > 0 ? '<button class="btn back">Back</button>' : ""}
        <button class="btn next">${i === STEPS.length - 1 ? "Done" : "Next"}</button>
      </div>`;
    pop.querySelector(".skip").onclick = close;
    pop.querySelector(".back")?.addEventListener("click", () => {
      audio.play("click");
      show(idx - 1);
    });
    pop.querySelector(".next").onclick = next;
    setTimeout(place, 380);
    place();
  }
  function next() {
    audio.play("click");
    idx < STEPS.length - 1 ? show(idx + 1) : close();
  }
  function open() {
    if (active) return;
    active = true;
    spot.hidden = pop.hidden = false;
    onOpen?.();
    show(0);
  }
  function close() {
    active = false;
    spot.hidden = pop.hidden = true;
    localStorage.setItem("trace.tour", "done");
    onClose?.();
  }

  document.getElementById("tour-btn").addEventListener("click", open);
  addEventListener("resize", place);
  addEventListener("scroll", place, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (!active) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft" && idx > 0) show(idx - 1);
  });

  if (!localStorage.getItem("trace.tour")) setTimeout(open, 1600);
}
