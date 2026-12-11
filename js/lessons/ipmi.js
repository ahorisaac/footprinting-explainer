/* Lesson 16 · IPMI — read the caretaker, never wake the machine.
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
import { createStage } from "../core/stage-ipmi.js";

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
  dim: 0x6b87a6,
};

const BMC_AT = 11.8;
const GATE_AT = 19.4;
const RAKP_AT = 31.6;
const CRACK_AT = 37.4;
const SESSION_AT = 46.8;
const HOST_AT = 48.4;
const SENSORS_AT = 57.0;
const SEL_AT = 65.2;
const DOOR_AT = 77.0;

const TILES = [
  {
    at: 12.0,
    v: "IPMI 2.0 · RMCP+",
    n: "Version returned on UDP 623 before any credential was offered.",
  },
  {
    at: 21.2,
    v: "refused",
    n: "Suite 0 would allow a session with no password. It is disabled — good.",
  },
  {
    at: 48.6,
    v: "System Power: off",
    n: "The host is dark. Everything below came from the BMC, not the OS.",
  },
  {
    at: 49.2,
    v: "USER · read-only",
    n: "Client-issued account. No ADMINISTRATOR, no chassis control.",
  },
];

const HASH = {
  line: "ADMIN:$rakp$a1b2c3d4e5f60718293a4b5c6d7e8f90$3f9c1e77a2d84b6051ce9a3d7f2b8e14c60a5d39:8f21c4a7…",
  user: "ADMIN (id 2)",
  mode: "7300 · IPMI2 RAKP HMAC-SHA1",
  pass: "Calvin1998!",
};

const SENSORS = [
  { n: "Inlet Temp", v: "22 °C", src: "BMC", live: true, at: 57.2 },
  { n: "BMC Temp", v: "41 °C", src: "BMC", live: true, at: 57.4 },
  { n: "CPU1 Temp", v: "no reading", src: "host", live: false, at: 57.6 },
  { n: "Fan1", v: "0 RPM", src: "host", live: false, at: 57.8 },
  { n: "Fan2", v: "0 RPM", src: "host", live: false, at: 58.0 },
];

const EVENTS = [
  { t: "2026-10-31 04:12", e: "System Boot Initiated — ora01", at: 65.4 },
  { t: "2026-11-14 22:03", e: "OS Stop / Shutdown — ora01", at: 65.7 },
  { t: "2026-11-28 09:41", e: "Power Unit — power off / down", at: 66.0 },
  { t: "2026-11-28 09:41", e: "BMC Watchdog — no OS response", at: 66.3 },
  {
    t: "2026-12-02 11:20",
    e: "Session Audit — ADMIN login from 10.20.0.55",
    at: 66.6,
    leak: true,
  },
  {
    t: "2026-12-12 08:02",
    e: "Session Audit — pentest_ro login (this test)",
    at: 66.9,
  },
];

const NETWORK = [
  { k: "IP Address", v: "203.0.113.100", at: 74.0 },
  { k: "Subnet Mask", v: "255.255.255.0", at: 74.2 },
  { k: "Default Gateway", v: "203.0.113.1", at: 74.4 },
  {
    k: "802.1q VLAN ID",
    v: "Disabled — on the user LAN",
    at: 74.6,
    leak: true,
  },
  { k: "Cipher Suites", v: "0 refused · 3, 17 enabled", at: 74.8 },
];

const DOORS = [
  { n: "sol activate", w: "root shell on the host serial console", at: 77.4 },
  {
    n: "chassis power cycle",
    w: "an outage, delivered in one packet",
    at: 77.7,
  },
  {
    n: "virtual media mount",
    w: "boot the machine from an attacker ISO",
    at: 78.0,
  },
];

const REPORTS = [
  {
    at: CRACK_AT,
    text: `F-01 · HIGH · IPMI 2.0 RAKP discloses a crackable password hash
Asset: 203.0.113.100:623/udp — BMC of ora01 (Acme Corp, authorized test)
Evidence: auxiliary/scanner/ipmi/ipmi_dumphashes returned an RAKP HMAC-SHA1 hash for the
          account ADMIN without any valid credential (CVE-2013-4786, a protocol design flaw).
          hashcat -m 7300 against a standard wordlist recovered the password offline in 41 seconds.
Impact: BMC administrator access permits Serial-over-LAN (root console), virtual media boot and
        chassis power control — total compromise of a host that is currently powered OFF.
Remediation: the hash disclosure cannot be patched in IPMI 2.0. Use long random BMC passwords,
             isolate BMCs on a management VLAN, disable IPMI-over-LAN where the vendor HTTPS
             interface is sufficient, and enforce MFA on that interface.
Note: the handshake was never completed and the recovered password was NEVER used to log in.
      All subsequent queries used the client-issued read-only account pentest_ro.`,
  },
  {
    at: 74.6,
    text: `F-02 · MEDIUM · Management controller routable from the user LAN
Asset: 203.0.113.100:623/udp (Acme Corp, authorized test)
Evidence: ipmitool lan print reports 802.1q VLAN ID "Disabled" with address 203.0.113.100 on the
          same subnet as ordinary user workstations. The vendor default account ADMIN is enabled
          and holds ADMINISTRATOR privilege. Cipher suite 0 is correctly disabled.
Impact: any user on the corporate LAN can reach the out-of-band controller of a production server
        and request password hashes, with no network boundary in the way.
Remediation: move every BMC to a dedicated management VLAN reachable only via a jump host,
             ACL UDP 623 to that range, and rename or disable vendor default accounts.
Positive controls confirmed: cipher suite 0 refused, our account limited to USER privilege.
Note: no chassis power command, no SOL session and no virtual media operation was performed.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.100:623 · read-only, no console, no power",
      outAt: 3.4,
      out: [
        {
          t: "# 1 hash dump · offline crack · no login with recovered creds",
          c: "dim",
        },
      ],
    },
    feed: '<button class="term" data-term="ipmi">IPMI</button> — <strong>Intelligent Platform Management Interface</strong>. There is a second computer inside this server, and it is awake.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "BMC on standby power. Host chassis dark.",
      log: "—",
    },
  },

  {
    title: "Find the caretaker",
    dur: 9,
    hl: [1],
    focus: "bmc",
    term: {
      cmd: "nmap -sU -p623 --script ipmi-version 203.0.113.100",
      outAt: 12.0,
      out: [
        { t: "623/udp open  asf-rmcp", c: "ok" },
        {
          t: "| ipmi-version: IPMI-2.0  UserAuth: password  PassAuth: null",
          c: "warn",
        },
      ],
    },
    feed: '<button class="term" data-term="rmcp">RMCP</button> lives on <strong>UDP</strong> 623. A TCP-only sweep of this range would have found nothing at all.',
    pent: { ex: 2, why: "One UDP probe. Quiet, but logged." },
    target: {
      st: "reply",
      state: "AWAKE",
      text: "The BMC answered. The host did not.",
      log: "RMCP ping · 623/udp · src 203.0.113.99",
    },
  },

  {
    title: "Try the handle first",
    dur: 9,
    hl: [1],
    focus: "gate",
    term: {
      cmd: "nmap -sU -p623 --script ipmi-cipher-zero 203.0.113.100",
      outAt: 21.2,
      out: [
        { t: "| ipmi-cipher-zero:", c: "dim" },
        {
          t: "|_  Cipher suite 0 is NOT supported — authentication required",
          c: "ok",
        },
      ],
    },
    feed: '<button class="term" data-term="cipherzero">Cipher suite 0</button> would mean <strong>no password at all</strong>. It is refused — check this before you crack anything.',
    pent: { ex: 3, why: "A cipher probe is an obvious auth attempt." },
    target: {
      st: "drop",
      state: "REFUSED",
      text: "Declined the unauthenticated cipher suite.",
      log: "cipher 0 probe · refused",
    },
  },

  {
    title: "The hash arrives early",
    dur: 9,
    hl: [1],
    focus: "rakp",
    term: {
      cmd: "msfconsole -q -x 'use auxiliary/scanner/ipmi/ipmi_dumphashes; set RHOSTS 203.0.113.100; run; exit'",
      outAt: 31.8,
      out: [
        {
          t: "[+] 203.0.113.100:623 - IPMI - Hash found: ADMIN:$rakp$…",
          c: "warn",
        },
        {
          t: "# RAKP message 2 sent the hash — session never completed",
          c: "dim",
        },
      ],
    },
    feed: '<button class="term" data-term="rakp">RAKP</button> message 2 hands over a keyed hash <strong>before we prove anything</strong>. That is <button class="term" data-term="cve20134786">CVE-2013-4786</button> — a design flaw, not a bug.',
    pent: { ex: 4, why: "A session request per account is loud in the SEL." },
    target: {
      st: "log",
      state: "DISCLOSED",
      text: "Sent a password hash to an unproven client.",
      log: "RAKP msg 1/2 · ADMIN · hash disclosed",
    },
  },

  {
    title: "Solve it offline",
    dur: 9,
    hl: [0],
    focus: "rakp",
    term: {
      cmd: "hashcat -m 7300 ipmi.hash /usr/share/wordlists/rockyou.txt",
      outAt: 37.0,
      out: [
        { t: "Status...........: Cracked   Speed: 412.6 MH/s", c: "key" },
        { t: "ADMIN → Calvin1998!   (41 seconds, entirely local)", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="hashcat">hashcat</button> runs on our own GPU. Watch the exposure meter: <strong>zero packets</strong>. The loud part was the asking, not the solving.',
    pent: { ex: 0, why: "Offline. Not one packet leaves this machine." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Heard nothing. It has no idea we solved it.",
      log: "—",
    },
  },

  {
    title: "A scoped session",
    dur: 9,
    hl: [2],
    focus: "host",
    term: {
      cmd: "ipmitool -I lanplus -H 203.0.113.100 -U pentest_ro -E chassis status",
      outAt: 48.6,
      out: [
        { t: "Session privilege level : USER", c: "ok" },
        { t: "System Power         : off", c: "warn" },
        { t: "Last Power Event     : command  (2026-11-28)", c: "dim" },
      ],
    },
    feed: "We use the client\u2019s account, <strong>not</strong> the cracked one. And there it is: <code>System Power: off</code> — the machine we are enumerating is switched off.",
    pent: { ex: 2, why: "A legitimate, scoped, read-only login." },
    target: {
      st: "reply",
      state: "ANSWERED",
      text: "Reported the host as powered off — while answering.",
      log: "RMCP+ session · USER · chassis status",
    },
  },

  {
    title: "What still has a pulse",
    dur: 8,
    hl: [1],
    focus: "sensors",
    term: {
      cmd: "ipmitool -I lanplus -H 203.0.113.100 -U pentest_ro -E sensor list",
      outAt: 57.2,
      out: [
        { t: "Inlet Temp   | 22 degrees C  | ok", c: "ok" },
        { t: "BMC Temp     | 41 degrees C  | ok", c: "ok" },
        { t: "CPU1 Temp    | no reading     | ns", c: "dim" },
      ],
    },
    feed: "The CPU reports <strong>nothing</strong> — it has no power. The BMC still reports its own temperature and the room\u2019s. That is the proof it is a separate machine.",
    pent: { ex: 2, why: "One read-only sensor sweep." },
    target: {
      st: "reply",
      state: "SENSORS",
      text: "Returned 2 live readings and 3 dead ones.",
      log: "sensor list · 5 entries",
    },
  },

  {
    title: "The diary it kept",
    dur: 9,
    hl: [1],
    focus: "sel",
    term: {
      cmd: "ipmitool -I lanplus -H 203.0.113.100 -U pentest_ro -E sel list",
      outAt: 65.4,
      out: [
        { t: "System Boot Initiated — ora01", c: "out" },
        { t: "Power Unit — power off/down  (2026-11-28)", c: "warn" },
        { t: "Session Audit — ADMIN login from 10.20.0.55", c: "warn" },
      ],
    },
    feed: 'The <button class="term" data-term="sel">System Event Log</button> names the host, its boots and a past admin login <strong>with a source IP</strong>. Written while the OS was asleep.',
    pent: { ex: 2, why: "Reading history, changing nothing." },
    target: {
      st: "log",
      state: "LOG SENT",
      text: "Handed over six events spanning six weeks.",
      log: "sel list · 6 entries · not cleared",
    },
  },

  {
    title: "Where the caretaker lives",
    dur: 8,
    hl: [3],
    focus: "bmc",
    term: {
      cmd: "ipmitool -I lanplus -H 203.0.113.100 -U pentest_ro -E lan print",
      outAt: 74.0,
      out: [
        { t: "IP Address           : 203.0.113.100", c: "out" },
        { t: "802.1q VLAN ID       : Disabled", c: "warn" },
        { t: "Cipher Suites        : 0 refused · 3,17 enabled", c: "ok" },
      ],
    },
    feed: "<strong>No VLAN tag.</strong> The management controller for a production server sits on the same wire as ordinary user laptops.",
    pent: { ex: 3, why: "Network config is sensitive; still read-only." },
    target: {
      st: "reply",
      state: "CONFIG",
      text: "Published its own address and VLAN state.",
      log: "lan print · 5 fields",
    },
  },

  {
    title: "Pentester rule #16",
    dur: 5,
    focus: "door",
    feed: "<strong>Pentester rule #16 — read the caretaker, never wake the machine.</strong> Console, media and power are actions, and actions need their own permission.",
    pent: { ex: 3, why: "Evidence captured. The host is still off." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Simulation complete. Host untouched.",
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

const EVENTS_WIRE = [
  {
    k: "packet",
    t0: 9.0,
    t1: 10.2,
    from: "pent",
    to: "bmc",
    color: COL.cyan,
    label: "RMCP ping · 623/udp",
    snd: "send",
  },
  { k: "gate", t0: 9.6, snd: "gate" },
  {
    k: "packet",
    t0: 10.6,
    t1: 11.8,
    from: "bmc",
    to: "pent",
    color: COL.mint,
    label: "IPMI-2.0",
    snd: "reply",
  },
  { k: "pulse", t0: 11.8, at: "bmc", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 18.2,
    t1: 19.4,
    from: "pent",
    to: "gate",
    color: COL.violet,
    label: "cipher suite 0?",
    snd: "send",
  },
  { k: "ripple", t0: 19.4, at: "gate", color: COL.mint, snd: "good" },
  {
    k: "packet",
    t0: 19.8,
    t1: 21.0,
    from: "bmc",
    to: "pent",
    color: COL.mint,
    label: "suite 0 not supported",
    snd: "reply",
  },
  { k: "pulse", t0: 21.2, at: "gate", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 28.8,
    t1: 30.0,
    from: "pent",
    to: "bmc",
    color: COL.violet,
    label: "RAKP message 1",
    snd: "send",
  },
  {
    k: "packet",
    t0: 30.4,
    t1: 31.6,
    from: "bmc",
    to: "pent",
    color: COL.orange,
    label: "RAKP 2 + ADMIN hash",
    snd: "reply",
  },
  { k: "pulse", t0: 31.6, at: "rakp", color: COL.orange, snd: "bad" },

  /* step 4 is offline: pulses only, no packets at all */
  { k: "pulse", t0: 36.4, at: "rakp", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 37.4, at: "rakp", color: COL.violet, snd: "good" },

  {
    k: "packet",
    t0: 45.6,
    t1: 46.8,
    from: "pent",
    to: "gate",
    color: COL.cyan,
    label: "RMCP+ session · pentest_ro",
    snd: "send",
  },
  { k: "gate", t0: 46.8, snd: "gate" },
  {
    k: "packet",
    t0: 47.2,
    t1: 48.4,
    from: "bmc",
    to: "pent",
    color: COL.dim,
    label: "System Power: off",
    snd: "reply",
  },
  { k: "pulse", t0: 48.4, at: "host", color: COL.dim, snd: "tick" },

  {
    k: "packet",
    t0: 54.4,
    t1: 55.6,
    from: "pent",
    to: "sensors",
    color: COL.cyan,
    label: "sensor list",
    snd: "send",
  },
  {
    k: "packet",
    t0: 56.0,
    t1: 57.0,
    from: "sensors",
    to: "pent",
    color: COL.mint,
    label: "2 live · 3 dead",
    snd: "reply",
  },
  { k: "pulse", t0: 57.0, at: "sensors", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 62.4,
    t1: 63.6,
    from: "pent",
    to: "sel",
    color: COL.violet,
    label: "sel list",
    snd: "send",
  },
  {
    k: "packet",
    t0: 64.0,
    t1: 65.2,
    from: "sel",
    to: "pent",
    color: COL.violet,
    label: "6 events · 6 weeks",
    snd: "reply",
  },
  { k: "pulse", t0: 65.2, at: "sel", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 71.4,
    t1: 72.4,
    from: "pent",
    to: "bmc",
    color: COL.cyan,
    label: "lan print",
    snd: "send",
  },
  {
    k: "packet",
    t0: 72.8,
    t1: 73.8,
    from: "bmc",
    to: "pent",
    color: COL.orange,
    label: "VLAN disabled",
    snd: "reply",
  },
  { k: "pulse", t0: 73.8, at: "bmc", color: COL.orange, snd: "bad" },

  { k: "pulse", t0: 77.0, at: "door", color: COL.red, snd: "tick" },
  { k: "pulse", t0: 78.2, at: "door", color: COL.red, snd: "tick" },
  { k: "pulse", t0: 79.4, at: "pent", color: COL.mint, snd: "good" },
];

