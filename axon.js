const THREE = window.THREE;
const canvas = document.getElementById("bg");
const videos = document.querySelectorAll(".card video");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!THREE || !canvas) {
  throw new Error("AXON could not initialize Three.js or its WebGL canvas.");
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
const cameraBase = new THREE.Vector3(-1.17, 0, 6);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1000);
camera.position.copy(cameraBase);
camera.lookAt(0, 0, 0);

const logoGroup = new THREE.Group();
logoGroup.position.set(0.343, 0.16, -1);
logoGroup.rotation.set(
  THREE.MathUtils.degToRad(-28.4),
  THREE.MathUtils.degToRad(390),
  THREE.MathUtils.degToRad(4.92)
);
logoGroup.scale.set(5, 5, 6);
scene.add(logoGroup);

function isInsidePolygon(x, y, vertices) {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i, i += 1) {
    const [xi, yi] = vertices[i];
    const [xj, yj] = vertices[j];
    const crosses = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function makeMatcapDataUri() {
  const matcapCanvas = document.createElement("canvas");
  matcapCanvas.width = 64;
  matcapCanvas.height = 64;
  const context = matcapCanvas.getContext("2d");
  if (!context) throw new Error("AXON could not create the particle matcap.");

  const gradient = context.createRadialGradient(21, 17, 2, 32, 32, 32);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.24, "#e5e5e5");
  gradient.addColorStop(0.62, "#858585");
  gradient.addColorStop(0.9, "#3b3b3b");
  gradient.addColorStop(1, "#171717");
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(32, 32, 31.5, 0, Math.PI * 2);
  context.fill();
  return matcapCanvas.toDataURL("image/png");
}

const resolution = 256;
const logoScale = 0.45;
const targetData = new Float32Array(resolution * resolution * 4);
const pointPositions = [];
const pointUvs = [];
const starVertices = [];

for (let i = 0; i < 16; i += 1) {
  const angle = -Math.PI / 2 + (i * Math.PI) / 8;
  const radius = i % 2 === 0 ? 0.68 : 0.31;
  starVertices.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
}

for (let y = 0; y < resolution; y += 1) {
  for (let x = 0; x < resolution; x += 1) {
    const u = (x + 0.5) / resolution;
    const v = (y + 0.5) / resolution;
    const nx = u * 2 - 1;
    const ny = v * 2 - 1;
    const radius = Math.hypot(nx, ny);
    const inStar = isInsidePolygon(nx, ny, starVertices);
    const onRing = Math.abs(radius - 0.86) < 0.015;
    const index = (y * resolution + x) * 4;
    const jitterX = (Math.random() - 0.5) * 0.003;
    const jitterY = (Math.random() - 0.5) * 0.003;

    targetData[index] = (nx + jitterX) * logoScale;
    targetData[index + 1] = (ny + jitterY) * logoScale;
    targetData[index + 2] = (Math.random() - 0.5) * 0.04 * logoScale;
    targetData[index + 3] = 1;

    if (inStar || onRing) {
      pointPositions.push(0, 0, 0);
      pointUvs.push(u, v);
    }
  }
}

const targetTexture = new THREE.DataTexture(
  targetData,
  resolution,
  resolution,
  THREE.RGBAFormat,
  THREE.FloatType
);
targetTexture.minFilter = THREE.NearestFilter;
targetTexture.magFilter = THREE.NearestFilter;
targetTexture.generateMipmaps = false;
targetTexture.flipY = false;
targetTexture.needsUpdate = true;

const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.Float32BufferAttribute(pointPositions, 3));
geometry.setAttribute("uv", new THREE.Float32BufferAttribute(pointUvs, 2));

const matcap = new THREE.TextureLoader().load(
  makeMatcapDataUri(),
  () => {
    if (motionPreference.matches) renderer.render(scene, camera);
  },
  undefined,
  (error) => console.error("AXON could not load its embedded particle matcap.", error)
);
matcap.colorSpace = THREE.SRGBColorSpace;

const canRunGpuFluid =
  renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float");
if (!canRunGpuFluid) {
  console.warn("AXON is using its shader-flow fallback because float GPU render targets are unavailable.");
}

const zeroFlowTexture = new THREE.DataTexture(
  new Uint8Array([0, 0, 0, 255]),
  1,
  1,
  THREE.RGBAFormat,
  THREE.UnsignedByteType
);
zeroFlowTexture.minFilter = THREE.NearestFilter;
zeroFlowTexture.magFilter = THREE.NearestFilter;
zeroFlowTexture.needsUpdate = true;

const flowTargets = canRunGpuFluid
  ? [0, 1].map(
      () =>
        new THREE.WebGLRenderTarget(resolution, resolution, {
          format: THREE.RGBAFormat,
          type: THREE.FloatType,
          minFilter: THREE.NearestFilter,
          magFilter: THREE.NearestFilter,
          wrapS: THREE.ClampToEdgeWrapping,
          wrapT: THREE.ClampToEdgeWrapping,
          depthBuffer: false,
          stencilBuffer: false
        })
    )
  : [];

