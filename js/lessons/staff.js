/* Lesson 05 · Staff — public traces, derived patterns, hard ethical limits.
   Playback starts only on user action. */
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
import { createStage } from "../core/stage.js";

window.__TRACE_READY = true;
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COL = {
  cyan: 0x2ce8d5,
  blue: 0x2d7dff,
  mint: 0x46f2a6,
  violet: 0x9d7bff,
  amber: 0xffc24d,
  orange: 0xff8a3d,
  red: 0xff5470,
  ice: 0xe9f4ff,
};

const GRAPH_AT = 24.4;
const PATTERN_AT = 27.5;
const PERSON_AT = { dev: 24.4, ops: 24.7, support: 25.0, lead: 49.4 };

const STACK = [
  {
    name: "Fortinet",
    at: 14.2,
    role: "Perimeter firewall and VPN — the gateway you met in Lesson 02.",
  },
  {
    name: "VMware",
    at: 14.5,
    role: "Virtualisation layer — expect internal hosts behind it.",
  },
  {
    name: "Jenkins",
    at: 14.8,
    role: "CI runner — often reachable only from inside, and often unpatched.",
  },
  {
    name: "Kubernetes",
    at: 15.1,
    role: "Container orchestration — look for exposed dashboards and APIs later.",
  },
];

const ROLES = [
  {
    h: "d.reyes",
    team: "Development",
    src: "commit metadata",
    at: 24.4,
    conf: "observed",
    person: "dev",
  },
  {
    h: "k.osei",
    team: "Operations",
    src: "commit metadata",
    at: 24.7,
    conf: "observed",
    person: "ops",
  },
  {
    h: "ops-bot",
    team: "Automation",
    src: "commit metadata",
    at: 25.0,
    conf: "service",
    person: "support",
  },
  {
    h: "a.lindqvist",
    team: "IT lead",
    src: "public org list",
    at: 49.4,
    conf: "inferred",
    person: "lead",
  },
];

