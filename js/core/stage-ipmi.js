/* Dedicated IPMI stage — same API as core/stage.js, scoped to lesson 16.
   THE HOST CHASSIS STAYS DARK for the whole lesson. The BMC board below it is alive.
   A red dashed bridge runs BMC → host and is never traversed: the console door we do not open.
   One rAF loop. Every visual is a pure function of timeline T (scrub-safe). */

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

const A = {
  pent: [-8.2, 1.35, 2.4],
  fw: [-1.6, 1.7, 1.0],
  gate: [0.6, 2.8, 1.7],
  bmc: [4.6, 0.45, 1.5],
  host: [4.6, 3.0, -0.6],
  rakp: [1.8, 5.0, -0.5],
  sensors: [7.6, 5.0, -0.6],
  sel: [9.4, 2.6, -0.9],
  door: [8.2, 1.4, 1.6],
};
const CAM0 = [0.2, 7.2, 18.8],
  TGT0 = [1.4, 3.2, 0];

const LABELS = [
  { id: "pent", p: [-8.2, 3.0, 2.4], t: "PENTESTER", c: C.cyan },
  { id: "fw", p: [-1.6, 3.1, 1.0], t: "FIREWALL", c: C.amber },
  { id: "gate", p: [0.6, 3.7, 1.7], t: "CIPHER GATE", c: C.mint, iq: "gate" },
  { id: "bmc", p: [4.6, 1.5, 1.5], t: "BMC · 623/udp", c: C.cyan },
  {
    id: "host",
    p: [4.6, 5.2, -0.6],
    t: "HOST · POWER OFF",
    c: C.dim,
    iq: "host",
  },
  { id: "rakp", p: [1.8, 5.9, -0.5], t: "RAKP HASH", c: C.orange, iq: "rakp" },
  {
    id: "sensors",
    p: [7.6, 6.2, -0.6],
    t: "SENSORS",
    c: C.mint,
    iq: "sensors",
  },
  { id: "sel", p: [9.4, 3.9, -0.9], t: "EVENT LOG", c: C.violet, iq: "sel" },
  { id: "door", p: [8.2, 2.6, 1.6], t: "CONSOLE · SHUT", c: C.red, iq: "door" },
  {
    id: "wire",
    p: [-3.2, 2.5, 1.9],
    t: "623/udp RMCP",
    c: C.cyan,
    channel: "rmcp",
  },
];

function ctrl(from, to) {
  const p0 = A[from],
    p3 = A[to];
  if (to === "bmc")
    return [
      [p0[0] + 3.4, p0[1] + 1.1, p0[2] - 0.2],
      [p3[0] - 2.6, p3[1] + 1.4, p3[2] + 0.2],
    ];
  if (to === "gate")
    return [
      [p0[0] + 2.8, p0[1] + 1.2, p0[2] - 0.3],
      [p3[0] - 2, p3[1] + 0.9, p3[2] + 0.2],
    ];
  if (to === "sensors")
    return [
      [p0[0] + 3.8, p0[1] + 3.4, p0[2] - 0.5],
      [p3[0] - 2.6, p3[1] + 1.2, p3[2] + 0.3],
    ];
  if (to === "sel")
    return [
      [p0[0] + 4.2, p0[1] + 2.6, p0[2] - 0.6],
      [p3[0] - 2.8, p3[1] + 1.3, p3[2] + 0.3],
    ];
  return [
    [p0[0] + 3, p0[1] + 2.2, p0[2]],
    [p3[0] - 3, p3[1] + 2.2, p3[2]],
  ];
}
function route(ev) {
  const p0 = A[ev.from],
    p3 = A[ev.to];
  if (!p0 || !p3)
    return [
      [0, 0, 0],
      [0, 1, 0],
      [0, 1, 0],
      [0, 0, 0],
    ];
  const forward = ev.from === "pent";
  const m = forward
    ? ctrl(ev.from, ev.to)
    : ctrl(ev.to, ev.from).slice().reverse();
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
    ? build3D(mount, labelsEl, events, libs, opts)
    : build2D(mount, labelsEl, events, opts);
}

