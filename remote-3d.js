import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const ORIGIN_HEADING = -.55;
const BASE_LATITUDE = -7.24218;
const BASE_LONGITUDE = 112.78942;
const input = { heave: 0, yaw: 0, surge: 0, sway: 0, throttle: .35, enabled: false };
const position = new THREE.Vector3();
const velocity = new THREE.Vector3();
const trailPoints = [new THREE.Vector3(0, -1.36, 0)];

let initialized = false;
let machineRoot = null;
let camera = null;
let controls = null;
let resizeRenderer = null;
let heading = ORIGIN_HEADING;
let trailGeometry = null;
let lastTrailPoint = new THREE.Vector3();
let lastTelemetryAt = 0;
let modelViewport = null;
let renderStyle = 'blueprint';
const modelMeshes = [];
const blueprintMaterial = new THREE.MeshBasicMaterial({
  color: 0x063ba8,
  transparent: true,
  opacity: .24,
  side: THREE.DoubleSide,
  depthWrite: false,
  toneMapped: false
});
const xrayMaterial = new THREE.MeshBasicMaterial({
  color: 0x1478ff,
  transparent: true,
  opacity: .09,
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false,
  toneMapped: false
});

export function initDigitalTwin() {
  if (initialized) {
    requestAnimationFrame(() => resizeRenderer?.());
    return;
  }
  initialized = true;
  const canvas = document.querySelector('#model-canvas');
  const viewport = document.querySelector('#model-viewport');
  modelViewport = viewport;
  const loading = document.querySelector('#model-loading');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x020817, 0.046);
  camera = new THREE.PerspectiveCamera(38, 1, .05, 200);
  camera.position.set(7, 5.2, 8);
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .055;
  controls.minDistance = 4;
  controls.maxDistance = 18;
  controls.target.set(0, .4, 0);

  scene.add(new THREE.AmbientLight(0xd8fff8, .7));
  scene.add(new THREE.HemisphereLight(0xb9fff3, 0x07100f, 2.7));
  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(6, 9, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x20d6bc, 2.8);
  rim.position.set(-7, 3, -5);
  scene.add(rim);

  const grid = new THREE.GridHelper(24, 24, 0x188bd1, 0x102a4a);
  grid.position.y = -1.45;
  grid.material.transparent = true;
  grid.material.opacity = .32;
  scene.add(grid);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(13, 64),
    new THREE.MeshBasicMaterial({ color: 0x063f75, transparent: true, opacity: .13, depthWrite: false })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.42;
  scene.add(water);

  trailGeometry = new THREE.BufferGeometry();
  const trailBuffer = new THREE.BufferAttribute(new Float32Array(90 * 3), 3);
  trailBuffer.setUsage(THREE.DynamicDrawUsage);
  trailGeometry.setAttribute('position', trailBuffer);
  trailGeometry.setDrawRange(0, 1);
  const trail = new THREE.Line(trailGeometry, new THREE.LineBasicMaterial({ color: 0x22d5b9, transparent: true, opacity: .72 }));
  scene.add(trail);

  machineRoot = new THREE.Group();
  machineRoot.rotation.y = heading;
  scene.add(machineRoot);

  new GLTFLoader().load('/assets/maricycle-v2.glb', gltf => {
    const visual = gltf.scene;
    const box = new THREE.Box3().setFromObject(visual);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const fitScale = 6.8 / Math.max(size.x, size.y, size.z);
    visual.scale.setScalar(fitScale);
    visual.position.set(-center.x * fitScale, -center.y * fitScale, -center.z * fitScale);
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: 0x00a8ff,
      transparent: true,
      opacity: .9,
      depthWrite: false,
      toneMapped: false
    });
    const structureMaterial = new THREE.LineBasicMaterial({
      color: 0x1266e8,
      transparent: true,
      opacity: .22,
      depthWrite: false,
      toneMapped: false
    });
    visual.traverse(object => {
      if (!object.isMesh || !object.geometry) return;
      object.userData.solidMaterial = object.material;
      const structure = new THREE.LineSegments(new THREE.WireframeGeometry(object.geometry), structureMaterial);
      structure.renderOrder = 2;
      const outline = new THREE.LineSegments(new THREE.EdgesGeometry(object.geometry, 18), edgeMaterial);
      outline.renderOrder = 3;
      object.userData.blueprintStructure = structure;
      object.userData.blueprintOutline = outline;
      object.add(structure, outline);
      modelMeshes.push(object);
    });
    machineRoot.add(visual);
    setRenderStyle(renderStyle);
    loading.classList.add('loaded');
  }, progress => {
    if (progress.total) loading.querySelector('small').textContent = `${Math.round(progress.loaded / progress.total * 100)}% · loading GLB`;
  }, () => {
    loading.querySelector('strong').textContent = 'Digital twin unavailable';
    loading.querySelector('small').textContent = 'Controls remain locked';
  });

  const clock = new THREE.Clock();
  function render(now) {
    const delta = Math.min(clock.getDelta(), .05);
    updateMotion(delta, now);
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  resizeRenderer = () => {
    const { clientWidth, clientHeight } = viewport;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resizeRenderer).observe(viewport);
  resizeRenderer();
  requestAnimationFrame(render);
  canvas.addEventListener('dblclick', () => setCameraPreset('orbit'));
}

