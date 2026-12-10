/* Lesson 10 · SMTP — Simple Mail Transfer Protocol. A conversation, read line by line.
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

const SESSION_AT = 9.4;
const BANNER_AT = 11.2;
const PORTS_AT = 21.0;
const EHLO_AT = 21.3;
const TLS_AT = 30.1;
const VRFY_AT = 38.5;
const RCPT_AT = 47.7;
const UNKNOWN_AT = 49.8;
const ENV_AT = 52.0;
const RELAY_AT = 63.4;

const PORTS = [
  {
    at: 21.0,
    state: "open",
    note: "Server-to-server transfer. STARTTLS offered, not required.",
  },
  {
    at: 21.6,
    state: "open",
    note: "Client submission. This is where AUTH and TLS belong.",
  },
  {
    at: 21.3,
    state: "closed",
    note: "No implicit-TLS listener. Nothing to enumerate here.",
  },
];

const EXTS = [
  { n: "SIZE 52428800", risk: false },
  { n: "STARTTLS", risk: false },
  { n: "AUTH PLAIN LOGIN", risk: true },
  { n: "PIPELINING", risk: false },
  { n: "8BITMIME", risk: false },
  { n: "SMTPUTF8", risk: false },
];
EXTS.forEach((e, i) => {
  e.at = EHLO_AT + i * 0.16;
});

/* the conversation itself — client out, server in, plus two notes */
const LINES = [
  {
    at: 9.4,
    dir: "in",
    code: "220",
    kind: "ok",
    txt: "mail.acme-corp.example ESMTP Postfix (Ubuntu)",
  },
  { at: 18.0, dir: "out", txt: "EHLO trace.acme-test.example" },
  {
    at: 20.8,
    dir: "in",
    code: "250",
    kind: "ok",
    txt: "SIZE 52428800 · STARTTLS · AUTH PLAIN LOGIN · PIPELINING",
  },
  { at: 27.4, dir: "out", txt: "STARTTLS" },
  {
    at: 28.6,
    dir: "in",
    code: "220",
    kind: "ok",
    txt: "2.0.0 Ready to start TLS",
  },
  {
    at: 30.1,
    dir: "note",
    txt: "TLSv1.3 handshake complete · certificate CN=mail.acme-corp.example",
  },
  { at: 36.0, dir: "out", txt: "VRFY d.reyes" },
  {
    at: 38.5,
    dir: "in",
    code: "502",
    kind: "warn",
    txt: "5.5.1 Error: command not implemented",
  },
  { at: 45.0, dir: "out", txt: "MAIL FROM:<probe@acme-test.example>" },
  { at: 45.8, dir: "in", code: "250", kind: "ok", txt: "2.1.0 Ok" },
  { at: 46.2, dir: "out", txt: "RCPT TO:<d.reyes@acme-corp.example>" },
  {
    at: 47.7,
    dir: "in",
    code: "250",
    kind: "ok",
    txt: "2.1.5 Ok — recipient accepted",
  },
  { at: 48.0, dir: "out", txt: "RCPT TO:<nobody-here@acme-corp.example>" },
  {
    at: 49.8,
    dir: "in",
    code: "550",
    kind: "bad",
    txt: "5.1.1 Recipient address rejected: User unknown",
  },
  { at: 61.0, dir: "out", txt: "MAIL FROM:<probe@example.test>" },
  { at: 62.4, dir: "out", txt: "RCPT TO:<probe@example.test>" },
  {
    at: 65.0,
    dir: "in",
    code: "554",
    kind: "bad",
    txt: "5.7.1 Relay access denied",
  },
  { at: 67.4, dir: "out", txt: "QUIT" },
];
/* the 221 reply closes the transcript */
LINES.push({
  at: 67.9,
  dir: "in",
  code: "221",
  kind: "info",
  txt: "2.0.0 Bye",
});

const PROBES = [
  {
    m: "VRFY",
    ask: "Does this mailbox exist?",
    res: "502 · disabled",
    cls: "off",
    at: VRFY_AT,
  },
  {
    m: "EXPN",
    ask: "Who is on this mailing list?",
    res: "not advertised",
    cls: "off",
    at: EHLO_AT + 1.2,
  },
  {
    m: "RCPT TO",
    ask: "Will you accept this recipient?",
    res: "250 / 550 · works",
    cls: "on",
    at: UNKNOWN_AT,
  },
];

