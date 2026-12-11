/* Lesson 14 · MSSQL — Microsoft SQL Server. Map the instance, never operate it.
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
import { createStage } from "../core/stage-mssql.js";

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

const PORTS_AT = 10.9;
const BROWSER_AT = 19.2;
const NTLM_AT = 28.6;
const GATE_AT = 35.4;
const SESSION_AT = 42.6;
const ENC_WINDOW = [41.4, 44.2];
const DBS_AT = 55.4;
const LINKED_AT = 72.8;
const SWITCHES_AT = 74.8;

const INSTANCES = [
  {
    at: 19.4,
    state: "open",
    port: "1433/tcp",
    note: "Default instance. Addressed as 203.0.113.80 with no instance name.",
  },
  {
    at: 19.7,
    state: "open",
    port: "49152/tcp",
    note: "Named instance on a dynamic port. Only UDP 1434 reveals this number.",
  },
  {
    at: 20.0,
    state: "reserved",
    port: "1434/tcp",
    note: "Dedicated Admin Connection. Recorded as an admin path, never opened.",
  },
];

const SESSION = [
  {
    at: 29.0,
    v: "SQL Server 2019 · 15.0.2000",
    n: "Disclosed in the TDS pre-login exchange, before authentication.",
  },
  {
    at: 29.3,
    v: "Mixed Mode",
    n: "Accepts Windows accounts and SQL logins. Wider attack surface.",
  },
  {
    at: 44.4,
    v: "login packet only",
    n: "Force Encryption is OFF. Queries and results cross in cleartext.",
  },
  {
    at: 44.7,
    v: "pentest_ro · public",
    n: "Client-issued read-only login. IS_SRVROLEMEMBER(sysadmin) = 0.",
  },
];

/* five databases, four tables in the application one */
const DATABASES = [
  { id: "master", kind: "system", color: COL.dim, at: 55.4, tables: [] },
  { id: "model", kind: "system", color: COL.dim, at: 55.6, tables: [] },
  { id: "msdb", kind: "system", color: COL.dim, at: 55.8, tables: [] },
  { id: "tempdb", kind: "system", color: COL.dim, at: 56.0, tables: [] },
  {
    id: "ACME_Sales",
    kind: "app",
    color: COL.violet,
    at: 56.2,
    tables: [
      { n: "dbo.Customers", rows: 24810, at: 56.8 },
      { n: "dbo.Orders", rows: 98220, at: 57.0 },
      { n: "dbo.Payments", rows: 91004, at: 57.2 },
      { n: "dbo.AuditLog", rows: 412300, at: 57.4 },
    ],
  },
];
const ALL_TABLES = DATABASES.flatMap((d) =>
  d.tables.map((t) => ({ ...t, db: d.id })),
);

const PRINCIPALS = [
  { n: "sa", t: "SQL login", r: "sysadmin", cls: "power", at: 64.0 },
  {
    n: "ACME\\sqladmins",
    t: "Windows group",
    r: "sysadmin",
    cls: "power",
    at: 64.3,
  },
  { n: "ACME\\svc_app", t: "Windows login", r: "public", cls: "", at: 64.6 },
  { n: "pentest_ro", t: "SQL login", r: "public", cls: "safe", at: 64.9 },
];

const SWITCHES = [
  { n: "xp_cmdshell", v: "0", at: 75.0 },
  { n: "Ole Automation Procedures", v: "0", at: 75.2 },
  { n: "clr enabled", v: "0", at: 75.4 },
];

const LINKED = {
  at: LINKED_AT,
  name: "SQL02\\ACME_BI",
  meta: "RPC OUT enabled · login mapped to ACME\\svc_app · target outside this scope",
};

