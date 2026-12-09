/* Lesson 01 · Enumeration Principles
   Story: Acme Corp, authorized test. Three acts → three principles. */
import { initNav } from "../core/nav.js";
import { initTooltips, initTopbar, initReveal, toast } from "../core/ui.js";
import { audio } from "../core/audio.js";
import { Terminal } from "../core/terminal.js";
import { initTour } from "../core/tour.js";
import { createStage } from "../core/stage.js";

window.__TRACE_READY = true;
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COL = {
  cyan: 0x2ce8d5,
  mint: 0x46f2a6,
  violet: 0x9d7bff,
  amber: 0xffc24d,
  red: 0xff5470,
};

/* ---------- timeline: one idea per step ---------- */
const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    term: {
      cmd: "# scope: acme-corp.example · written authorization ✔",
      outAt: 3.4,
      out: [
        {
          t: "# everything here is simulated — authorized targets only",
          c: "dim",
        },
      ],
    },
    feed: 'Acme Corp signed the contract. Your <button class="term" data-term="scope">scope</button>: <code>acme-corp.example</code>. One target, written permission.',
    pent: { ex: 0, why: "Just reading the contract. Zero traffic." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Serving customers, unaware of you.",
      log: "—",
    },
  },

  {
    title: "Look past the surface",
    dur: 9,
    term: {
      cmd: "curl -sI https://acme-corp.example",
      outAt: 12.2,
      out: [
        { t: "HTTP/2 200", c: "ok" },
        { t: "server: nginx/1.18", c: "out" },
        { t: "x-powered-by: PHP/7.4.3", c: "out" },
        { t: "content-type: text/html; charset=utf-8", c: "out" },
      ],
    },
    feed: '<code>curl -sI</code> fetches only the <button class="term" data-term="headers">headers</button> — the server\u2019s ID card. No pages, no noise.',
    pent: { ex: 1, why: "One polite request — looks like any visitor." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Handed out its headers to anyone who asks.",
      log: "GET / · 200 · src 203.0.113.99",
    },
  },

  {
    title: "The hidden clue",
    dur: 7,
    hl: [2],
    feed: '<strong>PHP 7.4</strong> is <button class="term" data-term="eol">end-of-life</button>: no more patches. The homepage hides it; the headers don\u2019t.',
    pent: { ex: 1, why: "Still just one request in their log." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Still only serving headers. Nothing alarming — yet.",
      log: "GET / · 200 · src 203.0.113.99",
    },
  },

  {
    title: "Silence is data",
    dur: 9,
    term: {
      cmd: "curl -sI --max-time 5 https://dev.acme-corp.example",
      outAt: 29.6,
      out: [
        {
          t: "curl: (28) Connection timed out after 5001 milliseconds",
          c: "warn",
        },
      ],
    },
    feed: 'You <button class="term" data-term="probe">probe</button> the hidden <code>dev</code> host. Nothing comes back — not even a refusal.',
    pent: {
      ex: 3,
      why: "Direct probe — the firewall wrote your IP into its log.",
    },
    target: {
      st: "drop",
      state: "DROP",
      text: "Firewall ate the probe. Said nothing.",
      log: "DROP dev · src 203.0.113.99 · logged",
    },
  },

  {
    title: "Read the silence",
    dur: 7,
    feed: '<button class="term" data-term="filtered">Silence</button> means <strong>filtered</strong>. Refused means closed. A reply means alive. Three different clues.',
    pent: { ex: 3, why: "Loud, but legal — it\u2019s inside the scope." },
    target: {
      st: "silent",
      state: "SILENT",
      text: "Still silent. The silence itself is the clue.",
      log: "DROP dev · src 203.0.113.99 · logged",
    },
  },

  {
    title: "Ask elsewhere",
    dur: 9,
    term: {
      cmd: "whois acme-corp.example",
      outAt: 44.1,
      out: [
        { t: "Registrar: ExampleNic LLC", c: "out" },
        { t: "Name Server: ns1.acme-corp.example", c: "key" },
        { t: "Name Server: ns2.acme-corp.example", c: "key" },
        { t: "Registrant Organization: Acme Corp", c: "out" },
      ],
    },
    feed: '<code>whois</code> asks <strong>public records</strong>, not Acme. <button class="term" data-term="passive">Passive</button>: their servers never see your IP.',
    pent: { ex: 1, why: "Passive lookup — your IP never reaches Acme." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "No contact. You asked the library, not them.",
      log: "—",
    },
  },

  {
    title: "Debrief",
    dur: 7,
    feed: "Three questions beat a hundred tools: <strong>What do I see? What is hidden? Where else can I look?</strong>",
    pent: { ex: 1, why: "Notebook full. Exposure low." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Never knew how much you learned.",
      log: "—",
    },
  },

  {
    title: "Pentester rule #1",
    dur: 5,
    feed: "<strong>Pentester rule #1 — enumerate with questions, not just tools.</strong> Log every answer, including the silences.",
    pent: { ex: 1, why: "Ready for Lesson 02: the methodology." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Simulation complete.",
      log: "—",
    },
  },
];
let acc = 0;
STEPS.forEach((s) => {
  s.start = acc;
  acc += s.dur;
});
const DURATION = acc;