const REPORTS = [
  {
    at: UNKNOWN_AT,
    text: `F-01 · MEDIUM · Recipient verification allows user enumeration
Asset: 203.0.113.25:25 — mail.acme-corp.example (Acme Corp, authorized test)
Evidence: RCPT TO:<d.reyes@acme-corp.example> returned "250 2.1.5 Ok".
          RCPT TO:<nobody-here@acme-corp.example> returned "550 5.1.1 User unknown".
          VRFY is disabled (502) and EXPN is not advertised, so RCPT is the working side channel.
Impact: an unauthenticated attacker can confirm valid mailboxes and build a targeted phishing or
        credential-attack list without sending any mail.
Remediation: return uniform recipient responses, enable smtpd_delay_reject, rate-limit failed
             recipients and remove catch-all acceptance.
Note: conversation stopped at RCPT TO. DATA was never sent; no message exists.`,
  },
  {
    at: TLS_AT + 0.5,
    text: `F-02 · MEDIUM · STARTTLS optional while AUTH PLAIN is advertised
Asset: 203.0.113.25:25 (Acme Corp, authorized test)
Evidence: EHLO advertises STARTTLS and AUTH PLAIN LOGIN. The session remained in cleartext until
          STARTTLS was explicitly requested, and AUTH is accepted before TLS.
Impact: credentials submitted without TLS cross the network in base64 (reversible), exposing
        mailbox logins to anyone on the path.
Remediation: smtpd_tls_security_level=encrypt, smtpd_tls_auth_only=yes, require TLS on port 587,
             and consider implicit TLS on 465 for legacy clients.
Note: no credentials were submitted. Configuration evidence only.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.25:25 · stop at RCPT, never send DATA",
      outAt: 3.4,
      out: [
        {
          t: "# no message body · no mail delivered · relay probe uses .test",
          c: "dim",
        },
      ],
    },
    feed: '<button class="term" data-term="smtp">SMTP</button> — <strong>Simple Mail Transfer Protocol</strong>. It is a conversation: we speak, the server answers with a three-digit number.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Listening on 25. No conversation started.",
      log: "—",
    },
  },

  {
    title: "It speaks first",
    dur: 9,
    hl: [1],
    focus: "mx",
    term: {
      cmd: "nc -nv 203.0.113.25 25",
      outAt: 11.4,
      out: [
        { t: "(UNKNOWN) [203.0.113.25] 25 (smtp) open", c: "out" },
        { t: "220 mail.acme-corp.example ESMTP Postfix (Ubuntu)", c: "ok" },
      ],
    },
    feed: 'Connect and <button class="term" data-term="code220">220</button> arrives <strong>before you type</strong>. The banner names the software and the host.',
    pent: { ex: 2, why: "A connection is logged immediately." },
    target: {
      st: "reply",
      state: "GREETED",
      text: "Sent its banner and waited for us.",
      log: "connect · src 203.0.113.99 · 220 sent",
    },
  },

  {
    title: "Ask what it can do",
    dur: 9,
    hl: [3],
    focus: "ports",
    term: {
      cmd: "nmap -p25,465,587 --script smtp-commands 203.0.113.25",
      outAt: 21.0,
      out: [
        { t: "25/tcp  open  smtp", c: "ok" },
        { t: "465/tcp closed smtps", c: "bad" },
        { t: "587/tcp open  submission", c: "ok" },
        {
          t: "| smtp-commands: SIZE 52428800, STARTTLS, AUTH PLAIN LOGIN,",
          c: "warn",
        },
        { t: "|_  PIPELINING, 8BITMIME, SMTPUTF8", c: "out" },
      ],
    },
    feed: '<button class="term" data-term="ehlo">EHLO</button> returns a menu. <strong>STARTTLS</strong> is offered — and <button class="term" data-term="authplain">AUTH PLAIN</button> is available too.',
    pent: { ex: 3, why: "Script scan across three ports." },
    target: {
      st: "reply",
      state: "LISTED",
      text: "Advertised six extensions and three ports.",
      log: "EHLO · smtp-commands · src 203.0.113.99",
    },
  },

  {
    title: "Wrap the wire",
    dur: 9,
    hl: [1],
    focus: "tls",
    term: {
      cmd: "openssl s_client -starttls smtp -connect 203.0.113.25:25 -brief",
      outAt: 30.3,
      out: [
        { t: "Protocol version: TLSv1.3", c: "ok" },
        { t: "CN = mail.acme-corp.example  ·  verification OK", c: "out" },
      ],
    },
    feed: '<button class="term" data-term="starttls">STARTTLS</button> upgrades the <strong>same connection</strong>. But it was optional — the plain path still works.',
    pent: { ex: 2, why: "One handshake. Ordinary client behaviour." },
    target: {
      st: "reply",
      state: "TLS",
      text: "Upgraded the session to TLSv1.3.",
      log: "STARTTLS · TLSv1.3 · src 203.0.113.99",
    },
  },

  {
    title: "The direct question fails",
    dur: 8,
    hl: [0],
    focus: "mx",
    term: {
      cmd: "smtp-user-enum -M VRFY -U users.txt -t 203.0.113.25",
      outAt: 38.7,
      out: [
        { t: "d.reyes: 502 5.5.1 Error: command not implemented", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="vrfy">VRFY</button> asks outright. <button class="term" data-term="code502">502</button> means it is <strong>switched off</strong> — a control that works.',
    pent: { ex: 3, why: "A wordlist of VRFY probes is recognisable." },
    target: {
      st: "reply",
      state: "REFUSED",
      text: "Declined to verify any mailbox.",
      log: "VRFY ×N · 502 · src 203.0.113.99",
    },
  },

  {
    title: "The indirect question works",
    dur: 10,
    hl: [1],
    focus: "dir",
    term: {
      cmd: "swaks --to d.reyes@acme-corp.example --server 203.0.113.25 --quit-after RCPT",
      outAt: 50.0,
      out: [
        { t: "<~  250 2.1.5 Ok  (d.reyes@acme-corp.example)", c: "warn" },
        { t: "<~* 550 5.1.1 User unknown  (nobody-here@…)", c: "bad" },
      ],
    },
    feed: '<button class="term" data-term="rcpt">RCPT TO</button> answers <button class="term" data-term="code250">250</button> for a real mailbox and <button class="term" data-term="code550">550</button> for a fake one. <strong>That difference is the leak.</strong>',
    pent: { ex: 4, why: "Recipient probing looks like a dictionary attack." },
    target: {
      st: "log",
      state: "CONFIRMED",
      text: "Accepted one recipient, rejected another.",
      log: "RCPT TO ×2 · 250 / 550 · src 203.0.113.99",
    },
  },

  {
    title: "Two senders, one truth",
    dur: 7,
    focus: "env",
    feed: 'The <button class="term" data-term="envelope">envelope</button> routes the mail; the <button class="term" data-term="header">From: header</button> is what a person reads. They can differ — that is the basis of spoofing.',
    pent: { ex: 4, why: "Nothing sent. This step is reasoning." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "It never saw a message body.",
      log: "—",
    },
  },

  {
    title: "Will it carry for strangers?",
    dur: 9,
    hl: [1],
    focus: "gate",
    term: {
      cmd: "nmap -p25 --script smtp-open-relay 203.0.113.25",
      outAt: 65.2,
      out: [
        { t: "| smtp-open-relay: Server is an open relay: NO", c: "ok" },
        { t: "|_  554 5.7.1 Relay access denied", c: "out" },
      ],
    },
    feed: 'An <button class="term" data-term="openrelay">open relay</button> would forward anyone\u2019s mail. <button class="term" data-term="code554">554</button> relay denied means this door is <strong>properly shut</strong>.',
    pent: { ex: 3, why: "A relay probe with a reserved .test domain." },
    target: {
      st: "drop",
      state: "DENIED",
      text: "Refused to carry mail for an outside domain.",
      log: "relay test · 554 · src 203.0.113.99",
    },
  },

  {
    title: "The whole conversation",
    dur: 7,
    focus: null,
    feed: "One banner, six extensions, one TLS upgrade and two recipient answers — with <strong>no message ever sent</strong>.",
    pent: { ex: 3, why: "Evidence captured. Nobody was mailed." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Session closed with QUIT.",
      log: "QUIT · 221 · session ended",
    },
  },

  {
    title: "Pentester rule #10",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #10 — read the numbers, never send the message.</strong> <code>DATA</code> is delivery, and delivery to a person is never enumeration.",
    pent: { ex: 3, why: "Next: the mailbox side — IMAP and POP3." },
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
    to: "mx",
    color: COL.cyan,
    label: "TCP 25 connect",
    snd: "send",
  },
  { k: "gate", t0: 8.8, snd: "gate" },
  {
    k: "packet",
    t0: 9.8,
    t1: 11.2,
    from: "mx",
    to: "pent",
    color: COL.mint,
    label: "220 ESMTP Postfix",
    snd: "reply",
  },
  { k: "pulse", t0: 11.2, at: "mx", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 18.0,
    t1: 19.2,
    from: "pent",
    to: "mx",
    color: COL.violet,
    label: "EHLO trace",
    snd: "send",
  },
  {
    k: "packet",
    t0: 19.6,
    t1: 20.8,
    from: "mx",
    to: "pent",
    color: COL.cyan,
    label: "250 · 6 extensions",
    snd: "reply",
  },
  { k: "pulse", t0: 21.0, at: "ports", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 27.4,
    t1: 28.6,
    from: "pent",
    to: "mx",
    color: COL.cyan,
    label: "STARTTLS",
    snd: "send",
  },
  {
    k: "packet",
    t0: 28.9,
    t1: 30.1,
    from: "mx",
    to: "pent",
    color: COL.mint,
    label: "220 ready · TLSv1.3",
    snd: "reply",
  },
  { k: "pulse", t0: 30.1, at: "tls", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 36.0,
    t1: 37.2,
    from: "pent",
    to: "mx",
    color: COL.violet,
    label: "VRFY d.reyes",
    snd: "send",
  },
  {
    k: "packet",
    t0: 37.5,
    t1: 38.5,
    from: "mx",
    to: "pent",
    color: COL.amber,
    label: "502 not implemented",
    snd: "bad",
  },
  { k: "pulse", t0: 38.5, at: "mx", color: COL.amber, snd: "gate" },

  {
    k: "packet",
    t0: 45.0,
    t1: 46.2,
    from: "pent",
    to: "dir",
    color: COL.violet,
    label: "MAIL FROM + RCPT",
    snd: "send",
  },
  {
    k: "packet",
    t0: 46.5,
    t1: 47.7,
    from: "dir",
    to: "pent",
    color: COL.mint,
    label: "250 accepted",
    snd: "reply",
  },
  { k: "pulse", t0: 47.7, at: "dir", color: COL.mint, snd: "gate" },
  {
    k: "packet",
    t0: 48.0,
    t1: 48.8,
    from: "pent",
    to: "dir",
    color: COL.violet,
    label: "RCPT unknown",
    snd: "send",
  },
  {
    k: "packet",
    t0: 49.0,
    t1: 49.8,
    from: "dir",
    to: "pent",
    color: COL.orange,
    label: "550 user unknown",
    snd: "bad",
  },
  { k: "pulse", t0: 49.8, at: "dir", color: COL.orange, snd: "gate" },

  { k: "pulse", t0: 52.0, at: "env", color: COL.orange, snd: "gate" },
  { k: "pulse", t0: 53.5, at: "env", color: COL.orange, snd: "tick" },

  {
    k: "packet",
    t0: 61.0,
    t1: 62.2,
    from: "pent",
    to: "gate",
    color: COL.violet,
    label: "MAIL FROM external",
    snd: "send",
  },
  {
    k: "packet",
    t0: 62.4,
    t1: 63.4,
    from: "gate",
    to: "mx",
    color: COL.violet,
    label: "RCPT external",
    snd: "send",
  },
  { k: "ripple", t0: 63.4, at: "gate", color: COL.red, snd: "drop" },
  {
    k: "packet",
    t0: 63.8,
    t1: 65.0,
    from: "mx",
    to: "pent",
    color: COL.amber,
    label: "554 relay denied",
    snd: "bad",
  },

  { k: "pulse", t0: 67.4, at: "ports", color: COL.cyan, snd: "tick" },
  { k: "pulse", t0: 67.9, at: "env", color: COL.orange, snd: "tick" },
  { k: "pulse", t0: 68.4, at: "dir", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 68.9, at: "gate", color: COL.amber, snd: "tick" },
  { k: "pulse", t0: 69.4, at: "tls", color: COL.mint, snd: "tick" },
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

/* transcript rows */
const sBody = $("session-body");
LINES.forEach((l) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "s-line " + l.dir;
  b.dataset.tip = "Jump to this line";
  b.innerHTML =
    `<span class="s-dir">${l.dir === "out" ? "&gt;" : l.dir === "in" ? "&lt;" : "·"}</span>` +
    `<span class="s-txt"></span>` +
    (l.code ? `<span class="s-code ${l.kind}">${l.code}</span>` : "");
  b.addEventListener("click", () => {
    seek(Math.max(0, l.at - 1.2));
    audio.play("click");
  });
  sBody.appendChild(b);
});
const sRows = [...sBody.children];
const sEmpty = document.createElement("p");
sEmpty.className = "s-empty";
sEmpty.textContent = "No conversation yet — press play to open the session.";
sBody.appendChild(sEmpty);

/* extension chips */
const extWrap = $("exts");
EXTS.forEach((e) => {
  const s = document.createElement("span");
  s.className = "ext" + (e.risk ? " risk" : "");
  s.textContent = "••••••";
  extWrap.appendChild(s);
});
const extEls = [...extWrap.children];

const portCards = [...document.querySelectorAll(".pt")];
const probeRows = [...document.querySelectorAll(".pb-row[data-probe]")];
probeRows.forEach((row, k) => {
  row.dataset.tip = "Jump to this method";
  row.addEventListener("click", () => {
    seek(Math.max(0, PROBES[k].at - 2.5));
    audio.play("click");
  });
});
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — smtp",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs10") || "{}");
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
    "trace.prefs10",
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
  lineCount = $("line-count"),
  probeCount = $("probe-count"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastPorts = -1,
  lastLines = -1,
  lastProbes = -1;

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

  /* port posture */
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
    portCount.textContent = `${ports} / 3 known`;
  }

  /* extensions */
  extEls.forEach((el, k) => {
    const on = T >= EXTS[k].at;
    el.classList.toggle("found", on);
    const txt = on ? EXTS[k].n : "••••••";
    if (el.textContent !== txt) el.textContent = txt;
  });

  /* transcript */
  let lines = 0;
  sRows.forEach((row, k) => {
    const l = LINES[k],
      on = T >= l.at;
    if (on) lines++;
    row.classList.toggle("on", on);
    row.classList.toggle("now", on && T - l.at < 1.8);
    const txt = row.querySelector(".s-txt");
    const t = on ? l.txt : "";
    if (txt.textContent !== t) txt.textContent = t;
  });
  sEmpty.hidden = lines > 0;
  if (lines !== lastLines) {
    lastLines = lines;
    lineCount.textContent = `${lines} / ${LINES.length} lines`;
  }

  /* probe matrix */
  let probes = 0;
  probeRows.forEach((row, k) => {
    const p = PROBES[k],
      on = T >= p.at;
    if (on) probes++;
    row.classList.toggle("found", on);
    row.classList.toggle("now", on && T - p.at < 2.2);
    const c = row.children;
    const m = on ? p.m : "••••••••",
      ask = on ? p.ask : "—",
      res = on ? p.res : "—";
    if (c[0].textContent !== m) c[0].textContent = m;
    if (c[1].textContent !== ask) c[1].textContent = ask;
    if (c[2].textContent !== res) c[2].textContent = res;
    c[2].className = "res" + (on ? " " + p.cls : "");
  });
  if (probes !== lastProbes) {
    lastProbes = probes;
    probeCount.textContent = `${probes} / 3 tested`;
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

/* copy the transcript as evidence */
$("session-copy").addEventListener("click", async () => {
  const seen = LINES.filter((l) => state.T >= l.at);
  if (!seen.length) {
    toast("No conversation yet — press play to open the session.");
    return;
  }
  const text =
    "; SMTP session with 203.0.113.25:25 (simulated, authorized test)\n" +
    seen
      .map((l) => {
        if (l.dir === "note") return `; ${l.txt}`;
        const sign = l.dir === "out" ? "C:" : "S:";
        return `${sign} ${l.txt}`;
      })
      .join("\n") +
    "\n; DATA never sent — no message body, no delivery.\n";
  try {
    await navigator.clipboard.writeText(text);
    toast(
      `${seen.length} transcript line${seen.length === 1 ? "" : "s"} copied.`,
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
            ? "Checkpoint cleared — read the numbers. ✔"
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
    scene: "smtp",
    reducedMotion: REDUCED,
    sessionAt: SESSION_AT,
    bannerAt: BANNER_AT,
    portsAt: PORTS_AT,
    ehloAt: EHLO_AT,
    tlsAt: TLS_AT,
    vrfyAt: VRFY_AT,
    rcptAt: RCPT_AT,
    envAt: ENV_AT,
    relayAt: RELAY_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · SMTP SESSION"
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
