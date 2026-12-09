/* Lesson 03 · Domain Information — read Acme's paper trail, grow the namespace. */
import { initNav } from "../core/nav.js";
import { initTooltips, initTopbar, initReveal, toast } from "../core/ui.js";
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

const ROOT_AT = 22.6;
const LEAF_AT = {
  www: 49.2,
  mail: 29.4,
  vpn: 49.8,
  dev: 49.5,
  staging: 50.1,
  backup: 65.4,
};

/* zone ledger: name, type, value, source, discovery time */
const RECORDS = [
  {
    n: "acme-corp.example",
    t: "NS",
    v: "ns1.acme-corp.example",
    s: "whois",
    at: 11.6,
    mode: "passive",
  },
  {
    n: "acme-corp.example",
    t: "NS",
    v: "ns2.acme-corp.example",
    s: "whois",
    at: 11.9,
    mode: "passive",
  },
  {
    n: "acme-corp.example",
    t: "A",
    v: "203.0.113.10",
    s: "resolver",
    at: 22.6,
    mode: "passive",
  },
  {
    n: "acme-corp.example",
    t: "MX",
    v: "10 mail.acme-corp.example",
    s: "resolver",
    at: 29.4,
    mode: "passive",
  },
  {
    n: "acme-corp.example",
    t: "TXT",
    v: "v=spf1 include:_spf.example-mail.com -all",
    s: "resolver",
    at: 37.2,
    mode: "passive",
  },
  {
    n: "acme-corp.example",
    t: "TXT",
    v: "atlassian-domain-verification=8f2c41ab",
    s: "resolver",
    at: 37.5,
    mode: "passive",
  },
  {
    n: "www.acme-corp.example",
    t: "A",
    v: "203.0.113.10",
    s: "ct + dig",
    at: 49.2,
    mode: "passive",
  },
  {
    n: "dev.acme-corp.example",
    t: "A",
    v: "203.0.113.55  (filtered)",
    s: "ct + dig",
    at: 49.5,
    mode: "passive",
  },
  {
    n: "vpn.acme-corp.example",
    t: "A",
    v: "203.0.113.40",
    s: "ct + dig",
    at: 49.8,
    mode: "passive",
  },
  {
    n: "staging.acme-corp.example",
    t: "CNAME",
    v: "acme-staging.example-cloud.net",
    s: "ct + dig",
    at: 50.1,
    mode: "passive",
  },
  {
    n: "backup.acme-corp.example",
    t: "A",
    v: "10.20.0.8  ⚠ private",
    s: "resolver",
    at: 65.4,
    mode: "passive",
    warn: true,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: acme-corp.example · domain records only",
      outAt: 3.2,
      out: [
        {
          t: "# paper first, packets later — everything here is simulated",
          c: "dim",
        },
      ],
    },
    feed: "New job, same target. Today we read Acme\u2019s <strong>paper trail</strong> — who owns the name, and which names live under it.",
    pent: { ex: 0, why: "Reading the contract. Nothing sent." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Holding the zone. Nobody has asked it anything yet.",
      log: "—",
    },
  },

  {
    title: "The deed · whois",
    dur: 9,
    hl: [2],
    focus: "registry",
    term: {
      cmd: "whois acme-corp.example",
      outAt: 11.8,
      out: [
        { t: "Registrar: ExampleNic LLC", c: "out" },
        { t: "Created: 2014-03-02   Expires: 2027-03-02", c: "out" },
        { t: "Name Server: ns1.acme-corp.example", c: "key" },
        { t: "Registrant Organization: Acme Corp", c: "out" },
      ],
    },
    feed: '<code>whois</code> reads the <button class="term" data-term="registry">registry</button>: owner, dates, and the <button class="term" data-term="ns">name servers</button> that hold the zone.',
    pent: { ex: 1, why: "Third-party lookup. Acme is never contacted." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Not contacted — the registry answered for it.",
      log: "—",
    },
  },

  {
    title: "The address · A record",
    dur: 9,
    hl: [0],
    focus: "root",
    term: {
      cmd: "dig +short A acme-corp.example",
      outAt: 22.8,
      out: [{ t: "203.0.113.10", c: "ok" }],
    },
    feed: '<code>dig</code> asks a <button class="term" data-term="resolver">resolver</button>, which walks to Acme\u2019s server. <strong>Their log shows the resolver, not you.</strong>',
    pent: { ex: 1, why: "One query to a public resolver. Very quiet." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Answered the resolver, never saw your IP.",
      log: "query A · src 198.51.100.53",
    },
  },

  {
    title: "The mail door · MX",
    dur: 8,
    hl: [0],
    focus: "mail",
    term: {
      cmd: "dig +short MX acme-corp.example",
      outAt: 29.6,
      out: [{ t: "10 mail.acme-corp.example.", c: "ok" }],
    },
    feed: '<button class="term" data-term="mx">MX</button> says where mail goes. Mail hosts are separate machines — and often softer targets.',
    pent: { ex: 1, why: "Still only talking to the resolver." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Published its mail host to the resolver.",
      log: "query MX · src 198.51.100.53",
    },
  },

  {
    title: "The paperwork · TXT",
    dur: 9,
    hl: [1],
    focus: "root",
    term: {
      cmd: "dig +short TXT acme-corp.example",
      outAt: 37.4,
      out: [
        { t: '"v=spf1 include:_spf.example-mail.com -all"', c: "out" },
        { t: '"atlassian-domain-verification=8f2c41ab"', c: "key" },
      ],
    },
    feed: '<button class="term" data-term="txt">TXT</button> records leak policy and paperwork: <button class="term" data-term="spf">SPF</button> rules, and a token proving Acme uses Atlassian.',
    pent: { ex: 1, why: "Public text. No footprint on Acme." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Handed over its mail policy and vendor token.",
      log: "query TXT · src 198.51.100.53",
    },
  },

  {
    title: "Hidden names · cert logs",
    dur: 10,
    hl: [1],
    focus: "ctlog",
    term: {
      cmd: "curl -s 'https://crt.sh/?q=acme-corp.example&output=json' | jq -r '.[].name_value' | sort -u",
      outAt: 48.9,
      out: [
        { t: "www.acme-corp.example", c: "out" },
        { t: "dev.acme-corp.example", c: "key" },
        { t: "vpn.acme-corp.example", c: "key" },
        { t: "staging.acme-corp.example", c: "key" },
      ],
    },
    feed: 'Certificate logs are public. <button class="term" data-term="ct">crt.sh</button> hands us <strong>four names</strong> nobody linked to — one quick resolve each turns them into addresses.',
    pent: { ex: 1, why: "Passive harvest, then quiet resolver lookups." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Answered four names via the resolver.",
      log: "query A/CNAME ×4 · src 198.51.100.53",
    },
  },

  {
    title: "The whole zone · AXFR",
    dur: 9,
    hl: [1],
    focus: "ns",
    term: {
      cmd: "dig AXFR acme-corp.example @ns1.acme-corp.example",
      outAt: 57.4,
      out: [
        { t: "; Transfer failed.", c: "warn" },
        { t: ";; REFUSED — zone transfers are restricted", c: "bad" },
      ],
    },
    feed: '<button class="term" data-term="axfr">AXFR</button> asks for the whole zone file. <strong>Refused</strong> — as it should be. When it works, it is a jackpot.',
    pent: { ex: 3, why: "Direct to their name server. Your IP is logged." },
    target: {
      st: "drop",
      state: "REFUSED",
      text: "Rejected the transfer and logged the requester.",
      log: "AXFR denied · src 203.0.113.99",
    },
  },

  {
    title: "The leak · private IP",
    dur: 9,
    hl: [0],
    focus: "backup",
    term: {
      cmd: "dig +short backup.acme-corp.example",
      outAt: 65.6,
      out: [{ t: "10.20.0.8", c: "warn" }],
    },
    feed: '<code>backup</code> resolves to <strong>10.20.0.8</strong> — a <button class="term" data-term="rfc1918">private address</button> in public DNS. That is an internal map leak.',
    pent: { ex: 1, why: "Quiet query, loud finding." },
    target: {
      st: "log",
      state: "LEAK",
      text: "Published internal addressing to the world.",
      log: "query A · answered 10.20.0.8",
    },
  },

  {
    title: "The whole map",
    dur: 7,
    focus: null,
    feed: "One domain became <strong>eleven records</strong>, six names and a private subnet — almost all of it from paper.",
    pent: { ex: 1, why: "Notebook full. Only one loud packet sent." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Mapped, and barely touched.",
      log: "1 direct query total",
    },
  },

  {
    title: "Pentester rule #3",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #3 — read the paper before you touch the metal.</strong> Names are free; noise is expensive.",
    pent: { ex: 1, why: "Next: where those aliases actually lead." },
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
    t0: 8.0,
    t1: 9.5,
    from: "pent",
    to: "registry",
    color: COL.violet,
    label: "whois query",
    snd: "send",
  },
  {
    k: "packet",
    t0: 10.1,
    t1: 11.6,
    from: "registry",
    to: "pent",
    color: COL.mint,
    label: "registrar · NS · org",
    snd: "reply",
  },
  { k: "pulse", t0: 11.6, at: "registry", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 17.2,
    t1: 18.4,
    from: "pent",
    to: "resolver",
    color: COL.cyan,
    label: "A?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 18.6,
    t1: 19.8,
    from: "resolver",
    to: "ns",
    color: COL.blue,
    label: "recursive walk",
    snd: "send",
  },
  {
    k: "packet",
    t0: 20.0,
    t1: 21.2,
    from: "ns",
    to: "resolver",
    color: COL.mint,
    label: "203.0.113.10",
    snd: "reply",
  },
  {
    k: "packet",
    t0: 21.4,
    t1: 22.6,
    from: "resolver",
    to: "pent",
    color: COL.mint,
    label: "A 203.0.113.10",
    snd: "reply",
  },
  { k: "pulse", t0: 22.6, at: "root", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 26.2,
    t1: 27.4,
    from: "pent",
    to: "resolver",
    color: COL.cyan,
    label: "MX?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 28.2,
    t1: 29.4,
    from: "resolver",
    to: "pent",
    color: COL.mint,
    label: "10 mail.acme…",
    snd: "reply",
  },
  { k: "pulse", t0: 29.4, at: "mail", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 34.2,
    t1: 35.4,
    from: "pent",
    to: "resolver",
    color: COL.cyan,
    label: "TXT?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 36.0,
    t1: 37.2,
    from: "resolver",
    to: "pent",
    color: COL.amber,
    label: "SPF · vendor token",
    snd: "reply",
  },
  { k: "pulse", t0: 37.5, at: "root", color: COL.amber, snd: "tick" },

  {
    k: "packet",
    t0: 45.6,
    t1: 47.0,
    from: "pent",
    to: "ctlog",
    color: COL.ice,
    label: "cert search",
    snd: "send",
  },
  {
    k: "packet",
    t0: 47.4,
    t1: 48.8,
    from: "ctlog",
    to: "pent",
    color: COL.mint,
    label: "4 names",
    snd: "reply",
  },
  {
    k: "packet",
    t0: 49.0,
    t1: 49.6,
    from: "pent",
    to: "resolver",
    color: COL.cyan,
    label: "resolve ×4",
    snd: "send",
  },
  {
    k: "packet",
    t0: 49.8,
    t1: 50.4,
    from: "resolver",
    to: "pent",
    color: COL.mint,
    label: "A / CNAME",
    snd: "reply",
  },
  { k: "pulse", t0: 49.2, at: "www", color: COL.cyan, snd: "gate" },
  { k: "pulse", t0: 49.5, at: "dev", color: COL.amber, snd: "gate" },
  { k: "pulse", t0: 49.8, at: "vpn", color: COL.blue, snd: "gate" },
  { k: "pulse", t0: 50.1, at: "staging", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 54.0,
    t1: 55.6,
    from: "pent",
    to: "ns",
    color: COL.violet,
    label: "AXFR request",
    snd: "send",
  },
  { k: "ripple", t0: 55.6, at: "ns", color: COL.red, snd: "drop" },
  {
    k: "packet",
    t0: 56.0,
    t1: 57.2,
    from: "ns",
    to: "pent",
    color: COL.amber,
    label: "REFUSED",
    snd: "bad",
  },

  {
    k: "packet",
    t0: 62.4,
    t1: 63.6,
    from: "pent",
    to: "resolver",
    color: COL.cyan,
    label: "backup?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 64.2,
    t1: 65.4,
    from: "resolver",
    to: "pent",
    color: COL.orange,
    label: "10.20.0.8 ⚠",
    snd: "reply",
  },
  { k: "pulse", t0: 65.4, at: "backup", color: COL.orange, snd: "gate" },

  { k: "pulse", t0: 69.4, at: "root", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 69.9, at: "mail", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 70.4, at: "vpn", color: COL.blue, snd: "tick" },
  { k: "pulse", t0: 70.9, at: "staging", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 71.4, at: "backup", color: COL.orange, snd: "tick" },
  { k: "pulse", t0: 76.6, at: "pent", color: COL.mint, snd: "good" },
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

