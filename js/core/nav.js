/* Sidebar + pager. Ship a lesson by giving its NAV item an href. */
import { toast } from "./ui.js";
import { audio } from "./audio.js";

const NAV = [
  {
    id: "intro",
    label: "Introduction",
    icon: "i-compass",
    items: [
      { label: "Enumeration Principles", href: "index.html" },
      {
        label: "Enumeration Methodology",
        href: "pages/enumeration-methodology.html",
      },
    ],
  },
  {
    id: "infra",
    label: "Infrastructure-Based",
    icon: "i-globe",
    items: [
      { label: "Domain Information", href: "pages/domain-information.html" },
      { label: "Cloud Resources", href: "pages/cloud-resources.html" },
      { label: "Staff", href: "pages/staff.html" },
    ],
  },
  {
    id: "host",
    label: "Host-Based",
    icon: "i-server",
    items: [
      { label: "FTP", href: "pages/ftp.html" },
      { label: "SMB", href: "pages/smb.html" },
      { label: "NFS", href: "pages/nfs.html" },
      { label: "DNS", href: "pages/dns.html" },
      { label: "SMTP", href: "pages/smtp.html" },
      { label: "IMAP / POP3", href: "pages/imap-pop3.html" },
      { label: "SNMP", href: "pages/snmp.html" },
      { label: "MySQL", href: "pages/mysql.html" },
      { label: "MSSQL", href: "pages/mssql.html" },
      { label: "Oracle TNS", href: "pages/oracle-tns.html" },
      { label: "IPMI", href: "pages/ipmi.html" },
    ],
  },
  {
    id: "remote",
    label: "Remote Management",
    icon: "i-term",
    items: [
      { label: "Linux Remote Management Protocols" },
      { label: "Windows Remote Management Protocols" },
    ],
  },
  {
    id: "labs",
    label: "Skills Assessment",
    icon: "i-flask",
    items: [
      { label: "Footprinting Lab 1", badge: "easy" },
      { label: "Footprinting Lab 2", badge: "easy" },
      { label: "Footprinting Lab 3", badge: "medium" },
      { label: "Footprinting Lab 4", badge: "medium" },
      { label: "Footprinting Lab 5", badge: "hard" },
    ],
  },
];

const inPages = location.pathname.includes("/pages/");
const hrefFor = (h) =>
  inPages ? (h.startsWith("pages/") ? "./" + h.slice(6) : "../" + h) : "./" + h;
const baseName = (h) => h.split("/").pop();
const FLAT = NAV.flatMap((g) => g.items);

function chip(cls, icon, text) {
  const s = document.createElement("span");
  s.className = "chip " + cls;
  s.innerHTML = `<svg class="icon"><use href="#${icon}"/></svg>${text}`;
  return s;
}

/* Prev/next cards follow NAV, so older pages never show a stale "in the lab" lock. */
function wirePager() {
  const here = location.pathname.split("/").pop() || "index.html";
  const idx = FLAT.findIndex((it) => it.href && baseName(it.href) === here);
  if (idx < 0) return;

  const nextEl = document.getElementById("next-lesson");
  const next = FLAT[idx + 1];
  if (nextEl && next) {
    const el = nextEl.cloneNode(true); // drop any earlier "locked" handler
    nextEl.replaceWith(el);
    const old = el.querySelector(".chip");
    if (next.href) {
      el.href = hrefFor(next.href);
      el.classList.remove("locked");
      old?.replaceWith(chip("go-chip", "i-arrow", "Start lesson"));
    } else {
      el.href = "#";
      el.classList.add("locked");
      old?.replaceWith(chip("lock-chip", "i-lock", "In the lab"));
      el.addEventListener("click", (e) => {
        e.preventDefault();
        toast(
          `\u201C${next.label}\u201D is being built — it lights up here when it ships.`,
        );
        audio.play("click");
      });
    }
  }

  const prevEl = document.querySelector(".next-card.prev");
  const prev = FLAT[idx - 1];
  if (prevEl && prev?.href) prevEl.href = hrefFor(prev.href);
}

