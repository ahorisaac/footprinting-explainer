/* Lesson 04 · Cloud Resources — follow Acme's aliases into rented infrastructure.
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

const CLOUD_AT = 11.6;
const ASSET_AT = { assets: 31.0, backup: 39.6, app: 56.6, orphan: 64.6 };

const ASSETS = [
  {
    id: "assets",
    at: ASSET_AT.assets,
    status: "public listing",
    note: "Anonymous GET returned the object index. Names, sizes and dates are readable.",
  },
  {
    id: "backup",
    at: ASSET_AT.backup,
    status: "private · 403",
    note: "Exists, refuses anonymous access. Correctly configured — record it and move on.",
  },
  {
    id: "app",
    at: ASSET_AT.app,
    status: "tenant alive",
    note: "Acme\u2019s Atlassian tenant answers. A login page is attack surface, not an open door.",
  },
  {
    id: "orphan",
    at: ASSET_AT.orphan,
    status: "dangling",
    note: "DNS still points here, but the cloud resource is gone. Takeover risk — report, never claim.",
  },
];

const OBJECTS = [
  { key: "db-dump.sql", size: "41.3 MB", date: "2026-11-02", at: 48.2 },
  { key: "backup-2026-11.zip", size: "2.0 MB", date: "2026-11-28", at: 48.5 },
];

const REPORTS = [
  {
    at: 31.0,
    text: `F-01 · HIGH · Anonymous object listing on acme-assets
Asset: acme-assets.s3.amazonaws.com (Acme Corp, authorized test)
Evidence: unauthenticated GET / returned HTTP 200 with <ListBucketResult>; 2 object keys disclosed
          (db-dump.sql, backup-2026-11.zip). Confirmed with: aws s3 ls s3://acme-assets --no-sign-request
Impact: an outsider can enumerate stored files and infer backup and database workflows.
Remediation: enable S3 Block Public Access, remove the anonymous LIST grant, review bucket policy and ACLs.
Note: no object was downloaded. Metadata only.`,
  },
  {
    at: 64.6,
    text: `F-02 · MEDIUM · Dangling CNAME on promo.acme-corp.example
Asset: promo.acme-corp.example (Acme Corp, authorized test)
Evidence: name resolves to a provider cloud host that answers HTTP 404 with x-amz-error-code: NoSuchBucket.
Impact: the DNS record points at a deprovisioned resource; if reclaimable, an attacker could serve
        content under Acme's own hostname (subdomain takeover).
Remediation: remove the DNS record or reclaim the resource; add deprovisioning checks to offboarding.
Note: the resource was NOT claimed or re-created.`,
  },
];

const STEPS = [
  {
    title: "Briefing",
    dur: 6,
    focus: null,
    term: {
      cmd: "# scope: Acme-owned cloud assets · never the provider",
      outAt: 3.4,
      out: [
        {
          t: "# buckets and tenants are in scope; the platform is not",
          c: "dim",
        },
      ],
    },
    feed: "Acme rents its infrastructure. Today we find <strong>what belongs to Acme</strong> inside someone else\u2019s cloud — and stop at the edge of the scope.",
    pent: { ex: 0, why: "Reading the contract. Nothing sent." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Assets exist. Nobody has asked about them yet.",
      log: "—",
    },
  },

  {
    title: "Follow the alias",
    dur: 9,
    hl: [0],
    focus: "dns",
    term: {
      cmd: "dig +short CNAME staging.acme-corp.example",
      outAt: 11.8,
      out: [{ t: "acme-staging.example-cloud.net.", c: "ok" }],
    },
    feed: 'A <button class="term" data-term="cname">CNAME</button> is a forwarding address. This one leaves Acme\u2019s network and lands in a <strong>provider cloud</strong>.',
    pent: { ex: 1, why: "One resolver query. Acme never sees it." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "The alias answers, not the server.",
      log: "—",
    },
  },

  {
    title: "Their code names their cloud",
    dur: 10,
    hl: [0],
    focus: "site",
    term: {
      cmd: "curl -s https://acme-corp.example/app.js | grep -oE '[a-z0-9.-]+\\.s3\\.amazonaws\\.com' | sort -u",
      outAt: 22.8,
      out: [
        { t: "acme-assets.s3.amazonaws.com", c: "key" },
        { t: "acme-backup.s3.amazonaws.com", c: "key" },
      ],
    },
    feed: 'The site\u2019s own JavaScript hard-codes its <button class="term" data-term="bucket">buckets</button>. <strong>Grep the bundle</strong> before you brute force anything.',
    pent: { ex: 2, why: "A normal page request — but it is a direct hit." },
    target: {
      st: "reply",
      state: "REPLY",
      text: "Served its bundle, bucket names included.",
      log: "GET /app.js · 200 · src 203.0.113.99",
    },
  },

  {
    title: "The open index",
    dur: 9,
    hl: [0],
    focus: "assets",
    term: {
      cmd: "curl -s https://acme-assets.s3.amazonaws.com",
      outAt: 31.2,
      out: [
        { t: "<ListBucketResult>", c: "warn" },
        { t: "  <Key>db-dump.sql</Key>", c: "out" },
        { t: "  <Key>backup-2026-11.zip</Key>", c: "out" },
      ],
    },
    feed: 'No credentials, and the bucket hands over its <button class="term" data-term="listing">index</button>. <strong>Names are already a leak.</strong>',
    pent: { ex: 2, why: "Anonymous request — logged by the provider." },
    target: {
      st: "log",
      state: "LISTED",
      text: "Returned its object index to a stranger.",
      log: "GET / · 200 · anonymous",
    },
  },

  {
    title: "Refused ≠ missing",
    dur: 8,
    hl: [0],
    focus: "backup",
    term: {
      cmd: "curl -sI https://acme-backup.s3.amazonaws.com",
      outAt: 39.8,
      out: [
        { t: "HTTP/1.1 403 Forbidden", c: "warn" },
        { t: "x-amz-request-id: 7F3C9A21B4", c: "dim" },
      ],
    },
    feed: '<button class="term" data-term="accessdenied">403</button> means <strong>it exists and refuses you</strong>. That is a well-configured bucket — and still a footprint.',
    pent: { ex: 2, why: "Another anonymous probe in the provider log." },
    target: {
      st: "silent",
      state: "REFUSED",
      text: "Denied the request. Said nothing about its contents.",
      log: "HEAD / · 403 · anonymous",
    },
  },

  {
    title: "Ask like a stranger",
    dur: 9,
    hl: [0],
    focus: "assets",
    term: {
      cmd: "aws s3 ls s3://acme-assets --no-sign-request",
      outAt: 48.2,
      out: [
        { t: "2026-11-02 03:14:07   41287341 db-dump.sql", c: "warn" },
        { t: "2026-11-28 22:02:11    2048112 backup-2026-11.zip", c: "out" },
        { t: "Total: 2 objects", c: "dim" },
      ],
    },
    feed: '<code>--no-sign-request</code> sends an <button class="term" data-term="anonymous">anonymous</button> call. Sizes and dates confirm the finding — <strong>without opening a file</strong>.',
    pent: { ex: 2, why: "Still anonymous. Still logged." },
    target: {
      st: "log",
      state: "LISTED",
      text: "Confirmed metadata for two objects.",
      log: "ListObjects · 200 · anonymous",
    },
  },

  {
    title: "The rented app",
    dur: 9,
    hl: [1],
    focus: "app",
    term: {
      cmd: "curl -sI https://acme.atlassian.net",
      outAt: 56.8,
      out: [
        { t: "HTTP/2 200", c: "ok" },
        { t: "x-arequestid: 9c1f…  · tenant: acme", c: "key" },
      ],
    },
    feed: 'Yesterday\u2019s TXT token was a receipt. Acme\u2019s <button class="term" data-term="tenant">tenant</button> is real — a <button class="term" data-term="saas">rented app</button> is attack surface too.',
    pent: { ex: 2, why: "One HEAD request to the vendor, attributed to you." },
    target: {
      st: "reply",
      state: "ALIVE",
      text: "Tenant confirmed. Login page, not an open door.",
      log: "HEAD / · 200 · tenant acme",
    },
  },

  {
    title: "The empty lot",
    dur: 9,
    hl: [1],
    focus: "orphan",
    term: {
      cmd: "curl -sI https://promo.acme-corp.example",
      outAt: 66.4,
      out: [
        { t: "HTTP/2 404", c: "warn" },
        { t: "x-amz-error-code: NoSuchBucket   ⚠ dangling", c: "bad" },
      ],
    },
    feed: 'The name is alive, the resource is dead. A <button class="term" data-term="dangling">dangling</button> record is a <button class="term" data-term="takeover">takeover</button> risk — report it, never claim it.',
    pent: { ex: 2, why: "Anonymous probe. No resource was created." },
    target: {
      st: "drop",
      state: "GONE",
      text: "Nothing here anymore. DNS still points at it.",
      log: "HEAD / · 404 · NoSuchBucket",
    },
  },

  {
    title: "The whole footprint",
    dur: 7,
    focus: null,
    feed: "Four rented assets, two findings, <strong>zero files opened</strong>. The cloud told us everything through its own answers.",
    pent: { ex: 2, why: "Notebook full. Evidence, not loot." },
    target: {
      st: "idle",
      state: "IDLE",
      text: "Mapped without a single download.",
      log: "6 requests total",
    },
  },

  {
    title: "Pentester rule #4",
    dur: 5,
    focus: "pent",
    feed: "<strong>Pentester rule #4 — enumerate the asset, never the platform.</strong> Stop at metadata and write the finding.",
    pent: { ex: 2, why: "Next: the people behind the names." },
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
    to: "dns",
    color: COL.cyan,
    label: "CNAME?",
    snd: "send",
  },
  {
    k: "packet",
    t0: 10.4,
    t1: 11.6,
    from: "dns",
    to: "pent",
    color: COL.mint,
    label: "→ example-cloud.net",
    snd: "reply",
  },
  { k: "pulse", t0: 11.6, at: "dns", color: COL.cyan, snd: "gate" },

  {
    k: "packet",
    t0: 19.6,
    t1: 20.9,
    from: "pent",
    to: "site",
    color: COL.cyan,
    label: "GET /app.js",
    snd: "send",
  },
  {
    k: "packet",
    t0: 21.3,
    t1: 22.6,
    from: "site",
    to: "pent",
    color: COL.mint,
    label: "JS bundle",
    snd: "reply",
  },
  { k: "pulse", t0: 23.0, at: "assets", color: COL.dim, snd: "tick" },
  { k: "pulse", t0: 23.4, at: "backup", color: COL.dim, snd: "tick" },

  {
    k: "packet",
    t0: 27.8,
    t1: 29.2,
    from: "pent",
    to: "assets",
    color: COL.violet,
    label: "GET / (list)",
    snd: "send",
  },
  {
    k: "packet",
    t0: 29.6,
    t1: 31.0,
    from: "assets",
    to: "pent",
    color: COL.orange,
    label: "200 · ListBucketResult",
    snd: "reply",
  },
  { k: "pulse", t0: 31.0, at: "assets", color: COL.orange, snd: "gate" },

  {
    k: "packet",
    t0: 36.8,
    t1: 38.2,
    from: "pent",
    to: "backup",
    color: COL.violet,
    label: "HEAD /",
    snd: "send",
  },
  { k: "ripple", t0: 38.2, at: "backup", color: COL.amber, snd: "drop" },
  {
    k: "packet",
    t0: 38.4,
    t1: 39.6,
    from: "backup",
    to: "pent",
    color: COL.amber,
    label: "403 AccessDenied",
    snd: "bad",
  },
  { k: "pulse", t0: 39.6, at: "backup", color: COL.mint, snd: "gate" },

  {
    k: "packet",
    t0: 44.8,
    t1: 46.2,
    from: "pent",
    to: "assets",
    color: COL.cyan,
    label: "LIST (anonymous)",
    snd: "send",
  },
  {
    k: "packet",
    t0: 46.6,
    t1: 48.0,
    from: "assets",
    to: "pent",
    color: COL.orange,
    label: "2 objects · 43 MB",
    snd: "reply",
  },

  {
    k: "packet",
    t0: 53.4,
    t1: 54.8,
    from: "pent",
    to: "app",
    color: COL.cyan,
    label: "HEAD /",
    snd: "send",
  },
  {
    k: "packet",
    t0: 55.2,
    t1: 56.6,
    from: "app",
    to: "pent",
    color: COL.violet,
    label: "200 · tenant alive",
    snd: "reply",
  },
  { k: "pulse", t0: 56.6, at: "app", color: COL.violet, snd: "gate" },

  {
    k: "packet",
    t0: 63.0,
    t1: 64.6,
    from: "pent",
    to: "orphan",
    color: COL.violet,
    label: "HEAD /",
    snd: "send",
  },
  { k: "ripple", t0: 64.6, at: "orphan", color: COL.red, snd: "drop" },
  {
    k: "packet",
    t0: 64.8,
    t1: 66.2,
    from: "orphan",
    to: "pent",
    color: COL.amber,
    label: "404 NoSuchBucket",
    snd: "bad",
  },
  { k: "pulse", t0: 66.2, at: "orphan", color: COL.orange, snd: "gate" },

  { k: "pulse", t0: 69.4, at: "assets", color: COL.orange, snd: "tick" },
  { k: "pulse", t0: 69.9, at: "backup", color: COL.mint, snd: "tick" },
  { k: "pulse", t0: 70.4, at: "app", color: COL.violet, snd: "tick" },
  { k: "pulse", t0: 70.9, at: "orphan", color: COL.orange, snd: "tick" },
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

/* asset cards */
const assetCards = [...document.querySelectorAll(".asset")];
assetCards.forEach((card) => {
  const a = ASSETS.find((x) => x.id === card.dataset.asset);
  card.dataset.tip = "Jump to this asset";
  card.dataset.locked = card.querySelector(".a-note").textContent;
  card.addEventListener("click", () => {
    seek(Math.max(0, a.at - 2.5));
    audio.play("click");
  });
});
const objRows = [...document.querySelectorAll(".o-row[data-obj]")];
const reportCards = [...document.querySelectorAll(".report")];

