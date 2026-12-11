/* Live Blueprint v13 — Three.js stage + graceful SVG fallback.
   Scenes: edge · tower · domain · cloud · staff · ftp · smb · nfs · dns · smtp · mail · snmp · mysql.
   One rAF loop. Every visual is a pure function of timeline T (scrub-safe).
   Drift = ambient life (on). Orbit = camera spin (off). Playback is user-started. */

const C = {
  blue: 0x2d7dff,
  cyan: 0x2ce8d5,
  violet: 0x9d7bff,
  mint: 0x46f2a6,
  amber: 0xffc24d,
  orange: 0xff8a3d,
  red: 0xff5470,
  ice: 0xe9f4ff,
  abyss: 0x04090f,
  panel: 0x14293d,
  raise: 0x1b3a57,
  dim: 0x6b87a6,
};
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.max(0, Math.min(1, t));

export const LAYERS = [
  { id: "L1", short: "PRESENCE", color: C.cyan },
  { id: "L2", short: "GATEWAY", color: C.blue },
  { id: "L3", short: "SERVICES", color: C.mint },
  { id: "L4", short: "PROCESSES", color: C.violet },
  { id: "L5", short: "PRIVILEGES", color: C.amber },
  { id: "L6", short: "OS", color: C.ice },
];
export const LEAVES = [
  { id: "www", color: C.cyan },
  { id: "mail", color: C.mint },
  { id: "vpn", color: C.blue },
  { id: "dev", color: C.amber },
  { id: "staging", color: C.violet },
  { id: "backup", color: C.orange },
];
export const PEOPLE = [
  { id: "lead", color: C.ice, role: "IT LEAD" },
  { id: "ops", color: C.cyan, role: "OPS" },
  { id: "dev", color: C.violet, role: "DEV" },
  { id: "support", color: C.mint, role: "BOT" },
];
export const SHARES = [
  { id: "public", color: C.mint, label: "PUBLIC" },
  { id: "finance", color: C.red, label: "FINANCE" },
  { id: "ipc", color: C.violet, label: "IPC$" },
];
export const EXPORTS = [
  { id: "share", color: C.mint, label: "/srv/share" },
  { id: "backup", color: C.amber, label: "/srv/backup" },
  { id: "home", color: C.orange, label: "/home" },
];
export const BRANCHES = [
  { id: "sys", short: "system", color: C.cyan },
  { id: "ifc", short: "interfaces", color: C.blue },
  { id: "ip", short: "ip", color: C.orange },
  { id: "tcp", short: "tcp", color: C.mint },
  { id: "host", short: "host", color: C.violet },
];

/* Anchor tables first: SCENES reads them while building labels. */
const A_STAFF = {
  lead: [5.4, 4.6, -0.4],
  ops: [3.2, 2.8, 0.2],
  dev: [5.4, 2.8, -0.6],
  support: [7.6, 2.8, 0.2],
};
const A_LEAF = {
  www: [1.95, 4.7, -0.2],
  mail: [2.9, 5.65, -0.9],
  vpn: [4.2, 6.0, -0.4],
  dev: [5.5, 5.65, -1.0],
  staging: [6.45, 4.7, -0.3],
  backup: [6.8, 3.4, -0.8],
};
const A_CLOUD = {
  assets: [3.0, 1.1, 1.0],
  backup: [5.6, 1.1, 0.2],
  app: [3.6, 4.6, -0.5],
  orphan: [7.4, 4.6, -0.6],
};
const A_SMB = {
  public: [3.4, 4.4, -0.4],
  finance: [6.2, 4.8, -0.7],
  ipc: [8.8, 4.2, -0.4],
};
const A_NFS = {
  share: [3.6, 4.9, -0.6],
  backup: [6.4, 5.3, -0.9],
  home: [9.0, 4.7, -0.5],
};
const A_SNMP = {
  sys: [1.8, 6.0, -0.3],
  ifc: [3.6, 6.8, -0.7],
  ip: [5.4, 6.9, -0.5],
  tcp: [7.2, 6.3, -0.6],
  host: [8.8, 5.2, -0.5],
};