/* packet + effect events (absolute seconds, scrub-safe) */
const EVENTS = [
  {
    k: "packet",
    t0: 8.4,
    t1: 9.9,
    from: "pent",
    to: "web",
    color: COL.cyan,
    label: "GET headers",
    snd: "send",
  },
  { k: "gate", t0: 9.05, snd: "gate" },
  {
    k: "packet",
    t0: 10.6,
    t1: 12.1,
    from: "web",
    to: "pent",
    color: COL.mint,
    label: "200 · nginx · PHP/7.4",
    snd: "reply",
  },
  { k: "pulse", t0: 15.6, at: "web", color: COL.amber, snd: "tick" },
  {
    k: "packet",
    t0: 24.8,
    t1: 26.3,
    from: "pent",
    to: "fw",
    color: COL.violet,
    label: "probe dev",
    snd: "send",
  },
  { k: "ripple", t0: 26.3, at: "fw", color: COL.red, snd: "drop" },
  { k: "pulse", t0: 26.8, at: "fw", color: COL.amber, snd: "tick" },
  {
    k: "packet",
    t0: 40.2,
    t1: 41.8,
    from: "pent",
    to: "rec",
    color: COL.cyan,
    label: "whois query",
    snd: "send",
  },
  {
    k: "packet",
    t0: 42.4,
    t1: 44.0,
    from: "rec",
    to: "pent",
    color: COL.mint,
    label: "registrar · NS · org",
    snd: "reply",
  },
  { k: "pulse", t0: 47.6, at: "pent", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 48.4, at: "fw", color: COL.amber, snd: "tick" },
  { k: "pulse", t0: 49.2, at: "rec", color: COL.violet, snd: "tick" },
];

/* ---------- boot shared shell ---------- */
initNav();
initTooltips();
initTopbar();

/* ---------- mission log ---------- */
const feedEl = document.getElementById("feed");
const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
STEPS.forEach((s, i) => {
  const li = document.createElement("li");
  li.innerHTML = `<button class="feed-line" data-t="${s.start}">
    <span class="f-num">${String(i + 1).padStart(2, "0")}</span>
    <span class="f-time">${fmt(s.start)}</span><span class="f-text">${s.feed}</span></button>`;
  li.querySelector("button").addEventListener("click", () => {
    seek(s.start + 0.001);
    audio.play("click");
  });
  feedEl.appendChild(li);
});
const feedLis = [...feedEl.children];

/* ---------- terminal ---------- */
const terminal = new Terminal(document.getElementById("terminal-slot"), STEPS);