export function initNav() {
  const tree = document.getElementById("nav-tree");
  const here = location.pathname.split("/").pop() || "index.html";
  const openSet = new Set(
    JSON.parse(localStorage.getItem("trace.nav.open") || "null") || ["intro"],
  );
  let total = 0,
    done = 0,
    num = 0;

  NAV.forEach((group) => {
    const g = document.createElement("div");
    g.className = "nav-group";
    g.dataset.gid = group.id;
    if (group.items.some((it) => it.href && baseName(it.href) === here))
      openSet.add(group.id);
    if (openSet.has(group.id)) g.classList.add("open");

    const head = document.createElement("button");
    head.className = "ng-head";
    head.setAttribute("aria-expanded", g.classList.contains("open"));
    head.dataset.tip = group.label;
    head.innerHTML = `<svg class="icon"><use href="#${group.icon}"/></svg><span>${group.label}</span><svg class="icon chev"><use href="#i-chev"/></svg>`;
    head.addEventListener("click", () => {
      if (document.body.classList.contains("nav-rail") && innerWidth > 900) {
        document.body.classList.remove("nav-rail");
        localStorage.setItem("trace.nav.rail", "0");
        g.classList.add("open");
      } else g.classList.toggle("open");
      head.setAttribute("aria-expanded", g.classList.contains("open"));
      localStorage.setItem(
        "trace.nav.open",
        JSON.stringify(
          [...document.querySelectorAll(".nav-group.open")].map(
            (el) => el.dataset.gid,
          ),
        ),
      );
      audio.play("click");
    });

    const body = document.createElement("div");
    body.className = "ng-body";
    const ul = document.createElement("ul");
    group.items.forEach((it) => {
      num++;
      total++;
      const active = it.href && baseName(it.href) === here;
      if (it.href) done++;
      const li = document.createElement("li");
      const el = document.createElement(it.href ? "a" : "button");
      el.className =
        "nav-item" + (active ? " active" : "") + (it.href ? "" : " soon");
      el.dataset.label = it.label.toLowerCase();
      if (it.href) {
        el.href = hrefFor(it.href);
        if (active) el.setAttribute("aria-current", "page");
      }
      el.innerHTML =
        `<span class="n">${String(num).padStart(2, "0")}</span><span class="lbl">${it.label}</span>` +
        (it.badge ? `<span class="badge ${it.badge}">${it.badge}</span>` : "") +
        (it.href
          ? active
            ? '<svg class="icon lock" style="color:var(--cyan)"><use href="#i-check"/></svg>'
            : ""
          : '<svg class="icon lock"><use href="#i-lock"/></svg>');
      if (!it.href)
        el.addEventListener("click", () => {
          toast(
            `\u201C${it.label}\u201D is being built — it lights up here when it ships.`,
          );
          audio.play("click");
        });
      else
        el.addEventListener("click", () =>
          document.body.classList.remove("nav-open"),
        );
      li.appendChild(el);
      ul.appendChild(li);
    });
    body.appendChild(ul);
    g.append(head, body);
    tree.appendChild(g);
  });

  const empty = document.createElement("p");
  empty.className = "nav-empty";
  empty.hidden = true;
  empty.textContent = "No lessons match.";
  tree.appendChild(empty);

  document.getElementById("nav-progress-text").textContent =
    `${done} / ${total}`;
  requestAnimationFrame(() => {
    document.getElementById("nav-progress-bar").style.width =
      (done / total) * 100 + "%";
  });

  document.getElementById("nav-filter").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    let any = false;
    document.querySelectorAll(".nav-group").forEach((g) => {
      let hits = 0;
      g.querySelectorAll(".nav-item").forEach((it) => {
        const show = !q || it.dataset.label.includes(q);
        it.parentElement.hidden = !show;
        if (show) hits++;
      });
      g.hidden = q && !hits;
      if (q && hits) g.classList.add("open");
      if (hits) any = true;
    });
    empty.hidden = any;
  });

  if (localStorage.getItem("trace.nav.rail") === "1" && innerWidth > 900)
    document.body.classList.add("nav-rail");
  document.getElementById("sb-toggle").addEventListener("click", () => {
    if (innerWidth <= 900) {
      document.body.classList.remove("nav-open");
      return;
    }
    const rail = document.body.classList.toggle("nav-rail");
    localStorage.setItem("trace.nav.rail", rail ? "1" : "0");
    document.getElementById("sb-toggle").dataset.tip = rail
      ? "Expand sidebar"
      : "Collapse sidebar";
    audio.play("click");
  });

  setTimeout(wirePager, 0);
}
