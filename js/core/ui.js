/* Shared UI: glossary tooltips, toast, topbar, reveals, start affordance. */
import { audio } from "./audio.js";

const GLOSSARY = {
  enumeration: [
    "Enumeration",
    "Carefully listing what a target exposes — one clue at a time.",
  ],
  methodology: [
    "Methodology",
    "A fixed order of work, so you never skip a clue or guess.",
  ],
  scope: [
    "Scope",
    "The written list of systems you may test. Outside it = hands off.",
  ],
  headers: [
    "Headers",
    "Hidden ID lines a server sends with every reply: software, type, rules.",
  ],
  eol: [
    "End-of-life",
    "Software the maker stopped patching. Known holes stay open forever.",
  ],
  probe: ["Probe", "A small test packet sent to see how a system reacts."],
  filtered: [
    "Filtered",
    "A firewall silently eats your packet. No reply at all.",
  ],
  passive: [
    "Passive",
    "Gathering info without touching the target. They can\u2019t see you.",
  ],
  active: [
    "Active",
    "Touching the target directly. Every packet can be logged.",
  ],
  firewall: [
    "Firewall",
    "A gate that decides which packets pass, get refused, or vanish.",
  ],
  subdomain: [
    "Subdomain",
    "A branch of a domain, like dev.acme-corp.example. Often less guarded.",
  ],
  whois: [
    "whois",
    "A public registry lookup: who owns a domain and where it points.",
  ],
  dig: ["dig", "Ask DNS a direct question and print the raw answer."],
  nmap: [
    "nmap",
    "The classic port scanner: which doors exist, and what answers behind them.",
  ],
  port: [
    "Port",
    "A numbered door where a service listens. 445 = SMB, 22 = SSH.",
  ],
  banner: [
    "Service banner",
    "The name and version a service announces. Your next search term.",
  ],
  gateway: [
    "Gateway",
    "The edge device between the internet and the internal network.",
  ],
  foothold: [
    "Foothold",
    "Your first working access inside a target. Enumeration flips to inside-out.",
  ],
  cron: [
    "cron",
    "Linux scheduler. Its jobs reveal hidden hosts, backups and dependencies.",
  ],
  sudo: ["sudo", "Run one command as another user — usually root."],
  root: [
    "root",
    "The all-powerful Linux account. Reaching it usually ends the test.",
  ],
  kernel: [
    "Kernel",
    "The core of the OS. Its version tells you which patches are missing.",
  ],
  leastpriv: [
    "Least privilege",
    "Give each account only what it needs. One lazy rule breaks it.",
  ],
  dns: [
    "DNS",
    "The internet\u2019s phone book: it turns names into addresses.",
  ],
  resolver: [
    "Resolver",
    "The DNS server you ask. It does the walking so you don\u2019t have to.",
  ],
  ns: ["Name server", "A server that answers DNS questions for a domain."],
  registry: [
    "Registry",
    "The official database of who owns a domain. whois reads it.",
  ],
  zone: [
    "Zone",
    "The whole file of records for a domain, held on its name servers.",
  ],
  mx: ["MX record", "Name → mail server, with a priority number. Lower wins."],
  txt: [
    "TXT record",
    "Free text on a domain: mail policy, ownership tokens, service proofs.",
  ],
  cname: ["CNAME", "An alias: this name points at another name, not an IP."],
  spf: ["SPF", "A TXT list of servers allowed to send mail as this domain."],
  dmarc: [
    "DMARC",
    "A TXT policy at _dmarc.<domain>. p=none means nobody enforces spoofing.",
  ],
  axfr: [
    "AXFR",
    "A full zone transfer. Should be refused; if allowed, it dumps every record.",
  ],
  ct: [
    "Certificate transparency",
    "Public logs of every TLS certificate issued. A free subdomain list.",
  ],
  ttl: [
    "TTL",
    "How long a DNS answer may be cached. Short TTL = fast-changing infrastructure.",
  ],
  rfc1918: [
    "Private IP",
    "10.x, 172.16–31.x, 192.168.x — internal-only addresses. Seeing one publicly is a leak.",
  ],
  bucket: [
    "Bucket",
    "A named storage container in the cloud. S3, Blob and GCS all use the idea.",
  ],
  s3: [
    "S3",
    "Amazon\u2019s object storage. Buckets are addressed as name.s3.amazonaws.com.",
  ],
  listing: [
    "Listing",
    "The index of names. Readable listing is a finding on its own.",
  ],
  accessdenied: [
    "Access denied",
    "The resource exists but refuses you. Existence is still information.",
  ],
  nosuchbucket: [
    "404 NoSuchBucket",
    "The named resource is gone. A DNS record still pointing here is dangling.",
  ],
  anonymous: [
    "Anonymous login",
    "A guest door with no real password. Common on FTP, called a null session on SMB.",
  ],
  saas: [
    "SaaS",
    "Software the company rents instead of runs: Atlassian, Okta, SharePoint.",
  ],
  tenant: [
    "Tenant",
    "The company\u2019s own slice of a SaaS platform, usually acme.vendor.tld.",
  ],
  takeover: [
    "Subdomain takeover",
    "A name still points at a cloud resource nobody owns. Someone else can claim it.",
  ],
  dangling: [
    "Dangling record",
    "DNS pointing at something deprovisioned. The empty lot of the internet.",
  ],
  provider: [
    "Cloud provider",
    "The company running the platform. Their infrastructure is never your target.",
  ],
  osint: [
    "OSINT",
    "Open-source intelligence: conclusions drawn only from public material.",
  ],
  harvester: [
    "theHarvester",
    "A tool that collects names, emails and hosts from public search sources.",
  ],
  commit: [
    "Commit",
    "One saved change in a code repository. It carries an author and a timestamp.",
  ],
  metadata: [
    "Metadata",
    "Data about data: who wrote it, when, from where. Often more revealing than the content.",
  ],
  convention: [
    "Naming convention",
    "The house style for addresses, like first-initial.lastname@. A pattern, not a proof.",
  ],
  handle: [
    "Handle",
    "A public username. Record the handle and the role, not a private life.",
  ],
  breach: [
    "Breach exposure",
    "A past incident where a company\u2019s accounts appeared in leaked data.",
  ],
  dump: [
    "Password dump",
    "A stolen credential collection. Downloading one can be a crime — use aggregate checks.",
  ],
  minimization: [
    "Data minimization",
    "Collect the smallest amount that proves the point, then stop.",
  ],
  ftp: [
    "FTP",
    "File Transfer Protocol. Port 21 for commands, a second connection for the data.",
  ],
  ftps: ["FTPS", "FTP wrapped in TLS. Same protocol, encrypted."],
  sftp: ["SFTP", "Not FTP — a file subsystem of SSH on port 22."],
  controlch: [
    "Control channel",
    "The persistent connection that carries commands and reply codes.",
  ],
  datach: [
    "Data channel",
    "A separate, short-lived connection that carries listings and file bytes.",
  ],
  pasv: [
    "Passive mode",
    "The server opens a high port and waits; the client connects to it.",
  ],
  activemode: [
    "Active mode",
    "The client listens and the server connects back from port 20.",
  ],
  vsftpd: [
    "vsFTPd",
    "A common Linux FTP server. 2.3.4 shipped with a backdoor; 3.0.3 did not.",
  ],
  stor: [
    "STOR",
    "The FTP command that uploads a file. Anonymous STOR means anyone can write.",
  ],
  retr: [
    "RETR",
    "The FTP command that downloads a file. Reading a file is a separate authorization.",
  ],
  cleartext: ["Cleartext", "Unencrypted. Readable by anyone on the path."],
  marker: [
    "Marker file",
    "A tiny, harmless file you upload to prove write access — never a payload.",
  ],
  smb: [
    "SMB",
    "Server Message Block. Windows file and printer sharing on port 445.",
  ],
  cifs: ["CIFS", "An old SMB dialect name. Modern servers speak SMB 2 and 3."],
  share: ["Share", "A named folder offered over SMB, like Public or Finance."],
  nullsession: [
    "Null session",
    "An SMB session with an empty username and password. Should be refused.",
  ],
  ipc: [
    "IPC$",
    "A special share holding named pipes, not files. It is the door to RPC.",
  ],
  namedpipe: [
    "Named pipe",
    "An inter-process channel exposed through IPC$. Tools call functions through it.",
  ],
  rpc: [
    "RPC",
    "Remote Procedure Call. Ask the server to run a lookup and return the answer.",
  ],
  dialect: [
    "Dialect",
    "The SMB version negotiated at connect time: 2.0.2, 2.1, 3.0, 3.1.1.",
  ],
  signing: [
    "SMB signing",
    'A cryptographic signature on each message. "Enabled" is optional; "required" is enforced.',
  ],
  relay: [
    "Relay attack",
    "Forwarding someone else\u2019s authentication to another host. Signing required blocks it.",
  ],
  acl: ["ACL", "Access control list: who may read, write or deny a share."],
  smbclient: [
    "smbclient",
    "A command-line SMB client. -L lists shares, -N skips the password prompt.",
  ],
  smbmap: [
    "smbmap",
    "Lists shares and the permission you actually have on each one.",
  ],
  rpcclient: [
    "rpcclient",
    "Talks to SMB named pipes to enumerate users, groups and policy.",
  ],
  enum4linux: [
    "enum4linux-ng",
    "A wrapper that runs many SMB and RPC lookups in one pass.",
  ],
  domain: [
    "Domain",
    "A Windows administrative boundary. Its name shows up in SMB replies.",
  ],
  sid: [
    "SID / RID",
    "Windows identifiers. The RID at the end hints at account type and order.",
  ],
  treeconnect: [
    "TREE_CONNECT",
    "The SMB request that attaches you to one specific share.",
  ],
};