function updateMotion(delta, now) {
  if (!machineRoot) return;
  const strength = input.enabled ? input.throttle : 0;
  heading += input.yaw * strength * 1.15 * delta;

  const screenForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  screenForward.y = 0;
  if (screenForward.lengthSq() < .0001) screenForward.set(0, 0, -1);
  else screenForward.normalize();
  const screenRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  screenRight.y = 0;
  if (screenRight.lengthSq() < .0001) screenRight.set(1, 0, 0);
  else screenRight.normalize();
  const desired = screenForward.multiplyScalar(input.surge * strength * 1.7)
    .add(screenRight.multiplyScalar(input.sway * strength * 1.45));
  desired.y = input.heave * strength * .85;
  velocity.lerp(desired, 1 - Math.exp(-3.4 * delta));
  if (!input.enabled || (!input.surge && !input.sway && !input.heave)) {
    velocity.multiplyScalar(Math.exp(-2.1 * delta));
  }
  position.addScaledVector(velocity, delta);
  position.y = THREE.MathUtils.clamp(position.y, -1.05, 1.05);
  const horizontalLength = Math.hypot(position.x, position.z);
  if (horizontalLength > 3.6) {
    position.x = position.x / horizontalLength * 3.6;
    position.z = position.z / horizontalLength * 3.6;
    velocity.multiplyScalar(.35);
  }
  machineRoot.position.copy(position);
  machineRoot.rotation.y = heading;

  const horizontalPoint = new THREE.Vector3(position.x, -1.36, position.z);
  if (horizontalPoint.distanceTo(lastTrailPoint) > .08) {
    trailPoints.push(horizontalPoint.clone());
    if (trailPoints.length > 90) trailPoints.shift();
    updateTrailGeometry();
    lastTrailPoint.copy(horizontalPoint);
  }

  if (now - lastTelemetryAt > 100) {
    const headingDegrees = (42 - THREE.MathUtils.radToDeg(heading - ORIGIN_HEADING) + 360) % 360;
    window.dispatchEvent(new CustomEvent('maricycle:telemetry', { detail: {
      heading: headingDegrees,
      speed: Math.hypot(velocity.x, velocity.z) * 1.35,
      depth: 18.4 - position.y * 2,
      latitude: BASE_LATITUDE + position.z * .00001,
      longitude: BASE_LONGITUDE + position.x * .00001,
      offset: Math.hypot(position.x, position.z)
    }}));
    lastTelemetryAt = now;
  }
}

export function setControlInput(nextInput) {
  Object.assign(input, nextInput);
}

export function setCameraPreset(mode) {
  if (!camera || !controls) return;
  const target = machineRoot?.position || position;
  const offsets = { front: [0, 2.1, 10], top: [.01, 11, .01], orbit: [7, 5.2, 8] };
  const offset = offsets[mode] || offsets.orbit;
  camera.position.set(target.x + offset[0], target.y + offset[1], target.z + offset[2]);
  controls.target.set(target.x, target.y + .4, target.z);
  controls.update();
}

export function setRenderStyle(style = 'blueprint') {
  if (!['blueprint', 'solid', 'xray'].includes(style)) return;
  renderStyle = style;
  modelViewport?.classList.remove('blueprint-view', 'solid-view', 'xray-view');
  modelViewport?.classList.add(`${style}-view`);
  modelMeshes.forEach(mesh => {
    const wireframe = mesh.userData.blueprintStructure;
    const outline = mesh.userData.blueprintOutline;
    mesh.material = style === 'solid' ? mesh.userData.solidMaterial : style === 'xray' ? xrayMaterial : blueprintMaterial;
    if (wireframe) {
      wireframe.visible = style !== 'solid';
      wireframe.material.depthTest = style !== 'xray';
      wireframe.material.opacity = style === 'xray' ? .34 : .22;
    }
    if (outline) {
      outline.visible = style !== 'solid';
      outline.material.depthTest = style !== 'xray';
      outline.material.opacity = style === 'xray' ? 1 : .9;
    }
  });
}

export function stopMotion() {
  input.enabled = false;
  input.heave = input.yaw = input.surge = input.sway = 0;
}

export function resetTwin() {
  stopMotion();
  position.set(0, 0, 0);
  velocity.set(0, 0, 0);
  heading = ORIGIN_HEADING;
  trailPoints.splice(0, trailPoints.length, new THREE.Vector3(0, -1.36, 0));
  updateTrailGeometry();
  lastTrailPoint.set(0, -1.36, 0);
  if (machineRoot) {
    machineRoot.position.set(0, 0, 0);
    machineRoot.rotation.y = heading;
  }
  setCameraPreset('orbit');
}

function updateTrailGeometry() {
  if (!trailGeometry) return;
  const attribute = trailGeometry.getAttribute('position');
  trailPoints.forEach((point, index) => attribute.setXYZ(index, point.x, point.y, point.z));
  attribute.needsUpdate = true;
  trailGeometry.setDrawRange(0, trailPoints.length);
  trailGeometry.computeBoundingSphere();
}