/* zone ledger rows */
const zoneBody = $("zone-body");
RECORDS.forEach((r, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "zrow" + (r.warn ? " warn" : "");
  b.dataset.type = r.t;
  b.dataset.at = r.at;
  b.dataset.mode = r.mode;
  b.dataset.search = (r.n + " " + r.v + " " + r.t).toLowerCase();
  b.dataset.tip = "Jump to this record";
  b.innerHTML = `<span class="zname">${r.n}</span><span class="ztype t-${r.t}">${r.t}</span>
    <span class="zval">••••••••</span><span class="zsrc">${r.s}</span>`;
  b.addEventListener("click", () => {
    seek(Math.max(0, r.at - 1.2));
    audio.play("click");
  });
  zoneBody.appendChild(b);
});
const zRows = [...zoneBody.children];
const zoneEmpty = document.createElement("p");
zoneEmpty.className = "zone-empty";
zoneEmpty.hidden = true;
zoneEmpty.textContent = "No records match this filter.";
zoneBody.appendChild(zoneEmpty);

let zoneType = "all",
  zoneQuery = "";
function filterZone() {
  let shown = 0;
  zRows.forEach((row) => {
    const ok =
      (zoneType === "all" || row.dataset.type === zoneType) &&
      (!zoneQuery || row.dataset.search.includes(zoneQuery));
    row.hidden = !ok;
    if (ok) shown++;
  });
  zoneEmpty.hidden = shown > 0;
}
document.querySelectorAll(".tchip").forEach((chip) =>
  chip.addEventListener("click", () => {
    document.querySelectorAll(".tchip").forEach((c) => {
      c.classList.remove("on");
      c.setAttribute("aria-pressed", "false");
    });
    chip.classList.add("on");
    chip.setAttribute("aria-pressed", "true");
    zoneType = chip.dataset.type;
    filterZone();
    audio.play("click");
  }),
);
$("zone-search").addEventListener("input", (e) => {
  zoneQuery = e.target.value.trim().toLowerCase();
  filterZone();
});

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — domain info",
});

