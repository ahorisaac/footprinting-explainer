/* Lesson 15 · Oracle TNS — ask the desk, never open the vault.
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
import { createStage } from "../core/stage-oracle.js";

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

const LSNR_AT = 11.0;
const HOME_AT = 28.2;
const SID_AT = 29.6;
const ORCL_AT = 30.6;
const XE_AT = 30.9;
const GATE_AT = 46.2;
const SESSION_AT = 54.2;
const ROUTE_AT = 55.8;
const FUSE_AT = 74.8;

const SESSION = [
  {
    at: 20.4,
    v: "TNSLSNR 19.0.0.0.0",
    n: "Version returned before any credential was offered.",
  },
  {
    at: 30.0,
    v: "not set",
    n: "Anyone may run STATUS remotely. That is the finding.",
  },
  {
    at: 30.3,
    v: "/u01/app/oracle/…",
    n: "ORACLE_HOME, listener log and trace directory disclosed.",
  },
  {
    at: 57.4,
    v: "CREATE SESSION + catalog",
    n: "Scoped account — but SELECT_CATALOG_ROLE is one grant too many.",
  },
];

const SERVICES = [
  { s: "ORCL", i: "ORCL", st: "READY", cls: "ok", at: 30.6 },
  { s: "XEPDB1", i: "XE", st: "NO HANDLER", cls: "down", at: 30.9 },
];

const PATHS = [
  { k: "ORACLE_HOME", v: "/u01/app/oracle/product/19.0.0/dbhome_1", at: 30.0 },
  {
    k: "Listener log",
    v: "/u01/app/oracle/diag/tnslsnr/ora01/listener/alert/log.xml",
    at: 30.3,
  },
  {
    k: "Trace directory",
    v: "/u01/app/oracle/diag/tnslsnr/ora01/listener/trace",
    at: 30.6,
  },
];

const SIDS = [
  { n: "ORCL", st: "found", cls: "hit", at: 39.0 },
  { n: "XE", st: "found · down", cls: "down", at: 39.3 },
  { n: "PROD", st: "refused", cls: "miss", at: 39.6 },
  { n: "TEST", st: "refused", cls: "miss", at: 39.9 },
];

const META = [
  {
    k: "v$version",
    v: "Oracle Database 19c Enterprise Edition 19.0.0.0.0",
    at: 64.8,
  },
  { k: "v$database", v: "ORCL · CDB$ROOT · READ WRITE", at: 65.1 },
  { k: "v$instance", v: "ORCL on ora01.acme-corp.example · OPEN", at: 65.4 },
];

const ACCOUNTS = [
  {
    u: "SYS",
    s: "OPEN",
    note: "dictionary owner · SYSDBA",
    cls: "power",
    at: 72.0,
  },
  {
    u: "SYSTEM",
    s: "OPEN",
    note: "built-in administrator",
    cls: "power",
    at: 72.2,
  },
  {
    u: "SCOTT",
    s: "LOCKED",
    note: "demo account — control works",
    cls: "safe",
    at: 72.4,
  },
  {
    u: "DBSNMP",
    s: "EXPIRED",
    note: "default agent account — see F-02",
    cls: "risk",
    at: 72.6,
  },
  {
    u: "APP_SVC",
    s: "OPEN",
    note: "application schema owner",
    cls: "",
    at: 72.8,
  },
  {
    u: "PENTEST_RO",
    s: "OPEN",
    note: "our scoped test account",
    cls: "safe",
    at: 73.0,
  },
];

const FUSES = [
  { n: "UTL_FILE directory objects", v: "none granted", at: 75.0 },
  { n: "JAVAVM (Java in database)", v: "not granted", at: 75.2 },
  { n: "DBMS_SCHEDULER", v: "no CREATE JOB", at: 75.4 },
];

const REPORTS = [
  {
    at: 30.9,
    text: `F-01 · MEDIUM · Unprotected TNS listener discloses version, paths and services
Asset: 203.0.113.90:1521 (ora01) — Acme Corp, authorized test
Evidence: tnscmd10g version returned "TNSLSNR for Linux: Version 19.0.0.0.0".
          tnscmd10g status returned ORACLE_HOME=/u01/app/oracle/product/19.0.0/dbhome_1,
          the listener alert log and trace directory, listener uptime, and two registered
          services (ORCL ready, XEPDB1 with no handler). No credential was supplied.
Impact: an unauthenticated attacker learns the exact database version, the server filesystem
        layout and every instance name — a complete targeting package for later phases.
Remediation: set a listener password, enable VALID_NODE_CHECKING_REGISTRATION, and restrict
             TCP 1521 to application and management networks.
Note: read-only TNS probes only. No registration, no poisoning, no configuration change.`,
  },
  {
    at: 72.6,
    text: `F-02 · HIGH · Default account DBSNMP is EXPIRED rather than LOCKED
Asset: 203.0.113.90:1521/ORCL — Acme Corp, authorized test
Evidence: SELECT username, account_status FROM dba_users returned DBSNMP = EXPIRED.
          SCOTT is correctly LOCKED. The test account PENTEST_RO also holds SELECT_CATALOG_ROLE,
          which is what made this whole-dictionary read possible.
Impact: an EXPIRED account still authenticates in order to set a new password (ORA-28001).
        DBSNMP's documented default password is public knowledge, so this is a plausible
        unauthenticated entry point on a host reachable from the tester network.
Remediation: ALTER USER DBSNMP ACCOUNT LOCK (or drop it if the Intelligent Agent is unused);
             revoke SELECT_CATALOG_ROLE from PENTEST_RO and grant only the views required.
Positive controls confirmed: SCOTT LOCKED, no UTL_FILE directory grants, no JAVAVM,
             no CREATE JOB for the test account.
Note: the DBSNMP password was NOT changed and no login as DBSNMP was attempted.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.90:1521 · listener + metadata, no data",
      outAt: 3.4,
      out: [
        {
          t: "# 4-name SID list · 1 default check · no password changes",
          c: "dim",
        },
      ],
    },
    feed: 'Oracle <button class="term" data-term="tns">TNS</button> — <strong>Transparent Network Substrate</strong>. Port 1521 is a receptionist, not a vault. We ask it questions.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Listener waiting. No session handed to an instance.",
      log: "—",
    },
  },

  {
    title: "Find the receptionist",
    dur: 9,
    hl: [1],
    focus: "lsnr",
    term: {
      cmd: "nmap -sV -p1521 203.0.113.90",
      outAt: 11.2,
      out: [
        { t: "1521/tcp open  oracle-tns", c: "ok" },
        {
          t: "| fingerprint: Oracle TNS listener (requires service name)",
          c: "out",
        },
      ],
    },
    feed: 'An open 1521 means a <button class="term" data-term="listener">listener</button> exists. It says <strong>nothing yet</strong> about how many databases sit behind it.',
    pent: { ex: 3, why: "A version scan is a clear signature." },
    target: {
      st: "reply",
      state: "LISTENING",
      text: "Accepted the connection, asked for a service.",
      log: "connect 1521 · src 203.0.113.99",
    },
  },

  {
    title: "Version, no credentials",
    dur: 8,
    hl: [1],
    focus: "lsnr",
    term: {
      cmd: "tnscmd10g version -h 203.0.113.90",
      outAt: 20.4,
      out: [
        {
          t: "sending (CONNECT_DATA=(COMMAND=VERSION)) to 203.0.113.90:1521",
          c: "dim",
        },
        { t: "TNSLSNR for Linux: Version 19.0.0.0.0 - Production", c: "warn" },
      ],
    },
    feed: 'A raw <button class="term" data-term="tns">TNS</button> <code>VERSION</code> command needs no account. The listener introduces itself <strong>for free</strong>.',
    pent: { ex: 2, why: "One unauthenticated probe." },
    target: {
      st: "reply",
      state: "ANSWERED",
      text: "Returned its own version without auth.",
      log: "TNS VERSION · no credential",
    },
  },

  {
    title: "Status: paths and services",
    dur: 10,
    hl: [1],
    focus: "home",
    term: {
      cmd: "tnscmd10g status -h 203.0.113.90",
      outAt: 30.0,
      out: [
        { t: "Alias LISTENER · Uptime 42 days · Password not set", c: "warn" },
        { t: "ORACLE_HOME=/u01/app/oracle/product/19.0.0/dbhome_1", c: "warn" },
        { t: 'Service "ORCL"   has 1 instance(s) — handler READY', c: "ok" },
        { t: 'Service "XEPDB1" has 0 instance(s) — no handler', c: "dim" },
      ],
    },
    feed: '<code>STATUS</code> hands over the <button class="term" data-term="oraclehome">install path</button>, log locations and the whole service board. <strong>No password was set.</strong>',
    pent: { ex: 2, why: "Still unauthenticated, still logged." },
    target: {
      st: "log",
      state: "DISCLOSED",
      text: "Published paths, uptime and two services.",
      log: "TNS STATUS · 2 services · no auth",
    },
  },

  {
    title: "Guess the SID",
    dur: 9,
    hl: [0],
    focus: "orcl",
    term: {
      cmd: "odat sidguesser -s 203.0.113.90 --sids-file sids-small.txt",
      outAt: 39.0,
      out: [
        { t: "[+] ORCL   — SID found", c: "ok" },
        { t: "[!] XE     — SID found, instance not ready", c: "warn" },
        { t: "[-] PROD, TEST — refused (2 of 4 names)", c: "dim" },
      ],
    },
    feed: "Four names, four probes. <code>ORCL</code> is alive; <code>XE</code> is on the board but <strong>asleep</strong> — the receptionist still answered about it.",
    pent: { ex: 4, why: "SID guessing writes one log line per attempt." },
    target: {
      st: "reply",
      state: "NAMED",
      text: "Confirmed ORCL; reported XE with no handler.",
      log: "SID probes ×4 · listener log",
    },
  },

  {
    title: "One default check",
    dur: 8,
    hl: [0],
    focus: "gate",
    term: {
      cmd: "sqlplus -L scott/tiger@//203.0.113.90:1521/ORCL",
      outAt: 47.6,
      out: [{ t: "ERROR: ORA-28000: the account is locked", c: "ok" }],
    },
    feed: '<button class="term" data-term="scott">SCOTT</button>/<code>tiger</code> is the textbook default. <button class="term" data-term="ora28000">ORA-28000</button> means <strong>locked</strong> — a control that works.',
    pent: { ex: 4, why: "A failed login as a default account is loud." },
    target: {
      st: "drop",
      state: "REFUSED",
      text: "Rejected SCOTT — the account is locked.",
      log: "auth SCOTT · ORA-28000 · src 203.0.113.99",
    },
  },

  {
    title: "The handoff",
    dur: 9,
    hl: [1],
    focus: "orcl",
    term: {
      cmd: "sqlplus -L pentest_ro@//203.0.113.90:1521/ORCL",
      outAt: 57.4,
      out: [
        { t: "Connected to: Oracle Database 19c Enterprise Edition", c: "ok" },
        {
          t: "SQL> SELECT * FROM session_privs;  -- CREATE SESSION only",
          c: "out",
        },
      ],
    },
    feed: "Now watch the second wire: the listener <strong>hands the session to the instance</strong>. Two hops, not one — that is what TNS means.",
    pent: { ex: 2, why: "A legitimate, scoped login." },
    target: {
      st: "log",
      state: "ROUTED",
      text: "Passed the session through to ORCL.",
      log: "handoff → ORCL · dedicated server",
    },
  },

  {
    title: "Live metadata",
    dur: 8,
    hl: [0],
    focus: "orcl",
    term: {
      cmd: "sqlplus -S pentest_ro@//203.0.113.90:1521/ORCL @meta.sql",
      outAt: 64.8,
      out: [
        {
          t: "Oracle Database 19c Enterprise Edition Release 19.0.0.0.0",
          c: "out",
        },
        { t: "ORCL · CDB$ROOT · READ WRITE", c: "out" },
        { t: "ORCL on ora01.acme-corp.example · STATUS OPEN", c: "warn" },
      ],
    },
    feed: 'The <button class="term" data-term="v$view">v$ views</button> describe the running database: version, container and host. <strong>Metadata, not business rows.</strong>',
    pent: { ex: 2, why: "Three lightweight dictionary queries." },
    target: {
      st: "reply",
      state: "DESCRIBED",
      text: "Returned version, database and instance rows.",
      log: "v$version · v$database · v$instance",
    },
  },

  {
    title: "Accounts and fuses",
    dur: 9,
    hl: [1],
    focus: "fuse",
    term: {
      cmd: "sqlplus -S pentest_ro@//203.0.113.90:1521/ORCL @audit.sql",
      outAt: 72.0,
      out: [
        { t: "SCOTT LOCKED · DBSNMP EXPIRED · 4 accounts OPEN", c: "warn" },
        { t: "no UTL_FILE dirs · no JAVAVM · no CREATE JOB", c: "ok" },
      ],
    },
    feed: '<button class="term" data-term="dbausers">dba_users</button> shows <strong>status</strong>, not secrets. <button class="term" data-term="dbsnmp">DBSNMP</button> is <em>expired, not locked</em> — and all three OS doors are shut.',
    pent: { ex: 3, why: "Reading the whole dictionary is sensitive." },
    target: {
      st: "reply",
      state: "AUDITED",
      text: "Returned 6 accounts and 3 privilege checks.",
      log: "dba_users · session_privs · 6 + 3 rows",
    },
  },

  {
    title: "Pentester rule #15",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #15 — ask the desk, never open the vault.</strong> Changing a password or granting a role is a different engagement.",
    pent: { ex: 3, why: "Evidence captured. Nothing altered." },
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
    t1: 9.4,
    from: "pent",
    to: "lsnr",
    color: COL.violet,
    label: "TCP 1521 connect",
    snd: "send",
  },
  { k: "gate", t0: 8.8, snd: "gate" },
  {
    k: "packet",
    t0: 9.8,
    t1: 11.0,
    from: "lsnr",
    to: "pent",
    color: COL.cyan,
    label: "Oracle TNS listener",
    snd: "reply",
  },
  { k: "pulse", t0: 11.0, at: "lsnr", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 17.4,
    t1: 18.6,
    from: "pent",
    to: "lsnr",
    color: COL.cyan,
    label: "TNS VERSION",
    snd: "send",
  },
  {
    k: "packet",
    t0: 19.0,
    t1: 20.2,
    from: "lsnr",
    to: "pent",
    color: COL.ice,
    label: "TNSLSNR 19.0.0.0.0",
    snd: "reply",
  },
  { k: "pulse", t0: 20.2, at: "lsnr", color: COL.ice, snd: "gate" },

  {
    k: "packet",
    t0: 25.4,
    t1: 26.6,
    from: "pent",
    to: "lsnr",
    color: COL.cyan,
    label: "TNS STATUS",
    snd: "send",
  },
  {
    k: "packet",
    t0: 27.0,
    t1: 28.2,
    from: "lsnr",
    to: "pent",
    color: COL.orange,
    label: "ORACLE_HOME · paths",
    snd: "reply",
  },
  { k: "pulse", t0: 28.2, at: "home", color: COL.orange, snd: "bad" },
  {
    k: "packet",
    t0: 28.6,
    t1: 29.6,
    from: "lsnr",
    to: "sid",
    color: COL.mint,
    label: "service board",
    snd: "send",
  },
  { k: "pulse", t0: 29.6, at: "sid", color: COL.mint, snd: "gate" },
  { k: "pulse", t0: 30.6, at: "orcl", color: COL.violet, snd: "gate" },
  { k: "pulse", t0: 30.9, at: "xe", color: COL.dim, snd: "tick" },

  {
    k: "packet",
    t0: 35.4,
    t1: 36.6,
    from: "pent",
    to: "lsnr",
    color: COL.violet,
    label: "SID probes ×4",
    snd: "send",
  },
  {
    k: "packet",
    t0: 37.0,
    t1: 38.2,
    from: "lsnr",
    to: "pent",
    color: COL.mint,
    label: "ORCL found",
    snd: "reply",
  },
  { k: "ripple", t0: 38.6, at: "lsnr", color: COL.amber, snd: "drop" },
  { k: "pulse", t0: 39.0, at: "orcl", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 45.0,
    t1: 46.2,
    from: "pent",
    to: "gate",
    color: COL.violet,
    label: "auth SCOTT / tiger",
    snd: "send",
  },
  { k: "ripple", t0: 46.2, at: "gate", color: COL.amber, snd: "drop" },
  {
    k: "packet",
    t0: 46.4,
    t1: 47.4,
    from: "lsnr",
    to: "pent",
    color: COL.amber,
    label: "ORA-28000 locked",
    snd: "bad",
  },
  { k: "pulse", t0: 47.6, at: "gate", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 53.0,
    t1: 54.2,
    from: "pent",
    to: "gate",
    color: COL.cyan,
    label: "auth PENTEST_RO",
    snd: "send",
  },
  { k: "gate", t0: 54.2, snd: "gate" },
  {
    k: "packet",
    t0: 54.6,
    t1: 55.8,
    from: "lsnr",
    to: "orcl",
    color: COL.violet,
    label: "handoff → ORCL",
    snd: "send",
  },
  { k: "pulse", t0: 55.8, at: "orcl", color: COL.violet, snd: "gate" },
  {
    k: "packet",
    t0: 56.2,
    t1: 57.2,
    from: "orcl",
    to: "pent",
    color: COL.mint,
    label: "Connected · CREATE SESSION",
    snd: "reply",
  },

  {
    k: "packet",
    t0: 62.2,
    t1: 63.2,
    from: "pent",
    to: "orcl",
    color: COL.cyan,
    label: "v$ views",
    snd: "send",
  },
  {
    k: "packet",
    t0: 63.6,
    t1: 64.6,
    from: "orcl",
    to: "pent",
    color: COL.violet,
    label: "version · db · instance",
    snd: "reply",
  },
  { k: "pulse", t0: 64.6, at: "orcl", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 70.2,
    t1: 71.4,
    from: "pent",
    to: "orcl",
    color: COL.amber,
    label: "dba_users",
    snd: "send",
  },
  {
    k: "packet",
    t0: 71.8,
    t1: 72.8,
    from: "orcl",
    to: "pent",
    color: COL.orange,
    label: "6 accounts · DBSNMP EXPIRED",
    snd: "reply",
  },
  { k: "pulse", t0: 72.8, at: "orcl", color: COL.orange, snd: "bad" },
  {
    k: "packet",
    t0: 73.0,
    t1: 73.8,
    from: "pent",
    to: "orcl",
    color: COL.cyan,
    label: "privilege checks",
    snd: "send",
  },
  {
    k: "packet",
    t0: 74.0,
    t1: 74.8,
    from: "orcl",
    to: "pent",
    color: COL.mint,
    label: "3 fuses closed",
    snd: "reply",
  },
  { k: "pulse", t0: 74.8, at: "fuse", color: COL.mint, snd: "good" },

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

/* ---------- service catalogue ---------- */
const svcBody = $("svc-body");
SERVICES.forEach((s) => {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "sv-row " + s.cls;
  row.dataset.tip = "Jump to this service";
  row.innerHTML = `<span class="sv-n">${s.s}</span><span>${s.i}</span><span class="sv-s">—</span>`;
  row.addEventListener("click", () => {
    seek(Math.max(0, s.at - 2));
    audio.play("click");
  });
  svcBody.appendChild(row);
});
const svcRows = [...svcBody.children];

