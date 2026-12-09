/* 3D blueprint stage + graceful SVG fallback.
   One rAF loop. Packet positions are a pure function of timeline T (scrub-safe). */

const C = {
  blue: 0x2d7dff,
  cyan: 0x2ce8d5,
  violet: 0x9d7bff,
  mint: 0x46f2a6,
  amber: 0xffc24d,
  red: 0xff5470,
  abyss: 0x04090f,
  panel: 0x0c1e2e,
  raise: 0x123049,
};
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.max(0, Math.min(1, t));

/* node anchors (world units) */
const A = {
  pent: [-6, 1.1, 1.5],
  web: [6, 1.9, 1.5],
  fw: [3.05, 1.5, 0.55],
  rec: [0.5, 4.7, -4.5],
  ghost: [8.6, 1.2, -1.8],
};
const NODE_LABELS = [
  { p: [-6, 2.6, 1.5], t: "PENTESTER · 203.0.113.99", c: C.cyan },
  { p: [6, 3.1, 1.5], t: "ACME WEB · 203.0.113.10", c: C.mint },
  { p: [3.4, 3.0, 1.2], t: "FIREWALL", c: C.amber },
  { p: [0.5, 6.1, -4.5], t: "PUBLIC RECORDS", c: C.violet },
  { p: [8.6, 2.5, -1.8], t: "INTERNAL · UNSEEN", c: 0x6b87a6 },
];

/* lifted cubic routes between anchors */
function route(ev) {
  const p0 = A[ev.from],
    p3 = A[ev.to];
  const key = ev.from + ">" + ev.to;
  const mids = {
    "pent>web": [
      [-2, 3.3, 1.4],
      [3.4, 1.55, 1.35],
    ], // threads the firewall gap
    "web>pent": [
      [3.4, 1.55, 1.35],
      [-2, 3.3, 1.4],
    ],
    "pent>fw": [
      [-2, 2.6, 1.1],
      [1.2, 2.0, 0.8],
    ],
    "pent>rec": [
      [-4.5, 3.6, 0.2],
      [-2, 5.6, -2.6],
    ],
    "rec>pent": [
      [-2, 5.6, -2.6],
      [-4.5, 3.6, 0.2],
    ],
  }[key] || [
    [p0[0], Math.max(p0[1], p3[1]) + 2, p0[2]],
    [p3[0], Math.max(p0[1], p3[1]) + 2, p3[2]],
  ];
  return [p0, mids[0], mids[1], p3];
}
function bez(pts, t) {
  const u = 1 - t;
  return [0, 1, 2].map(
    (i) =>
      u * u * u * pts[0][i] +
      3 * u * u * t * pts[1][i] +
      3 * u * t * t * pts[2][i] +
      t * t * t * pts[3][i],
  );
}

/* Load Three.js with a timeout; failure → 2D fallback. */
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

export async function createStage(
  mount,
  labelsEl,
  events,
  { reducedMotion = false } = {},
) {
  const libs = await loadThree();
  const gl =
    libs &&
    (() => {
      try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        return false;
      }
    })();
  return gl
    ? build3D(mount, labelsEl, events, libs, reducedMotion)
    : build2D(mount, labelsEl, events, reducedMotion);
}

