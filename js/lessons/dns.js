/* Lesson 09 · DNS — Domain Name System as a host service on port 53.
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

const VER_AT = 10.9;
const GATE_AT = 21.0;
const ZONE_AT = 31.6;

/* UDP is a short question; TCP is the transfer stream */
const QUERY_WINDOWS = [
  [8.6, 10.9],
  [18.2, 21.0],
  [26.6, 27.8],
  [44.8, 47.6],
  [54.0, 56.3],
  [62.2, 67.2],
];
const TRANSFER_WINDOWS = [[28.4, 31.6]];

const POSTURE = [
  {
    at: 11.1,
    v: "9.16.1-Ubuntu",
    n: "Offered before any authentication. A search term for known flaws.",
  },
  {
    at: 21.2,
    v: "enabled (open)",
    n: "Recurses for anyone. Amplification risk — report, never demonstrate.",
  },
  {
    at: 21.5,
    v: "ns1-acme",
    n: "Name Server Identifier leaked the internal node name.",
  },
  {
    at: 47.8,
    v: "signed · NSEC",
    n: "DNSSEC is on, but NSEC leaves the name chain walkable.",
  },
];

const RECORDS = [
  {
    n: "acme-corp.example",
    t: "SOA",
    v: "ns1.acme-corp.example. hostmaster.acme-corp.example.",
    ttl: "3600",
  },
  { n: "acme-corp.example", t: "NS", v: "ns1.acme-corp.example.", ttl: "3600" },
  { n: "acme-corp.example", t: "NS", v: "ns2.acme-corp.example.", ttl: "3600" },
  { n: "acme-corp.example", t: "A", v: "203.0.113.10", ttl: "300" },
  {
    n: "acme-corp.example",
    t: "MX",
    v: "10 mail.acme-corp.example.",
    ttl: "3600",
  },
  {
    n: "acme-corp.example",
    t: "TXT",
    v: '"v=spf1 include:_spf.example-mail.com -all"',
    ttl: "3600",
  },
  { n: "ns1.acme-corp.example", t: "A", v: "203.0.113.53", ttl: "3600" },
  { n: "mail.acme-corp.example", t: "A", v: "203.0.113.25", ttl: "3600" },
  { n: "vpn.acme-corp.example", t: "A", v: "203.0.113.40", ttl: "300" },
  { n: "dev.acme-corp.example", t: "A", v: "203.0.113.55", ttl: "300" },
  {
    n: "backup.acme-corp.example",
    t: "A",
    v: "10.20.0.8",
    ttl: "300",
    internal: true,
  },
  {
    n: "sql01.corp.acme-corp.example",
    t: "A",
    v: "10.20.0.20",
    ttl: "300",
    internal: true,
  },
  {
    n: "_ldap._tcp.corp.acme-corp.example",
    t: "SRV",
    v: "0 100 389 dc01.corp.acme-corp.example.",
    ttl: "600",
    internal: true,
  },
  {
    n: "dc01.corp.acme-corp.example",
    t: "A",
    v: "10.20.0.10",
    ttl: "600",
    internal: true,
  },
];
RECORDS.forEach((r, i) => {
  r.at = ZONE_AT + i * 0.12;
});

