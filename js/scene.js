import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from "../vendor/three.module.min.js";
import { AVATAR_OUTLINE, createAvatar } from "./avatar.js";
import { fitCamera, spreadYaw } from "./fit.js";

const DESKTOP = { rail: 160, railSides: 5, slats: 72, bags: 18, nodes: 7, chords: [[0, 3], [2, 5], [4, 0]], maxDpr: 2 };
const PHONE = { rail: 96, railSides: 4, slats: 48, bags: 10, nodes: 5, chords: [[0, 2]], maxDpr: 1.5 };

const COLOR = {
  navy: 0x1f3a52,
  rail: 0x5b7e99,
  slat: 0x33536d,
  bag: 0xc2cfda,
  yellow: 0xf2b705,
  handle: 0x14222e,
  node: 0xf3f1ea,
  link: 0x7f9bb2,
};

// [bán kính, độ cao] của 8 điểm cách đều 45 độ.
const LOOP = [[3.1, 0.05], [2.8, 0.42], [3.0, 0.5], [2.75, 0.1], [3.1, -0.3], [2.8, -0.5], [3.0, -0.38], [2.75, -0.2]];

const LAP_SECONDS = 24;
const YAW_SECONDS = 18;
const PULSE_SECONDS = 0.4;
const TAP_MS = 1000;
const FOV = 35;
const SWAY = 6;
const POINTER_YAW = 10;
const POINTER_PITCH = 5;
const HOVER_GROWTH = 0.35;
const FRAMES = 720;
const rad = MathUtils.degToRad;

function buildCurve() {
  return new CatmullRomCurve3(
    LOOP.map(([radius, y], index) => {
      const angle = (index / LOOP.length) * Math.PI * 2;
      return new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    }),
    true,
  );
}

// Lấy mẫu vị trí và hướng dọc đường cong một lần để mỗi khung hình chỉ cần nội suy.
function sampleFrames(curve) {
  curve.arcLengthDivisions = 800;
  const up = new Vector3(0, 1, 0);
  const basis = new Matrix4();
  const frames = [];
  for (let i = 0; i <= FRAMES; i++) {
    const u = (i % FRAMES) / FRAMES;
    const tangent = curve.getTangentAt(u);
    const side = new Vector3().crossVectors(tangent, up).normalize();
    const normal = new Vector3().crossVectors(side, tangent);
    basis.makeBasis(tangent, normal, side);
    frames.push({ position: curve.getPointAt(u), quaternion: new Quaternion().setFromRotationMatrix(basis), side, normal });
  }
  return frames;
}

function railGeometry(frames, offset, config) {
  const points = [];
  for (let i = 0; i < FRAMES; i += 10) {
    const { position, side, normal } = frames[i];
    points.push(position.clone().addScaledVector(side, offset).addScaledVector(normal, 0.05));
  }
  return new TubeGeometry(new CatmullRomCurve3(points, true), config.rail, 0.025, config.railSides, true);
}

// Hộp 0,34 x 0,2 x 0,24 vát cạnh để mép bắt sáng; đáy nằm ở y = 0.
function bagGeometry() {
  const bevel = 0.022;
  const [x, y, z] = [0.34, 0.2, 0.24];
  const shape = new Shape();
  shape.moveTo(-x / 2 + bevel, bevel);
  shape.lineTo(x / 2 - bevel, bevel);
  shape.lineTo(x / 2 - bevel, y - bevel);
  shape.lineTo(-x / 2 + bevel, y - bevel);
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: z - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
  });
  return geometry.translate(0, 0, -z / 2 + bevel);
}

