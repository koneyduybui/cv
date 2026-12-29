// Nhân vật 3D đứng giữa băng chuyền: tóc ngắn, kính râm, áo đỏ sọc vai trắng, quần đùi đen, giơ ngón cái.
// Kích thước viết theo mét của người thật (đầu hơi to cho dễ nhận), sau đó phóng cả nhóm bằng SCALE.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "../vendor/three.module.min.js";

const SCALE = 1.36;
const FLOOR = -0.42;
const HEIGHT = 1.93;
const ELBOW = [0.345, 1.08, 0.03];

const SKIN = 0xd9a07c;
const LIPS = 0xa8604e;
const HAIR = 0x14161a;
const SHIRT = 0xd3202c;
const WHITE = 0xf3f1ea;
const SHORTS = 0x23272e;
const GLASS = 0x0d1116;
const YELLOW = 0xf2b705;
const STAND = 0x33536d;

const UP = new Vector3(0, 1, 0);

function place(geometry, color, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] } = {}) {
  const matrix = new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn)),
    new Vector3(...size),
  );
  return { geometry: geometry.applyMatrix4(matrix), color };
}

// Ống nối hai điểm: tay, chân, ống áo, ống quần.
function limb(from, to, radiusFrom, radiusTo, color, sides = 10) {
  const start = new Vector3(...from);
  const axis = new Vector3(...to).sub(start);
  const geometry = new CylinderGeometry(radiusTo, radiusFrom, axis.length(), sides);
  const matrix = new Matrix4().compose(
    start.clone().addScaledVector(axis, 0.5),
    new Quaternion().setFromUnitVectors(UP, axis.clone().normalize()),
    new Vector3(1, 1, 1),
  );
  return { geometry: geometry.applyMatrix4(matrix), color };
}

const ball = (at, size, color, turn) => place(new SphereGeometry(1, 14, 10), color, { at, size, turn });

