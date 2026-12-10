/* Lesson 07 · SMB — dialect, session, shares, rights, RPC.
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

const SIGN_AT = 12.4;
const SESSION_AT = 19.8;
const SHARE_AT = { public: 21.6, finance: 21.9, ipc: 22.2 };
const PERM_AT = { public: 30.0, finance: 30.3, ipc: 30.6 };
const DOMAIN_AT = 57.0;
const RPC_AT = 49.2;

const STATS = [
  {
    at: 12.6,
    v: "445/tcp open",
    n: "Direct SMB over TCP. No NetBIOS layer needed.",
  },
  {
    at: 13.2,
    v: "SMB 3.1.1",
    n: "SMB1 disabled — good. 3.1.1 adds pre-auth integrity.",
  },
  {
    at: 13.5,
    v: "enabled, not required",
    n: "Clients may skip signing. This is the relay gap.",
  },
  { at: 21.6, v: "accepted", n: "Empty user and password opened a session." },
];

const SHARES = [
  {
    n: "Public",
    c: "Company handbooks",
    p: "READ ONLY",
    cls: "read",
    at: SHARE_AT.public,
    perm: PERM_AT.public,
    id: "public",
  },
  {
    n: "Finance",
    c: "Restricted — payroll",
    p: "NO ACCESS",
    cls: "none",
    at: SHARE_AT.finance,
    perm: PERM_AT.finance,
    id: "finance",
  },
  {
    n: "IPC$",
    c: "Remote IPC",
    p: "RPC PIPE",
    cls: "rpc",
    at: SHARE_AT.ipc,
    perm: PERM_AT.ipc,
    id: "ipc",
  },
];

const RPC = [
  {
    at: 49.2,
    items: [
      "d.reyes (500)",
      "k.osei (1104)",
      "a.lindqvist (1105)",
      "svc_backup (1106)",
    ],
  },
  {
    at: 49.7,
    items: [
      "Domain Admins (512)",
      "IT Operations (1108)",
      "Finance Users (1109)",
    ],
  },
];

const REPORTS = [
  {
    at: 49.7,
    text: `F-01 · MEDIUM · Null session permits share and RPC enumeration
Asset: 203.0.113.30:445 (Acme Corp, authorized test)
Evidence: smbclient -L //203.0.113.30 -N listed Public, Finance and IPC$.
          rpcclient -U '' -N returned 4 domain users and 3 groups with RIDs.
Impact: an unauthenticated attacker can map shares, accounts and privilege groups before any credential is stolen.
Remediation: enable RestrictNullSessAccess, disable the guest account, block anonymous RPC and audit share ACLs.
Note: no file was opened and no password was attempted.`,
  },
  {
    at: 60.5,
    text: `F-02 · HIGH · SMB signing enabled but not required
Asset: 203.0.113.30:445 — ACME domain member (authorized test)
Evidence: nmap smb-security-mode reports message_signing: enabled (but not required).
Impact: clients may negotiate unsigned sessions, leaving the environment exposed to NTLM relay and man-in-the-middle.
Remediation: enforce "Microsoft network server: Digitally sign communications (always)" and the matching client policy;
             pair with LDAP signing and channel binding on domain controllers.
Note: no relay was performed. Configuration evidence only.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.30:445 · enumerate rights, open nothing",
      outAt: 3.4,
      out: [
        { t: "# no password guessing · no relay · no file reads", c: "dim" },
      ],
    },
    feed: 'Acme shares files over <button class="term" data-term="smb">SMB</button>. We ask three questions in order: <strong>who are you</strong>, <strong>which share</strong>, <strong>what may you do</strong>.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Listening on 445. No session negotiated.",
      log: "—",
    },
  },

  {
    title: "Negotiate the dialect",
    dur: 9,
    hl: [3],
    focus: "sign",
    term: {
      cmd: "nmap -p445 --script smb-protocols,smb-security-mode 203.0.113.30",
      outAt: 12.6,
      out: [
        { t: "445/tcp open  microsoft-ds", c: "ok" },
        {
          t: "| smb-protocols: 2.0.2, 2.1, 3.0, 3.1.1 (SMBv1 disabled)",
          c: "out",
        },
        { t: "| smb-security-mode:", c: "out" },
        { t: "|_  message_signing: enabled (but not required)", c: "warn" },
      ],
    },
    feed: 'The <button class="term" data-term="dialect">dialect</button> is the version. SMB1 is off — good. But <button class="term" data-term="signing">signing</button> is <strong>optional</strong>, and that is a finding.',
    pent: { ex: 3, why: "Script scan — loud and logged." },
    target: {
      st: "reply",
      state: "NEGOTIATED",
      text: "Offered SMB 3.1.1 and optional signing.",
      log: "negotiate · src 203.0.113.99",
    },
  },

  {
    title: "Who are you? Nobody.",
    dur: 9,
    hl: [0],
    focus: "auth",
    term: {
      cmd: "smbclient -L //203.0.113.30 -N",
      outAt: 21.6,
      out: [
        { t: "Sharename       Type      Comment", c: "dim" },
        { t: "Public          Disk      Company handbooks", c: "key" },
        { t: "Finance         Disk      Restricted — payroll", c: "warn" },
        { t: "IPC$            IPC       Remote IPC", c: "out" },
      ],
    },
    feed: '<code>-N</code> sends no password. A <button class="term" data-term="nullsession">null session</button> should fail — here it <strong>lists the shares</strong>.',
    pent: { ex: 3, why: "Anonymous session attempt in their security log." },
    target: {
      st: "log",
      state: "SESSION",
      text: "Accepted an empty identity and listed shares.",
      log: "SESSION_SETUP anonymous · src 203.0.113.99",
    },
  },

  {
    title: "What may you actually do?",
    dur: 9,
    hl: [1],
    focus: "finance",
    term: {
      cmd: "smbmap -H 203.0.113.30 -u '' -p ''",
      outAt: 30.0,
      out: [
        { t: "Public      READ ONLY", c: "ok" },
        { t: "Finance     NO ACCESS", c: "bad" },
        { t: "IPC$        READ ONLY   (RPC pipe)", c: "key" },
      ],
    },
    feed: 'A name is not a right. <button class="term" data-term="smbmap">smbmap</button> reports the <button class="term" data-term="acl">ACL</button> you hold: <strong>read here, denied there</strong>.',
    pent: { ex: 3, why: "Permission probes across three shares." },
    target: {
      st: "reply",
      state: "ACL SENT",
      text: "Returned per-share permissions.",
      log: "TREE_CONNECT ×3 · access checks",
    },
  },

  {
    title: "Walk the public share",
    dur: 9,
    hl: [0],
    focus: "public",
    term: {
      cmd: "smbclient //203.0.113.30/Public -N -c 'ls'",
      outAt: 39.4,
      out: [
        {
          t: "onboarding.pdf        A   284122  Mon Nov  2 03:14:07 2026",
          c: "out",
        },
        {
          t: "wifi-guest.txt        A      412  Fri Nov 20 11:02:55 2026",
          c: "warn",
        },
        {
          t: "it-scripts            D        0  Sat Nov 28 22:02:11 2026",
          c: "key",
        },
      ],
    },
    feed: '<button class="term" data-term="treeconnect">TREE_CONNECT</button> attaches to one share. Names and dates are enough — <strong>we open nothing</strong>.',
    pent: { ex: 2, why: "Ordinary listing inside an anonymous session." },
    target: {
      st: "reply",
      state: "LISTED",
      text: "Returned three entries from Public.",
      log: "QUERY_DIRECTORY Public · 3 entries",
    },
  },

  {
    title: "IPC$ is a pipe",
    dur: 9,
    hl: [0],
    focus: "ipc",
    term: {
      cmd: "rpcclient -U '' -N 203.0.113.30 -c 'enumdomusers; enumdomgroups'",
      outAt: 49.2,
      out: [
        { t: "user:[d.reyes] rid:[0x1f4]", c: "warn" },
        {
          t: "user:[k.osei] rid:[0x450]   user:[svc_backup] rid:[0x452]",
          c: "out",
        },
        { t: "group:[Domain Admins] rid:[0x200]", c: "key" },
      ],
    },
    feed: '<button class="term" data-term="ipc">IPC$</button> holds <button class="term" data-term="namedpipe">named pipes</button>, not files. Through them, <button class="term" data-term="rpc">RPC</button> hands over <strong>users and groups</strong>.',
    pent: { ex: 4, why: "Account enumeration is the loudest lookup here." },
    target: {
      st: "log",
      state: "RPC",
      text: "Answered user and group enumeration.",
      log: "samr lookup · anonymous · logged",
    },
  },

  {
    title: "Name the machine",
    dur: 8,
    hl: [1],
    focus: "domain",
    term: {
      cmd: "nmap -p445 --script smb-os-discovery 203.0.113.30",
      outAt: 57.2,
      out: [
        { t: "OS: Windows Server 2019 Standard 17763", c: "out" },
        { t: "Computer name: FS01   Domain: ACME", c: "key" },
        { t: "Forest: acme-corp.example", c: "out" },
      ],
    },
    feed: "SMB volunteers the <strong>hostname, OS build and domain</strong>. That single reply places the box inside the network map.",
    pent: { ex: 3, why: "Another script probe in the log." },
    target: {
      st: "reply",
      state: "IDENTIFIED",
      text: "Published FS01, ACME and its build number.",
      log: "os-discovery · src 203.0.113.99",
    },
  },

  {
    title: "Optional is not enforced",
    dur: 8,
    focus: "sign",
    feed: 'Signing <em>enabled</em> is an offer; <strong>required</strong> is enforcement. That gap is where <button class="term" data-term="relay">relay</button> lives — report it, never demonstrate it.',
    pent: { ex: 3, why: "Reasoning step. Nothing new sent." },
    target: {
      st: "log",
      state: "AT RISK",
      text: "Unsigned sessions remain negotiable.",
      log: "policy gap recorded",
    },
  },

  {
    title: "The whole map",
    dur: 7,
    focus: null,
    feed: "One dialect, one null session, three shares, two permissions and a domain name — with <strong>no file opened</strong>.",
    pent: { ex: 3, why: "Evidence captured. Nothing collected." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Session closed. Controls documented.",
      log: "TREE_DISCONNECT · logoff",
    },
  },

  {
    title: "Pentester rule #7",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #7 — a share name is not a permission.</strong> Prove the right, then stop at the answer, not at the file.",
    pent: { ex: 3, why: "Next: NFS exports and host trust." },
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
    t0: 9.8,
    t1: 11.0,
    from: "pent",
    to: "smb",
    color: COL.violet,
    label: "negotiate 445",
    snd: "send",
  },
  { k: "gate", t0: 10.4, snd: "gate" },
  {
    k: "packet",
    t0: 11.2,
    t1: 12.4,
    from: "smb",
    to: "pent",
    color: COL.blue,
    label: "SMB 3.1.1 · signing optional",
    snd: "reply",
  },
  { k: "pulse", t0: 12.4, at: "sign", color: COL.amber, snd: "gate" },

  {
    k: "packet",
    t0: 17.4,
    t1: 18.6,
    from: "pent",
    to: "auth",
    color: COL.cyan,
    label: "SESSION_SETUP (null)",
    snd: "send",
  },
  {
    k: "packet",
    t0: 18.8,
    t1: 19.8,
    from: "auth",
    to: "smb",
    color: COL.cyan,
    label: "anonymous accepted",
    snd: "send",
  },
  {
    k: "packet",
    t0: 20.2,
    t1: 21.4,
    from: "smb",
    to: "pent",
    color: COL.mint,
    label: "3 shares",
    snd: "reply",
  },
  { k: "pulse", t0: 21.6, at: "public", color: COL.mint, snd: "gate" },
  { k: "pulse", t0: 21.9, at: "finance", color: COL.red, snd: "tick" },
  { k: "pulse", t0: 22.2, at: "ipc", color: COL.violet, snd: "tick" },

  {
    k: "packet",
    t0: 26.6,
    t1: 28.0,
    from: "pent",
    to: "smb",
    color: COL.violet,
    label: "access check ×3",
    snd: "send",
  },
  {
    k: "packet",
    t0: 28.4,
    t1: 29.8,
    from: "smb",
    to: "pent",
    color: COL.mint,
    label: "READ / NO ACCESS",
    snd: "reply",
  },
  { k: "pulse", t0: 30.0, at: "public", color: COL.mint, snd: "gate" },
  { k: "ripple", t0: 30.3, at: "finance", color: COL.red, snd: "drop" },
  { k: "pulse", t0: 30.6, at: "ipc", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 36.0,
    t1: 37.4,
    from: "pent",
    to: "public",
    color: COL.cyan,
    label: "TREE_CONNECT Public",
    snd: "send",
  },
  {
    k: "packet",
    t0: 37.8,
    t1: 39.2,
    from: "public",
    to: "pent",
    color: COL.mint,
    label: "3 entries",
    snd: "reply",
  },
  { k: "pulse", t0: 39.4, at: "public", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 45.8,
    t1: 47.2,
    from: "pent",
    to: "ipc",
    color: COL.violet,
    label: "RPC bind",
    snd: "send",
  },
  {
    k: "packet",
    t0: 47.6,
    t1: 49.0,
    from: "ipc",
    to: "pent",
    color: COL.violet,
    label: "users + groups",
    snd: "reply",
  },
  { k: "pulse", t0: 49.2, at: "ipc", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 54.0,
    t1: 55.4,
    from: "pent",
    to: "smb",
    color: COL.violet,
    label: "os-discovery",
    snd: "send",
  },
  {
    k: "packet",
    t0: 55.8,
    t1: 57.0,
    from: "smb",
    to: "pent",
    color: COL.ice,
    label: "FS01 · ACME · 2019",
    snd: "reply",
  },
  { k: "pulse", t0: 57.0, at: "domain", color: COL.ice, snd: "gate" },

  { k: "pulse", t0: 60.5, at: "sign", color: COL.amber, snd: "bad" },
  { k: "pulse", t0: 61.2, at: "auth", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 61.9, at: "smb", color: COL.blue, snd: "tick" },

  { k: "pulse", t0: 67.4, at: "public", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 67.9, at: "finance", color: COL.red, snd: "tick" },
  { k: "pulse", t0: 68.4, at: "ipc", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 68.9, at: "domain", color: COL.ice, snd: "tick" },
  { k: "pulse", t0: 69.4, at: "sign", color: COL.amber, snd: "tick" },
  { k: "pulse", t0: 74.6, at: "pent", color: COL.mint, snd: "good" },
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
const statCards = [...document.querySelectorAll(".stat")];
const shareRows = [...document.querySelectorAll(".sh-row[data-share]")];
shareRows.forEach((row, k) => {
  row.dataset.tip = "Jump to this share";
  row.addEventListener("click", () => {
    seek(Math.max(0, SHARES[k].perm - 2.5));
    audio.play("click");
  });
});
const rpcCards = [...document.querySelectorAll(".rpc-card")];
rpcCards.forEach((card, k) => {
  card.dataset.tip = "Jump to this RPC lookup";
  card.addEventListener("click", () => {
    seek(Math.max(0, RPC[k].at - 2.5));
    audio.play("click");
  });
});
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — smb",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs7") || "{}");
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
    "trace.prefs7",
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
  sessionCount = $("session-count"),
  shareCount = $("share-count"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastStats = -1,
  lastShares = -1;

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

  /* session board */
  let known = 0;
  statCards.forEach((card, k) => {
    const on = T >= STATS[k].at;
    if (on) known++;
    card.classList.toggle("found", on);
    const v = card.querySelector(".s-v"),
      n = card.querySelector(".s-n");
    const vt = on ? STATS[k].v : "—";
    if (v.textContent !== vt) v.textContent = vt;
    if (on && n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? STATS[k].n : (n.dataset.locked ?? n.textContent);
    if (n.textContent !== nt) n.textContent = nt;
  });
  if (known !== lastStats) {
    lastStats = known;
    sessionCount.textContent = `${known} / 4 known`;
  }

  /* share matrix */
  let mapped = 0;
  shareRows.forEach((row, k) => {
    const sh = SHARES[k],
      listed = T >= sh.at,
      on = T >= sh.perm;
    if (on) mapped++;
    row.classList.toggle("found", listed);
    row.classList.toggle("now", s.focus === sh.id);
    const cells = row.children;
    const n = listed ? sh.n : "••••••••",
      c = listed ? sh.c : "—",
      p = on ? sh.p : "—";
    if (cells[0].textContent !== n) cells[0].textContent = n;
    if (cells[1].textContent !== c) cells[1].textContent = c;
    if (cells[2].textContent !== p) cells[2].textContent = p;
    cells[2].className = "perm" + (on ? " " + sh.cls : "");
  });
  if (mapped !== lastShares) {
    lastShares = mapped;
    shareCount.textContent = `${mapped} / 3 mapped`;
  }

  /* RPC results */
  rpcCards.forEach((card, k) => {
    const on = T >= RPC[k].at;
    card.classList.toggle("found", on);
    const chips = [...card.querySelectorAll(".rpc-list span")];
    chips.forEach((chip, j) => {
      const txt = on ? RPC[k].items[j] : "••••";
      if (chip.textContent !== txt) chip.textContent = txt;
    });
  });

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
            ? "Checkpoint cleared — names are not rights. ✔"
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
    scene: "smb",
    reducedMotion: REDUCED,
    sessionAt: SESSION_AT,
    shareAt: SHARE_AT,
    permAt: PERM_AT,
    signAt: SIGN_AT,
    domainAt: DOMAIN_AT,
    rpcAt: RPC_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · SMB SESSION"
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