export async function createScene({ canvas, context, compact, hero, reduced, onFreeze, onLost }) {
  const config = compact ? PHONE : DESKTOP;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  scene.fog = new Fog(COLOR.navy);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  const sun = new DirectionalLight(0xffffff, 2.7);
  sun.position.set(-4, 7, 4);
  scene.add(new HemisphereLight(0xffffff, COLOR.rail, 1.7), sun);

  const world = new Group();
  scene.add(world);

  /* ----- Dựng hình ----- */

  const frames = sampleFrames(buildCurve());
  const flat = (color) => new MeshLambertMaterial({ color, flatShading: true });
  const instanced = (geometry, material, count) => {
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    world.add(mesh);
    return mesh;
  };

  const railMaterial = new MeshLambertMaterial({ color: COLOR.rail });
  for (const offset of [-0.31, 0.31]) world.add(new Mesh(railGeometry(frames, offset, config), railMaterial));

  const slatLength = (19 / config.slats) * 0.78;
  const slats = instanced(new BoxGeometry(slatLength, 0.035, 0.56), flat(COLOR.slat), config.slats);
  const bags = instanced(bagGeometry(), flat(0xffffff), config.bags);
  const handles = instanced(
    new TorusGeometry(0.055, 0.013, 4, compact ? 6 : 8, Math.PI).translate(0, 0.195, 0),
    flat(COLOR.handle),
    config.bags,
  );
  const nodes = instanced(new OctahedronGeometry(0.22), flat(0xffffff), config.nodes);

  const avatar = createAvatar();
  world.add(avatar.group);

  const yellow = new Color(COLOR.yellow);
  const nodeColor = new Color(COLOR.node);
  const linkColor = new Color(COLOR.link);
  const color = new Color();

  // Mỗi kiện lệch cỡ và góc một chút, cố định theo thứ tự, để hàng không đều tăm tắp.
  const bagStyles = Array.from({ length: config.bags }, (_, i) => {
    bags.setColorAt(i, color.set(i % 3 === 0 ? COLOR.yellow : COLOR.bag));
    return {
      scale: 1.1 + 0.18 * Math.sin(i * 2.4),
      turn: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.22 * Math.sin(i * 1.7)),
    };
  });

  const nodePoints = Array.from({ length: config.nodes }, (_, i) => {
    const u = i / config.nodes;
    const point = frames[Math.round(u * FRAMES)].position.clone();
    point.x *= 0.95;
    point.z *= 0.95;
    point.y += 0.85;
    return { u, point, glow: 0, screen: new Vector3() };
  });
  const links = [...nodePoints.map((_, i) => [i, (i + 1) % config.nodes]), ...config.chords];
  const linkGeometry = new BufferGeometry().setFromPoints(links.flat().map((i) => nodePoints[i].point));
  const linkColors = new BufferAttribute(new Float32Array(links.length * 6), 3);
  linkGeometry.setAttribute("color", linkColors);
  world.add(new LineSegments(linkGeometry, new LineBasicMaterial({ vertexColors: true })));

  // Đường bao để căn camera: mép ray, đỉnh các kiện, nút mạng lúc phóng to nhất và nhân vật.
  const outline = nodePoints.map(({ point }) => ({ x: point.x, y: point.y, z: point.z, r: 0.22 * (1 + HOVER_GROWTH) }));
  for (let i = 0; i < FRAMES; i += FRAMES / 36) {
    const { position: center, side, normal } = frames[i];
    for (const [across, above] of [[-0.335, 0.05], [0.335, 0.05], [-0.2, 0.34], [0.2, 0.34]]) {
      const { x, y, z } = center.clone().addScaledVector(side, across).addScaledVector(normal, above);
      outline.push({ x, y, z, r: 0 });
    }
  }
  outline.push(...AVATAR_OUTLINE);
  const fitPoints = spreadYaw(outline, rad(SWAY + POINTER_YAW));

  /* ----- Trạng thái ----- */

  const finePointer = matchMedia("(pointer: fine)");
  const pointer = { x: 0, y: 0, inside: false, px: 0, py: 0 };
  const view = { yaw: 0, pitch: 0, progress: 0 };
  let width = 1;
  let height = 1;
  let tanH = 1;
  const tanV = Math.tan(rad(FOV / 2));
  let bagCount = config.bags;
  let maxDpr = config.maxDpr;
  let travel = 0; // số vòng băng chuyền đã chạy
  let clock = 0;
  let tapped = { index: -1, until: 0 };
  let playing = true;
  let frozen = false;
  let lost = false;
  let visible = true;
  let raf = 0;
  let last = 0;
  const fps = { frames: 0, seconds: 0, warm: false };

  const matrix = new Matrix4();
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  const upright = new Quaternion();

  function placeOnBelt(u) {
    const f = (((u % 1) + 1) % 1) * FRAMES;
    const i = Math.floor(f);
    const a = frames[i];
    const b = frames[i + 1];
    position.lerpVectors(a.position, b.position, f - i);
    quaternion.slerpQuaternions(a.quaternion, b.quaternion, f - i);
  }

  function pickNode(x, y, reach) {
    let best = -1;
    let bestDistance = reach;
    nodePoints.forEach(({ screen }, i) => {
      const d = Math.hypot(screen.x - x, screen.y - y);
      if (d < bestDistance) {
        best = i;
        bestDistance = d;
      }
    });
    return best;
  }

  function update(dt, now) {
    const ease = 1 - Math.exp(-4 * dt);
    const scrolled = reduced ? 0 : MathUtils.clamp(scrollY / hero.offsetHeight, 0, 1);
    view.progress += (scrolled - view.progress) * (dt ? ease : 1);
    const speed = 1 + 0.6 * view.progress;
    travel = (travel + (dt * speed) / LAP_SECONDS) % 1;
    clock += dt;

    view.yaw += ((pointer.inside ? pointer.x : 0) * rad(POINTER_YAW) - view.yaw) * ease;
    view.pitch += ((pointer.inside ? pointer.y : 0) * rad(POINTER_PITCH) - view.pitch) * ease;
    world.rotation.y = view.yaw + rad(SWAY) * Math.sin((clock / YAW_SECONDS) * Math.PI * 2);
    avatar.update(clock);
    const elevation = rad(MathUtils.lerp(24, 55, view.progress)) + view.pitch;
    const { distance, lift } = fitCamera(fitPoints, elevation, tanH, tanV);
    const sin = Math.sin(elevation);
    const cos = Math.cos(elevation);
    camera.position.set(0, sin * distance + cos * lift, cos * distance - sin * lift);
    camera.lookAt(0, cos * lift, -sin * lift);
    // Sương mờ tính theo khoảng cách camera để chiều sâu giống nhau ở mọi tỉ lệ khung.
    scene.fog.near = distance - 1.7;
    scene.fog.far = distance + 7.8;

    for (let i = 0; i < config.slats; i++) {
      placeOnBelt(i / config.slats + travel);
      slats.setMatrixAt(i, matrix.compose(position, quaternion, scale.setScalar(1)));
    }
    slats.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < bagCount; i++) {
      placeOnBelt(i / bagCount + travel);
      position.y += 0.02;
      quaternion.multiply(bagStyles[i].turn);
      matrix.compose(position, quaternion, scale.setScalar(bagStyles[i].scale));
      bags.setMatrixAt(i, matrix);
      handles.setMatrixAt(i, matrix);
    }
    bags.count = handles.count = bagCount;
    bags.instanceMatrix.needsUpdate = handles.instanceMatrix.needsUpdate = true;

    const hovered = pointer.inside ? pickNode(pointer.px, pointer.py, 30) : -1;
    const active = now < tapped.until ? tapped.index : hovered;
    nodePoints.forEach((node, i) => {
      // Thời gian từ lúc kiện gần nhất đi ngang nút, suy thẳng từ vị trí băng chuyền.
      const gap = 1 / bagCount;
      const since = (((((travel - node.u) % gap) + gap) % gap) * LAP_SECONDS) / speed;
      const pulse = !reduced && since < PULSE_SECONDS ? Math.sin((since / PULSE_SECONDS) * Math.PI) : 0;
      node.glow += ((i === active ? 1 : 0) - node.glow) * (1 - Math.exp(-14 * dt));
      upright.setFromAxisAngle(scale.set(0, 1, 0), clock * 0.5 + i);
      matrix.compose(node.point, upright, scale.setScalar(1 + Math.max(0.25 * pulse, HOVER_GROWTH * node.glow)));
      nodes.setMatrixAt(i, matrix);
      nodes.setColorAt(i, color.copy(nodeColor).lerp(yellow, Math.max(Math.min(1, pulse * 2), node.glow)));
    });
    nodes.instanceMatrix.needsUpdate = nodes.instanceColor.needsUpdate = true;

    links.forEach(([a, b], i) => {
      color.copy(linkColor).lerp(yellow, Math.max(nodePoints[a].glow, nodePoints[b].glow));
      color.toArray(linkColors.array, i * 6);
      color.toArray(linkColors.array, i * 6 + 3);
    });
    linkColors.needsUpdate = true;
  }

  function render() {
    renderer.render(scene, camera);
    for (const { point, screen } of nodePoints) {
      screen.copy(point).applyMatrix4(world.matrixWorld).project(camera);
      screen.x = ((screen.x + 1) / 2) * width;
      screen.y = ((1 - screen.y) / 2) * height;
    }
  }

  function resize() {
    if (lost) return;
    const box = canvas.parentElement.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    tanH = tanV * camera.aspect;
    update(0, performance.now());
    render();
  }

  // Máy yếu: giảm một nấc, vẫn chậm thì đứng yên.
  function checkSpeed(dt) {
    // Máy vừa ngủ dậy hoặc luồng bị chặn: bỏ mẫu đo, không coi là máy yếu.
    if (dt > 0.5) {
      fps.frames = fps.seconds = 0;
      return;
    }
    fps.frames++;
    fps.seconds += dt;
    if (fps.seconds < 2) return;
    const average = fps.frames / fps.seconds;
    const warm = fps.warm;
    fps.frames = fps.seconds = 0;
    fps.warm = true;
    if (!warm) return; // 2 giây đầu còn biên dịch shader, không tính.
    const reducedQuality = bagCount < config.bags;
    if (!reducedQuality && average < 30) {
      bagCount = config.bags / 2;
      maxDpr = 1;
      resize();
    } else if (reducedQuality && average < 24) {
      frozen = true;
      sync();
      onFreeze();
    }
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    update(Math.min(dt, 0.1), now);
    render();
    if (dt) checkSpeed(dt);
  }

  function sync() {
    const run = playing && !reduced && !frozen && !lost && visible && !document.hidden;
    if (run && !raf) {
      last = fps.frames = fps.seconds = 0;
      raf = requestAnimationFrame(tick);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  /* ----- Sự kiện ----- */

  canvas.addEventListener("webglcontextlost", () => {
    lost = true;
    sync();
    onLost();
  });

  // Biên dịch shader trước khung hình đầu và nhường luồng chính, để trang không khựng một nhịp dài.
  // update() chạy trước vì màu của các nút mạng quyết định shader nào được dùng.
  update(0, performance.now());
  if (context.getExtension("KHR_parallel_shader_compile")) await renderer.compileAsync(scene, camera);
  else await new Promise((done) => setTimeout(done));

  canvas.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || event.pointerType === "touch") return;
    pointer.inside = true;
    pointer.px = event.offsetX;
    pointer.py = event.offsetY;
    pointer.x = (event.offsetX / width) * 2 - 1;
    pointer.y = (event.offsetY / height) * 2 - 1;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer.inside = false;
  });
  canvas.addEventListener("click", (event) => {
    const index = pickNode(event.offsetX, event.offsetY, 36);
    if (index >= 0) tapped = { index, until: performance.now() + TAP_MS };
  });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  new ResizeObserver(resize).observe(canvas.parentElement);

  resize();
  sync();

  return {
    setPlaying(value) {
      playing = value;
      sync();
    },
    setReduced(value) {
      reduced = value;
      pointer.inside = false;
      sync();
      if (reduced && !lost) {
        view.yaw = view.pitch = clock = 0;
        resize();
      }
    },
  };
}
