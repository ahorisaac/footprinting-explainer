/* Shared UI: glossary tooltips, toast, topbar, reveals, start affordance.
   Glossary rule: abbreviations expand FIRST, then explain in one plain line. */
import { audio } from "./audio.js";

const GLOSSARY = {
  /* --- method --- */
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
  osint: [
    "OSINT — Open-Source Intelligence",
    "Conclusions drawn only from public material.",
  ],
  minimization: [
    "Data minimization",
    "Collect the smallest amount that proves the point, then stop.",
  ],
  passive: [
    "Passive",
    "Gathering info without touching the target. They can\u2019t see you.",
  ],
  active: [
    "Active",
    "Touching the target directly. Every packet can be logged.",
  ],
  probe: ["Probe", "A small test packet sent to see how a system reacts."],
  metadata: ["Metadata", "Data about data: who wrote it, when, from where."],
  banner: [
    "Service banner",
    "The name and version a service announces. Your next search term.",
  ],
  marker: [
    "Marker file",
    "A tiny, harmless file you upload to prove write access — never a payload.",
  ],

  /* --- network basics --- */
  ip: ["IP — Internet Protocol", "The address a packet is sent to."],
  tcp: [
    "TCP — Transmission Control Protocol",
    "A connection-based transport. It confirms delivery and can stream large answers.",
  ],
  udp: [
    "UDP — User Datagram Protocol",
    "A fire-and-forget transport. One small packet out, one small packet back.",
  ],
  port: [
    "Port",
    "A numbered door where a service listens. 25 = SMTP, 53 = DNS, 445 = SMB.",
  ],
  firewall: [
    "Firewall",
    "A gate that decides which packets pass, get refused, or vanish.",
  ],
  filtered: [
    "Filtered",
    "A firewall silently eats your packet. No reply at all.",
  ],
  gateway: [
    "Gateway",
    "The edge device between the internet and the internal network.",
  ],
  nat: [
    "NAT — Network Address Translation",
    "Many private machines sharing one public address.",
  ],
  rfc1918: [
    "Private IP (RFC 1918)",
    "10.x, 172.16–31.x, 192.168.x — internal-only addresses. Seeing one publicly is a leak.",
  ],
  cleartext: ["Cleartext", "Unencrypted. Readable by anyone on the path."],
  tls: [
    "TLS — Transport Layer Security",
    "The encryption layer behind HTTPS, FTPS and STARTTLS.",
  ],

  /* --- DNS --- */
  dns: [
    "DNS — Domain Name System",
    "The internet\u2019s phone book: it turns names into addresses. Port 53.",
  ],
  resolver: [
    "Resolver",
    "The DNS server you ask. It does the walking so you don\u2019t have to.",
  ],
  authoritative: [
    "Authoritative server",
    "The name server that actually holds a zone\u2019s records.",
  ],
  ns: [
    "NS — Name Server record",
    "Delegates a zone to a server. Tells you where the truth lives.",
  ],
  registry: [
    "Registry",
    "The official database of who owns a domain. whois reads it.",
  ],
  zone: [
    "Zone",
    "The whole file of records for a domain, held on its name servers.",
  ],
  soa: [
    "SOA — Start of Authority",
    "The zone\u2019s header: primary server, contact, serial and timers.",
  ],
  arec: ["A — Address record", "Name → IPv4 address."],
  mx: [
    "MX — Mail Exchanger record",
    "Name → mail server, with a priority number. Lower wins.",
  ],
  txt: [
    "TXT — Text record",
    "Free text on a domain: mail policy, ownership tokens, service proofs.",
  ],
  cname: [
    "CNAME — Canonical Name",
    "An alias: this name points at another name, not an IP.",
  ],
  srv: [
    "SRV — Service record",
    "Names the host and port of a service. Often reveals Active Directory.",
  ],
  axfr: [
    "AXFR — Full Zone Transfer",
    "Copies every record in a zone. Must be restricted to secondary servers.",
  ],
  ct: [
    "CT — Certificate Transparency",
    "Public logs of every TLS certificate issued. A free subdomain list.",
  ],
  ttl: ["TTL — Time To Live", "How long an answer may be cached."],
  subdomain: [
    "Subdomain",
    "A branch of a domain, like dev.acme-corp.example. Often less guarded.",
  ],
  whois: [
    "whois",
    "A public registry lookup: who owns a domain and where it points.",
  ],
  dig: [
    "dig — Domain Information Groper",
    "Ask DNS a direct question and print the raw answer.",
  ],
  chaos: [
    "CHAOS class",
    "A legacy DNS query class used for server metadata like version.bind.",
  ],
  versionbind: [
    "version.bind",
    "A CHAOS-class TXT name many servers answer with their software version.",
  ],
  nsid: [
    "NSID — Name Server Identifier",
    "An optional identifier a server returns. Sometimes leaks a node name.",
  ],
  recursion: [
    "Recursion",
    "A server resolving names outside its own zones on your behalf.",
  ],
  openresolver: [
    "Open resolver",
    "A DNS server that recurses for anyone. It can be abused to amplify traffic.",
  ],
  amplification: [
    "Amplification attack",
    "A small spoofed query produces a huge reply sent to a victim. Never test this.",
  ],
  dnssec: [
    "DNSSEC — DNS Security Extensions",
    "Signs records so answers can be verified. It also makes zone names walkable.",
  ],
  nsec: [
    "NSEC — Next Secure record",
    "Proves a name does not exist by naming the next one. That chain can be walked.",
  ],
  nsec3: [
    "NSEC3",
    "Hashes the names in that chain, so walking no longer reveals readable hosts.",
  ],
  zonewalk: [
    "Zone walking",
    "Following NSEC links to list every name in a signed zone.",
  ],
  cachesnoop: [
    "Cache snooping",
    "Querying with +norecurse to see what a server already has cached.",
  ],
  norecurse: [
    "+norecurse",
    "Answer only from your own data or cache. Do not go ask anyone.",
  ],
  brute: [
    "Brute-force subdomain search",
    "Trying a wordlist of names. Effective, and very loud in their logs.",
  ],

  /* --- mail (SMTP) --- */
  smtp: [
    "SMTP — Simple Mail Transfer Protocol",
    "How mail servers hand messages to each other. Port 25.",
  ],
  esmtp: [
    "ESMTP — Extended SMTP",
    "Modern SMTP. EHLO instead of HELO, and the server lists the extensions it supports.",
  ],
  mta: [
    "MTA — Mail Transfer Agent",
    "The server that moves mail between domains. Postfix, Exim, Exchange.",
  ],
  mua: [
    "MUA — Mail User Agent",
    "Your mail client. It submits to a server rather than delivering directly.",
  ],
  submission: [
    "Submission (port 587)",
    "The authenticated door for clients sending mail. TLS and login are required here.",
  ],
  smtps: [
    "SMTPS (port 465)",
    "Implicit TLS: encryption starts before any SMTP greeting.",
  ],
  starttls: [
    "STARTTLS",
    "An SMTP command that upgrades a plain connection to TLS. Optional unless enforced.",
  ],
  ehlo: [
    "EHLO — Extended HELO",
    "Your greeting. The reply lists every extension the server supports.",
  ],
  helo: [
    "HELO",
    "The original SMTP greeting. Still accepted, but it hides the extension list.",
  ],
  vrfy: [
    "VRFY — Verify",
    "Asks whether a mailbox exists. Most modern servers disable it.",
  ],
  expn: [
    "EXPN — Expand",
    "Asks for the members of a mailing list. Usually disabled too.",
  ],
  rcpt: [
    "RCPT TO",
    "Names a recipient. The accept/reject answer is the reliable user-enumeration signal.",
  ],
  mailfrom: [
    "MAIL FROM",
    "Sets the envelope sender — the return path, not the address the reader sees.",
  ],
  envelope: [
    "Envelope",
    "The MAIL FROM / RCPT TO pair the server actually routes on.",
  ],
  header: [
    "Header",
    "The From:, To: and Subject: lines inside the message. They can say anything.",
  ],
  openrelay: [
    "Open relay",
    "A mail server that forwards mail for anyone to anywhere. Spammers love it.",
  ],
  authplain: [
    "AUTH PLAIN / LOGIN",
    "Login mechanisms that send credentials in a reversible encoding. Safe only inside TLS.",
  ],
  pipelining: [
    "PIPELINING",
    "Lets a client send several commands before reading the replies. Faster, and louder.",
  ],
  swaks: [
    "swaks — Swiss Army Knife for SMTP",
    "A scriptable SMTP client. --quit-after stops the conversation at a chosen stage.",
  ],
  smtpuserenum: [
    "smtp-user-enum",
    "Tries VRFY, EXPN or RCPT against a wordlist of names.",
  ],
  code220: [
    "220",
    "Service ready. The banner arrives with it, and again after STARTTLS.",
  ],
  code221: ["221", "Closing the connection. Sent after QUIT."],
  code250: ["250", 'Requested action completed. "Yes" in most SMTP answers.'],
  code252: [
    "252",
    "Cannot verify the user, but will accept the message. A soft yes.",
  ],
  code354: [
    "354",
    "Start mail input. The server is ready for the message body — we never send one.",
  ],
  code502: [
    "502",
    "Command not implemented. VRFY and EXPN are usually switched off this way.",
  ],
  code550: [
    "550",
    'Mailbox unavailable. "User unknown" here means that address does not exist.',
  ],
  code554: [
    "554",
    'Transaction failed. "Relay access denied" is a working control.',
  ],
  dkim: [
    "DKIM — DomainKeys Identified Mail",
    "A signature over the message that proves the domain authorised it.",
  ],
  spf: [
    "SPF — Sender Policy Framework",
    "A TXT list of servers allowed to send mail as this domain.",
  ],
  dmarc: [
    "DMARC — Domain-based Message Authentication, Reporting and Conformance",
    "A TXT policy at _dmarc.<domain>. p=none means nobody enforces spoofing.",
  ],

  /* --- cloud & people --- */
  s3: [
    "S3 — Simple Storage Service",
    "Amazon\u2019s object storage. Buckets live at name.s3.amazonaws.com.",
  ],
  bucket: ["Bucket", "A named storage container in the cloud."],
  saas: [
    "SaaS — Software as a Service",
    "Software the company rents instead of runs.",
  ],
  tenant: ["Tenant", "The company\u2019s own slice of a SaaS platform."],
  provider: [
    "Cloud provider",
    "The company running the platform. Their infrastructure is never your target.",
  ],
  listing: [
    "Listing",
    "The index of names. A readable listing is a finding on its own.",
  ],
  accessdenied: [
    "Access denied",
    "The resource exists but refuses you. Existence is still information.",
  ],
  dangling: ["Dangling record", "DNS pointing at something deprovisioned."],
  takeover: [
    "Subdomain takeover",
    "A name points at a cloud resource nobody owns.",
  ],
  harvester: [
    "theHarvester",
    "Collects names, emails and hosts from public search sources.",
  ],
  commit: [
    "Commit",
    "One saved change in a repository. It carries an author and a timestamp.",
  ],
  convention: [
    "Naming convention",
    "The house style for addresses. A pattern, not a proof.",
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
    "A stolen credential collection. Downloading one can be a crime.",
  ],

  /* --- file services --- */
  ftp: [
    "FTP — File Transfer Protocol",
    "Port 21 carries commands; a second connection carries the data.",
  ],
  ftps: [
    "FTPS — FTP over TLS",
    "The same FTP protocol, wrapped in encryption.",
  ],
  sftp: [
    "SFTP — SSH File Transfer Protocol",
    "Not FTP at all: a file subsystem of SSH on port 22.",
  ],
  controlch: [
    "Control channel",
    "The persistent connection carrying commands and reply codes.",
  ],
  datach: [
    "Data channel",
    "A short-lived connection carrying listings and file bytes.",
  ],
  pasv: [
    "PASV — Passive mode",
    "The server opens a high port and waits; the client connects to it.",
  ],
  vsftpd: [
    "vsFTPd — very secure FTP daemon",
    "A common Linux FTP server. 2.3.4 shipped with a backdoor; 3.0.3 did not.",
  ],
  stor: ["STOR — Store", "The FTP command that uploads a file."],
  retr: [
    "RETR — Retrieve",
    "The FTP command that downloads a file. That needs its own authorization.",
  ],
  anonymous: ["Anonymous login", "A guest door with no real password."],
  smb: [
    "SMB — Server Message Block",
    "Windows file and printer sharing on port 445.",
  ],
  share: ["Share", "A named folder offered over the network."],
  nullsession: [
    "Null session",
    "A session opened with an empty username and password. Should be refused.",
  ],
  ipc: [
    "IPC$ — Inter-Process Communication share",
    "Holds named pipes, not files. It is the door to RPC.",
  ],
  namedpipe: ["Named pipe", "An inter-process channel exposed through IPC$."],
  signing: [
    "SMB signing",
    'A signature on each message. "Enabled" is optional; "required" is enforced.',
  ],
  relay: [
    "Relay attack",
    "Forwarding someone else\u2019s authentication onward. Required signing blocks it.",
  ],
  acl: ["ACL — Access Control List", "Who may read, write or deny a resource."],
  smbmap: [
    "smbmap",
    "Lists shares and the permission you actually hold on each.",
  ],
  rpcclient: [
    "rpcclient",
    "Talks to SMB named pipes to enumerate users, groups and policy.",
  ],
  nfs: [
    "NFS — Network File System",
    "Lets a Unix machine use a remote folder as if it were local. Port 2049.",
  ],
  rpc: [
    "RPC — Remote Procedure Call",
    "Ask a remote program to run a function and return the answer.",
  ],
  rpcbind: [
    "rpcbind / portmapper",
    "The switchboard on port 111 that tells you which port each RPC program uses.",
  ],
  export: [
    "Export",
    "A folder the NFS server offers, plus the hosts allowed to mount it.",
  ],
  authsys: [
    "AUTH_SYS (formerly AUTH_UNIX)",
    "The client states its UID and GID. The server believes it.",
  ],
  uid: ["UID — User Identifier", "The number Unix uses for a user."],
  rootsquash: [
    "root_squash",
    "Maps a connecting root (UID 0) to an unprivileged user. The safe default.",
  ],
  norootsquash: [
    "no_root_squash",
    "Lets a connecting root stay root on the share.",
  ],
  nfsv4: [
    "NFSv4",
    "Newer NFS: one port, real authentication options, user-name mapping.",
  ],
  readonly: [
    "Read-only mount (-o ro)",
    "Attaches the share so nothing can be written.",
  ],

  /* --- directory & tooling --- */
  ad: [
    "AD — Active Directory",
    "Windows domain services. Its SRV records advertise domain controllers.",
  ],
  dc: [
    "DC — Domain Controller",
    "The server that authenticates a Windows domain.",
  ],
  ldap: [
    "LDAP — Lightweight Directory Access Protocol",
    "The directory query protocol behind Active Directory. Port 389.",
  ],
  nmap: [
    "nmap — Network Mapper",
    "The classic port scanner: which doors exist, and what answers behind them.",
  ],
  sudo: [
    "sudo — substitute user do",
    "Run one command as another user, usually root.",
  ],
  root: ["root", "The all-powerful Unix account. UID 0."],
  kernel: [
    "Kernel",
    "The core of the OS. Its version tells you which patches are missing.",
  ],
  eol: [
    "EOL — End Of Life",
    "Software the maker stopped patching. Known holes stay open forever.",
  ],
  leastpriv: ["Least privilege", "Give each account only what it needs."],
  foothold: ["Foothold", "Your first working access inside a target."],
  cron: [
    "cron",
    "The Unix scheduler. Its jobs reveal hidden hosts and dependencies.",
  ],
  headers: ["Headers", "Hidden ID lines a server sends with every reply."],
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
