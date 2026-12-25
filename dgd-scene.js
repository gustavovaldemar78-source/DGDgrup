import * as THREE from "./vendor/three.module.min.js";
import { DGD_GEOMETRY } from "./dgd-geometry.js";

/**
 * Exponential framerate-independent damping (identical feel at 60/120/144Hz).
 */
function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Procedural brushed/anodized metal texture for CNC-machined plates.
 */
function createBrushedTexture(seedOffset = 0) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#848484";
  ctx.fillRect(0, 0, size, size);

  let s = 1337 + seedOffset * 97;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < 720; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const w = 38 + rand() * 160;
    const tone = Math.floor(108 + rand() * 62);
    ctx.strokeStyle = `rgba(${tone},${tone},${tone},0.22)`;
    ctx.lineWidth = 0.55 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y);
    ctx.stroke();
  }

  for (let i = 0; i < 1100; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = rand() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},0.032)`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.75, 1.75);
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-contrast architectural studio softbox environment baked via PMREMGenerator.
 * Gives dark anodized graphite real crisp bevel highlights and cobalt deep saturation.
 */
function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0f141c);

  const addPanel = (color, intensity, w, h, pos, rot = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
  };

  // Overhead narrow precision softbox (sharp specular ribbon along chamfers)
  addPanel(0xfafcff, 4.2, 18, 3.8, [0, 9.5, 2.2], [Math.PI / 2, 0, 0]);
  // Strong front-left architectural key
  addPanel(0xffffff, 3.6, 6.2, 11, [-9.5, 3.8, 7.2], [0, Math.PI / 3.1, 0]);
  // Cool sky fill right
  addPanel(0x9bc4ff, 2.2, 8.5, 10, [10.5, 1.6, 6.2], [0, -Math.PI / 2.9, 0]);
  // Cobalt rim behind for silhouette separation
  addPanel(0x2876eb, 3.0, 15, 5.5, [0, -0.8, -9.2], [0, 0, 0]);
  // Subtle mineral floor bounce
  addPanel(0xd7e0ed, 1.35, 24, 24, [0, -8.5, 0], [-Math.PI / 2, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();
  return rt.texture;
}

/**
 * Grounded studio contact shadow beneath the sculpture.
 */
function createContactShadow() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(256, 128, 10, 256, 128, 224);
  grad.addColorStop(0, "rgba(17, 21, 27, 0.34)");
  grad.addColorStop(0.45, "rgba(17, 21, 27, 0.14)");
  grad.addColorStop(0.75, "rgba(17, 21, 27, 0.04)");
  grad.addColorStop(1, "rgba(17, 21, 27, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function mountDgdScene(container, fallbackEl, interactionArea = container) {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch {
    if (fallbackEl) fallbackEl.hidden = false;
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = buildStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 60);
  camera.position.set(0, 0.32, 9.8);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(-4.5, 7, 7.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x5598ff, 1.1);
  rimLight.position.set(5.5, -2, -5.5);
  scene.add(rimLight);

  const hemi = new THREE.HemisphereLight(0xf6f8fc, 0x1b2230, 0.55);
  scene.add(hemi);

  const brushedGraphite = createBrushedTexture(1);
  const brushedCobalt = createBrushedTexture(2);

  // Per-piece cloned materials so X-ray opacity crossfade never mutates unintended objects
  const makeGraphiteMat = () =>
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#272b34"),
      metalness: 0.78,
      roughness: 0.28,
      roughnessMap: brushedGraphite,
      bumpMap: brushedGraphite,
      bumpScale: 0.011,
      clearcoat: 0.36,
      clearcoatRoughness: 0.26,
      transparent: true,
      opacity: 1
    });

  const makeCobaltMat = () =>
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1557b0"),
      metalness: 0.64,
      roughness: 0.22,
      roughnessMap: brushedCobalt,
      bumpMap: brushedCobalt,
      bumpScale: 0.009,
      clearcoat: 0.68,
      clearcoatRoughness: 0.16,
      transparent: true,
      opacity: 1
    });

  const root = new THREE.Group();
  root.rotation.set(0.12, -0.24, 0);
  scene.add(root);

  const explodeVectors = {
    d_left: new THREE.Vector3(-1.05, 0.09, -0.58),
    g_top: new THREE.Vector3(-0.2, 0.68, 0.92),
    g_bottom: new THREE.Vector3(0.2, -0.56, 0.7),
    d_right: new THREE.Vector3(1.05, -0.07, -0.48)
  };

  const pieces = [];
  const edgeMatList = [];

  for (const spec of DGD_GEOMETRY.pieces) {
    const shape = new THREE.Shape();
    spec.outer.forEach(([x, y], idx) => {
      if (idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();

    const extrudeDepth = spec.material === "cobalt" ? 0.58 : 0.48;
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness: 0.058,
      bevelSize: 0.042,
      bevelSegments: 4,
      curveSegments: 6
    });
    geom.translate(0, 0, -extrudeDepth * 0.5);

    const solidMat = spec.material === "cobalt" ? makeCobaltMat() : makeGraphiteMat();
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.material === "cobalt" ? "#1557b0" : "#24272e"),
      wireframe: true,
      transparent: true,
      opacity: 0
    });

    // Crisp architectural chamfer contour visible subtly in solid mode & strongly in x-ray
    const edgeGeo = new THREE.EdgesGeometry(geom, 24);
    const edgeMat = new THREE.LineBasicMaterial({
      color: spec.material === "cobalt" ? 0x6ca6ff : 0xffffff,
      transparent: true,
      opacity: spec.material === "cobalt" ? 0.16 : 0.08
    });
    edgeMatList.push({ edgeMat, base: edgeMat.opacity });

    const mesh = new THREE.Mesh(geom, solidMat);
    const wireOverlay = new THREE.Mesh(geom, wireMat);
    wireOverlay.scale.setScalar(1.003);
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);

    const group = new THREE.Group();
    group.add(mesh);
    group.add(edgeLines);
    group.add(wireOverlay);

    const basePos = new THREE.Vector3(0, 0.12, spec.zOffset * 1.18);
    group.position.copy(basePos);
    root.add(group);

    pieces.push({
      id: spec.id,
      group,
      mesh,
      wireOverlay,
      solidMat,
      wireMat,
      basePos,
      explodeVec: explodeVectors[spec.id] || new THREE.Vector3()
    });
  }

  // Soft studio contact shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadow(),
    transparent: true,
    depthWrite: false,
    opacity: 0.88
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 3.3), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -1.94, 0.1);
  scene.add(shadowPlane);

  let requestRender = () => {};
  const resize = () => {
    const rect = container.getBoundingClientRect();
    const w = Math.max(rect.width, 280);
    const h = Math.max(rect.height, 240);
    camera.aspect = w / h;
    camera.position.z = camera.aspect < 1.05 ? 14.4 : camera.aspect < 1.35 ? 12 : 10.8;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();
  const ro = new ResizeObserver(() => {
    resize();
    requestRender();
  });
  ro.observe(container);

  // Interaction & animation state
  let targetRotX = 0.12;
  let targetRotY = -0.24;
  let curRotX = targetRotX;
  let curRotY = targetRotY;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;

  let manualExplode = 0;
  let curExplode = 0;

  let targetXray = 0;
  let curXray = 0;

  let isVisible = true;
  let rafId = null;

  const renderOnce = () => renderer.render(scene, camera);

  const applyExplode = (amount) => {
    const separation = amount * (prefersReduced ? 0.68 : 1);
    for (const p of pieces) {
      p.group.position.copy(p.basePos).addScaledVector(p.explodeVec, separation);
      p.group.rotation.y = separation * (p.id === "d_left" ? -0.15 : p.id === "d_right" ? 0.15 : 0);
      p.group.rotation.z = separation * (p.id === "g_top" ? 0.08 : p.id === "g_bottom" ? -0.06 : 0);
    }
    shadowMat.opacity = 0.88 - separation * 0.36;
    shadowPlane.scale.setScalar(1 + separation * 0.18);
  };

  const applyXray = (mix) => {
    for (const p of pieces) {
      p.solidMat.opacity = 1 - mix * 0.88;
      p.solidMat.depthWrite = mix < 0.55;
      p.wireMat.opacity = mix * 0.78;
      p.wireOverlay.visible = mix > 0.01;
    }
    for (const item of edgeMatList) {
      item.edgeMat.opacity = item.base + mix * 0.35;
    }
  };

  let lastFrameTime = 0;
  const tick = (timestamp) => {
    rafId = null;
    if (!isVisible) return;

    const dt = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.05) : 1 / 60;
    lastFrameTime = timestamp;

    curExplode = damp(curExplode, manualExplode, prefersReduced ? 2 : 2.6, dt);
    curXray = damp(curXray, targetXray, prefersReduced ? 6 : 8.5, dt);

    const rotationTargetX = targetRotX + dragOffsetX;
    const rotationTargetY = targetRotY + dragOffsetY;
    curRotX = damp(curRotX, rotationTargetX, prefersReduced ? 3 : 4.6, dt);
    curRotY = damp(curRotY, rotationTargetY, prefersReduced ? 3 : 4.6, dt);

    root.rotation.x = curRotX;
    root.rotation.y = curRotY;
    applyExplode(curExplode);
    applyXray(curXray);
    renderOnce();

    const settling =
      Math.abs(rotationTargetX - curRotX) > 0.001 ||
      Math.abs(rotationTargetY - curRotY) > 0.001 ||
      Math.abs(manualExplode - curExplode) > 0.001 ||
      Math.abs(targetXray - curXray) > 0.001;
    if (settling) requestRender();
  };

  requestRender = () => {
    if (!isVisible) return;
    if (rafId !== null) return;
    rafId = requestAnimationFrame(tick);
  };

  applyExplode(0);
  applyXray(0);
  renderOnce();

  const el = renderer.domElement;
  el.style.cursor = "grab";

  el.addEventListener("pointerdown", (e) => {
    isDragging = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    el.style.cursor = "grabbing";
    el.setPointerCapture(e.pointerId);
  });

  el.addEventListener("pointermove", (e) => {
    if (isDragging) {
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      dragOffsetY += dx * 0.0085;
      dragOffsetX = Math.max(-0.62, Math.min(0.62, dragOffsetX + dy * 0.0065));
      requestRender();
    }
  });

  interactionArea.addEventListener("pointermove", (e) => {
    if (isDragging || e.pointerType === "touch") return;
    const rect = interactionArea.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const cursorInfluence = prefersReduced ? 0.32 : 1;
    targetRotY = -0.24 + nx * 0.48 * cursorInfluence;
    targetRotX = 0.12 + ny * 0.3 * cursorInfluence;
    requestRender();
  });

  const endDrag = () => {
    isDragging = false;
    el.style.cursor = "grab";
  };
  el.addEventListener("pointerup", endDrag);
  el.addEventListener("pointercancel", endDrag);
  interactionArea.addEventListener("pointerleave", () => {
    if (!isDragging) {
      targetRotX = 0.12;
      targetRotY = -0.24;
      requestRender();
    }
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible) requestRender();
      },
      { threshold: 0.02 }
    );
    io.observe(container);
  }

  return {
    setExploded(flag) {
      manualExplode = flag ? 1 : 0;
      requestRender();
    },
    setXray(flag) {
      targetXray = flag ? 1 : 0;
      requestRender();
    },
    reset() {
      dragOffsetX = 0;
      dragOffsetY = 0;
      targetRotX = 0.12;
      targetRotY = -0.24;
      manualExplode = 0;
      targetXray = 0;
      requestRender();
    },
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    }
  };
}
