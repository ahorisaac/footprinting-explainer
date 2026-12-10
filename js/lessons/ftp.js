/* Lesson 06 · FTP — one control wire, one data wire that opens per transfer.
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

const CONTROL_AT = 9.4;
const BANNER_AT = 11.2;
const FILES_AT = 31.4;
const MARKER_AT = 57.2;
/* the data channel is only alive inside these windows */
const DATA_WINDOWS = [
  [29.8, 31.4],
  [36.0, 37.6],
  [55.6, 57.2],
];
const DATA_PORTS = ["30021/tcp", "30044/tcp", "30067/tcp"];

const CODES = [
  { n: "220", at: 11.2 },
  { n: "230", at: 20.8 },
  { n: "227", at: 29.4 },
  { n: "150", at: 29.8 },
  { n: "226", at: 58.6 },
];

const ENTRIES = [
  { n: "incoming/", size: "dir", date: "2026-11-28", at: 31.6, dir: true },
  { n: "notes.txt", size: "1.3 KB", date: "2026-11-02", at: 31.9 },
  { n: "backup-2026-11.zip", size: "2.0 MB", date: "2026-11-28", at: 32.2 },
  {
    n: "trace-probe.txt",
    size: "24 B",
    date: "just now",
    at: 58.8,
    marker: true,
  },
];