const prefs = JSON.parse(localStorage.getItem("trace.prefs3") || "{}");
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
    "trace.prefs3",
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
  zoneCount = $("zone-count"),
  recCards = [...document.querySelectorAll(".p-card[data-rec]")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastCount = -1;

function syncDom(T, force = false) {
  const i = stepAt(T),
    s = STEPS[i];
  if (!state.scrubbing) {
    scrubber.value = T;
    scrubber.style.setProperty("--fill", (T / DURATION) * 100 + "%");
  }
  const tStr = `${fmt(T)} / ${fmt(DURATION)}`;
  if (timeEl.textContent !== tStr) timeEl.textContent = tStr;

  /* zone ledger fills as records are discovered */
  let count = 0;
  zRows.forEach((row, k) => {
    const r = RECORDS[k],
      found = T >= r.at;
    if (found) count++;
    row.classList.toggle("found", found);
    row.classList.toggle(r.mode, found);
    row.classList.toggle("now", found && T - r.at < 2.2);
    const val = row.querySelector(".zval");
    const txt = found ? r.v : "••••••••";
    if (val.textContent !== txt) val.textContent = txt;
  });
  if (count !== lastCount) {
    lastCount = count;
    zoneCount.textContent = `${count} / ${RECORDS.length} records`;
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
    recCards.forEach((c) => c.classList.toggle("lit", T >= 22.6));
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
            ? "Checkpoint cleared — you can read a zone. ✔"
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
  toast(
    "Lesson 04 · Cloud Resources is in the lab — the sidebar lights up when it ships.",
  );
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
    scene: "domain",
    reducedMotion: REDUCED,
    rootAt: ROOT_AT,
    leafAt: LEAF_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · NAME SPACE"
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

filterZone();
syncDom(0, true);
paintPlay();
initReveal();
if (!REDUCED)
  setTimeout(() => {
    if (!state.playing && state.T === 0) play();
  }, 900);