/* ---------- playback state ---------- */
const prefs = JSON.parse(localStorage.getItem("trace.prefs") || "{}");
const state = {
  T: 0,
  lastT: 0,
  playing: false,
  ended: false,
  speed: prefs.speed ?? 1,
  scrubbing: false,
  stepIdx: -1,
};
const savePrefs = () =>
  localStorage.setItem(
    "trace.prefs",
    JSON.stringify({
      speed: state.speed,
      labels: swLabels.getAttribute("aria-checked") === "true",
      trails: swTrails.getAttribute("aria-checked") === "true",
      drift: swDrift.getAttribute("aria-checked") === "true",
      quality: qEco.classList.contains("on") ? "eco" : "high",
    }),
  );

const $ = (id) => document.getElementById(id);
const scrubber = $("scrubber"),
  timeEl = $("time"),
  stepChip = $("step-chip"),
  stepTitle = $("step-title"),
  playIcon = $("play-icon"),
  playBtn = $("btn-play"),
  speedSel = $("speed"),
  swLabels = $("sw-labels"),
  swTrails = $("sw-trails"),
  swDrift = $("sw-drift"),
  qHigh = $("q-high"),
  qEco = $("q-eco");
scrubber.max = DURATION;
speedSel.value = String(state.speed);

const stepAt = (T) => {
  let i = 0;
  while (i < STEPS.length - 1 && T >= STEPS[i + 1].start) i++;
  return i;
};

function paintPlay() {
  playIcon.setAttribute(
    "href",
    state.ended ? "#i-replay" : state.playing ? "#i-pause" : "#i-play",
  );
  playBtn.setAttribute(
    "aria-label",
    state.ended ? "Replay" : state.playing ? "Pause" : "Play",
  );
}
function play() {
  if (state.ended) {
    state.T = 0;
    state.lastT = 0;
    state.ended = false;
  }
  state.playing = true;
  audio.unlock();
  audio.ambience(true);
  paintPlay();
}
function pause() {
  state.playing = false;
  audio.ambience(false);
  paintPlay();
}
function stop() {
  pause();
  state.ended = false;
  seek(0);
  paintPlay();
}
function seek(t) {
  state.T = state.lastT = Math.max(0, Math.min(DURATION, t));
  state.ended = state.T >= DURATION;
  syncDom(state.T, true);
  paintPlay();
}

/* ---------- DOM sync (only writes on change) ---------- */
const pentMeter = $("pent-meter"),
  pentLevel = $("pent-level"),
  pentWhy = $("pent-why"),
  actorPent = $("actor-pent"),
  actorTarget = $("actor-target"),
  tState = $("target-state"),
  tText = $("target-text"),
  tLog = $("target-log"),
  ruleBanner = $("rule-banner"),
  pCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};

function syncDom(T, force = false) {
  const i = stepAt(T),
    s = STEPS[i];
  /* time + scrubber every frame (cheap) */
  if (!state.scrubbing) {
    scrubber.value = T;
    scrubber.style.setProperty("--fill", (T / DURATION) * 100 + "%");
  }
  const tStr = `${fmt(T)} / ${fmt(DURATION)}`;
  if (timeEl.textContent !== tStr) timeEl.textContent = tStr;

  if (i !== state.stepIdx || force) {
    const prevIdx = state.stepIdx;
    state.stepIdx = i;
    stepChip.textContent = `${String(i + 1).padStart(2, "0")}/${String(STEPS.length).padStart(2, "0")}`;
    stepTitle.textContent = s.title;
    /* actors */
    pentMeter.className = "meter ex-" + s.pent.ex;
    pentLevel.textContent = LEVELS[s.pent.ex];
    pentWhy.textContent = s.pent.why;
    actorTarget.className = "actor st-" + s.target.st;
    tState.textContent = s.target.state;
    tText.textContent = s.target.text;
    tLog.textContent = "log: " + s.target.log;
    if (prevIdx !== -1 && prevIdx !== i) {
      bump(actorPent);
      bump(actorTarget);
      if (state.playing) audio.play("tick");
    }
    /* feed highlight + gentle autoscroll */
    feedLis.forEach((li, k) => {
      li.classList.toggle("now", k === i);
      li.classList.toggle("done", k < i);
    });
    const li = feedLis[i];
    feedEl.scrollTo({
      top: li.offsetTop - feedEl.clientHeight / 2 + li.clientHeight / 2,
      behavior: REDUCED ? "auto" : "smooth",
    });
    /* study cards light up as principles get proven */
    pCards.forEach((c) => {
      const n = +c.dataset.principle;
      c.classList.toggle("lit", T >= STEPS[{ 1: 1, 2: 3, 3: 5 }[n]].start);
    });
    ruleBanner.classList.toggle("lit", i === STEPS.length - 1);
  }
  terminal.render(T, s);
}