initNav();
initTooltips();
initTopbar();
const lab = initSceneLab();
const anatomy = initAnatomy(STEPS);

const $ = (id) => document.getElementById(id);
const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* ---------- mission log ---------- */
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

/* ---------- sensors ---------- */
const sensorBody = $("sensor-body");
SENSORS.forEach((s) => {
  const row = document.createElement("div");
  row.className = "sn-row " + (s.live ? "live" : "dead");
  row.innerHTML = `<span class="sn-n">${s.n}</span><span class="sn-v">—</span><span class="sn-t">${s.src}</span>`;
  sensorBody.appendChild(row);
});
const sensorRows = [...sensorBody.children];

/* ---------- event log ---------- */
const selBody = $("sel-body");
EVENTS.forEach((e) => {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "ev-row" + (e.leak ? " leak" : "");
  row.dataset.tip = "Jump to this event";
  row.innerHTML = `<span class="ev-t">${e.t}</span><span class="ev-e">—</span>`;
  row.addEventListener("click", () => {
    seek(Math.max(0, e.at - 2));
    audio.play("click");
  });
  selBody.appendChild(row);
});
const selRows = [...selBody.children];

/* ---------- network ---------- */
const netBody = $("net-body");
NETWORK.forEach((n) => {
  const row = document.createElement("div");
  row.className = "nt-row" + (n.leak ? " leak" : "");
  row.innerHTML = `<span class="nt-k">${n.k}</span><span class="nt-v">—</span>`;
  netBody.appendChild(row);
});
const netRows = [...netBody.children];