const REPORTS = [
  {
    at: 48.4,
    text: `F-01 · MEDIUM · Cleartext FTP with anonymous read access
Asset: 203.0.113.20:21 (Acme Corp, authorized test)
Evidence: banner "220 (vsFTPd 3.0.3)"; USER anonymous / PASS anonymous@ -> "230 Login successful".
          Directory listing returned over an unencrypted control and data channel.
Impact: anyone on the path can read credentials and transferred data; anonymous users can enumerate files.
Remediation: disable anonymous access, require FTPS (explicit AUTH TLS) or migrate to SFTP on 22.
Note: no file was downloaded. Names, sizes and timestamps only.`,
  },
  {
    at: 58.6,
    text: `F-02 · HIGH · Anonymous write access to /incoming
Asset: 203.0.113.20:21/incoming (Acme Corp, authorized test)
Evidence: STOR trace-probe.txt as anonymous returned "150" then "226 Transfer complete".
          A 24-byte text marker was written, hashed for evidence, and removed.
Impact: unauthenticated attackers can stage files, abuse the host for malware distribution or fill the disk.
Remediation: remove anonymous write, mount uploads noexec/nosuid, quota the share, alert on anonymous STOR.
Note: no payload, script or executable was uploaded at any point.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.20:21 · listing allowed, one marker upload",
      outAt: 3.4,
      out: [
        { t: "# no downloads · marker file removed after evidence", c: "dim" },
      ],
    },
    feed: "Acme runs a file server. Before touching a single file, we learn how FTP <strong>talks</strong> — because it uses two connections, not one.",
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Listening on 21. Nobody has said hello.",
      log: "—",
    },
  },

  {
    title: "Knock and read the banner",
    dur: 9,
    hl: [1],
    focus: "banner",
    term: {
      cmd: "nc -nv 203.0.113.20 21",
      outAt: 11.4,
      out: [
        { t: "(UNKNOWN) [203.0.113.20] 21 (ftp) open", c: "out" },
        { t: "220 (vsFTPd 3.0.3)", c: "ok" },
      ],
    },
    feed: 'Connect to 21 and the server introduces itself. The <button class="term" data-term="banner">banner</button> hands you <strong>software and version</strong> for free.',
    pent: { ex: 2, why: "Direct connection — your IP is in their log." },
    target: {
      st: "reply",
      state: "READY",
      text: "Announced vsFTPd 3.0.3 and held the line open.",
      log: "connect · src 203.0.113.99 · 220 sent",
    },
  },

  {
    title: "The guest door",
    dur: 9,
    hl: [0],
    focus: "ftp",
    term: {
      cmd: "nmap -p21 --script ftp-anon 203.0.113.20",
      outAt: 21.0,
      out: [
        {
          t: "| ftp-anon: Anonymous FTP login allowed (FTP code 230)",
          c: "warn",
        },
        { t: "|_-rw-r--r-- 1 0 0 1284 Nov 02 03:14 notes.txt", c: "out" },
      ],
    },
    feed: '<button class="term" data-term="anonymous">Anonymous</button> is a real FTP feature. <code>230</code> without a password means the guest door is <strong>open</strong>.',
    pent: { ex: 3, why: "Script probe — an obvious, logged login attempt." },
    target: {
      st: "log",
      state: "LOGGED IN",
      text: "Accepted anonymous. Session opened.",
      log: "USER anonymous · 230 · src 203.0.113.99",
    },
  },

  {
    title: "List the directory",
    dur: 9,
    hl: [0],
    focus: "files",
    term: {
      cmd: "curl -s -u anonymous:anonymous ftp://203.0.113.20/",
      outAt: 31.6,
      out: [
        { t: "drwxr-xr-x  2 0 0  4096 Nov 28 22:02 incoming", c: "key" },
        { t: "-rw-r--r--  1 0 0  1284 Nov 02 03:14 notes.txt", c: "out" },
        {
          t: "-rw-r--r--  1 0 0 2048112 Nov 28 22:02 backup-2026-11.zip",
          c: "out",
        },
      ],
    },
    feed: "<code>PASV</code> then <code>LIST</code>. The listing arrives on a <strong>second connection</strong> — names and dates, not contents.",
    pent: { ex: 2, why: "Ordinary anonymous session traffic." },
    target: {
      st: "reply",
      state: "LISTED",
      text: "Opened a data port and sent the index.",
      log: "PASV 30021 · LIST · 226",
    },
  },

  {
    title: "Two channels, one session",
    dur: 8,
    focus: "data",
    feed: '<button class="term" data-term="controlch">Control</button> stays on 21 the whole time. <button class="term" data-term="datach">Data</button> opens per transfer, then <strong>closes</strong>. Block the data range and listings hang while commands still answer.',
    pent: { ex: 2, why: "Same session, second socket." },
    target: {
      st: "reply",
      state: "DATA OPEN",
      text: "A fresh high port for every transfer.",
      log: "PASV 30044 · TYPE I · 226",
    },
  },

  {
    title: "Credentials in the clear",
    dur: 9,
    hl: [1],
    focus: "ftp",
    term: {
      cmd: "curl -sv -u anonymous:anonymous ftp://203.0.113.20/ 2>&1 | grep -E 'USER|PASS|230'",
      outAt: 48.4,
      out: [
        { t: "> USER anonymous", c: "out" },
        { t: "> PASS anonymous@", c: "warn" },
        { t: "< 230 Login successful.", c: "ok" },
      ],
    },
    feed: 'No TLS. <code>USER</code> and <code>PASS</code> travel as <button class="term" data-term="cleartext">cleartext</button> — readable by anyone on the path.',
    pent: { ex: 2, why: "Verbose output shows exactly what went on the wire." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Accepted the credentials without encryption.",
      log: "USER/PASS in clear · 230",
    },
  },

  {
    title: "Prove write, safely",
    dur: 9,
    hl: [0],
    focus: "files",
    term: {
      cmd: "curl -s -T trace-probe.txt -u anonymous:anonymous ftp://203.0.113.20/incoming/",
      outAt: 58.8,
      out: [
        {
          t: "# 150 → 226 Transfer complete — anonymous WRITE confirmed",
          c: "warn",
        },
      ],
    },
    feed: '<button class="term" data-term="stor">STOR</button> with a 24-byte <button class="term" data-term="marker">marker</button>. <code>226</code> proves anyone can <strong>write here</strong> — no payload, ever.',
    pent: { ex: 4, why: "A write is the loudest thing you can do here." },
    target: {
      st: "log",
      state: "WRITTEN",
      text: "Accepted an anonymous upload into /incoming.",
      log: "STOR trace-probe.txt · 226 · src 203.0.113.99",
    },
  },

  {
    title: "FTPS is not SFTP",
    dur: 8,
    hl: [1],
    focus: "ftp",
    term: {
      cmd: "nmap -p 21,990,22 203.0.113.20",
      outAt: 64.4,
      out: [
        { t: "21/tcp  open  ftp", c: "ok" },
        { t: "990/tcp closed ftps", c: "bad" },
        { t: "22/tcp  open  ssh", c: "ok" },
      ],
    },
    feed: '21 open, 990 closed, 22 open: <strong>no FTPS</strong>, but a separate <button class="term" data-term="sftp">SFTP</button> exists on SSH. Two protocols, two findings.',
    pent: { ex: 3, why: "Port scan — noisy but inside the scope." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Answered on 21 and 22; refused 990.",
      log: "SYN 21,990,22 · src 203.0.113.99",
    },
  },

  {
    title: "The whole session",
    dur: 7,
    focus: null,
    feed: "One banner, one guest login, three directory entries, one marker — and a protocol that <strong>never encrypted a byte</strong>.",
    pent: { ex: 3, why: "Evidence captured. Marker removed." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Session closed. Nothing downloaded.",
      log: "QUIT · 221 · session ended",
    },
  },

  {
    title: "Pentester rule #6",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #6 — read the reply code before you touch the file.</strong> A listing is evidence; a download needs its own authorization.",
    pent: { ex: 3, why: "Next: SMB and null sessions on 445." },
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
    t1: 9.4,
    from: "pent",
    to: "ftp",
    color: COL.cyan,
    label: "TCP 21 connect",
    snd: "send",
  },
  { k: "gate", t0: 8.8, snd: "gate" },
  {
    k: "packet",
    t0: 9.8,
    t1: 11.2,
    from: "ftp",
    to: "pent",
    color: COL.mint,
    label: "220 vsFTPd 3.0.3",
    snd: "reply",
  },
  { k: "pulse", t0: 11.2, at: "banner", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 17.6,
    t1: 19.0,
    from: "pent",
    to: "ftp",
    color: COL.violet,
    label: "USER anonymous",
    snd: "send",
  },
  {
    k: "packet",
    t0: 19.4,
    t1: 20.8,
    from: "ftp",
    to: "pent",
    color: COL.mint,
    label: "230 login OK",
    snd: "reply",
  },
  { k: "pulse", t0: 20.8, at: "ftp", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 27.0,
    t1: 28.2,
    from: "pent",
    to: "ftp",
    color: COL.cyan,
    label: "PASV",
    snd: "send",
  },
  {
    k: "packet",
    t0: 28.4,
    t1: 29.4,
    from: "ftp",
    to: "pent",
    color: COL.violet,
    label: "227 port 30021",
    snd: "reply",
  },
  {
    k: "packet",
    t0: 29.8,
    t1: 31.4,
    from: "data",
    to: "pent",
    color: COL.violet,
    label: "LIST payload",
    snd: "reply",
  },
  { k: "pulse", t0: 31.4, at: "files", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 34.4,
    t1: 35.4,
    from: "pent",
    to: "ftp",
    color: COL.cyan,
    label: "TYPE I",
    snd: "send",
  },
  {
    k: "packet",
    t0: 36.0,
    t1: 37.6,
    from: "data",
    to: "pent",
    color: COL.violet,
    label: "data channel",
    snd: "reply",
  },

  {
    k: "packet",
    t0: 45.2,
    t1: 46.6,
    from: "pent",
    to: "ftp",
    color: COL.amber,
    label: "USER / PASS",
    snd: "send",
  },
  {
    k: "packet",
    t0: 47.0,
    t1: 48.2,
    from: "ftp",
    to: "pent",
    color: COL.mint,
    label: "230",
    snd: "reply",
  },
  { k: "pulse", t0: 48.4, at: "ftp", color: COL.amber, snd: "gate" },

  {
    k: "packet",
    t0: 54.0,
    t1: 55.2,
    from: "pent",
    to: "ftp",
    color: COL.amber,
    label: "STOR",
    snd: "send",
  },
  {
    k: "packet",
    t0: 55.6,
    t1: 57.2,
    from: "pent",
    to: "data",
    color: COL.orange,
    label: "marker file",
    snd: "send",
  },
  { k: "pulse", t0: 57.2, at: "files", color: COL.orange, snd: "gate" },
  {
    k: "packet",
    t0: 57.6,
    t1: 58.6,
    from: "ftp",
    to: "pent",
    color: COL.orange,
    label: "226 complete",
    snd: "reply",
  },

  {
    k: "packet",
    t0: 61.2,
    t1: 62.6,
    from: "pent",
    to: "ftp",
    color: COL.violet,
    label: "SYN 21,990,22",
    snd: "send",
  },
  { k: "ripple", t0: 62.8, at: "fw", color: COL.amber, snd: "drop" },
  {
    k: "packet",
    t0: 63.0,
    t1: 64.2,
    from: "ftp",
    to: "pent",
    color: COL.mint,
    label: "21 open · 990 closed · 22 open",
    snd: "reply",
  },

  { k: "pulse", t0: 67.4, at: "ftp", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 67.9, at: "files", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 68.4, at: "banner", color: COL.mint, snd: "tick" },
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
const codeCards = [...document.querySelectorAll(".code")];
codeCards.forEach((card, k) => {
  card.dataset.tip = "Jump to this reply code";
  card.addEventListener("click", () => {
    seek(Math.max(0, CODES[k].at - 2));
    audio.play("click");
  });
});
const entryRows = [...document.querySelectorAll(".l-row[data-entry]")];
entryRows.forEach((row, k) => {
  row.dataset.tip = "Jump to this entry";
  row.addEventListener("click", () => {
    seek(Math.max(0, ENTRIES[k].at - 2));
    audio.play("click");
  });
});
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — ftp",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs6") || "{}");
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
    "trace.prefs6",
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

/* which transfer window is live, and how far through it we are */
function dataState(T) {
  for (let i = 0; i < DATA_WINDOWS.length; i++) {
    const [a, b] = DATA_WINDOWS[i];
    if (T >= a - 0.35 && T <= b + 0.5) {
      return {
        i,
        open: true,
        fill: Math.max(0, Math.min(1, (T - a) / (b - a))),
      };
    }
  }
  return { i: -1, open: false, fill: 0 };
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
  channelCount = $("channel-count"),
  codeCount = $("code-count"),
  entryCount = $("entry-count"),
  chControl = $("ch-control"),
  chData = $("ch-data"),
  dataPort = $("data-port"),
  dataNote = $("data-note"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastChannels = "",
  lastCodes = -1,
  lastEntries = -1,
  lastDataIdx = -2;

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

  /* channel monitor */
  const ctrlOpen = T >= CONTROL_AT;
  const ds = dataState(T);
  const sig = (ctrlOpen ? "1" : "0") + (ds.open ? "1" : "0");
  if (sig !== lastChannels) {
    lastChannels = sig;
    chControl.classList.toggle("live", ctrlOpen);
    chControl.querySelector(".ch-state").textContent = ctrlOpen
      ? "open"
      : "closed";
    chControl.querySelector(".ch-flow i").style.width = ctrlOpen
      ? "100%"
      : "0%";
    chData.classList.toggle("live", ds.open);
    chData.querySelector(".ch-state").textContent = ds.open
      ? "transferring"
      : "closed";
    channelCount.textContent = `${(ctrlOpen ? 1 : 0) + (ds.open ? 1 : 0)} / 2 open`;
  }
  chData.querySelector(".ch-flow i").style.width = ds.fill * 100 + "%";
  if (ds.i !== lastDataIdx) {
    lastDataIdx = ds.i;
    dataPort.textContent = ds.open ? DATA_PORTS[ds.i] : "—";
    dataNote.textContent = ds.open
      ? "Server is listening on this high port; the client dialled it. Closes at 226."
      : "Listings and file bytes. Opens per transfer, then closes again.";
  }

  /* reply codes */
  let seen = 0;
  codeCards.forEach((card, k) => {
    const on = T >= CODES[k].at;
    if (on) seen++;
    card.classList.toggle("found", on);
    card.classList.toggle("now", on && T - CODES[k].at < 2.2);
  });
  if (seen !== lastCodes) {
    lastCodes = seen;
    codeCount.textContent = `${seen} / 5 seen`;
  }

  /* directory */
  let entries = 0;
  entryRows.forEach((row, k) => {
    const e = ENTRIES[k],
      on = T >= e.at;
    if (on) entries++;
    row.classList.toggle("found", on);
    const cells = row.children;
    const n = on ? e.n : "••••••••",
      size = on ? e.size : "—",
      date = on ? e.date : "—";
    if (cells[0].textContent !== n) cells[0].textContent = n;
    if (cells[1].textContent !== size) cells[1].textContent = size;
    if (cells[2].textContent !== date) cells[2].textContent = date;
  });
  if (entries !== lastEntries) {
    lastEntries = entries;
    entryCount.textContent = `${entries} entr${entries === 1 ? "y" : "ies"}`;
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
            ? "Checkpoint cleared — you can read a session. ✔"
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
    scene: "ftp",
    reducedMotion: REDUCED,
    controlAt: CONTROL_AT,
    dataWindows: DATA_WINDOWS,
    bannerAt: BANNER_AT,
    filesAt: FILES_AT,
    markerAt: MARKER_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · FTP SESSION"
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