const REPORTS = [
  {
    at: 29.6,
    text: `F-01 · MEDIUM · Unauthenticated disclosure via SQL Browser and NTLM challenge
Asset: 203.0.113.80 (SQL01) — TCP 1433, UDP 1434 (Acme Corp, authorized test)
Evidence: UDP 1434 Browser query returned instance ACME_BI on TCP 49152 alongside the default
          instance on 1433. nmap ms-sql-ntlm-info returned Target_Name: ACME,
          NetBIOS_Computer_Name: SQL01, DNS_Domain_Name: acme-corp.example,
          Product_Version: 10.0.17763. TDS pre-login disclosed SQL Server 2019 (15.0.2000).
Impact: an unauthenticated attacker enumerates every instance on the host, the Active Directory
        domain, the hostname and the Windows build — a complete targeting package.
Remediation: restrict TCP 1433 and UDP 1434 to management networks, stop the Browser service
             where instances use static ports, and prefer Windows-only authentication.
Note: no credential was submitted during these probes.`,
  },
  {
    at: 44.7,
    text: `F-02 · HIGH · Force Encryption disabled — TDS session travels in cleartext
Asset: 203.0.113.80:1433 (Acme Corp, authorized test)
Evidence: TDS pre-login reported ENCRYPT_OFF. Only the login packet was protected; the subsequent
          query text and result sets were observed unencrypted on the same connection.
Impact: anyone on the network path can read query text and returned business data. SQL-auth
        password obfuscation used in the login packet is reversible and is not encryption.
Remediation: enable Force Encryption in SQL Server Configuration Manager with a trusted
             certificate, and require encryption on clients (sqlcmd -N, or Encrypt=yes in the
             connection string). Disable SQL Authentication where Windows auth suffices.
Positive controls confirmed: sa empty password refused, xp_cmdshell / Ole Automation / clr all 0,
             pentest_ro holds only the public role.
Note: no customer row was selected and no hash was captured.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.80 · metadata only, no procedure execution",
      outAt: 3.4,
      out: [
        {
          t: "# no xp_cmdshell · no linked-server hop · no hash capture",
          c: "dim",
        },
      ],
    },
    feed: '<button class="term" data-term="mssql">MSSQL</button> — <strong>Microsoft SQL Server</strong>. One host can run several instances. We ask which, then read only the shape.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Two instances listening. No session authenticated.",
      log: "—",
    },
  },

  {
    title: "Two transports, one host",
    dur: 9,
    hl: [0],
    focus: "sql",
    term: {
      cmd: "nmap -sS -sU -p T:1433,U:1434 203.0.113.80",
      outAt: 13.4,
      out: [
        { t: "1433/tcp open  ms-sql-s", c: "ok" },
        { t: "1434/udp open  ms-sql-m", c: "ok" },
      ],
    },
    feed: "<code>T:</code> and <code>U:</code> let nmap mix transports in one pass. TCP 1433 is the database; UDP 1434 is the <strong>Browser</strong> that names the rest.",
    pent: { ex: 3, why: "A mixed TCP/UDP scan is an obvious signature." },
    target: {
      st: "reply",
      state: "FOUND",
      text: "Answered on both transports.",
      log: "syn 1433 + udp 1434 · src 203.0.113.99",
    },
  },

  {
    title: "Ask the Browser",
    dur: 8,
    hl: [2],
    focus: "browser",
    term: {
      cmd: "sqlcmd -L",
      outAt: 19.4,
      out: [
        { t: "Servers:", c: "dim" },
        { t: "  SQL01                 [default, 1433]", c: "out" },
        { t: "  SQL01\\ACME_BI        [named, 49152]", c: "warn" },
      ],
    },
    feed: "One UDP question returns <strong>every instance</strong> and its port. A named instance has no fixed number — miss this and you miss half the host.",
    pent: { ex: 2, why: "A single Browser query. Ordinary client behaviour." },
    target: {
      st: "reply",
      state: "NAMED",
      text: "Listed both instances and their ports.",
      log: "CLNT_UCAST_INST · 2 instances",
    },
  },

  {
    title: "The challenge talks",
    dur: 8,
    hl: [1],
    focus: "ntlm",
    term: {
      cmd: "nmap -p1433 --script ms-sql-ntlm-info 203.0.113.80",
      outAt: 29.0,
      out: [
        { t: "| Target_Name: ACME", c: "warn" },
        {
          t: "| NetBIOS_Computer_Name: SQL01   DNS_Domain_Name: acme-corp.example",
          c: "warn",
        },
        { t: "|_Product_Version: 10.0.17763", c: "out" },
      ],
    },
    feed: 'Ask to authenticate with <button class="term" data-term="ntlm">NTLM</button> and the challenge itself names the <strong>domain, host and Windows build</strong>.',
    pent: { ex: 3, why: "An auth negotiate is logged as an attempt." },
    target: {
      st: "log",
      state: "DISCLOSED",
      text: "Leaked domain and host in its challenge.",
      log: "TDS pre-login + NTLM · src 203.0.113.99",
    },
  },

  {
    title: "Is sa wide open?",
    dur: 8,
    hl: [0],
    focus: "gate",
    term: {
      cmd: "nmap -p1433 --script ms-sql-empty-password 203.0.113.80",
      outAt: 37.8,
      out: [
        {
          t: "|_ms-sql-empty-password: sa: LOGIN FAILED — empty password disabled",
          c: "ok",
        },
      ],
    },
    feed: '<button class="term" data-term="sa">sa</button> with no password would be game over. It is <strong>refused</strong> — record that as a control that works.',
    pent: { ex: 4, why: "A failed superuser login is the loudest event here." },
    target: {
      st: "drop",
      state: "REFUSED",
      text: "Rejected sa with an empty password.",
      log: "login sa/empty · failed · src 203.0.113.99",
    },
  },

  {
    title: "A scoped session",
    dur: 9,
    hl: [0],
    focus: "gate",
    term: {
      cmd: "sqlcmd -S 203.0.113.80 -U pentest_ro",
      outAt: 44.4,
      out: [
        {
          t: "Encryption: login packet only — Force Encryption is OFF",
          c: "warn",
        },
        {
          t: "1> connected as pentest_ro · IS_SRVROLEMEMBER(sysadmin) = 0",
          c: "ok",
        },
      ],
    },
    feed: 'Watch the wire: it turns green for the <button class="term" data-term="loginpacket">login packet</button>, then <strong>falls back to cleartext</strong>. That is the default.',
    pent: { ex: 2, why: "A legitimate, scoped login." },
    target: {
      st: "log",
      state: "SESSION",
      text: "Admitted the read-only login.",
      log: "login pentest_ro · public role · src 203.0.113.99",
    },
  },

  {
    title: "Databases, then shapes",
    dur: 10,
    hl: [4],
    focus: "dbs",
    term: {
      cmd: 'sqlcmd -S 203.0.113.80 -U pentest_ro -Q "SELECT name FROM sys.databases; SELECT name FROM ACME_Sales.sys.tables"',
      outAt: 55.6,
      out: [
        { t: "master", c: "out" },
        { t: "model", c: "out" },
        { t: "msdb", c: "out" },
        { t: "tempdb", c: "out" },
        { t: "ACME_Sales", c: "key" },
        {
          t: "ACME_Sales: 4 tables — counts only, no rows selected",
          c: "warn",
        },
      ],
    },
    feed: 'Four system databases, one application. <button class="term" data-term="systables">sys.tables</button> gives names; counts come from <strong>estimates</strong>, never from reading rows.',
    pent: { ex: 2, why: "Two metadata queries." },
    target: {
      st: "reply",
      state: "DESCRIBED",
      text: "Returned 5 databases and 4 table names.",
      log: "sys.databases + sys.tables · metadata only",
    },
  },

  {
    title: "Who holds the power?",
    dur: 8,
    hl: [0],
    focus: "dbs",
    term: {
      cmd: 'sqlcmd -S 203.0.113.80 -U pentest_ro -Q "SELECT name,type_desc FROM sys.server_principals"',
      outAt: 64.0,
      out: [
        { t: "sa                SQL_LOGIN      → sysadmin", c: "warn" },
        { t: "ACME\\sqladmins    WINDOWS_GROUP  → sysadmin", c: "warn" },
        { t: "pentest_ro        SQL_LOGIN      → public", c: "ok" },
      ],
    },
    feed: '<button class="term" data-term="sysprincipals">sys.server_principals</button> shows who can log in. Two <button class="term" data-term="sysadmin">sysadmin</button> holders; our account sits in <button class="term" data-term="publicrole">public</button>.',
    pent: { ex: 3, why: "Reading the login catalogue is sensitive." },
    target: {
      st: "reply",
      state: "LISTED",
      text: "Returned 4 server principals.",
      log: "sys.server_principals · 4 rows",
    },
  },

  {
    title: "The lateral map",
    dur: 10,
    hl: [0],
    focus: "linked",
    term: {
      cmd: 'sqlcmd -S 203.0.113.80 -U pentest_ro -Q "EXEC sp_linkedservers; SELECT name,value_in_use FROM sys.configurations"',
      outAt: 75.0,
      out: [
        {
          t: "SQL02\\ACME_BI   RPC OUT enabled   → outside scope, not traversed",
          c: "warn",
        },
        {
          t: "xp_cmdshell = 0 · Ole Automation = 0 · clr enabled = 0",
          c: "ok",
        },
      ],
    },
    feed: 'A <button class="term" data-term="linkedserver">linked server</button> is a saved hop to another host. All three <strong>danger switches are off</strong>. We read them and stop.',
    pent: { ex: 2, why: "Read-only catalogue queries." },
    target: {
      st: "reply",
      state: "MAPPED",
      text: "Named one linked server; all switches off.",
      log: "sp_linkedservers + sys.configurations",
    },
  },

  {
    title: "Pentester rule #14",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #14 — map the instance, never operate it.</strong> Enabling a procedure or hopping a linked server is a different engagement.",
    pent: { ex: 2, why: "Evidence captured. Nothing executed." },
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
    t1: 9.8,
    from: "pent",
    to: "sql",
    color: COL.violet,
    label: "TCP 1433 SYN",
    snd: "send",
  },
  { k: "gate", t0: 9.2, snd: "gate" },
  {
    k: "packet",
    t0: 9.9,
    t1: 10.9,
    from: "sql",
    to: "pent",
    color: COL.mint,
    label: "1433 open",
    snd: "reply",
  },
  {
    k: "packet",
    t0: 11.0,
    t1: 12.0,
    from: "pent",
    to: "browser",
    color: COL.cyan,
    label: "UDP 1434 probe",
    snd: "send",
  },
  {
    k: "packet",
    t0: 12.2,
    t1: 13.2,
    from: "browser",
    to: "pent",
    color: COL.mint,
    label: "1434 open",
    snd: "reply",
  },
  { k: "pulse", t0: 13.2, at: "browser", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 16.4,
    t1: 17.6,
    from: "pent",
    to: "browser",
    color: COL.cyan,
    label: "CLNT_UCAST_INST",
    snd: "send",
  },
  {
    k: "packet",
    t0: 18.0,
    t1: 19.2,
    from: "browser",
    to: "pent",
    color: COL.amber,
    label: "2 instances · 49152",
    snd: "reply",
  },
  { k: "pulse", t0: 19.2, at: "browser", color: COL.amber, snd: "gate" },

  {
    k: "packet",
    t0: 26.0,
    t1: 27.2,
    from: "pent",
    to: "sql",
    color: COL.violet,
    label: "TDS pre-login",
    snd: "send",
  },
  {
    k: "packet",
    t0: 27.6,
    t1: 28.6,
    from: "sql",
    to: "pent",
    color: COL.orange,
    label: "NTLM: ACME · SQL01",
    snd: "reply",
  },
  { k: "pulse", t0: 28.6, at: "ntlm", color: COL.orange, snd: "bad" },

  {
    k: "packet",
    t0: 34.2,
    t1: 35.4,
    from: "pent",
    to: "gate",
    color: COL.violet,
    label: "login sa / (empty)",
    snd: "send",
  },
  { k: "ripple", t0: 35.4, at: "gate", color: COL.amber, snd: "drop" },
  {
    k: "packet",
    t0: 35.6,
    t1: 36.6,
    from: "sql",
    to: "pent",
    color: COL.amber,
    label: "Login failed",
    snd: "bad",
  },
  { k: "pulse", t0: 36.8, at: "gate", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 41.4,
    t1: 42.6,
    from: "pent",
    to: "gate",
    color: COL.mint,
    label: "login packet (encrypted)",
    snd: "send",
  },
  { k: "gate", t0: 42.6, snd: "gate" },
  {
    k: "packet",
    t0: 43.0,
    t1: 44.2,
    from: "sql",
    to: "pent",
    color: COL.mint,
    label: "Login OK · public role",
    snd: "reply",
  },
  { k: "pulse", t0: 44.2, at: "gate", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 53.0,
    t1: 54.2,
    from: "pent",
    to: "dbs",
    color: COL.cyan,
    label: "sys.databases",
    snd: "send",
  },
  {
    k: "packet",
    t0: 54.6,
    t1: 55.4,
    from: "dbs",
    to: "pent",
    color: COL.violet,
    label: "5 databases",
    snd: "reply",
  },
  { k: "pulse", t0: 55.4, at: "dbs", color: COL.violet, snd: "gate" },
  {
    k: "packet",
    t0: 55.8,
    t1: 56.6,
    from: "pent",
    to: "dbs",
    color: COL.cyan,
    label: "sys.tables",
    snd: "send",
  },
  {
    k: "packet",
    t0: 56.8,
    t1: 57.6,
    from: "dbs",
    to: "pent",
    color: COL.violet,
    label: "4 tables · counts",
    snd: "reply",
  },

  {
    k: "packet",
    t0: 60.4,
    t1: 61.4,
    from: "pent",
    to: "dbs",
    color: COL.amber,
    label: "sys.server_principals",
    snd: "send",
  },
  {
    k: "packet",
    t0: 61.8,
    t1: 62.8,
    from: "dbs",
    to: "pent",
    color: COL.orange,
    label: "4 principals · 2 sysadmin",
    snd: "reply",
  },
  { k: "pulse", t0: 63.8, at: "dbs", color: COL.orange, snd: "bad" },

  {
    k: "packet",
    t0: 70.2,
    t1: 71.4,
    from: "pent",
    to: "sql",
    color: COL.cyan,
    label: "sp_linkedservers",
    snd: "send",
  },
  {
    k: "packet",
    t0: 71.8,
    t1: 72.8,
    from: "sql",
    to: "pent",
    color: COL.ice,
    label: "SQL02\\ACME_BI",
    snd: "reply",
  },
  { k: "pulse", t0: 72.8, at: "linked", color: COL.ice, snd: "gate" },
  {
    k: "packet",
    t0: 73.0,
    t1: 73.8,
    from: "pent",
    to: "sql",
    color: COL.cyan,
    label: "sys.configurations",
    snd: "send",
  },
  {
    k: "packet",
    t0: 74.0,
    t1: 74.8,
    from: "sql",
    to: "pent",
    color: COL.mint,
    label: "3 switches OFF",
    snd: "reply",
  },
  { k: "pulse", t0: 74.8, at: "switches", color: COL.mint, snd: "good" },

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
const nf = (n) => (typeof n === "number" ? n.toLocaleString("en-US") : n);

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

/* ---------- collapsible database browser ---------- */
const browserBody = $("browser-body");
const userToggled = new Set();
const dbEls = DATABASES.map((d) => {
  const color = "#" + (d.color ?? COL.dim).toString(16).padStart(6, "0");
  const sec = document.createElement("section");
  sec.className = "db";
  sec.style.setProperty("--dc", color);
  sec.innerHTML = `
    <button type="button" class="db-head" aria-expanded="false">
      <svg class="icon db-chev"><use href="#i-chev-r"/></svg>
      <span class="db-name">••••••••</span>
      <span class="db-kind">—</span>
      <span class="db-count">—</span>
    </button>
    <div class="db-body"><div class="db-inner"></div></div>`;
  const inner = sec.querySelector(".db-inner");
  const rows = d.tables.map((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tb-row";
    btn.dataset.search = (d.id + " " + t.n).toLowerCase();
    btn.dataset.tip = "Jump to this table";
    btn.innerHTML =
      `<span class="tb-n">${t.n}</span><span class="tb-c">—</span>` +
      `<span class="tb-tag">≈ rows</span>`;
    btn.addEventListener("click", () => {
      seek(Math.max(0, t.at - 2));
      audio.play("click");
    });
    inner.appendChild(btn);
    return btn;
  });
  if (!d.tables.length) {
    const note = document.createElement("p");
    note.className = "db-note";
    note.textContent =
      "System database — structure noted, contents not enumerated.";
    inner.appendChild(note);
  }
  const head = sec.querySelector(".db-head");
  head.addEventListener("click", () => {
    userToggled.add(d.id);
    const open = !sec.classList.contains("open");
    sec.classList.toggle("open", open);
    head.setAttribute("aria-expanded", String(open));
    audio.play("click");
  });
  browserBody.appendChild(sec);
  return {
    id: d.id,
    sec,
    head,
    rows,
    meta: d,
    name: sec.querySelector(".db-name"),
    kind: sec.querySelector(".db-kind"),
    count: sec.querySelector(".db-count"),
  };
});
const browserEmpty = document.createElement("p");
browserEmpty.className = "b-empty";
browserEmpty.textContent =
  "No databases listed yet — press play to open the session.";
browserBody.appendChild(browserEmpty);

/* ---------- principals ---------- */
const princBody = $("princ-body");
PRINCIPALS.forEach((p) => {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "pr-row" + (p.cls ? " " + p.cls : "");
  row.dataset.tip = "Jump to this login";
  row.innerHTML = `<span class="pr-n">${p.n}</span><span class="pr-t">${p.t}</span><span class="pr-r">${p.r}</span>`;
  row.addEventListener("click", () => {
    seek(Math.max(0, p.at - 2));
    audio.play("click");
  });
  princBody.appendChild(row);
});
const princRows = [...princBody.children];

/* ---------- danger switches ---------- */
const swBody = $("sw-body");
SWITCHES.forEach((s) => {
  const row = document.createElement("div");
  row.className = "sw-row";
  row.innerHTML = `<span class="sw-n">${s.n}</span><span class="sw-v">—</span><span class="sw-tag">off</span>`;
  swBody.appendChild(row);
});
const swRows = [...swBody.children];

/* ---------- filter ---------- */
let browserQuery = "";
function filterBrowser() {
  let any = false;
  dbEls.forEach((d) => {
    if (!d.meta.tables.length) {
      const ok = !browserQuery || d.id.toLowerCase().includes(browserQuery);
      d.sec.hidden = !ok;
      if (ok) any = true;
      return;
    }
    let hits = 0;
    d.rows.forEach((row) => {
      const ok = !browserQuery || row.dataset.search.includes(browserQuery);
      row.hidden = !ok;
      if (ok) hits++;
    });
    d.sec.hidden = browserQuery ? hits === 0 : false;
    if (hits) any = true;
    if (browserQuery && hits) {
      d.sec.classList.add("open");
      d.head.setAttribute("aria-expanded", "true");
    }
  });
  browserEmpty.hidden = any || !browserQuery;
  if (browserQuery)
    browserEmpty.textContent = "No database or table matches this filter.";
}
$("browser-search").addEventListener("input", (e) => {
  browserQuery = e.target.value.trim().toLowerCase();
  filterBrowser();
});

const instCards = [...document.querySelectorAll(".inst")];
const ssCards = [...document.querySelectorAll(".ss")];
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — mssql",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs14") || "{}");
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
    "trace.prefs14",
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
  instCount = $("inst-count"),
  tableCount = $("table-count"),
  princCount = $("princ-count"),
  swCount = $("sw-count"),
  linkedCard = $("linked"),
  linkedName = linkedCard.querySelector(".lk-name"),
  linkedMeta = $("linked-meta"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastInst = -1,
  lastTables = -1,
  lastPrinc = -1,
  lastSw = -1,
  lastLinked = null;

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

  /* instance board */
  let insts = 0;
  instCards.forEach((card, k) => {
    const on = T >= INSTANCES[k].at;
    if (on) insts++;
    card.classList.toggle("found", on);
    const st = card.querySelector(".in-state"),
      pt = card.querySelector(".in-port"),
      n = card.querySelector(".in-note");
    const stTxt = on ? INSTANCES[k].state : "—";
    if (st.textContent !== stTxt) st.textContent = stTxt;
    const ptTxt = on ? INSTANCES[k].port : "—";
    if (pt.textContent !== ptTxt) pt.textContent = ptTxt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? INSTANCES[k].note : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });
  if (insts !== lastInst) {
    lastInst = insts;
    instCount.textContent = `${insts} / 3 known`;
  }

  /* session tiles */
  ssCards.forEach((card, k) => {
    const on = T >= SESSION[k].at;
    card.classList.toggle("found", on);
    const v = card.querySelector(".ss-v"),
      n = card.querySelector(".ss-n");
    const vt = on ? SESSION[k].v : "—";
    if (v.textContent !== vt) v.textContent = vt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? SESSION[k].n : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });

  /* database browser */
  let tables = 0;
  dbEls.forEach((d) => {
    const found = T >= d.meta.at;
    d.sec.classList.toggle("found", found);
    const nameTxt = found ? d.id : "••••••••";
    if (d.name.textContent !== nameTxt) d.name.textContent = nameTxt;
    const kindTxt = found ? d.meta.kind : "—";
    if (d.kind.textContent !== kindTxt) d.kind.textContent = kindTxt;
    d.kind.className = "db-kind" + (found ? " " + d.meta.kind : "");

    if (
      found &&
      !userToggled.has(d.id) &&
      !browserQuery &&
      d.meta.tables.length
    ) {
      d.sec.classList.add("open");
      d.head.setAttribute("aria-expanded", "true");
    }
    if (!found && !userToggled.has(d.id) && !browserQuery) {
      d.sec.classList.remove("open");
      d.head.setAttribute("aria-expanded", "false");
    }

    let n = 0;
    d.meta.tables.forEach((t, k) => {
      const on = T >= t.at;
      if (on) {
        n++;
        tables++;
      }
      const row = d.rows[k];
      row.classList.toggle("on", on);
      row.classList.toggle("now", on && T - t.at < 1.8);
      const cell = row.querySelector(".tb-c");
      const txt = on ? "≈ " + nf(t.rows) : "—";
      if (cell.textContent !== txt) cell.textContent = txt;
    });
    const ct = !found
      ? "—"
      : d.meta.tables.length
        ? `${n} / ${d.meta.tables.length}`
        : "system";
    if (d.count.textContent !== ct) d.count.textContent = ct;
  });
  browserEmpty.hidden = tables > 0 || !!browserQuery || T >= DBS_AT;
  if (!browserQuery)
    browserEmpty.textContent =
      "No databases listed yet — press play to open the session.";
  if (tables !== lastTables) {
    lastTables = tables;
    tableCount.textContent = `${tables} / ${ALL_TABLES.length} tables`;
  }

  /* principals */
  let princs = 0;
  princRows.forEach((row, k) => {
    const on = T >= PRINCIPALS[k].at;
    if (on) princs++;
    row.classList.toggle("on", on);
    row.classList.toggle("now", on && T - PRINCIPALS[k].at < 1.8);
  });
  if (princs !== lastPrinc) {
    lastPrinc = princs;
    princCount.textContent = `${princs} / ${PRINCIPALS.length} rows`;
  }

  /* linked server */
  const linkOn = T >= LINKED.at;
  if (linkOn !== lastLinked) {
    lastLinked = linkOn;
    linkedCard.classList.toggle("found", linkOn);
    linkedName.textContent = linkOn ? LINKED.name : "—";
    linkedMeta.textContent = linkOn ? LINKED.meta : "Not enumerated yet.";
  }

  /* danger switches */
  let sws = 0;
  swRows.forEach((row, k) => {
    const on = T >= SWITCHES[k].at;
    if (on) sws++;
    row.classList.toggle("on", on);
    const v = row.querySelector(".sw-v");
    const txt = on ? SWITCHES[k].v : "—";
    if (v.textContent !== txt) v.textContent = txt;
  });
  if (sws !== lastSw) {
    lastSw = sws;
    swCount.textContent = `${sws} / ${SWITCHES.length} read`;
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

/* ---------- copy the schema map ---------- */
$("browser-copy").addEventListener("click", async () => {
  const seen = DATABASES.filter((d) => state.T >= d.at);
  if (!seen.length) {
    toast("No databases listed yet — press play to open the session.");
    return;
  }
  const lines = [
    "-- Schema map · SQL01 (203.0.113.80) — simulated, authorized test",
  ];
  seen.forEach((d) => {
    lines.push(`DATABASE ${d.id}  [${d.meta.kind}]`);
    d.tables.forEach((t) => {
      if (state.T >= t.at)
        lines.push(`  ${d.id}.${t.n}  ≈ ${t.rows} rows (estimate)`);
    });
    if (!d.tables.length)
      lines.push("  -- system database, contents not enumerated");
  });
  lines.push(
    "-- Metadata only. No SELECT * run, no rows read, no hashes captured.",
  );
  try {
    await navigator.clipboard.writeText(lines.join("\n") + "\n");
    toast(
      `${seen.length} database${seen.length === 1 ? "" : "s"} copied as a map.`,
    );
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
            ? "Checkpoint cleared — map it, never operate it. ✔"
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
    portsAt: PORTS_AT,
    browserAt: BROWSER_AT,
    ntlmAt: NTLM_AT,
    gateAt: GATE_AT,
    sessionAt: SESSION_AT,
    encWindow: ENC_WINDOW,
    dbsAt: DBS_AT,
    linkedAt: LINKED_AT,
    switchesAt: SWITCHES_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · SQL INSTANCE"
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
filterBrowser();
syncDom(0, true);
paintPlay();
initReveal();