/* ---------- console door ---------- */
const doorBody = $("door-body");
DOORS.forEach((d) => {
  const row = document.createElement("div");
  row.className = "dr-row";
  row.innerHTML = `<span class="dr-n">${d.n}</span><span>${d.w}</span><span class="dr-t">not run</span>`;
  doorBody.appendChild(row);
});
const doorRows = [...doorBody.children];

const tileCards = [...document.querySelectorAll(".tile")];
const sideCards = [...document.querySelectorAll(".side")];
const reportCards = [...document.querySelectorAll(".report")];
const hashCard = $("hashcard"),
  hashLine = $("hash-line"),
  hashUser = $("hash-user"),
  hashMode = $("hash-mode"),
  hashPass = $("hash-pass"),
  hashState = $("hash-state");

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — ipmi",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs16") || "{}");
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
    "trace.prefs16",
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
  tileCount = $("tile-count"),
  sensorCount = $("sensor-count"),
  selCount = $("sel-count"),
  netCount = $("net-count"),
  doorCard = $("door"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastTile = -1,
  lastSensor = -1,
  lastSel = -1,
  lastNet = -1,
  lastDoor = -1,
  lastHash = "",
  lastSplit = null;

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

  /* BMC tiles */
  let tiles = 0;
  tileCards.forEach((card, k) => {
    const on = T >= TILES[k].at;
    if (on) tiles++;
    card.classList.toggle("found", on);
    const v = card.querySelector(".tl-v"),
      n = card.querySelector(".tl-n");
    const vt = on ? TILES[k].v : "—";
    if (v.textContent !== vt) v.textContent = vt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? TILES[k].n : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });
  if (tiles !== lastTile) {
    lastTile = tiles;
    tileCount.textContent = `${tiles} / 4 known`;
  }

  /* the split lights when chassis status proves the host is off */
  const splitOn = T >= HOST_AT;
  if (splitOn !== lastSplit) {
    lastSplit = splitOn;
    sideCards.forEach((c) => c.classList.toggle("lit", splitOn));
  }

  /* hash card */
  const leaked = T >= RAKP_AT,
    cracked = T >= CRACK_AT;
  const hsig = (leaked ? "1" : "0") + (cracked ? "1" : "0");
  if (hsig !== lastHash) {
    lastHash = hsig;
    hashCard.classList.toggle("found", leaked);
    hashCard.classList.toggle("cracked", cracked);
    hashLine.textContent = leaked ? HASH.line : "— no hash requested yet —";
    hashUser.textContent = leaked ? HASH.user : "—";
    hashMode.textContent = leaked ? HASH.mode : "—";
    hashPass.textContent = cracked ? HASH.pass : leaked ? "cracking…" : "—";
    hashState.textContent = cracked
      ? "cracked offline"
      : leaked
        ? "hash disclosed"
        : "not requested";
  }

  /* sensors */
  let sensors = 0;
  sensorRows.forEach((row, k) => {
    const on = T >= SENSORS[k].at;
    if (on) sensors++;
    row.classList.toggle("on", on);
    const cell = row.querySelector(".sn-v");
    const txt = on ? SENSORS[k].v : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (sensors !== lastSensor) {
    lastSensor = sensors;
    sensorCount.textContent = `${sensors} / ${SENSORS.length}`;
  }

  /* event log */
  let events = 0;
  selRows.forEach((row, k) => {
    const on = T >= EVENTS[k].at;
    if (on) events++;
    row.classList.toggle("on", on);
    row.classList.toggle("now", on && T - EVENTS[k].at < 1.8);
    const cell = row.querySelector(".ev-e");
    const txt = on ? EVENTS[k].e : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (events !== lastSel) {
    lastSel = events;
    selCount.textContent = `${events} / ${EVENTS.length} events`;
  }

  /* network */
  let nets = 0;
  netRows.forEach((row, k) => {
    const on = T >= NETWORK[k].at;
    if (on) nets++;
    row.classList.toggle("on", on);
    const cell = row.querySelector(".nt-v");
    const txt = on ? NETWORK[k].v : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (nets !== lastNet) {
    lastNet = nets;
    netCount.textContent = `${nets} / ${NETWORK.length}`;
  }

  /* console door */
  let doors = 0;
  doorRows.forEach((row, k) => {
    const on = T >= DOORS[k].at;
    if (on) doors++;
    row.classList.toggle("on", on);
  });
  if (doors !== lastDoor) {
    lastDoor = doors;
    doorCard.classList.toggle("found", T >= DOOR_AT);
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
    for (const ev of EVENTS_WIRE)
      if (ev.snd && state.lastT < ev.t0 && ev.t0 <= state.T) audio.play(ev.snd);
    state.lastT = state.T;
  }
  syncDom(state.T);
  return state.T;
}

/* ---------- transport ---------- */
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

/* ---------- copy the footprint ---------- */
$("sel-copy").addEventListener("click", async () => {
  const seenEv = EVENTS.filter((e) => state.T >= e.at);
  const seenSn = SENSORS.filter((s) => state.T >= s.at);
  const seenNet = NETWORK.filter((n) => state.T >= n.at);
  if (!seenEv.length && !seenSn.length && !seenNet.length) {
    toast("Nothing read yet — press play to begin.");
    return;
  }
  const lines = [
    "-- IPMI footprint · BMC 203.0.113.100 (simulated, authorized test)",
    "-- Host ora01: System Power = off. All values below came from the BMC.",
  ];
  if (seenSn.length) {
    lines.push("SENSORS");
    seenSn.forEach((s) =>
      lines.push(`  ${s.n.padEnd(14)} ${s.v.padEnd(14)} [${s.src}]`),
    );
  }
  if (seenEv.length) {
    lines.push("SYSTEM EVENT LOG");
    seenEv.forEach((e) => lines.push(`  ${e.t}  ${e.e}`));
  }
  if (seenNet.length) {
    lines.push("BMC NETWORK");
    seenNet.forEach((n) => lines.push(`  ${n.k.padEnd(20)} ${n.v}`));
  }
  lines.push(
    "-- Read-only. No SOL session, no media mount, no chassis power command.",
  );
  lines.push("-- Recovered ADMIN password was NOT used to authenticate.");
  try {
    await navigator.clipboard.writeText(lines.join("\n") + "\n");
    toast("Footprint copied — paste it into your notes.");
    audio.play("good");
  } catch {
    toast("Clipboard blocked by the browser.");
  }
});

/* ---------- report drafts ---------- */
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

/* ---------- checkpoint ---------- */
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
            ? "Checkpoint cleared — Host-Based Enumeration complete. ✔"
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

/* ---------- stage ---------- */
(async () => {
  stage = await createStage($("viewport"), $("stage-labels"), EVENTS_WIRE, {
    reducedMotion: REDUCED,
    bmcAt: BMC_AT,
    gateAt: GATE_AT,
    rakpAt: RAKP_AT,
    crackAt: CRACK_AT,
    sessionAt: SESSION_AT,
    hostAt: HOST_AT,
    sensorsAt: SENSORS_AT,
    selAt: SEL_AT,
    doorAt: DOOR_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · BMC / HOST"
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

/* Idle on load: the BMC breathes under a dark chassis, and the timeline waits. */
syncDom(0, true);
paintPlay();
initReveal();
