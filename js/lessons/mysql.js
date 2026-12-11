/* Lesson 13 · MySQL — read the shape, never the rows.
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
  dim: 0x6b87a6,
};

const GREET_AT = 11.2;
const AUTH_AT = 19.8;
const SESSION_AT = 30.2;
const SCHEMAS_AT = 38.8;
const TABLES_AT = 49.8;
const FUSES_AT = 66.6;
const FS_AT = 69.5;

const SESSION = [
  {
    at: 11.4,
    v: "MySQL 8.0.32",
    n: "Announced in the greeting packet, before authentication.",
  },
  {
    at: 21.6,
    v: "caching_sha2_password",
    n: "MySQL 8 default. Empty root password refused.",
  },
  {
    at: 30.4,
    v: "TLSv1.3 · REQUIRED",
    n: "We refused to continue on an unencrypted connection.",
  },
  {
    at: 30.7,
    v: "pentest_ro · SELECT only",
    n: "Client-issued test account. No FILE, no SUPER, no writes.",
  },
];

/* five schemas, nine tables — metadata only */
const SCHEMAS = [
  {
    id: "information_schema",
    kind: "system",
    color: COL.cyan,
    at: 39.0,
    tables: [
      { n: "tables", rows: "meta", at: 50.0 },
      { n: "columns", rows: "meta", at: 50.2 },
      { n: "schemata", rows: "meta", at: 50.4 },
    ],
  },
  {
    id: "mysql",
    kind: "system",
    color: COL.amber,
    at: 39.2,
    tables: [
      { n: "user", rows: 3, at: 50.6, leak: true },
      { n: "db", rows: 2, at: 50.8 },
    ],
  },
  {
    id: "performance_schema",
    kind: "system",
    color: COL.dim,
    at: 39.4,
    tables: [],
  },
  { id: "sys", kind: "system", color: COL.dim, at: 39.6, tables: [] },
  {
    id: "acme_crm",
    kind: "app",
    color: COL.violet,
    at: 39.8,
    tables: [
      { n: "customers", rows: 18420, at: 50.0 },
      { n: "orders", rows: 52310, at: 50.2 },
      { n: "invoices", rows: 47102, at: 50.4 },
      { n: "staff", rows: 64, at: 50.6 },
    ],
  },
];
const ALL_TABLES = SCHEMAS.flatMap((s) =>
  s.tables.map((t) => ({ ...t, schema: s.id })),
);

const COLUMNS = [
  { n: "id", t: "int unsigned", k: "PRI", at: 50.0 },
  { n: "email", t: "varchar(255)", k: "UNI", at: 50.15 },
  { n: "full_name", t: "varchar(120)", k: "", at: 50.3 },
  { n: "created_at", t: "datetime", k: "MUL", at: 50.45 },
  { n: "country_code", t: "char(2)", k: "", at: 50.6 },
  { n: "marketing_opt_in", t: "tinyint(1)", k: "", at: 50.75 },
];

const FUSES = [
  {
    at: 66.8,
    verdict: "safe",
    val: "/var/lib/mysql-files/",
    note: "Restricted to one directory. LOAD_FILE and INTO OUTFILE cannot roam the filesystem.",
  },
  {
    at: 67.1,
    verdict: "safe",
    val: "OFF",
    note: "The client will not upload local files on request. The rogue-server path is closed.",
  },
  {
    at: 67.4,
    verdict: "safe",
    val: "not granted to pentest_ro",
    note: "No server-side file read or write for this account. The file door stays shut.",
  },
];

const ACCOUNTS = [
  { u: "root", h: "localhost", p: "caching_sha2_password", at: 57.0 },
  { u: "pentest_ro", h: "203.0.113.99", p: "caching_sha2_password", at: 57.3 },
  {
    u: "app",
    h: "10.20.0.%",
    p: "mysql_native_password",
    at: 57.6,
    leak: true,
    legacy: true,
  },
];