if (canRunGpuFluid) {
  for (const target of flowTargets) {
    target.texture.generateMipmaps = false;
    renderer.setRenderTarget(target);
    renderer.clear(true, true, true);
  }
  renderer.setRenderTarget(null);
}

const pointer = {
  position: new THREE.Vector2(0, 0),
  velocity: new THREE.Vector2(0, 0),
  active: 0,
  lastMoveTime: 0
};
const gazeTarget = cameraBase.clone();
let flowReadIndex = 0;

const particleMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTarget: { value: targetTexture },
    uFlow: { value: canRunGpuFluid ? flowTargets[flowReadIndex].texture : zeroFlowTexture },
    uMatcap: { value: matcap },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uTime: { value: 0 },
    uFluidEnabled: { value: canRunGpuFluid && !motionPreference.matches ? 1 : 0 },
    uPointer: { value: pointer.position },
    uPointerVelocity: { value: pointer.velocity },
    uPointerActive: { value: pointer.active }
  },
  vertexShader: `
    precision highp float;
    uniform sampler2D uTarget;
    uniform sampler2D uFlow;
    uniform float uPixelRatio;
    uniform float uTime;
    uniform float uFluidEnabled;
    uniform vec2 uPointer;
    uniform vec2 uPointerVelocity;
    uniform float uPointerActive;
    varying float vAlpha;
    varying float vFlow;

    void main() {
      vec4 target = texture2D(uTarget, uv);
      vec2 flow = texture2D(uFlow, uv).xy;
      vec2 offset = target.xy - uPointer;
      float influence = exp(-dot(offset, offset) * 8.0) * uPointerActive;
      vec2 tangent = normalize(vec2(-offset.y, offset.x) + vec2(0.00001));
      vec2 directFlow = (tangent * 0.55 + uPointerVelocity * 0.06) * influence;
      flow = mix(directFlow, flow, uFluidEnabled);

      vec3 localPosition = target.xyz;
      localPosition.xy += flow * 0.2;
      localPosition.z += length(flow) * 0.04 + sin(uTime + uv.x * 9.0 + uv.y * 7.0) * 0.0015;

      vec4 modelPosition = modelViewMatrix * vec4(localPosition, 1.0);
      gl_Position = projectionMatrix * modelPosition;
      gl_PointSize = (1.45 + min(length(flow) * 2.0, 1.1)) * uPixelRatio;
      vAlpha = target.a;
      vFlow = length(flow);
    }
  `,
  fragmentShader: `
    precision highp float;
    uniform sampler2D uMatcap;
    varying float vAlpha;
    varying float vFlow;

    void main() {
      vec4 sphere = texture2D(uMatcap, gl_PointCoord);
      float flowMix = smoothstep(0.015, 0.18, vFlow);
      vec3 baseColor = vec3(0.86, 0.86, 0.86);
      vec3 accentColor = vec3(0.667, 0.533, 1.0);
      vec3 color = mix(baseColor, accentColor, flowMix * 0.7);
      float alpha = sphere.a * vAlpha * (0.72 + flowMix * 0.28);
      gl_FragColor = vec4(color * sphere.rgb, alpha);
    }
  `,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});

const particles = new THREE.Points(geometry, particleMaterial);
particles.frustumCulled = false;
logoGroup.add(particles);

let fluidMaterial = null;
let fluidScene = null;
let fluidCamera = null;
if (canRunGpuFluid) {
  fluidMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uPrevious: { value: flowTargets[flowReadIndex].texture },
      uTarget: { value: targetTexture },
      uResolution: { value: resolution },
      uDelta: { value: 1 / 60 },
      uTime: { value: 0 },
      uPointer: { value: pointer.position },
      uPointerVelocity: { value: pointer.velocity },
      uPointerActive: { value: pointer.active }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D uPrevious;
      uniform sampler2D uTarget;
      uniform float uResolution;
      uniform float uDelta;
      uniform float uTime;
      uniform vec2 uPointer;
      uniform vec2 uPointerVelocity;
      uniform float uPointerActive;
      varying vec2 vUv;

      void main() {
        vec2 texel = vec2(1.0 / uResolution);
        vec2 previous = texture2D(uPrevious, vUv).xy;
        vec2 backUv = clamp(vUv - previous * uDelta * 0.18, texel, vec2(1.0) - texel);
        vec2 advected = texture2D(uPrevious, backUv).xy;
        vec2 neighbors =
          texture2D(uPrevious, vUv + vec2(texel.x, 0.0)).xy +
          texture2D(uPrevious, vUv - vec2(texel.x, 0.0)).xy +
          texture2D(uPrevious, vUv + vec2(0.0, texel.y)).xy +
          texture2D(uPrevious, vUv - vec2(0.0, texel.y)).xy;
        vec2 velocity = mix(advected, neighbors * 0.25, 0.1);
        velocity *= exp(-uDelta * 1.55);

        vec2 localPosition = texture2D(uTarget, vUv).xy;
        vec2 offset = localPosition - uPointer;
        float influence = exp(-dot(offset, offset) * 8.0) * uPointerActive;
        vec2 tangent = normalize(vec2(-offset.y, offset.x) + vec2(0.00001));
        vec2 radial = normalize(offset + vec2(0.00001));
        vec2 force = tangent * 0.55 - radial * 0.16 + uPointerVelocity * 0.06;
        velocity += force * influence * uDelta * 10.0;
        velocity = clamp(velocity, vec2(-0.9), vec2(0.9));

        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false
  });
  fluidScene = new THREE.Scene();
  fluidCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  fluidCamera.position.z = 1;
  fluidScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fluidMaterial));
}

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  particleMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  if (motionPreference.matches) renderer.render(scene, camera);
}