let tipEl,
  toastEl,
  toastTimer,
  tipPinned = false;

function ensureEls() {
  if (tipEl) return;
  tipEl = document.createElement("div");
  tipEl.id = "tooltip";
  tipEl.role = "tooltip";
  toastEl = document.createElement("div");
  toastEl.id = "toast";
  toastEl.setAttribute("role", "status");
  document.body.append(tipEl, toastEl);
}

export function toast(msg) {
  ensureEls();
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

function showTip(target) {
  ensureEls();
  const term = target.dataset.term,
    tip = target.dataset.tip;
  if (term && GLOSSARY[term])
    tipEl.innerHTML = `<strong>${GLOSSARY[term][0]}</strong>${GLOSSARY[term][1]}`;
  else if (tip) tipEl.textContent = tip;
  else return;
  tipEl.classList.add("show");
  const r = target.getBoundingClientRect(),
    t = tipEl.getBoundingClientRect();
  const x = Math.min(
    Math.max(8, r.left + r.width / 2 - t.width / 2),
    innerWidth - t.width - 8,
  );
  let y = r.top - t.height - 10;
  if (y < 68) y = r.bottom + 10;
  tipEl.style.left = x + "px";
  tipEl.style.top = y + "px";
}
function hideTip() {
  if (tipEl) {
    tipEl.classList.remove("show");
    tipPinned = false;
  }
}

export function initTooltips() {
  ensureEls();
  const sel = "[data-term],[data-tip]";
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest(sel);
    if (t) showTip(t);
  });
  document.addEventListener("mouseout", (e) => {
    if (e.target.closest(sel) && !tipPinned) hideTip();
  });
  document.addEventListener("focusin", (e) => {
    const t = e.target.closest(sel);
    if (t) showTip(t);
  });
  document.addEventListener("focusout", hideTip);
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-term]");
    if (t) {
      e.preventDefault();
      tipPinned = true;
      showTip(t);
    } else if (!e.target.closest("#tooltip")) hideTip();
  });
  addEventListener("scroll", hideTip, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideTip();
  });
}