const REPORTS = [
  {
    at: 57.6,
    text: `F-01 · HIGH · Test account can read the mysql system schema
Asset: 203.0.113.70:3306 (Acme Corp, authorized test)
Evidence: SELECT user,host,plugin FROM mysql.user succeeded as pentest_ro@203.0.113.99.
          The same SELECT grant on mysql.* would expose authentication_string password hashes
          for root, pentest_ro and app.
Impact: any holder of this "read-only" account can extract every database credential hash and
        attempt offline cracking, leading to full database compromise.
Remediation: REVOKE SELECT ON mysql.* FROM 'pentest_ro'@'203.0.113.99'; grant SELECT only on the
             application schema; re-issue test credentials with least privilege.
Note: authentication_string was deliberately NOT selected. Capability observed, not exercised.`,
  },
  {
    at: 67.4,
    text: `F-02 · MEDIUM · Legacy auth plugin, internal host pattern and version disclosure
Asset: 203.0.113.70:3306 (Acme Corp, authorized test)
Evidence: mysql.user shows app@10.20.0.% using mysql_native_password (SHA-1, legacy).
          Handshake greeting exposes MySQL 8.0.32; datadir returns /var/lib/mysql/.
Impact: the weaker plugin is more exposed to offline cracking, the host wildcard reveals internal
        addressing, and the exact build narrows exploit research.
Remediation: migrate app to caching_sha2_password, narrow the host wildcard to specific addresses,
             and restrict 3306 to management networks so the greeting is not publicly readable.
Positive controls confirmed: secure_file_priv=/var/lib/mysql-files/, local_infile=OFF,
             no FILE privilege for the test account, empty root password refused.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.70:3306 · metadata only, no row reads",
      outAt: 3.4,
      out: [
        {
          t: "# no SELECT * · no hashes · no LOAD_FILE · no OUTFILE",
          c: "dim",
        },
      ],
    },
    feed: '<button class="term" data-term="mysql">MySQL</button> answers questions in <button class="term" data-term="sql">SQL</button> — <strong>Structured Query Language</strong>. We ask about structure, never about people.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Listening on 3306. No session authenticated.",
      log: "—",
    },
  },

  {
    title: "It greets before you ask",
    dur: 9,
    hl: [1],
    focus: "greet",
    term: {
      cmd: "nmap -sV -p3306 203.0.113.70",
      outAt: 11.4,
      out: [
        { t: "3306/tcp open  mysql", c: "ok" },
        {
          t: "| fingerprint: MySQL 8.0.32 · protocol 10 · salt 6a4f…",
          c: "warn",
        },
        { t: "|_ssl-cert: CN = db01.acme-corp.example", c: "out" },
      ],
    },
    feed: 'The <button class="term" data-term="handshake">handshake greeting</button> arrives first: version, protocol and a random <button class="term" data-term="salt">salt</button>. <strong>No login required.</strong>',
    pent: { ex: 3, why: "A version scan is a clear signature." },
    target: {
      st: "reply",
      state: "GREETED",
      text: "Sent version and salt, then waited.",
      log: "connect · greeting sent · src 203.0.113.99",
    },
  },

  {
    title: "Is the guest door open?",
    dur: 9,
    hl: [1],
    focus: "gate",
    term: {
      cmd: "nmap -p3306 --script mysql-empty-password,mysql-info 203.0.113.70",
      outAt: 21.6,
      out: [
        { t: "| mysql-empty-password:", c: "dim" },
        { t: "|_  root: EMPTY PASSWORD DISABLED", c: "ok" },
        { t: "| mysql-info: auth plugin caching_sha2_password", c: "out" },
      ],
    },
    feed: 'An <button class="term" data-term="emptypassword">empty root password</button> would be critical. It is <strong>refused</strong> here — write that down as a control that works.',
    pent: { ex: 4, why: "An auth attempt with no password is loud." },
    target: {
      st: "drop",
      state: "REFUSED",
      text: "Rejected root with an empty password.",
      log: "auth root/empty · denied · src 203.0.113.99",
    },
  },

  {
    title: "Open a scoped session",
    dur: 9,
    hl: [1],
    focus: "gate",
    term: {
      cmd: "mysql -h 203.0.113.70 -u pentest_ro -p --ssl-mode=REQUIRED",
      outAt: 30.4,
      out: [
        { t: "SSL connection (TLSv1.3) established", c: "ok" },
        {
          t: "Server version: 8.0.32 · user pentest_ro · SELECT only",
          c: "out",
        },
      ],
    },
    feed: 'The client issued a read-only account. <button class="term" data-term="sslmode">--ssl-mode=REQUIRED</button> means we <strong>refuse</strong> to continue in cleartext.',
    pent: { ex: 2, why: "A legitimate, scoped, encrypted login." },
    target: {
      st: "log",
      state: "SESSION",
      text: "Admitted the scoped account over TLS.",
      log: "auth pentest_ro · TLSv1.3 · src 203.0.113.99",
    },
  },

  {
    title: "List the schemas",
    dur: 8,
    hl: [4],
    focus: "schemas",
    term: {
      cmd: "mysql -h 203.0.113.70 -u pentest_ro -p -e 'SHOW DATABASES'",
      outAt: 39.0,
      out: [
        { t: "information_schema", c: "out" },
        { t: "mysql", c: "warn" },
        { t: "performance_schema", c: "out" },
        { t: "sys", c: "out" },
        { t: "acme_crm", c: "key" },
      ],
    },
    feed: "Four schemas are built in. The fifth — <code>acme_crm</code> — is the <strong>application</strong>. That is where the business lives.",
    pent: { ex: 2, why: "One lightweight query." },
    target: {
      st: "reply",
      state: "LISTED",
      text: "Returned five schema names.",
      log: "SHOW DATABASES · 5 rows",
    },
  },

  {
    title: "Read the shape, not the rows",
    dur: 10,
    hl: [0],
    focus: "tables",
    term: {
      cmd: "mysql -h 203.0.113.70 -u pentest_ro -p -e \"SELECT table_name,table_rows FROM information_schema.tables WHERE table_schema='acme_crm'\"",
      outAt: 50.0,
      out: [
        { t: "customers   18420", c: "warn" },
        { t: "orders      52310", c: "out" },
        { t: "invoices    47102", c: "out" },
        { t: "staff          64", c: "out" },
      ],
    },
    feed: '<button class="term" data-term="informationschema">information_schema</button> gives table names and <button class="term" data-term="rowcount">approximate counts</button>. <strong>Zero records read.</strong>',
    pent: { ex: 2, why: "Metadata queries only." },
    target: {
      st: "reply",
      state: "DESCRIBED",
      text: "Returned names and estimated counts.",
      log: "information_schema.tables · 4 rows",
    },
  },

  {
    title: "Who can connect?",
    dur: 8,
    hl: [2],
    focus: "schemas",
    term: {
      cmd: "mysql -h 203.0.113.70 -u pentest_ro -p -e 'SELECT user,host,plugin FROM mysql.user'",
      outAt: 57.0,
      out: [
        { t: "root        localhost      caching_sha2_password", c: "out" },
        { t: "pentest_ro  203.0.113.99   caching_sha2_password", c: "out" },
        { t: "app         10.20.0.%      mysql_native_password", c: "warn" },
      ],
    },
    feed: 'Reading <button class="term" data-term="mysqlschema">mysql.user</button> at all means hashes are reachable. We select <strong>three safe columns</strong> and stop.',
    pent: { ex: 3, why: "Touching the system schema is sensitive." },
    target: {
      st: "log",
      state: "DISCLOSED",
      text: "Returned accounts, hosts and plugins.",
      log: "SELECT mysql.user · 3 rows · hashes not selected",
    },
  },

  {
    title: "Three fuses, one door",
    dur: 9,
    hl: [0],
    focus: "fuses",
    term: {
      cmd: "mysql -h 203.0.113.70 -u pentest_ro -p -e \"SHOW VARIABLES WHERE Variable_name IN ('secure_file_priv','local_infile','datadir')\"",
      outAt: 66.8,
      out: [
        { t: "secure_file_priv  /var/lib/mysql-files/", c: "ok" },
        { t: "local_infile      OFF", c: "ok" },
        { t: "datadir           /var/lib/mysql/", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="securefilepriv">secure_file_priv</button>, <button class="term" data-term="localinfile">local_infile</button> and <button class="term" data-term="filepriv">FILE</button> decide whether the database can touch disk. All three are <strong>safe</strong>.',
    pent: { ex: 2, why: "Reading settings, changing nothing." },
    target: {
      st: "reply",
      state: "SETTINGS",
      text: "Reported a restricted file path and no local infile.",
      log: "SHOW VARIABLES · 3 rows",
    },
  },

  {
    title: "The door stays shut",
    dur: 8,
    focus: "fs",
    feed: 'With those fuses safe, <button class="term" data-term="loadfile">LOAD_FILE</button> and <button class="term" data-term="intooutfile">INTO OUTFILE</button> lead nowhere useful. We <strong>never try them</strong> — a written file is an intrusion.',
    pent: { ex: 2, why: "Nothing sent. This step explains the boundary." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Filesystem path visible, and closed to us.",
      log: "—",
    },
  },

  {
    title: "Pentester rule #13",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #13 — read the shape, never the rows.</strong> Structure proves the exposure; the records belong to the client.",
    pent: { ex: 2, why: "Evidence captured. No data collected." },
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
    to: "db",
    color: COL.violet,
    label: "TCP 3306 connect",
    snd: "send",
  },
  { k: "gate", t0: 8.8, snd: "gate" },
  {
    k: "packet",
    t0: 9.8,
    t1: 11.2,
    from: "db",
    to: "pent",
    color: COL.ice,
    label: "greeting · 8.0.32 + salt",
    snd: "reply",
  },
  { k: "pulse", t0: 11.2, at: "greet", color: COL.ice, snd: "gate" },

  {
    k: "packet",
    t0: 18.6,
    t1: 19.8,
    from: "pent",
    to: "gate",
    color: COL.violet,
    label: "auth root / (empty)",
    snd: "send",
  },
  { k: "ripple", t0: 19.8, at: "gate", color: COL.amber, snd: "drop" },
  {
    k: "packet",
    t0: 20.2,
    t1: 21.4,
    from: "db",
    to: "pent",
    color: COL.amber,
    label: "Access denied · sha2",
    snd: "bad",
  },
  { k: "pulse", t0: 21.6, at: "gate", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 27.4,
    t1: 28.6,
    from: "pent",
    to: "gate",
    color: COL.cyan,
    label: "TLS + pentest_ro",
    snd: "send",
  },
  { k: "gate", t0: 28.6, snd: "gate" },
  {
    k: "packet",
    t0: 29.0,
    t1: 30.2,
    from: "db",
    to: "pent",
    color: COL.mint,
    label: "Welcome · session open",
    snd: "reply",
  },
  { k: "pulse", t0: 30.2, at: "gate", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 36.4,
    t1: 37.4,
    from: "pent",
    to: "schemas",
    color: COL.cyan,
    label: "SHOW DATABASES",
    snd: "send",
  },
  {
    k: "packet",
    t0: 37.8,
    t1: 38.8,
    from: "schemas",
    to: "pent",
    color: COL.cyan,
    label: "5 schemas",
    snd: "reply",
  },
  { k: "pulse", t0: 38.8, at: "schemas", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 47.0,
    t1: 48.2,
    from: "pent",
    to: "tables",
    color: COL.violet,
    label: "information_schema",
    snd: "send",
  },
  {
    k: "packet",
    t0: 48.6,
    t1: 49.8,
    from: "tables",
    to: "pent",
    color: COL.violet,
    label: "4 tables · counts",
    snd: "reply",
  },
  { k: "pulse", t0: 49.8, at: "tables", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 55.0,
    t1: 56.0,
    from: "pent",
    to: "schemas",
    color: COL.amber,
    label: "SELECT mysql.user",
    snd: "send",
  },
  {
    k: "packet",
    t0: 56.2,
    t1: 57.0,
    from: "schemas",
    to: "pent",
    color: COL.orange,
    label: "3 accounts · plugins",
    snd: "reply",
  },
  { k: "pulse", t0: 57.0, at: "schemas", color: COL.orange, snd: "bad" },

  {
    k: "packet",
    t0: 64.6,
    t1: 65.6,
    from: "pent",
    to: "fuses",
    color: COL.cyan,
    label: "SHOW VARIABLES",
    snd: "send",
  },
  {
    k: "packet",
    t0: 65.9,
    t1: 66.6,
    from: "fuses",
    to: "pent",
    color: COL.mint,
    label: "3 settings · all safe",
    snd: "reply",
  },
  { k: "pulse", t0: 66.6, at: "fuses", color: COL.mint, snd: "good" },

  { k: "pulse", t0: 69.5, at: "fs", color: COL.red, snd: "tick" },
  { k: "pulse", t0: 71.0, at: "fuses", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 72.2, at: "fs", color: COL.red, snd: "tick" },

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

/* ---------- collapsible schema browser ---------- */
const browserBody = $("browser-body");
const userToggled = new Set();
const schemaEls = SCHEMAS.map((s) => {
  const color = "#" + (s.color ?? COL.dim).toString(16).padStart(6, "0");
  const sec = document.createElement("section");
  sec.className = "schema";
  sec.style.setProperty("--bc", color);
  sec.innerHTML = `
    <button type="button" class="sc-head" aria-expanded="false">
      <svg class="icon sc-chev"><use href="#i-chev-r"/></svg>
      <span class="sc-name">••••••••</span>
      <span class="sc-kind">—</span>
      <span class="sc-count">—</span>
    </button>
    <div class="sc-body"><div class="sc-inner"></div></div>`;
  const inner = sec.querySelector(".sc-inner");
  const rows = s.tables.map((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tb-row" + (t.leak ? " leak" : "");
    btn.dataset.search = (s.id + " " + t.n).toLowerCase();
    btn.dataset.tip = "Jump to this table";
    btn.innerHTML =
      `<span class="tb-n">${t.n}</span><span class="tb-c">—</span>` +
      `<span class="tb-tag">${t.rows === "meta" ? "catalogue" : "≈ rows"}</span>`;
    btn.addEventListener("click", () => {
      seek(Math.max(0, t.at - 2));
      audio.play("click");
    });
    inner.appendChild(btn);
    return btn;
  });
  if (!s.tables.length) {
    const note = document.createElement("p");
    note.className = "b-empty";
    note.style.padding = "10px 16px 12px 34px";
    note.textContent = "Instrumentation only — not enumerated in this test.";
    inner.appendChild(note);
  }
  const head = sec.querySelector(".sc-head");
  head.addEventListener("click", () => {
    userToggled.add(s.id);
    const open = !sec.classList.contains("open");
    sec.classList.toggle("open", open);
    head.setAttribute("aria-expanded", String(open));
    audio.play("click");
  });
  browserBody.appendChild(sec);
  return {
    id: s.id,
    sec,
    head,
    rows,
    meta: s,
    name: sec.querySelector(".sc-name"),
    kind: sec.querySelector(".sc-kind"),
    count: sec.querySelector(".sc-count"),
  };
});
const browserEmpty = document.createElement("p");
browserEmpty.className = "b-empty";
browserEmpty.textContent =
  "No schemas listed yet — press play to open the session.";
browserBody.appendChild(browserEmpty);

/* ---------- column shape rows ---------- */
const shapeBody = $("shape-body");
COLUMNS.forEach((c) => {
  const row = document.createElement("div");
  row.className = "col-row";
  row.innerHTML = `<span class="cl-n">${c.n}</span><span class="cl-t">${c.t}</span><span class="cl-k">${c.k || "—"}</span>`;
  shapeBody.appendChild(row);
});
const colRows = [...shapeBody.children];

/* ---------- account rows ---------- */
const acctBody = $("acct-body");
ACCOUNTS.forEach((a) => {
  const row = document.createElement("button");
  row.type = "button";
  row.className =
    "ac-row" + (a.leak ? " leak" : "") + (a.legacy ? " legacy" : "");
  row.dataset.tip = "Jump to this account";
  row.innerHTML = `<span class="ac-u">${a.u}</span><span class="ac-h">${a.h}</span><span class="ac-p">${a.p}</span>`;
  row.addEventListener("click", () => {
    seek(Math.max(0, a.at - 2));
    audio.play("click");
  });
  acctBody.appendChild(row);
});
const acctRows = [...acctBody.children];

/* ---------- schema filter ---------- */
let browserQuery = "";
function filterBrowser() {
  let any = false;
  schemaEls.forEach((s) => {
    if (!s.meta.tables.length) {
      const ok = !browserQuery || s.id.toLowerCase().includes(browserQuery);
      s.sec.hidden = !ok;
      if (ok) any = true;
      return;
    }
    let hits = 0;
    s.rows.forEach((row) => {
      const ok = !browserQuery || row.dataset.search.includes(browserQuery);
      row.hidden = !ok;
      if (ok) hits++;
    });
    s.sec.hidden = browserQuery ? hits === 0 : false;
    if (hits) any = true;
    if (browserQuery && hits) {
      s.sec.classList.add("open");
      s.head.setAttribute("aria-expanded", "true");
    }
  });
  browserEmpty.hidden = any || !browserQuery;
  if (browserQuery)
    browserEmpty.textContent = "No schema or table matches this filter.";
}
$("browser-search").addEventListener("input", (e) => {
  browserQuery = e.target.value.trim().toLowerCase();
  filterBrowser();
});

const ssCards = [...document.querySelectorAll(".ss")];
const fuseCards = [...document.querySelectorAll(".fuse")];
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — mysql",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs13") || "{}");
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
    "trace.prefs13",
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
  tableCount = $("table-count"),
  colCount = $("col-count"),
  acctCount = $("acct-count"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastSession = -1,
  lastTables = -1,
  lastCols = -1,
  lastAccts = -1;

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

  /* schema browser */
  let tables = 0;
  schemaEls.forEach((s) => {
    const found = T >= s.meta.at;
    s.sec.classList.toggle("found", found);

    const nameTxt = found ? s.id : "••••••••";
    if (s.name.textContent !== nameTxt) s.name.textContent = nameTxt;
    const kindTxt = found ? s.meta.kind : "—";
    if (s.kind.textContent !== kindTxt) s.kind.textContent = kindTxt;
    s.kind.className = "sc-kind" + (found ? " " + s.meta.kind : "");

    if (
      found &&
      !userToggled.has(s.id) &&
      !browserQuery &&
      s.meta.tables.length
    ) {
      s.sec.classList.add("open");
      s.head.setAttribute("aria-expanded", "true");
    }
    if (!found && !userToggled.has(s.id) && !browserQuery) {
      s.sec.classList.remove("open");
      s.head.setAttribute("aria-expanded", "false");
    }

    let n = 0;
    s.meta.tables.forEach((t, k) => {
      const on = T >= t.at;
      if (on) {
        n++;
        tables++;
      }
      const row = s.rows[k];
      row.classList.toggle("on", on);
      row.classList.toggle("now", on && T - t.at < 1.8);
      const cell = row.querySelector(".tb-c");
      const txt = on
        ? t.rows === "meta"
          ? "catalogue"
          : "≈ " + nf(t.rows)
        : "—";
      if (cell.textContent !== txt) cell.textContent = txt;
    });
    const ct = !found
      ? "—"
      : s.meta.tables.length
        ? `${n} / ${s.meta.tables.length}`
        : "not enumerated";
    if (s.count.textContent !== ct) s.count.textContent = ct;
  });
  browserEmpty.hidden = tables > 0 || !!browserQuery || T >= SCHEMAS_AT;
  if (!browserQuery)
    browserEmpty.textContent =
      "No schemas listed yet — press play to open the session.";
  if (tables !== lastTables) {
    lastTables = tables;
    tableCount.textContent = `${tables} / ${ALL_TABLES.length} tables`;
  }

  /* column shape */
  let cols = 0;
  colRows.forEach((row, k) => {
    const on = T >= COLUMNS[k].at;
    if (on) cols++;
    row.classList.toggle("on", on);
  });
  if (cols !== lastCols) {
    lastCols = cols;
    colCount.textContent = `${cols} / ${COLUMNS.length} columns`;
  }

  /* capability fuses */
  fuseCards.forEach((card, k) => {
    const f = FUSES[k],
      on = T >= f.at;
    card.classList.toggle("found", on);
    const v = card.querySelector(".fu-verdict"),
      val = card.querySelector(".fu-val"),
      n = card.querySelector(".fu-note");
    const vt = on ? f.verdict : "—";
    if (v.textContent !== vt) v.textContent = vt;
    const valt = on ? f.val : "—";
    if (val.textContent !== valt) val.textContent = valt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? f.note : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });

  /* accounts */
  let accts = 0;
  acctRows.forEach((row, k) => {
    const on = T >= ACCOUNTS[k].at;
    if (on) accts++;
    row.classList.toggle("on", on);
    row.classList.toggle("now", on && T - ACCOUNTS[k].at < 1.8);
  });
  if (accts !== lastAccts) {
    lastAccts = accts;
    acctCount.textContent = `${accts} / ${ACCOUNTS.length} rows`;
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

/* ---------- copy the schema map as evidence ---------- */
$("browser-copy").addEventListener("click", async () => {
  const seenSchemas = SCHEMAS.filter((s) => state.T >= s.at);
  if (!seenSchemas.length) {
    toast("No schemas listed yet — press play to open the session.");
    return;
  }
  const lines = ["-- Schema map · 203.0.113.70 (simulated, authorized test)"];
  seenSchemas.forEach((s) => {
    lines.push(`SCHEMA ${s.id}  [${s.kind}]`);
    s.tables.forEach((t) => {
      if (state.T >= t.at) {
        const val =
          t.rows === "meta" ? "catalogue view" : `≈ ${t.rows} rows (estimate)`;
        lines.push(`  ${s.id}.${t.n}  ${val}`);
      }
    });
    if (!s.tables.length)
      lines.push("  -- instrumentation only, not enumerated");
  });
  lines.push(
    "-- Metadata only. No SELECT * run, no rows read, no hashes selected.",
  );
  try {
    await navigator.clipboard.writeText(lines.join("\n") + "\n");
    toast(
      `${seenSchemas.length} schema${seenSchemas.length === 1 ? "" : "s"} copied as a map.`,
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
            ? "Checkpoint cleared — the shape, never the rows. ✔"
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
    scene: "mysql",
    reducedMotion: REDUCED,
    greetAt: GREET_AT,
    authAt: AUTH_AT,
    sessionAt: SESSION_AT,
    schemasAt: SCHEMAS_AT,
    tablesAt: TABLES_AT,
    fusesAt: FUSES_AT,
    fsAt: FS_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · DATABASE"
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