/* ---------- path disclosure ---------- */
const pathBody = $("path-body");
PATHS.forEach((p) => {
  const row = document.createElement("div");
  row.className = "pt-row";
  row.innerHTML = `<span class="pt-k">${p.k}</span><span class="pt-v">—</span>`;
  pathBody.appendChild(row);
});
const pathRows = [...pathBody.children];

/* ---------- SID chips ---------- */
const sidList = $("sid-list");
SIDS.forEach((s) => {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "sid " + s.cls;
  chip.dataset.tip = "Jump to this guess";
  chip.innerHTML = `<i></i><span class="sid-n">${s.n}</span><span class="sid-s">—</span>`;
  chip.addEventListener("click", () => {
    seek(Math.max(0, s.at - 2));
    audio.play("click");
  });
  sidList.appendChild(chip);
});
const sidChips = [...sidList.children];

/* ---------- metadata ---------- */
const metaBody = $("meta-body");
META.forEach((m) => {
  const row = document.createElement("div");
  row.className = "mt-row";
  row.innerHTML = `<span class="mt-k">${m.k}</span><span class="mt-v">—</span>`;
  metaBody.appendChild(row);
});
const metaRows = [...metaBody.children];

/* ---------- accounts ---------- */
const acctBody = $("acct-body");
ACCOUNTS.forEach((a) => {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "ac-row" + (a.cls ? " " + a.cls : "");
  row.dataset.tip = "Jump to this account";
  row.innerHTML = `<span class="ac-u">${a.u}</span><span class="ac-s">—</span><span>${a.note}</span>`;
  row.addEventListener("click", () => {
    seek(Math.max(0, a.at - 2));
    audio.play("click");
  });
  acctBody.appendChild(row);
});
const acctRows = [...acctBody.children];

