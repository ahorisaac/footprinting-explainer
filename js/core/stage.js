/* Live Blueprint v2 — Three.js stage + graceful SVG fallback.
   One rAF loop. Every visual is a pure function of timeline T (scrub-safe).
   Drift = ambient life (default on). Orbit = camera spin (default off). */

const C = {
  blue: 0x2d7dff,
  cyan: 0x2ce8d5,
  violet: 0x9d7bff,
  mint: 0x46f2a6,
  amber: 0xffc24d,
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
  { id: "L1", name: "INTERNET PRESENCE", color: C.cyan },
  { id: "L2", name: "GATEWAY", color: C.blue },
  { id: "L3", name: "ACCESSIBLE SERVICES", color: C.mint },
  { id: "L4", name: "PROCESSES", color: C.violet },
  { id: "L5", name: "PRIVILEGES", color: C.amber },
  { id: "L6", name: "OS SETUP", color: C.ice },
];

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
      {
        id: "pent",
        p: [-6.2, 3.1, 1.6],
        t: "PENTESTER · 203.0.113.99",
        c: C.cyan,
      },
      { id: "web", p: [6, 3.4, 1.5], t: "ACME WEB · 203.0.113.10", c: C.mint },
      { id: "fw", p: [3.4, 3.3, 1.2], t: "FIREWALL", c: C.amber },
      { id: "rec", p: [0.4, 6.5, -4.2], t: "PUBLIC RECORDS", c: C.violet },
      { id: "ghost", p: [8.8, 2.7, -1.9], t: "INTERNAL · UNSEEN", c: C.dim },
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
      {
        id: "pent",
        p: [-7.4, 3.2, 1.8],
        t: "PENTESTER · 203.0.113.99",
        c: C.cyan,
      },
      {
        id: "rec",
        p: [-1.8, 8.1, -3.8],
        t: "PUBLIC RECORDS · DNS",
        c: C.violet,
      },
      { id: "fw", p: [2.4, 3.7, 1.4], t: "GATEWAY FIREWALL", c: C.amber },
      ...LAYERS.map((L, i) => ({
        id: L.id,
        p: [8.3, 0.95 + i * 1.02, 0.6],
        t: `${L.id} · ${L.name}`,
        c: L.color,
        layer: i,
      })),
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
    ]; // inside the shell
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
  const m =
    ev.from === "pent"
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
  const revealAt = opts.revealAt || [];
  const shellAt = opts.shellAt ?? null;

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

  /* --- lighting: blue key, cyan rim, violet fill --- */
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
  const LIGHT0 = { hemi: 0.95, key: 1.9, rim: 2.1, fill: 1.0 };

  /* --- shared resources --- */
  const solidMats = [];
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
  const glowMats = [];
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

  /* --- environment: backdrop, floor, grid, dust --- */
  const backdrop = (() => {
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
    return m;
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

  /* --- pentester workstation: desk, figure, laptop, KEYBOARD --- */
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
      ["➜ nmap -sV 203.0.113.10", "#2CE8D5"],
      ["80/tcp  open  http", "#46F2A6"],
      ["443/tcp open  nginx 1.18", "#46F2A6"],
      ["8443    filtered", "#FFC24D"],
      ["➜ sudo -l", "#2CE8D5"],
      ["(root) NOPASSWD: tar", "#FFC24D"],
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

    /* laptop base + real key grid + trackpad */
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
    const dim = new THREE.Color(0x2a4a66),
      hot = new THREE.Color(C.cyan);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const x = (c - (COLS - 1) / 2) * 0.098,
          z = -0.52 + r * 0.098;
        keyPos.push([x, z]);
        dummy.position.set(x, 0.775, z);
        dummy.updateMatrix();
        keys.setMatrixAt(i, dummy.matrix);
        keys.setColorAt(i, dim);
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

    /* screen */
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
    const spill = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: C.cyan,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glowMats.push({ m: spill.material, base: 0.4 });
    spill.scale.set(2.6, 2.0, 1);
    spill.position.set(0, 1.3, -0.4);
    g.add(spill);

    /* hooded figure, seen from behind */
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

    /* desk props */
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
    return { group: g, keys, keyPos, dummy, dim, hot, keyMat, spill };
  }
  const ws = buildWorkstation(A.pent, sceneName === "tower" ? 0.42 : 0.5);

  /* --- public records --- */
  const rec = new THREE.Group();
  rec.position.set(...[A.rec[0], A.rec[1], A.rec[2]]);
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
  disc(A.rec[0], A.rec[2], C.violet, 3.2, 0.26);
  const recBaseY = A.rec[1];

  /* --- firewall pane --- */
  const fw = new THREE.Group();
  fw.position.set(A.fw[0], 0, A.fw[2]);
  fw.rotation.y = -1.35;
  fw.rotation.z = 0.1;
  const paneMat = new THREE.MeshStandardMaterial({
    color: C.raise,
    transparent: true,
    opacity: 0.46,
    emissive: C.cyan,
    emissiveIntensity: 0.22,
    roughness: 0.4,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const paneBase = new THREE.Color(C.raise),
    gateColor = new THREE.Color(C.mint);
  const brickGeo = new THREE.BoxGeometry(0.58, 0.36, 0.14);
  const fwY = A.fw[1];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      if (r === 1 && c === 2) continue; // the allow-gap
      const b = new THREE.Mesh(brickGeo, paneMat);
      b.position.set((c - 1.5) * 0.66, fwY + (r - 1) * 0.44, 0);
      edges(b, 0x7fe9ff, 0.42);
      fw.add(b);
    }
  scene.add(fw);
  disc(A.fw[0], A.fw[2], C.amber, 2.8, 0.26);

  /* --- scene-specific targets --- */
  const nodes = {}; // id → { edge, mat, ring }
  let layers = [],
    spineFill = null,
    shellLine = null;

  if (sceneName === "edge") {
    const web = new THREE.Group();
    web.position.set(A.web[0], 0, A.web[2]);
    const towerMat = blueprint();
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.4, 1.2),
      towerMat,
    );
    tower.position.y = 1.2;
    const we = edges(tower, C.mint, 0.7);
    web.add(tower);
    const leds = [];
    [0.65, 1.2, 1.75].forEach((y) => {
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.09, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x2a5a7a }),
      );
      slot.position.set(0, y, 0.61);
      web.add(slot);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        new THREE.MeshStandardMaterial({
          color: C.mint,
          emissive: C.mint,
          emissiveIntensity: 0.9,
        }),
      );
      led.position.set(0.5, y, 0.62);
      web.add(led);
      leds.push(led);
    });
    scene.add(web);
    disc(A.web[0], A.web[2], C.mint, 3.4, 0.32);
    ring(A.web[0], 0.03, A.web[2], 1.3, C.mint);
    nodes.web = { edge: we, mat: towerMat, leds };

    const ghostMat = new THREE.MeshBasicMaterial({
      color: C.raise,
      transparent: true,
      opacity: 0.12,
    });
    const ghost = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.0, 1.1),
      ghostMat,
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
  } else {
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
  }

  /* --- event visuals (preallocated once) --- */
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
      return { ev, pts, mesh, glow, ghosts, trail, arr, lbl };
    }
    if (ev.k === "ripple") {
      const mat = new THREE.MeshBasicMaterial({
        color: ev.color,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const r = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 48), mat);
      r.position.set(...A.fw);
      r.rotation.y = -1.35;
      r.visible = false;
      scene.add(r);
      return { ev, ring: r };
    }
    if (ev.k === "pulse") return { ev, glow: sprite(ev.color, 2, 0.6) };
    return { ev };
  });

  /* --- HTML labels with de-clutter --- */
  const nodeLbls = S.labels.map((n) => {
    const el = document.createElement("span");
    el.className = "n-label";
    el.textContent = n.t;
    el.style.borderLeftColor = hex(n.c);
    labelsEl.appendChild(el);
    return { ...n, el, v: new THREE.Vector3(...n.p) };
  });

  /* --- live state --- */
  let labelsOn = true,
    trailsOn = true,
    driftOn = !reduced,
    orbitOn = false;
  let glowK = 1,
    dustK = 0.7,
    lightK = 1,
    zoomK = 1,
    xray = false,
    gridOn = true;
  let trailN = TRAIL_N,
    ghostN = GHOSTS,
    focusId = null,
    typing = false;
  let W = 1,
    H = 1,
    fitScale = 1;
  const proj = new THREE.Vector3(),
    tmp = new THREE.Vector3();

  function applyGlow() {
    glowMats.forEach((g) => {
      g.m.opacity = g.base * glowK;
    });
  }
  function applyXray() {
    solidMats.forEach((s) => {
      s.m.transparent = true;
      s.m.opacity = s.base * (xray ? 0.26 : 1);
    });
    paneMat.opacity = xray ? 0.16 : 0.46;
  }
  function applyZoom() {
    const dir = camera.position.clone().sub(controls.target);
    const base = CAM0.distanceTo(TGT0) * fitScale;
    camera.position
      .copy(controls.target)
      .addScaledVector(dir.normalize(), base / zoomK);
  }
  function resize() {
    W = mount.clientWidth;
    H = mount.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    fitScale = camera.aspect < 0.85 ? 1.55 : camera.aspect < 1.25 ? 1.2 : 1;
    applyZoom();
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  function placeLabel(el, v, dy) {
    proj.copy(v).project(camera);
    if (proj.z > 1) return null;
    return {
      el,
      x: (proj.x * 0.5 + 0.5) * W,
      y: (-proj.y * 0.5 + 0.5) * H + dy,
    };
  }
  function drawLabels() {
    if (!labelsOn) return;
    const placed = [];
    for (const n of nodeLbls) {
      const p = placeLabel(n.el, n.v, 0);
      if (!p) {
        n.el.style.display = "none";
        continue;
      }
      placed.push(p);
    }
    placed.sort((a, b) => a.y - b.y);
    let last = -1e9;
    for (const p of placed) {
      p.y = Math.max(p.y, last + 25);
      p.y = Math.min(p.y, H - 12);
      last = p.y;
      p.el.style.display = "";
      p.el.style.transform = `translate(-50%,-100%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
    }
  }

  /* keyboard press animation, only while the terminal types */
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

  function updateLayers(T) {
    let sum = 0;
    layers.forEach((l, i) => {
      const p = clamp01((T - (revealAt[i] ?? 1e9)) / 0.7);
      sum += p;
      const focus = focusId === l.L.id ? 0.35 : 0;
      l.mat.opacity = (0.08 + 0.86 * p) * (xray ? 0.3 : 1);
      l.mat.emissiveIntensity = (0.05 + 0.5 * p + focus) * glowK;
      l.edge.material.opacity = 0.2 + 0.6 * p + focus * 0.4;
      l.strips.forEach((s) => {
        s.opacity = (0.08 + 0.5 * p) * glowK;
      });
      l.ring.visible = p > 0.02;
      l.ring.material.opacity = (0.35 * p + focus * 0.4) * glowK;
    });
    const prog = sum / layers.length;
    spineFill.scale.y = Math.max(0.001, prog * 6.2);
    spineFill.position.y = 0.4 + (prog * 6.2) / 2;
    spineFill.material.opacity = 0.85 * glowK;
    if (shellAt !== null)
      shellLine.material.opacity = clamp01((T - shellAt) / 1) * 0.55 * glowK;
  }

  function render(T, time) {
    const drift = driftOn && !reduced;
    if (drift) {
      dust.forEach((p) => {
        p.rotation.y += p.userData.dir * 0.0005;
      });
      rec.position.y = recBaseY + Math.sin(time * 0.8) * 0.12;
      ws.spill.material.opacity = (0.34 + Math.sin(time * 2.2) * 0.07) * glowK;
    }
    paneMat.opacity =
      (xray ? 0.16 : 0.46) + (drift ? Math.sin(time * 1.7) * 0.06 : 0);
    paneMat.color.copy(paneBase);
    tickKeys(time);
    if (sceneName === "tower") updateLayers(T);
    if (nodes.web)
      nodes.web.leds.forEach((l) => {
        l.material.emissiveIntensity = (0.7 + Math.sin(time * 3) * 0.3) * glowK;
      });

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
          const pl = placeLabel(v.lbl, tmp, -12);
          if (pl) {
            v.lbl.style.display = "";
            v.lbl.style.transform = `translate(-50%,-100%) translate(${pl.x.toFixed(1)}px,${pl.y.toFixed(1)}px)`;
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
      } else if (ev.k === "gate") {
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
    drawLabels();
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
          Math.floor(p.userData.n * dustK * (trailN === TRAIL_N ? 1 : 0.6)),
        ),
      );
    },
    setLight: (v) => {
      lightK = v;
      hemi.intensity = LIGHT0.hemi * v;
      key.intensity = LIGHT0.key * v;
      rim.intensity = LIGHT0.rim * v;
      fill.intensity = LIGHT0.fill * v;
    },
    setZoom: (v) => {
      zoomK = v;
      applyZoom();
    },
    setGrid: (b) => {
      gridOn = b;
      grid.visible = b;
      floor.visible = b;
    },
    setXray: (b) => {
      xray = b;
      applyXray();
    },
    setQuality: (q) => {
      const eco = q === "eco";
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
  const revealAt = opts.revealAt || [];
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

  const P = { pent: [150, 360], rec: [380, 90], fw: [520, 330] };
  const nodes = {};
  const box = (id, x, y, w, h, label, color) => {
    const g = el("g", {});
    const r = el(
      "rect",
      {
        x: x - w / 2,
        y: y - h / 2,
        width: w,
        height: h,
        rx: 10,
        fill: "#14293D",
        stroke: hex(color),
        "stroke-opacity": 0.75,
        "stroke-width": 1.6,
      },
      g,
    );
    const t = el(
      "text",
      {
        x,
        y: y - h / 2 - 12,
        fill: "#C9DCEF",
        "font-size": 13,
        "text-anchor": "middle",
        "font-family": "JetBrains Mono, monospace",
      },
      g,
    );
    t.textContent = label;
    nodes[id] = { g, r, t };
    P[id] = [x, y];
    return g;
  };
  /* pentester with keyboard */
  box("pent", P.pent[0], P.pent[1], 130, 80, "PENTESTER", C.cyan);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 10; c++)
      el("rect", {
        x: P.pent[0] - 45 + c * 9,
        y: P.pent[1] + 8 + r * 7,
        width: 7,
        height: 5,
        rx: 1,
        fill: "#2CE8D5",
        "fill-opacity": 0.45,
      });

  if (sceneName === "tower") {
    LAYERS.forEach((L, i) =>
      box(L.id, 780, 470 - i * 72, 210, 54, `${L.id} · ${L.name}`, L.color),
    );
    box("rec", P.rec[0], P.rec[1], 190, 54, "PUBLIC RECORDS · DNS", C.violet);
    box("fw", P.fw[0], P.fw[1], 36, 170, "FIREWALL", C.amber);
  } else {
    box("web", 820, 300, 120, 130, "ACME WEB", C.mint);
    box("rec", P.rec[0], P.rec[1], 170, 54, "PUBLIC RECORDS", C.violet);
    box("fw", P.fw[0], P.fw[1], 36, 170, "FIREWALL", C.amber);
    box("ghost", 940, 430, 90, 90, "UNSEEN", C.dim);
  }

  const visuals = events.map((ev) => {
    if (ev.k === "packet") {
      const a = P[ev.from],
        b = P[ev.to];
      if (!a || !b) return { ev };
      const lift = ev.to === "rec" || ev.from === "rec" ? 130 : 95;
      const path = el("path", {
        d: `M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - lift} ${b[0]} ${b[1]}`,
        fill: "none",
        stroke: hex(ev.color),
        "stroke-opacity": 0.16,
        "stroke-width": 1.6,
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
        fill: "#E9F4FF",
        "font-size": 12,
        "text-anchor": "middle",
        "font-family": "JetBrains Mono, monospace",
        opacity: 0,
      });
      lbl.textContent = ev.label;
      return { ev, path, len, dot, ghosts, lbl };
    }
    if (ev.k === "ripple")
      return {
        ev,
        ring: el("circle", {
          cx: P.fw[0],
          cy: P.fw[1],
          r: 8,
          fill: "none",
          stroke: hex(ev.color),
          "stroke-width": 3,
          opacity: 0,
        }),
      };
    if (ev.k === "pulse")
      return {
        ev,
        ring: el("circle", {
          cx: (P[ev.at] || P.pent)[0],
          cy: (P[ev.at] || P.pent)[1],
          r: 20,
          fill: "none",
          stroke: hex(ev.color),
          "stroke-width": 2,
          opacity: 0,
        }),
      };
    return { ev };
  });
  mount.prepend(svg);

  let labelsOn = true,
    trailsOn = true,
    trailN = 5,
    glowK = 1,
    dustK = 0.7,
    zoomK = 1,
    xray = false;
  function render(T) {
    if (sceneName === "tower")
      LAYERS.forEach((L, i) => {
        const p = clamp01((T - (revealAt[i] ?? 1e9)) / 0.7);
        nodes[L.id].r.setAttribute(
          "fill-opacity",
          (0.12 + 0.88 * p) * (xray ? 0.3 : 1),
        );
        nodes[L.id].r.setAttribute("stroke-opacity", 0.25 + 0.7 * p);
        nodes[L.id].t.setAttribute("opacity", 0.45 + 0.55 * p);
      });
    for (const v of visuals) {
      const ev = v.ev;
      if (ev.k === "packet" && v.path) {
        const on = T >= ev.t0 && T <= ev.t1;
        v.dot.setAttribute("opacity", on ? glowK : 0);
        v.lbl.setAttribute("opacity", on && labelsOn ? 1 : 0);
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
        n.t.setAttribute("opacity", b ? 1 : 0),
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
      zoomK = v;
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
