/* Lesson 12 · SNMP — Simple Network Management Protocol. Walk it, never write it.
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
import { createStage, BRANCHES } from "../core/stage.js";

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

const AGENT_AT = 11.0;
const COMMUNITY_AT = 18.0;
const ROOT_AT = 27.2;
const BRANCH_AT = { sys: 28.8, ifc: 36.4, ip: 38.0, host: 47.2, tcp: 56.0 };
const WRITE_AT = 62.4;
const TRAP_AT = 69.6;

const ACCESS = [
  {
    at: 19.8,
    verdict: "accepted",
    note: "Default read community. The whole MIB is now readable without a real account.",
  },
  {
    at: 64.2,
    verdict: "refused",
    note: "No response with the default write string. Write access is not exposed — good.",
  },
  {
    at: 64.5,
    verdict: "absent",
    note: "No SNMPv3 user or engine advertised. Everything travels in cleartext.",
  },
];

/* the MIB itself: five branches, eighteen values */
const TREE = [
  {
    id: "sys",
    oid: "1.3.6.1.2.1.1",
    name: "system",
    rows: [
      {
        o: "1.3.6.1.2.1.1.1.0",
        n: "sysDescr.0",
        v: "Linux mx01 5.4.0-42-generic x86_64",
        at: 29.0,
      },
      {
        o: "1.3.6.1.2.1.1.3.0",
        n: "sysUpTime.0",
        v: "42 days, 06:11:24",
        at: 29.3,
      },
      {
        o: "1.3.6.1.2.1.1.5.0",
        n: "sysName.0",
        v: "mx01.acme.local",
        at: 29.6,
        leak: true,
      },
      {
        o: "1.3.6.1.2.1.1.6.0",
        n: "sysLocation.0",
        v: "Rack B4, DC-Amsterdam",
        at: 29.9,
      },
    ],
  },
  {
    id: "ifc",
    oid: "1.3.6.1.2.1.2",
    name: "interfaces",
    rows: [
      { o: "1.3.6.1.2.1.2.2.1.2.1", n: "ifDescr.1", v: "lo", at: 36.6 },
      {
        o: "1.3.6.1.2.1.2.2.1.2.2",
        n: "ifDescr.2",
        v: "eth0 (public)",
        at: 36.9,
      },
      {
        o: "1.3.6.1.2.1.2.2.1.2.3",
        n: "ifDescr.3",
        v: "eth1 (mgmt)",
        at: 37.2,
        leak: true,
      },
    ],
  },
  {
    id: "ip",
    oid: "1.3.6.1.2.1.4",
    name: "ip",
    rows: [
      {
        o: "1.3.6.1.2.1.4.20.1.1.203.0.113.60",
        n: "ipAdEntAddr",
        v: "203.0.113.60",
        at: 38.2,
      },
      {
        o: "1.3.6.1.2.1.4.20.1.1.10.20.0.1",
        n: "ipAdEntAddr",
        v: "10.20.0.1",
        at: 38.5,
        leak: true,
      },
      {
        o: "1.3.6.1.2.1.4.20.1.1.172.16.4.1",
        n: "ipAdEntAddr",
        v: "172.16.4.1",
        at: 38.8,
        leak: true,
      },
    ],
  },
  {
    id: "host",
    oid: "1.3.6.1.2.1.25",
    name: "host",
    rows: [
      {
        o: "1.3.6.1.2.1.25.4.2.1.2.812",
        n: "hrSWRunName",
        v: "nginx",
        at: 47.4,
      },
      {
        o: "1.3.6.1.2.1.25.4.2.1.2.940",
        n: "hrSWRunName",
        v: "mysqld",
        at: 47.7,
        leak: true,
      },
      {
        o: "1.3.6.1.2.1.25.4.2.1.2.1104",
        n: "hrSWRunName",
        v: "sshd",
        at: 48.0,
      },
      {
        o: "1.3.6.1.2.1.25.6.3.1.2.7",
        n: "hrSWInstalledName",
        v: "mysql-server-8.0.32",
        at: 48.3,
      },
    ],
  },
  {
    id: "tcp",
    oid: "1.3.6.1.2.1.6",
    name: "tcp",
    rows: [
      {
        o: "1.3.6.1.2.1.6.13.1.3.22",
        n: "tcpConnLocalPort",
        v: "22",
        at: 56.2,
      },
      {
        o: "1.3.6.1.2.1.6.13.1.3.80",
        n: "tcpConnLocalPort",
        v: "80",
        at: 56.4,
      },
      {
        o: "1.3.6.1.2.1.6.13.1.3.3306",
        n: "tcpConnLocalPort",
        v: "3306",
        at: 56.6,
        leak: true,
      },
      {
        o: "1.3.6.1.2.1.6.13.1.3.8080",
        n: "tcpConnLocalPort",
        v: "8080",
        at: 56.8,
        leak: true,
      },
    ],
  },
];
const ALL_ROWS = TREE.flatMap((b) =>
  b.rows.map((r) => ({ ...r, branch: b.id })),
);
const LEAK_IPS = ALL_ROWS.filter((r) => r.branch === "ip" && r.leak).length;
const HIDDEN_PORTS = ALL_ROWS.filter(
  (r) => r.branch === "tcp" && r.leak,
).length;

