/* Lesson 08 · NFS — Network File System. Ports, exports, read-only mount, UID trust.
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

const RPC_AT = 11.2;
const EXPORT_AT = { share: 20.6, backup: 20.9, home: 21.2 };
const MOUNT_AT = 30.8;
const UID_AT = 53.0;
const SQUASH_AT = 66.2;

const PROGRAMS = [
  { n: "portmapper", p: "111", pr: "tcp/udp", v: "2,3,4", at: 11.4 },
  { n: "nfs", p: "2049", pr: "tcp/udp", v: "3,4", at: 11.7 },
  { n: "mountd", p: "41205", pr: "tcp/udp", v: "3", at: 12.0 },
  { n: "nlockmgr", p: "40455", pr: "tcp", v: "4", at: 12.3 },
  { n: "status", p: "40010", pr: "tcp", v: "1", at: 12.6 },
];

const EXPORTS = [
  {
    path: "/srv/share",
    hosts: "everyone",
    acc: "MOUNTED (ro)",
    cls: "ok",
    at: EXPORT_AT.share,
    tested: 30.8,
    id: "share",
  },
  {
    path: "/srv/backup",
    hosts: "10.20.0.0/24",
    acc: "DENIED",
    cls: "no",
    at: EXPORT_AT.backup,
    tested: 48.2,
    id: "backup",
  },
  {
    path: "/home",
    hosts: "203.0.113.0/24",
    acc: "ROOT FILES",
    cls: "risk",
    at: EXPORT_AT.home,
    tested: 66.2,
    id: "home",
  },
];

const IDENT = [
  {
    at: UID_AT,
    v: "uid=1000  gid=1000",
    n: "Stated by the client. Never verified by the server under AUTH_SYS.",
  },
  {
    at: SQUASH_AT,
    v: "unverified — ask owner",
    n: "/home is writable to our subnet. If no_root_squash is set, root stays root.",
  },
];

const ENTRIES = [
  { n: "onboarding.pdf", uid: "1000", gid: "1000", size: "284 KB", at: 38.2 },
  { n: "wifi-guest.txt", uid: "1000", gid: "1000", size: "412 B", at: 38.5 },
  { n: "it-scripts/", uid: "0", gid: "0", size: "dir", at: 38.8 },
];

const REPORTS = [
  {
    at: 38.8,
    text: `F-01 · MEDIUM · World-mountable NFS export exposes staff files
Asset: 203.0.113.40:/srv/share (Acme Corp, authorized test)
Evidence: rpcinfo -p disclosed nfs/2049 and mountd/41205; showmount -e lists "/srv/share (everyone)".
          Read-only mount succeeded; ls -ln disclosed 3 entries including a root-owned it-scripts directory.
Impact: any host that can reach 2049 can enumerate and read shared staff material without credentials.
Remediation: restrict the export to named hosts or a management subnet, migrate to NFSv4 with sec=krb5,
             and remove sensitive files from world-readable shares.
Note: mounted with -o ro,nolock. No file was opened and no UID was impersonated.`,
  },
  {
    at: SQUASH_AT,
    text: `F-02 · HIGH · /home exported to tester subnet — root squashing unconfirmed
Asset: 203.0.113.40:/home (Acme Corp, authorized test)
Evidence: showmount -e lists "/home 203.0.113.0/24"; nmap --script nfs-ls returned root-owned .ssh directories.
          AUTH_SYS is in use, so the server accepts client-asserted UID/GID values.
Impact: if no_root_squash is configured, a client acting as root retains root on the export, enabling
        SUID planting and privilege escalation. Export options are not readable remotely.
Remediation: confirm root_squash in /etc/exports, remove /home from broad exports, require Kerberos (sec=krb5).
Note: no user was created, no UID spoofed and no SUID file planted. Configuration confirmation requested.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.40 · read-only mounts, list only",
      outAt: 3.4,
      out: [
        {
          t: "# no UID impersonation · no SUID planting · no file reads",
          c: "dim",
        },
      ],
    },
    feed: '<button class="term" data-term="nfs">NFS</button> — <strong>Network File System</strong> — makes a remote folder feel local. We map it from the outside, read-only.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Exports configured. Nobody has asked for the list.",
      log: "—",
    },
  },

  {
    title: "Ask the switchboard",
    dur: 9,
    hl: [1],
    focus: "rpc",
    term: {
      cmd: "rpcinfo -p 203.0.113.40",
      outAt: 11.4,
      out: [
        { t: "program vers proto   port  service", c: "dim" },
        { t: "100003    3   tcp    2049  nfs", c: "ok" },
        { t: "100005    3   tcp   41205  mountd", c: "key" },
      ],
    },
    feed: '<button class="term" data-term="rpcbind">rpcbind</button> on port 111 is the switchboard. It names every <button class="term" data-term="rpc">RPC</button> program and <strong>the port it lives on</strong>.',
    pent: { ex: 2, why: "Direct query — your IP hits their log." },
    target: {
      st: "reply",
      state: "MAPPED",
      text: "Listed nfs, mountd and the lock manager.",
      log: "portmap dump · src 203.0.113.99",
    },
  },

  {
    title: "List the exports",
    dur: 9,
    hl: [1],
    focus: "share",
    term: {
      cmd: "showmount -e 203.0.113.40",
      outAt: 20.6,
      out: [
        { t: "Export list for 203.0.113.40:", c: "dim" },
        { t: "/srv/share   (everyone)", c: "warn" },
        { t: "/srv/backup  10.20.0.0/24", c: "out" },
        { t: "/home        203.0.113.0/24", c: "key" },
      ],
    },
    feed: 'An <button class="term" data-term="export">export</button> is a path plus who may mount it. <code>everyone</code> and <em>our own subnet</em> are both worth writing down.',
    pent: { ex: 2, why: "Export list request, logged by mountd." },
    target: {
      st: "reply",
      state: "LISTED",
      text: "Published three exports and their host rules.",
      log: "MOUNT export list · src 203.0.113.99",
    },
  },

  {
    title: "Mount it read-only",
    dur: 9,
    hl: [0],
    focus: "share",
    term: {
      cmd: "sudo mount -t nfs -o ro,nolock 203.0.113.40:/srv/share /mnt/acme",
      outAt: 31.0,
      out: [{ t: "# mounted read-only — no writes possible", c: "ok" }],
    },
    feed: '<button class="term" data-term="readonly">Read-only</button> on purpose. The server hands back a <button class="term" data-term="filehandle">file handle</button> — proof of access, without changing a byte.',
    pent: { ex: 3, why: "A real mount is a session in their logs." },
    target: {
      st: "log",
      state: "MOUNTED",
      text: "Issued a file handle for /srv/share.",
      log: "MNT /srv/share · ro · src 203.0.113.99",
    },
  },

  {
    title: "Read the numbers",
    dur: 8,
    hl: [2],
    focus: "share",
    term: {
      cmd: "ls -ln /mnt/acme",
      outAt: 38.2,
      out: [
        { t: "-rw-r--r-- 1 1000 1000  284122 onboarding.pdf", c: "out" },
        { t: "-rw-r--r-- 1 1000 1000     412 wifi-guest.txt", c: "out" },
        { t: "drwxr-xr-x 2    0    0    4096 it-scripts", c: "warn" },
      ],
    },
    feed: "<code>-ln</code> shows <strong>numeric owners</strong>. Those numbers — not names — are what NFS actually checks.",
    pent: { ex: 2, why: "Ordinary directory read inside the mount." },
    target: {
      st: "reply",
      state: "READDIR",
      text: "Returned three entries with numeric owners.",
      log: "READDIR /srv/share · 3 entries",
    },
  },

  {
    title: "A restriction that works",
    dur: 9,
    hl: [0],
    focus: "backup",
    term: {
      cmd: "sudo mount -t nfs -o ro 203.0.113.40:/srv/backup /mnt/backup",
      outAt: 48.4,
      out: [
        {
          t: "mount.nfs: access denied by server while mounting /srv/backup",
          c: "bad",
        },
      ],
    },
    feed: "Our address is not in <code>10.20.0.0/24</code>, so the mount is <strong>refused</strong>. Record it as a control that works.",
    pent: { ex: 3, why: "A denied mount attempt is still an event." },
    target: {
      st: "drop",
      state: "DENIED",
      text: "Checked the host list and refused us.",
      log: "MNT /srv/backup · denied · src 203.0.113.99",
    },
  },

  {
    title: "Who does it think you are?",
    dur: 8,
    hl: [0],
    focus: "uid",
    term: {
      cmd: "id -u && id -g",
      outAt: 53.2,
      out: [
        { t: "1000", c: "key" },
        { t: "1000", c: "key" },
      ],
    },
    feed: 'This command is <strong>local</strong> — no packet leaves. Under <button class="term" data-term="authsys">AUTH_SYS</button>, that is the exact number the server believes.',
    pent: { ex: 0, why: "Local command. Zero network traffic." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Heard nothing. It trusts whatever we claim.",
      log: "—",
    },
  },

  {
    title: "Does root stay root?",
    dur: 9,
    hl: [1],
    focus: "squash",
    term: {
      cmd: "nmap -p2049 --script nfs-ls --script-args nfs-ls.path=/home 203.0.113.40",
      outAt: 66.4,
      out: [
        { t: "drwx------  0  0  4096  /home/d.reyes/.ssh", c: "warn" },
        {
          t: "# squash option is server-side — request /etc/exports",
          c: "dim",
        },
      ],
    },
    feed: 'Root-owned home directories are visible. If <button class="term" data-term="norootsquash">no_root_squash</button> is set, a connecting root <strong>stays root</strong> — report it, never test it.',
    pent: { ex: 3, why: "Script listing against a user-data export." },
    target: {
      st: "log",
      state: "EXPOSED",
      text: "Returned root-owned paths under /home.",
      log: "nfs-ls /home · src 203.0.113.99",
    },
  },

  {
    title: "The whole map",
    dur: 7,
    focus: null,
    feed: "Five programs, three exports, one read-only mount and a <strong>trust model written in numbers</strong> — with nothing opened.",
    pent: { ex: 3, why: "Evidence captured. Nothing changed." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Unmounted cleanly. Configuration documented.",
      log: "UMNT · session closed",
    },
  },

  {
    title: "Pentester rule #8",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #8 — mount read-only, read the numbers, stop.</strong> Proving trust is a sentence in a report, not a user you create.",
    pent: { ex: 3, why: "Next: DNS as a host service." },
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
    to: "rpc",
    color: COL.cyan,
    label: "111 portmap?",
    snd: "send",
  },
  { k: "gate", t0: 8.8, snd: "gate" },
  {
    k: "packet",
    t0: 9.8,
    t1: 11.2,
    from: "rpc",
    to: "pent",
    color: COL.mint,
    label: "nfs 2049 · mountd 41205",
    snd: "reply",
  },
  { k: "pulse", t0: 11.2, at: "rpc", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 17.2,
    t1: 18.6,
    from: "pent",
    to: "nfs",
    color: COL.violet,
    label: "MOUNT export list",
    snd: "send",
  },
  {
    k: "packet",
    t0: 19.0,
    t1: 20.4,
    from: "nfs",
    to: "pent",
    color: COL.mint,
    label: "3 exports",
    snd: "reply",
  },
  { k: "pulse", t0: 20.6, at: "share", color: COL.mint, snd: "gate" },
  { k: "pulse", t0: 20.9, at: "backup", color: COL.amber, snd: "tick" },
  { k: "pulse", t0: 21.2, at: "home", color: COL.orange, snd: "tick" },

  {
    k: "packet",
    t0: 27.6,
    t1: 29.0,
    from: "pent",
    to: "nfs",
    color: COL.cyan,
    label: "MNT /srv/share (ro)",
    snd: "send",
  },
  {
    k: "packet",
    t0: 29.4,
    t1: 30.8,
    from: "nfs",
    to: "pent",
    color: COL.mint,
    label: "file handle",
    snd: "reply",
  },
  { k: "pulse", t0: 30.8, at: "share", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 34.8,
    t1: 36.2,
    from: "pent",
    to: "share",
    color: COL.cyan,
    label: "READDIR",
    snd: "send",
  },
  {
    k: "packet",
    t0: 36.6,
    t1: 38.0,
    from: "share",
    to: "pent",
    color: COL.mint,
    label: "3 entries + UIDs",
    snd: "reply",
  },
  { k: "pulse", t0: 38.2, at: "share", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 45.4,
    t1: 46.8,
    from: "pent",
    to: "backup",
    color: COL.violet,
    label: "MNT /srv/backup",
    snd: "send",
  },
  { k: "ripple", t0: 46.8, at: "backup", color: COL.red, snd: "drop" },
  {
    k: "packet",
    t0: 47.0,
    t1: 48.2,
    from: "backup",
    to: "pent",
    color: COL.amber,
    label: "access denied",
    snd: "bad",
  },

  { k: "pulse", t0: 53.0, at: "uid", color: COL.violet, snd: "gate" },
  { k: "pulse", t0: 54.5, at: "uid", color: COL.violet, snd: "tick" },

  {
    k: "packet",
    t0: 63.0,
    t1: 64.4,
    from: "pent",
    to: "home",
    color: COL.violet,
    label: "nfs-ls /home",
    snd: "send",
  },
  {
    k: "packet",
    t0: 64.8,
    t1: 66.2,
    from: "home",
    to: "pent",
    color: COL.orange,
    label: "root-owned .ssh",
    snd: "reply",
  },
  { k: "pulse", t0: 66.2, at: "squash", color: COL.orange, snd: "bad" },

  { k: "pulse", t0: 67.4, at: "rpc", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 67.9, at: "share", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 68.4, at: "backup", color: COL.amber, snd: "tick" },
  { k: "pulse", t0: 68.9, at: "home", color: COL.orange, snd: "tick" },
  { k: "pulse", t0: 69.4, at: "uid", color: COL.violet, snd: "tick" },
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

const pmRows = [...document.querySelectorAll(".pm-row[data-pm]")];
pmRows.forEach((row, k) => {
  row.dataset.tip = "Jump to this program";
  row.addEventListener("click", () => {
    seek(Math.max(0, PROGRAMS[k].at - 2.5));
    audio.play("click");
  });
});
const exRows = [...document.querySelectorAll(".ex-row[data-ex]")];
exRows.forEach((row, k) => {
  row.dataset.tip = "Jump to this export";
  row.addEventListener("click", () => {
    seek(Math.max(0, EXPORTS[k].tested - 3));
    audio.play("click");
  });
});
const idCards = [...document.querySelectorAll(".id-card")];
const lsRows = [...document.querySelectorAll(".ls-row[data-ls]")];
lsRows.forEach((row, k) => {
  row.dataset.tip = "Jump to this entry";
  row.addEventListener("click", () => {
    seek(Math.max(0, ENTRIES[k].at - 2.5));
    audio.play("click");
  });
});
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — nfs",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs8") || "{}");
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
    "trace.prefs8",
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
  pmCount = $("pm-count"),
  exCount = $("ex-count"),
  lsCount = $("ls-count"),
  mountState = $("mount-state"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastPm = -1,
  lastEx = -1,
  lastLs = -1,
  lastMount = "";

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

  /* portmap */
  let progs = 0;
  pmRows.forEach((row, k) => {
    const p = PROGRAMS[k],
      on = T >= p.at;
    if (on) progs++;
    row.classList.toggle("found", on);
    row.classList.toggle("now", s.focus === "rpc" && on && T - p.at < 2.5);
    const c = row.children;
    const n = on ? p.n : "••••••••",
      port = on ? p.p : "—",
      pr = on ? p.pr : "—",
      v = on ? p.v : "—";
    if (c[0].textContent !== n) c[0].textContent = n;
    if (c[1].textContent !== port) c[1].textContent = port;
    if (c[2].textContent !== pr) c[2].textContent = pr;
    if (c[3].textContent !== v) c[3].textContent = v;
  });
  if (progs !== lastPm) {
    lastPm = progs;
    pmCount.textContent = `${progs} / 5 programs`;
  }

  const mounted = T >= MOUNT_AT;
  const mtxt = mounted ? "mounted read-only" : "not mounted";
  if (mtxt !== lastMount) {
    lastMount = mtxt;
    mountState.textContent = mtxt;
  }

  /* exports */
  let tested = 0;
  exRows.forEach((row, k) => {
    const e = EXPORTS[k],
      listed = T >= e.at,
      done = T >= e.tested;
    if (done) tested++;
    row.classList.toggle("found", listed);
    row.classList.toggle("now", s.focus === e.id);
    const c = row.children;
    const path = listed ? e.path : "••••••••",
      hosts = listed ? e.hosts : "—",
      acc = done ? e.acc : "—";
    if (c[0].textContent !== path) c[0].textContent = path;
    if (c[1].textContent !== hosts) c[1].textContent = hosts;
    if (c[2].textContent !== acc) c[2].textContent = acc;
    c[2].className = "acc" + (done ? " " + e.cls : "");
  });
  if (tested !== lastEx) {
    lastEx = tested;
    exCount.textContent = `${tested} / 3 tested`;
  }

  /* identity cards */
  idCards.forEach((card, k) => {
    const on = T >= IDENT[k].at;
    card.classList.toggle("found", on);
    const v = card.querySelector(".id-val"),
      n = card.querySelector(".id-note");
    const vt = on ? IDENT[k].v : "—";
    if (v.textContent !== vt) v.textContent = vt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? IDENT[k].n : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });

  /* listing */
  let entries = 0;
  lsRows.forEach((row, k) => {
    const e = ENTRIES[k],
      on = T >= e.at;
    if (on) entries++;
    row.classList.toggle("found", on);
    const c = row.children;
    const n = on ? e.n : "••••••••",
      u = on ? e.uid : "—",
      g = on ? e.gid : "—",
      sz = on ? e.size : "—";
    if (c[0].textContent !== n) c[0].textContent = n;
    if (c[1].textContent !== u) c[1].textContent = u;
    if (c[2].textContent !== g) c[2].textContent = g;
    if (c[3].textContent !== sz) c[3].textContent = sz;
  });
  if (entries !== lastLs) {
    lastLs = entries;
    lsCount.textContent = `${entries} entr${entries === 1 ? "y" : "ies"}`;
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
            ? "Checkpoint cleared — numbers, not names. ✔"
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
    scene: "nfs",
    reducedMotion: REDUCED,
    rpcAt: RPC_AT,
    exportAt: EXPORT_AT,
    mountAt: MOUNT_AT,
    uidAt: UID_AT,
    squashAt: SQUASH_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · NFS EXPORTS"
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