/* ---------- capability fuses ---------- */
const fuseBody = $("fuse-body");
FUSES.forEach((f) => {
  const row = document.createElement("div");
  row.className = "fu-row";
  row.innerHTML = `<span class="fu-n">${f.n}</span><span class="fu-v">—</span><span class="fu-t">closed</span>`;
  fuseBody.appendChild(row);
});
const fuseRows = [...fuseBody.children];

const ssCards = [...document.querySelectorAll(".ss")];
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — oracle tns",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs15") || "{}");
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
    "trace.prefs15",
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
  svcCount = $("svc-count"),
  pathCount = $("path-count"),
  sidCount = $("sid-count"),
  metaCount = $("meta-count"),
  acctCount = $("acct-count"),
  fuseCount = $("fuse-count"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastSession = -1,
  lastSvc = -1,
  lastPath = -1,
  lastSid = -1,
  lastMeta = -1,
  lastAcct = -1,
  lastFuse = -1;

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

  /* listener tiles */
  let known = 0;
  ssCards.forEach((card, k) => {
    const on = T >= SESSION[k].at;
    if (on) known++;
    card.classList.toggle("found", on);
    const v = card.querySelector(".ss-v"),
      n = card.querySelector(".ss-n");
    const vt = on ? SESSION[k].v : "—";
    if (v.textContent !== vt) v.textContent = vt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? SESSION[k].n : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });
  if (known !== lastSession) {
    lastSession = known;
    sessionCount.textContent = `${known} / 4 known`;
  }

  /* services */
  let svcs = 0;
  svcRows.forEach((row, k) => {
    const on = T >= SERVICES[k].at;
    if (on) svcs++;
    row.classList.toggle("on", on);
    row.classList.toggle("now", on && T - SERVICES[k].at < 2);
    const cell = row.querySelector(".sv-s");
    const txt = on ? SERVICES[k].st : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (svcs !== lastSvc) {
    lastSvc = svcs;
    svcCount.textContent = `${svcs} / ${SERVICES.length}`;
  }

  /* paths */
  let paths = 0;
  pathRows.forEach((row, k) => {
    const on = T >= PATHS[k].at;
    if (on) paths++;
    row.classList.toggle("on", on);
    const cell = row.querySelector(".pt-v");
    const txt = on ? PATHS[k].v : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (paths !== lastPath) {
    lastPath = paths;
    pathCount.textContent = `${paths} / ${PATHS.length}`;
  }

  /* SID guesses */
  let sids = 0;
  sidChips.forEach((chip, k) => {
    const on = T >= SIDS[k].at;
    if (on) sids++;
    chip.classList.toggle("on", on);
    chip.classList.toggle("now", on && T - SIDS[k].at < 1.8);
    const cell = chip.querySelector(".sid-s");
    const txt = on ? SIDS[k].st : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (sids !== lastSid) {
    lastSid = sids;
    sidCount.textContent = `${sids} / ${SIDS.length} tried`;
  }

  /* metadata */
  let metas = 0;
  metaRows.forEach((row, k) => {
    const on = T >= META[k].at;
    if (on) metas++;
    row.classList.toggle("on", on);
    const cell = row.querySelector(".mt-v");
    const txt = on ? META[k].v : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (metas !== lastMeta) {
    lastMeta = metas;
    metaCount.textContent = `${metas} / ${META.length} rows`;
  }

  /* accounts */
  let accts = 0;
  acctRows.forEach((row, k) => {
    const on = T >= ACCOUNTS[k].at;
    if (on) accts++;
    row.classList.toggle("on", on);
    row.classList.toggle("now", on && T - ACCOUNTS[k].at < 1.8);
    const cell = row.querySelector(".ac-s");
    const txt = on ? ACCOUNTS[k].s : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (accts !== lastAcct) {
    lastAcct = accts;
    acctCount.textContent = `${accts} / ${ACCOUNTS.length} rows`;
  }

  /* fuses */
  let fuses = 0;
  fuseRows.forEach((row, k) => {
    const on = T >= FUSES[k].at;
    if (on) fuses++;
    row.classList.toggle("on", on);
    const cell = row.querySelector(".fu-v");
    const txt = on ? FUSES[k].v : "—";
    if (cell.textContent !== txt) cell.textContent = txt;
  });
  if (fuses !== lastFuse) {
    lastFuse = fuses;
    fuseCount.textContent = `${fuses} / ${FUSES.length} read`;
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

/* ---------- copy metadata as evidence ---------- */
$("meta-copy").addEventListener("click", async () => {
  const seenMeta = META.filter((m) => state.T >= m.at);
  const seenSvc = SERVICES.filter((s) => state.T >= s.at);
  const seenPath = PATHS.filter((p) => state.T >= p.at);
  if (!seenMeta.length && !seenSvc.length) {
    toast("Nothing discovered yet — press play to begin.");
    return;
  }
  const lines = [
    "-- Oracle TNS footprint · 203.0.113.90 (simulated, authorized test)",
  ];
  if (seenSvc.length) {
    lines.push("SERVICES");
    seenSvc.forEach((s) =>
      lines.push(`  ${s.s}  instance=${s.i}  handler=${s.st}`),
    );
  }
  if (seenPath.length) {
    lines.push("PATHS");
    seenPath.forEach((p) => lines.push(`  ${p.k} = ${p.v}`));
  }
  if (seenMeta.length) {
    lines.push("METADATA");
    seenMeta.forEach((m) => lines.push(`  ${m.k} = ${m.v}`));
  }
  lines.push(
    "-- Read-only probes. No password changed, no role granted, no job run.",
  );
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
            ? "Checkpoint cleared — ask the desk, not the vault. ✔"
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
  stage = await createStage($("viewport"), $("stage-labels"), EVENTS, {
    reducedMotion: REDUCED,
    lsnrAt: LSNR_AT,
    homeAt: HOME_AT,
    sidAt: SID_AT,
    orclAt: ORCL_AT,
    xeAt: XE_AT,
    gateAt: GATE_AT,
    sessionAt: SESSION_AT,
    routeAt: ROUTE_AT,
    fuseAt: FUSE_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · TNS LISTENER"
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
