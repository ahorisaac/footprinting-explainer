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
    body: "Watch it type in real time. Drag the title bar to detach it, ⧉ copies, — hides it. The top-bar chip brings it back.",
  },
  {
    sel: "#viewport",
    title: "The wire",
    body: "Drag to orbit, scroll to zoom. Each glowing packet is a real request — green replies mean proof of life.",
  },
  {
    sel: "#deck",
    title: "Mission control",
    body: "Play, pause, stop, step, scrub and speed. Toggle Labels, Trails and camera Drift; Eco mode saves battery.",
  },
  {
    sel: "#feed",
    title: "Mission log",
    body: "Every line is timestamped narration. Click any line to jump the whole simulation to that moment.",
  },
  {
    sel: "#study",
    title: "Make it stick",
    body: "Principle cards, memory hooks and a two-question checkpoint. Cards glow as the simulation proves each principle.",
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

  function pick(sel, alt) {
    const el = document.querySelector(sel);
    if (el && el.getClientRects().length && !el.hidden) return el;
    return alt ? document.querySelector(alt) : null;
  }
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
    let x = Math.min(Math.max(12, r.left), innerWidth - pw - 12);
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

  /* first visit: gentle auto-offer */
  if (!localStorage.getItem("trace.tour")) setTimeout(open, 1600);
}
