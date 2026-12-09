/* Lesson 02 · Enumeration Methodology — playback starts only on user action. */
import { initNav } from "../core/nav.js";
import {
  initTooltips,
  initTopbar,
  initReveal,
  initStartHint,
  toast,
} from "../core/ui.js";
import { audio } from "../core/audio.js";
import { Terminal } from "../core/terminal.js";
import { initTour } from "../core/tour.js";
import { initSceneLab } from "../core/scene-lab.js";
import { initAnatomy } from "../core/anatomy.js";
import { createStage, LAYERS } from "../core/stage.js";

window.__TRACE_READY = true;
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COL = {
  cyan: 0x2ce8d5,
  blue: 0x2d7dff,
  mint: 0x46f2a6,
  violet: 0x9d7bff,
  amber: 0xffc24d,
  red: 0xff5470,
  ice: 0xe9f4ff,
};

const REVEAL = [11.8, 21.1, 29.8, 38.1, 46.8, 56.6];
const SHELL_AT = 33.2;

const CLUES = [
  "203.0.113.10 · dev, mail, vpn subdomains",
  "80 + 443 open · 8443 filtered → firewall",
  "nginx 1.18 · OpenSSL 1.1.1f",
  "cron pulls backup.acme-corp.example",
  "(root) NOPASSWD: /usr/bin/tar",
  "Ubuntu 20.04.1 · kernel 5.4.0-42",
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# methodology: climb outside → in · six layers",
      outAt: 3.2,
      out: [
        { t: "# same order every test — no guessing, no skipping", c: "dim" },
      ],
    },
    feed: "Same target, new job. Acme is a <strong>six-layer ladder</strong>. We climb it one rung at a time, and write down what each rung gives us.",
    pent: { ex: 0, why: "Notebook open. Nothing sent yet." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Six layers. You can only see the first.",
      log: "—",
    },
  },

  {
    title: "L1 · Internet presence",
    dur: 9,
    hl: [0],
    focus: "L1",
    term: {
      cmd: "dig +short acme-corp.example",
      outAt: 12.0,
      out: [{ t: "203.0.113.10", c: "ok" }],
    },
    feed: '<button class="term" data-term="dig">dig</button> asks <strong>DNS</strong>, not Acme. Layer 1 is everything the world can already see: names, IPs, <button class="term" data-term="subdomain">subdomains</button>.',
    pent: { ex: 1, why: "Public lookup — Acme\u2019s servers never see you." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Not contacted. The registry answered for it.",
      log: "—",
    },
  },

  {
    title: "L2 · Gateway",
    dur: 9,
    hl: [3],
    focus: "L2",
    term: {
      cmd: "nmap -Pn -p 80,443,8443 203.0.113.10",
      outAt: 21.3,
      out: [
        { t: "PORT     STATE    SERVICE", c: "dim" },
        { t: "80/tcp   open     http", c: "ok" },
        { t: "443/tcp  open     https", c: "ok" },
        { t: "8443/tcp filtered https-alt", c: "warn" },
      ],
    },
    feed: 'Two doors answer, one is <button class="term" data-term="filtered">swallowed</button>. That mix is a fingerprint: a <button class="term" data-term="gateway">gateway</button> stands in front.',
    pent: { ex: 2, why: "Direct scan — the edge logged your IP." },
    target: {
      st: "log",
      state: "LOG",
      text: "Allowed 80/443, silently dropped 8443.",
      log: "SCAN 3 ports · src 203.0.113.99",
    },
  },

  {
    title: "L3 · Accessible services",
    dur: 9,
    hl: [0],
    focus: "L3",
    term: {
      cmd: "nmap -sV -p 80,443 203.0.113.10",
      outAt: 30.0,
      out: [
        { t: "80/tcp  open  http  nginx 1.18", c: "ok" },
        { t: "443/tcp open  ssl   OpenSSL 1.1.1f", c: "out" },
      ],
    },
    feed: '<code>-sV</code> asks each open door <strong>who are you?</strong> The <button class="term" data-term="banner">banner</button> gives a name and a version — your next search term.',
    pent: { ex: 3, why: "Version probes are unusual traffic. Loud." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Announced nginx 1.18 and OpenSSL 1.1.1f.",
      log: "GET / · odd User-Agent · logged",
    },
  },

  {
    title: "L4 · Processes",
    dur: 9,
    hl: [3],
    focus: "L4",
    term: {
      cmd: "ps -ef --forest",
      outAt: 38.3,
      out: [
        { t: "root      1   0  /sbin/init", c: "out" },
        { t: "www-data 812  1  nginx: worker", c: "out" },
        { t: "root    940   1  \\_ /usr/sbin/CRON", c: "key" },
        { t: "root    941 940   \\_ curl backup.acme-corp.example", c: "key" },
      ],
    },
    feed: 'Inside now. Running <button class="term" data-term="cron">jobs</button> leak a hostname nobody published: <strong>backup.acme-corp.example</strong>.',
    pent: { ex: 3, why: "Inside the box — every command is an audit entry." },
    target: {
      st: "log",
      state: "LOG",
      text: "Shell session active. Commands recorded.",
      log: "tty pts/0 · user web · ps -ef",
    },
  },

  {
    title: "L5 · Privileges",
    dur: 9,
    hl: [1],
    focus: "L5",
    term: {
      cmd: "sudo -l",
      outAt: 47.0,
      out: [
        { t: "User web may run the following commands:", c: "out" },
        { t: "    (root) NOPASSWD: /usr/bin/tar", c: "warn" },
      ],
    },
    feed: 'One lazy <button class="term" data-term="sudo">sudo</button> rule. <strong>NOPASSWD tar</strong> is a staircase to <button class="term" data-term="root">root</button> — permissions are a layer, not a detail.',
    pent: { ex: 4, why: "sudo -l is the loudest thing you can type." },
    target: {
      st: "log",
      state: "LOG",
      text: "Auth log flagged a sudo query from web.",
      log: "sudo: web : TTY=pts/0 ; COMMAND=/usr/bin/tar",
    },
  },

  {
    title: "L6 · OS setup",
    dur: 9,
    hl: [1],
    focus: "L6",
    term: {
      cmd: "cat /etc/os-release; uname -r",
      outAt: 56.8,
      out: [
        { t: 'PRETTY_NAME="Ubuntu 20.04.1 LTS"', c: "out" },
        { t: "5.4.0-42-generic", c: "warn" },
      ],
    },
    feed: 'The <button class="term" data-term="kernel">kernel</button> date-stamps the machine. Old build = missing patches = the last rung of the ladder.',
    pent: { ex: 3, why: "Quiet file reads — still logged, less alarming." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Handed over its OS build and kernel version.",
      log: "read /etc/os-release · user web",
    },
  },

  {
    title: "The whole ladder",
    dur: 7,
    focus: null,
    feed: "Six rungs, six clues, <strong>zero guessing</strong>. Each answer pointed at the next question — that is the whole method.",
    pent: { ex: 3, why: "Notebook full: one clue per layer." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Fully mapped, from the outside in.",
      log: "session closed · 6 layers enumerated",
    },
  },

  {
    title: "Pentester rule #2",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #2 — climb outside → in, one layer at a time.</strong> Never guess a layer you can enumerate.",
    pent: { ex: 3, why: "Method acquired. Next: Layer 1 in depth." },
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

const EVENTS = [
  {
    k: "packet",
    t0: 8.2,
    t1: 9.7,
    from: "pent",
    to: "rec",
    color: COL.cyan,
    label: "DNS query",
    snd: "send",
  },
  {
    k: "packet",
    t0: 10.3,
    t1: 11.8,
    from: "rec",
    to: "pent",
    color: COL.mint,
    label: "203.0.113.10",
    snd: "reply",
  },
  { k: "pulse", t0: 11.8, at: "L1", color: COL.cyan, snd: "gate" },
  {
    k: "packet",
    t0: 17.4,
    t1: 18.9,
    from: "pent",
    to: "fw",
    color: COL.violet,
    label: "SYN 80/443/8443",
    snd: "send",
  },
  { k: "gate", t0: 18.2, snd: "gate" },
  { k: "ripple", t0: 19.1, at: "fw", color: COL.red, snd: "drop" },
  {
    k: "packet",
    t0: 19.6,
    t1: 21.1,
    from: "L2",
    to: "pent",
    color: COL.mint,
    label: "open · open · filtered",
    snd: "reply",
  },
  { k: "pulse", t0: 21.1, at: "L2", color: COL.blue, snd: "gate" },
  {
    k: "packet",
    t0: 26.2,
    t1: 27.7,
    from: "pent",
    to: "L3",
    color: COL.cyan,
    label: "version probe",
    snd: "send",
  },
  {
    k: "packet",
    t0: 28.3,
    t1: 29.8,
    from: "L3",
    to: "pent",
    color: COL.mint,
    label: "nginx 1.18 · TLS",
    snd: "reply",
  },
  { k: "pulse", t0: 29.8, at: "L3", color: COL.mint, snd: "gate" },
  {
    k: "packet",
    t0: 34.6,
    t1: 36.1,
    from: "pent",
    to: "L4",
    color: COL.violet,
    label: "shell: ps -ef",
    snd: "send",
  },
  {
    k: "packet",
    t0: 36.6,
    t1: 38.1,
    from: "L4",
    to: "pent",
    color: COL.mint,
    label: "cron → backup.acme",
    snd: "reply",
  },
  { k: "pulse", t0: 38.1, at: "L4", color: COL.violet, snd: "gate" },
  {
    k: "packet",
    t0: 43.4,
    t1: 44.9,
    from: "pent",
    to: "L5",
    color: COL.amber,
    label: "sudo -l",
    snd: "send",
  },
  {
    k: "packet",
    t0: 45.3,
    t1: 46.8,
    from: "L5",
    to: "pent",
    color: COL.mint,
    label: "NOPASSWD: tar",
    snd: "reply",
  },
  { k: "pulse", t0: 46.8, at: "L5", color: COL.amber, snd: "gate" },
  {
    k: "packet",
    t0: 53.2,
    t1: 54.7,
    from: "pent",
    to: "L6",
    color: COL.cyan,
    label: "read os-release",
    snd: "send",
  },
  {
    k: "packet",
    t0: 55.1,
    t1: 56.6,
    from: "L6",
    to: "pent",
    color: COL.mint,
    label: "Ubuntu 20.04 · 5.4.0-42",
    snd: "reply",
  },
  { k: "pulse", t0: 56.6, at: "L6", color: COL.ice, snd: "gate" },
  ...LAYERS.map((L, i) => ({
    k: "pulse",
    t0: 60.4 + i * 0.5,
    at: L.id,
    color: L.color,
    snd: "tick",
  })),
  { k: "pulse", t0: 67.6, at: "pent", color: COL.mint, snd: "good" },
];

initNav();
initTooltips();
initTopbar();
const lab = initSceneLab();
const anatomy = initAnatomy(STEPS);

const $ = (id) => document.getElementById(id);
const feedEl = $("feed");
const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
STEPS.forEach((s, i) => {
  const li = document.createElement("li");
  li.innerHTML = `<button class="feed-line"><span class="f-num">${String(i + 1).padStart(2, "0")}</span>
    <span class="f-time">${fmt(s.start)}</span><span class="f-text">${s.feed}</span></button>`;
  li.querySelector("button").addEventListener("click", () => {
    seek(s.start + 0.001);
    audio.play("click");
  });
  feedEl.appendChild(li);
});
const feedLis = [...feedEl.children];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — methodology",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs2") || "{}");
const state = {
  T: 0,
  lastT: 0,
  playing: false,
  ended: false,
  speed: prefs.speed ?? 1,
  scrubbing: false,
  stepIdx: -1,
};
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
  swOrbit = $("sw-orbit"),
  qHigh = $("q-high"),
  qEco = $("q-eco");
