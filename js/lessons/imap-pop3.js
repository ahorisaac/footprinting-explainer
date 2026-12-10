/* Lesson 11 · IMAP / POP3 — read the menu, never the mail.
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

const PORTS_AT = 11.8;
const CAPS_AT = 29.8;
const TLS_AT = 39.2;
const STORE_AT = 43.0;
const LOCAL_AT = 46.4;
const DELETED_AT = 46.4;
const NTLM_AT = 56.4;
const CERT_AT = 64.4;

const PORTS = [
  {
    at: 12.0,
    state: "open",
    note: "POP3 in cleartext. STLS is offered, not enforced.",
  },
  {
    at: 12.3,
    state: "open",
    note: "IMAP in cleartext. LOGINDISABLED until STARTTLS.",
  },
  { at: 12.6, state: "open", note: "IMAP wrapped in TLS from the first byte." },
  { at: 12.9, state: "open", note: "POP3 wrapped in TLS from the first byte." },
];

const CAPS_POP = [
  { n: "USER", cls: "" },
  { n: "TOP", cls: "risk" },
  { n: "UIDL", cls: "" },
  { n: "STLS", cls: "good" },
  { n: "SASL PLAIN LOGIN", cls: "risk" },
  { n: "RESP-CODES", cls: "" },
];
const CAPS_IMAP = [
  { n: "IMAP4rev1", cls: "" },
  { n: "STARTTLS", cls: "good" },
  { n: "LOGINDISABLED", cls: "good" },
  { n: "NAMESPACE", cls: "" },
  { n: "IDLE", cls: "" },
  { n: "SASL-IR", cls: "" },
];
CAPS_POP.forEach((c, i) => {
  c.at = 20.8 + i * 0.18;
});
CAPS_IMAP.forEach((c, i) => {
  c.at = CAPS_AT + i * 0.18;
});

const LEAKS = [
  { k: "Implementation", v: "Dovecot (Ubuntu)", src: "banner", at: 12.0 },
  { k: "Target_Name", v: "ACME", src: "ntlm", at: 56.6 },
  { k: "NetBIOS_Computer", v: "MX01", src: "ntlm", at: 56.9 },
  { k: "DNS_Computer", v: "mx01.acme.local", src: "ntlm", at: 57.2 },
  { k: "Product_Version", v: "10.0.17763", src: "ntlm", at: 57.5 },
  {
    k: "SAN · autodiscover",
    v: "autodiscover.acme-corp.example",
    src: "ssl-cert",
    at: 64.6,
  },
  { k: "SAN · internal", v: "mx01.acme.local", src: "ssl-cert", at: 64.9 },
];

const REPORTS = [
  {
    at: 57.5,
    text: `F-01 · MEDIUM · NTLM authentication blob discloses internal names
Asset: 203.0.113.25:110 and :143 (Acme Corp, authorized test)
Evidence: nmap pop3-ntlm-info and imap-ntlm-info returned Target_Name: ACME,
          NetBIOS_Computer_Name: MX01, DNS_Computer_Name: mx01.acme.local, Product_Version: 10.0.17763.
Impact: unauthenticated attackers learn the internal domain, host naming scheme and OS build,
        which assists targeted lateral movement and exploit selection.
Remediation: disable NTLM on internet-facing mail services or strip the negotiate challenge at the edge;
             prefer OAuth2 or Kerberos, and keep internal names off public services.
Note: no credentials were submitted. The disclosure comes from the authentication challenge itself.`,
  },
  {
    at: 64.9,
    text: `F-02 · LOW · Certificate SANs expose internal and autodiscover hosts
Asset: 203.0.113.25:993 (Acme Corp, authorized test)
Evidence: nmap ssl-cert returned Subject Alternative Names: mail.acme-corp.example,
          autodiscover.acme-corp.example, mx01.acme.local.
Impact: a publicly served certificate enumerates internal hostnames and the autodiscover endpoint,
        reducing the effort needed to map the mail infrastructure.
Remediation: issue public certificates containing public names only; serve internal names from an
             internal CA and split-horizon DNS.
Note: certificate read only. No mailbox was opened.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.25 · capabilities only, no login",
      outAt: 3.4,
      out: [
        { t: "# no credentials · no SELECT · no RETR · no DELE", c: "dim" },
      ],
    },
    feed: 'Two protocols let you read mail. <button class="term" data-term="imap">IMAP</button> keeps it on the server; <button class="term" data-term="pop3">POP3</button> takes it away. Both talk before you log in.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Four doors open. No session started.",
      log: "—",
    },
  },

  {
    title: "Four doors, one host",
    dur: 9,
    hl: [0],
    focus: "ports",
    term: {
      cmd: "nmap -p110,143,993,995 --script banner 203.0.113.25",
      outAt: 12.0,
      out: [
        { t: "110/tcp open  pop3   +OK Dovecot ready.", c: "warn" },
        {
          t: "143/tcp open  imap   * OK [CAPABILITY IMAP4rev1 …] Dovecot ready.",
          c: "out",
        },
        { t: "993/tcp open  imaps", c: "ok" },
        { t: "995/tcp open  pop3s", c: "ok" },
      ],
    },
    feed: "The <strong>odd numbers wrap TLS</strong> from the first byte. 110 and 143 start in cleartext and can be upgraded.",
    pent: { ex: 3, why: "A four-port scan is an obvious signature." },
    target: {
      st: "reply",
      state: "BANNERED",
      text: "Greeted on all four ports.",
      log: "connect ×4 · src 203.0.113.99",
    },
  },

  {
    title: "POP3 shows its menu",
    dur: 9,
    hl: [2],
    focus: "ports",
    term: {
      cmd: "nmap -p110 --script pop3-capabilities 203.0.113.25",
      outAt: 21.0,
      out: [
        { t: "| pop3-capabilities:", c: "dim" },
        { t: "|   USER  TOP  UIDL  RESP-CODES", c: "out" },
        { t: "|_  STLS  SASL: PLAIN LOGIN", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="capa">CAPA</button> needs no password. <button class="term" data-term="stls">STLS</button> is offered — and <button class="term" data-term="authplain">SASL PLAIN</button> is available.',
    pent: { ex: 2, why: "One capability query. Ordinary client behaviour." },
    target: {
      st: "reply",
      state: "LISTED",
      text: "Published six capabilities.",
      log: "CAPA · src 203.0.113.99",
    },
  },

  {
    title: "IMAP refuses — correctly",
    dur: 9,
    hl: [2],
    focus: "caps",
    term: {
      cmd: "nmap -p143 --script imap-capabilities 203.0.113.25",
      outAt: 30.0,
      out: [
        { t: "| imap-capabilities:", c: "dim" },
        { t: "|   IMAP4rev1 NAMESPACE IDLE SASL-IR", c: "out" },
        { t: "|_  STARTTLS LOGINDISABLED", c: "ok" },
      ],
    },
    feed: '<button class="term" data-term="logindisabled">LOGINDISABLED</button> means <strong>no credentials until TLS</strong>. That is a control doing its job — write it down as a win.',
    pent: { ex: 2, why: "A capability query, nothing more." },
    target: {
      st: "reply",
      state: "LOCKED",
      text: "Advertised features but refused login.",
      log: "CAPABILITY · src 203.0.113.99",
    },
  },

  {
    title: "Start TLS, watch it unlock",
    dur: 9,
    hl: [0],
    focus: "caps",
    term: {
      cmd: "openssl s_client -starttls imap -connect 203.0.113.25:143 -brief",
      outAt: 39.4,
      out: [
        {
          t: "Protocol version: TLSv1.3  ·  CN = mail.acme-corp.example",
          c: "ok",
        },
        {
          t: "# capability now advertises AUTH=PLAIN — login permitted",
          c: "warn",
        },
      ],
    },
    feed: '<button class="term" data-term="starttls">STARTTLS</button> upgrades the same socket. The capability list <strong>changes</strong> — the lock opens only after encryption.',
    pent: { ex: 2, why: "One handshake. No credentials sent." },
    target: {
      st: "reply",
      state: "TLS",
      text: "Upgraded to TLSv1.3 and re-advertised.",
      log: "STARTTLS · TLSv1.3 · src 203.0.113.99",
    },
  },

  {
    title: "Keep it or take it",
    dur: 8,
    focus: "store",
    feed: "<strong>Diagram, not our traffic.</strong> POP3 pulls a copy down and usually removes it from the server. IMAP leaves it in place for every device.",
    pent: { ex: 2, why: "Nothing sent — this step is a concept view." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "No command issued. Behaviour shown only.",
      log: "—",
    },
  },

  {
    title: "The challenge talks",
    dur: 9,
    hl: [1],
    focus: "ntlm",
    term: {
      cmd: "nmap -p110,143 --script pop3-ntlm-info,imap-ntlm-info 203.0.113.25",
      outAt: 56.6,
      out: [
        { t: "| Target_Name: ACME", c: "warn" },
        {
          t: "| NetBIOS_Computer_Name: MX01   DNS_Computer_Name: mx01.acme.local",
          c: "warn",
        },
        { t: "|_Product_Version: 10.0.17763", c: "out" },
      ],
    },
    feed: 'Ask to authenticate with <button class="term" data-term="ntlm">NTLM</button> and the <strong>refusal itself</strong> names the domain, the host and the OS build.',
    pent: { ex: 3, why: "An auth negotiate is logged as an attempt." },
    target: {
      st: "log",
      state: "DISCLOSED",
      text: "Leaked internal names in its challenge.",
      log: "NTLM negotiate · src 203.0.113.99",
    },
  },

  {
    title: "The certificate is a list",
    dur: 8,
    hl: [1],
    focus: "ntlm",
    term: {
      cmd: "nmap -p993 --script ssl-cert 203.0.113.25",
      outAt: 64.6,
      out: [
        { t: "Subject: CN = mail.acme-corp.example", c: "out" },
        {
          t: "SAN: mail.acme-corp.example, autodiscover.acme-corp.example, mx01.acme.local",
          c: "warn",
        },
      ],
    },
    feed: '<button class="term" data-term="san">Subject Alternative Names</button> are a guest list. Internal hosts and the autodiscover endpoint are printed on it.',
    pent: { ex: 2, why: "A TLS handshake, nothing more." },
    target: {
      st: "reply",
      state: "CERT SENT",
      text: "Handed over three names in its certificate.",
      log: "TLS handshake · 993 · src 203.0.113.99",
    },
  },

  {
    title: "The whole picture",
    dur: 7,
    focus: null,
    feed: "Four ports, twelve capabilities, five internal names — and <strong>not one mailbox opened</strong>.",
    pent: { ex: 3, why: "Evidence captured. No mail touched." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Sessions closed cleanly.",
      log: "LOGOUT / QUIT · sessions ended",
    },
  },

  {
    title: "Pentester rule #11",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #11 — read the menu, never the mail.</strong> A mailbox belongs to a person; opening it needs its own authorization.",
    pent: { ex: 3, why: "Next: SNMP and its community strings." },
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
    t0: 9.0,
    t1: 10.2,
    from: "pent",
    to: "mail",
    color: COL.violet,
    label: "port probe ×4",
    snd: "send",
  },
  { k: "gate", t0: 9.6, snd: "gate" },
  {
    k: "packet",
    t0: 10.6,
    t1: 11.8,
    from: "mail",
    to: "pent",
    color: COL.cyan,
    label: "4 ports · Dovecot",
    snd: "reply",
  },
  { k: "pulse", t0: 11.8, at: "ports", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 18.0,
    t1: 19.2,
    from: "pent",
    to: "mail",
    color: COL.amber,
    label: "CAPA",
    snd: "send",
  },
  {
    k: "packet",
    t0: 19.6,
    t1: 20.8,
    from: "mail",
    to: "pent",
    color: COL.amber,
    label: "+OK 6 capabilities",
    snd: "reply",
  },
  { k: "pulse", t0: 20.8, at: "ports", color: COL.amber, snd: "gate" },

  {
    k: "packet",
    t0: 27.0,
    t1: 28.2,
    from: "pent",
    to: "mail",
    color: COL.violet,
    label: "a1 CAPABILITY",
    snd: "send",
  },
  {
    k: "packet",
    t0: 28.6,
    t1: 29.8,
    from: "mail",
    to: "pent",
    color: COL.mint,
    label: "LOGINDISABLED",
    snd: "reply",
  },
  { k: "pulse", t0: 29.8, at: "caps", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 36.4,
    t1: 37.6,
    from: "pent",
    to: "mail",
    color: COL.cyan,
    label: "a2 STARTTLS",
    snd: "send",
  },
  {
    k: "packet",
    t0: 38.0,
    t1: 39.2,
    from: "mail",
    to: "pent",
    color: COL.mint,
    label: "a2 OK · TLSv1.3",
    snd: "reply",
  },
  { k: "pulse", t0: 39.2, at: "caps", color: COL.amber, snd: "gate" },

  /* concept diagram: a copy leaves the store for the client */
  { k: "pulse", t0: 43.0, at: "store", color: COL.violet, snd: "tick" },
  {
    k: "packet",
    t0: 44.4,
    t1: 46.4,
    from: "store",
    to: "local",
    color: COL.cyan,
    label: "POP3 behaviour (diagram)",
    snd: "send",
  },
  { k: "pulse", t0: 46.4, at: "local", color: COL.cyan, snd: "gate" },
  { k: "pulse", t0: 47.6, at: "store", color: COL.violet, snd: "tick" },

  {
    k: "packet",
    t0: 53.6,
    t1: 54.8,
    from: "pent",
    to: "mail",
    color: COL.violet,
    label: "NTLM negotiate",
    snd: "send",
  },
  {
    k: "packet",
    t0: 55.2,
    t1: 56.4,
    from: "mail",
    to: "pent",
    color: COL.orange,
    label: "ACME · MX01 · acme.local",
    snd: "reply",
  },
  { k: "pulse", t0: 56.4, at: "ntlm", color: COL.orange, snd: "bad" },

  {
    k: "packet",
    t0: 61.6,
    t1: 62.8,
    from: "pent",
    to: "mail",
    color: COL.cyan,
    label: "TLS handshake 993",
    snd: "send",
  },
  {
    k: "packet",
    t0: 63.2,
    t1: 64.4,
    from: "mail",
    to: "pent",
    color: COL.orange,
    label: "SAN ×3",
    snd: "reply",
  },
  { k: "pulse", t0: 64.4, at: "ntlm", color: COL.orange, snd: "gate" },

  { k: "pulse", t0: 67.4, at: "ports", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 67.9, at: "caps", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 68.4, at: "store", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 68.9, at: "local", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 69.4, at: "ntlm", color: COL.orange, snd: "tick" },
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

