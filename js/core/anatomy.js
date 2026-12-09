/* Command anatomy: decode every token of the current command, live.
   Auto-mounts under the stage if the page has no #anatomy slot. */

const GLOBAL = {
  "|": "pipe — feed this output into the next command",
  ";": "then — run a second command after the first",
  whois: "read the domain\u2019s public registration record",
  dig: "ask DNS a direct question",
  nmap: "scan ports and services",
  curl: "fetch a URL from the command line",
  jq: "parse and pull fields out of JSON",
  sort: "order the lines",
  grep: "keep only matching lines",
  head: "show the first lines",
  ps: "list running processes",
  cat: "print a file",
  uname: "print system / kernel info",
  sudo: "act as another user",
  "+short": "answer only — no header noise",
  "+noall": "hide every output section",
  "+answer": "show just the answer section",
  A: "record type A — name to IPv4 address",
  AAAA: "record type AAAA — name to IPv6 address",
  MX: "record type MX — where mail is delivered",
  TXT: "record type TXT — policy and ownership text",
  NS: "record type NS — which servers hold the zone",
  SOA: "record type SOA — zone authority and freshness",
  CNAME: "record type CNAME — an alias to another name",
  AXFR: "full zone transfer — asks for every record at once",
  "-u": "unique — drop duplicate lines",
  "-o": "only the matching part, not the whole line",
  "-sI": "silent + headers only (HEAD request)",
  "-Pn": "skip the ping check — treat the host as up",
  "-p": "choose which ports to scan",
  "-sV": "ask each open port for its service and version",
  "-ef": "every process, full listing",
  "--forest": "draw the parent/child process tree",
  "--max-time": "give up after this many seconds",
};

const BY_CMD = {
  curl: { "-s": "silent — hide the progress bar" },
  jq: { "-r": "raw — print values without quotes" },
  sudo: { "-l": "list what this user is allowed to run" },
  uname: { "-r": "release — print the kernel version" },
  sort: { "-u": "unique — drop duplicate lines" },
};

const isUrl = (t) => /^['"]?https?:\/\//.test(t);
const isHost = (t) =>
  /^[a-z0-9_%-]+(\.[a-z0-9_-]+)+\.?$/i.test(t.replace(/^['"]|['"]$/g, ""));
const isIp = (t) => /^(\d{1,3}\.){3}\d{1,3}(\/\d+)?$/.test(t);
const isPath = (t) => /^\/[\w./-]+$/.test(t);

function meaning(tok, cmd) {
  const bare = tok.replace(/^['"]|['"]$/g, "");
  if (BY_CMD[cmd]?.[tok]) return BY_CMD[cmd][tok];
  if (GLOBAL[tok]) return GLOBAL[tok];
  if (tok.startsWith("@"))
    return "ask this server directly — skip the resolver";
  if (isUrl(tok)) return "the address being requested";
  if (isIp(bare)) return "target address";
  if (isHost(bare)) return "target name";
  if (isPath(bare)) return "file to read";
  if (/^[\d,]+$/.test(bare)) return "port list / number";
  if (bare.startsWith("-") || bare.startsWith("+"))
    return "option — changes how the tool behaves";
  if (tok.startsWith("'") || tok.startsWith('"'))
    return "quoted value — passed through as-is";
  return "argument";
}

/* split on spaces but keep quoted strings whole */
const tokenize = (cmd) => cmd.match(/(?:[^\s'"]+|'[^']*'|"[^"]*")+/g) || [];

export function initAnatomy(steps) {
  let host = document.getElementById("anatomy");
  if (!host) {
    host = document.createElement("section");
    host.id = "anatomy";
    host.className = "anatomy reveal in";
    host.setAttribute("aria-label", "Command anatomy");
    const anchor =
      document.querySelector(".feed-wrap") || document.querySelector("#study");
    anchor?.parentNode.insertBefore(host, anchor);
  }
  host.innerHTML = `<div class="sec-head"><p class="kicker">Command anatomy</p>
    <span class="sec-note">what each piece of the command means</span></div>
    <div class="anatomy-row" id="anatomy-row"></div>`;
  const row = host.querySelector("#anatomy-row");
  let last = "";

  return {
    render(T) {
      let owner = null;
      for (const s of steps) if (s.term && s.start <= T) owner = s;
      const cmd = owner ? owner.term.cmd : "";
      if (cmd === last) return;
      last = cmd;
      if (!cmd) {
        row.innerHTML =
          '<span class="anatomy-idle">Waiting for the first command…</span>';
        return;
      }
      if (cmd.startsWith("#")) {
        row.innerHTML = `<span class="tok comment"><code>#</code><em>a comment — a note for you, never sent anywhere</em></span>`;
        return;
      }
      const first = tokenize(cmd)[0];
      row.innerHTML = tokenize(cmd)
        .map((t, i) => {
          const cls = t === "|" || t === ";" ? " pipe" : i === 0 ? " lead" : "";
          const shown = t.length > 46 ? t.slice(0, 44) + "…" : t;
          return `<span class="tok${cls}"><code>${shown.replace(/</g, "&lt;")}</code><em>${meaning(t, first)}</em></span>`;
        })
        .join("");
    },
  };
}