/* ================= 3D ================= */
function build3D(mount, labelsEl, events, { THREE, OrbitControls }, reduced) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(C.abyss);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  mount.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(C.abyss, 0.02);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
  const CAM0 = new THREE.Vector3(0, 7, 15.5),
    TGT0 = new THREE.Vector3(0.6, 1.6, 0);
  camera.position.copy(CAM0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(TGT0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 7;
  controls.maxDistance = 26;
  controls.maxPolarAngle = 1.45;
  controls.autoRotateSpeed = 0.45;
  let interacting = false,
    idleAt = performance.now();
  controls.addEventListener("start", () => {
    interacting = true;
  });
  controls.addEventListener("end", () => {
    interacting = false;
    idleAt = performance.now();
  });

  /* lights: blue key, cyan rim, violet fill */
  scene.add(new THREE.HemisphereLight(0x35507a, 0x081521, 0.8));
  const key = new THREE.DirectionalLight(C.blue, 1.6);
  key.position.set(-7, 11, 7);
  scene.add(key);
  const rim = new THREE.PointLight(C.cyan, 1.6, 45);
  rim.position.set(7, 7, -7);
  scene.add(rim);
  const fill = new THREE.PointLight(C.violet, 0.8, 40);
  fill.position.set(0, 6, -9);
  scene.add(fill);

  /* shared materials + glow texture (built once) */
  const blueprint = new THREE.MeshStandardMaterial({
    color: C.panel,
    roughness: 0.55,
    metalness: 0.35,
    emissive: 0x0a2233,
    emissiveIntensity: 0.35,
  });
  const glowTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d"),
      gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.4, "rgba(255,255,255,.35)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  })();
  const edges = (mesh, color = C.cyan, op = 0.4) => {
    const l = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: op }),
    );
    mesh.add(l);
    return l;
  };
  const disc = (x, z, color, scale = 3.2) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(scale, scale),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        color,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, z);
    scene.add(m);
  };

  /* floor grid */
  const grid = new THREE.PolarGridHelper(15, 16, 8, 64, 0x1b3a5c, 0x10263e);
  grid.position.y = 0.01;
  grid.material.transparent = true;
  grid.material.opacity = 0.5;
  scene.add(grid);

  /* --- pentester laptop --- */
  const pent = new THREE.Group();
  pent.position.set(-6, 0, 1.5);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.1), blueprint);
  base.position.y = 0.5;
  edges(base);
  pent.add(base);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 0.08), blueprint);
  screen.position.set(0, 1.05, -0.5);
  screen.rotation.x = -0.32;
  edges(screen);
  pent.add(screen);
  const kbd = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.7),
    new THREE.MeshBasicMaterial({
      color: C.cyan,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
    }),
  );
  kbd.rotation.x = -Math.PI / 2;
  kbd.position.y = 0.57;
  pent.add(kbd);
  scene.add(pent);
  disc(-6, 1.5, C.cyan);

  /* --- web server --- */
  const web = new THREE.Group();
  web.position.set(6, 0, 1.5);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.3, 1.1), blueprint);
  tower.position.y = 1.15;
  edges(tower);
  web.add(tower);
  const leds = [];
  [0.6, 1.15, 1.7].forEach((y) => {
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      new THREE.MeshStandardMaterial({
        color: C.mint,
        emissive: C.mint,
        emissiveIntensity: 0.7,
      }),
    );
    led.position.set(0.45, y, 0.57);
    web.add(led);
    leds.push(led);
  });
  scene.add(web);
  disc(6, 1.5, C.mint);

  /* --- firewall: slanted brick pane with one gap --- */
  const fw = new THREE.Group();
  fw.position.set(3.4, 0, 1.2);
  fw.rotation.y = -1.35;
  fw.rotation.z = 0.1;
  const paneMat = new THREE.MeshStandardMaterial({
    color: C.raise,
    transparent: true,
    opacity: 0.34,
    emissive: C.cyan,
    emissiveIntensity: 0.12,
    roughness: 0.4,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const paneBase = new THREE.Color(C.raise),
    gateColor = new THREE.Color(C.mint);
  const brickGeo = new THREE.BoxGeometry(0.56, 0.34, 0.12);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      if (r === 1 && c === 2) continue; // the allow-gap
      const b = new THREE.Mesh(brickGeo, paneMat);
      b.position.set((c - 1.5) * 0.64, 1.05 + (r - 1) * 0.42, 0);
      edges(b, C.cyan, 0.3);
      fw.add(b);
    }
  scene.add(fw);
  disc(3.4, 1.2, C.amber, 2.6);

  /* --- public records cylinder --- */
  const rec = new THREE.Group();
  rec.position.set(0.5, 4.6, -4.5);
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 1.1, 24),
    new THREE.MeshStandardMaterial({
      color: C.panel,
      roughness: 0.5,
      metalness: 0.3,
      emissive: C.violet,
      emissiveIntensity: 0.25,
    }),
  );
  edges(cyl, C.violet, 0.5);
  rec.add(cyl);
  scene.add(rec);
  disc(0.5, -4.5, C.violet);

  /* --- ghost internal server (what we don't see) --- */
  const ghost = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.9, 1),
    new THREE.MeshBasicMaterial({
      color: C.raise,
      transparent: true,
      opacity: 0.06,
    }),
  );
  ghost.position.set(8.6, 1, -1.8);
  const ge = new THREE.LineSegments(
    new THREE.EdgesGeometry(ghost.geometry),
    new THREE.LineDashedMaterial({
      color: 0x6b87a6,
      transparent: true,
      opacity: 0.35,
      dashSize: 0.12,
      gapSize: 0.1,
    }),
  );
  ge.computeLineDistances();
  ghost.add(ge);
  scene.add(ghost);

  /* --- dust fields (counter-rotating) --- */
  const dust = [];
  [
    [C.blue, 0.06, 320, 0.5],
    [C.cyan, 0.045, 220, 0.4],
  ].forEach(([col, size, n, op], i) => {
    const pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      pos[k * 3] = (Math.random() - 0.5) * 34;
      pos[k * 3 + 1] = Math.random() * 12;
      pos[k * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: col,
        size,
        transparent: true,
        opacity: op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    p.userData = { n, dir: i ? -1 : 1 };
    scene.add(p);
    dust.push(p);
  });

  /* --- preallocate event visuals --- */
  const sprite = (color, scale) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    s.scale.setScalar(scale);
    s.visible = false;
    scene.add(s);
    return s;
  };
  const visuals = events.map((ev) => {
    if (ev.k === "packet") {
      const pts = route(ev);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 14, 14),
        new THREE.MeshBasicMaterial({ color: ev.color }),
      );
      mesh.visible = false;
      scene.add(mesh);
      const glow = sprite(ev.color, 0.9);
      const N = 14,
        arr = new Float32Array(N * 3);
      const tg = new THREE.BufferGeometry();
      tg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const trail = new THREE.Line(
        tg,
        new THREE.LineBasicMaterial({
          color: ev.color,
          transparent: true,
          opacity: 0.55,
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
      return { ev, pts, mesh, glow, trail, arr, N, lbl };
    }
    if (ev.k === "ripple") {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.2, 0.27, 48),
        new THREE.MeshBasicMaterial({
          color: ev.color,
          transparent: true,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ring.position.set(...A.fw);
      ring.rotation.y = -1.35;
      ring.visible = false;
      scene.add(ring);
      return { ev, ring };
    }
    if (ev.k === "pulse") return { ev, glow: sprite(ev.color, 2) };
    return { ev }; // gate → pane flash
  });

  /* node labels (HTML, projected) */
  const nodeLbls = NODE_LABELS.map((n) => {
    const el = document.createElement("span");
    el.className = "n-label";
    el.textContent = n.t;
    el.style.borderLeftColor = hex(n.c);
    labelsEl.appendChild(el);
    return { el, v: new THREE.Vector3(...n.p) };
  });

  /* state */
  let labelsOn = true,
    trailsOn = true,
    driftOn = !reduced,
    trailN = 14,
    W = 1,
    H = 1;
  const proj = new THREE.Vector3();
  function project(v, el, dy = 0) {
    proj.copy(v).project(camera);
    if (proj.z > 1) {
      el.style.display = "none";
      return;
    }
    el.style.display = "";
    el.style.transform = `translate(-50%,-100%) translate(${(proj.x * 0.5 + 0.5) * W}px,${(-proj.y * 0.5 + 0.5) * H + dy}px)`;
  }

  function resize() {
    W = mount.clientWidth;
    H = mount.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    /* auto-fit distance on narrow viewports */
    const fit = camera.aspect < 0.9 ? 1.45 : camera.aspect < 1.3 ? 1.15 : 1;
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, 15.5 * fit);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  const tmp = new THREE.Vector3();
  function render(T, time) {
    /* decoration */
    rec.position.y = 4.6 + (reduced ? 0 : Math.sin(time * 0.8) * 0.12);
    paneMat.opacity = 0.34 + (reduced ? 0 : Math.sin(time * 1.7) * 0.06);
    paneMat.color.copy(paneBase);
    if (!reduced)
      dust.forEach((p) => {
        p.rotation.y += p.userData.dir * 0.0004;
      });
    leds.forEach((l) => {
      l.material.emissiveIntensity = 0.6 + Math.sin(time * 3) * 0.25;
    });

    for (const v of visuals) {
      const ev = v.ev;
      if (ev.k === "packet") {
        const on = T >= ev.t0 && T <= ev.t1;
        v.mesh.visible = v.glow.visible = on;
        v.trail.visible = on && trailsOn;
        v.lbl.style.display = "none";
        if (!on) continue;
        const u = smooth(clamp01((T - ev.t0) / (ev.t1 - ev.t0)));
        const p = bez(v.pts, u);
        v.mesh.position.set(...p);
        v.glow.position.set(...p);
        for (let k = 0; k < v.N; k++) {
          const q = bez(v.pts, Math.max(0, u - k * 0.035));
          v.arr[k * 3] = q[0];
          v.arr[k * 3 + 1] = q[1];
          v.arr[k * 3 + 2] = q[2];
        }
        v.trail.geometry.setDrawRange(0, trailN);
        v.trail.geometry.attributes.position.needsUpdate = true;
        if (labelsOn) {
          tmp.set(...p);
          project(tmp, v.lbl, -10);
        }
      } else if (ev.k === "ripple") {
        const p = (T - ev.t0) / 0.9;
        v.ring.visible = p >= 0 && p <= 1;
        if (v.ring.visible) {
          v.ring.scale.setScalar(1 + 4 * p);
          v.ring.material.opacity = 0.85 * (1 - p);
        }
      } else if (ev.k === "pulse") {
        const p = (T - ev.t0) / 1.1;
        v.glow.visible = p >= 0 && p <= 1;
        if (v.glow.visible) {
          v.glow.position.set(A[ev.at][0], A[ev.at][1] + 0.6, A[ev.at][2]);
          v.glow.scale.setScalar(2 + 2.4 * p);
          v.glow.material.opacity = 0.55 * (1 - p);
        }
      } else if (ev.k === "gate") {
        const d = Math.abs(T - ev.t0);
        if (d < 0.4) {
          const k = 1 - d / 0.4;
          paneMat.color.copy(paneBase).lerp(gateColor, k);
          paneMat.opacity += 0.25 * k;
        }
      }
    }
    /* server LEDs flare while a reply is in flight */
    const reply = events.find(
      (e) => e.k === "packet" && e.from === "web" && T >= e.t0 && T <= e.t1,
    );
    if (reply)
      leds.forEach((l) => {
        l.material.emissiveIntensity = 2;
      });

    controls.autoRotate =
      driftOn && !interacting && performance.now() - idleAt > 4000;
    controls.update();
    if (labelsOn) nodeLbls.forEach((n) => project(n.v, n.el));
    renderer.render(scene, camera);
  }

  /* single rAF loop; cb(dt) advances the timeline and returns T */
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
    setQuality: (q) => {
      const eco = q === "eco";
      renderer.setPixelRatio(eco ? 1 : Math.min(devicePixelRatio, 2));
      trailN = eco ? 6 : 14;
      dust.forEach((p) =>
        p.geometry.setDrawRange(0, eco ? p.userData.n / 2 : p.userData.n),
      );
      resize();
    },
    resetCamera: () => {
      camera.position.copy(CAM0);
      controls.target.copy(TGT0);
      controls.update();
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

/* ================= 2D fallback (same timeline, same controls) ================= */
function build2D(mount, labelsEl, events, reduced) {
  labelsEl.style.display = "none";
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 1000 560");
  svg.classList.add("fallback");
  const P = {
    pent: [140, 330],
    web: [820, 300],
    fw: [600, 300],
    rec: [430, 110],
    ghost: [930, 380],
  };
  const el = (tag, attrs, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  };

  el("defs", {}).innerHTML =
    `<filter id="fg"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  for (let i = 0; i < 9; i++)
    el("line", {
      x1: 0,
      y1: 60 + i * 56,
      x2: 1000,
      y2: 60 + i * 56,
      stroke: "#10263E",
      "stroke-width": 1,
    });
  const node = (x, y, w, h, label, color) => {
    el("rect", {
      x: x - w / 2,
      y: y - h / 2,
      width: w,
      height: h,
      rx: 10,
      fill: "#0C1E2E",
      stroke: hex(color),
      "stroke-opacity": 0.6,
      "stroke-width": 1.5,
    });
    const t = el("text", {
      x,
      y: y - h / 2 - 12,
      fill: "#8FA9C4",
      "font-size": 13,
      "text-anchor": "middle",
      "font-family": "JetBrains Mono, monospace",
    });
    t.textContent = label;
  };
  node(...P.pent, 110, 70, "PENTESTER", C.cyan);
  node(...P.web, 90, 120, "ACME WEB", C.mint);
  node(...P.rec, 120, 64, "PUBLIC RECORDS", C.violet);
  el("rect", {
    x: P.ghost[0] - 40,
    y: P.ghost[1] - 50,
    width: 80,
    height: 100,
    rx: 8,
    fill: "none",
    stroke: "#6B87A6",
    "stroke-dasharray": "5 5",
    "stroke-opacity": 0.5,
  });
  const fwRect = el("rect", {
    x: P.fw[0] - 14,
    y: P.fw[1] - 80,
    width: 28,
    height: 160,
    rx: 6,
    fill: "#123049",
    stroke: hex(C.amber),
    "stroke-opacity": 0.7,
    transform: `rotate(8 ${P.fw[0]} ${P.fw[1]})`,
  });
  const fwt = el("text", {
    x: P.fw[0],
    y: P.fw[1] - 96,
    fill: "#8FA9C4",
    "font-size": 13,
    "text-anchor": "middle",
    "font-family": "JetBrains Mono, monospace",
  });
  fwt.textContent = "FIREWALL";

  const visuals = events.map((ev) => {
    if (ev.k === "packet") {
      const a = P[ev.from],
        b = P[ev.to];
      const lift = ev.to === "rec" || ev.from === "rec" ? 120 : 90;
      const d = `M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - lift} ${b[0]} ${b[1]}`;
      const path = el("path", {
        d,
        fill: "none",
        stroke: hex(ev.color),
        "stroke-opacity": 0.14,
        "stroke-width": 1.5,
      });
      const len = path.getTotalLength();
      const ghosts = Array.from({ length: 5 }, (_, k) =>
        el("circle", {
          r: 5 - k * 0.7,
          fill: hex(ev.color),
          opacity: 0,
          filter: "url(#fg)",
        }),
      );
      const dot = el("circle", {
        r: 7,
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
          cx: P[ev.at][0],
          cy: P[ev.at][1],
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
    trailN = 5;
  function render(T) {
    fwRect.setAttribute("stroke", hex(C.amber));
    for (const v of visuals) {
      const ev = v.ev;
      if (ev.k === "packet") {
        const on = T >= ev.t0 && T <= ev.t1;
        v.dot.setAttribute("opacity", on ? 1 : 0);
        v.lbl.setAttribute("opacity", on && labelsOn ? 1 : 0);
        v.ghosts.forEach((g) => g.setAttribute("opacity", 0));
        if (!on) continue;
        const u = smooth(clamp01((T - ev.t0) / (ev.t1 - ev.t0)));
        const p = v.path.getPointAtLength(u * v.len);
        v.dot.setAttribute("cx", p.x);
        v.dot.setAttribute("cy", p.y);
        v.lbl.setAttribute("x", p.x);
        v.lbl.setAttribute("y", p.y - 16);
        if (trailsOn)
          v.ghosts.forEach((g, k) => {
            if (k >= trailN) return;
            const q = v.path.getPointAtLength(
              Math.max(0, u - k * 0.04) * v.len,
            );
            g.setAttribute("cx", q.x);
            g.setAttribute("cy", q.y);
            g.setAttribute("opacity", on ? 0.5 - k * 0.09 : 0);
          });
      } else if (ev.k === "ripple") {
        const p = (T - ev.t0) / 0.9,
          on = p >= 0 && p <= 1;
        v.ring.setAttribute("opacity", on ? 0.85 * (1 - p) : 0);
        if (on) v.ring.setAttribute("r", 8 + 50 * p);
      } else if (ev.k === "pulse") {
        const p = (T - ev.t0) / 1.1,
          on = p >= 0 && p <= 1;
        v.ring.setAttribute("opacity", on ? 0.6 * (1 - p) : 0);
        if (on) v.ring.setAttribute("r", 20 + 30 * p);
      } else if (ev.k === "gate" && Math.abs(T - ev.t0) < 0.4) {
        fwRect.setAttribute("stroke", hex(C.mint));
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
    },
    setTrails: (b) => {
      trailsOn = b;
    },
    setDrift: () => {},
    setQuality: (q) => {
      trailN = q === "eco" ? 2 : 5;
    },
    resetCamera: () => {},
    dispose: () => {
      cancelAnimationFrame(raf);
      svg.remove();
    },
  };
}
