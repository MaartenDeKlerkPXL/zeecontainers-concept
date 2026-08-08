/* ================================================================
   BCT — 3D container configurator
   Scene units are METERS (1 unit = 1 m), model sits on y = 0.

   NOTE ON THE .glb
   ----------------
   There is no container_base.glb yet, so the container is built
   procedurally (real corrugation, corner castings, doors). All the
   option logic below is model-agnostic. When the .glb arrives, see
   SWAP-POINT at the bottom of this file: replace buildContainer()
   with the loader and everything else keeps working.
   ================================================================ */
(() => {
  'use strict';

  /* ---------------- state ---------------- */
  const BASE = { len: 6.06, wid: 2.44, hei: 2.59 };  // 20ft ISO
  const HC_EXTRA = 0.30;

  const state = {
    len: BASE.len,
    wid: BASE.wid,
    type: 'standaard',   // standaard | isolatie | reefer | opentop
    staat: 'nieuw',      // nieuw | tweede
    hc: false,
    custom: false,
    vent: false,
  };

  const height = () => BASE.hei + (state.hc ? HC_EXTRA : 0);

  /* read URL params so the cards on the homepage can deep-link in */
  const q = new URLSearchParams(location.search);
  if (q.get('type')) state.type = q.get('type');
  if (q.get('len')) state.len = parseFloat(q.get('len'));
  if (q.get('hc') === '1') state.hc = true;
  if (q.get('custom') === '1') state.custom = true;

  /* ---------------- three.js setup ---------------- */
  const canvas = document.getElementById('cfg-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  scene.add(new THREE.AmbientLight(0xffffff, 0.42));
  scene.add(new THREE.HemisphereLight(0xdfe6ee, 0x9aa2aa, 0.55));

  const sun = new THREE.DirectionalLight(0xfff4e8, 1.05);
  sun.position.set(7, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 40;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xcfe0f5, 0.3);
  fill.position.set(-6, 4, -7);
  scene.add(fill);

  /* ground that only receives the shadow */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const root = new THREE.Group();
  scene.add(root);

  /* ---------------- materials ---------------- */
  function palette() {
    const second = state.staat === 'tweede';
    switch (state.type) {
      case 'isolatie':
        return { color: second ? 0xDCD8CE : 0xF1EFE9, rough: second ? 0.78 : 0.5,  metal: 0.1 };
      case 'reefer':
        return { color: second ? 0xE2E2E0 : 0xF7F7F7, rough: second ? 0.72 : 0.42, metal: 0.16 };
      default:
        return { color: second ? 0x8E4526 : 0xB4441E, rough: second ? 0.95 : 0.72, metal: 0.42 };
    }
  }

  let matShell, matFrame, matDoor, matDark, matAccent, matFloor, matCast;
  function buildMaterials() {
    const p = palette();
    matShell  = new THREE.MeshStandardMaterial({ color: p.color, roughness: p.rough, metalness: p.metal });
    matDoor   = new THREE.MeshStandardMaterial({ color: p.color, roughness: p.rough, metalness: p.metal });
    matFrame  = new THREE.MeshStandardMaterial({ color: 0x4A525B, roughness: 0.55, metalness: 0.78 });
    matCast   = new THREE.MeshStandardMaterial({ color: 0x3B434B, roughness: 0.48, metalness: 0.85 });
    matDark   = new THREE.MeshStandardMaterial({ color: 0x2A3037, roughness: 0.8, metalness: 0.4 });
    matAccent = new THREE.MeshStandardMaterial({ color: 0xEDEDEA, roughness: 0.35, metalness: 0.25 });
    matFloor  = new THREE.MeshStandardMaterial({ color: 0x8A6B4A, roughness: 0.95, metalness: 0.05 });
  }

  /* ================================================================
     Corrugated panel geometry
     Vertical ribs like a real container wall.
     Result: X = length, Y = 0..height, Z = rib depth
     ================================================================ */
  function corrugatedGeo(length, panelHeight, pitch = 0.28, depth = 0.045, thick = 0.022) {
    const n = Math.max(4, Math.round(length / pitch));
    const step = length / n;
    const yAt = (i) => (i % 2 === 0 ? 0 : depth);

    /* Build the outer profile once, then mirror the SAME point list
       offset by -thick for the return path. Using an identical path on
       both sides keeps the sheet a constant thickness and guarantees
       the polygon never self-intersects. */
    const outer = [[-length / 2, yAt(0)]];
    for (let i = 1; i <= n; i++) {
      const x = -length / 2 + step * i;
      outer.push([x - step * 0.5, yAt(i - 1)]);
      outer.push([x, yAt(i)]);
    }

    const shape = new THREE.Shape();
    shape.moveTo(outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) shape.lineTo(outer[i][0], outer[i][1]);
    for (let i = outer.length - 1; i >= 0; i--) shape.lineTo(outer[i][0], outer[i][1] - thick);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: panelHeight, bevelEnabled: false, curveSegments: 1 });
    /* rotateX(-90) maps the extrusion axis (+Z, 0..panelHeight) onto +Y,
       so the panel already sits at y = 0..panelHeight. Do NOT translate
       it up again — that was floating every wall one storey high. */
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  function flatGeo(length, panelHeight, thick = 0.05) {
    const geo = new THREE.BoxGeometry(length, panelHeight, thick);
    geo.translate(0, panelHeight / 2, 0);   // box is centred, so lift to 0..H
    return geo;
  }

  function addMesh(geo, mat, pos, rotY = 0) {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.y = rotY;
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    return m;
  }

  function box(w, h, d, mat, pos) {
    return addMesh(new THREE.BoxGeometry(w, h, d), mat, pos);
  }

  /* ================================================================
     Build the container
     ================================================================ */
  function disposeRoot() {
    root.traverse((o) => {
      if (o.isMesh) { o.geometry.dispose(); }
    });
    while (root.children.length) root.remove(root.children[0]);
  }

  function buildContainer() {
    disposeRoot();
    buildMaterials();

    const L = state.len, W = state.wid, H = height();
    const smooth = state.type === 'isolatie' || state.type === 'reefer';
    const wallGeoFn = smooth ? flatGeo : corrugatedGeo;

    const SILL = 0.14;                 // underframe height
    const wallH = H - SILL - 0.09;     // wall runs from sill up to the top rail

    /* --- underframe + floor --- */
    box(L, SILL, W, matFrame, [0, SILL / 2, 0]);
    box(L - 0.16, 0.04, W - 0.12, matFloor, [0, SILL + 0.02, 0]);

    /* --- side walls (ribs face outward on both sides) --- */
    addMesh(wallGeoFn(L, wallH), matShell, [0, SILL, -W / 2 + 0.03], Math.PI);
    addMesh(wallGeoFn(L, wallH), matShell, [0, SILL,  W / 2 - 0.03], 0);

    /* --- front (closed) end --- */
    addMesh(wallGeoFn(W - 0.1, wallH), matShell, [-L / 2 + 0.03, SILL, 0], -Math.PI / 2);

    /* --- roof --- */
    if (state.type !== 'opentop') {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(L - 0.02, 0.055, W - 0.02), matShell);
      roof.position.set(0, H - 0.055, 0);
      roof.castShadow = roof.receiveShadow = true;
      root.add(roof);
      /* shallow roof ribs running across the width */
      if (!smooth) {
        const ribs = Math.max(6, Math.round(L / 0.42));
        for (let i = 0; i < ribs; i++) {
          box(0.05, 0.03, W - 0.16, matShell,
            [-L / 2 + (L / ribs) * (i + 0.5), H - 0.012, 0]);
        }
      }
    } else {
      box(L, 0.075, 0.075, matFrame, [0, H - 0.04, -W / 2 + 0.045]);
      box(L, 0.075, 0.075, matFrame, [0, H - 0.04,  W / 2 - 0.045]);
      box(0.075, 0.075, W, matFrame, [-L / 2 + 0.045, H - 0.04, 0]);
      box(0.075, 0.075, W, matFrame, [ L / 2 - 0.045, H - 0.04, 0]);
    }

    /* --- rear end --------------------------------------------------
       Standard  -> two corrugated cargo doors with locking bars
       Custom    -> left completely open, so the customer immediately
                    reads "this is where your own design goes"
       ---------------------------------------------------------------- */
    if (state.custom) {
      /* just the frame around the opening — no door leaves, and no plate
         behind it either: you look straight through into the container. */
      box(0.08, wallH, 0.08, matFrame, [L / 2 - 0.04, SILL + wallH / 2, -W / 2 + 0.05]);
      box(0.08, wallH, 0.08, matFrame, [L / 2 - 0.04, SILL + wallH / 2,  W / 2 - 0.05]);
      box(0.08, 0.09, W - 0.06, matFrame, [L / 2 - 0.04, SILL + wallH, 0]);
      /* soft fill inside, otherwise the open end reads as a black hole */
      const inside = new THREE.PointLight(0xffffff, 0.55, L * 1.6, 1.6);
      inside.position.set(L * 0.1, SILL + wallH * 0.72, 0);
      root.add(inside);
    } else {
      const leaf = (W - 0.14) / 2;
      [-1, 1].forEach((s) => {
        addMesh(corrugatedGeo(leaf, wallH, 0.2, 0.03), matDoor,
          [L / 2 - 0.01, SILL, s * (leaf / 2 + 0.03)], -Math.PI / 2);
        [0.32, 0.72].forEach((f) => {
          const bar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.024, 0.024, wallH - 0.12, 10), matFrame);
          bar.position.set(L / 2 + 0.05, SILL + wallH / 2, s * leaf * f);
          bar.castShadow = true;
          root.add(bar);
          /* handle */
          box(0.05, 0.05, 0.19, matFrame, [L / 2 + 0.08, SILL + wallH * 0.5, s * leaf * f]);
        });
      });
      /* door header + sill plate */
      box(0.09, 0.1, W - 0.06, matFrame, [L / 2 - 0.02, SILL + wallH + 0.045, 0]);
      box(0.09, 0.09, W - 0.06, matFrame, [L / 2 - 0.02, SILL - 0.01, 0]);
    }

    /* --- corner castings --- */
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => [0, 1].forEach((sy) => {
      box(0.2, 0.14, 0.16, matCast, [
        sx * (L / 2 - 0.1),
        sy ? H - 0.075 : 0.075,
        sz * (W / 2 - 0.08),
      ]);
    })));

    /* --- top & bottom rails --- */
    [-1, 1].forEach((sz) => {
      box(L - 0.16, 0.085, 0.07, matFrame, [0, H - 0.05, sz * (W / 2 - 0.035)]);
      box(L - 0.16, 0.1, 0.08, matFrame, [0, SILL - 0.02, sz * (W / 2 - 0.04)]);
    });
    /* forklift pockets */
    if (L > 5) {
      [-1, 1].forEach((s) => {
        box(0.36, 0.1, W - 0.2, matDark, [s * L * 0.16, SILL / 2, 0]);
      });
    }

    /* --- reefer machine unit --- */
    if (state.type === 'reefer') {
      const mh = wallH - 0.28;
      box(0.44, mh, W - 0.2, matAccent, [-L / 2 - 0.21, SILL + mh / 2, 0]);
      box(0.05, mh - 0.4, W - 0.48, matDark, [-L / 2 - 0.44, SILL + 0.2 + (mh - 0.4) / 2, 0]);
      const fanR = Math.min(0.28, (W - 0.62) / 2);
      [-1, 1].forEach((s) => {
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(fanR, fanR, 0.05, 20), matDark);
        fan.rotation.z = Math.PI / 2;
        fan.position.set(-L / 2 - 0.45, SILL + mh * 0.62, s * (W / 4));
        root.add(fan);
      });
      box(0.2, 0.26, 0.34, matDark, [-L / 2 - 0.3, SILL + mh + 0.1, W / 2 - 0.3]);
    }

    /* --- ventilation grilles --- */
    if (state.vent) {
      [-1, 1].forEach((sz) => {
        [-0.3, 0.3].forEach((f) => {
          box(0.32, 0.15, 0.05, matDark, [L * f, H - 0.32, sz * (W / 2 + 0.005)]);
        });
      });
    }

    /* --- second-hand weathering --- */
    if (state.staat === 'tweede') {
      const patch = new THREE.MeshStandardMaterial({ color: 0x63381F, roughness: 1, metalness: 0.12 });
      [[-0.3, 0.33, 1], [0.16, 0.6, -1], [0.38, 0.22, 1], [-0.1, 0.75, -1]].forEach(([fx, fy, sz], i) => {
        box(0.45 + i * 0.16, 0.24 + i * 0.07, 0.015, patch,
          [L * fx, SILL + (H - SILL) * fy, sz * (W / 2 + 0.05)]);
      });
    }

    frameCamera();
  }

  /* ================================================================
     Camera framing + manual orbit (OrbitControls is not in r128 core)
     ================================================================ */
  const orbit = { az: -0.62, pol: 1.17, dist: 14, target: new THREE.Vector3(0, 1.2, 0) };

  function frameCamera() {
    const L = state.len, H = height();
    orbit.dist = Math.max(9, L * 1.5 + 3.4);
    orbit.target.set(0, H * 0.45, 0);
    applyCamera();
  }

  function applyCamera() {
    orbit.pol = Math.max(0.35, Math.min(1.48, orbit.pol));
    const { az, pol, dist, target } = orbit;
    camera.position.set(
      target.x + dist * Math.sin(pol) * Math.sin(az),
      target.y + dist * Math.cos(pol),
      target.z + dist * Math.sin(pol) * Math.cos(az)
    );
    camera.lookAt(target);
  }

  let dragging = false, lastX = 0, lastY = 0, spin = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; spin = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = (e.clientX - lastX) * 0.006;
    const dy = (e.clientY - lastY) * 0.005;
    lastX = e.clientX; lastY = e.clientY;
    orbit.az -= dx; orbit.pol -= dy; spin = -dx;
    applyCamera();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
    canvas.addEventListener(ev, () => { dragging = false; }));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    orbit.dist = Math.max(5, Math.min(46, orbit.dist + e.deltaY * 0.012));
    applyCamera();
  }, { passive: false });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop() {
    if (!dragging) {
      if (Math.abs(spin) > 0.00004) { orbit.az -= spin; spin *= 0.94; applyCamera(); }
      else if (!reduce) { orbit.az -= 0.0011; applyCamera(); }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  /* ================================================================
     Specs + indicative price
     ================================================================ */
  const nl = (n, d = 2) => n.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
  const $ = (id) => document.getElementById(id);

  function updateReadout() {
    const L = state.len, W = state.wid, H = height();
    const innerL = Math.max(0.2, L - 0.14);
    const innerW = Math.max(0.2, W - 0.1);
    const innerH = Math.max(0.2, H - 0.24);

    $('s-outer').textContent = `${nl(L)} × ${nl(W)} × ${nl(H)} m`;
    $('s-area').textContent  = `${nl(innerL * innerW, 1)} m²`;
    $('s-vol').textContent   = state.type === 'opentop'
      ? `${nl(innerL * innerW * innerH, 1)} m³ (open)`
      : `${nl(innerL * innerW * innerH, 1)} m³`;

    const surface = 2 * (L * H) + 2 * (W * H) + L * W;
    let kg = surface * 62 + L * W * 95;
    if (state.type === 'reefer') kg += 900;
    if (state.type === 'isolatie') kg += 380;
    if (state.type === 'opentop') kg -= 180;
    $('s-weight').textContent = `${Math.round(kg / 10) * 10} kg`;

    let price = 1150 + L * 230 + (W - 2.44) * 400;
    if (state.hc) price += 320;
    if (state.type === 'isolatie') price *= 1.55;
    if (state.type === 'reefer')   price *= 2.45;
    if (state.type === 'opentop')  price *= 1.18;
    if (state.staat === 'tweede')  price *= 0.62;
    if (state.custom) price += 780;
    if (state.vent)   price += 190;
    $('s-price').textContent = '€ ' + (Math.round(price / 50) * 50).toLocaleString('nl-NL');

    $('v-len').textContent = `${nl(L)} m`;
    $('v-wid').textContent = `${nl(W)} m`;
    $('v-type').textContent = { standaard: 'Standaard', isolatie: 'Geïsoleerd', reefer: 'Koelcontainer', opentop: 'Open Top' }[state.type];
    $('v-staat').textContent = state.staat === 'nieuw' ? 'Nieuw' : 'Tweedehands';
    $('v-preset').textContent = L < 9 ? '20 ft' : L < 13 ? '40 ft' : '45 ft';
  }

  /* ---------------- rebuild throttled to one frame ---------------- */
  let queued = false;
  function refresh(rebuild = true) {
    updateReadout();
    if (!rebuild || queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; buildContainer(); });
  }

  /* ================================================================
     Controls
     ================================================================ */
  function segGroup(id, key, after) {
    const grp = $(id);
    grp.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      [...grp.querySelectorAll('button')].forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      after(btn);
      refresh();
    });
    void key;
  }

  segGroup('preset', 'len', (btn) => {
    state.len = parseFloat(btn.dataset.len);
    $('len').value = state.len;
  });
  segGroup('type', 'type', (btn) => { state.type = btn.dataset.type; });
  segGroup('staat', 'staat', (btn) => { state.staat = btn.dataset.staat; });

  $('len').addEventListener('input', (e) => {
    state.len = parseFloat(e.target.value);
    syncPreset();
    refresh();
  });
  $('wid').addEventListener('input', (e) => {
    state.wid = parseFloat(e.target.value);
    refresh();
  });
  $('opt-hc').addEventListener('change', (e) => { state.hc = e.target.checked; refresh(); });
  $('opt-custom').addEventListener('change', (e) => {
    state.custom = e.target.checked;
    $('custom-note').hidden = !state.custom;
    refresh();
  });
  $('opt-vent').addEventListener('change', (e) => { state.vent = e.target.checked; refresh(); });

  function syncPreset() {
    const map = { 6.06: 0, 12.19: 1, 13.72: 2 };
    const btns = [...$('preset').querySelectorAll('button')];
    const idx = map[Number(state.len.toFixed(2))];
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
  }

  /* language control — visual only in this concept */
  document.querySelectorAll('.lang button').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.lang button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
    });
  });

  /* ---------------- reflect URL state into the UI ---------------- */
  function hydrate() {
    $('len').value = state.len;
    $('wid').value = state.wid;
    $('opt-hc').checked = state.hc;
    $('opt-custom').checked = state.custom;
    $('custom-note').hidden = !state.custom;
    syncPreset();
    [...$('type').querySelectorAll('button')].forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.type === state.type)));
  }

  /* ---------------- go ---------------- */
  hydrate();
  resize();
  buildContainer();
  updateReadout();
  loop();

  /* ================================================================
     SWAP-POINT — when container_base.glb exists
     ----------------------------------------------------------------
     1. Add the loader script (it is not part of three.min.js):
        <script src="https://unpkg.com/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
     2. Replace buildContainer() with the version below. It measures
        the model's own bounding box, normalises it to 1×1×1, then
        scales to the configured metres and drops it onto y = 0 —
        so the option logic above stays exactly as it is.

     let baseModel = null;
     new THREE.GLTFLoader().load('models/container_base.glb', (gltf) => {
       baseModel = gltf.scene;
       const bb = new THREE.Box3().setFromObject(baseModel);
       const size = bb.getSize(new THREE.Vector3());
       const centre = bb.getCenter(new THREE.Vector3());
       // normalise: centre on X/Z, base at y = 0, unit size
       baseModel.position.set(-centre.x, -bb.min.y, -centre.z);
       baseModel.userData.unitScale = new THREE.Vector3(
         1 / size.x, 1 / size.y, 1 / size.z
       );
       buildContainer();
     });

     function buildContainer() {
       if (!baseModel) return;
       disposeRoot();
       const clone = baseModel.clone(true);
       const u = baseModel.userData.unitScale;
       clone.scale.set(state.len * u.x, height() * u.y, state.wid * u.z);
       clone.traverse((o) => {
         if (!o.isMesh) return;
         o.castShadow = o.receiveShadow = true;
         if (/roof|dak/i.test(o.name)) o.visible = state.type !== 'opentop';
         if (/wall|shell|body/i.test(o.name)) o.material = matShell;
       });
       root.add(clone);
       frameCamera();
     }
     ================================================================ */
})();