/* ---------- per-frame tick: advance T, fire event sounds ---------- */
function tick(dt) {
  if (state.playing) {
    state.T += dt * state.speed;
    if (state.T >= DURATION) {
      state.T = DURATION;
      state.playing = false;
      state.ended = true;
      audio.ambience(false);
      paintPlay();
    }
    for (const ev of EVENTS)
      if (ev.snd && state.lastT < ev.t0 && ev.t0 <= state.T) audio.play(ev.snd);
    state.lastT = state.T;
  }
  syncDom(state.T);
  return state.T;
}

/* ---------- deck wiring ---------- */
playBtn.addEventListener("click", () => {
  state.playing ? pause() : play();
  audio.play("click");
});
$("btn-stop").addEventListener("click", () => {
  stop();
  audio.play("click");
});
$("btn-next").addEventListener("click", () => {
  const i = stepAt(state.T);
  seek(i < STEPS.length - 1 ? STEPS[i + 1].start + 0.001 : DURATION);
  audio.play("click");
});
$("btn-prev").addEventListener("click", () => {
  const i = stepAt(state.T);
  seek(
    state.T - STEPS[i].start > 1.5
      ? STEPS[i].start + 0.001
      : STEPS[Math.max(0, i - 1)].start + 0.001,
  );
  audio.play("click");
});
scrubber.addEventListener("pointerdown", () => (state.scrubbing = true));
addEventListener("pointerup", () => (state.scrubbing = false));
scrubber.addEventListener("input", () => {
  seek(parseFloat(scrubber.value));
  scrubber.style.setProperty("--fill", (state.T / DURATION) * 100 + "%");
});
speedSel.addEventListener("change", () => {
  state.speed = parseFloat(speedSel.value);
  savePrefs();
});

let stage = null;
function bindSwitch(btn, apply, def) {
  const init = prefs[btn.id.replace("sw-", "")] ?? def;
  btn.setAttribute("aria-checked", init);
  apply(init);
  btn.addEventListener("click", () => {
    const on = btn.getAttribute("aria-checked") !== "true";
    btn.setAttribute("aria-checked", on);
    apply(on);
    savePrefs();
    audio.play("click");
  });
}
bindSwitch(swLabels, (b) => stage?.setLabels(b), true);
bindSwitch(swTrails, (b) => stage?.setTrails(b), true);
bindSwitch(swDrift, (b) => stage?.setDrift(b), !REDUCED);
function setQuality(q) {
  qHigh.classList.toggle("on", q === "high");
  qEco.classList.toggle("on", q === "eco");
  qHigh.setAttribute("aria-pressed", q === "high");
  qEco.setAttribute("aria-pressed", q === "eco");
  stage?.setQuality(q);
  savePrefs();
}
qHigh.addEventListener("click", () => {
  setQuality("high");
  audio.play("click");
});
qEco.addEventListener("click", () => {
  setQuality("eco");
  audio.play("click");
});
$("cam-reset").addEventListener("click", () => {
  stage?.resetCamera();
  toast(stage?.mode === "2d" ? "Camera is fixed in 2D mode." : "Camera reset.");
  audio.play("click");
});