scrubber.max = DURATION;
speedSel.value = String(state.speed);

const savePrefs = () =>
  localStorage.setItem(
    "trace.prefs2",
    JSON.stringify({
      speed: state.speed,
      labels: swLabels.getAttribute("aria-checked") === "true",
      trails: swTrails.getAttribute("aria-checked") === "true",
      drift: swDrift.getAttribute("aria-checked") === "true",
      orbit: swOrbit.getAttribute("aria-checked") === "true",
      quality: qEco.classList.contains("on") ? "eco" : "high",
    }),
  );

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

const pentMeter = $("pent-meter"),
  pentLevel = $("pent-level"),
  pentWhy = $("pent-why"),
  actorPent = $("actor-pent"),
  actorTarget = $("actor-target"),
  tState = $("target-state"),
  tText = $("target-text"),
  tLog = $("target-log"),
  ruleBanner = $("rule-banner"),
  climbChip = $("climb-chip"),
  climbBar = $("climb-bar"),
  lgCards = [...document.querySelectorAll(".lg-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastClimb = -1;

function syncDom(T, force = false) {
  const i = stepAt(T),
    s = STEPS[i];
  if (!state.scrubbing) {
    scrubber.value = T;
    scrubber.style.setProperty("--fill", (T / DURATION) * 100 + "%");
  }
  const tStr = `${fmt(T)} / ${fmt(DURATION)}`;
  if (timeEl.textContent !== tStr) timeEl.textContent = tStr;
  startHint.update(state.playing, T);

  let climb = 0;
  lgCards.forEach((c, k) => {
    const found = T >= REVEAL[k];
    if (found) climb++;
    c.classList.toggle("found", found);
    c.classList.toggle("active", s.focus === LAYERS[k].id);
    const clueEl = c.querySelector(".lg-clue");
    const txt = found
      ? CLUES[k]
      : c.dataset.locked || (c.dataset.locked = clueEl.textContent);
    if (clueEl.textContent !== txt) clueEl.textContent = txt;
  });
  if (climb !== lastClimb) {
    lastClimb = climb;
    climbChip.textContent = `${climb} / 6 layers`;
    climbBar.style.width = (climb / 6) * 100 + "%";
  }

  if (i !== state.stepIdx || force) {
    const prev = state.stepIdx;
    state.stepIdx = i;
    stepChip.textContent = `${String(i + 1).padStart(2, "0")}/${String(STEPS.length).padStart(2, "0")}`;
    stepTitle.textContent = s.title;
    pentMeter.className = "meter ex-" + s.pent.ex;
    pentLevel.textContent = LEVELS[s.pent.ex];
    pentWhy.textContent = s.pent.why;
    actorTarget.className = "actor st-" + s.target.st;
    tState.textContent = s.target.state;
    tText.textContent = s.target.text;
    tLog.textContent = "log: " + s.target.log;
    stage?.setFocus(s.focus);
    if (prev !== -1 && prev !== i) {
      bump(actorPent);
      bump(actorTarget);
      if (state.playing) audio.play("tick");
    }
    feedLis.forEach((li, k) => {
      li.classList.toggle("now", k === i);
      li.classList.toggle("done", k < i);
    });
    const li = feedLis[i];
    feedEl.scrollTo({
      top: li.offsetTop - feedEl.clientHeight / 2 + li.clientHeight / 2,
      behavior: REDUCED ? "auto" : "smooth",
    });
    ruleBanner.classList.toggle("lit", i === STEPS.length - 1);
  }
  terminal.render(T, s);
  anatomy.render(T);
  stage?.setTyping(terminal.typing(T));
}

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

function bindSwitch(btn, apply, def) {
  const key = btn.id.replace("sw-", "");
  const init = prefs[key] ?? def;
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
bindSwitch(swDrift, (b) => stage?.setDrift(b), true);
bindSwitch(swOrbit, (b) => stage?.setOrbit(b), false);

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
  toast(stage?.mode === "2d" ? "View reset (2D mode)." : "Camera reset.");
  audio.play("click");
});

lgCards.forEach((c, k) => {
  c.tabIndex = 0;
  c.style.cursor = "pointer";
  c.dataset.tip = `Jump to ${LAYERS[k].id}`;
  const go = () => {
    seek(STEPS[k + 1].start + 0.001);
    audio.play("click");
  };
  c.addEventListener("click", go);
  c.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      go();
    }
  });
});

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
      const good = btn.dataset.opt === correct;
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
            ? "Checkpoint cleared — you can climb the ladder. ✔"
            : "Re-read the field notes and reset the checkpoint.",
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
$("next-lesson").addEventListener("click", (e) => {
  e.preventDefault();
  toast("Lesson 03 · Domain Information is live — open it from the sidebar.");
});
document.querySelectorAll(".actor-art").forEach((a) =>
  a.addEventListener("click", () => {
    bump(a.closest(".actor"));
    audio.play("click");
  }),
);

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

(async () => {
  stage = await createStage($("viewport"), $("stage-labels"), EVENTS, {
    scene: "tower",
    reducedMotion: REDUCED,
    revealAt: REVEAL,
    shellAt: SHELL_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · SIX-LAYER STACK"
      : "2D FALLBACK · WEBGL UNAVAILABLE";
  stage.setLabels(swLabels.getAttribute("aria-checked") === "true");
  stage.setTrails(swTrails.getAttribute("aria-checked") === "true");
  stage.setDrift(swDrift.getAttribute("aria-checked") === "true");
  stage.setOrbit(swOrbit.getAttribute("aria-checked") === "true");
  stage.setQuality(qEco.classList.contains("on") ? "eco" : "high");
  stage.setFocus(STEPS[stepAt(state.T)].focus);
  lab.attach(stage);
  stage.startLoop(tick);
  addEventListener("pagehide", () => stage.dispose(), { once: true });
})();

/* Idle on load: the scene breathes, the timeline waits for the learner. */
syncDom(0, true);
paintPlay();
initReveal();