function updatePointer(event) {
  if (event.pointerType === "touch") return;

  const now = performance.now();
  const nextX = (event.clientX / window.innerWidth) * 2 - 1;
  const nextY = 1 - (event.clientY / window.innerHeight) * 2;
  if (pointer.lastMoveTime > 0) {
    const elapsed = Math.max((now - pointer.lastMoveTime) / 1000, 1 / 120);
    pointer.velocity
      .set((nextX - pointer.position.x) / elapsed, (nextY - pointer.position.y) / elapsed)
      .clampLength(0, 2.5);
  }

  pointer.position.set(nextX, nextY);
  const motionScale = motionPreference.matches ? 0.32 : 1;
  pointer.active = motionPreference.matches ? 0.35 : 1;
  pointer.lastMoveTime = now;
  gazeTarget.set(
    cameraBase.x - nextX * motionScale,
    cameraBase.y + ((event.clientY / window.innerHeight) * 2 - 1) * 2 * motionScale,
    cameraBase.z
  );
  requestReducedMotionRender();
}

let lastFrameTime = 0;
let reducedMotionFrame = null;
let reducedMotionSteps = 0;

function renderFrame(now) {
  if (motionPreference.matches) {
    renderer.render(scene, camera);
    return;
  }

  const delta = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 1 / 30) : 1 / 60;
  lastFrameTime = now;
  particleMaterial.uniforms.uTime.value += delta;
  particleMaterial.uniforms.uPointerActive.value = pointer.active;
  camera.position.lerp(gazeTarget, 1 - Math.exp(-4.2 * delta));
  camera.lookAt(0, 0, 0);
  pointer.velocity.multiplyScalar(Math.exp(-5.5 * delta));

  if (fluidMaterial) {
    const writeIndex = 1 - flowReadIndex;
    fluidMaterial.uniforms.uPrevious.value = flowTargets[flowReadIndex].texture;
    fluidMaterial.uniforms.uDelta.value = delta;
    fluidMaterial.uniforms.uTime.value = particleMaterial.uniforms.uTime.value;
    fluidMaterial.uniforms.uPointerActive.value = pointer.active;
    renderer.setRenderTarget(flowTargets[writeIndex]);
    renderer.render(fluidScene, fluidCamera);
    renderer.setRenderTarget(null);
    flowReadIndex = writeIndex;
    particleMaterial.uniforms.uFlow.value = flowTargets[flowReadIndex].texture;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(renderFrame);
}

function renderReducedMotion() {
  reducedMotionFrame = null;
  const delta = 1 / 60;
  camera.position.lerp(gazeTarget, 0.24);
  camera.lookAt(0, 0, 0);
  pointer.velocity.multiplyScalar(Math.exp(-5.5 * delta));
  particleMaterial.uniforms.uTime.value += delta * 0.25;
  particleMaterial.uniforms.uPointerActive.value = pointer.active;
  renderer.render(scene, camera);

  reducedMotionSteps -= 1;
  if (reducedMotionSteps > 0) {
    reducedMotionFrame = requestAnimationFrame(renderReducedMotion);
  }
}

function requestReducedMotionRender() {
  if (!motionPreference.matches) return;
  reducedMotionSteps = 12;
  if (reducedMotionFrame === null) {
    reducedMotionFrame = requestAnimationFrame(renderReducedMotion);
  }
}

window.addEventListener("pointermove", updatePointer, { passive: true });
window.addEventListener(
  "pointerout",
  (event) => {
    if (event.relatedTarget === null) {
      pointer.active = 0;
      pointer.velocity.set(0, 0);
      gazeTarget.copy(cameraBase);
      requestReducedMotionRender();
    }
  },
  { passive: true }
);
window.addEventListener("blur", () => {
  pointer.active = 0;
  pointer.velocity.set(0, 0);
  gazeTarget.copy(cameraBase);
  requestReducedMotionRender();
});
window.addEventListener("resize", resize, { passive: true });

if (motionPreference.matches) {
  videos.forEach((video) => video.pause());
  renderer.render(scene, camera);
} else {
  requestAnimationFrame(renderFrame);
}
resize();