/* ---------- quiz ---------- */
let score = 0,
  answered = 0;
const scoreEl = $("quiz-score");
document.querySelectorAll(".q").forEach((q) => {
  const correct = q.dataset.correct;
  q.querySelectorAll("[data-opt]").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (q.dataset.done) return;
      q.dataset.done = "1";
      answered++;
      const pick = btn.dataset.opt,
        good = pick === correct;
      q.querySelectorAll("[data-opt]").forEach((b) => {
        b.disabled = true;
        if (b.dataset.opt === correct) b.classList.add("good");
      });
      if (!good) btn.classList.add("bad");
      else score++;
      q.querySelector(".q-why").hidden = false;
      scoreEl.textContent = `${score} / 2`;
      audio.play(good ? "good" : "bad");
      if (answered === 2)
        toast(
          score === 2
            ? "Checkpoint cleared — mindset acquired. ✔"
            : "Review the field notes and try again.",
        );
    }),
  );
});
$("quiz-reset").addEventListener("click", () => {
  score = 0;
  answered = 0;
  scoreEl.textContent = "0 / 2";
  document.querySelectorAll(".q").forEach((q) => {
    delete q.dataset.done;
    q.querySelector(".q-why").hidden = true;
    q.querySelectorAll("[data-opt]").forEach((b) => {
      b.disabled = false;
      b.classList.remove("good", "bad");
    });
  });
  audio.play("click");
});

/* ---------- next lesson (locked) ---------- */
$("next-lesson").addEventListener("click", (e) => {
  e.preventDefault();
  toast("Lesson 02 is in the lab — the sidebar lights up when it ships.");
});

/* ---------- actor art: playful feedback ---------- */
document.querySelectorAll(".actor-art").forEach((a) =>
  a.addEventListener("click", () => {
    bump(a.closest(".actor"));
    audio.play("click");
  }),
);

/* ---------- keyboard ---------- */
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input,select,textarea,button,a")) return;
  if (e.code === "Space") {
    e.preventDefault();
    state.playing ? pause() : play();
  }
  if (e.key === "ArrowRight") $("btn-next").click();
  if (e.key === "ArrowLeft") $("btn-prev").click();
  if (e.key.toLowerCase() === "t") terminal.toggle();
  if (e.key.toLowerCase() === "m") $("sound-toggle").click();
  if (e.key.toLowerCase() === "f") $("fs-toggle").click();
});

/* ---------- tour (pauses playback while guiding) ---------- */
let wasPlaying = false;
initTour({
  onOpen() {
    wasPlaying = state.playing;
    pause();
  },
  onClose() {
    if (wasPlaying) play();
  },
});

/* ---------- stage + loop ---------- */
(async () => {
  stage = await createStage($("viewport"), $("stage-labels"), EVENTS, {
    reducedMotion: REDUCED,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · ACME EDGE"
      : "2D FALLBACK · WEBGL UNAVAILABLE";
  /* re-apply current switch/quality state to the fresh stage */
  stage.setLabels(swLabels.getAttribute("aria-checked") === "true");
  stage.setTrails(swTrails.getAttribute("aria-checked") === "true");
  stage.setDrift(swDrift.getAttribute("aria-checked") === "true");
  stage.setQuality(qEco.classList.contains("on") ? "eco" : "high");
  stage.startLoop(tick);
  addEventListener("pagehide", () => stage.dispose(), { once: true });
})();

/* ---------- first paint + gentle autostart ---------- */
syncDom(0, true);
paintPlay();
initReveal();
if (!REDUCED)
  setTimeout(() => {
    if (!state.playing && state.T === 0) play();
  }, 900);