const terminal = new Terminal($("terminal-slot"), STEPS, {
  title: "trace@kali: ~/acme — cloud",
});
const startHint = initStartHint($("viewport"), play);

const prefs = JSON.parse(localStorage.getItem("trace.prefs4") || "{}");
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
    "trace.prefs4",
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
  assetCount = $("asset-count"),
  objectCount = $("object-count"),
  studyCards = [...document.querySelectorAll(".p-card")];
const LEVELS = ["Ghost", "Low", "Noticed", "Loud", "Alarming"];
const bump = (el) => {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
};
let stage = null,
  lastAssets = -1,
  lastObjects = -1;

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

  /* asset ledger */
  let found = 0;
  assetCards.forEach((card) => {
    const a = ASSETS.find((x) => x.id === card.dataset.asset);
    const on = T >= a.at;
    if (on) found++;
    card.classList.toggle("found", on);
    card.classList.toggle("now", s.focus === a.id);
    const st = card.querySelector(".a-status"),
      note = card.querySelector(".a-note");
    const stTxt = on ? a.status : "unknown";
    const nTxt = on ? a.note : card.dataset.locked;
    if (st.textContent !== stTxt) st.textContent = stTxt;
    if (note.textContent !== nTxt) note.textContent = nTxt;
  });
  if (found !== lastAssets) {
    lastAssets = found;
    assetCount.textContent = `${found} / 4 assets`;
  }

  /* object listing */
  let objs = 0;
  objRows.forEach((row, k) => {
    const o = OBJECTS[k],
      on = T >= o.at;
    if (on) objs++;
    row.classList.toggle("found", on);
    const cells = row.children;
    const key = on ? o.key : "••••••••",
      size = on ? o.size : "—",
      date = on ? o.date : "—";
    if (cells[0].textContent !== key) cells[0].textContent = key;
    if (cells[1].textContent !== size) cells[1].textContent = size;
    if (cells[2].textContent !== date) cells[2].textContent = date;
  });
  if (objs !== lastObjects) {
    lastObjects = objs;
    objectCount.textContent = `${objs} object${objs === 1 ? "" : "s"}`;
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
  card.querySelector(".r-copy").addEventListener("click", async () => {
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
            ? "Checkpoint cleared — you can read a cloud. ✔"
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
    scene: "cloud",
    reducedMotion: REDUCED,
    cloudAt: CLOUD_AT,
    assetAt: ASSET_AT,
  });
  $("vp-mode").textContent =
    stage.mode === "3d"
      ? "LIVE BLUEPRINT · CLOUD REGION"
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