const REPORTS = [
  {
    at: 48.3,
    text: `F-01 · HIGH · Default read community exposes the full MIB
Asset: 203.0.113.60:161/udp (Acme Corp, authorized test)
Evidence: onesixtyone matched community "public". snmpwalk -v2c -c public returned the system,
          interfaces, ip, host and tcp subtrees — 18 values including kernel build 5.4.0-42-generic,
          hostname mx01.acme.local, physical location, running processes and installed packages.
Impact: an unauthenticated attacker receives a complete inventory of the host and its software,
        enabling precise exploit selection and internal targeting.
Remediation: remove default community strings, restrict UDP 161 to management hosts, and migrate
             to SNMPv3 with authPriv (SHA + AES).
Note: read-only GET/GETNEXT only. snmpset was never issued.`,
  },
  {
    at: 56.8,
    text: `F-02 · MEDIUM · Internal topology and hidden services disclosed via SNMP
Asset: 203.0.113.60:161/udp (Acme Corp, authorized test)
Evidence: ipAdEntAddr returned 10.20.0.1 and 172.16.4.1 (RFC 1918 management space).
          tcpConnLocalPort listed 3306 and 8080, neither reachable through the perimeter firewall.
Impact: SNMP bypasses the firewall's information hiding, revealing internal addressing and
        services that an external scan cannot see.
Remediation: filter management OIDs at the agent, bind internal services to management interfaces,
             and treat SNMP as an internal-only protocol reachable via VPN or a jump host.
Note: no connection was attempted to any disclosed internal host or port.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: 203.0.113.60:161/udp · read-only walks",
      outAt: 3.4,
      out: [
        { t: "# GET and GETNEXT only · no snmpset · no config copy", c: "dim" },
      ],
    },
    feed: '<button class="term" data-term="snmp">SNMP</button> — <strong>Simple Network Management Protocol</strong>. One shared word decides whether a device will describe itself to you.',
    pent: { ex: 0, why: "Reading the rules of engagement." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Agent listening. No community string offered yet.",
      log: "—",
    },
  },

  {
    title: "Find the agent",
    dur: 8,
    hl: [0],
    focus: "agent",
    term: {
      cmd: "nmap -sU -p161,162 203.0.113.60",
      outAt: 11.2,
      out: [
        { t: "161/udp open          snmp", c: "ok" },
        { t: "162/udp open|filtered snmptrap", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="udp">UDP</button> has no handshake. 161 answers queries; 162 is where the device <strong>sends alerts</strong> to its manager.',
    pent: { ex: 2, why: "A UDP probe is quiet but still logged." },
    target: {
      st: "reply",
      state: "FOUND",
      text: "Agent present on 161. Trap port silent.",
      log: "udp probe 161,162 · src 203.0.113.99",
    },
  },

  {
    title: "Guess the one word",
    dur: 9,
    hl: [0],
    focus: "gate",
    term: {
      cmd: "onesixtyone -c community.txt 203.0.113.60",
      outAt: 19.8,
      out: [
        { t: "203.0.113.60 [public] Linux mx01 5.4.0-42-generic", c: "warn" },
        { t: "# 1 of 120 strings matched — read access granted", c: "dim" },
      ],
    },
    feed: 'The <button class="term" data-term="community">community string</button> <code>public</code> worked. It is a password sent in <button class="term" data-term="cleartext">cleartext</button> — and it is the factory default.',
    pent: { ex: 4, why: "120 guesses in a second is a loud signature." },
    target: {
      st: "log",
      state: "UNLOCKED",
      text: "Accepted the default read community.",
      log: "GET public · accepted · src 203.0.113.99",
    },
  },

  {
    title: "The system branch",
    dur: 9,
    hl: [0],
    focus: "sys",
    term: {
      cmd: "snmpwalk -v2c -c public 203.0.113.60 1.3.6.1.2.1.1",
      outAt: 29.0,
      out: [
        { t: "sysDescr.0 = Linux mx01 5.4.0-42-generic x86_64", c: "ok" },
        { t: "sysUpTime.0 = 42 days, 06:11:24", c: "out" },
        { t: "sysName.0 = mx01.acme.local", c: "warn" },
        { t: "sysLocation.0 = Rack B4, DC-Amsterdam", c: "out" },
      ],
    },
    feed: 'Start small. The <button class="term" data-term="sysdescr">system</button> branch gives OS, uptime, internal hostname and <strong>physical location</strong> in four lines.',
    pent: { ex: 3, why: "A walk is hundreds of tiny queries." },
    target: {
      st: "reply",
      state: "WALKED",
      text: "Returned the whole system subtree.",
      log: "GETNEXT 1.3.6.1.2.1.1 · 4 values",
    },
  },

  {
    title: "Interfaces and addresses",
    dur: 9,
    hl: [1],
    focus: "ip",
    term: {
      cmd: "snmpwalk -v2c -c public 203.0.113.60 1.3.6.1.2.1.4.20.1.1",
      outAt: 38.2,
      out: [
        { t: "ipAdEntAddr.203.0.113.60 = 203.0.113.60", c: "out" },
        { t: "ipAdEntAddr.10.20.0.1 = 10.20.0.1", c: "warn" },
        { t: "ipAdEntAddr.172.16.4.1 = 172.16.4.1", c: "warn" },
      ],
    },
    feed: '<button class="term" data-term="ipadent">ipAdEntAddr</button> lists <strong>every</strong> interface — including the <button class="term" data-term="rfc1918">private</button> ones the perimeter never shows.',
    pent: { ex: 3, why: "Another walk, another few hundred queries." },
    target: {
      st: "log",
      state: "DISCLOSED",
      text: "Handed over its internal addressing.",
      log: "GETNEXT ipAdEntAddr · 3 values",
    },
  },

  {
    title: "Processes and packages",
    dur: 9,
    hl: [1],
    focus: "host",
    term: {
      cmd: "snmpwalk -v2c -c public 203.0.113.60 1.3.6.1.2.1.25.4.2.1.2",
      outAt: 47.4,
      out: [
        { t: "hrSWRunName.812 = nginx", c: "out" },
        { t: "hrSWRunName.940 = mysqld", c: "warn" },
        { t: "hrSWRunName.1104 = sshd", c: "out" },
        { t: "hrSWInstalledName.7 = mysql-server-8.0.32", c: "warn" },
      ],
    },
    feed: 'The host branch names <button class="term" data-term="hrswrun">running processes</button> and installed packages — a <strong>software inventory</strong> with version numbers.',
    pent: { ex: 3, why: "Same pattern, deeper subtree." },
    target: {
      st: "reply",
      state: "WALKED",
      text: "Listed processes and installed software.",
      log: "GETNEXT hrSWRunName · 4 values",
    },
  },

  {
    title: "Ports the firewall hides",
    dur: 8,
    hl: [2],
    focus: "tcp",
    term: {
      cmd: "snmpwalk -v2c -c public 203.0.113.60 1.3.6.1.2.1.6.13.1.3",
      outAt: 56.2,
      out: [
        { t: "tcpConnLocalPort.22 = 22    tcpConnLocalPort.80 = 80", c: "out" },
        { t: "tcpConnLocalPort.3306 = 3306", c: "warn" },
        { t: "tcpConnLocalPort.8080 = 8080", c: "bad" },
      ],
    },
    feed: '<button class="term" data-term="tcpconn">tcpConnLocalPort</button> reports what the device listens on <strong>locally</strong>. 3306 and 8080 were invisible from outside.',
    pent: { ex: 3, why: "Read-only, but it maps hidden services." },
    target: {
      st: "log",
      state: "DISCLOSED",
      text: "Revealed two firewalled listening ports.",
      log: "GETNEXT tcpConnLocalPort · 4 values",
    },
  },

  {
    title: "Is write access open?",
    dur: 9,
    hl: [1],
    focus: "gate",
    term: {
      cmd: "snmpwalk -v2c -c private 203.0.113.60 1.3.6.1.2.1.1.1.0",
      outAt: 64.2,
      out: [
        { t: "Timeout: No Response from 203.0.113.60", c: "ok" },
        {
          t: "# default write community refused — snmpset never attempted",
          c: "dim",
        },
      ],
    },
    feed: "A read with <code>private</code> is enough to test the write string. <strong>No answer</strong> means it is not the default — record that as a control that works.",
    pent: { ex: 3, why: "One more guess, still read-only." },
    target: {
      st: "drop",
      state: "REFUSED",
      text: "Ignored the write community entirely.",
      log: "GET private · no response",
    },
  },

  {
    title: "The other direction",
    dur: 7,
    focus: "trap",
    feed: '<button class="term" data-term="trap">Traps</button> flow the other way: the agent alerts its manager on UDP 162 without being asked. Listening there is passive — and very revealing.',
    pent: { ex: 2, why: "Nothing sent. This step explains direction." },
    target: {
      st: "reply",
      state: "TRAP SENT",
      text: "Pushed an unsolicited linkDown alert.",
      log: "trap → manager · 162/udp",
    },
  },

  {
    title: "Pentester rule #12",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #12 — walk it, never write it.</strong> Read access already proves the finding; <code>snmpset</code> changes someone\u2019s network.",
    pent: { ex: 2, why: "Evidence captured. Nothing reconfigured." },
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
    to: "agent",
    color: COL.cyan,
    label: "UDP 161 probe",
    snd: "send",
  },
  {
    k: "packet",
    t0: 9.8,
    t1: 11.0,
    from: "agent",
    to: "pent",
    color: COL.mint,
    label: "161 open · 162 silent",
    snd: "reply",
  },
  { k: "pulse", t0: 11.0, at: "agent", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 16.8,
    t1: 18.0,
    from: "pent",
    to: "gate",
    color: COL.violet,
    label: "community ×120",
    snd: "send",
  },
  { k: "gate", t0: 18.0, snd: "gate" },
  {
    k: "packet",
    t0: 18.4,
    t1: 19.6,
    from: "agent",
    to: "pent",
    color: COL.amber,
    label: "[public] accepted",
    snd: "reply",
  },
  { k: "pulse", t0: 19.8, at: "gate", color: COL.amber, snd: "bad" },

  {
    k: "packet",
    t0: 26.0,
    t1: 27.2,
    from: "pent",
    to: "root",
    color: COL.cyan,
    label: "GETNEXT .1",
    snd: "send",
  },
  { k: "pulse", t0: 27.2, at: "root", color: COL.ice, snd: "gate" },
  {
    k: "packet",
    t0: 27.6,
    t1: 28.8,
    from: "sys",
    to: "pent",
    color: COL.cyan,
    label: "sysDescr · sysName",
    snd: "reply",
  },
  { k: "pulse", t0: 28.8, at: "sys", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 35.2,
    t1: 36.4,
    from: "pent",
    to: "ifc",
    color: COL.blue,
    label: "GETNEXT ifDescr",
    snd: "send",
  },
  { k: "pulse", t0: 36.4, at: "ifc", color: COL.blue, snd: "gate" },
  {
    k: "packet",
    t0: 36.8,
    t1: 38.0,
    from: "ip",
    to: "pent",
    color: COL.orange,
    label: "10.20.0.1 · 172.16.4.1",
    snd: "reply",
  },
  { k: "pulse", t0: 38.0, at: "ip", color: COL.orange, snd: "bad" },

  {
    k: "packet",
    t0: 44.4,
    t1: 45.6,
    from: "pent",
    to: "host",
    color: COL.violet,
    label: "GETNEXT hrSWRunName",
    snd: "send",
  },
  {
    k: "packet",
    t0: 46.0,
    t1: 47.2,
    from: "host",
    to: "pent",
    color: COL.violet,
    label: "nginx · mysqld · sshd",
    snd: "reply",
  },
  { k: "pulse", t0: 47.2, at: "host", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 53.2,
    t1: 54.4,
    from: "pent",
    to: "tcp",
    color: COL.mint,
    label: "GETNEXT tcpConnLocalPort",
    snd: "send",
  },
  {
    k: "packet",
    t0: 54.8,
    t1: 56.0,
    from: "tcp",
    to: "pent",
    color: COL.orange,
    label: "22 · 80 · 3306 · 8080",
    snd: "reply",
  },
  { k: "pulse", t0: 56.0, at: "tcp", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 61.2,
    t1: 62.4,
    from: "pent",
    to: "gate",
    color: COL.violet,
    label: "community: private",
    snd: "send",
  },
  { k: "ripple", t0: 62.4, at: "gate", color: COL.red, snd: "drop" },
  { k: "pulse", t0: 64.2, at: "gate", color: COL.mint, snd: "good" },

  {
    k: "packet",
    t0: 68.0,
    t1: 69.6,
    from: "agent",
    to: "trap",
    color: COL.violet,
    label: "trap: linkDown → 162",
    snd: "send",
  },
  { k: "pulse", t0: 69.6, at: "trap", color: COL.violet, snd: "gate" },
  { k: "pulse", t0: 70.4, at: "root", color: COL.ice, snd: "tick" },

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

/* build the collapsible MIB tree once */
const walkBody = $("walk-body");
const userToggled = new Set();
const branchEls = TREE.map((b) => {
  const meta = BRANCHES.find((x) => x.id === b.id) || {
    color: 0x2ce8d5,
    short: b.name,
  };
  const color = "#" + meta.color.toString(16).padStart(6, "0");
  const sec = document.createElement("section");
  sec.className = "branch";
  sec.style.setProperty("--bc", color);
  sec.innerHTML = `
    <button type="button" class="br-head" aria-expanded="false">
      <svg class="icon br-chev"><use href="#i-chev-r"/></svg>
      <span class="br-oid">${b.oid}</span>
      <span class="br-name">${b.name}</span>
      <span class="br-count">0 / ${b.rows.length}</span>
    </button>
    <div class="br-body"><div class="br-inner"></div></div>`;
  const inner = sec.querySelector(".br-inner");
  const rows = b.rows.map((r) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "oid-row" + (r.leak ? " leak" : "");
    btn.dataset.search = (r.o + " " + r.n + " " + r.v).toLowerCase();
    btn.dataset.tip = "Jump to this value";
    btn.innerHTML =
      `<span class="o-id">${r.n}</span><span class="o-val"></span>` +
      `<span class="o-tag">${r.leak ? "internal" : "read"}</span>`;
    btn.addEventListener("click", () => {
      seek(Math.max(0, r.at - 2));
      audio.play("click");
    });
    inner.appendChild(btn);
    return btn;
  });
  const head = sec.querySelector(".br-head");
  head.addEventListener("click", () => {
    userToggled.add(b.id);
    const open = !sec.classList.contains("open");
    sec.classList.toggle("open", open);
    head.setAttribute("aria-expanded", String(open));
    audio.play("click");
  });
  walkBody.appendChild(sec);
  return {
    id: b.id,
    sec,
    head,
    rows,
    count: sec.querySelector(".br-count"),
    meta: b,
  };
});
const walkEmpty = document.createElement("p");
walkEmpty.className = "w-empty";
walkEmpty.textContent =
  "No branches walked yet — press play to open the session.";
walkBody.appendChild(walkEmpty);

let walkQuery = "";
function filterWalk() {
  let any = false;
  branchEls.forEach((b) => {
    let hits = 0;
    b.rows.forEach((row) => {
      const ok = !walkQuery || row.dataset.search.includes(walkQuery);
      row.hidden = !ok;
      if (ok) hits++;
    });
    b.sec.hidden = walkQuery ? hits === 0 : false;
    if (hits && (!walkQuery || hits)) any = true;
    if (walkQuery && hits) {
      b.sec.classList.add("open");
      b.head.setAttribute("aria-expanded", "true");
    }
  });
  walkEmpty.hidden = any || !walkQuery;
  if (walkQuery) walkEmpty.textContent = "No OID matches this filter.";
}
$("walk-search").addEventListener("input", (e) => {
  walkQuery = e.target.value.trim().toLowerCase();
  filterWalk();
});

const acCards = [...document.querySelectorAll(".ac")];
const stCards = [...document.querySelectorAll(".st")];
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — snmp",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs12") || "{}");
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
    "trace.prefs12",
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
  accessCount = $("access-count"),
  oidCount = $("oid-count"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastAccess = -1,
  lastOids = -1,
  lastStats = "";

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

  /* access board */
  let tested = 0;
  acCards.forEach((card, k) => {
    const on = T >= ACCESS[k].at;
    if (on) tested++;
    card.classList.toggle("found", on);
    const v = card.querySelector(".ac-verdict"),
      n = card.querySelector(".ac-note");
    const vt = on ? ACCESS[k].verdict : "—";
    if (v.textContent !== vt) v.textContent = vt;
    if (n.dataset.locked === undefined) n.dataset.locked = n.textContent;
    const nt = on ? ACCESS[k].note : n.dataset.locked;
    if (n.textContent !== nt) n.textContent = nt;
  });
  if (tested !== lastAccess) {
    lastAccess = tested;
    accessCount.textContent = `${tested} / 3 tested`;
  }

  /* MIB tree */
  let oids = 0,
    branches = 0;
  branchEls.forEach((b) => {
    const found = T >= (BRANCH_AT[b.id] ?? 1e9);
    if (found) branches++;
    b.sec.classList.toggle("found", found);
    if (found && !userToggled.has(b.id) && !walkQuery) {
      b.sec.classList.add("open");
      b.head.setAttribute("aria-expanded", "true");
    }
    if (!found && !userToggled.has(b.id) && !walkQuery) {
      b.sec.classList.remove("open");
      b.head.setAttribute("aria-expanded", "false");
    }
    let n = 0;
    b.meta.rows.forEach((r, k) => {
      const on = T >= r.at;
      if (on) {
        n++;
        oids++;
      }
      const row = b.rows[k];
      row.classList.toggle("on", on);
      row.classList.toggle("now", on && T - r.at < 1.8);
      const val = row.querySelector(".o-val");
      const txt = on ? r.v : "—";
      if (val.textContent !== txt) val.textContent = txt;
    });
    const ct = `${n} / ${b.meta.rows.length}`;
    if (b.count.textContent !== ct) b.count.textContent = ct;
  });
  walkEmpty.hidden = oids > 0 || !!walkQuery;
  if (oids !== lastOids) {
    lastOids = oids;
    oidCount.textContent = `${oids} / ${ALL_ROWS.length} values`;
  }

  /* exposure stats */
  const ipFound = ALL_ROWS.filter(
    (r) => r.branch === "ip" && r.leak && T >= r.at,
  ).length;
  const portFound = ALL_ROWS.filter(
    (r) => r.branch === "tcp" && r.leak && T >= r.at,
  ).length;
  const vals = [branches, oids, ipFound, portFound];
  const sig = vals.join(":");
  if (sig !== lastStats) {
    lastStats = sig;
    stCards.forEach((card, k) => {
      card.classList.toggle("found", vals[k] > 0);
      const n = card.querySelector(".st-n");
      const txt = String(vals[k]);
      if (n.textContent !== txt) n.textContent = txt;
    });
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

/* copy the walk as real snmpwalk-style output */
$("walk-copy").addEventListener("click", async () => {
  const seen = ALL_ROWS.filter((r) => state.T >= r.at);
  if (!seen.length) {
    toast("Nothing walked yet — press play to open the session.");
    return;
  }
  const text =
    "# snmpwalk -v2c -c public 203.0.113.60 (simulated, authorized test)\n" +
    seen.map((r) => `iso.${r.o.slice(2)} = STRING: ${r.v}`).join("\n") +
    "\n# Read-only GET/GETNEXT. snmpset was never issued.\n";
  try {
    await navigator.clipboard.writeText(text);
    toast(
      `${seen.length} value${seen.length === 1 ? "" : "s"} copied as walk output.`,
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
            ? "Checkpoint cleared — walk it, never write it. ✔"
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
    scene: "snmp",
    reducedMotion: REDUCED,
    agentAt: AGENT_AT,
    communityAt: COMMUNITY_AT,
    rootAt: ROOT_AT,
    branchAt: BRANCH_AT,
    writeAt: WRITE_AT,
    trapAt: TRAP_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · MIB TREE"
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
filterWalk();
syncDom(0, true);
paintPlay();
initReveal();