/* capability chips */
function buildCaps(sel, list) {
  const wrap = document.querySelector(`[data-cap="${sel}"]`);
  list.forEach(() => {
    const s = document.createElement("span");
    s.className = "cap";
    s.textContent = "••••••";
    wrap.appendChild(s);
  });
  return [...wrap.children];
}
const popEls = buildCaps("pop", CAPS_POP);
const imapEls = buildCaps("imap", CAPS_IMAP);
CAPS_POP.forEach((c, i) => {
  if (c.cls) popEls[i].classList.add(c.cls);
});
CAPS_IMAP.forEach((c, i) => {
  if (c.cls) imapEls[i].classList.add(c.cls);
});

/* disclosure ledger */
const leakBody = $("leak-body");
LEAKS.forEach((l) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "lk-row";
  b.dataset.tip = "Jump to this disclosure";
  b.innerHTML = `<span class="lk-k">••••••••</span><span class="lk-v">—</span><span class="src">—</span>`;
  b.addEventListener("click", () => {
    seek(Math.max(0, l.at - 2.5));
    audio.play("click");
  });
  leakBody.appendChild(b);
});
const leakRows = [...leakBody.children];

const portCards = [...document.querySelectorAll(".pt")];
const protoCards = [...document.querySelectorAll(".proto")];
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — imap/pop3",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs11") || "{}");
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
    "trace.prefs11",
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
  portCount = $("port-count"),
  leakCount = $("leak-count"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastPorts = -1,
  lastLeaks = -1;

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

  /* ports */
  let ports = 0;
  portCards.forEach((card, k) => {
    const on = T >= PORTS[k].at;
    if (on) ports++;
    card.classList.toggle("found", on);
    const st = card.querySelector(".pt-state"),
      n = card.querySelector(".pt-note");
    const stTxt = on ? PORTS[k].state : "—";
    if (st.textContent !== stTxt) st.textContent = stTxt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? PORTS[k].note : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });
  if (ports !== lastPorts) {
    lastPorts = ports;
    portCount.textContent = `${ports} / 4 known`;
  }

  /* protocol comparison lights when the diagram runs */
  const compareOn = T >= STORE_AT;
  protoCards.forEach((c) => c.classList.toggle("lit", compareOn));

  /* capabilities */
  const paintCaps = (els, list) =>
    els.forEach((el, k) => {
      const on = T >= list[k].at;
      el.classList.toggle("found", on);
      const txt = on ? list[k].n : "••••••";
      if (el.textContent !== txt) el.textContent = txt;
    });
  paintCaps(popEls, CAPS_POP);
  paintCaps(imapEls, CAPS_IMAP);

  /* disclosure ledger */
  let leaks = 0;
  leakRows.forEach((row, k) => {
    const l = LEAKS[k],
      on = T >= l.at;
    if (on) leaks++;
    row.classList.toggle("found", on);
    row.classList.toggle("now", on && T - l.at < 2);
    const c = row.children;
    const kTxt = on ? l.k : "••••••••",
      vTxt = on ? l.v : "—",
      sTxt = on ? l.src : "—";
    if (c[0].textContent !== kTxt) c[0].textContent = kTxt;
    if (c[1].textContent !== vTxt) c[1].textContent = vTxt;
    if (c[2].textContent !== sTxt) c[2].textContent = sTxt;
  });
  if (leaks !== lastLeaks) {
    lastLeaks = leaks;
    leakCount.textContent = `${leaks} / ${LEAKS.length} items`;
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

/* copy the disclosure ledger as evidence */
$("leak-copy").addEventListener("click", async () => {
  const seen = LEAKS.filter((l) => state.T >= l.at);
  if (!seen.length) {
    toast("Nothing disclosed yet — press play to begin.");
    return;
  }
  const text =
    "; Disclosure ledger — 203.0.113.25 (simulated, authorized test)\n" +
    seen.map((l) => `${l.k.padEnd(22)} ${l.v}   [${l.src}]`).join("\n") +
    "\n; No credentials submitted, no folder selected, no message retrieved.\n";
  try {
    await navigator.clipboard.writeText(text);
    toast(`${seen.length} disclosure${seen.length === 1 ? "" : "s"} copied.`);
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
            ? "Checkpoint cleared — the menu, not the mail. ✔"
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
    scene: "mail",
    reducedMotion: REDUCED,
    portsAt: PORTS_AT,
    capsAt: CAPS_AT,
    tlsAt: TLS_AT,
    storeAt: STORE_AT,
    localAt: LOCAL_AT,
    deletedAt: DELETED_AT,
    ntlmAt: NTLM_AT,
    certAt: CERT_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · MAIL STORE"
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