// Gộp mọi mảnh thành một lưới có màu theo đỉnh, để cả thân chỉ tốn một lệnh vẽ.
function merge(parts) {
  const positions = [];
  const colors = [];
  const tint = new Color();
  for (const { geometry, color } of parts) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const array = flat.getAttribute("position").array;
    tint.set(color);
    for (let i = 0; i < array.length; i += 3) {
      positions.push(array[i], array[i + 1], array[i + 2]);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const merged = new BufferGeometry();
  merged.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  merged.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  return merged;
}

function bodyParts() {
  const parts = [
    place(new CylinderGeometry(0.5, 0.54, 0.05, 28), STAND, { at: [0, -0.025, 0] }),
    place(new TorusGeometry(0.52, 0.014, 5, 36), YELLOW, { at: [0, 0, 0], turn: [Math.PI / 2, 0, 0] }),
    // Thân áo
    place(
      new LatheGeometry(
        [[0, 0.74], [0.215, 0.74], [0.21, 0.95], [0.232, 1.2], [0.235, 1.33], [0.2, 1.42], [0.1, 1.475], [0, 1.475]]
          .map(([x, y]) => new Vector2(x, y)),
        18,
      ),
      SHIRT,
      { size: [1, 1, 0.66] },
    ),
    // Quần
    place(new CylinderGeometry(0.205, 0.215, 0.14, 16), SHORTS, { at: [0, 0.71, 0], size: [1, 1, 0.66] }),
    // Cổ, đầu
    limb([0, 1.44, 0], [0, 1.58, 0], 0.07, 0.066, SKIN),
    ball([0, 1.72, 0], [0.15, 0.175, 0.155], SKIN),
    ball([-0.15, 1.71, 0], [0.022, 0.042, 0.03], SKIN),
    ball([0.15, 1.71, 0], [0.022, 0.042, 0.03], SKIN),
    ball([0, 1.692, 0.155], [0.02, 0.028, 0.022], SKIN),
    // Tóc ngắn: chỏm trên, mái vuốt lên và phần ôm sau gáy
    place(new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), HAIR, {
      at: [0, 1.752, -0.012],
      size: [0.153, 0.158, 0.163],
      turn: [-0.3, 0, 0],
    }),
    ball([0, 1.878, 0.038], [0.108, 0.04, 0.098], HAIR, [-0.12, 0, 0]),
    place(new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), HAIR, {
      at: [0, 1.735, -0.02],
      size: [0.154, 0.165, 0.156],
      turn: [-0.72, 0, 0],
    }),
    // Kính râm
    place(new BoxGeometry(0.05, 0.012, 0.012), GLASS, { at: [0, 1.745, 0.158] }),
    // Miệng cười
    place(new TorusGeometry(0.036, 0.0065, 4, 8, Math.PI * 0.8), LIPS, {
      at: [0, 1.658, 0.136],
      turn: [0.35, 0, Math.PI * 1.1],
    }),
    // Tay buông
    limb([-0.305, 1.13, 0], [-0.335, 0.8, 0.03], 0.052, 0.038, SKIN),
    ball([-0.338, 0.745, 0.035], [0.04, 0.062, 0.045], SKIN),
    // Tay giơ: phần trên khuỷu
    limb([0.3, 1.14, 0], ELBOW, 0.054, 0.05, SKIN),
    ball(ELBOW, [0.052, 0.052, 0.052], SKIN),
  ];
  for (const side of [-1, 1]) {
    parts.push(
      place(new CylinderGeometry(0.052, 0.052, 0.014, 14), GLASS, {
        at: [side * 0.064, 1.738, 0.147],
        turn: [Math.PI / 2, 0, side * -0.22],
        size: [1.08, 1, 0.86],
      }),
      limb([side * 0.112, 1.75, 0.125], [side * 0.153, 1.745, 0.0], 0.007, 0.007, GLASS, 4),
      // Ống áo, sọc vai
      ball([side * 0.19, 1.352, 0], [0.108, 0.088, 0.108], SHIRT),
      limb([side * 0.2, 1.37, 0], [side * 0.318, 1.1, 0.005], 0.088, 0.092, SHIRT, 12),
      // Chân
      limb([side * 0.105, 0.72, 0], [side * 0.122, 0.47, 0.005], 0.112, 0.118, SHORTS, 12),
      limb([side * 0.12, 0.5, 0], [side * 0.125, 0.33, 0.005], 0.074, 0.058, SKIN),
      limb([side * 0.125, 0.34, 0], [side * 0.13, 0.07, 0], 0.062, 0.04, SKIN),
      ball([side * 0.14, 0.05, 0.05], [0.064, 0.055, 0.135], WHITE, [0, side * 0.25, 0]),
    );
    for (const z of [-0.036, 0, 0.036]) {
      parts.push(limb([side * 0.12, 1.474, z], [side * 0.275, 1.407, z], 0.0065, 0.0065, WHITE, 6));
    }
  }
  return parts;
}

// Cẳng tay và nắm tay giơ ngón cái; gốc toạ độ ở khuỷu để xoay quanh đó.
function forearmParts() {
  return [
    limb([0, 0, 0], [-0.2, 0.11, 0.215], 0.05, 0.036, SKIN),
    ball([-0.232, 0.128, 0.245], [0.056, 0.05, 0.05], SKIN),
    place(new CapsuleGeometry(0.0185, 0.06, 3, 8), SKIN, { at: [-0.226, 0.2, 0.245], turn: [0, 0, -0.12] }),
  ];
}

export function createAvatar() {
  const material = new MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });
  const group = new Group();
  const forearm = new Mesh(merge(forearmParts()), material);
  forearm.position.set(...ELBOW);
  group.add(new Mesh(merge(bodyParts()), material), forearm);
  group.scale.setScalar(SCALE);
  group.position.y = FLOOR;
  return {
    group,
    // Nhấp nhẹ tay hai nhịp rồi nghỉ, mỗi 6 giây một lần.
    update(clock) {
      const beat = clock % 6;
      forearm.rotation.x = beat < 1.4 ? -0.16 * Math.sin((beat / 0.7) * Math.PI) ** 2 : 0;
    },
  };
}

// Các khối cầu bao nhân vật, để căn camera không cắt đầu hay chân.
export const AVATAR_OUTLINE = [
  { x: 0, y: FLOOR + (HEIGHT - 0.18) * SCALE, z: 0, r: 0.18 * SCALE },
  { x: 0, y: FLOOR, z: 0, r: 0.1 },
];
