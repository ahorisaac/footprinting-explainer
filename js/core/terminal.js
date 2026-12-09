/* Draggable, detachable, hideable terminal. Rendering is a pure function of T. */
import { toast } from "./ui.js";
import { audio } from "./audio.js";

const CPS = 26;

export class Terminal {
  constructor(slot, steps, { title = "trace@kali: ~/acme — zsh" } = {}) {
    this.steps = steps;
    this.mode = "docked";
    this.hidden = false;
    this.lastHtml = "";
    this.ownerCmd = "";
    this.restoreBtn = document.getElementById("term-restore");

    this.el = document.createElement("section");
    this.el.id = "terminal";
    this.el.className = "terminal docked";
    this.el.setAttribute("aria-label", "Command terminal");
    this.el.innerHTML = `
      <header class="t-bar">
        <span class="t-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="t-title">${title}</span>
        <span class="t-grip" aria-hidden="true"><svg class="icon"><use href="#i-grip"/></svg></span>
        <div class="t-actions">
          <button data-act="copy"  data-tip="Copy current command" aria-label="Copy command"><svg class="icon"><use href="#i-copy"/></svg></button>
          <button data-act="float" data-tip="Detach / dock" aria-label="Detach or dock terminal"><svg class="icon"><use href="#i-float"/></svg></button>
          <button data-act="hide"  data-tip="Hide terminal" aria-label="Hide terminal"><svg class="icon"><use href="#i-min"/></svg></button>
        </div>
      </header>
      <div class="t-body"><pre class="t-line" style="margin:0;font:inherit;white-space:pre-wrap"><span class="t-prompt">➜</span><span id="t-cmd"></span><span class="t-cursor"></span></pre><div id="t-out" class="t-out"></div></div>`;
    slot.appendChild(this.el);

    this.ph = document.createElement("div");
    this.ph.style.height = "0px";
    slot.appendChild(this.ph);

    this.cmdEl = this.el.querySelector("#t-cmd");
    this.outEl = this.el.querySelector("#t-out");
    this.bodyEl = this.el.querySelector(".t-body");
    this.bar = this.el.querySelector(".t-bar");

    this.el
      .querySelectorAll("[data-act]")
      .forEach((b) =>
        b.addEventListener("click", () => this.action(b.dataset.act)),
      );
    this.restoreBtn.addEventListener("click", () => this.toggleHidden(false));
    this.initDrag();
    addEventListener("resize", () => {
      if (this.mode === "floating") this.clamp();
    });
  }

  owner(T) {
    let o = null;
    for (const s of this.steps) if (s.term && s.start <= T) o = s;
    return o;
  }

  /* true while characters are still appearing — drives the 3D keyboard */
  typing(T) {
    const o = this.owner(T);
    if (!o) return false;
    const n = Math.floor((T - o.start - 0.6) * CPS);
    return n >= 0 && n < o.term.cmd.length;
  }

  action(act) {
    audio.play("click");
    if (act === "copy") {
      navigator.clipboard
        ?.writeText(this.ownerCmd)
        .then(() => toast("Command copied to clipboard."))
        .catch(() => toast("Copy blocked by the browser."));
    }
    if (act === "float") this.mode === "docked" ? this.float() : this.dock();
    if (act === "hide") this.toggleHidden(true);
  }

  float() {
    const r = this.el.getBoundingClientRect();
    this.ph.style.height = r.height + "px";
    this.mode = "floating";
    this.el.classList.replace("docked", "floating");
    this.el.style.left = r.left + "px";
    this.el.style.top = r.top + "px";
    this.clamp();
    toast("Terminal detached — drag its title bar anywhere.");
  }
  dock() {
    this.mode = "docked";
    this.el.classList.replace("floating", "docked");
    this.el.style.left = this.el.style.top = "";
    this.ph.style.height = "0px";
  }
  toggleHidden(h) {
    this.hidden = h;
    this.el.style.display = h ? "none" : "";
    if (this.mode === "floating")
      this.ph.style.height = h
        ? "0px"
        : this.el.getBoundingClientRect().height + "px";
    this.restoreBtn.hidden = !h;
    if (h) toast("Terminal hidden — bring it back from the top bar.");
  }
  toggle() {
    this.toggleHidden(!this.hidden);
  }

  initDrag() {
    let sx,
      sy,
      ox,
      oy,
      dragging = false;
    this.bar.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      dragging = true;
      sx = e.clientX;
      sy = e.clientY;
      const r = this.el.getBoundingClientRect();
      ox = r.left;
      oy = r.top;
      this.bar.setPointerCapture(e.pointerId);
    });
    this.bar.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx,
        dy = e.clientY - sy;
      if (this.mode === "docked" && Math.hypot(dx, dy) > 6) this.float();
      if (this.mode !== "floating") return;
      this.el.style.left = ox + dx + "px";
      this.el.style.top = oy + dy + "px";
      this.clamp();
    });
    const end = () => {
      dragging = false;
    };
    this.bar.addEventListener("pointerup", end);
    this.bar.addEventListener("pointercancel", end);
  }
  clamp() {
    const r = this.el.getBoundingClientRect();
    this.el.style.left =
      Math.min(Math.max(8, r.left), innerWidth - r.width - 8) + "px";
    this.el.style.top =
      Math.min(Math.max(68, r.top), innerHeight - r.height - 8) + "px";
  }

  tokenize(cmd) {
    if (cmd.startsWith("#")) return [{ t: cmd, c: "tk-com" }];
    return cmd.split(" ").map((w, i) => ({
      t: w + " ",
      c:
        i === 0
          ? "tk-cmd"
          : w.startsWith("-")
            ? "tk-flag"
            : /https?:|acme|example|\d+\.\d+|\/etc\//.test(w)
              ? "tk-url"
              : "tk-arg",
    }));
  }

  render(T, currentStep) {
    const owner = this.owner(T);
    if (!owner) return;
    this.ownerCmd = owner.term.cmd;

    const typed = Math.max(
      0,
      Math.min(
        owner.term.cmd.length,
        Math.floor((T - owner.start - 0.6) * CPS),
      ),
    );
    let budget = typed,
      cmdHtml = "";
    for (const tk of this.tokenize(owner.term.cmd)) {
      if (budget <= 0) break;
      const part = tk.t.slice(0, budget);
      budget -= part.length;
      cmdHtml += `<span class="${tk.c}">${part.replace(/</g, "&lt;")}</span>`;
    }
    let outHtml = "";
    owner.term.out.forEach((line, i) => {
      if (T >= owner.term.outAt + i * 0.3) {
        const hl = currentStep.hl && currentStep.hl.includes(i) ? " c-hl" : "";
        outHtml += `<div class="c-${line.c}${hl}">${line.t.replace(/</g, "&lt;")}</div>`;
      }
    });
    const html = cmdHtml + "|" + outHtml;
    if (html === this.lastHtml) return;
    this.lastHtml = html;
    this.cmdEl.innerHTML = cmdHtml;
    this.outEl.innerHTML = outHtml;
    this.bodyEl.scrollTop = this.bodyEl.scrollHeight;
  }
}