export function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    els.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  els.forEach((el) => io.observe(el));
}

/* Big, honest start affordance: nothing runs until the learner asks. */
export function initStartHint(viewport, onStart) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "vp-start";
  btn.className = "vp-start";
  btn.setAttribute("aria-label", "Start the simulation");
  btn.innerHTML = `<span class="vp-start-ring"><svg class="icon"><use href="#i-play"/></svg></span>
    <span class="vp-start-text"><strong>Press play to begin</strong>
    <small>Nothing runs until you start it — look around first.</small></span>`;
  viewport.appendChild(btn);
  btn.addEventListener("click", () => {
    audio.play("click");
    onStart();
  });
  let hidden = false;
  return {
    update(playing, T) {
      const shouldHide = playing || T > 0.05;
      if (shouldHide === hidden) return;
      hidden = shouldHide;
      btn.classList.toggle("gone", hidden);
      btn.tabIndex = hidden ? -1 : 0;
    },
  };
}

export function initTopbar() {
  const soundBtn = document.getElementById("sound-toggle");
  const soundLbl = document.getElementById("sound-label");
  const soundIco = document.getElementById("sound-icon");
  const fsBtn = document.getElementById("fs-toggle");
  const fsIco = document.getElementById("fs-icon");

  const paintSound = () => {
    const on = !audio.muted;
    soundBtn.setAttribute("aria-pressed", on);
    soundLbl.textContent = on ? "Sound on" : "Sound off";
    soundIco.setAttribute("href", on ? "#i-sound" : "#i-mute");
  };
  paintSound();
  soundBtn.addEventListener("click", () => {
    audio.setMuted(!audio.muted);
    paintSound();
    if (!audio.muted) audio.play("click");
  });

  const paintFs = () => {
    const full = !!document.fullscreenElement;
    fsIco.setAttribute("href", full ? "#i-compress" : "#i-expand");
    fsBtn.setAttribute(
      "aria-label",
      full ? "Exit fullscreen" : "Enter fullscreen",
    );
    fsBtn.dataset.tip = full ? "Exit fullscreen" : "Fullscreen";
  };
  fsBtn.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement)
        await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      toast("Fullscreen is blocked in this browser.");
    }
  });
  document.addEventListener("fullscreenchange", paintFs);

  document
    .getElementById("sb-open")
    .addEventListener("click", () => document.body.classList.add("nav-open"));
  document
    .getElementById("scrim")
    .addEventListener("click", () =>
      document.body.classList.remove("nav-open"),
    );
  document.addEventListener("pointerdown", () => audio.unlock(), {
    once: true,
  });
}