/* ============================== 3D ============================== */
function build3D(mount, labelsEl, events, { THREE, OrbitControls }, opts) {
  const reduced = !!opts.reducedMotion;
  const bmcAt = opts.bmcAt ?? null,
    gateAt = opts.gateAt ?? null,
    rakpAt = opts.rakpAt ?? null;
  const crackAt = opts.crackAt ?? null,
    hostAt = opts.hostAt ?? null,
    sessionAt = opts.sessionAt ?? null;
  const sensorsAt = opts.sensorsAt ?? null,
    selAt = opts.selAt ?? null,
    doorAt = opts.doorAt ?? null;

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
  const CAM = new THREE.Vector3(...CAM0),
    TGT = new THREE.Vector3(...TGT0);
  camera.position.copy(CAM);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(TGT);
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
  const dashedEdges = (mesh, color, op = 0.18) => {
    const l = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineDashedMaterial({
        color,
        transparent: true,
        opacity: op,
        dashSize: 0.16,
        gapSize: 0.12,
      }),
    );
    l.computeLineDistances();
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
  const channel = (a, b, lift, color, dashed = true) => {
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
    const mat = dashed
      ? new THREE.LineDashedMaterial({
          color,
          transparent: true,
          opacity: 0,
          dashSize: 0.26,
          gapSize: 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      : new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
    const line = new THREE.Line(g, mat);
    if (dashed) line.computeLineDistances();
    line.frustumCulled = false;
    scene.add(line);
    return { line, N };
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
      plates.push({ mat: m, edge: e.material });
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
      ["➜ nmap -sU -p623 …", "#2CE8D5"],
      ["IPMI 2.0 · cipher 0 refused", "#46F2A6"],
      ["➜ ipmi_dumphashes", "#2CE8D5"],
      ["ADMIN: $rakp$…", "#FF8A3D"],
      ["➜ hashcat -m 7300 (offline)", "#9D7BFF"],
      ["➜ ipmitool -E chassis status", "#2CE8D5"],
      ["System Power : off", "#E9F4FF"],
    ];
    g.font = "11px monospace";
    lines.forEach(([t, c], i) => {
      g.fillStyle = c;
      g.fillText(t, 10, 34 + i * 18);
    });
    return new THREE.CanvasTexture(cv);
  })();
  const ws = (() => {
    const g = new THREE.Group();
    g.position.set(A.pent[0], 0, A.pent[2]);
    g.rotation.y = 0.42;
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
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.11, 0.24, 16),
      blueprint(),
    );
    mug.position.set(-1.15, 0.8, 0.1);
    edges(mug, C.amber, 0.45);
    g.add(mug);
    scene.add(g);
    disc(A.pent[0], A.pent[2], C.cyan, 4.2, 0.3);
    ring(A.pent[0], 0.03, A.pent[2], 1.9, C.cyan);
    return { keys, keyPos, dim: dimC, hot: hotC, keyMat, spill };
  })();

  /* firewall */
  let paneMat = null;
  const paneBase = new THREE.Color(C.raise),
    gateColor = new THREE.Color(C.mint);
  (() => {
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
  })();

  /* ===== THE HOST — dark for the entire lesson ===== */
  const hostNode = (() => {
    const p = A.host;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0b1626,
      roughness: 0.9,
      metalness: 0.1,
      emissive: 0x0a1420,
      emissiveIntensity: 0.1,
      transparent: true,
      opacity: 0.06,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 1.35), mat);
    mesh.position.set(...p);
    const e = dashedEdges(mesh, C.dim, 0.16);
    scene.add(mesh);
    /* dead drive bays — never lit */
    const bays = [];
    [-1.0, -0.55, -0.1, 0.35].forEach((dy) => {
      const bm = new THREE.MeshBasicMaterial({
        color: 0x16283c,
        transparent: true,
        opacity: 0.14,
      });
      const bay = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.03), bm);
      bay.position.set(p[0], p[1] + dy, p[2] + 0.69);
      scene.add(bay);
      bays.push(bm);
    });
    const glow = sprite(C.dim, 2.4, 0.18);
    glow.position.set(...p);
    ring(p[0], 0.05, p[2], 1.4, C.dim);
    disc(p[0], p[2], C.dim, 3.2, 0.08);
    return { mat, edge: e.material, glow, mesh, bays, baseY: p[1] };
  })();

  /* ===== THE BMC — a living board beneath the dead host ===== */
  const bmcNode = (() => {
    const p = A.bmc;
    const g = new THREE.Group();
    g.position.set(...p);
    const mat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.42,
      metalness: 0.35,
      emissive: C.cyan,
      emissiveIntensity: 0.08,
      transparent: true,
      opacity: 0.1,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 1.05), mat);
    const e = edges(board, C.cyan, 0.3);
    g.add(board);
    /* the BMC's own chip */
    const chipMat = new THREE.MeshStandardMaterial({
      color: 0x123049,
      emissive: C.cyan,
      emissiveIntensity: 0.2,
      roughness: 0.4,
      metalness: 0.4,
      transparent: true,
      opacity: 0.2,
    });
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), chipMat);
    chip.position.set(-0.55, 0.16, 0);
    g.add(chip);
    edges(chip, C.cyan, 0.4);
    /* its own NIC, with three lamps that never stop */
    const nicMat = new THREE.MeshStandardMaterial({
      color: 0x123049,
      emissive: C.cyan,
      emissiveIntensity: 0.2,
      roughness: 0.4,
      metalness: 0.4,
      transparent: true,
      opacity: 0.2,
    });
    const nic = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.3), nicMat);
    nic.position.set(0.82, 0.2, 0.3);
    g.add(nic);
    edges(nic, C.cyan, 0.4);
    const lamps = [];
    [0.55, 0.78, 1.01].forEach((x) => {
      const lm = new THREE.MeshStandardMaterial({
        color: C.cyan,
        emissive: C.cyan,
        emissiveIntensity: 0.1,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), lm);
      dot.position.set(x, 0.34, 0.46);
      g.add(dot);
      lamps.push(lm);
    });
    scene.add(g);
    const glow = sprite(C.cyan, 3.0, 0.55);
    glow.position.set(p[0], p[1] + 0.2, p[2]);
    ring(p[0], 0.05, p[2], 1.5, C.cyan);
    disc(p[0], p[2], C.cyan, 3.6, 0.3);
    return {
      mat,
      edge: e.material,
      chipMat,
      nicMat,
      glow,
      mesh: g,
      lamps,
      baseY: p[1],
    };
  })();

  /* wires: client → BMC (alive), BMC → host (red, dashed, never traversed) */
  const rmcpWire = channel(
    [A.pent[0] + 0.8, 1.5, A.pent[2] - 0.3],
    [A.bmc[0], A.bmc[1] + 0.3, A.bmc[2]],
    0.9,
    C.cyan,
  );
  const consoleBridge = channel(
    [A.bmc[0], A.bmc[1] + 0.3, A.bmc[2]],
    [A.host[0], A.host[1] - 0.9, A.host[2]],
    0.5,
    C.red,
  );

  /* cipher gate */
  const gateNode = (() => {
    const mat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.35,
      emissive: C.mint,
      emissiveIntensity: 0.06,
      transparent: true,
      opacity: 0.08,
    });
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.15, 10, 32),
      mat,
    );
    mesh.position.set(...A.gate);
    mesh.rotation.y = 0.5;
    const e = edges(mesh, C.mint, 0.2);
    scene.add(mesh);
    const glow = sprite(C.mint, 2.2, 0.5);
    glow.position.set(...A.gate);
    ring(A.gate[0], 0.05, A.gate[2], 1.0, C.mint);
    disc(A.gate[0], A.gate[2], C.mint, 2.6, 0.2);
    return { mat, edge: e.material, glow, mesh };
  })();

  /* RAKP hash plate — two faces: leaked, then cracked */
  const rakpNode = (() => {
    const p = A.rakp;
    const mat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.4,
      metalness: 0.3,
      emissive: C.orange,
      emissiveIntensity: 0.05,
      transparent: true,
      opacity: 0.07,
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.7, 0.12), mat);
    plate.position.set(...p);
    const e = edges(plate, C.orange, 0.18);
    const faceFor = (txt, sub, col) => {
      const f = new THREE.Mesh(
        new THREE.PlaneGeometry(2.72, 0.59),
        new THREE.MeshBasicMaterial({
          map: plateTex(2.9, 0.7, (g, w, h) => {
            g.fillStyle = "#061420";
            g.fillRect(0, 0, w, h);
            g.strokeStyle = col;
            g.lineWidth = 3;
            g.strokeRect(4, 4, w - 8, h - 8);
            g.font = "600 27px monospace";
            g.fillStyle = col;
            g.fillText(txt, 18, h * 0.44);
            g.font = "17px monospace";
            g.fillStyle = "#8FA9C4";
            g.fillText(sub, 18, h * 0.8);
          }),
          transparent: true,
          opacity: 0.08,
        }),
      );
      f.position.z = 0.07;
      plate.add(f);
      return f.material;
    };
    const faceLeak = faceFor(
      "ADMIN:$rakp$…",
      "RAKP msg 2 · hash before auth",
      "#FF8A3D",
    );
    const faceCrack = faceFor(
      "cracked offline",
      "hashcat -m 7300 · zero packets",
      "#9D7BFF",
    );
    faceCrack.opacity = 0;
    scene.add(plate);
    const glow = sprite(C.orange, 2.9, 0.5);
    glow.position.set(...p);
    ring(p[0], 0.05, p[2], 1.45, C.orange);
    disc(p[0], p[2], C.orange, 3.2, 0.18);
    return { mat, edge: e.material, faceLeak, faceCrack, glow, mesh: plate };
  })();

  const sensorStack = stack(A.sensors, C.mint, 4, 1.9, 1.2);
  const selStack = stack(A.sel, C.violet, 5, 1.7, 1.15);

  /* the console door — visible, red, permanently shut */
  const doorNode = (() => {
    const p = A.door;
    const mat = new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.5,
      metalness: 0.2,
      emissive: C.red,
      emissiveIntensity: 0.04,
      transparent: true,
      opacity: 0.05,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.5, 0.5), mat);
    mesh.position.set(p[0], p[1] + 0.75, p[2]);
    const e = dashedEdges(mesh, C.red, 0.18);
    /* a cross bar: this door does not open */
    const barMat = new THREE.MeshBasicMaterial({
      color: C.red,
      transparent: true,
      opacity: 0.14,
    });
    [[0.5], [-0.5]].forEach(([rot]) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.09, 0.06),
        barMat,
      );
      bar.position.set(p[0], p[1] + 0.75, p[2] + 0.28);
      bar.rotation.z = rot;
      scene.add(bar);
    });
    scene.add(mesh);
    const glow = sprite(C.red, 2.1, 0.4);
    glow.position.set(p[0], p[1] + 0.75, p[2]);
    ring(p[0], 0.05, p[2], 0.95, C.red);
    disc(p[0], p[2], C.red, 2.4, 0.1);
    return { mat, edge: e.material, barMat, glow, mesh };
  })();

  /* event visuals */
  const TRAIL_N = 16,
    GHOSTS = 6;
  const visuals = events.map((ev) => {
    if (ev.k === "packet") {
      const pts = route(ev);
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
      const at = A[ev.at] || A.fw;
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
      if (ev.at === "fw") r.rotation.y = -1.35;
      r.visible = false;
      scene.add(r);
      return { ev, ring: r };
    }
    if (ev.k === "pulse") return { ev, glow: sprite(ev.color, 2, 0.6) };
    return { ev };
  });

  const nodeLbls = LABELS.map((n) => {
    const el = document.createElement("span");
    el.className = "n-label" + (n.iq || n.channel ? " leaf" : "");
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
        (CAM.distanceTo(TGT) * fitScale) / zoomK,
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
  const OPT_FOR = {
    gate: "gateAt",
    host: "hostAt",
    rakp: "rakpAt",
    sensors: "sensorsAt",
    sel: "selAt",
    door: "doorAt",
  };
  const revealed = (at, T, id, base = 0.5) => {
    const p = clamp01((T - (at ?? 1e9)) / 0.7);
    return p < 0.35 ? 0 : focusId === id ? 1 : base + 0.3 * p;
  };
  function labelAlpha(n, T) {
    if (n.channel === "rmcp") return bmcAt !== null && T >= bmcAt ? 0.85 : 0;
    if (n.iq === "host") return revealed(hostAt, T, "host", 0.4);
    if (n.iq === "door") return revealed(doorAt, T, "door", 0.4);
    if (n.iq) return revealed(opts[OPT_FOR[n.iq]], T, n.id, 0.6);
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
  const paintStack = (node, at, id, T, drift, time, step = 0.2) => {
    const base = clamp01((T - (at ?? 1e9)) / 0.8),
      f = focusId === id ? 0.3 : 0;
    node.plates.forEach((pl, i) => {
      const p = clamp01((T - ((at ?? 1e9) + i * step)) / 0.55);
      pl.mat.opacity = (0.06 + 0.82 * p) * (xray ? 0.3 : 1);
      pl.mat.emissiveIntensity = (0.04 + 0.45 * p + f) * glowK;
      pl.edge.opacity = 0.16 + 0.6 * p + f * 0.4;
    });
    node.glow.visible = base > 0.02;
    node.glow.material.opacity = (0.4 * base + f * 0.3) * glowK;
    if (drift) node.group.rotation.y = Math.sin(time * 0.5 + node.baseY) * 0.11;
    return base;
  };

  function update(T, time) {
    const drift = driftOn && !reduced;
    if (drift) {
      dust.forEach((p) => {
        p.rotation.y += p.userData.dir * 0.0005;
      });
      ws.spill.material.opacity = (0.34 + Math.sin(time * 2.2) * 0.07) * glowK;
    }
    if (paneMat) {
      paneMat.opacity =
        (xray ? 0.16 : 0.46) + (drift ? Math.sin(time * 1.7) * 0.06 : 0);
      paneMat.color.copy(paneBase);
    }
    tickKeys(time);

    /* client → BMC */
    const bp = bmcAt === null ? 0 : clamp01((T - bmcAt) / 0.8);
    growLine(rmcpWire, bp, 0.05, 0.5);
    if (drift)
      rmcpWire.line.material.dashSize = 0.24 + Math.sin(time * 1.6) * 0.03;

    /* BMC — alive from the moment it is found, and it never stops */
    const bf = focusId === "bmc" ? 0.3 : 0;
    bmcNode.mat.opacity = (0.1 + 0.78 * bp) * (xray ? 0.3 : 1);
    bmcNode.mat.emissiveIntensity = (0.08 + 0.5 * bp + bf) * glowK;
    bmcNode.edge.opacity = 0.3 + 0.55 * bp + bf * 0.3;
    bmcNode.chipMat.opacity = (0.2 + 0.7 * bp) * (xray ? 0.3 : 1);
    bmcNode.nicMat.opacity = (0.2 + 0.7 * bp) * (xray ? 0.3 : 1);
    const heartbeat = drift ? Math.sin(time * 2.4) * 0.5 + 0.5 : 0.5;
    bmcNode.chipMat.emissiveIntensity =
      (0.2 + 0.9 * bp + heartbeat * 0.35 * bp) * glowK;
    bmcNode.nicMat.emissiveIntensity = (0.2 + 0.8 * bp) * glowK;
    bmcNode.glow.visible = bp > 0.02;
    bmcNode.glow.material.opacity =
      (0.42 * bp + bf * 0.3 + heartbeat * 0.12 * bp) * glowK;
    bmcNode.lamps.forEach((m, i) => {
      const blink = drift
        ? Math.sin(time * (3.1 + i * 0.7) + i) * 0.5 + 0.5
        : 0.6;
      m.emissiveIntensity = (0.1 + (1.0 + blink * 0.5) * bp) * glowK;
    });
    if (drift)
      bmcNode.mesh.position.y = bmcNode.baseY + Math.sin(time * 1.1) * 0.03;

    /* HOST — dark, always. It only becomes *visible*, never alive. */
    const hp = clamp01((T - (hostAt ?? 1e9)) / 0.9);
    hostNode.mat.opacity = (0.06 + 0.13 * hp) * (xray ? 0.3 : 1);
    hostNode.mat.emissiveIntensity = (0.1 + 0.06 * hp) * glowK;
    hostNode.edge.opacity = 0.16 + 0.2 * hp;
    hostNode.bays.forEach((bm) => {
      bm.opacity = 0.1 + 0.1 * hp;
    });
    hostNode.glow.visible = hp > 0.02;
    hostNode.glow.material.opacity = 0.1 * hp * glowK;

    /* cipher gate */
    const gp = clamp01((T - (gateAt ?? 1e9)) / 0.7),
      gf = focusId === "gate" ? 0.35 : 0;
    gateNode.mat.opacity = (0.08 + 0.8 * gp) * (xray ? 0.3 : 1);
    gateNode.mat.emissiveIntensity = (0.06 + 0.5 * gp + gf) * glowK;
    gateNode.edge.opacity = 0.2 + 0.6 * gp + gf * 0.4;
    gateNode.glow.visible = gp > 0.02;
    gateNode.glow.material.opacity = (0.4 * gp + gf * 0.3) * glowK;
    if (sessionAt !== null) {
      const ok = clamp01((T - sessionAt) / 0.9);
      gateNode.mat.emissiveIntensity += ok * 0.4 * glowK;
      gateNode.glow.material.opacity += ok * 0.22 * glowK;
    }
    if (drift) gateNode.mesh.rotation.z += 0.004;

    /* RAKP plate: leaked → cracked offline */
    const rp = clamp01((T - (rakpAt ?? 1e9)) / 0.7),
      rf = focusId === "rakp" ? 0.35 : 0;
    const cp = crackAt === null ? 0 : clamp01((T - crackAt) / 0.9);
    rakpNode.mat.opacity = (0.07 + 0.85 * rp) * (xray ? 0.3 : 1);
    rakpNode.mat.emissiveIntensity = (0.05 + 0.4 * rp + rf) * glowK;
    rakpNode.edge.opacity = 0.18 + 0.6 * rp + rf * 0.4;
    rakpNode.faceLeak.opacity = (0.08 + 0.92 * rp) * (1 - cp);
    rakpNode.faceCrack.opacity = 0.95 * rp * cp;
    rakpNode.glow.visible = rp > 0.02;
    rakpNode.glow.material.opacity =
      (0.4 * rp +
        rf * 0.3 +
        (drift ? (Math.sin(time * 2.1) * 0.5 + 0.5) * 0.16 * rp : 0)) *
      glowK;

    paintStack(sensorStack, sensorsAt, "sensors", T, drift, time, 0.2);
    paintStack(selStack, selAt, "sel", T, drift, time, 0.18);

    /* the console door and its bridge — red, dashed, never traversed */
    const dp = clamp01((T - (doorAt ?? 1e9)) / 0.9);
    doorNode.mat.opacity = (0.05 + 0.13 * dp) * (xray ? 0.3 : 1);
    doorNode.mat.emissiveIntensity = (0.04 + 0.14 * dp) * glowK;
    doorNode.edge.opacity = 0.18 + 0.24 * dp;
    doorNode.barMat.opacity = 0.14 + 0.3 * dp;
    doorNode.glow.visible = dp > 0.02;
    doorNode.glow.material.opacity =
      (0.18 * dp +
        (drift ? (Math.sin(time * 1.3) * 0.5 + 0.5) * 0.1 * dp : 0)) *
      glowK;
    growLine(consoleBridge, dp, 0.03, 0.16);
    if (drift)
      consoleBridge.line.material.dashSize = 0.13 + Math.sin(time * 0.9) * 0.02;

    const pktLabels = [];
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
          v.glow.position.set(a[0], a[1] + 0.6, a[2]);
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
      update(cb(dt), now / 1000);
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
      camera.position.copy(CAM);
      controls.target.copy(TGT);
      applyZoom();
      controls.update();
    },
    snapshot: () => {
      try {
        renderer.render(scene, camera);
        return {
          url: renderer.domElement.toDataURL("image/png"),
          name: "trace-ipmi.png",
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
  const bmcAt = opts.bmcAt ?? 1e9,
    gateAt = opts.gateAt ?? 1e9,
    rakpAt = opts.rakpAt ?? 1e9;
  const crackAt = opts.crackAt ?? 1e9,
    hostAt = opts.hostAt ?? 1e9,
    sessionAt = opts.sessionAt ?? 1e9;
  const sensorsAt = opts.sensorsAt ?? 1e9,
    selAt = opts.selAt ?? 1e9,
    doorAt = opts.doorAt ?? 1e9;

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
    nodes[id] = { r, t };
    P[id] = [x, y];
  };
  const wire = (d, color, w = 2, dash = "9 6") =>
    el("path", {
      d,
      fill: "none",
      stroke: hex(color),
      "stroke-opacity": 0,
      "stroke-width": w,
      "stroke-dasharray": dash,
    });

  box("pent", 100, 440, 120, 74, "PENTESTER", C.cyan);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 10; c++)
      el("rect", {
        x: 55 + c * 9,
        y: 448 + r * 7,
        width: 7,
        height: 5,
        rx: 1,
        fill: "#2CE8D5",
        "fill-opacity": 0.45,
      });
  box("fw", 280, 440, 30, 120, "FIREWALL", C.amber);
  box("gate", 370, 330, 170, 56, "CIPHER GATE", C.mint);
  box("rakp", 330, 150, 270, 60, "ADMIN:$rakp$…", C.orange);
  box("bmc", 520, 450, 190, 70, "BMC · 623/udp", C.cyan);
  box("host", 560, 250, 200, 150, "HOST · POWER OFF", C.dim, true);
  box("sensors", 790, 150, 180, 90, "SENSORS", C.mint);
  box("sel", 930, 300, 140, 110, "EVENT LOG", C.violet);
  box("door", 800, 420, 150, 90, "CONSOLE · SHUT", C.red, true);

  const rmcpPath = wire("M 160 425 Q 340 400 425 440", C.cyan, 2, "10 6");
  const bridge = wire("M 540 415 Q 560 370 560 325", C.red, 1.6, "6 6");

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
      const at = P[ev.at] || P.fw;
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
  const ghostFade = (id, p, cap = 0.14) => {
    if (!nodes[id]) return;
    nodes[id].r.setAttribute("fill-opacity", 0.05 + cap * p);
    nodes[id].r.setAttribute("stroke-opacity", 0.16 + 0.24 * p);
    nodes[id].t.setAttribute(
      "opacity",
      labelsOn && p > 0.35 ? 0.45 + 0.4 * p : 0,
    );
  };
  const grow = (path, p, base, span) =>
    path.setAttribute("stroke-opacity", (base + span * p) * glowK);

  function render(T) {
    grow(rmcpPath, clamp01((T - bmcAt) / 0.8), 0.05, 0.5);
    fade("bmc", clamp01((T - bmcAt) / 0.8));
    fade("gate", clamp01((T - gateAt) / 0.7));
    const rp = clamp01((T - rakpAt) / 0.7);
    fade("rakp", rp);
    if (labelsOn && nodes.rakp)
      nodes.rakp.t.textContent =
        T >= crackAt ? "cracked offline" : "ADMIN:$rakp$…";
    ghostFade("host", clamp01((T - hostAt) / 0.9));
    fade("sensors", clamp01((T - sensorsAt) / 0.8));
    fade("sel", clamp01((T - selAt) / 0.8));
    const dp = clamp01((T - doorAt) / 0.9);
    ghostFade("door", dp);
    grow(bridge, dp, 0.03, 0.16);
    if (labelsOn && nodes.gate)
      nodes.gate.t.textContent =
        T >= sessionAt ? "CIPHER GATE · session open" : "CIPHER GATE";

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
          name: "trace-ipmi.svg",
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
