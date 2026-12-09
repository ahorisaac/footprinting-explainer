/* Scene lab: nine live blueprint tools, always visible under the viewport. */
import { toast } from "./ui.js";
import { audio } from "./audio.js";

const KEY = "trace.lab";
const $ = (id) => document.getElementById(id);

export function initSceneLab() {
  const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
  let stage = null;

  const sliders = [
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
  const toggles = [
    { id: "lab-grid", def: true, apply: (s, v) => s.setGrid(v) },
    { id: "lab-xray", def: false, apply: (s, v) => s.setXray(v) },
  ];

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
    sliders.forEach((s) => (out[s.id] = +$(s.id).value));
    toggles.forEach(
      (t) => (out[t.id] = $(t.id).getAttribute("aria-checked") === "true"),
    );
    localStorage.setItem(KEY, JSON.stringify(out));
  };
  const applyAll = () => {
    if (!stage) return;
    sliders.forEach((s) => s.apply(stage, +$(s.id).value));
    toggles.forEach((t) =>
      t.apply(stage, $(t.id).getAttribute("aria-checked") === "true"),
    );
  };

  sliders.forEach((s) => {
    const el = $(s.id),
      out = $(s.id + "-v");
    if (!el) return;
    el.value = saved[s.id] ?? s.def;
    out.textContent = s.fmt(+el.value);
    paintRange(el);
    el.addEventListener("input", () => {
      const v = +el.value;
      out.textContent = s.fmt(v);
      paintRange(el);
      stage?.[s.apply.name] ? null : s.apply(stage, v);
      if (stage) s.apply(stage, v);
      persist();
    });
  });

  toggles.forEach((t) => {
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

  $("lab-reset")?.addEventListener("click", () => {
    const z = $("lab-zoom");
    z.value = 1;
    $("lab-zoom-v").textContent = "1.00×";
    paintRange(z);
    stage?.setZoom(1);
    stage?.resetCamera();
    persist();
    audio.play("click");
    toast(
      stage?.mode === "2d" ? "View reset (2D mode)." : "Camera and zoom reset.",
    );
  });

  $("lab-shot")?.addEventListener("click", () => {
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

  return {
    attach(s) {
      stage = s;
      applyAll();
    },
  };
}