const SCENES = {
  edge: {
    cam: [0, 7.2, 16.5],
    tgt: [0.6, 1.8, 0],
    anchors: {
      pent: [-6.2, 1.35, 1.6],
      web: [6, 1.9, 1.5],
      fw: [3.05, 1.6, 0.6],
      rec: [0.4, 5.0, -4.2],
      ghost: [8.8, 1.2, -1.9],
    },
    labels: [
      { id: "pent", p: [-6.2, 3.0, 1.6], t: "PENTESTER", c: C.cyan },
      { id: "web", p: [6, 3.3, 1.5], t: "ACME WEB", c: C.mint },
      { id: "fw", p: [3.4, 3.2, 1.2], t: "FIREWALL", c: C.amber },
      { id: "rec", p: [0.4, 6.4, -4.2], t: "PUBLIC RECORDS", c: C.violet },
      { id: "ghost", p: [8.8, 2.6, -1.9], t: "UNSEEN", c: C.dim, minor: true },
    ],
  },
  tower: {
    cam: [0.5, 7.6, 16.8],
    tgt: [1.2, 3.2, 0],
    anchors: {
      pent: [-7.4, 1.35, 1.8],
      rec: [-1.8, 6.6, -3.8],
      fw: [2.4, 2.1, 1.4],
      L1: [4.6, 0.95, 1.5],
      L2: [4.6, 1.97, 1.5],
      L3: [4.6, 2.99, 1.5],
      L4: [4.6, 4.01, 1.5],
      L5: [4.6, 5.03, 1.5],
      L6: [4.6, 6.05, 1.5],
    },
    labels: [
      { id: "pent", p: [-7.4, 3.1, 1.8], t: "PENTESTER", c: C.cyan },
      { id: "rec", p: [-1.8, 8.0, -3.8], t: "RECORDS", c: C.violet },
      { id: "fw", p: [2.4, 3.6, 1.4], t: "FIREWALL", c: C.amber },
      ...LAYERS.map((L, i) => ({
        id: L.id,
        p: [8.3, 0.95 + i * 1.02, 0.6],
        t: `${L.id} · ${L.short}`,
        c: L.color,
        layer: i,
      })),
    ],
  },
  domain: {
    cam: [0, 7.0, 18.2],
    tgt: [1.0, 3.8, 0],
    anchors: {
      pent: [-7.6, 1.35, 2.2],
      resolver: [-3.6, 2.4, 0.4],
      registry: [-4.4, 6.4, -4.6],
      ctlog: [-0.4, 7.4, -5.0],
      ns: [7.6, 1.5, 1.8],
      root: [4.2, 3.4, -0.6],
      ...A_LEAF,
    },
    labels: [
      { id: "pent", p: [-7.6, 3.0, 2.2], t: "PENTESTER", c: C.cyan },
      { id: "resolver", p: [-3.6, 3.3, 0.4], t: "RESOLVER", c: C.cyan },
      {
        id: "registry",
        p: [-4.4, 7.7, -4.6],
        t: "REGISTRY",
        c: C.violet,
        minor: true,
      },
      {
        id: "ctlog",
        p: [-0.4, 8.5, -5.0],
        t: "CERT LOGS",
        c: C.ice,
        minor: true,
      },
      { id: "ns", p: [7.6, 3.0, 1.8], t: "ns1", c: C.mint },
      { id: "root", p: [4.2, 2.5, -0.6], t: "acme-corp", c: C.cyan },
      ...LEAVES.map((L) => {
        const a = A_LEAF[L.id];
        return {
          id: L.id,
          leaf: true,
          c: L.color,
          p: [a[0], a[1] + 0.58, a[2]],
          t: L.id,
        };
      }),
    ],
  },
  cloud: {
    cam: [0.4, 7.2, 18.6],
    tgt: [1.6, 3.2, 0],
    anchors: {
      pent: [-8.0, 1.35, 2.4],
      dns: [-4.6, 2.8, 0],
      site: [-1.2, 1.2, 3.2],
      ...A_CLOUD,
    },
    labels: [
      { id: "pent", p: [-8.0, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "dns", p: [-4.6, 3.7, 0], t: "RESOLVER", c: C.cyan },
      { id: "site", p: [-1.2, 2.6, 3.2], t: "ACME WEB", c: C.mint },
      {
        id: "region",
        p: [5.4, 6.7, 0.1],
        t: "CLOUD REGION",
        c: C.blue,
        minor: true,
      },
      {
        id: "assets",
        p: [3.0, 2.15, 1.0],
        t: "acme-assets",
        c: C.mint,
        asset: "assets",
      },
      {
        id: "backup",
        p: [5.6, 2.15, 0.2],
        t: "acme-backup",
        c: C.amber,
        asset: "backup",
      },
      {
        id: "app",
        p: [3.6, 5.85, -0.5],
        t: "SaaS TENANT",
        c: C.violet,
        asset: "app",
      },
      {
        id: "orphan",
        p: [7.4, 5.85, -0.6],
        t: "ORPHAN",
        c: C.orange,
        asset: "orphan",
      },
    ],
  },
  staff: {
    cam: [0.4, 7.0, 18.4],
    tgt: [1.6, 3.4, 0],
    anchors: {
      pent: [-8.0, 1.35, 2.4],
      jobs: [-4.2, 6.6, -4.2],
      forge: [-0.8, 6.9, -4.8],
      index: [-4.6, 2.6, 0.4],
      ...A_STAFF,
      pattern: [5.4, 1.2, 0.6],
    },
    labels: [
      { id: "pent", p: [-8.0, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "jobs", p: [-4.2, 7.9, -4.2], t: "CAREERS", c: C.amber },
      { id: "forge", p: [-0.8, 8.2, -4.8], t: "CODE FORGE", c: C.violet },
      { id: "index", p: [-4.6, 3.5, 0.4], t: "PUBLIC INDEX", c: C.cyan },
      {
        id: "graph",
        p: [5.4, 6.6, -0.4],
        t: "PROFILE GRAPH",
        c: C.blue,
        minor: true,
      },
      {
        id: "pattern",
        p: [5.4, 2.0, 0.6],
        t: "PATTERN",
        c: C.orange,
        person: "pattern",
      },
      ...PEOPLE.map((P) => {
        const a = A_STAFF[P.id];
        return {
          id: P.id,
          person: P.id,
          c: P.color,
          p: [a[0], a[1] + 1.5, a[2]],
          t: P.role,
        };
      }),
    ],
  },
  ftp: {
    cam: [0.6, 6.6, 17.4],
    tgt: [1.4, 2.6, 0],
    anchors: {
      pent: [-7.4, 1.35, 2.2],
      fw: [0.8, 1.7, 1.0],
      ftp: [6.4, 1.6, 1.4],
      data: [6.4, 3.4, 1.4],
      banner: [6.4, 4.6, -0.6],
      files: [9.0, 2.2, -0.8],
    },
    labels: [
      { id: "pent", p: [-7.4, 3.0, 2.2], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [0.8, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      { id: "ftp", p: [6.4, 2.9, 1.4], t: "FTP · 21", c: C.mint },
      {
        id: "banner",
        p: [6.4, 5.4, -0.6],
        t: "BANNER",
        c: C.ice,
        reveal: "banner",
      },
      {
        id: "files",
        p: [9.0, 3.5, -0.8],
        t: "DIRECTORY",
        c: C.violet,
        reveal: "files",
      },
      {
        id: "ctrl",
        p: [-1.4, 2.4, 1.9],
        t: "21/tcp control",
        c: C.cyan,
        channel: "ctrl",
      },
      {
        id: "datach",
        p: [-1.4, 4.5, 1.9],
        t: "passive data",
        c: C.violet,
        channel: "data",
      },
    ],
  },
  smb: {
    cam: [0.4, 7.0, 18.0],
    tgt: [1.6, 3.2, 0],
    anchors: {
      pent: [-8.0, 1.35, 2.4],
      fw: [0.4, 1.7, 1.0],
      auth: [2.2, 2.6, 1.4],
      smb: [6.2, 1.6, 1.2],
      ...A_SMB,
      domain: [6.2, 6.3, -0.8],
      sign: [4.4, 2.5, 1.8],
    },
    labels: [
      { id: "pent", p: [-8.0, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [0.4, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      { id: "auth", p: [2.2, 3.5, 1.4], t: "SESSION", c: C.cyan, smb: "auth" },
      { id: "smb", p: [6.2, 2.9, 1.2], t: "SMB · 445", c: C.blue },
      { id: "sign", p: [4.4, 3.4, 1.8], t: "SIGNING", c: C.amber, smb: "sign" },
      {
        id: "domain",
        p: [6.2, 7.1, -0.8],
        t: "DOMAIN",
        c: C.ice,
        smb: "domain",
      },
      ...SHARES.map((S) => {
        const a = A_SMB[S.id];
        return {
          id: S.id,
          share: S.id,
          c: S.color,
          p: [a[0], a[1] + 0.95, a[2]],
          t: S.label,
        };
      }),
    ],
  },
  nfs: {
    cam: [0.4, 7.2, 18.4],
    tgt: [1.6, 3.3, 0],
    anchors: {
      pent: [-8.0, 1.35, 2.4],
      fw: [-0.6, 1.7, 1.0],
      rpc: [2.2, 4.4, 0.8],
      nfs: [6.4, 1.6, 1.2],
      uid: [2.6, 2.2, 1.9],
      squash: [6.4, 6.8, -1.0],
      ...A_NFS,
    },
    labels: [
      { id: "pent", p: [-8.0, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [-0.6, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      {
        id: "rpc",
        p: [2.2, 5.4, 0.8],
        t: "RPCBIND · 111",
        c: C.cyan,
        nfs: "rpc",
      },
      { id: "nfs", p: [6.4, 2.9, 1.2], t: "NFS · 2049", c: C.blue },
      { id: "uid", p: [2.6, 3.1, 1.9], t: "UID GATE", c: C.violet, nfs: "uid" },
      {
        id: "squash",
        p: [6.4, 7.6, -1.0],
        t: "ROOT SQUASH",
        c: C.orange,
        nfs: "squash",
      },
      ...EXPORTS.map((E) => {
        const a = A_NFS[E.id];
        return {
          id: E.id,
          exp: E.id,
          c: E.color,
          p: [a[0], a[1] + 0.95, a[2]],
          t: E.label,
        };
      }),
    ],
  },
  dns: {
    cam: [0.4, 7.0, 18.2],
    tgt: [1.6, 3.2, 0],
    anchors: {
      pent: [-8.0, 1.35, 2.4],
      fw: [-0.6, 1.7, 1.0],
      ns: [6.2, 1.6, 1.2],
      ver: [6.2, 4.5, -0.6],
      gate: [2.4, 2.6, 1.6],
      zone: [9.0, 3.0, -0.8],
    },
    labels: [
      { id: "pent", p: [-8.0, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [-0.6, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      { id: "ns", p: [6.2, 2.9, 1.2], t: "DNS · 53", c: C.cyan },
      { id: "ver", p: [6.2, 5.3, -0.6], t: "VERSION", c: C.ice, dq: "ver" },
      {
        id: "gate",
        p: [2.4, 3.5, 1.6],
        t: "RECURSION",
        c: C.amber,
        dq: "gate",
      },
      {
        id: "zone",
        p: [9.0, 4.4, -0.8],
        t: "ZONE FILE",
        c: C.mint,
        dq: "zone",
      },
      {
        id: "udpch",
        p: [-1.6, 2.4, 1.9],
        t: "53/udp query",
        c: C.cyan,
        channel: "udp",
      },
      {
        id: "tcpch",
        p: [-1.6, 4.6, 1.9],
        t: "53/tcp transfer",
        c: C.violet,
        channel: "tcp",
      },
    ],
  },
  smtp: {
    cam: [0.4, 7.2, 18.4],
    tgt: [1.6, 3.3, 0],
    anchors: {
      pent: [-8.0, 1.35, 2.4],
      fw: [-0.8, 1.7, 1.0],
      mx: [6.2, 1.6, 1.2],
      ports: [2.2, 4.5, 0.7],
      env: [6.2, 4.5, -0.6],
      dir: [9.0, 3.0, -0.8],
      gate: [2.8, 2.4, 1.8],
      tls: [6.2, 6.7, -1.0],
    },
    labels: [
      { id: "pent", p: [-8.0, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [-0.8, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      { id: "mx", p: [6.2, 2.9, 1.2], t: "MX · 25", c: C.mint },
      {
        id: "ports",
        p: [2.2, 5.5, 0.7],
        t: "25 · 587 · 465",
        c: C.cyan,
        sp: "ports",
      },
      { id: "env", p: [6.2, 5.3, -0.6], t: "ENVELOPE", c: C.orange, sp: "env" },
      {
        id: "dir",
        p: [9.0, 4.3, -0.8],
        t: "RECIPIENTS",
        c: C.violet,
        sp: "dir",
      },
      {
        id: "gate",
        p: [2.8, 3.3, 1.8],
        t: "RELAY GATE",
        c: C.amber,
        sp: "gate",
      },
      { id: "tls", p: [6.2, 7.5, -1.0], t: "STARTTLS", c: C.mint, sp: "tls" },
      {
        id: "wire",
        p: [-1.8, 2.5, 1.9],
        t: "25/tcp conversation",
        c: C.cyan,
        channel: "smtp",
      },
    ],
  },
  mail: {
    cam: [0.2, 7.2, 18.6],
    tgt: [1.2, 3.3, 0],
    anchors: {
      pent: [-8.2, 1.35, 2.4],
      fw: [-0.9, 1.7, 1.0],
      mail: [6.2, 1.6, 1.2],
      ports: [1.8, 4.6, 0.7],
      caps: [6.2, 4.5, -0.6],
      store: [9.0, 3.0, -0.8],
      local: [-5.0, 3.4, 1.0],
      ntlm: [6.2, 6.7, -1.0],
    },
    labels: [
      { id: "pent", p: [-8.2, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [-0.9, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      { id: "mail", p: [6.2, 2.9, 1.2], t: "DOVECOT · 143", c: C.violet },
      {
        id: "ports",
        p: [1.8, 5.6, 0.7],
        t: "110 · 143 · 993 · 995",
        c: C.cyan,
        mp: "ports",
      },
      {
        id: "caps",
        p: [6.2, 5.3, -0.6],
        t: "CAPABILITY",
        c: C.mint,
        mp: "caps",
      },
      {
        id: "store",
        p: [9.0, 4.4, -0.8],
        t: "SERVER STORE",
        c: C.violet,
        mp: "store",
      },
      {
        id: "local",
        p: [-5.0, 4.4, 1.0],
        t: "LOCAL COPY",
        c: C.cyan,
        mp: "local",
      },
      {
        id: "ntlm",
        p: [6.2, 7.5, -1.0],
        t: "NTLM INFO",
        c: C.orange,
        mp: "ntlm",
      },
      {
        id: "wire",
        p: [-2.4, 2.5, 1.9],
        t: "143/tcp session",
        c: C.cyan,
        channel: "imapsess",
      },
    ],
  },
  snmp: {
    cam: [0.2, 7.4, 19.0],
    tgt: [1.2, 3.8, 0],
    anchors: {
      pent: [-8.2, 1.35, 2.4],
      fw: [-1.0, 1.7, 1.0],
      agent: [6.4, 1.6, 1.2],
      gate: [1.4, 2.6, 1.7],
      root: [4.6, 4.4, -0.6],
      trap: [-5.2, 3.6, 1.0],
      ...A_SNMP,
    },
    labels: [
      { id: "pent", p: [-8.2, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [-1.0, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      { id: "agent", p: [6.4, 2.9, 1.2], t: "AGENT · 161/udp", c: C.cyan },
      {
        id: "gate",
        p: [1.4, 3.5, 1.7],
        t: "COMMUNITY",
        c: C.amber,
        sq: "gate",
      },
      { id: "root", p: [4.6, 3.6, -0.6], t: "MIB ROOT", c: C.ice, sq: "root" },
      {
        id: "trap",
        p: [-5.2, 4.6, 1.0],
        t: "TRAPS · 162",
        c: C.violet,
        sq: "trap",
      },
      ...BRANCHES.map((B) => {
        const a = A_SNMP[B.id];
        return {
          id: B.id,
          br: B.id,
          c: B.color,
          p: [a[0], a[1] + 0.62, a[2]],
          t: B.short,
        };
      }),
      {
        id: "wire",
        p: [-2.6, 2.5, 1.9],
        t: "161/udp queries",
        c: C.cyan,
        channel: "snmpq",
      },
    ],
  },
  mysql: {
    cam: [0.2, 7.2, 18.8],
    tgt: [1.2, 3.4, 0],
    anchors: {
      pent: [-8.2, 1.35, 2.4],
      fw: [-1.2, 1.7, 1.0],
      db: [6.4, 1.6, 1.2],
      greet: [6.4, 4.4, -0.6],
      gate: [1.4, 2.8, 1.6],
      schemas: [3.4, 5.2, -0.5],
      tables: [8.8, 4.6, -0.6],
      fuses: [4.4, 2.2, 2.0],
      fs: [9.6, 1.4, -1.6],
    },
    labels: [
      { id: "pent", p: [-8.2, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
      { id: "fw", p: [-1.2, 3.1, 1.0], t: "FIREWALL", c: C.amber },
      { id: "db", p: [6.4, 2.9, 1.2], t: "MYSQL · 3306", c: C.blue },
      {
        id: "greet",
        p: [6.4, 5.2, -0.6],
        t: "GREETING",
        c: C.ice,
        my: "greet",
      },
      {
        id: "gate",
        p: [1.4, 3.7, 1.6],
        t: "AUTH GATE",
        c: C.amber,
        my: "gate",
      },
      {
        id: "schemas",
        p: [3.4, 6.4, -0.5],
        t: "SCHEMAS",
        c: C.cyan,
        my: "schemas",
      },
      {
        id: "tables",
        p: [8.8, 5.8, -0.6],
        t: "TABLES",
        c: C.violet,
        my: "tables",
      },
      {
        id: "fuses",
        p: [4.4, 3.1, 2.0],
        t: "FILE FUSES",
        c: C.mint,
        my: "fuses",
      },
      {
        id: "fs",
        p: [9.6, 2.5, -1.6],
        t: "FILESYSTEM · SHUT",
        c: C.red,
        my: "fs",
      },
      {
        id: "wire",
        p: [-2.8, 2.5, 1.9],
        t: "3306/tcp session",
        c: C.cyan,
        channel: "mysqlsess",
      },
    ],
  },
};

/* lifted cubic routes */
function ctrl(from, to, A) {
  const p0 = A[from],
    p3 = A[to];
  if (to === "rec")
    return [
      [p0[0] - 1.5, p0[1] + 3.2, p0[2] - 1.2],
      [p3[0] - 1.2, p3[1] + 1.4, p3[2] + 1.6],
    ];
  if (to === "fw")
    return [
      [p0[0] + 3, p0[1] + 1.6, p0[2] - 0.3],
      [p3[0] - 1.6, p3[1] + 0.8, p3[2] + 0.3],
    ];
  if (to === "resolver")
    return [
      [p0[0] + 2.2, p0[1] + 1.3, p0[2] - 0.6],
      [p3[0] - 1.6, p3[1] + 0.9, p3[2] + 0.4],
    ];
  if (to === "registry" || to === "ctlog")
    return [
      [p0[0] - 0.6, p0[1] + 3.6, p0[2] - 1.8],
      [p3[0] - 1.4, p3[1] + 1.2, p3[2] + 1.9],
    ];
  if (from === "resolver" && to === "ns")
    return [
      [p0[0] + 3, p0[1] + 1.5, p0[2] + 0.2],
      [p3[0] - 2.6, p3[1] + 1.7, p3[2] - 0.2],
    ];
  if (to === "ns")
    return [
      [p0[0] + 3.8, p0[1] + 1.4, p0[2] - 0.3],
      [p3[0] - 3, p3[1] + 1.0, p3[2] + 0.2],
    ];
  if (to === "dns")
    return [
      [p0[0] + 2.2, p0[1] + 1.4, p0[2] - 0.5],
      [p3[0] - 1.6, p3[1] + 0.9, p3[2] + 0.3],
    ];
  if (to === "site")
    return [
      [p0[0] + 3, p0[1] + 1.2, p0[2] + 0.4],
      [p3[0] - 2, p3[1] + 1.0, p3[2] - 0.2],
    ];
  if (to === "assets" || to === "backup" || to === "share")
    return [
      [p0[0] + 3.6, p0[1] + 3.0, p0[2] - 0.5],
      [p3[0] - 2.6, p3[1] + 1.2, p3[2] + 0.3],
    ];
  if (
    to === "app" ||
    to === "orphan" ||
    to === "home" ||
    to === "zone" ||
    to === "dir" ||
    to === "store" ||
    to === "tables"
  )
    return [
      [p0[0] + 4, p0[1] + 3.6, p0[2] - 0.6],
      [p3[0] - 2.8, p3[1] + 1.3, p3[2] + 0.3],
    ];
  if (to === "jobs" || to === "forge")
    return [
      [p0[0] - 0.4, p0[1] + 3.8, p0[2] - 1.8],
      [p3[0] - 1.6, p3[1] + 1.2, p3[2] + 2.0],
    ];
  if (to === "index" || to === "rpc" || to === "ports")
    return [
      [p0[0] + 2.6, p0[1] + 2.2, p0[2] - 0.5],
      [p3[0] - 2, p3[1] + 1.0, p3[2] + 0.3],
    ];
  if (to === "ftp")
    return [
      [p0[0] + 3.6, p0[1] + 1.3, p0[2] - 0.2],
      [p3[0] - 3, p3[1] + 0.9, p3[2] + 0.2],
    ];
  if (to === "data")
    return [
      [p0[0] + 3.4, p0[1] + 3.1, p0[2] - 0.4],
      [p3[0] - 3.2, p3[1] + 1.1, p3[2] + 0.2],
    ];
  if (to === "auth" || to === "uid" || to === "gate" || to === "fuses")
    return [
      [p0[0] + 3, p0[1] + 1.2, p0[2] - 0.3],
      [p3[0] - 2, p3[1] + 0.9, p3[2] + 0.2],
    ];
  if (
    to === "smb" ||
    to === "nfs" ||
    to === "mx" ||
    to === "mail" ||
    to === "agent" ||
    to === "db"
  )
    return [
      [p0[0] + 3.8, p0[1] + 1.4, p0[2] - 0.3],
      [p3[0] - 3, p3[1] + 1.0, p3[2] + 0.2],
    ];
  if (to === "public" || to === "finance" || to === "ipc")
    return [
      [p0[0] + 3.6, p0[1] + 3.2, p0[2] - 0.5],
      [p3[0] - 2.6, p3[1] + 1.2, p3[2] + 0.3],
    ];
  if (to === "root")
    return [
      [p0[0] + 3.4, p0[1] + 2.4, p0[2] - 0.4],
      [p3[0] - 2.4, p3[1] + 1.0, p3[2] + 0.3],
    ];
  if (to === "schemas")
    return [
      [p0[0] + 3.2, p0[1] + 3.4, p0[2] - 0.5],
      [p3[0] - 2.2, p3[1] + 1.0, p3[2] + 0.3],
    ];
  if (["sys", "ifc", "ip", "tcp", "host"].includes(to))
    return [
      [p0[0] + 3.6, p0[1] + 3.6, p0[2] - 0.5],
      [p3[0] - 2.4, p3[1] + 1.0, p3[2] + 0.3],
    ];
  if (to === "trap")
    return [
      [p0[0] - 2.4, p0[1] + 2.6, p0[2] - 0.2],
      [p3[0] + 2.4, p3[1] + 1.2, p3[2] + 0.3],
    ];
  if (from === "auth" && to === "smb")
    return [
      [p0[0] + 1.4, p0[1] + 0.6, p0[2]],
      [p3[0] - 1.6, p3[1] + 0.9, p3[2] - 0.1],
    ];
  if (from === "gate" && to === "mx")
    return [
      [p0[0] + 1.4, p0[1] + 0.5, p0[2]],
      [p3[0] - 1.6, p3[1] + 0.8, p3[2] - 0.1],
    ];
  if (from === "store" && to === "local")
    return [
      [5.4, 6.0, -0.4],
      [-1.0, 5.6, 0.7],
    ];
  if (from === "agent" && to === "trap")
    return [
      [2.4, 6.2, 0.4],
      [-2.0, 5.8, 0.9],
    ];
  if (from === "nfs" && (to === "share" || to === "backup" || to === "home"))
    return [
      [p0[0], p0[1] + 1.8, p0[2] - 0.2],
      [p3[0], p3[1] - 1.0, p3[2] + 0.2],
    ];
  if (to[0] === "L") {
    const i = +to[1] - 1;
    if (i <= 2)
      return [
        [p0[0] + 3.4, p0[1] + 2.4, p0[2] - 0.2],
        [A.fw[0] - 0.4, A.fw[1] + 0.5, A.fw[2]],
      ];
    return [
      [p0[0] + 3.2, p0[1] + 0.8, p0[2] - 0.8],
      [p3[0] - 3.4, p3[1] - 0.6, p3[2] + 0.6],
    ];
  }
  return [
    [p0[0] + 3, p0[1] + 2.2, p0[2]],
    [p3[0] - 3, p3[1] + 2.2, p3[2]],
  ];
}
function route(ev, A) {
  const p0 = A[ev.from],
    p3 = A[ev.to];
  if (!p0 || !p3)
    return [
      [0, 0, 0],
      [0, 1, 0],
      [0, 1, 0],
      [0, 0, 0],
    ];
  const forward = [
    "pent",
    "resolver",
    "auth",
    "smb",
    "nfs",
    "gate",
    "store",
    "mail",
    "agent",
    "db",
  ].includes(ev.from);
  const m = forward
    ? ctrl(ev.from, ev.to, A)
    : ctrl(ev.to, ev.from, A).slice().reverse();
  return [p0, m[0], m[1], p3];
}
function bez(p, t) {
  const u = 1 - t;
  return [0, 1, 2].map(
    (i) =>
      u * u * u * p[0][i] +
      3 * u * u * t * p[1][i] +
      3 * u * t * t * p[2][i] +
      t * t * t * p[3][i],
  );
}

async function loadThree() {
  const timeout = new Promise((res) => setTimeout(() => res(null), 9000));
  const load = (async () => {
    try {
      const THREE = await import("three");
      const { OrbitControls } =
        await import("three/addons/controls/OrbitControls.js");
      return { THREE, OrbitControls };
    } catch {
      return null;
    }
  })();
  return Promise.race([load, timeout]);
}

export async function createStage(mount, labelsEl, events, opts = {}) {
  const { scene = "edge", reducedMotion = false } = opts;
  const libs = await loadThree();
  const ok =
    libs &&
    (() => {
      try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        return false;
      }
    })();
  return ok
    ? build3D(mount, labelsEl, events, libs, {
        ...opts,
        scene,
        reduced: reducedMotion,
      })
    : build2D(mount, labelsEl, events, {
        ...opts,
        scene,
        reduced: reducedMotion,
      });
}

/* ============================== 3D ============================== */
function build3D(mount, labelsEl, events, { THREE, OrbitControls }, opts) {
  const { scene: sceneName, reduced } = opts;
  const S = SCENES[sceneName],
    A = S.anchors;
  const revealAt = opts.revealAt || [],
    leafAt = opts.leafAt || {},
    assetAt = opts.assetAt || {};
  const personAt = opts.personAt || {},
    shareAt = opts.shareAt || {},
    permAt = opts.permAt || {};
  const shellAt = opts.shellAt ?? null,
    rootAt = opts.rootAt ?? null,
    cloudAt = opts.cloudAt ?? null;
  const patternAt = opts.patternAt ?? null,
    graphAt = opts.graphAt ?? null;
  const controlAt = opts.controlAt ?? null,
    dataWindows = opts.dataWindows || [];
  const bannerAt = opts.bannerAt ?? null,
    filesAt = opts.filesAt ?? null,
    markerAt = opts.markerAt ?? null;
  const sessionAt = opts.sessionAt ?? null,
    signAt = opts.signAt ?? null,
    domainAt = opts.domainAt ?? null;
  const rpcAt = opts.rpcAt ?? null,
    exportAt = opts.exportAt || {},
    mountAt = opts.mountAt ?? null;
  const uidAt = opts.uidAt ?? null,
    squashAt = opts.squashAt ?? null;
  const queryWindows = opts.queryWindows || [],
    transferWindows = opts.transferWindows || [];
  const verAt = opts.verAt ?? null,
    gateAt = opts.gateAt ?? null,
    zoneAt = opts.zoneAt ?? null;
  const portsAt = opts.portsAt ?? null,
    tlsAt = opts.tlsAt ?? null;
  const rcptAt = opts.rcptAt ?? null,
    envAt = opts.envAt ?? null,
    relayAt = opts.relayAt ?? null;
  const storeAt = opts.storeAt ?? null,
    localAt = opts.localAt ?? null,
    deletedAt = opts.deletedAt ?? null;
  const ntlmAt = opts.ntlmAt ?? null,
    capsAt = opts.capsAt ?? null;
  const agentAt = opts.agentAt ?? null,
    communityAt = opts.communityAt ?? null;
  const branchAt = opts.branchAt || {},
    writeAt = opts.writeAt ?? null,
    trapAt = opts.trapAt ?? null;
  const greetAt = opts.greetAt ?? null,
    authAt = opts.authAt ?? null,
    schemasAt = opts.schemasAt ?? null;
  const tablesAt = opts.tablesAt ?? null,
    fusesAt = opts.fusesAt ?? null,
    fsAt = opts.fsAt ?? null;

  const envOf = (wins) => (T) => {
    let e = 0;
    for (const [a, b] of wins) {
      if (T >= a - 0.3 && T <= b + 0.45)
        e = Math.max(
          e,
          Math.min(
            clamp01((T - (a - 0.3)) / 0.3),
            clamp01((b + 0.45 - T) / 0.45),
          ),
        );
    }
    return e;
  };
  const dataEnv = envOf(dataWindows),
    queryEnv = envOf(queryWindows),
    transferEnv = envOf(transferWindows);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(C.abyss);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  mount.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(C.abyss, 0.0135);
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 140);
  const CAM0 = new THREE.Vector3(...S.cam),
    TGT0 = new THREE.Vector3(...S.tgt);
  camera.position.copy(CAM0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(TGT0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 7;
  controls.maxDistance = 34;
  controls.maxPolarAngle = 1.46;
  controls.autoRotateSpeed = 0.35;
  let interacting = false;
  controls.addEventListener("start", () => (interacting = true));
  controls.addEventListener("end", () => (interacting = false));

  const hemi = new THREE.HemisphereLight(0x3d5c86, 0x081521, 0.95);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(C.blue, 1.9);
  key.position.set(-8, 12, 8);
  scene.add(key);
  const rim = new THREE.PointLight(C.cyan, 2.1, 55);
  rim.position.set(8, 8, -8);
  scene.add(rim);
  const fill = new THREE.PointLight(C.violet, 1.0, 48);
  fill.position.set(-2, 7, -10);
  scene.add(fill);
  const L0 = { hemi: 0.95, key: 1.9, rim: 2.1, fill: 1.0 };

  const solidMats = [],
    glowMats = [];
  const blueprint = () => {
    const m = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.48,
      metalness: 0.28,
      emissive: 0x0e2a42,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 1,
    });
    solidMats.push({ m, base: 1 });
    return m;
  };
  const glowTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d"),
      gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.38, "rgba(255,255,255,.4)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  })();
  const edges = (mesh, color = 0x7fe9ff, op = 0.55) => {
    const l = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: op }),
    );
    mesh.add(l);
    return l;
  };
  const disc = (x, z, color, scale = 3.4, op = 0.34) => {
    const mat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    glowMats.push({ m: mat, base: op });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, z);
    scene.add(m);
  };
  const ring = (x, y, z, r, color) => {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    glowMats.push({ m: mat, base: 0.5 });
    const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.035, 64), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  const sprite = (color, scale, op = 0.85) => {
    const m = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    glowMats.push({ m, base: op });
    const s = new THREE.Sprite(m);
    s.scale.setScalar(scale);
    s.visible = false;
    scene.add(s);
    return s;
  };
  const plateTex = (w, h, draw) => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = Math.round((512 * h) / w);
    draw(cv.getContext("2d"), cv.width, cv.height);
    return new THREE.CanvasTexture(cv);
  };
  const textPlate = (w, h, pos, color, draw) => {
    const mat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.3,
      emissive: color,
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.07,
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), mat);
    plate.position.set(...pos);
    const e = edges(plate, color, 0.18);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.94, h * 0.84),
      new THREE.MeshBasicMaterial({
        map: plateTex(w, h, draw),
        transparent: true,
        opacity: 0.08,
      }),
    );
    face.position.z = 0.07;
    plate.add(face);
    scene.add(plate);
    const glow = sprite(color, w, 0.5);
    glow.position.set(...pos);
    ring(pos[0], 0.05, pos[2], w * 0.5, color);
    disc(pos[0], pos[2], color, w * 1.1, 0.18);
    return { mat, edge: e.material, face: face.material, glow, mesh: plate };
  };
  const folder = (pos, color) => {
    const mat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.45,
      metalness: 0.3,
      emissive: color,
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.07,
    });
    const g = new THREE.Group();
    g.position.set(...pos);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 0.22), mat);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.22), mat);
    tab.position.set(-0.5, 0.62, 0);
    const e = edges(body, color, 0.18);
    edges(tab, color, 0.18);
    g.add(body, tab);
    scene.add(g);
    return { mat, edge: e.material, mesh: g };
  };
  const stack = (pos, color, count, w = 1.8, d = 1.2) => {
    const group = new THREE.Group();
    group.position.set(pos[0], 0, pos[2]);
    const plates = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.5,
        metalness: 0.25,
        emissive: color,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.06,
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), m);
      plate.position.y = pos[1] + i * 0.27 - (count - 1) * 0.135;
      plate.rotation.y = (i - (count - 1) / 2) * 0.06;
      const e = edges(plate, color, 0.16);
      group.add(plate);
      plates.push({ mat: m, edge: e.material, mesh: plate });
    }
    scene.add(group);
    const glow = sprite(color, 2.6, 0.5);
    glow.position.set(pos[0], pos[1], pos[2]);
    ring(pos[0], 0.05, pos[2], 1.15, color);
    disc(pos[0], pos[2], color, 2.8, 0.2);
    return { group, plates, glow, baseY: pos[1] };
  };

  /* environment */
  (() => {
    const cv = document.createElement("canvas");
    cv.width = 8;
    cv.height = 256;
    const g = cv.getContext("2d"),
      gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#0A1B2E");
    gr.addColorStop(0.55, "#061220");
    gr.addColorStop(1, "#04090F");
    g.fillStyle = gr;
    g.fillRect(0, 0, 8, 256);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 40),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(cv),
        depthWrite: false,
      }),
    );
    m.position.set(0, 10, -18);
    scene.add(m);
  })();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(18, 72),
    new THREE.MeshStandardMaterial({
      color: 0x07131e,
      roughness: 0.92,
      metalness: 0.08,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const grid = new THREE.PolarGridHelper(17, 16, 9, 72, 0x2a5a88, 0x16344f);
  grid.position.y = 0.014;
  grid.material.transparent = true;
  grid.material.opacity = 0.62;
  scene.add(grid);

  const dust = [];
  [
    [C.blue, 0.065, 340, 0.55],
    [C.cyan, 0.05, 240, 0.45],
  ].forEach(([col, size, n, op], i) => {
    const pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      pos[k * 3] = (Math.random() - 0.5) * 36;
      pos[k * 3 + 1] = Math.random() * 13;
      pos[k * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: col,
      size,
      transparent: true,
      opacity: op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    glowMats.push({ m: mat, base: op });
    const p = new THREE.Points(g, mat);
    p.userData = { n, dir: i ? -1 : 1 };
    scene.add(p);
    dust.push(p);
  });

  /* pentester workstation */
  const screenTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 160;
    const g = cv.getContext("2d");
    g.fillStyle = "#04121C";
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = "#0C2233";
    g.fillRect(0, 0, 256, 16);
    ["#FF5470", "#FFC24D", "#46F2A6"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(10 + i * 12, 8, 3.4, 0, 7);
      g.fill();
    });
    const lines = [
      ["➜ nmap -sV -p3306 …", "#2CE8D5"],
      ["MySQL 8.0.32 · salt", "#46F2A6"],
      ["➜ mysql --ssl-mode=REQUIRED", "#2CE8D5"],
      ["SHOW DATABASES → 5", "#FFC24D"],
      ["information_schema.tables", "#2CE8D5"],
      ["4 tables · counts only", "#FF8A3D"],
      ["➜ _", "#E9F4FF"],
    ];
    g.font = "11px monospace";
    lines.forEach(([t, c], i) => {
      g.fillStyle = c;
      g.fillText(t, 10, 34 + i * 18);
    });
    return new THREE.CanvasTexture(cv);
  })();

  function buildWorkstation(anchor, rotY) {
    const g = new THREE.Group();
    g.position.set(anchor[0], 0, anchor[2]);
    g.rotation.y = rotY;
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.12, 1.8),
      blueprint(),
    );
    desk.position.y = 0.62;
    edges(desk, 0x7fe9ff, 0.5);
    g.add(desk);
    [
      [-1.35, -0.75],
      [1.35, -0.75],
      [-1.35, 0.75],
      [1.35, 0.75],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.62, 0.1),
        blueprint(),
      );
      leg.position.set(x, 0.31, z);
      g.add(leg);
    });
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.08, 1.05),
      blueprint(),
    );
    base.position.set(0, 0.72, -0.15);
    edges(base, 0x7fe9ff, 0.6);
    g.add(base);
    const COLS = 15,
      ROWS = 5,
      N = COLS * ROWS;
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0x2a4a66,
      emissive: C.cyan,
      emissiveIntensity: 0.28,
      roughness: 0.5,
    });
    const keys = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.075, 0.032, 0.075),
      keyMat,
      N,
    );
    const dummy = new THREE.Object3D(),
      keyPos = [];
    const dimC = new THREE.Color(0x2a4a66),
      hotC = new THREE.Color(C.cyan);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c,
          x = (c - (COLS - 1) / 2) * 0.098,
          z = -0.52 + r * 0.098;
        keyPos.push([x, z]);
        dummy.position.set(x, 0.775, z);
        dummy.updateMatrix();
        keys.setMatrixAt(i, dummy.matrix);
        keys.setColorAt(i, dimC);
      }
    keys.instanceMatrix.needsUpdate = true;
    keys.instanceColor.needsUpdate = true;
    g.add(keys);
    const space = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.03, 0.07),
      keyMat,
    );
    space.position.set(0, 0.775, -0.03);
    g.add(space);
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.26),
      new THREE.MeshBasicMaterial({
        color: C.cyan,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
      }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.767, 0.22);
    g.add(pad);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.02, 0.07),
      blueprint(),
    );
    lid.position.set(0, 1.28, -0.66);
    lid.rotation.x = -0.28;
    edges(lid, 0x7fe9ff, 0.65);
    g.add(lid);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.44, 0.88),
      new THREE.MeshBasicMaterial({ map: screenTex }),
    );
    face.position.z = 0.041;
    lid.add(face);
    const spill = sprite(C.cyan, 2.4, 0.4);
    spill.visible = true;
    spill.scale.set(2.6, 2.0, 1);
    spill.position.set(0, 1.3, -0.4);
    g.add(spill);
    const cloth = new THREE.MeshStandardMaterial({
      color: 0x0e2233,
      roughness: 0.85,
      metalness: 0.05,
      emissive: 0x0a2a3c,
      emissiveIntensity: 0.4,
    });
    solidMats.push({ m: cloth, base: 1 });
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.36, 0.62, 6, 16),
      cloth,
    );
    torso.position.set(0, 1.28, 1.02);
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), cloth);
    head.position.set(0, 1.92, 0.96);
    g.add(head);
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      cloth,
    );
    hood.position.set(0, 1.93, 1.0);
    hood.rotation.x = 0.55;
    g.add(hood);
    edges(hood, C.cyan, 0.4);
    const limb = (a, b, r) => {
      const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const len = dir.length();
      const m = new THREE.Mesh(
        new THREE.CapsuleGeometry(r, Math.max(0.05, len - r * 2), 4, 10),
        cloth,
      );
      m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.normalize(),
      );
      g.add(m);
    };
    limb([-0.34, 1.5, 0.9], [-0.42, 0.82, -0.1], 0.095);
    limb([0.34, 1.5, 0.9], [0.42, 0.82, -0.1], 0.095);
    const mouse = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 10),
      blueprint(),
    );
    mouse.scale.set(1, 0.55, 1.5);
    mouse.position.set(1.05, 0.72, 0.18);
    g.add(mouse);
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.11, 0.24, 16),
      blueprint(),
    );
    mug.position.set(-1.15, 0.8, 0.1);
    edges(mug, C.amber, 0.45);
    g.add(mug);
    scene.add(g);
    disc(anchor[0], anchor[2], C.cyan, 4.2, 0.3);
    ring(anchor[0], 0.03, anchor[2], 1.9, C.cyan);
    return { group: g, keys, keyPos, dim: dimC, hot: hotC, keyMat, spill };
  }
  const ws = buildWorkstation(A.pent, sceneName === "edge" ? 0.5 : 0.42);

  let rec = null,
    recBaseY = 0;
  const recPos = A.rec || A.registry;
  if (recPos) {
    rec = new THREE.Group();
    rec.position.set(...recPos);
    const recMat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.45,
      metalness: 0.3,
      emissive: C.violet,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 1,
    });
    solidMats.push({ m: recMat, base: 1 });
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 1.2, 26),
      recMat,
    );
    edges(cyl, C.violet, 0.7);
    rec.add(cyl);
    [-0.35, 0.35].forEach((y) => {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.81, 0.02, 6, 40),
        new THREE.MeshBasicMaterial({
          color: C.violet,
          transparent: true,
          opacity: 0.7,
        }),
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      rec.add(band);
    });
    scene.add(rec);
    disc(recPos[0], recPos[2], C.violet, 3.2, 0.26);
    recBaseY = recPos[1];
  }

  let paneMat = null;
  const paneBase = new THREE.Color(C.raise),
    gateColor = new THREE.Color(C.mint);
  if (A.fw) {
    const fw = new THREE.Group();
    fw.position.set(A.fw[0], 0, A.fw[2]);
    fw.rotation.y = -1.35;
    fw.rotation.z = 0.1;
    paneMat = new THREE.MeshStandardMaterial({
      color: C.raise,
      transparent: true,
      opacity: 0.46,
      emissive: C.cyan,
      emissiveIntensity: 0.22,
      roughness: 0.4,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });
    const brickGeo = new THREE.BoxGeometry(0.58, 0.36, 0.14);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++) {
        if (r === 1 && c === 2) continue;
        const b = new THREE.Mesh(brickGeo, paneMat);
        b.position.set((c - 1.5) * 0.66, A.fw[1] + (r - 1) * 0.44, 0);
        edges(b, 0x7fe9ff, 0.42);
        fw.add(b);
      }
    scene.add(fw);
    disc(A.fw[0], A.fw[2], C.amber, 2.8, 0.26);
  }

  const nodes = {};
  let layers = [],
    spineFill = null,
    shellLine = null;
  let rootNode = null,
    leafNodes = [],
    ctStack = null,
    resolverNode = null;
  let cloudBoundary = null,
    cloudFloor = null,
    assetNodes = [];
  let graphBoundary = null,
    personNodes = [],
    patternNode = null,
    sourceNodes = [];
  let ctrlLine = null,
    dataLine = null,
    bannerNode = null,
    fileNodes = [],
    markerNode = null;
  let sessionLine = null,
    shareNodes = [],
    shareLinks = [],
    authNode = null,
    signNode = null,
    domainNode = null;
  let rpcNode = null,
    exportNodes = [],
    exportLinks = [],
    mountLine = null,
    uidNode = null,
    squashNode = null;
  let udpLine = null,
    tcpLine = null,
    verNode = null,
    gateNode = null,
    zonePlates = [],
    zoneGlow = null,
    zoneGroup = null;
  let plainWire = null,
    tlsWire = null,
    portsNode = null,
    envNode = null,
    dirPlates = [],
    dirGlow = null,
    dirGroup = null,
    relayNode = null,
    tlsNode = null;
  let mailPlain = null,
    mailTls = null,
    mailPorts = null,
    capsNode = null,
    storeNode = null,
    localNode = null,
    ntlmNode = null;
  let snmpWire = null,
    commGate = null,
    mibRoot = null,
    branchNodes = [],
    trapNode = null;
  let myPlain = null,
    myTls = null,
    greetNode = null,
    myGate = null,
    schemaStack = null,
    tableStack = null,
    fuseNode = null,
    fsNode = null,
    fileBridge = null;

  function serverTower(pos, color) {
    const g = new THREE.Group();
    g.position.set(pos[0], 0, pos[2]);
    const mat = blueprint();
    const t = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 1.2), mat);
    t.position.y = 1.2;
    const e = edges(t, color, 0.7);
    g.add(t);
    const leds = [];
    [0.65, 1.2, 1.75].forEach((y) => {
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.09, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x2a5a7a }),
      );
      slot.position.set(0, y, 0.61);
      g.add(slot);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.9,
        }),
      );
      led.position.set(0.5, y, 0.62);
      g.add(led);
      leds.push(led);
    });
    scene.add(g);
    disc(pos[0], pos[2], color, 3.4, 0.32);
    ring(pos[0], 0.03, pos[2], 1.3, color);
    return { group: g, edge: e, mat, leds };
  }
  function channel(a, b, lift, color) {
    const N = 28,
      arr = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1);
      arr[k * 3] = a[0] + (b[0] - a[0]) * t;
      arr[k * 3 + 1] = a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * lift;
      arr[k * 3 + 2] = a[2] + (b[2] - a[2]) * t;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const line = new THREE.Line(
      g,
      new THREE.LineDashedMaterial({
        color,
        transparent: true,
        opacity: 0,
        dashSize: 0.26,
        gapSize: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    line.computeLineDistances();
    line.frustumCulled = false;
    scene.add(line);
    return { line, N };
  }
  function twig(a, b, color, bow = 0.2) {
    const N = 20,
      arr = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1);
      arr[k * 3] = a[0] + (b[0] - a[0]) * t;
      arr[k * 3 + 1] = a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * bow;
      arr[k * 3 + 2] = a[2] + (b[2] - a[2]) * t;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const line = new THREE.Line(
      g,
      new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    line.frustumCulled = false;
    scene.add(line);
    return { line, N };
  }

  if (sceneName === "edge") {
    nodes.web = serverTower(A.web, C.mint);
    const ghost = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.0, 1.1),
      new THREE.MeshBasicMaterial({
        color: C.raise,
        transparent: true,
        opacity: 0.12,
      }),
    );
    ghost.position.set(A.ghost[0], 1.05, A.ghost[2]);
    const ge = new THREE.LineSegments(
      new THREE.EdgesGeometry(ghost.geometry),
      new THREE.LineDashedMaterial({
        color: 0x8fb0cc,
        transparent: true,
        opacity: 0.55,
        dashSize: 0.14,
        gapSize: 0.1,
      }),
    );
    ge.computeLineDistances();
    ghost.add(ge);
    scene.add(ghost);
    nodes.ghost = { edge: ge };
  } else if (sceneName === "tower") {
    const tower = new THREE.Group();
    tower.position.set(6.2, 0, 0.6);
    LAYERS.forEach((L, i) => {
      const y = 0.95 + i * 1.02;
      const mat = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.45,
        metalness: 0.3,
        emissive: L.color,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.08,
      });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 2.4), mat);
      slab.position.y = y;
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(slab.geometry),
        new THREE.LineBasicMaterial({
          color: L.color,
          transparent: true,
          opacity: 0.2,
        }),
      );
      slab.add(edge);
      const strips = [];
      [-0.7, 0, 0.7].forEach((x) => {
        const sm = new THREE.MeshBasicMaterial({
          color: L.color,
          transparent: true,
          opacity: 0.08,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        glowMats.push({ m: sm, base: 0.55 });
        const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.12), sm);
        s.position.set(x, y, 1.21);
        tower.add(s);
        strips.push(sm);
      });
      tower.add(slab);
      const r = ring(6.2, y - 0.28, 0.6, 1.95, L.color);
      r.visible = false;
      layers.push({ L, mat, edge, strips, ring: r, y });
      nodes[L.id] = { edge, mat, ring: r };
    });
    scene.add(tower);
    disc(6.2, 0.6, C.blue, 5.0, 0.3);
    const spineGhost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 6.2, 10),
      new THREE.MeshBasicMaterial({
        color: 0x2a5a7a,
        transparent: true,
        opacity: 0.4,
      }),
    );
    spineGhost.position.set(6.2, 3.5, 0.6);
    scene.add(spineGhost);
    spineFill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 1, 12),
      new THREE.MeshBasicMaterial({
        color: C.mint,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    spineFill.position.set(6.2, 0.4, 0.6);
    scene.add(spineFill);
    const sg = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(A.pent[0] + 0.8, 1.1, A.pent[2] - 0.4),
      new THREE.Vector3(2.0, 1.0, 1.0),
      new THREE.Vector3(4.6, 0.95, 1.5),
    ]);
    shellLine = new THREE.Line(
      sg,
      new THREE.LineDashedMaterial({
        color: C.mint,
        transparent: true,
        opacity: 0,
        dashSize: 0.22,
        gapSize: 0.14,
      }),
    );
    shellLine.computeLineDistances();
    scene.add(shellLine);
  } else if (sceneName === "domain") {
    nodes.ns = serverTower(A.ns, C.mint);
    const rmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 1,
    });
    solidMats.push({ m: rmat, base: 1 });
    const rOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), rmat);
    rOct.position.set(...A.resolver);
    const re = edges(rOct, C.cyan, 0.8);
    scene.add(rOct);
    const rring = ring(A.resolver[0], 0.04, A.resolver[2], 1.1, C.cyan);
    disc(A.resolver[0], A.resolver[2], C.cyan, 2.6, 0.24);
    resolverNode = {
      mesh: rOct,
      edge: re,
      ring: rring,
      mat: rmat,
      baseY: A.resolver[1],
    };
    nodes.resolver = resolverNode;
    ctStack = new THREE.Group();
    ctStack.position.set(...A.ctlog);
    for (let i = 0; i < 5; i++) {
      const pm = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.5,
        metalness: 0.25,
        emissive: C.ice,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.92,
      });
      solidMats.push({ m: pm, base: 0.92 });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 1.05), pm);
      plate.position.y = i * 0.2 - 0.4;
      plate.rotation.y = (i - 2) * 0.07;
      edges(plate, C.ice, 0.55);
      ctStack.add(plate);
    }
    scene.add(ctStack);
    disc(A.ctlog[0], A.ctlog[2], C.ice, 2.8, 0.22);
    const zpts = [
      [1.2, 2.4],
      [7.6, 2.4],
      [7.6, 6.8],
      [1.2, 6.8],
    ].map(([x, y]) => new THREE.Vector3(x, y, -1.5));
    const zline = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([...zpts, zpts[0]]),
      new THREE.LineDashedMaterial({
        color: 0x4e86c8,
        transparent: true,
        opacity: 0.3,
        dashSize: 0.2,
        gapSize: 0.16,
      }),
    );
    zline.computeLineDistances();
    scene.add(zline);
    const rootMat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.35,
      metalness: 0.4,
      emissive: C.cyan,
      emissiveIntensity: 0.1,
      transparent: true,
      opacity: 0.12,
    });
    const rootMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.62, 0),
      rootMat,
    );
    rootMesh.position.set(...A.root);
    const rootEdge = edges(rootMesh, C.cyan, 0.3);
    scene.add(rootMesh);
    const rootGlow = sprite(C.cyan, 2.6, 0.55);
    rootGlow.position.set(...A.root);
    const rootRing = ring(A.root[0], 0.05, A.root[2], 1.5, C.cyan);
    disc(A.root[0], A.root[2], C.cyan, 3.6, 0.26);
    rootNode = {
      mesh: rootMesh,
      mat: rootMat,
      edge: rootEdge,
      glow: rootGlow,
      ring: rootRing,
    };
    nodes.root = rootNode;
    LEAVES.forEach((L) => {
      const p = A[L.id];
      const mat = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.4,
        metalness: 0.35,
        emissive: L.color,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.07,
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
      mesh.position.set(...p);
      const edge = edges(mesh, L.color, 0.16);
      scene.add(mesh);
      const glow = sprite(L.color, 1.5, 0.6);
      glow.position.set(...p);
      const N = 24,
        arr = new Float32Array(N * 3);
      for (let k = 0; k < N; k++) {
        const t = k / (N - 1);
        arr[k * 3] = A.root[0] + (p[0] - A.root[0]) * t;
        arr[k * 3 + 1] =
          A.root[1] + (p[1] - A.root[1]) * t + Math.sin(t * Math.PI) * 0.22;
        arr[k * 3 + 2] = A.root[2] + (p[2] - A.root[2]) * t;
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const branch = new THREE.Line(
        bg,
        new THREE.LineBasicMaterial({
          color: L.color,
          transparent: true,
          opacity: 0.1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      branch.frustumCulled = false;
      scene.add(branch);
      const node = {
        L,
        mesh,
        mat,
        edge,
        glow,
        branch,
        N,
        at: leafAt[L.id] ?? 1e9,
      };
      leafNodes.push(node);
      nodes[L.id] = node;
    });
  } else if (sceneName === "cloud") {
    nodes.site = serverTower(A.site, C.mint);
    const dmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 1,
    });
    solidMats.push({ m: dmat, base: 1 });
    const dOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), dmat);
    dOct.position.set(...A.dns);
    const de = edges(dOct, C.cyan, 0.8);
    scene.add(dOct);
    ring(A.dns[0], 0.04, A.dns[2], 1.0, C.cyan);
    disc(A.dns[0], A.dns[2], C.cyan, 2.4, 0.22);
    resolverNode = { mesh: dOct, edge: de, mat: dmat, baseY: A.dns[1] };
    nodes.dns = resolverNode;
    const bgeo = new THREE.BoxGeometry(7.6, 6.0, 3.8);
    const bmesh = new THREE.Mesh(
      bgeo,
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    bmesh.position.set(5.4, 3.15, 0.1);
    cloudBoundary = new THREE.LineSegments(
      new THREE.EdgesGeometry(bgeo),
      new THREE.LineDashedMaterial({
        color: 0x4e86c8,
        transparent: true,
        opacity: 0.08,
        dashSize: 0.24,
        gapSize: 0.18,
      }),
    );
    cloudBoundary.computeLineDistances();
    bmesh.add(cloudBoundary);
    scene.add(bmesh);
    cloudFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 3.8),
      new THREE.MeshBasicMaterial({
        color: 0x0e2740,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    cloudFloor.rotation.x = -Math.PI / 2;
    cloudFloor.position.set(5.4, 0.03, 0.1);
    scene.add(cloudFloor);
    [
      ["assets", C.mint],
      ["backup", C.amber],
    ].forEach(([id, col]) => {
      const p = A[id];
      const mat = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.42,
        metalness: 0.32,
        emissive: col,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.08,
      });
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.5, 1.15, 26),
        mat,
      );
      body.position.set(p[0], 0.6, p[2]);
      const edge = edges(body, col, 0.18);
      scene.add(body);
      const bands = [];
      [0.32, 0.86].forEach((y) => {
        const bm = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.08,
        });
        glowMats.push({ m: bm, base: 0.6 });
        const band = new THREE.Mesh(
          new THREE.TorusGeometry(0.6, 0.022, 6, 40),
          bm,
        );
        band.rotation.x = Math.PI / 2;
        band.position.set(p[0], y, p[2]);
        scene.add(band);
        bands.push(bm);
      });
      const glow = sprite(col, 2.1, 0.55);
      glow.position.set(p[0], 1.0, p[2]);
      const r = ring(p[0], 0.05, p[2], 1.0, col);
      disc(p[0], p[2], col, 2.6, 0.2);
      const node = {
        id,
        col,
        mat,
        edge,
        glow,
        ring: r,
        bands,
        mesh: body,
        at: assetAt[id] ?? 1e9,
      };
      assetNodes.push(node);
      nodes[id] = node;
    });
    const ap = A.app;
    const appGroup = new THREE.Group();
    appGroup.position.set(...ap);
    const appMat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.3,
      emissive: C.violet,
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.08,
    });
    const appEdgeMats = [];
    for (let i = 0; i < 3; i++) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.22, 1.05),
        appMat,
      );
      plate.position.y = i * 0.32 - 0.32;
      const e = edges(plate, C.violet, 0.18);
      appEdgeMats.push(e.material);
      appGroup.add(plate);
    }
    scene.add(appGroup);
    const appGlow = sprite(C.violet, 2.4, 0.55);
    appGlow.position.set(...ap);
    const appRing = ring(ap[0], 0.05, ap[2], 1.2, C.violet);
    disc(ap[0], ap[2], C.violet, 3.0, 0.2);
    const appNode = {
      id: "app",
      col: C.violet,
      mat: appMat,
      edgeMats: appEdgeMats,
      glow: appGlow,
      ring: appRing,
      mesh: appGroup,
      baseY: ap[1],
      at: assetAt.app ?? 1e9,
    };
    assetNodes.push(appNode);
    nodes.app = appNode;
    const op = A.orphan;
    const orMat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.5,
      metalness: 0.2,
      emissive: C.orange,
      emissiveIntensity: 0.04,
      transparent: true,
      opacity: 0.05,
    });
    const orMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), orMat);
    orMesh.position.set(...op);
    const orEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(orMesh.geometry),
      new THREE.LineDashedMaterial({
        color: C.orange,
        transparent: true,
        opacity: 0.2,
        dashSize: 0.13,
        gapSize: 0.1,
      }),
    );
    orEdge.computeLineDistances();
    orMesh.add(orEdge);
    scene.add(orMesh);
    const orGlow = sprite(C.orange, 2.2, 0.5);
    orGlow.position.set(...op);
    const orRing = ring(op[0], 0.05, op[2], 1.1, C.orange);
    disc(op[0], op[2], C.orange, 2.8, 0.16);
    const orNode = {
      id: "orphan",
      col: C.orange,
      mat: orMat,
      edge: orEdge,
      glow: orGlow,
      ring: orRing,
      mesh: orMesh,
      at: assetAt.orphan ?? 1e9,
      warn: true,
    };
    assetNodes.push(orNode);
    nodes.orphan = orNode;
  } else if (sceneName === "staff") {
    const jobsGroup = new THREE.Group();
    jobsGroup.position.set(...A.jobs);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.3, 0.12),
      blueprint(),
    );
    edges(board, C.amber, 0.7);
    jobsGroup.add(board);
    [-0.34, 0, 0.34].forEach((y, i) => {
      const lm = new THREE.MeshBasicMaterial({
        color: C.amber,
        transparent: true,
        opacity: 0.5,
      });
      glowMats.push({ m: lm, base: 0.5 });
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5 - i * 0.34, 0.09),
        lm,
      );
      line.position.set(-0.12 + i * 0.12, y, 0.07);
      jobsGroup.add(line);
    });
    scene.add(jobsGroup);
    disc(A.jobs[0], A.jobs[2], C.amber, 2.8, 0.22);
    sourceNodes.push({ mesh: jobsGroup, baseY: A.jobs[1] });
    const forgeGroup = new THREE.Group();
    forgeGroup.position.set(...A.forge);
    const repo = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.3, 1.3),
      blueprint(),
    );
    edges(repo, C.violet, 0.75);
    forgeGroup.add(repo);
    for (let i = 0; i < 4; i++) {
      const cm = new THREE.MeshStandardMaterial({
        color: C.violet,
        emissive: C.violet,
        emissiveIntensity: 0.8,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), cm);
      dot.position.set(-0.45 + i * 0.3, -0.75, 0.68);
      forgeGroup.add(dot);
    }
    scene.add(forgeGroup);
    disc(A.forge[0], A.forge[2], C.violet, 2.8, 0.22);
    sourceNodes.push({ mesh: forgeGroup, baseY: A.forge[1] });
    const im = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 1,
    });
    solidMats.push({ m: im, base: 1 });
    const iOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), im);
    iOct.position.set(...A.index);
    const ie = edges(iOct, C.cyan, 0.8);
    scene.add(iOct);
    ring(A.index[0], 0.04, A.index[2], 1.0, C.cyan);
    disc(A.index[0], A.index[2], C.cyan, 2.4, 0.22);
    resolverNode = { mesh: iOct, edge: ie, mat: im, baseY: A.index[1] };
    nodes.index = resolverNode;
    const ggeo = new THREE.BoxGeometry(7.4, 5.6, 3.2);
    const gmesh = new THREE.Mesh(
      ggeo,
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    gmesh.position.set(5.4, 3.4, 0);
    graphBoundary = new THREE.LineSegments(
      new THREE.EdgesGeometry(ggeo),
      new THREE.LineDashedMaterial({
        color: 0x4e86c8,
        transparent: true,
        opacity: 0.08,
        dashSize: 0.24,
        gapSize: 0.18,
      }),
    );
    graphBoundary.computeLineDistances();
    gmesh.add(graphBoundary);
    scene.add(gmesh);
    PEOPLE.forEach((P) => {
      const p = A[P.id];
      const mat = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.62,
        metalness: 0.18,
        emissive: P.color,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.07,
      });
      const g = new THREE.Group();
      g.position.set(p[0], 0, p[2]);
      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.24, 0.42, 6, 16),
        mat,
      );
      torso.position.y = p[1] + 0.48;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), mat);
      head.position.y = p[1] + 1.02;
      const e1 = edges(torso, P.color, 0.18),
        e2 = edges(head, P.color, 0.18);
      g.add(torso, head);
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.6, 0.08, 26),
        blueprint(),
      );
      pedestal.position.y = p[1];
      g.add(pedestal);
      scene.add(g);
      const glow = sprite(P.color, 2.0, 0.5);
      glow.position.set(p[0], p[1] + 0.7, p[2]);
      const r = ring(p[0], p[1] + 0.06, p[2], 0.72, P.color);
      disc(p[0], p[2], P.color, 2.2, 0.18);
      let line = null;
      if (P.id !== "lead") {
        const a = A.lead,
          N = 20,
          arr = new Float32Array(N * 3);
        for (let k = 0; k < N; k++) {
          const t = k / (N - 1);
          arr[k * 3] = a[0] + (p[0] - a[0]) * t;
          arr[k * 3 + 1] =
            a[1] +
            0.2 +
            (p[1] + 1.1 - (a[1] + 0.2)) * t +
            Math.sin(t * Math.PI) * 0.18;
          arr[k * 3 + 2] = a[2] + (p[2] - a[2]) * t;
        }
        const lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
        line = new THREE.Line(
          lg,
          new THREE.LineBasicMaterial({
            color: P.color,
            transparent: true,
            opacity: 0.08,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        line.frustumCulled = false;
        scene.add(line);
      }
      const node = {
        id: P.id,
        col: P.color,
        mat,
        edges: [e1.material, e2.material],
        glow,
        ring: r,
        mesh: g,
        line,
        N: 20,
        baseY: p[1],
        at: personAt[P.id] ?? 1e9,
      };
      personNodes.push(node);
      nodes[P.id] = node;
    });
    patternNode = textPlate(2.6, 0.66, A.pattern, C.orange, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#FF8A3D";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 34px monospace";
      g.fillStyle = "#FF8A3D";
      g.fillText("f.last@acme-corp.example", 22, h * 0.46);
      g.font = "20px monospace";
      g.fillStyle = "#8FA9C4";
      g.fillText("inferred · unverified", 22, h * 0.78);
    });
    patternNode.at = patternAt ?? 1e9;
    nodes.pattern = patternNode;
  } else if (sceneName === "ftp") {
    nodes.ftp = serverTower(A.ftp, C.mint);
    ctrlLine = channel(
      [A.pent[0] + 0.8, 1.5, A.pent[2] - 0.3],
      A.ftp,
      0.9,
      C.cyan,
    );
    dataLine = channel(
      [A.pent[0] + 0.8, 1.9, A.pent[2] - 0.5],
      A.data,
      1.9,
      C.violet,
    );
    const dmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.violet,
      emissiveIntensity: 0.1,
      transparent: true,
      opacity: 0.12,
    });
    const dBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), dmat);
    dBox.position.set(...A.data);
    const dEdge = edges(dBox, C.violet, 0.2);
    scene.add(dBox);
    const dGlow = sprite(C.violet, 1.8, 0.5);
    dGlow.position.set(...A.data);
    nodes.data = { mat: dmat, edge: dEdge.material, glow: dGlow };
    bannerNode = textPlate(2.5, 0.58, A.banner, C.mint, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#46F2A6";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 34px monospace";
      g.fillStyle = "#46F2A6";
      g.fillText("220 (vsFTPd 3.0.3)", 22, h * 0.62);
    });
    const fp = A.files;
    const fGroup = new THREE.Group();
    fGroup.position.set(fp[0], 0, fp[2]);
    for (let i = 0; i < 3; i++) {
      const fm = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.5,
        metalness: 0.25,
        emissive: C.violet,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.06,
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 1.1), fm);
      plate.position.y = fp[1] + i * 0.3 - 0.3;
      plate.rotation.y = (i - 1) * 0.08;
      const e = edges(plate, C.violet, 0.16);
      fGroup.add(plate);
      fileNodes.push({ mat: fm, edge: e.material, mesh: plate });
    }
    scene.add(fGroup);
    const fGlow = sprite(C.violet, 2.4, 0.5);
    fGlow.position.set(fp[0], fp[1], fp[2]);
    ring(fp[0], 0.05, fp[2], 1.1, C.violet);
    disc(fp[0], fp[2], C.violet, 2.6, 0.18);
    nodes.files = { glow: fGlow, group: fGroup, baseY: fp[1] };
    const mm = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.45,
      metalness: 0.3,
      emissive: C.orange,
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.05,
    });
    const mPlate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 1.1), mm);
    mPlate.position.set(fp[0], fp[1] + 0.66, fp[2]);
    const mEdge = edges(mPlate, C.orange, 0.14);
    scene.add(mPlate);
    const mGlow = sprite(C.orange, 1.9, 0.5);
    mGlow.position.set(fp[0], fp[1] + 0.66, fp[2]);
    markerNode = { mat: mm, edge: mEdge.material, glow: mGlow, mesh: mPlate };
  } else if (sceneName === "smb") {
    nodes.smb = serverTower(A.smb, C.blue);
    sessionLine = channel(
      [A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3],
      A.smb,
      1.1,
      C.cyan,
    );
    const amat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const aMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.13, 10, 32),
      amat,
    );
    aMesh.position.set(...A.auth);
    aMesh.rotation.y = 0.5;
    const aEdge = edges(aMesh, C.cyan, 0.2);
    scene.add(aMesh);
    const aGlow = sprite(C.cyan, 2.0, 0.5);
    aGlow.position.set(...A.auth);
    ring(A.auth[0], 0.05, A.auth[2], 0.95, C.cyan);
    disc(A.auth[0], A.auth[2], C.cyan, 2.4, 0.2);
    authNode = { mat: amat, edge: aEdge.material, glow: aGlow, mesh: aMesh };
    signNode = textPlate(1.9, 0.62, A.sign, C.amber, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#FFC24D";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 30px monospace";
      g.fillStyle = "#FFC24D";
      g.fillText("signing: optional", 20, h * 0.6);
    });
    domainNode = textPlate(2.4, 0.6, A.domain, C.ice, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#E9F4FF";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 30px monospace";
      g.fillStyle = "#E9F4FF";
      g.fillText("ACME · Win Srv 2019", 20, h * 0.6);
    });
    SHARES.forEach((S) => {
      const p = A[S.id];
      const mat = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.45,
        metalness: 0.3,
        emissive: S.color,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.07,
      });
      let mesh, edge;
      if (S.id === "ipc") {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.34, 0.34, 1.5, 20, 1, true),
          mat,
        );
        mesh.rotation.z = Math.PI / 2;
        mesh.position.set(...p);
        edge = edges(mesh, S.color, 0.18);
      } else {
        mesh = new THREE.Group();
        mesh.position.set(...p);
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.7, 1.05, 0.22),
          mat,
        );
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.22), mat);
        tab.position.set(-0.5, 0.62, 0);
        edge = edges(body, S.color, 0.18);
        edges(tab, S.color, 0.18);
        mesh.add(body, tab);
      }
      scene.add(mesh);
      const glow = sprite(S.color, 2.2, 0.5);
      glow.position.set(...p);
      const r = ring(p[0], 0.05, p[2], 1.0, S.color);
      disc(p[0], p[2], S.color, 2.6, 0.18);
      const link = channel(A.smb, p, 0.5, S.color);
      shareLinks.push({ id: S.id, ...link });
      const node = {
        id: S.id,
        col: S.color,
        mat,
        edge: edge.material,
        glow,
        ring: r,
        mesh,
        at: shareAt[S.id] ?? 1e9,
        perm: permAt[S.id] ?? 1e9,
        baseY: p[1],
      };
      shareNodes.push(node);
      nodes[S.id] = node;
    });
  } else if (sceneName === "nfs") {
    nodes.nfs = serverTower(A.nfs, C.blue);
    const rGroup = new THREE.Group();
    rGroup.position.set(...A.rpc);
    const rmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const rBox = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.5), rmat);
    const rEdge = edges(rBox, C.cyan, 0.2);
    rGroup.add(rBox);
    const ports = [];
    for (let i = 0; i < 5; i++) {
      const pm = new THREE.MeshStandardMaterial({
        color: C.cyan,
        emissive: C.cyan,
        emissiveIntensity: 0.1,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), pm);
      dot.position.set(-0.62 + i * 0.31, -0.24, 0.28);
      rGroup.add(dot);
      ports.push(pm);
    }
    scene.add(rGroup);
    const rGlow = sprite(C.cyan, 2.4, 0.5);
    rGlow.position.set(...A.rpc);
    ring(A.rpc[0], 0.05, A.rpc[2], 1.1, C.cyan);
    disc(A.rpc[0], A.rpc[2], C.cyan, 2.6, 0.2);
    rpcNode = {
      mat: rmat,
      edge: rEdge.material,
      glow: rGlow,
      mesh: rGroup,
      ports,
      baseY: A.rpc[1],
    };
    uidNode = textPlate(2.2, 0.6, A.uid, C.violet, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#9D7BFF";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 32px monospace";
      g.fillStyle = "#9D7BFF";
      g.fillText("uid=1000 gid=1000", 20, h * 0.44);
      g.font = "19px monospace";
      g.fillStyle = "#8FA9C4";
      g.fillText("AUTH_SYS · server believes it", 20, h * 0.78);
    });
    const sq = A.squash;
    const smat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.3,
      emissive: C.orange,
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.07,
    });
    const sPlate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.62, 0.12), smat);
    sPlate.position.set(...sq);
    const sEdge = edges(sPlate, C.orange, 0.18);
    const faceFor = (txt, sub, col) => {
      const f = new THREE.Mesh(
        new THREE.PlaneGeometry(2.44, 0.52),
        new THREE.MeshBasicMaterial({
          map: plateTex(2.6, 0.62, (g, w, h) => {
            g.fillStyle = "#061420";
            g.fillRect(0, 0, w, h);
            g.strokeStyle = col;
            g.lineWidth = 3;
            g.strokeRect(4, 4, w - 8, h - 8);
            g.font = "600 32px monospace";
            g.fillStyle = col;
            g.fillText(txt, 20, h * 0.46);
            g.font = "19px monospace";
            g.fillStyle = "#8FA9C4";
            g.fillText(sub, 20, h * 0.8);
          }),
          transparent: true,
          opacity: 0.08,
        }),
      );
      f.position.z = 0.07;
      sPlate.add(f);
      return f.material;
    };
    const faceSafe = faceFor("root_squash", "root becomes nobody", "#46F2A6");
    const faceRisk = faceFor(
      "no_root_squash ?",
      "root stays root — verify",
      "#FF8A3D",
    );
    faceRisk.opacity = 0;
    scene.add(sPlate);
    const sGlow = sprite(C.orange, 2.6, 0.5);
    sGlow.position.set(...sq);
    ring(sq[0], 0.05, sq[2], 1.3, C.orange);
    disc(sq[0], sq[2], C.orange, 2.9, 0.18);
    squashNode = {
      mat: smat,
      edge: sEdge.material,
      faceSafe,
      faceRisk,
      glow: sGlow,
      mesh: sPlate,
    };
    EXPORTS.forEach((E) => {
      const p = A[E.id];
      const f = folder(p, E.color);
      const glow = sprite(E.color, 2.2, 0.5);
      glow.position.set(...p);
      const r = ring(p[0], 0.05, p[2], 1.0, E.color);
      disc(p[0], p[2], E.color, 2.6, 0.18);
      const link = channel(A.nfs, p, 0.5, E.color);
      exportLinks.push({ id: E.id, ...link });
      const node = {
        id: E.id,
        col: E.color,
        ...f,
        glow,
        ring: r,
        baseY: p[1],
        at: exportAt[E.id] ?? 1e9,
      };
      exportNodes.push(node);
      nodes[E.id] = node;
    });
    mountLine = channel(
      [A.pent[0] + 0.8, 1.7, A.pent[2] - 0.3],
      A.share,
      1.4,
      C.mint,
    );
  } else if (sceneName === "dns") {
    nodes.ns = serverTower(A.ns, C.cyan);
    udpLine = channel(
      [A.pent[0] + 0.8, 1.5, A.pent[2] - 0.3],
      A.ns,
      0.8,
      C.cyan,
    );
    tcpLine = channel(
      [A.pent[0] + 0.8, 2.0, A.pent[2] - 0.5],
      A.ns,
      2.1,
      C.violet,
    );
    verNode = textPlate(2.3, 0.58, A.ver, C.ice, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#E9F4FF";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 32px monospace";
      g.fillStyle = "#E9F4FF";
      g.fillText("9.16.1-Ubuntu", 20, h * 0.44);
      g.font = "19px monospace";
      g.fillStyle = "#8FA9C4";
      g.fillText("version.bind · CHAOS TXT", 20, h * 0.8);
    });
    const gmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.amber,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const gMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.13, 10, 32),
      gmat,
    );
    gMesh.position.set(...A.gate);
    gMesh.rotation.y = 0.5;
    const gEdge = edges(gMesh, C.amber, 0.2);
    scene.add(gMesh);
    const gGlow = sprite(C.amber, 2.1, 0.5);
    gGlow.position.set(...A.gate);
    ring(A.gate[0], 0.05, A.gate[2], 0.98, C.amber);
    disc(A.gate[0], A.gate[2], C.amber, 2.5, 0.2);
    gateNode = { mat: gmat, edge: gEdge.material, glow: gGlow, mesh: gMesh };
    const zp = A.zone;
    zoneGroup = new THREE.Group();
    zoneGroup.position.set(zp[0], 0, zp[2]);
    for (let i = 0; i < 6; i++) {
      const zm = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.5,
        metalness: 0.25,
        emissive: C.mint,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.06,
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 1.2), zm);
      plate.position.y = zp[1] + i * 0.26 - 0.65;
      plate.rotation.y = (i - 2.5) * 0.06;
      const e = edges(plate, C.mint, 0.16);
      zoneGroup.add(plate);
      zonePlates.push({ mat: zm, edge: e.material, mesh: plate });
    }
    scene.add(zoneGroup);
    zoneGlow = sprite(C.mint, 2.8, 0.5);
    zoneGlow.position.set(zp[0], zp[1], zp[2]);
    ring(zp[0], 0.05, zp[2], 1.2, C.mint);
    disc(zp[0], zp[2], C.mint, 2.9, 0.2);
    nodes.zone = { glow: zoneGlow, group: zoneGroup, baseY: zp[1] };
  } else if (sceneName === "smtp") {
    nodes.mx = serverTower(A.mx, C.mint);
    plainWire = channel(
      [A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3],
      A.mx,
      1.0,
      C.cyan,
    );
    tlsWire = channel(
      [A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3],
      A.mx,
      1.0,
      C.mint,
    );
    const pGroup = new THREE.Group();
    pGroup.position.set(...A.ports);
    const pmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 0.5), pmat);
    const pEdge = edges(pBox, C.cyan, 0.2);
    pGroup.add(pBox);
    const lamps = [];
    [
      [-0.62, C.mint],
      [0, C.cyan],
      [0.62, C.dim],
    ].forEach(([x, col]) => {
      const lm = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.1,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), lm);
      dot.position.set(x, -0.2, 0.28);
      pGroup.add(dot);
      lamps.push(lm);
    });
    scene.add(pGroup);
    const pGlow = sprite(C.cyan, 2.5, 0.5);
    pGlow.position.set(...A.ports);
    ring(A.ports[0], 0.05, A.ports[2], 1.15, C.cyan);
    disc(A.ports[0], A.ports[2], C.cyan, 2.7, 0.2);
    portsNode = {
      mat: pmat,
      edge: pEdge.material,
      glow: pGlow,
      mesh: pGroup,
      lamps,
      baseY: A.ports[1],
    };
    envNode = textPlate(2.5, 0.66, A.env, C.orange, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#FF8A3D";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 28px monospace";
      g.fillStyle = "#FF8A3D";
      g.fillText("MAIL FROM · RCPT TO", 18, h * 0.42);
      g.font = "19px monospace";
      g.fillStyle = "#8FA9C4";
      g.fillText("envelope ≠ From: header", 18, h * 0.78);
    });
    const dp = A.dir;
    dirGroup = new THREE.Group();
    dirGroup.position.set(dp[0], 0, dp[2]);
    for (let i = 0; i < 4; i++) {
      const dm = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.5,
        metalness: 0.25,
        emissive: C.violet,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.06,
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.15), dm);
      plate.position.y = dp[1] + i * 0.28 - 0.5;
      plate.rotation.y = (i - 1.5) * 0.07;
      const e = edges(plate, C.violet, 0.16);
      dirGroup.add(plate);
      dirPlates.push({ mat: dm, edge: e.material, mesh: plate });
    }
    scene.add(dirGroup);
    dirGlow = sprite(C.violet, 2.6, 0.5);
    dirGlow.position.set(dp[0], dp[1], dp[2]);
    ring(dp[0], 0.05, dp[2], 1.15, C.violet);
    disc(dp[0], dp[2], C.violet, 2.8, 0.2);
    nodes.dir = { glow: dirGlow, group: dirGroup, baseY: dp[1] };
    const rmat2 = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.amber,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const rMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.14, 10, 32),
      rmat2,
    );
    rMesh.position.set(...A.gate);
    rMesh.rotation.y = 0.5;
    const rEdge2 = edges(rMesh, C.amber, 0.2);
    scene.add(rMesh);
    const rGlow2 = sprite(C.amber, 2.1, 0.5);
    rGlow2.position.set(...A.gate);
    ring(A.gate[0], 0.05, A.gate[2], 0.98, C.amber);
    disc(A.gate[0], A.gate[2], C.amber, 2.5, 0.2);
    relayNode = {
      mat: rmat2,
      edge: rEdge2.material,
      glow: rGlow2,
      mesh: rMesh,
    };
    tlsNode = textPlate(2.4, 0.6, A.tls, C.mint, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#46F2A6";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 30px monospace";
      g.fillStyle = "#46F2A6";
      g.fillText("STARTTLS · TLSv1.3", 18, h * 0.44);
      g.font = "19px monospace";
      g.fillStyle = "#8FA9C4";
      g.fillText("offered — not required", 18, h * 0.8);
    });
  } else if (sceneName === "mail") {
    nodes.mail = serverTower(A.mail, C.violet);
    mailPlain = channel(
      [A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3],
      A.mail,
      1.0,
      C.cyan,
    );
    mailTls = channel(
      [A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3],
      A.mail,
      1.0,
      C.mint,
    );
    const pGroup = new THREE.Group();
    pGroup.position.set(...A.ports);
    const pmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 0.5), pmat);
    const pEdge = edges(pBox, C.cyan, 0.2);
    pGroup.add(pBox);
    const lamps = [];
    [
      [-0.84, C.amber],
      [-0.28, C.violet],
      [0.28, C.mint],
      [0.84, C.cyan],
    ].forEach(([x, col]) => {
      const lm = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.1,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), lm);
      dot.position.set(x, -0.2, 0.28);
      pGroup.add(dot);
      lamps.push(lm);
    });
    scene.add(pGroup);
    const pGlow = sprite(C.cyan, 2.8, 0.5);
    pGlow.position.set(...A.ports);
    ring(A.ports[0], 0.05, A.ports[2], 1.3, C.cyan);
    disc(A.ports[0], A.ports[2], C.cyan, 3.0, 0.2);
    mailPorts = {
      mat: pmat,
      edge: pEdge.material,
      glow: pGlow,
      mesh: pGroup,
      lamps,
      baseY: A.ports[1],
    };
    const cp = A.caps;
    const cmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.3,
      emissive: C.mint,
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.07,
    });
    const cPlate = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.66, 0.12), cmat);
    cPlate.position.set(...cp);
    const cEdge = edges(cPlate, C.mint, 0.18);
    const capFace = (txt, sub, col) => {
      const f = new THREE.Mesh(
        new THREE.PlaneGeometry(2.64, 0.56),
        new THREE.MeshBasicMaterial({
          map: plateTex(2.8, 0.66, (g, w, h) => {
            g.fillStyle = "#061420";
            g.fillRect(0, 0, w, h);
            g.strokeStyle = col;
            g.lineWidth = 3;
            g.strokeRect(4, 4, w - 8, h - 8);
            g.font = "600 30px monospace";
            g.fillStyle = col;
            g.fillText(txt, 18, h * 0.44);
            g.font = "18px monospace";
            g.fillStyle = "#8FA9C4";
            g.fillText(sub, 18, h * 0.8);
          }),
          transparent: true,
          opacity: 0.08,
        }),
      );
      f.position.z = 0.07;
      cPlate.add(f);
      return f.material;
    };
    const faceLocked = capFace(
      "LOGINDISABLED",
      "TLS first — a working control",
      "#46F2A6",
    );
    const faceOpen = capFace(
      "AUTH=PLAIN allowed",
      "only after STARTTLS",
      "#FFC24D",
    );
    faceOpen.opacity = 0;
    scene.add(cPlate);
    const cGlow = sprite(C.mint, 2.8, 0.5);
    cGlow.position.set(...cp);
    ring(cp[0], 0.05, cp[2], 1.4, C.mint);
    disc(cp[0], cp[2], C.mint, 3.1, 0.18);
    capsNode = {
      mat: cmat,
      edge: cEdge.material,
      faceLocked,
      faceOpen,
      glow: cGlow,
      mesh: cPlate,
    };
    storeNode = stack(A.store, C.violet, 5);
    nodes.store = storeNode;
    localNode = stack(A.local, C.cyan, 2, 1.5, 1.0);
    nodes.local = localNode;
    ntlmNode = textPlate(2.6, 0.66, A.ntlm, C.orange, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#FF8A3D";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 28px monospace";
      g.fillStyle = "#FF8A3D";
      g.fillText("ACME · MX01", 18, h * 0.42);
      g.font = "18px monospace";
      g.fillStyle = "#8FA9C4";
      g.fillText("mx01.acme.local · 10.0.17763", 18, h * 0.8);
    });
  } else if (sceneName === "snmp") {
    nodes.agent = serverTower(A.agent, C.cyan);
    snmpWire = channel(
      [A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3],
      A.agent,
      0.9,
      C.cyan,
    );
    const gmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.amber,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const gMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.15, 10, 32),
      gmat,
    );
    gMesh.position.set(...A.gate);
    gMesh.rotation.y = 0.5;
    const gEdge = edges(gMesh, C.amber, 0.2);
    scene.add(gMesh);
    const gGlow = sprite(C.amber, 2.2, 0.5);
    gGlow.position.set(...A.gate);
    ring(A.gate[0], 0.05, A.gate[2], 1.0, C.amber);
    disc(A.gate[0], A.gate[2], C.amber, 2.6, 0.2);
    commGate = { mat: gmat, edge: gEdge.material, glow: gGlow, mesh: gMesh };
    const rmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.35,
      metalness: 0.4,
      emissive: C.ice,
      emissiveIntensity: 0.08,
      transparent: true,
      opacity: 0.08,
    });
    const rMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), rmat);
    rMesh.position.set(...A.root);
    const rEdge = edges(rMesh, C.ice, 0.22);
    scene.add(rMesh);
    const rGlow = sprite(C.ice, 2.4, 0.5);
    rGlow.position.set(...A.root);
    const rRing = ring(A.root[0], 0.05, A.root[2], 1.3, C.ice);
    disc(A.root[0], A.root[2], C.ice, 3.0, 0.2);
    mibRoot = {
      mat: rmat,
      edge: rEdge.material,
      glow: rGlow,
      ring: rRing,
      mesh: rMesh,
    };
    BRANCHES.forEach((B) => {
      const p = A[B.id];
      const mat = new THREE.MeshStandardMaterial({
        color: C.panel,
        roughness: 0.4,
        metalness: 0.35,
        emissive: B.color,
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 0.06,
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), mat);
      mesh.position.set(...p);
      const e = edges(mesh, B.color, 0.16);
      scene.add(mesh);
      const glow = sprite(B.color, 1.6, 0.55);
      glow.position.set(...p);
      const r = ring(p[0], 0.05, p[2], 0.8, B.color);
      disc(p[0], p[2], B.color, 2.1, 0.16);
      const link = twig(A.root, p, B.color, 0.24);
      const node = {
        id: B.id,
        col: B.color,
        mat,
        edge: e.material,
        glow,
        ring: r,
        mesh,
        link,
        at: branchAt[B.id] ?? 1e9,
        baseY: p[1],
      };
      branchNodes.push(node);
      nodes[B.id] = node;
    });
    const tmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.violet,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.07,
    });
    const tMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.13, 10, 28),
      tmat,
    );
    tMesh.position.set(...A.trap);
    tMesh.rotation.x = Math.PI / 2.4;
    const tEdge = edges(tMesh, C.violet, 0.18);
    scene.add(tMesh);
    const tGlow = sprite(C.violet, 2.0, 0.5);
    tGlow.position.set(...A.trap);
    ring(A.trap[0], 0.05, A.trap[2], 0.9, C.violet);
    disc(A.trap[0], A.trap[2], C.violet, 2.3, 0.18);
    trapNode = {
      mat: tmat,
      edge: tEdge.material,
      glow: tGlow,
      mesh: tMesh,
      baseY: A.trap[1],
    };
  } else {
    /* ---------- mysql: greeting, auth gate, schemas, tables, shut file bridge ---------- */
    nodes.db = serverTower(A.db, C.blue);
    myPlain = channel(
      [A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3],
      A.db,
      1.0,
      C.cyan,
    );
    myTls = channel([A.pent[0] + 0.8, 1.6, A.pent[2] - 0.3], A.db, 1.0, C.mint);

    greetNode = textPlate(2.6, 0.66, A.greet, C.ice, (g, w, h) => {
      g.fillStyle = "#061420";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#E9F4FF";
      g.lineWidth = 3;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = "600 30px monospace";
      g.fillStyle = "#E9F4FF";
      g.fillText("8.0.32 · salt", 18, h * 0.42);
      g.font = "18px monospace";
      g.fillStyle = "#8FA9C4";
      g.fillText("handshake greeting · before auth", 18, h * 0.8);
    });

    /* auth gate: refuses empty password, admits the scoped TLS session */
    const amat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.amber,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const aMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.15, 10, 32),
      amat,
    );
    aMesh.position.set(...A.gate);
    aMesh.rotation.y = 0.5;
    const aEdge = edges(aMesh, C.amber, 0.2);
    scene.add(aMesh);
    const aGlow = sprite(C.amber, 2.2, 0.5);
    aGlow.position.set(...A.gate);
    ring(A.gate[0], 0.05, A.gate[2], 1.0, C.amber);
    disc(A.gate[0], A.gate[2], C.amber, 2.6, 0.2);
    myGate = { mat: amat, edge: aEdge.material, glow: aGlow, mesh: aMesh };

    schemaStack = stack(A.schemas, C.cyan, 5, 2.0, 1.25);
    nodes.schemas = schemaStack;
    tableStack = stack(A.tables, C.violet, 4, 1.7, 1.15);
    nodes.tables = tableStack;

    /* three capability fuses */
    const fGroup = new THREE.Group();
    fGroup.position.set(...A.fuses);
    const fmat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.mint,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const fBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 0.45), fmat);
    const fEdge = edges(fBox, C.mint, 0.2);
    fGroup.add(fBox);
    const lamps = [];
    [-0.66, 0, 0.66].forEach((x) => {
      const lm = new THREE.MeshStandardMaterial({
        color: C.mint,
        emissive: C.mint,
        emissiveIntensity: 0.1,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), lm);
      dot.position.set(x, -0.16, 0.26);
      fGroup.add(dot);
      lamps.push(lm);
    });
    scene.add(fGroup);
    const fGlow = sprite(C.mint, 2.4, 0.5);
    fGlow.position.set(...A.fuses);
    ring(A.fuses[0], 0.05, A.fuses[2], 1.1, C.mint);
    disc(A.fuses[0], A.fuses[2], C.mint, 2.6, 0.2);
    fuseNode = {
      mat: fmat,
      edge: fEdge.material,
      glow: fGlow,
      mesh: fGroup,
      lamps,
      baseY: A.fuses[1],
    };

    /* the filesystem door — visible, and permanently shut */
    const smat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.5,
      metalness: 0.2,
      emissive: C.red,
      emissiveIntensity: 0.04,
      transparent: true,
      opacity: 0.05,
    });
    const sMesh = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 1.1), smat);
    sMesh.position.set(A.fs[0], A.fs[1] + 0.75, A.fs[2]);
    const sEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(sMesh.geometry),
      new THREE.LineDashedMaterial({
        color: C.red,
        transparent: true,
        opacity: 0.16,
        dashSize: 0.14,
        gapSize: 0.11,
      }),
    );
    sEdge.computeLineDistances();
    sMesh.add(sEdge);
    scene.add(sMesh);
    const sGlow = sprite(C.red, 2.2, 0.4);
    sGlow.position.set(A.fs[0], A.fs[1] + 0.75, A.fs[2]);
    ring(A.fs[0], 0.05, A.fs[2], 0.95, C.red);
    disc(A.fs[0], A.fs[2], C.red, 2.4, 0.12);
    fsNode = { mat: smat, edge: sEdge.material, glow: sGlow, mesh: sMesh };
    fileBridge = channel(A.db, [A.fs[0], A.fs[1] + 0.75, A.fs[2]], 0.7, C.red);
  }

  /* event visuals */
  const TRAIL_N = 16,
    GHOSTS = 6;
  const visuals = events.map((ev) => {
    if (ev.k === "packet") {
      const pts = route(ev, A);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 14),
        new THREE.MeshBasicMaterial({ color: ev.color }),
      );
      mesh.visible = false;
      scene.add(mesh);
      const glow = sprite(ev.color, 1.35, 0.9);
      const ghosts = Array.from({ length: GHOSTS }, (_, k) =>
        sprite(ev.color, 0.9 - k * 0.11, 0.5 - k * 0.07),
      );
      const arr = new Float32Array(TRAIL_N * 3);
      const tg = new THREE.BufferGeometry();
      tg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const trail = new THREE.Line(
        tg,
        new THREE.LineBasicMaterial({
          color: ev.color,
          transparent: true,
          opacity: 0.7,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      trail.visible = false;
      trail.frustumCulled = false;
      scene.add(trail);
      const lbl = document.createElement("span");
      lbl.className = "p-label";
      lbl.textContent = ev.label;
      lbl.style.borderLeftColor = hex(ev.color);
      lbl.style.display = "none";
      labelsEl.appendChild(lbl);
      return { ev, pts, mesh, glow, ghosts, trail, arr, lbl, lw: 0, lh: 0 };
    }
    if (ev.k === "ripple") {
      const at = A[ev.at] || A.fw || A.ns;
      const r = new THREE.Mesh(
        new THREE.RingGeometry(0.22, 0.3, 48),
        new THREE.MeshBasicMaterial({
          color: ev.color,
          transparent: true,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      r.position.set(at[0], at[1], at[2]);
      if (A.fw) r.rotation.y = -1.35;
      r.visible = false;
      scene.add(r);
      return { ev, ring: r };
    }
    if (ev.k === "pulse") return { ev, glow: sprite(ev.color, 2, 0.6) };
    return { ev };
  });

  const nodeLbls = S.labels.map((n) => {
    const el = document.createElement("span");
    el.className =
      "n-label" +
      (n.leaf ||
      n.asset ||
      n.person ||
      n.reveal ||
      n.channel ||
      n.share ||
      n.smb ||
      n.exp ||
      n.nfs ||
      n.dq ||
      n.sp ||
      n.mp ||
      n.sq ||
      n.br ||
      n.my
        ? " leaf"
        : "");
    el.textContent = n.t;
    el.style.borderLeftColor = hex(n.c);
    labelsEl.appendChild(el);
    return { ...n, el, v: new THREE.Vector3(...n.p), w: 0, h: 0 };
  });
  requestAnimationFrame(() => {
    nodeLbls.forEach((n) => {
      n.w = n.el.offsetWidth || 70;
      n.h = n.el.offsetHeight || 18;
    });
    visuals.forEach((v) => {
      if (v.lbl) {
        v.lbl.style.display = "";
        v.lw = v.lbl.offsetWidth || 80;
        v.lh = v.lbl.offsetHeight || 18;
        v.lbl.style.display = "none";
      }
    });
  });

  let labelsOn = true,
    trailsOn = true,
    driftOn = !reduced,
    orbitOn = false;
  let glowK = 1,
    dustK = 0.7,
    zoomK = 1,
    xray = false,
    eco = false;
  let trailN = TRAIL_N,
    ghostN = GHOSTS,
    focusId = null,
    typing = false;
  let W = 1,
    H = 1,
    fitScale = 1;
  const proj = new THREE.Vector3(),
    tmp = new THREE.Vector3();

  const applyGlow = () =>
    glowMats.forEach((g) => {
      g.m.opacity = g.base * glowK;
    });
  const applyXray = () => {
    solidMats.forEach((s) => {
      s.m.transparent = true;
      s.m.opacity = s.base * (xray ? 0.26 : 1);
    });
    if (paneMat) paneMat.opacity = xray ? 0.16 : 0.46;
  };
  const applyZoom = () => {
    const dir = camera.position.clone().sub(controls.target);
    camera.position
      .copy(controls.target)
      .addScaledVector(
        dir.normalize(),
        (CAM0.distanceTo(TGT0) * fitScale) / zoomK,
      );
  };
  function resize() {
    W = mount.clientWidth;
    H = mount.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    fitScale = camera.aspect < 0.85 ? 1.6 : camera.aspect < 1.25 ? 1.22 : 1;
    applyZoom();
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  function project(v) {
    proj.copy(v).project(camera);
    if (proj.z > 1) return null;
    return { x: (proj.x * 0.5 + 0.5) * W, y: (-proj.y * 0.5 + 0.5) * H };
  }
  const revealed = (at, T, id, base = 0.5) => {
    const p = clamp01((T - (at ?? 1e9)) / 0.7);
    return p < 0.35 ? 0 : focusId === id ? 1 : base + 0.3 * p;
  };

  function labelAlpha(n, T) {
    if (n.channel === "ctrl")
      return controlAt !== null && T >= controlAt ? 0.8 : 0;
    if (n.channel === "data") return dataEnv(T) > 0.15 ? 0.95 : 0;
    if (n.channel === "udp") return queryEnv(T) > 0.15 ? 0.95 : 0;
    if (n.channel === "tcp") return transferEnv(T) > 0.15 ? 0.95 : 0;
    if (n.channel === "smtp")
      return sessionAt !== null && T >= sessionAt ? 0.85 : 0;
    if (n.channel === "imapsess")
      return portsAt !== null && T >= portsAt ? 0.85 : 0;
    if (n.channel === "snmpq")
      return agentAt !== null && T >= agentAt ? 0.85 : 0;
    if (n.channel === "mysqlsess")
      return sessionAt !== null && T >= sessionAt ? 0.85 : 0;
    if (n.reveal === "banner") return revealed(bannerAt, T, "banner");
    if (n.reveal === "files") return revealed(filesAt, T, "files");
    if (n.share) return revealed(shareAt[n.id], T, n.id);
    if (n.smb === "auth") return revealed(sessionAt, T, "auth", 0.6);
    if (n.smb === "sign") return revealed(signAt, T, "sign", 0.6);
    if (n.smb === "domain") return revealed(domainAt, T, "domain", 0.6);
    if (n.exp) return revealed(exportAt[n.id], T, n.id);
    if (n.nfs === "rpc") return revealed(rpcAt, T, "rpc", 0.6);
    if (n.nfs === "uid") return revealed(uidAt, T, "uid", 0.6);
    if (n.nfs === "squash") return revealed(squashAt, T, "squash", 0.6);
    if (n.dq === "ver") return revealed(verAt, T, "ver", 0.6);
    if (n.dq === "gate") return revealed(gateAt, T, "gate", 0.6);
    if (n.dq === "zone") return revealed(zoneAt, T, "zone", 0.6);
    if (n.sp === "ports") return revealed(portsAt, T, "ports", 0.6);
    if (n.sp === "env") return revealed(envAt, T, "env", 0.6);
    if (n.sp === "dir") return revealed(rcptAt, T, "dir", 0.6);
    if (n.sp === "gate") return revealed(relayAt, T, "gate", 0.6);
    if (n.sp === "tls") return revealed(tlsAt, T, "tls", 0.6);
    if (n.mp === "ports") return revealed(portsAt, T, "ports", 0.6);
    if (n.mp === "caps") return revealed(capsAt, T, "caps", 0.6);
    if (n.mp === "store") return revealed(storeAt, T, "store", 0.6);
    if (n.mp === "local") return revealed(localAt, T, "local", 0.6);
    if (n.mp === "ntlm") return revealed(ntlmAt, T, "ntlm", 0.6);
    if (n.sq === "gate") return revealed(communityAt, T, "gate", 0.6);
    if (n.sq === "root") return revealed(rootAt, T, "root", 0.6);
    if (n.sq === "trap") return revealed(trapAt, T, "trap", 0.6);
    if (n.br) return revealed(branchAt[n.id], T, n.id);
    if (n.my === "greet") return revealed(greetAt, T, "greet", 0.6);
    if (n.my === "gate") return revealed(authAt, T, "gate", 0.6);
    if (n.my === "schemas") return revealed(schemasAt, T, "schemas", 0.6);
    if (n.my === "tables") return revealed(tablesAt, T, "tables", 0.6);
    if (n.my === "fuses") return revealed(fusesAt, T, "fuses", 0.6);
    if (n.my === "fs") return revealed(fsAt, T, "fs", 0.5);
    if (n.leaf) return revealed(leafAt[n.id], T, n.id);
    if (n.asset) return revealed(assetAt[n.id], T, n.id);
    if (n.person)
      return revealed(
        n.person === "pattern" ? patternAt : personAt[n.id],
        T,
        n.id,
      );
    if (n.layer !== undefined) {
      const p = clamp01((T - (revealAt[n.layer] ?? 1e9)) / 0.7);
      return focusId === n.id ? 1 : 0.34 + 0.46 * p;
    }
    if (n.minor) return focusId === n.id ? 0.95 : 0.45;
    return focusId === n.id ? 1 : 0.72;
  }

  function drawLabels(T, packetItems) {
    if (!labelsOn) return;
    const items = [];
    for (const n of nodeLbls) {
      const a = labelAlpha(n, T);
      if (a <= 0.02) {
        n.el.style.display = "none";
        continue;
      }
      const p = project(n.v);
      if (!p) {
        n.el.style.display = "none";
        continue;
      }
      const fade = Math.max(
        0.5,
        Math.min(1, 1.35 - camera.position.distanceTo(n.v) / 34),
      );
      n.el.style.display = "";
      n.el.style.opacity = (a * fade).toFixed(2);
      items.push({ el: n.el, x: p.x, y: p.y, w: n.w || 70, h: n.h || 18 });
    }
    for (const it of packetItems) items.push(it);
    items.sort((a, b) => a.y - b.y);
    const placed = [];
    for (const it of items) {
      let guard = 0;
      while (guard++ < 8) {
        let hit = null;
        for (const q of placed) {
          if (
            Math.abs(it.x - q.x) < (it.w + q.w) / 2 + 8 &&
            Math.abs(it.y - it.h / 2 - (q.y - q.h / 2)) < (it.h + q.h) / 2 + 4
          ) {
            hit = q;
            break;
          }
        }
        if (!hit) break;
        it.y = hit.y + it.h + 5;
      }
      it.y = Math.min(Math.max(it.y, it.h + 6), H - 8);
      placed.push(it);
      it.el.style.transform = `translate(-50%,-100%) translate(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px)`;
    }
  }

  const pressed = [];
  function tickKeys(time) {
    if (!typing) {
      if (pressed.length) {
        pressed.forEach((i) => ws.keys.setColorAt(i, ws.dim));
        ws.keys.instanceColor.needsUpdate = true;
        pressed.length = 0;
        ws.keyMat.emissiveIntensity = 0.28 * glowK;
      }
      return;
    }
    pressed.forEach((i) => ws.keys.setColorAt(i, ws.dim));
    pressed.length = 0;
    for (let k = 0; k < 5; k++) {
      const i = Math.floor((time * 11 + k * 17) % ws.keyPos.length);
      ws.keys.setColorAt(i, ws.hot);
      pressed.push(i);
    }
    ws.keys.instanceColor.needsUpdate = true;
    ws.keyMat.emissiveIntensity = (0.45 + Math.sin(time * 18) * 0.15) * glowK;
  }

  const growLine = (obj, p, base, span) => {
    obj.line.material.opacity = (base + span * p) * glowK;
    obj.line.geometry.setDrawRange(
      0,
      Math.max(2, Math.round(2 + (obj.N - 2) * p)),
    );
  };
  const paintPlate = (node, at, id, T) => {
    const p = clamp01((T - (at ?? 1e9)) / 0.7);
    const f = focusId === id ? 0.35 : 0;
    node.mat.opacity = (0.07 + 0.85 * p) * (xray ? 0.3 : 1);
    node.mat.emissiveIntensity = (0.05 + 0.4 * p + f) * glowK;
    node.edge.opacity = 0.18 + 0.6 * p + f * 0.4;
    if (node.face) node.face.opacity = 0.08 + 0.92 * p;
    node.glow.visible = p > 0.02;
    node.glow.material.opacity = (0.4 * p + f * 0.3) * glowK;
    return p;
  };
  const paintGate = (node, at, id, T, drift, time) => {
    const p = clamp01((T - (at ?? 1e9)) / 0.7),
      f = focusId === id ? 0.35 : 0;
    node.mat.opacity = (0.08 + 0.8 * p) * (xray ? 0.3 : 1);
    node.mat.emissiveIntensity = (0.06 + 0.5 * p + f) * glowK;
    node.edge.opacity = 0.2 + 0.6 * p + f * 0.4;
    node.glow.visible = p > 0.02;
    node.glow.material.opacity =
      (0.4 * p +
        f * 0.3 +
        (p > 0.9 && drift ? (Math.sin(time * 2.1) * 0.5 + 0.5) * 0.16 : 0)) *
      glowK;
    if (drift) node.mesh.rotation.z += 0.004;
    return p;
  };
  const paintStack = (node, at, id, T, drift, time, dimLast = 0) => {
    const base = clamp01((T - (at ?? 1e9)) / 0.8),
      f = focusId === id ? 0.3 : 0;
    node.plates.forEach((pl, i) => {
      const p = clamp01((T - ((at ?? 1e9) + i * 0.14)) / 0.55);
      const fade = i === node.plates.length - 1 ? 1 - dimLast * 0.82 : 1;
      pl.mat.opacity = (0.06 + 0.82 * p) * fade * (xray ? 0.3 : 1);
      pl.mat.emissiveIntensity = (0.04 + 0.45 * p + f) * fade * glowK;
      pl.edge.opacity = (0.16 + 0.6 * p + f * 0.4) * fade;
    });
    node.glow.visible = base > 0.02;
    node.glow.material.opacity = (0.4 * base + f * 0.3) * glowK;
    if (drift) node.group.rotation.y = Math.sin(time * 0.5 + node.baseY) * 0.11;
    return base;
  };

  function updateTower(T) {
    let sum = 0;
    layers.forEach((l, i) => {
      const p = clamp01((T - (revealAt[i] ?? 1e9)) / 0.7);
      sum += p;
      const f = focusId === l.L.id ? 0.35 : 0;
      l.mat.opacity = (0.08 + 0.86 * p) * (xray ? 0.3 : 1);
      l.mat.emissiveIntensity = (0.05 + 0.5 * p + f) * glowK;
      l.edge.material.opacity = 0.2 + 0.6 * p + f * 0.4;
      l.strips.forEach((s) => {
        s.opacity = (0.08 + 0.5 * p) * glowK;
      });
      l.ring.visible = p > 0.02;
      l.ring.material.opacity = (0.35 * p + f * 0.4) * glowK;
    });
    const prog = sum / layers.length;
    spineFill.scale.y = Math.max(0.001, prog * 6.2);
    spineFill.position.y = 0.4 + (prog * 6.2) / 2;
    spineFill.material.opacity = 0.85 * glowK;
    if (shellAt !== null)
      shellLine.material.opacity = clamp01((T - shellAt) / 1) * 0.55 * glowK;
  }

  function updateDomain(T, time, drift) {
    const rp = rootAt === null ? 1 : clamp01((T - rootAt) / 0.8);
    const rf = focusId === "root" ? 0.3 : 0;
    rootNode.mat.opacity = (0.12 + 0.85 * rp) * (xray ? 0.3 : 1);
    rootNode.mat.emissiveIntensity = (0.1 + 0.6 * rp + rf) * glowK;
    rootNode.edge.material.opacity = 0.3 + 0.55 * rp + rf * 0.4;
    rootNode.glow.visible = rp > 0.02;
    rootNode.glow.material.opacity = (0.45 * rp + rf * 0.3) * glowK;
    rootNode.ring.material.opacity = (0.2 + 0.4 * rp) * glowK;
    if (drift) rootNode.mesh.rotation.y += 0.0035;
    leafNodes.forEach((n) => {
      const p = clamp01((T - n.at) / 0.7),
        f = focusId === n.L.id ? 0.35 : 0;
      n.mat.opacity = (0.07 + 0.88 * p) * (xray ? 0.3 : 1);
      n.mat.emissiveIntensity = (0.05 + 0.6 * p + f) * glowK;
      n.edge.material.opacity = 0.16 + 0.64 * p + f * 0.4;
      n.glow.visible = p > 0.02;
      n.glow.material.opacity = (0.5 * p + f * 0.35) * glowK;
      n.branch.material.opacity = (0.08 + 0.6 * p) * glowK;
      n.branch.geometry.setDrawRange(
        0,
        Math.max(2, Math.round(2 + (n.N - 2) * p)),
      );
      if (drift) n.mesh.rotation.y += 0.006;
    });
    if (drift) {
      resolverNode.mesh.position.y =
        resolverNode.baseY + Math.sin(time * 1.1) * 0.1;
      resolverNode.mesh.rotation.y += 0.005;
      ctStack.rotation.y = Math.sin(time * 0.4) * 0.12;
    }
  }

  function updateCloud(T, time, drift) {
    const cp = cloudAt === null ? 1 : clamp01((T - cloudAt) / 1);
    cloudBoundary.material.opacity = (0.06 + 0.22 * cp) * glowK;
    cloudFloor.material.opacity = (0.08 + 0.16 * cp) * (xray ? 0.4 : 1);
    assetNodes.forEach((n) => {
      const p = clamp01((T - n.at) / 0.7),
        f = focusId === n.id ? 0.35 : 0;
      const warn =
        n.warn && p > 0.9 && drift
          ? (Math.sin(time * 2.6) * 0.5 + 0.5) * 0.25
          : 0;
      n.mat.opacity = (0.06 + 0.86 * p) * (xray ? 0.3 : 1);
      n.mat.emissiveIntensity = (0.04 + 0.5 * p + f + warn) * glowK;
      if (n.edge) n.edge.material.opacity = 0.18 + 0.6 * p + f * 0.4;
      if (n.edgeMats)
        n.edgeMats.forEach((m) => {
          m.opacity = 0.18 + 0.6 * p + f * 0.4;
        });
      n.bands?.forEach((m) => {
        m.opacity = (0.08 + 0.5 * p) * glowK;
      });
      n.glow.visible = p > 0.02;
      n.glow.material.opacity = (0.45 * p + f * 0.35 + warn * 0.4) * glowK;
      n.ring.material.opacity = (0.12 + 0.4 * p + f * 0.3) * glowK;
      if (drift) {
        if (n.id === "app")
          n.mesh.position.y = n.baseY + Math.sin(time * 0.9) * 0.09;
        else n.mesh.rotation.y += n.warn ? 0.004 : 0.002;
      }
    });
    if (drift) {
      resolverNode.mesh.position.y =
        resolverNode.baseY + Math.sin(time * 1.1) * 0.1;
      resolverNode.mesh.rotation.y += 0.005;
    }
  }

  function updateStaff(T, time, drift) {
    const gp = graphAt === null ? 1 : clamp01((T - graphAt) / 1);
    graphBoundary.material.opacity = (0.06 + 0.2 * gp) * glowK;
    personNodes.forEach((n) => {
      const p = clamp01((T - n.at) / 0.7),
        f = focusId === n.id ? 0.35 : 0;
      n.mat.opacity = (0.07 + 0.85 * p) * (xray ? 0.3 : 1);
      n.mat.emissiveIntensity = (0.05 + 0.45 * p + f) * glowK;
      n.edges.forEach((m) => {
        m.opacity = 0.18 + 0.6 * p + f * 0.4;
      });
      n.glow.visible = p > 0.02;
      n.glow.material.opacity = (0.4 * p + f * 0.35) * glowK;
      n.ring.material.opacity = (0.12 + 0.4 * p + f * 0.3) * glowK;
      if (n.line) {
        const lp = clamp01((T - Math.max(n.at, personAt.lead ?? 1e9)) / 0.8);
        n.line.material.opacity = (0.06 + 0.5 * lp) * glowK;
        n.line.geometry.setDrawRange(
          0,
          Math.max(2, Math.round(2 + (n.N - 2) * lp)),
        );
      }
      if (drift) n.mesh.position.y = Math.sin(time * 0.9 + n.baseY) * 0.05;
    });
    paintPlate(patternNode, patternNode.at, "pattern", T);
    if (drift) {
      sourceNodes.forEach((s, i) => {
        s.mesh.position.y = s.baseY + Math.sin(time * 0.8 + i) * 0.1;
      });
      resolverNode.mesh.position.y =
        resolverNode.baseY + Math.sin(time * 1.1) * 0.1;
      resolverNode.mesh.rotation.y += 0.005;
    }
  }

  function updateFtp(T, time, drift) {
    const cp = controlAt === null ? 1 : clamp01((T - controlAt) / 0.8);
    growLine(ctrlLine, cp, 0.06, 0.48);
    if (drift)
      ctrlLine.line.material.dashSize = 0.26 + Math.sin(time * 1.6) * 0.03;
    const de = dataEnv(T);
    dataLine.line.material.opacity = (0.04 + 0.6 * de) * glowK;
    dataLine.line.geometry.setDrawRange(0, de > 0.02 ? dataLine.N : 2);
    nodes.data.mat.opacity = (0.1 + 0.7 * de) * (xray ? 0.3 : 1);
    nodes.data.mat.emissiveIntensity = (0.08 + 0.7 * de) * glowK;
    nodes.data.edge.opacity = 0.18 + 0.6 * de;
    nodes.data.glow.visible = de > 0.05;
    nodes.data.glow.material.opacity = 0.5 * de * glowK;
    paintPlate(bannerNode, bannerAt, "banner", T);
    const fp = clamp01((T - (filesAt ?? 1e9)) / 0.8),
      ff = focusId === "files" ? 0.3 : 0;
    fileNodes.forEach((f, i) => {
      const p = clamp01((T - ((filesAt ?? 1e9) + i * 0.3)) / 0.6);
      f.mat.opacity = (0.06 + 0.8 * p) * (xray ? 0.3 : 1);
      f.mat.emissiveIntensity = (0.04 + 0.4 * p + ff) * glowK;
      f.edge.opacity = 0.16 + 0.6 * p + ff * 0.4;
    });
    nodes.files.glow.visible = fp > 0.02;
    nodes.files.glow.material.opacity = (0.4 * fp + ff * 0.3) * glowK;
    if (drift) nodes.files.group.rotation.y = Math.sin(time * 0.5) * 0.1;
    const mp = clamp01((T - (markerAt ?? 1e9)) / 0.7);
    markerNode.mat.opacity = (0.05 + 0.85 * mp) * (xray ? 0.3 : 1);
    markerNode.mat.emissiveIntensity = (0.04 + 0.55 * mp) * glowK;
    markerNode.edge.opacity = 0.14 + 0.65 * mp;
    markerNode.glow.visible = mp > 0.02;
    markerNode.glow.material.opacity =
      (0.45 * mp +
        (drift ? (Math.sin(time * 2.4) * 0.5 + 0.5) * 0.15 * mp : 0)) *
      glowK;
  }

  function updateSmb(T, time, drift) {
    const sp = sessionAt === null ? 1 : clamp01((T - sessionAt) / 0.8);
    growLine(sessionLine, sp, 0.05, 0.5);
    if (drift)
      sessionLine.line.material.dashSize = 0.26 + Math.sin(time * 1.5) * 0.03;
    const af = focusId === "auth" ? 0.35 : 0;
    authNode.mat.opacity = (0.08 + 0.8 * sp) * (xray ? 0.3 : 1);
    authNode.mat.emissiveIntensity = (0.06 + 0.5 * sp + af) * glowK;
    authNode.edge.opacity = 0.2 + 0.6 * sp + af * 0.4;
    authNode.glow.visible = sp > 0.02;
    authNode.glow.material.opacity = (0.4 * sp + af * 0.3) * glowK;
    if (drift) authNode.mesh.rotation.z += 0.004;
    shareNodes.forEach((n) => {
      const p = clamp01((T - n.at) / 0.7),
        perm = clamp01((T - n.perm) / 0.6);
      const f = focusId === n.id ? 0.35 : 0;
      n.mat.opacity = (0.07 + 0.85 * p) * (xray ? 0.3 : 1);
      n.mat.emissiveIntensity = (0.05 + 0.35 * p + 0.25 * perm + f) * glowK;
      n.edge.opacity = 0.18 + 0.5 * p + 0.2 * perm + f * 0.4;
      n.glow.visible = p > 0.02;
      n.glow.material.opacity = (0.35 * p + 0.2 * perm + f * 0.3) * glowK;
      n.ring.material.opacity = (0.1 + 0.35 * p + f * 0.3) * glowK;
      if (drift)
        n.mesh.position.y = n.baseY + Math.sin(time * 0.9 + n.baseY) * 0.06;
    });
    shareLinks.forEach((l) => {
      const n = shareNodes.find((s) => s.id === l.id);
      growLine(l, clamp01((T - n.at) / 0.8), 0.04, 0.4);
    });
    const signP = paintPlate(signNode, signAt, "sign", T);
    paintPlate(domainNode, domainAt, "domain", T);
    if (signP > 0.9 && drift)
      signNode.glow.material.opacity +=
        (Math.sin(time * 2.2) * 0.5 + 0.5) * 0.18 * glowK;
  }

  function updateNfs(T, time, drift) {
    const rp = clamp01((T - (rpcAt ?? 1e9)) / 0.7),
      rf = focusId === "rpc" ? 0.35 : 0;
    rpcNode.mat.opacity = (0.08 + 0.85 * rp) * (xray ? 0.3 : 1);
    rpcNode.mat.emissiveIntensity = (0.06 + 0.45 * rp + rf) * glowK;
    rpcNode.edge.opacity = 0.2 + 0.6 * rp + rf * 0.4;
    rpcNode.glow.visible = rp > 0.02;
    rpcNode.glow.material.opacity = (0.4 * rp + rf * 0.3) * glowK;
    rpcNode.ports.forEach((m, i) => {
      const on = clamp01((T - ((rpcAt ?? 1e9) + i * 0.22)) / 0.4);
      m.emissiveIntensity = (0.08 + 1.1 * on) * glowK;
    });
    if (drift)
      rpcNode.mesh.position.y = rpcNode.baseY + Math.sin(time * 0.9) * 0.07;
    exportNodes.forEach((n) => {
      const p = clamp01((T - n.at) / 0.7),
        f = focusId === n.id ? 0.35 : 0;
      n.mat.opacity = (0.07 + 0.85 * p) * (xray ? 0.3 : 1);
      n.mat.emissiveIntensity = (0.05 + 0.45 * p + f) * glowK;
      n.edge.opacity = 0.18 + 0.6 * p + f * 0.4;
      n.glow.visible = p > 0.02;
      n.glow.material.opacity = (0.35 * p + f * 0.3) * glowK;
      n.ring.material.opacity = (0.1 + 0.35 * p + f * 0.3) * glowK;
      if (drift)
        n.mesh.position.y = n.baseY + Math.sin(time * 0.85 + n.baseY) * 0.06;
    });
    exportLinks.forEach((l) => {
      const n = exportNodes.find((s) => s.id === l.id);
      growLine(l, clamp01((T - n.at) / 0.8), 0.04, 0.38);
    });
    growLine(
      mountLine,
      mountAt === null ? 0 : clamp01((T - mountAt) / 0.9),
      0.04,
      0.5,
    );
    if (drift)
      mountLine.line.material.dashSize = 0.26 + Math.sin(time * 1.4) * 0.03;
    paintPlate(uidNode, uidAt, "uid", T);
    const sp = paintPlate(squashNode, squashAt, "squash", T);
    squashNode.faceSafe.opacity = (0.08 + 0.9 * sp) * (1 - sp);
    squashNode.faceRisk.opacity = 0.95 * sp;
    if (sp > 0.9 && drift)
      squashNode.glow.material.opacity +=
        (Math.sin(time * 2.4) * 0.5 + 0.5) * 0.2 * glowK;
  }

  function updateDns(T, time, drift) {
    const qe = queryEnv(T),
      te = transferEnv(T);
    udpLine.line.material.opacity = (0.04 + 0.55 * qe) * glowK;
    udpLine.line.geometry.setDrawRange(0, qe > 0.02 ? udpLine.N : 2);
    tcpLine.line.material.opacity = (0.04 + 0.65 * te) * glowK;
    tcpLine.line.geometry.setDrawRange(0, te > 0.02 ? tcpLine.N : 2);
    if (drift) {
      udpLine.line.material.dashSize = 0.22 + Math.sin(time * 3.2) * 0.03;
      tcpLine.line.material.dashSize = 0.34 + Math.sin(time * 1.2) * 0.04;
    }
    paintPlate(verNode, verAt, "ver", T);
    paintGate(gateNode, gateAt, "gate", T, drift, time);
    const zp = clamp01((T - (zoneAt ?? 1e9)) / 0.8),
      zf = focusId === "zone" ? 0.3 : 0;
    zonePlates.forEach((z, i) => {
      const p = clamp01((T - ((zoneAt ?? 1e9) + i * 0.1)) / 0.5);
      z.mat.opacity = (0.06 + 0.82 * p) * (xray ? 0.3 : 1);
      z.mat.emissiveIntensity = (0.04 + 0.45 * p + zf) * glowK;
      z.edge.opacity = 0.16 + 0.6 * p + zf * 0.4;
    });
    zoneGlow.visible = zp > 0.02;
    zoneGlow.material.opacity = (0.4 * zp + zf * 0.3) * glowK;
    if (drift) zoneGroup.rotation.y = Math.sin(time * 0.45) * 0.12;
  }

  function updateSmtp(T, time, drift) {
    const sp = sessionAt === null ? 1 : clamp01((T - sessionAt) / 0.8);
    const tp = tlsAt === null ? 0 : clamp01((T - tlsAt) / 0.9);
    growLine(plainWire, sp, 0.05, 0.5 * (1 - tp));
    growLine(tlsWire, sp * tp, 0.0, 0.58);
    if (drift) {
      plainWire.line.material.dashSize = 0.3 + Math.sin(time * 1.3) * 0.03;
      tlsWire.line.material.dashSize = 0.16 + Math.sin(time * 2.6) * 0.02;
    }
    const pp = clamp01((T - (portsAt ?? 1e9)) / 0.7),
      pf = focusId === "ports" ? 0.35 : 0;
    portsNode.mat.opacity = (0.08 + 0.82 * pp) * (xray ? 0.3 : 1);
    portsNode.mat.emissiveIntensity = (0.06 + 0.45 * pp + pf) * glowK;
    portsNode.edge.opacity = 0.2 + 0.6 * pp + pf * 0.4;
    portsNode.glow.visible = pp > 0.02;
    portsNode.glow.material.opacity = (0.4 * pp + pf * 0.3) * glowK;
    const lampAt = [bannerAt, portsAt, portsAt];
    portsNode.lamps.forEach((m, i) => {
      const on = clamp01((T - ((lampAt[i] ?? 1e9) + i * 0.25)) / 0.4);
      m.emissiveIntensity = (0.08 + (i === 2 ? 0.35 : 1.15) * on) * glowK;
    });
    if (drift)
      portsNode.mesh.position.y =
        portsNode.baseY + Math.sin(time * 0.85) * 0.07;
    paintPlate(envNode, envAt, "env", T);
    const tlsP = paintPlate(tlsNode, tlsAt, "tls", T);
    if (tlsP > 0.9 && drift)
      tlsNode.glow.material.opacity +=
        (Math.sin(time * 1.8) * 0.5 + 0.5) * 0.14 * glowK;
    paintGate(relayNode, relayAt, "gate", T, drift, time);
    const dp = clamp01((T - (rcptAt ?? 1e9)) / 0.8),
      df = focusId === "dir" ? 0.3 : 0;
    dirPlates.forEach((d, i) => {
      const p = clamp01((T - ((rcptAt ?? 1e9) + i * 0.35)) / 0.6);
      d.mat.opacity = (0.06 + 0.82 * p) * (xray ? 0.3 : 1);
      d.mat.emissiveIntensity = (0.04 + 0.45 * p + df) * glowK;
      d.edge.opacity = 0.16 + 0.6 * p + df * 0.4;
    });
    dirGlow.visible = dp > 0.02;
    dirGlow.material.opacity = (0.4 * dp + df * 0.3) * glowK;
    if (drift) dirGroup.rotation.y = Math.sin(time * 0.5) * 0.12;
  }

  function updateMail(T, time, drift) {
    const sp = portsAt === null ? 1 : clamp01((T - portsAt) / 0.8);
    const tp = tlsAt === null ? 0 : clamp01((T - tlsAt) / 0.9);
    growLine(mailPlain, sp, 0.05, 0.5 * (1 - tp));
    growLine(mailTls, sp * tp, 0.0, 0.58);
    if (drift) {
      mailPlain.line.material.dashSize = 0.3 + Math.sin(time * 1.3) * 0.03;
      mailTls.line.material.dashSize = 0.16 + Math.sin(time * 2.6) * 0.02;
    }
    const pp = clamp01((T - (portsAt ?? 1e9)) / 0.7),
      pf = focusId === "ports" ? 0.35 : 0;
    mailPorts.mat.opacity = (0.08 + 0.82 * pp) * (xray ? 0.3 : 1);
    mailPorts.mat.emissiveIntensity = (0.06 + 0.45 * pp + pf) * glowK;
    mailPorts.edge.opacity = 0.2 + 0.6 * pp + pf * 0.4;
    mailPorts.glow.visible = pp > 0.02;
    mailPorts.glow.material.opacity = (0.4 * pp + pf * 0.3) * glowK;
    mailPorts.lamps.forEach((m, i) => {
      const on = clamp01((T - ((portsAt ?? 1e9) + i * 0.28)) / 0.4);
      m.emissiveIntensity = (0.08 + 1.15 * on) * glowK;
    });
    if (drift)
      mailPorts.mesh.position.y =
        mailPorts.baseY + Math.sin(time * 0.85) * 0.07;
    const cp = paintPlate(capsNode, capsAt, "caps", T);
    capsNode.faceLocked.opacity = (0.08 + 0.92 * cp) * (1 - tp);
    capsNode.faceOpen.opacity = 0.95 * cp * tp;
    const dim = deletedAt === null ? 0 : clamp01((T - deletedAt) / 0.9);
    paintStack(storeNode, storeAt, "store", T, drift, time, dim);
    paintStack(localNode, localAt, "local", T, drift, time, 0);
    const np = paintPlate(ntlmNode, ntlmAt, "ntlm", T);
    if (np > 0.9 && drift)
      ntlmNode.glow.material.opacity +=
        (Math.sin(time * 2.2) * 0.5 + 0.5) * 0.18 * glowK;
  }

  function updateSnmp(T, time, drift) {
    const ap = agentAt === null ? 1 : clamp01((T - agentAt) / 0.8);
    growLine(snmpWire, ap, 0.04, 0.34);
    if (drift)
      snmpWire.line.material.dashSize = 0.18 + Math.sin(time * 3.4) * 0.04;
    paintGate(commGate, communityAt, "gate", T, drift, time);
    if (writeAt !== null) {
      const w = 1 - Math.min(1, Math.abs(T - writeAt) / 1.1);
      if (w > 0) {
        commGate.mat.emissiveIntensity += w * 0.5 * glowK;
        commGate.glow.material.opacity += w * 0.3 * glowK;
      }
    }
    const rp = clamp01((T - (rootAt ?? 1e9)) / 0.8),
      rf = focusId === "root" ? 0.35 : 0;
    mibRoot.mat.opacity = (0.08 + 0.85 * rp) * (xray ? 0.3 : 1);
    mibRoot.mat.emissiveIntensity = (0.08 + 0.5 * rp + rf) * glowK;
    mibRoot.edge.opacity = 0.22 + 0.6 * rp + rf * 0.4;
    mibRoot.glow.visible = rp > 0.02;
    mibRoot.glow.material.opacity = (0.42 * rp + rf * 0.3) * glowK;
    mibRoot.ring.material.opacity = (0.14 + 0.4 * rp) * glowK;
    if (drift) mibRoot.mesh.rotation.y += 0.0035;
    branchNodes.forEach((n) => {
      const p = clamp01((T - n.at) / 0.7),
        f = focusId === n.id ? 0.35 : 0;
      n.mat.opacity = (0.06 + 0.86 * p) * (xray ? 0.3 : 1);
      n.mat.emissiveIntensity = (0.05 + 0.5 * p + f) * glowK;
      n.edge.opacity = 0.16 + 0.62 * p + f * 0.4;
      n.glow.visible = p > 0.02;
      n.glow.material.opacity = (0.45 * p + f * 0.3) * glowK;
      n.ring.material.opacity = (0.1 + 0.38 * p + f * 0.3) * glowK;
      n.link.line.material.opacity = (0.05 + 0.55 * p) * glowK;
      n.link.line.geometry.setDrawRange(
        0,
        Math.max(2, Math.round(2 + (n.link.N - 2) * p)),
      );
      if (drift) {
        n.mesh.rotation.y += 0.006;
        n.mesh.position.y = n.baseY + Math.sin(time * 0.95 + n.baseY) * 0.05;
      }
    });
    const tp = clamp01((T - (trapAt ?? 1e9)) / 0.7),
      tf = focusId === "trap" ? 0.35 : 0;
    trapNode.mat.opacity = (0.07 + 0.85 * tp) * (xray ? 0.3 : 1);
    trapNode.mat.emissiveIntensity = (0.06 + 0.5 * tp + tf) * glowK;
    trapNode.edge.opacity = 0.18 + 0.6 * tp + tf * 0.4;
    trapNode.glow.visible = tp > 0.02;
    trapNode.glow.material.opacity =
      (0.4 * tp +
        tf * 0.3 +
        (tp > 0.9 && drift ? (Math.sin(time * 1.7) * 0.5 + 0.5) * 0.14 : 0)) *
      glowK;
    if (drift) {
      trapNode.mesh.rotation.z += 0.005;
      trapNode.mesh.position.y = trapNode.baseY + Math.sin(time * 1.05) * 0.06;
    }
  }

  function updateMySql(T, time, drift) {
    /* TLS is required, so the wire re-colours when the session opens */
    const gp = clamp01((T - (greetAt ?? 1e9)) / 0.8);
    const sp = sessionAt === null ? 0 : clamp01((T - sessionAt) / 0.9);
    growLine(myPlain, gp, 0.05, 0.45 * (1 - sp));
    growLine(myTls, sp, 0.0, 0.58);
    if (drift) {
      myPlain.line.material.dashSize = 0.3 + Math.sin(time * 1.3) * 0.03;
      myTls.line.material.dashSize = 0.16 + Math.sin(time * 2.6) * 0.02;
    }
    paintPlate(greetNode, greetAt, "greet", T);
    paintGate(myGate, authAt, "gate", T, drift, time);
    /* the gate turns mint once the scoped session is admitted */
    if (sp > 0) {
      myGate.mat.emissiveIntensity += sp * 0.45 * glowK;
      myGate.glow.material.opacity += sp * 0.25 * glowK;
    }
    paintStack(schemaStack, schemasAt, "schemas", T, drift, time, 0);
    paintStack(tableStack, tablesAt, "tables", T, drift, time, 0);

    const fp = clamp01((T - (fusesAt ?? 1e9)) / 0.7),
      ff = focusId === "fuses" ? 0.35 : 0;
    fuseNode.mat.opacity = (0.08 + 0.82 * fp) * (xray ? 0.3 : 1);
    fuseNode.mat.emissiveIntensity = (0.06 + 0.45 * fp + ff) * glowK;
    fuseNode.edge.opacity = 0.2 + 0.6 * fp + ff * 0.4;
    fuseNode.glow.visible = fp > 0.02;
    fuseNode.glow.material.opacity = (0.4 * fp + ff * 0.3) * glowK;
    fuseNode.lamps.forEach((m, i) => {
      const on = clamp01((T - ((fusesAt ?? 1e9) + i * 0.26)) / 0.4);
      m.emissiveIntensity = (0.08 + 1.2 * on) * glowK;
    });
    if (drift)
      fuseNode.mesh.position.y = fuseNode.baseY + Math.sin(time * 0.9) * 0.06;

    /* the filesystem door and its bridge stay red and shut, always */
    const xp = clamp01((T - (fsAt ?? 1e9)) / 0.8);
    fsNode.mat.opacity = (0.05 + 0.12 * xp) * (xray ? 0.3 : 1);
    fsNode.mat.emissiveIntensity = (0.04 + 0.16 * xp) * glowK;
    fsNode.edge.opacity = 0.16 + 0.24 * xp;
    fsNode.glow.visible = xp > 0.02;
    fsNode.glow.material.opacity =
      (0.2 * xp + (drift ? (Math.sin(time * 1.5) * 0.5 + 0.5) * 0.1 * xp : 0)) *
      glowK;
    fileBridge.line.material.opacity = (0.03 + 0.15 * xp) * glowK;
    fileBridge.line.geometry.setDrawRange(0, fileBridge.N);
    if (drift)
      fileBridge.line.material.dashSize = 0.12 + Math.sin(time * 1.1) * 0.02;
  }

  const pktLabels = [];
  function render(T, time) {
    const drift = driftOn && !reduced;
    if (drift) {
      dust.forEach((p) => {
        p.rotation.y += p.userData.dir * 0.0005;
      });
      if (rec) rec.position.y = recBaseY + Math.sin(time * 0.8) * 0.12;
      ws.spill.material.opacity = (0.34 + Math.sin(time * 2.2) * 0.07) * glowK;
    }
    if (paneMat) {
      paneMat.opacity =
        (xray ? 0.16 : 0.46) + (drift ? Math.sin(time * 1.7) * 0.06 : 0);
      paneMat.color.copy(paneBase);
    }
    tickKeys(time);
    if (sceneName === "tower") updateTower(T);
    if (sceneName === "domain") updateDomain(T, time, drift);
    if (sceneName === "cloud") updateCloud(T, time, drift);
    if (sceneName === "staff") updateStaff(T, time, drift);
    if (sceneName === "ftp") updateFtp(T, time, drift);
    if (sceneName === "smb") updateSmb(T, time, drift);
    if (sceneName === "nfs") updateNfs(T, time, drift);
    if (sceneName === "dns") updateDns(T, time, drift);
    if (sceneName === "smtp") updateSmtp(T, time, drift);
    if (sceneName === "mail") updateMail(T, time, drift);
    if (sceneName === "snmp") updateSnmp(T, time, drift);
    if (sceneName === "mysql") updateMySql(T, time, drift);
    [
      "web",
      "ns",
      "site",
      "ftp",
      "smb",
      "nfs",
      "mx",
      "mail",
      "agent",
      "db",
    ].forEach((k) => {
      if (nodes[k]?.leds)
        nodes[k].leds.forEach((l) => {
          l.material.emissiveIntensity =
            (0.7 + Math.sin(time * 2.6) * 0.3) * glowK;
        });
    });

    pktLabels.length = 0;
    for (const v of visuals) {
      const ev = v.ev;
      if (ev.k === "packet") {
        const on = T >= ev.t0 && T <= ev.t1;
        v.mesh.visible = v.glow.visible = on;
        v.trail.visible = on && trailsOn;
        v.ghosts.forEach((g) => (g.visible = on && trailsOn));
        v.lbl.style.display = "none";
        if (!on) continue;
        const u = smooth(clamp01((T - ev.t0) / (ev.t1 - ev.t0)));
        const p = bez(v.pts, u);
        v.mesh.position.set(...p);
        v.glow.position.set(...p);
        for (let k = 0; k < TRAIL_N; k++) {
          const q = bez(v.pts, Math.max(0, u - k * 0.03));
          v.arr[k * 3] = q[0];
          v.arr[k * 3 + 1] = q[1];
          v.arr[k * 3 + 2] = q[2];
        }
        v.trail.geometry.setDrawRange(0, trailN);
        v.trail.geometry.attributes.position.needsUpdate = true;
        v.ghosts.forEach((g, k) => {
          if (k >= ghostN) {
            g.visible = false;
            return;
          }
          const q = bez(v.pts, Math.max(0, u - (k + 1) * 0.045));
          g.position.set(...q);
        });
        if (labelsOn) {
          tmp.set(...p);
          const pl = project(tmp);
          if (pl) {
            v.lbl.style.display = "";
            v.lbl.style.opacity = "1";
            pktLabels.push({
              el: v.lbl,
              x: pl.x,
              y: pl.y - 12,
              w: v.lw || 80,
              h: v.lh || 18,
            });
          }
        }
      } else if (ev.k === "ripple") {
        const p = (T - ev.t0) / 0.9;
        v.ring.visible = p >= 0 && p <= 1;
        if (v.ring.visible) {
          v.ring.scale.setScalar(1 + 4 * p);
          v.ring.material.opacity = 0.9 * (1 - p) * glowK;
        }
      } else if (ev.k === "pulse") {
        const p = (T - ev.t0) / 1.1;
        v.glow.visible = p >= 0 && p <= 1;
        if (v.glow.visible) {
          const a = A[ev.at] || A.pent;
          v.glow.position.set(a[0], a[1] + 0.5, a[2]);
          v.glow.scale.setScalar(2 + 2.6 * p);
          v.glow.material.opacity = 0.6 * (1 - p) * glowK;
        }
      } else if (ev.k === "gate" && paneMat) {
        const d = Math.abs(T - ev.t0);
        if (d < 0.4) {
          const k = 1 - d / 0.4;
          paneMat.color.copy(paneBase).lerp(gateColor, k);
          paneMat.opacity += 0.3 * k;
        }
      }
    }

    controls.autoRotate = orbitOn && !interacting;
    controls.update();
    drawLabels(T, pktLabels);
    renderer.render(scene, camera);
  }

  let raf = 0,
    last = performance.now();
  function startLoop(cb) {
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      render(cb(dt), now / 1000);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
  });

  return {
    mode: "3d",
    startLoop,
    setLabels: (b) => {
      labelsOn = b;
      labelsEl.style.display = b ? "" : "none";
    },
    setTrails: (b) => {
      trailsOn = b;
    },
    setDrift: (b) => {
      driftOn = b;
    },
    setOrbit: (b) => {
      orbitOn = b;
    },
    setTyping: (b) => {
      typing = b;
    },
    setFocus: (id) => {
      focusId = id;
    },
    setGlow: (v) => {
      glowK = v;
      applyGlow();
    },
    setDust: (v) => {
      dustK = v;
      dust.forEach((p) =>
        p.geometry.setDrawRange(
          0,
          Math.floor(p.userData.n * dustK * (eco ? 0.6 : 1)),
        ),
      );
    },
    setLight: (v) => {
      hemi.intensity = L0.hemi * v;
      key.intensity = L0.key * v;
      rim.intensity = L0.rim * v;
      fill.intensity = L0.fill * v;
    },
    setZoom: (v) => {
      zoomK = v;
      applyZoom();
    },
    setGrid: (b) => {
      grid.visible = b;
      floor.visible = b;
    },
    setXray: (b) => {
      xray = b;
      applyXray();
    },
    setQuality: (q) => {
      eco = q === "eco";
      renderer.setPixelRatio(eco ? 1 : Math.min(devicePixelRatio, 2));
      trailN = eco ? 7 : TRAIL_N;
      ghostN = eco ? 3 : GHOSTS;
      dust.forEach((p) =>
        p.geometry.setDrawRange(
          0,
          Math.floor(p.userData.n * dustK * (eco ? 0.6 : 1)),
        ),
      );
      resize();
    },
    resetCamera: () => {
      camera.position.copy(CAM0);
      controls.target.copy(TGT0);
      applyZoom();
      controls.update();
    },
    snapshot: () => {
      try {
        renderer.render(scene, camera);
        return {
          url: renderer.domElement.toDataURL("image/png"),
          name: "trace-blueprint.png",
        };
      } catch {
        return null;
      }
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/* ====================== 2D fallback (same timeline) ====================== */
function build2D(mount, labelsEl, events, opts) {
  const { scene: sceneName } = opts;
  const revealAt = opts.revealAt || [],
    leafAt = opts.leafAt || {},
    rootAt = opts.rootAt ?? 0;
  const assetAt = opts.assetAt || {},
    cloudAt = opts.cloudAt ?? 0;
  const personAt = opts.personAt || {},
    patternAt = opts.patternAt ?? 1e9,
    graphAt = opts.graphAt ?? 0;
  const controlAt = opts.controlAt ?? 0,
    dataWindows = opts.dataWindows || [];
  const bannerAt = opts.bannerAt ?? 1e9,
    filesAt = opts.filesAt ?? 1e9;
  const sessionAt = opts.sessionAt ?? 0,
    shareAt = opts.shareAt || {},
    permAt = opts.permAt || {};
  const signAt = opts.signAt ?? 1e9,
    domainAt = opts.domainAt ?? 1e9;
  const rpcAt = opts.rpcAt ?? 1e9,
    exportAt = opts.exportAt || {},
    mountAt = opts.mountAt ?? 1e9;
  const uidAt = opts.uidAt ?? 1e9,
    squashAt = opts.squashAt ?? 1e9;
  const queryWindows = opts.queryWindows || [],
    transferWindows = opts.transferWindows || [];
  const verAt = opts.verAt ?? 1e9,
    gateAt = opts.gateAt ?? 1e9,
    zoneAt = opts.zoneAt ?? 1e9;
  const portsAt = opts.portsAt ?? 1e9,
    tlsAt = opts.tlsAt ?? 1e9,
    rcptAt = opts.rcptAt ?? 1e9;
  const envAt = opts.envAt ?? 1e9,
    relayAt = opts.relayAt ?? 1e9;
  const storeAt = opts.storeAt ?? 1e9,
    localAt = opts.localAt ?? 1e9;
  const ntlmAt = opts.ntlmAt ?? 1e9,
    capsAt = opts.capsAt ?? 1e9;
  const agentAt = opts.agentAt ?? 1e9,
    communityAt = opts.communityAt ?? 1e9;
  const branchAt = opts.branchAt || {},
    trapAt = opts.trapAt ?? 1e9;
  const greetAt = opts.greetAt ?? 1e9,
    authAt = opts.authAt ?? 1e9,
    schemasAt = opts.schemasAt ?? 1e9;
  const tablesAt = opts.tablesAt ?? 1e9,
    fusesAt = opts.fusesAt ?? 1e9,
    fsAt = opts.fsAt ?? 1e9;
  const envOf = (wins) => (T) => {
    let e = 0;
    for (const [a, b] of wins)
      if (T >= a - 0.3 && T <= b + 0.45)
        e = Math.max(
          e,
          Math.min(
            clamp01((T - (a - 0.3)) / 0.3),
            clamp01((b + 0.45 - T) / 0.45),
          ),
        );
    return e;
  };
  const dataEnv = envOf(dataWindows),
    queryEnv = envOf(queryWindows),
    transferEnv = envOf(transferWindows);

  labelsEl.style.display = "none";
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 1000 560");
  svg.classList.add("fallback");
  const el = (tag, attrs, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  };
  el("defs", {}).innerHTML =
    `<filter id="fg"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  const gridG = el("g", {});
  for (let i = 0; i < 9; i++)
    el(
      "line",
      {
        x1: 0,
        y1: 60 + i * 56,
        x2: 1000,
        y2: 60 + i * 56,
        stroke: "#16344F",
        "stroke-width": 1,
      },
      gridG,
    );

  const P = {},
    nodes = {};
  const box = (id, x, y, w, h, label, color, dashed = false) => {
    const g = el("g", {});
    const attrs = {
      x: x - w / 2,
      y: y - h / 2,
      width: w,
      height: h,
      rx: 10,
      fill: "#14293D",
      "fill-opacity": 0.55,
      stroke: hex(color),
      "stroke-opacity": 0.7,
      "stroke-width": 1.5,
    };
    if (dashed) attrs["stroke-dasharray"] = "7 5";
    const r = el("rect", attrs, g);
    const t = el(
      "text",
      {
        x,
        y: y - h / 2 - 10,
        fill: "#DCEBFA",
        "font-size": 12,
        "text-anchor": "middle",
        opacity: 0.75,
        "font-family": "JetBrains Mono, monospace",
      },
      g,
    );
    t.textContent = label;
    nodes[id] = { g, r, t };
    P[id] = [x, y];
    return g;
  };
  const pentKeys = (x, y) => {
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 10; c++)
        el("rect", {
          x: x - 45 + c * 9,
          y: y + 8 + r * 7,
          width: 7,
          height: 5,
          rx: 1,
          fill: "#2CE8D5",
          "fill-opacity": 0.45,
        });
  };

  let regionRect = null,
    ctrlPath = null,
    dataPath = null,
    sessionPath = null,
    mountPath = null;
  let udpPath = null,
    tcpPath = null,
    plainPath = null,
    tlsPath = null,
    snmpPath = null;
  let myPlainPath = null,
    myTlsPath = null,
    bridgePath = null;
  if (sceneName === "mysql") {
    box("pent", 100, 440, 120, 74, "PENTESTER", C.cyan);
    pentKeys(100, 440);
    box("fw", 300, 440, 30, 120, "FIREWALL", C.amber);
    box("gate", 400, 330, 180, 56, "AUTH GATE", C.amber);
    box("fuses", 430, 215, 210, 56, "FILE FUSES · all safe", C.mint);
    box("db", 700, 440, 160, 110, "MYSQL · 3306", C.blue);
    box("greet", 700, 275, 250, 56, "8.0.32 · salt", C.ice);
    box("schemas", 480, 110, 180, 66, "SCHEMAS", C.cyan);
    box("tables", 760, 110, 180, 66, "TABLES", C.violet);
    box("fs", 930, 330, 130, 100, "FILESYSTEM · SHUT", C.red, true);
    myPlainPath = el("path", {
      d: "M 160 425 Q 430 380 620 430",
      fill: "none",
      stroke: hex(C.cyan),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "10 6",
    });
    myTlsPath = el("path", {
      d: "M 160 425 Q 430 380 620 430",
      fill: "none",
      stroke: hex(C.mint),
      "stroke-opacity": 0,
      "stroke-width": 2.6,
      "stroke-dasharray": "5 4",
    });
    bridgePath = el("path", {
      d: "M 780 420 Q 870 380 880 340",
      fill: "none",
      stroke: hex(C.red),
      "stroke-opacity": 0,
      "stroke-width": 1.6,
      "stroke-dasharray": "6 6",
    });
  } else if (sceneName === "snmp") {
    box("pent", 100, 440, 120, 74, "PENTESTER", C.cyan);
    pentKeys(100, 440);
    box("trap", 250, 250, 150, 74, "TRAPS · 162", C.violet);
    box("fw", 330, 440, 30, 120, "FIREWALL", C.amber);
    box("gate", 420, 320, 180, 56, "community: public", C.amber);
    box("agent", 700, 440, 160, 110, "AGENT · 161/udp", C.cyan);
    box("root", 560, 250, 170, 54, "MIB ROOT", C.ice);
    const bp = {
      sys: [400, 120],
      ifc: [530, 90],
      ip: [660, 80],
      tcp: [790, 110],
      host: [910, 180],
    };
    BRANCHES.forEach((B) => {
      const [x, y] = bp[B.id];
      el("line", {
        x1: 560,
        y1: 225,
        x2: x,
        y2: y + 22,
        stroke: hex(B.color),
        "stroke-opacity": 0.06,
        "stroke-width": 1.4,
        class: "twig-" + B.id,
      });
      box(B.id, x, y, 120, 44, B.short, B.color);
    });
    snmpPath = el("path", {
      d: "M 160 425 Q 430 375 620 430",
      fill: "none",
      stroke: hex(C.cyan),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "6 5",
    });
  } else if (sceneName === "mail") {
    box("pent", 100, 430, 120, 74, "PENTESTER", C.cyan);
    pentKeys(100, 430);
    box("local", 250, 250, 150, 80, "LOCAL COPY", C.cyan);
    box("fw", 380, 430, 30, 120, "FIREWALL", C.amber);
    box("ports", 480, 150, 250, 58, "110 · 143 · 993 · 995", C.cyan);
    box("mail", 700, 430, 150, 110, "DOVECOT · 143", C.violet);
    box("caps", 700, 265, 260, 58, "LOGINDISABLED", C.mint);
    box("store", 910, 265, 150, 110, "SERVER STORE", C.violet);
    box("ntlm", 760, 80, 280, 54, "ACME · MX01 · acme.local", C.orange);
    plainPath = el("path", {
      d: "M 160 415 Q 430 360 625 420",
      fill: "none",
      stroke: hex(C.cyan),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "10 6",
    });
    tlsPath = el("path", {
      d: "M 160 415 Q 430 360 625 420",
      fill: "none",
      stroke: hex(C.mint),
      "stroke-opacity": 0,
      "stroke-width": 2.6,
      "stroke-dasharray": "5 4",
    });
  } else if (sceneName === "smtp") {
    box("pent", 110, 420, 130, 80, "PENTESTER", C.cyan);
    pentKeys(110, 420);
    box("fw", 300, 420, 32, 130, "FIREWALL", C.amber);
    box("ports", 400, 150, 210, 60, "25 · 587 · 465", C.cyan);
    box("gate", 420, 300, 180, 58, "relay: denied", C.amber);
    box("mx", 700, 420, 150, 110, "MX · 25", C.mint);
    box("env", 700, 250, 250, 58, "MAIL FROM · RCPT TO", C.orange);
    box("dir", 910, 250, 150, 110, "RECIPIENTS", C.violet);
    box("tls", 740, 80, 270, 54, "STARTTLS · TLSv1.3", C.mint);
    plainPath = el("path", {
      d: "M 175 405 Q 440 350 625 410",
      fill: "none",
      stroke: hex(C.cyan),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "10 6",
    });
    tlsPath = el("path", {
      d: "M 175 405 Q 440 350 625 410",
      fill: "none",
      stroke: hex(C.mint),
      "stroke-opacity": 0,
      "stroke-width": 2.6,
      "stroke-dasharray": "5 4",
    });
  } else if (sceneName === "dns") {
    box("pent", 110, 420, 130, 80, "PENTESTER", C.cyan);
    pentKeys(110, 420);
    box("fw", 300, 420, 32, 130, "FIREWALL", C.amber);
    box("gate", 420, 300, 180, 58, "recursion: open", C.amber);
    box("ns", 700, 420, 150, 110, "DNS · 53", C.cyan);
    box("ver", 700, 240, 240, 56, "9.16.1-Ubuntu", C.ice);
    box("zone", 910, 240, 150, 110, "ZONE FILE", C.mint);
    udpPath = el("path", {
      d: "M 175 405 Q 440 350 625 410",
      fill: "none",
      stroke: hex(C.cyan),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "7 5",
    });
    tcpPath = el("path", {
      d: "M 175 390 Q 440 190 625 395",
      fill: "none",
      stroke: hex(C.violet),
      "stroke-opacity": 0,
      "stroke-width": 2.4,
      "stroke-dasharray": "12 7",
    });
  } else if (sceneName === "nfs") {
    box("pent", 110, 420, 130, 80, "PENTESTER", C.cyan);
    pentKeys(110, 420);
    box("fw", 300, 420, 32, 130, "FIREWALL", C.amber);
    box("rpc", 400, 150, 190, 60, "RPCBIND · 111", C.cyan);
    box("uid", 400, 300, 230, 58, "uid=1000 · AUTH_SYS", C.violet);
    box("nfs", 700, 420, 150, 110, "NFS · 2049", C.blue);
    box("share", 560, 220, 160, 66, "/srv/share", C.mint);
    box("backup", 750, 220, 160, 66, "/srv/backup", C.amber);
    box("home", 920, 220, 140, 66, "/home", C.orange);
    box("squash", 740, 80, 260, 54, "root_squash ?", C.orange);
    mountPath = el("path", {
      d: "M 175 405 Q 420 330 500 250",
      fill: "none",
      stroke: hex(C.mint),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "9 6",
    });
    ["share", "backup", "home"].forEach((id) =>
      el("line", {
        x1: 700,
        y1: 365,
        x2: P[id][0],
        y2: P[id][1] + 33,
        stroke: "#4E86C8",
        "stroke-opacity": 0.08,
        "stroke-width": 1.4,
        class: "elink-" + id,
      }),
    );
  } else if (sceneName === "smb") {
    box("pent", 110, 410, 130, 80, "PENTESTER", C.cyan);
    pentKeys(110, 410);
    box("fw", 330, 410, 32, 140, "FIREWALL", C.amber);
    box("auth", 450, 300, 140, 54, "SESSION", C.cyan);
    box("sign", 450, 470, 190, 54, "signing: optional", C.amber);
    box("smb", 700, 410, 140, 110, "SMB · 445", C.blue);
    box("public", 560, 180, 150, 70, "PUBLIC", C.mint);
    box("finance", 740, 180, 150, 70, "FINANCE", C.red);
    box("ipc", 910, 180, 130, 70, "IPC$", C.violet);
    box("domain", 740, 70, 250, 50, "ACME · Win Srv 2019", C.ice);
    sessionPath = el("path", {
      d: "M 175 395 Q 440 340 630 400",
      fill: "none",
      stroke: hex(C.cyan),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "9 6",
    });
    ["public", "finance", "ipc"].forEach((id) =>
      el("line", {
        x1: 700,
        y1: 355,
        x2: P[id][0],
        y2: P[id][1] + 35,
        stroke: "#4E86C8",
        "stroke-opacity": 0.1,
        "stroke-width": 1.4,
        class: "slink-" + id,
      }),
    );
  } else if (sceneName === "ftp") {
    box("pent", 120, 400, 130, 80, "PENTESTER", C.cyan);
    pentKeys(120, 400);
    box("fw", 420, 400, 34, 150, "FIREWALL", C.amber);
    box("ftp", 720, 400, 140, 110, "FTP · 21", C.mint);
    box("data", 720, 250, 140, 54, "passive port", C.violet);
    box("banner", 720, 120, 240, 54, "220 vsFTPd 3.0.3", C.mint);
    box("files", 920, 250, 120, 90, "DIRECTORY", C.violet);
    ctrlPath = el("path", {
      d: "M 185 385 Q 450 330 650 390",
      fill: "none",
      stroke: hex(C.cyan),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "9 6",
    });
    dataPath = el("path", {
      d: "M 185 370 Q 450 180 650 250",
      fill: "none",
      stroke: hex(C.violet),
      "stroke-opacity": 0,
      "stroke-width": 2,
      "stroke-dasharray": "9 6",
    });
  } else if (sceneName === "staff") {
    regionRect = el("rect", {
      x: 430,
      y: 120,
      width: 520,
      height: 380,
      rx: 18,
      fill: "#0E2740",
      "fill-opacity": 0.15,
      stroke: "#4E86C8",
      "stroke-opacity": 0.22,
      "stroke-dasharray": "8 7",
      "stroke-width": 1.5,
    });
    box("pent", 110, 400, 130, 80, "PENTESTER", C.cyan);
    pentKeys(110, 400);
    box("jobs", 200, 100, 160, 60, "CAREERS", C.amber);
    box("forge", 430, 90, 160, 60, "CODE FORGE", C.violet);
    box("index", 260, 290, 150, 54, "PUBLIC INDEX", C.cyan);
    box("lead", 690, 190, 150, 64, "IT LEAD", C.ice);
    box("ops", 540, 330, 130, 60, "OPS", C.cyan);
    box("dev", 690, 330, 130, 60, "DEV", C.violet);
    box("support", 850, 330, 130, 60, "BOT", C.mint);
    box("pattern", 690, 450, 270, 54, "f.last@ · inferred", C.orange);
    ["ops", "dev", "support"].forEach((id) =>
      el("line", {
        x1: 690,
        y1: 222,
        x2: P[id][0],
        y2: P[id][1] - 30,
        stroke: "#4E86C8",
        "stroke-opacity": 0.25,
        "stroke-width": 1.4,
        class: "link-" + id,
      }),
    );
  } else if (sceneName === "cloud") {
    regionRect = el("rect", {
      x: 430,
      y: 110,
      width: 520,
      height: 400,
      rx: 18,
      fill: "#0E2740",
      "fill-opacity": 0.2,
      stroke: "#4E86C8",
      "stroke-opacity": 0.25,
      "stroke-dasharray": "8 7",
      "stroke-width": 1.5,
    });
    box("pent", 110, 400, 130, 80, "PENTESTER", C.cyan);
    pentKeys(110, 400);
    box("dns", 280, 300, 130, 52, "RESOLVER", C.cyan);
    box("site", 300, 470, 130, 80, "ACME WEB", C.mint);
    box("assets", 540, 420, 140, 90, "acme-assets", C.mint);
    box("backup", 720, 420, 140, 90, "acme-backup", C.amber);
    box("app", 560, 200, 150, 70, "SaaS TENANT", C.violet);
    box("orphan", 800, 200, 150, 70, "ORPHAN", C.orange);
  } else if (sceneName === "domain") {
    box("pent", 120, 400, 130, 80, "PENTESTER", C.cyan);
    pentKeys(120, 400);
    box("resolver", 300, 300, 140, 52, "RESOLVER", C.cyan);
    box("registry", 180, 90, 150, 52, "REGISTRY", C.violet);
    box("ctlog", 420, 80, 160, 52, "CERT LOGS", C.ice);
    box("ns", 870, 430, 130, 105, "ns1", C.mint);
    box("root", 620, 330, 170, 48, "acme-corp", C.cyan);
    const lp = {
      www: [470, 240],
      mail: [560, 180],
      vpn: [660, 160],
      dev: [760, 190],
      staging: [830, 250],
      backup: [800, 330],
    };
    LEAVES.forEach((L) => {
      const [x, y] = lp[L.id];
      el("line", {
        x1: 620,
        y1: 330,
        x2: x,
        y2: y,
        stroke: hex(L.color),
        "stroke-opacity": 0.25,
        "stroke-width": 1.4,
        class: "branch-" + L.id,
      });
      box(L.id, x, y, 100, 40, L.id, L.color);
    });
  } else if (sceneName === "tower") {
    box("pent", 150, 360, 130, 80, "PENTESTER", C.cyan);
    pentKeys(150, 360);
    LAYERS.forEach((L, i) =>
      box(L.id, 780, 470 - i * 72, 200, 52, `${L.id} · ${L.short}`, L.color),
    );
    box("rec", 380, 90, 160, 52, "RECORDS", C.violet);
    box("fw", 520, 330, 34, 165, "FIREWALL", C.amber);
  } else {
    box("pent", 150, 360, 130, 80, "PENTESTER", C.cyan);
    pentKeys(150, 360);
    box("web", 820, 300, 120, 125, "ACME WEB", C.mint);
    box("rec", 380, 90, 160, 52, "RECORDS", C.violet);
    box("fw", 520, 330, 34, 165, "FIREWALL", C.amber);
    box("ghost", 940, 430, 86, 86, "UNSEEN", C.dim);
  }

  const visuals = events.map((ev) => {
    if (ev.k === "packet") {
      const a = P[ev.from],
        b = P[ev.to];
      if (!a || !b) return { ev };
      const path = el("path", {
        d: `M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - 95} ${b[0]} ${b[1]}`,
        fill: "none",
        stroke: hex(ev.color),
        "stroke-opacity": 0.14,
        "stroke-width": 1.5,
      });
      const len = path.getTotalLength();
      const ghosts = Array.from({ length: 5 }, (_, k) =>
        el("circle", {
          r: 6 - k * 0.8,
          fill: hex(ev.color),
          opacity: 0,
          filter: "url(#fg)",
        }),
      );
      const dot = el("circle", {
        r: 8,
        fill: hex(ev.color),
        opacity: 0,
        filter: "url(#fg)",
      });
      const lbl = el("text", {
        fill: "#EAF6FF",
        "font-size": 11.5,
        "text-anchor": "middle",
        "font-family": "JetBrains Mono, monospace",
        opacity: 0,
      });
      lbl.textContent = ev.label;
      return { ev, path, len, dot, ghosts, lbl };
    }
    if (ev.k === "ripple") {
      const at = P[ev.at] || P.fw || P.ns;
      return {
        ev,
        ring: el("circle", {
          cx: at[0],
          cy: at[1],
          r: 8,
          fill: "none",
          stroke: hex(ev.color),
          "stroke-width": 3,
          opacity: 0,
        }),
      };
    }
    if (ev.k === "pulse") {
      const at = P[ev.at] || P.pent;
      return {
        ev,
        ring: el("circle", {
          cx: at[0],
          cy: at[1],
          r: 20,
          fill: "none",
          stroke: hex(ev.color),
          "stroke-width": 2,
          opacity: 0,
        }),
      };
    }
    return { ev };
  });
  mount.prepend(svg);

  let labelsOn = true,
    trailsOn = true,
    trailN = 5,
    glowK = 1,
    dustK = 0.7,
    xray = false;
  const fade = (id, p) => {
    if (!nodes[id]) return;
    nodes[id].r.setAttribute(
      "fill-opacity",
      (0.08 + 0.7 * p) * (xray ? 0.3 : 1),
    );
    nodes[id].r.setAttribute("stroke-opacity", 0.18 + 0.72 * p);
    nodes[id].t.setAttribute(
      "opacity",
      labelsOn && p > 0.35 ? 0.35 + 0.6 * p : 0,
    );
  };
  function render(T) {
    if (sceneName === "tower")
      LAYERS.forEach((L, i) =>
        fade(L.id, clamp01((T - (revealAt[i] ?? 1e9)) / 0.7)),
      );
    if (sceneName === "domain") {
      fade("root", clamp01((T - rootAt) / 0.8));
      LEAVES.forEach((L) => {
        const p = clamp01((T - (leafAt[L.id] ?? 1e9)) / 0.7);
        fade(L.id, p);
        svg
          .querySelector(".branch-" + L.id)
          ?.setAttribute("stroke-opacity", 0.06 + 0.55 * p);
      });
    }
    if (sceneName === "cloud") {
      regionRect.setAttribute(
        "stroke-opacity",
        0.08 + 0.25 * clamp01((T - cloudAt) / 1),
      );
      ["assets", "backup", "app", "orphan"].forEach((id) =>
        fade(id, clamp01((T - (assetAt[id] ?? 1e9)) / 0.7)),
      );
    }
    if (sceneName === "staff") {
      regionRect.setAttribute(
        "stroke-opacity",
        0.06 + 0.22 * clamp01((T - graphAt) / 1),
      );
      ["lead", "ops", "dev", "support"].forEach((id) => {
        fade(id, clamp01((T - (personAt[id] ?? 1e9)) / 0.7));
        const link = svg.querySelector(".link-" + id);
        if (link)
          link.setAttribute(
            "stroke-opacity",
            0.06 +
              0.5 *
                clamp01(
                  (T - Math.max(personAt[id] ?? 1e9, personAt.lead ?? 1e9)) /
                    0.8,
                ),
          );
      });
      fade("pattern", clamp01((T - patternAt) / 0.8));
    }
    if (sceneName === "ftp") {
      const de = dataEnv(T);
      ctrlPath.setAttribute(
        "stroke-opacity",
        (0.06 + 0.5 * clamp01((T - controlAt) / 0.8)) * glowK,
      );
      dataPath.setAttribute("stroke-opacity", (0.04 + 0.65 * de) * glowK);
      fade("banner", clamp01((T - bannerAt) / 0.7));
      fade("files", clamp01((T - filesAt) / 0.8));
      fade("data", de);
    }
    if (sceneName === "smb") {
      sessionPath.setAttribute(
        "stroke-opacity",
        (0.05 + 0.5 * clamp01((T - sessionAt) / 0.8)) * glowK,
      );
      fade("auth", clamp01((T - sessionAt) / 0.8));
      fade("sign", clamp01((T - signAt) / 0.7));
      fade("domain", clamp01((T - domainAt) / 0.7));
      ["public", "finance", "ipc"].forEach((id) => {
        fade(id, clamp01((T - (shareAt[id] ?? 1e9)) / 0.7));
        svg
          .querySelector(".slink-" + id)
          ?.setAttribute(
            "stroke-opacity",
            0.04 + 0.4 * clamp01((T - (shareAt[id] ?? 1e9)) / 0.8),
          );
      });
    }
    if (sceneName === "nfs") {
      fade("rpc", clamp01((T - rpcAt) / 0.7));
      fade("uid", clamp01((T - uidAt) / 0.7));
      fade("squash", clamp01((T - squashAt) / 0.7));
      mountPath.setAttribute(
        "stroke-opacity",
        (0.04 + 0.5 * clamp01((T - mountAt) / 0.9)) * glowK,
      );
      ["share", "backup", "home"].forEach((id) => {
        const p = clamp01((T - (exportAt[id] ?? 1e9)) / 0.7);
        fade(id, p);
        svg
          .querySelector(".elink-" + id)
          ?.setAttribute("stroke-opacity", 0.04 + 0.4 * p);
      });
    }
    if (sceneName === "dns") {
      udpPath.setAttribute(
        "stroke-opacity",
        (0.04 + 0.55 * queryEnv(T)) * glowK,
      );
      tcpPath.setAttribute(
        "stroke-opacity",
        (0.04 + 0.65 * transferEnv(T)) * glowK,
      );
      fade("ver", clamp01((T - verAt) / 0.7));
      fade("gate", clamp01((T - gateAt) / 0.7));
      fade("zone", clamp01((T - zoneAt) / 0.8));
    }
    if (sceneName === "smtp") {
      const sp = clamp01((T - sessionAt) / 0.8),
        tp = clamp01((T - tlsAt) / 0.9);
      plainPath.setAttribute(
        "stroke-opacity",
        (0.05 + 0.5 * sp * (1 - tp)) * glowK,
      );
      tlsPath.setAttribute("stroke-opacity", 0.6 * sp * tp * glowK);
      fade("ports", clamp01((T - portsAt) / 0.7));
      fade("env", clamp01((T - envAt) / 0.7));
      fade("dir", clamp01((T - rcptAt) / 0.8));
      fade("gate", clamp01((T - relayAt) / 0.7));
      fade("tls", clamp01((T - tlsAt) / 0.7));
    }
    if (sceneName === "mail") {
      const sp = clamp01((T - portsAt) / 0.8),
        tp = clamp01((T - tlsAt) / 0.9);
      plainPath.setAttribute(
        "stroke-opacity",
        (0.05 + 0.5 * sp * (1 - tp)) * glowK,
      );
      tlsPath.setAttribute("stroke-opacity", 0.6 * sp * tp * glowK);
      fade("ports", clamp01((T - portsAt) / 0.7));
      fade("caps", clamp01((T - capsAt) / 0.7));
      fade("store", clamp01((T - storeAt) / 0.8));
      fade("local", clamp01((T - localAt) / 0.8));
      fade("ntlm", clamp01((T - ntlmAt) / 0.7));
      if (labelsOn)
        nodes.caps.t.textContent =
          tp > 0.5 ? "AUTH=PLAIN after TLS" : "LOGINDISABLED";
    }
    if (sceneName === "snmp") {
      snmpPath.setAttribute(
        "stroke-opacity",
        (0.04 + 0.34 * clamp01((T - agentAt) / 0.8)) * glowK,
      );
      fade("gate", clamp01((T - communityAt) / 0.7));
      fade("root", clamp01((T - rootAt) / 0.8));
      fade("trap", clamp01((T - trapAt) / 0.7));
      BRANCHES.forEach((B) => {
        const p = clamp01((T - (branchAt[B.id] ?? 1e9)) / 0.7);
        fade(B.id, p);
        svg
          .querySelector(".twig-" + B.id)
          ?.setAttribute("stroke-opacity", 0.05 + 0.55 * p);
      });
    }
    if (sceneName === "mysql") {
      const gp = clamp01((T - greetAt) / 0.8),
        sp = clamp01((T - sessionAt) / 0.9);
      myPlainPath.setAttribute(
        "stroke-opacity",
        (0.05 + 0.45 * gp * (1 - sp)) * glowK,
      );
      myTlsPath.setAttribute("stroke-opacity", 0.58 * sp * glowK);
      fade("greet", clamp01((T - greetAt) / 0.7));
      fade("gate", clamp01((T - authAt) / 0.7));
      fade("schemas", clamp01((T - schemasAt) / 0.8));
      fade("tables", clamp01((T - tablesAt) / 0.8));
      fade("fuses", clamp01((T - fusesAt) / 0.7));
      const xp = clamp01((T - fsAt) / 0.8);
      nodes.fs.r.setAttribute("fill-opacity", 0.05 + 0.12 * xp);
      nodes.fs.r.setAttribute("stroke-opacity", 0.16 + 0.3 * xp);
      nodes.fs.t.setAttribute(
        "opacity",
        labelsOn && xp > 0.35 ? 0.5 + 0.4 * xp : 0,
      );
      bridgePath.setAttribute("stroke-opacity", (0.03 + 0.15 * xp) * glowK);
    }
    for (const v of visuals) {
      const ev = v.ev;
      if (ev.k === "packet" && v.path) {
        const on = T >= ev.t0 && T <= ev.t1;
        v.dot.setAttribute("opacity", on ? glowK : 0);
        v.lbl.setAttribute("opacity", on && labelsOn ? 0.95 : 0);
        v.ghosts.forEach((g) => g.setAttribute("opacity", 0));
        if (!on) continue;
        const u = smooth(clamp01((T - ev.t0) / (ev.t1 - ev.t0)));
        const p = v.path.getPointAtLength(u * v.len);
        v.dot.setAttribute("cx", p.x);
        v.dot.setAttribute("cy", p.y);
        v.lbl.setAttribute("x", p.x);
        v.lbl.setAttribute("y", p.y - 18);
        if (trailsOn)
          v.ghosts.forEach((g, k) => {
            if (k >= trailN) return;
            const q = v.path.getPointAtLength(
              Math.max(0, u - (k + 1) * 0.04) * v.len,
            );
            g.setAttribute("cx", q.x);
            g.setAttribute("cy", q.y);
            g.setAttribute("opacity", (0.5 - k * 0.09) * glowK);
          });
      } else if (ev.k === "ripple") {
        const p = (T - ev.t0) / 0.9,
          on = p >= 0 && p <= 1;
        v.ring.setAttribute("opacity", on ? 0.85 * (1 - p) * glowK : 0);
        if (on) v.ring.setAttribute("r", 8 + 50 * p);
      } else if (ev.k === "pulse") {
        const p = (T - ev.t0) / 1.1,
          on = p >= 0 && p <= 1;
        v.ring.setAttribute("opacity", on ? 0.6 * (1 - p) * glowK : 0);
        if (on) v.ring.setAttribute("r", 20 + 30 * p);
      }
    }
  }
  let raf = 0,
    last = performance.now();
  return {
    mode: "2d",
    startLoop(cb) {
      const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        render(cb(dt));
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    },
    setLabels: (b) => {
      labelsOn = b;
      Object.values(nodes).forEach((n) =>
        n.t.setAttribute("opacity", b ? 0.75 : 0),
      );
    },
    setTrails: (b) => {
      trailsOn = b;
    },
    setDrift: () => {},
    setOrbit: () => {},
    setTyping: () => {},
    setFocus: () => {},
    setGlow: (v) => {
      glowK = Math.max(0.2, v);
    },
    setDust: (v) => {
      dustK = v;
      gridG.setAttribute("opacity", 0.3 + dustK * 0.7);
    },
    setLight: (v) => {
      svg.style.filter = `brightness(${(0.7 + v * 0.4).toFixed(2)})`;
    },
    setZoom: (v) => {
      svg.setAttribute(
        "viewBox",
        `${500 - 500 / v} ${280 - 280 / v} ${1000 / v} ${560 / v}`,
      );
    },
    setGrid: (b) => {
      gridG.setAttribute("opacity", b ? 1 : 0);
    },
    setXray: (b) => {
      xray = b;
    },
    setQuality: (q) => {
      trailN = q === "eco" ? 2 : 5;
    },
    resetCamera: () => {
      svg.setAttribute("viewBox", "0 0 1000 560");
    },
    snapshot: () => {
      try {
        const s = new XMLSerializer().serializeToString(svg);
        return {
          url: URL.createObjectURL(new Blob([s], { type: "image/svg+xml" })),
          name: "trace-blueprint.svg",
          revoke: true,
        };
      } catch {
        return null;
      }
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      svg.remove();
    },
  };
}