const REPORTS = [
  {
    at: ZONE_AT + 1.6,
    text: `F-01 · HIGH · Zone transfer permitted to tester subnet
Asset: 203.0.113.53:53 — acme-corp.example (Acme Corp, authorized test)
Evidence: dig AXFR acme-corp.example @203.0.113.53 returned all 14 records over TCP.
          Disclosed internal hosts backup (10.20.0.8), sql01.corp (10.20.0.20), dc01.corp (10.20.0.10)
          and the SRV record _ldap._tcp.corp -> dc01.corp:389, identifying the domain controller.
Impact: a single unauthenticated request maps the entire internal naming and addressing plan.
Remediation: restrict allow-transfer to secondary servers, require TSIG, and separate internal
             zones from the public zone (split-horizon).
Note: one transfer request. No flood, no amplification, no host contacted.`,
  },
  {
    at: 21.5,
    text: `F-02 · MEDIUM · Open recursion, version and NSID disclosure
Asset: 203.0.113.53:53 (Acme Corp, authorized test)
Evidence: nmap --script dns-recursion reports recursion enabled for external clients.
          dig version.bind CHAOS TXT returns "9.16.1-Ubuntu"; dns-nsid returns "ns1-acme".
Impact: the server can be abused as an amplifier against third parties, and disclosed build and
        node identifiers assist targeted exploitation.
Remediation: disable recursion outside client networks, hide version.bind, suppress NSID publicly,
             and apply response rate limiting.
Note: amplification was NOT demonstrated. Configuration evidence only.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.53:53 · one transfer, no floods",
      outAt: 3.4,
      out: [
        {
          t: "# no amplification · no spoofed queries · no host contact",
          c: "dim",
        },
      ],
    },
    feed: '<button class="term" data-term="dns">DNS</button> — <strong>Domain Name System</strong>. This time we query Acme\u2019s own server with <code>@IP</code>, not a public resolver.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Serving the zone. Nobody has asked it directly.",
      log: "—",
    },
  },

  {
    title: "It introduces itself",
    dur: 9,
    hl: [1],
    focus: "ver",
    term: {
      cmd: "dig version.bind CHAOS TXT @203.0.113.53",
      outAt: 11.1,
      out: [
        { t: "version.bind.  0  CH  TXT", c: "dim" },
        { t: '"9.16.1-Ubuntu"', c: "warn" },
      ],
    },
    feed: 'The <button class="term" data-term="chaos">CHAOS</button> class is legacy metadata. <button class="term" data-term="versionbind">version.bind</button> hands over the <strong>exact build</strong> — no credentials needed.',
    pent: { ex: 2, why: "One UDP query, logged by the server." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Announced its software version over UDP.",
      log: "query CHAOS TXT · src 203.0.113.99",
    },
  },

  {
    title: "Who will it work for?",
    dur: 9,
    hl: [1],
    focus: "gate",
    term: {
      cmd: "nmap -p53 --script dns-recursion,dns-nsid 203.0.113.53",
      outAt: 21.2,
      out: [
        { t: "53/tcp open  domain", c: "ok" },
        { t: "| dns-recursion: Recursion appears to be ENABLED", c: "warn" },
        { t: "| dns-nsid: id.server: ns1-acme", c: "key" },
      ],
    },
    feed: '<button class="term" data-term="recursion">Recursion</button> is on for outsiders — an <button class="term" data-term="openresolver">open resolver</button>. And <button class="term" data-term="nsid">NSID</button> leaks the node name.',
    pent: { ex: 3, why: "Script probes are an obvious signature." },
    target: {
      st: "log",
      state: "OPEN",
      text: "Confirmed it resolves for anyone.",
      log: "recursion probe + NSID · logged",
    },
  },

  {
    title: "Ask for the whole zone",
    dur: 10,
    hl: [1],
    focus: "zone",
    term: {
      cmd: "dig AXFR acme-corp.example @203.0.113.53",
      outAt: 31.8,
      out: [
        { t: ";; Transfer started over TCP", c: "dim" },
        { t: "acme-corp.example. 3600 IN SOA ns1… hostmaster…", c: "out" },
        { t: "_ldap._tcp.corp  600 IN SRV 0 100 389 dc01.corp", c: "warn" },
        { t: ";; XFR size: 14 records — transfer complete", c: "ok" },
      ],
    },
    feed: '<button class="term" data-term="axfr">AXFR</button> switches to <strong>TCP</strong> and streams the entire zone. Lesson 03 was refused from outside; inside, it is allowed.',
    pent: { ex: 3, why: "A full transfer is a large, memorable event." },
    target: {
      st: "log",
      state: "TRANSFERRED",
      text: "Streamed all 14 records to our address.",
      log: "AXFR acme-corp.example · 14 records · src 203.0.113.99",
    },
  },

  {
    title: "Read what arrived",
    dur: 8,
    focus: "zone",
    feed: 'The <button class="term" data-term="srv">SRV</button> record names <code>dc01.corp</code> on 389 — that is a <button class="term" data-term="dc">domain controller</button>. Internal <code>10.20.0.x</code> addresses came with it.',
    pent: { ex: 3, why: "Nothing new sent. This step is reading." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Its internal naming plan is now ours.",
      log: "—",
    },
  },

  {
    title: "Walk the signed chain",
    dur: 9,
    hl: [1],
    focus: "zone",
    term: {
      cmd: "ldns-walk @203.0.113.53 acme-corp.example",
      outAt: 47.8,
      out: [
        {
          t: "acme-corp.example. 3600 IN NSEC backup.acme-corp.example.",
          c: "out",
        },
        { t: "backup.acme-corp.example. 300 IN NSEC dc01.corp…", c: "key" },
        { t: ";; NSEC chain walked — NSEC3 would block this", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="dnssec">DNSSEC</button> proves a name is missing by naming the next one. <button class="term" data-term="nsec">NSEC</button> therefore lets you <button class="term" data-term="zonewalk">walk</button> the zone.',
    pent: { ex: 3, why: "A chain of small queries — still visible." },
    target: {
      st: "reply",
      state: "WALKED",
      text: "Each NSEC answer named the next record.",
      log: "NSEC chain queries · src 203.0.113.99",
    },
  },

  {
    title: "What is already cached?",
    dur: 8,
    hl: [1],
    focus: "ns",
    term: {
      cmd: "dig +norecurse mail.acme-corp.example @203.0.113.53",
      outAt: 56.5,
      out: [
        { t: "mail.acme-corp.example. 118 IN A 203.0.113.25", c: "ok" },
        { t: "# TTL 118 of 3600 — someone queried this recently", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="norecurse">+norecurse</button> reads only its cache. A short remaining <button class="term" data-term="ttl">TTL</button> is <button class="term" data-term="cachesnoop">cache snooping</button> — evidence of behaviour.',
    pent: { ex: 1, why: "A single quiet lookup. Barely a ripple." },
    target: {
      st: "reply",
      state: "CACHED",
      text: "Answered from cache without asking anyone.",
      log: "query A +norecurse · cache hit",
    },
  },

  {
    title: "The loud option",
    dur: 9,
    hl: [1],
    focus: "ns",
    term: {
      cmd: "dnsrecon -d acme-corp.example -t brt -D subdomains.txt",
      outAt: 67.2,
      out: [
        { t: "[*] 1000 names tried — 998 NXDOMAIN", c: "dim" },
        { t: "[+] jenkins.acme-corp.example  203.0.113.60", c: "warn" },
      ],
    },
    feed: 'Wordlist <button class="term" data-term="brute">brute force</button> found one more host — at the cost of a thousand failed lookups in their log. <strong>Prefer the transfer.</strong>',
    pent: { ex: 4, why: "A thousand queries is the loudest thing here." },
    target: {
      st: "log",
      state: "FLOODED",
      text: "Answered 1000 lookups, mostly NXDOMAIN.",
      log: "brute-force pattern · 1000 queries · src 203.0.113.99",
    },
  },

  {
    title: "The whole zone",
    dur: 7,
    focus: null,
    feed: "One version string, one policy check, <strong>one transfer</strong> — and the internal network named itself. Brute force added a single host.",
    pent: { ex: 4, why: "Evidence captured. No host contacted." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Fully enumerated by its own answers.",
      log: "session closed",
    },
  },

  {
    title: "Pentester rule #9",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #9 — name the server, then ask once.</strong> One transfer beats a thousand guesses, and open recursion is a sentence, not a demonstration.",
    pent: { ex: 4, why: "Next: SMTP banners and user enumeration." },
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
    t0: 8.6,
    t1: 9.6,
    from: "pent",
    to: "ns",
    color: COL.cyan,
    label: "UDP · version.bind?",
    snd: "send",
  },
  { k: "gate", t0: 9.1, snd: "gate" },
  {
    k: "packet",
    t0: 9.9,
    t1: 10.9,
    from: "ns",
    to: "pent",
    color: COL.ice,
    label: '"9.16.1-Ubuntu"',
    snd: "reply",
  },
  { k: "pulse", t0: 10.9, at: "ver", color: COL.ice, snd: "gate" },

  {
    k: "packet",
    t0: 18.2,
    t1: 19.4,
    from: "pent",
    to: "ns",
    color: COL.violet,
    label: "recursion? NSID?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 19.8,
    t1: 21.0,
    from: "ns",
    to: "pent",
    color: COL.amber,
    label: "ENABLED · ns1-acme",
    snd: "reply",
  },
  { k: "pulse", t0: 21.0, at: "gate", color: COL.amber, snd: "bad" },

  {
    k: "packet",
    t0: 26.6,
    t1: 27.8,
    from: "pent",
    to: "ns",
    color: COL.violet,
    label: "TCP · AXFR request",
    snd: "send",
  },
  {
    k: "packet",
    t0: 28.4,
    t1: 31.6,
    from: "zone",
    to: "pent",
    color: COL.mint,
    label: "14 records · full zone",
    snd: "reply",
  },
  { k: "pulse", t0: 31.6, at: "zone", color: COL.mint, snd: "good" },

  { k: "pulse", t0: 35.0, at: "zone", color: COL.orange, snd: "tick" },
  { k: "pulse", t0: 36.5, at: "zone", color: COL.orange, snd: "tick" },

  {
    k: "packet",
    t0: 44.8,
    t1: 46.0,
    from: "pent",
    to: "ns",
    color: COL.cyan,
    label: "NSEC next?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 46.4,
    t1: 47.6,
    from: "ns",
    to: "pent",
    color: COL.violet,
    label: "NSEC chain link",
    snd: "reply",
  },
  { k: "pulse", t0: 47.8, at: "zone", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 54.0,
    t1: 55.0,
    from: "pent",
    to: "ns",
    color: COL.cyan,
    label: "+norecurse mail?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 55.3,
    t1: 56.3,
    from: "ns",
    to: "pent",
    color: COL.mint,
    label: "cache hit · TTL 118",
    snd: "reply",
  },
  { k: "pulse", t0: 56.5, at: "ns", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 62.2,
    t1: 63.2,
    from: "pent",
    to: "ns",
    color: COL.violet,
    label: "wordlist ×1000",
    snd: "send",
  },
  {
    k: "packet",
    t0: 63.4,
    t1: 64.4,
    from: "pent",
    to: "ns",
    color: COL.violet,
    label: "NXDOMAIN ×998",
    snd: "send",
  },
  {
    k: "packet",
    t0: 64.6,
    t1: 65.6,
    from: "pent",
    to: "ns",
    color: COL.violet,
    label: "jenkins?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 66.0,
    t1: 67.2,
    from: "ns",
    to: "pent",
    color: COL.orange,
    label: "1 new host",
    snd: "reply",
  },
  { k: "ripple", t0: 67.2, at: "ns", color: COL.amber, snd: "drop" },

  { k: "pulse", t0: 68.4, at: "ver", color: COL.ice, snd: "tick" },
  { k: "pulse", t0: 68.9, at: "gate", color: COL.amber, snd: "tick" },
  { k: "pulse", t0: 69.4, at: "zone", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 69.9, at: "ns", color: COL.cyan, snd: "tick" },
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

/* zone rows */
const zoneBody = $("zone-body");
RECORDS.forEach((r) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "z-row" + (r.internal ? " internal" : "");
  b.dataset.type = r.t;
  b.dataset.search = (r.n + " " + r.v + " " + r.t).toLowerCase();
  b.dataset.tip = "Jump to this record";
  b.innerHTML = `<span class="z-name">••••••••</span><span class="zt t-${r.t}">${r.t}</span>
    <span class="z-val">—</span><span class="z-ttl">—</span>`;
  b.addEventListener("click", () => {
    seek(Math.max(0, r.at - 1.5));
    audio.play("click");
  });
  zoneBody.appendChild(b);
});
const zRows = [...zoneBody.children];
const zoneEmpty = document.createElement("p");
zoneEmpty.className = "z-empty";
zoneEmpty.hidden = true;
zoneEmpty.textContent = "No records match this filter.";
zoneBody.appendChild(zoneEmpty);

let zType = "all",
  zQuery = "";
function filterZone() {
  let shown = 0;
  zRows.forEach((row) => {
    const ok =
      (zType === "all" || row.dataset.type === zType) &&
      (!zQuery || row.dataset.search.includes(zQuery));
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
    zType = chip.dataset.type;
    filterZone();
    audio.play("click");
  }),
);
$("zone-search").addEventListener("input", (e) => {
  zQuery = e.target.value.trim().toLowerCase();
  filterZone();
});

const postCards = [...document.querySelectorAll(".post")];
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — dns",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs9") || "{}");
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
    "trace.prefs9",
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

/* which transport is live, and how far through its window */
function winState(wins, T) {
  for (const [a, b] of wins) {
    if (T >= a - 0.3 && T <= b + 0.45)
      return { on: true, fill: Math.max(0, Math.min(1, (T - a) / (b - a))) };
  }
  return { on: false, fill: 0 };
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
  transCount = $("trans-count"),
  zoneCount = $("zone-count"),
  trUdp = $("tr-udp"),
  trTcp = $("tr-tcp"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastTrans = "",
  lastPosts = -1,
  lastZone = -1;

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

  /* transport monitor */
  const u = winState(QUERY_WINDOWS, T),
    t = winState(TRANSFER_WINDOWS, T);
  const sig = (u.on ? "1" : "0") + (t.on ? "1" : "0");
  if (sig !== lastTrans) {
    lastTrans = sig;
    trUdp.classList.toggle("live", u.on);
    trUdp.querySelector(".tr-state").textContent = u.on ? "query" : "idle";
    trTcp.classList.toggle("live", t.on);
    trTcp.querySelector(".tr-state").textContent = t.on ? "streaming" : "idle";
    transCount.textContent = `${(u.on ? 1 : 0) + (t.on ? 1 : 0)} / 2 active`;
  }
  trUdp.querySelector(".tr-flow i").style.width = u.fill * 100 + "%";
  trTcp.querySelector(".tr-flow i").style.width = t.fill * 100 + "%";

  /* posture */
  let known = 0;
  postCards.forEach((card, k) => {
    const on = T >= POSTURE[k].at;
    if (on) known++;
    card.classList.toggle("found", on);
    const v = card.querySelector(".p-v"),
      n = card.querySelector(".p-n");
    const vt = on ? POSTURE[k].v : "—";
    if (v.textContent !== vt) v.textContent = vt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? POSTURE[k].n : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });
  if (known !== lastPosts) {
    lastPosts = known;
  }

  /* zone dump */
  let count = 0;
  zRows.forEach((row, k) => {
    const r = RECORDS[k],
      on = T >= r.at;
    if (on) count++;
    row.classList.toggle("found", on);
    row.classList.toggle("now", on && T - r.at < 1.6);
    const c = row.children;
    const n = on ? r.n : "••••••••",
      v = on ? r.v : "—",
      ttl = on ? r.ttl : "—";
    if (c[0].textContent !== n) c[0].textContent = n;
    if (c[2].textContent !== v) c[2].textContent = v;
    if (c[3].textContent !== ttl) c[3].textContent = ttl;
  });
  if (count !== lastZone) {
    lastZone = count;
    zoneCount.textContent = `${count} / ${RECORDS.length} records`;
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

/* copy the discovered zone as a real zone file */
$("zone-copy").addEventListener("click", async () => {
  const seen = RECORDS.filter((r) => state.T >= r.at);
  if (!seen.length) {
    toast("No records transferred yet — play or seek to the AXFR step.");
    return;
  }
  const text =
    `; acme-corp.example — transferred from 203.0.113.53 (simulated, authorized test)\n` +
    seen.map((r) => `${r.n}\t${r.ttl}\tIN\t${r.t}\t${r.v}`).join("\n") +
    "\n";
  try {
    await navigator.clipboard.writeText(text);
    toast(
      `${seen.length} record${seen.length === 1 ? "" : "s"} copied as a zone file.`,
    );
    audio.play("good");
  } catch {
    toast("Clipboard blocked by the browser.");
  }
});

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
            ? "Checkpoint cleared — one port, two transports. ✔"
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
    scene: "dns",
    reducedMotion: REDUCED,
    queryWindows: QUERY_WINDOWS,
    transferWindows: TRANSFER_WINDOWS,
    verAt: VER_AT,
    gateAt: GATE_AT,
    zoneAt: ZONE_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · NAME SERVER"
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
filterZone();
syncDom(0, true);
paintPlay();
initReveal();