const REPORTS = [
  {
    at: PATTERN_AT,
    text: `F-01 · MEDIUM · Public commit metadata discloses staff addresses
Asset: github.com/acme-corp/infra (Acme Corp, authorized test)
Evidence: public commit history exposes author emails (d.reyes@, k.osei@, ops-bot@acme-corp.example).
          Two human addresses share the shape f.last@acme-corp.example — recorded as an INFERRED convention.
Impact: an outsider can build a plausible account list for future password attacks.
Remediation: enable commit-email privacy, review historic commits, brief staff on metadata leakage.
Note: no address was verified, contacted or used. Handles recorded, personal details deliberately omitted.`,
  },
  {
    at: 59.0,
    text: `F-02 · MEDIUM · Internal hostnames in a public example configuration
Asset: github.com/acme-corp/infra — .env.example (Acme Corp, authorized test)
Evidence: DB_HOST=sql01.corp.acme-corp.example and SVC_USER=svc_backup present in a public example file.
Impact: discloses internal naming scheme and a service-account name; assists targeted lateral movement.
Remediation: replace internal names with placeholders; add pre-commit hostname and secret scanning.
Note: no connection attempt was made to any named host.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: public staff traces · no contact, no credential use",
      outAt: 3.4,
      out: [
        {
          t: "# fictional people · patterns recorded, dossiers forbidden",
          c: "dim",
        },
      ],
    },
    feed: "People leak infrastructure. Today we read <strong>public traces only</strong> — and we write down patterns, never private lives.",
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Public traces exist. Nobody has read them yet.",
      log: "—",
    },
  },

  {
    title: "The stack they advertise",
    dur: 10,
    hl: [0],
    focus: "jobs",
    term: {
      cmd: "curl -s https://acme-corp.example/careers | grep -oiE 'fortinet|vmware|jenkins|kubernetes' | sort -u",
      outAt: 14.2,
      out: [
        { t: "Fortinet", c: "warn" },
        { t: "VMware", c: "out" },
        { t: "Jenkins", c: "warn" },
        { t: "Kubernetes", c: "out" },
      ],
    },
    feed: "A job ad is a free inventory. Requirements name the <strong>exact products</strong> they run — no scanning needed.",
    pent: { ex: 2, why: "One ordinary page request to their site." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Served its careers page to anyone.",
      log: "GET /careers · 200 · src 203.0.113.99",
    },
  },

  {
    title: "Every commit is signed",
    dur: 10,
    hl: [0],
    focus: "forge",
    term: {
      cmd: "curl -s https://api.github.com/repos/acme-corp/infra/commits | jq -r '.[].commit.author.email' | sort -u",
      outAt: 24.4,
      out: [
        { t: "d.reyes@acme-corp.example", c: "key" },
        { t: "k.osei@acme-corp.example", c: "key" },
        { t: "ops-bot@acme-corp.example", c: "out" },
      ],
    },
    feed: 'Public code carries <button class="term" data-term="metadata">metadata</button>. The <button class="term" data-term="commit">commit</button> author field hands over <strong>real addresses</strong>.',
    pent: { ex: 1, why: "Third-party API. Acme is not contacted." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Their code host answered, not their servers.",
      log: "—",
    },
  },

  {
    title: "One shape, many guesses",
    dur: 7,
    focus: "pattern",
    feed: 'Two addresses, one shape: <strong>f.last@</strong>. A <button class="term" data-term="convention">convention</button> is a hypothesis — mark it <em>inferred</em>, never verified.',
    pent: { ex: 1, why: "Nothing sent. This step is pure reasoning." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "No request touched anyone.",
      log: "—",
    },
  },

  {
    title: "The harvester sweep",
    dur: 9,
    hl: [0],
    focus: "index",
    term: {
      cmd: "theHarvester -d acme-corp.example -b bing -l 200",
      outAt: 39.4,
      out: [
        { t: "[*] Emails found: 3", c: "ok" },
        { t: "d.reyes@acme-corp.example", c: "out" },
        { t: "k.osei@acme-corp.example", c: "out" },
      ],
    },
    feed: '<button class="term" data-term="harvester">theHarvester</button> aggregates public search results. Convenient — but every line is <strong>unverified</strong> until you see it at the source.',
    pent: { ex: 1, why: "Search engine traffic only." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Indexed long ago; not contacted now.",
      log: "—",
    },
  },

  {
    title: "The team chart is public",
    dur: 9,
    hl: [0],
    focus: "forge",
    term: {
      cmd: "curl -s https://api.github.com/orgs/acme-corp/public_members | jq -r '.[].login'",
      outAt: 49.4,
      out: [
        { t: "a.lindqvist", c: "key" },
        { t: "d.reyes", c: "out" },
        { t: "k.osei", c: "out" },
      ],
    },
    feed: 'Public membership sketches <strong>reporting lines</strong>. Record the <button class="term" data-term="handle">handle</button> and the team — nothing else.',
    pent: { ex: 1, why: "Still third-party reading." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Org list is public by design.",
      log: "—",
    },
  },

  {
    title: "Placeholders leak names",
    dur: 9,
    hl: [0],
    focus: "forge",
    term: {
      cmd: "curl -s https://raw.githubusercontent.com/acme-corp/infra/main/.env.example | grep -iE 'host|user|token'",
      outAt: 59.0,
      out: [
        { t: "DB_HOST=sql01.corp.acme-corp.example", c: "warn" },
        { t: "SVC_USER=svc_backup", c: "warn" },
      ],
    },
    feed: "The secrets were stripped; the <strong>internal names</strong> were not. An example file is still a map.",
    pent: { ex: 1, why: "Public raw file. No host was touched." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "sql01 was named, never contacted.",
      log: "—",
    },
  },

  {
    title: "Exposure, in aggregate",
    dur: 8,
    hl: [0],
    focus: "index",
    term: {
      cmd: "curl -s 'https://haveibeenpwned.com/api/v3/breaches?domain=acme-corp.example'",
      outAt: 66.8,
      out: [
        { t: '[{"Name":"CollectionA","AffectedAccounts":1842}]', c: "warn" },
        { t: "# aggregate only — no dump downloaded", c: "dim" },
      ],
    },
    feed: 'Domain-level <button class="term" data-term="breach">breach</button> counts tell the story. Downloading a <button class="term" data-term="dump">dump</button> is a different act — and often a crime.',
    pent: { ex: 1, why: "Verified-domain lookup. Counts only." },
    target: {
      st: "log",
      state: "EXPOSED",
      text: "1,842 accounts appear in historic breaches.",
      log: "aggregate report · no credentials retrieved",
    },
  },

  {
    title: "The whole picture",
    dur: 7,
    focus: null,
    feed: "Four technologies, four profiles, one convention, two findings — and <strong>zero people contacted</strong>.",
    pent: {
      ex: 2,
      why: "One site request. Everything else was public reading.",
    },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Mapped from the outside, without a single message.",
      log: "1 direct request total",
    },
  },

  {
    title: "Pentester rule #5",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #5 — collect patterns, not people.</strong> Mark every guess, and never contact a human without a separate written scope.",
    pent: { ex: 2, why: "Next: host-based enumeration begins with FTP." },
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
    t0: 10.8,
    t1: 12.2,
    from: "pent",
    to: "jobs",
    color: COL.cyan,
    label: "GET /careers",
    snd: "send",
  },
  {
    k: "packet",
    t0: 12.6,
    t1: 14.0,
    from: "jobs",
    to: "pent",
    color: COL.amber,
    label: "4 technologies",
    snd: "reply",
  },
  { k: "pulse", t0: 14.2, at: "jobs", color: COL.amber, snd: "gate" },

  {
    k: "packet",
    t0: 21.0,
    t1: 22.4,
    from: "pent",
    to: "forge",
    color: COL.cyan,
    label: "commits API",
    snd: "send",
  },
  {
    k: "packet",
    t0: 22.8,
    t1: 24.2,
    from: "forge",
    to: "pent",
    color: COL.mint,
    label: "3 author emails",
    snd: "reply",
  },
  { k: "pulse", t0: 24.4, at: "dev", color: COL.violet, snd: "gate" },
  { k: "pulse", t0: 24.7, at: "ops", color: COL.cyan, snd: "gate" },
  { k: "pulse", t0: 25.0, at: "support", color: COL.mint, snd: "gate" },

  { k: "pulse", t0: 27.5, at: "pattern", color: COL.orange, snd: "good" },
  { k: "pulse", t0: 29.4, at: "pattern", color: COL.orange, snd: "tick" },

  {
    k: "packet",
    t0: 36.0,
    t1: 37.4,
    from: "pent",
    to: "index",
    color: COL.cyan,
    label: "harvest query",
    snd: "send",
  },
  {
    k: "packet",
    t0: 37.8,
    t1: 39.2,
    from: "index",
    to: "pent",
    color: COL.mint,
    label: "3 emails (unverified)",
    snd: "reply",
  },
  { k: "pulse", t0: 39.4, at: "index", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 46.0,
    t1: 47.4,
    from: "pent",
    to: "forge",
    color: COL.cyan,
    label: "public members",
    snd: "send",
  },
  {
    k: "packet",
    t0: 47.8,
    t1: 49.2,
    from: "forge",
    to: "pent",
    color: COL.ice,
    label: "3 handles",
    snd: "reply",
  },
  { k: "pulse", t0: 49.4, at: "lead", color: COL.ice, snd: "gate" },

  {
    k: "packet",
    t0: 55.9,
    t1: 57.2,
    from: "pent",
    to: "forge",
    color: COL.cyan,
    label: ".env.example",
    snd: "send",
  },
  {
    k: "packet",
    t0: 57.5,
    t1: 58.8,
    from: "forge",
    to: "pent",
    color: COL.orange,
    label: "sql01.corp · svc_backup",
    snd: "reply",
  },
  { k: "pulse", t0: 59.0, at: "forge", color: COL.orange, snd: "gate" },

  {
    k: "packet",
    t0: 64.0,
    t1: 65.2,
    from: "pent",
    to: "index",
    color: COL.cyan,
    label: "breach counts",
    snd: "send",
  },
  {
    k: "packet",
    t0: 65.6,
    t1: 66.6,
    from: "index",
    to: "pent",
    color: COL.amber,
    label: "1,842 accounts",
    snd: "reply",
  },
  { k: "pulse", t0: 66.8, at: "index", color: COL.amber, snd: "gate" },

  { k: "pulse", t0: 68.4, at: "dev", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 68.9, at: "ops", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 69.4, at: "lead", color: COL.ice, snd: "tick" },
  { k: "pulse", t0: 69.9, at: "pattern", color: COL.orange, snd: "tick" },
  { k: "pulse", t0: 75.6, at: "pent", color: COL.mint, snd: "good" },
];

initNav();
initTooltips();
initTopbar();
const lab = initSceneLab();
const anatomy = initAnatomy(STEPS);

const $ = (id) => document.getElementById(id);
const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* mission log */
const feedEl = $("feed");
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

/* live boards */
const techCards = [...document.querySelectorAll(".tech")];
techCards.forEach((card, k) => {
  card.dataset.tip = "Jump to this discovery";
  card.dataset.locked = card.querySelector(".t-role").textContent;
  card.addEventListener("click", () => {
    seek(Math.max(0, STACK[k].at - 2.5));
    audio.play("click");
  });
});
const roleRows = [...document.querySelectorAll(".role-row[data-role]")];
roleRows.forEach((row, k) => {
  row.dataset.tip = "Jump to this profile";
  row.addEventListener("click", () => {
    seek(Math.max(0, ROLES[k].at - 2.5));
    audio.play("click");
  });
});
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — staff osint",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs5") || "{}");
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
    "trace.prefs5",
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
  stackCount = $("stack-count"),
  roleCount = $("role-count"),
  patternCard = $("pattern-card"),
  patternFormula = $("pattern-formula"),
  patternState = $("pattern-state"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const CONF_LABEL = {
  observed: "observed",
  inferred: "inferred",
  service: "service",
};
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastStack = -1,
  lastRoles = -1,
  lastPattern = null;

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

  /* stack board */
  let techs = 0;
  techCards.forEach((card, k) => {
    const on = T >= STACK[k].at;
    if (on) techs++;
    card.classList.toggle("found", on);
    card.classList.toggle(
      "now",
      s.focus === "jobs" && on && T - STACK[k].at < 2.5,
    );
    const role = card.querySelector(".t-role");
    const txt = on ? STACK[k].role : card.dataset.locked;
    if (role.textContent !== txt) role.textContent = txt;
  });
  if (techs !== lastStack) {
    lastStack = techs;
    stackCount.textContent = `${techs} / 4 technologies`;
  }

  /* derived pattern */
  const patOn = T >= PATTERN_AT;
  if (patOn !== lastPattern) {
    lastPattern = patOn;
    patternCard.classList.toggle("found", patOn);
    patternFormula.textContent = patOn
      ? "f.last@acme-corp.example"
      : "•.••••@••••••••••••••••";
    patternState.textContent = patOn
      ? "inferred · unverified"
      : "not yet derived";
  }

  /* role graph */
  let profiles = 0;
  roleRows.forEach((row, k) => {
    const r = ROLES[k],
      on = T >= r.at;
    if (on) profiles++;
    row.classList.toggle("found", on);
    row.classList.toggle("now", s.focus === r.person);
    const cells = row.children;
    const h = on ? r.h : "••••••••",
      team = on ? r.team : "—",
      src = on ? r.src : "—",
      conf = on ? CONF_LABEL[r.conf] : "—";
    if (cells[0].textContent !== h) cells[0].textContent = h;
    if (cells[1].textContent !== team) cells[1].textContent = team;
    if (cells[2].textContent !== src) cells[2].textContent = src;
    if (cells[3].textContent !== conf) cells[3].textContent = conf;
    cells[3].className = "conf" + (on ? " " + r.conf : "");
  });
  if (profiles !== lastRoles) {
    lastRoles = profiles;
    roleCount.textContent = `${profiles} / 4 profiles`;
  }

  reportCards.forEach((card, k) =>
    card.classList.toggle("found", T >= REPORTS[k].at),
  );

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
    studyCards.forEach((c, k) =>
      c.classList.toggle(
        "lit",
        T >= STEPS[Math.min(k + 1, STEPS.length - 1)].start,
      ),
    );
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

/* report drafts: real clipboard export */
reportCards.forEach((card, k) => {
  card.querySelector(".rp-copy").addEventListener("click", async () => {
    if (state.T < REPORTS[k].at) {
      toast("That finding has not been discovered yet — play or seek to it.");
      return;
    }
    try {
      await navigator.clipboard.writeText(REPORTS[k].text);
      toast("Finding copied — paste it into your report.");
      audio.play("good");
    } catch {
      toast("Clipboard blocked by the browser.");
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
            ? "Checkpoint cleared — patterns, not people. ✔"
            : "Re-read the handling rules and reset the checkpoint.",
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
    scene: "staff",
    reducedMotion: REDUCED,
    graphAt: GRAPH_AT,
    personAt: PERSON_AT,
    patternAt: PATTERN_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · PROFILE GRAPH"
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
