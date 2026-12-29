// Tính khoảng cách camera nhỏ nhất để mọi điểm nằm trọn trong khung ở một góc ngẩng.
// Mỗi điểm là khối cầu {x, y, z, r}. Hàm thuần, không phụ thuộc Three.js.

const FILL = 0.96; // chừa 4% mép khung

// Nhân bản tập điểm ở nhiều góc xoay ngang để khung không bị cắt khi cảnh lắc qua lại.
export function spreadYaw(points, maxYaw, steps = 4) {
  const spread = [];
  for (let i = 0; i <= steps; i++) {
    const yaw = maxYaw * ((2 * i) / steps - 1);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    for (const { x, y, z, r } of points) {
      spread.push({ x: x * cos + z * sin, y, z: z * cos - x * sin, r });
    }
  }
  return spread;
}

// tanH, tanV: tang của nửa góc nhìn ngang và dọc.
// Trả về distance và lift: độ dời camera theo trục dọc khung để hình nằm giữa.
export function fitCamera(points, elevation, tanH, tanV) {
  const cos = Math.cos(elevation);
  const sin = Math.sin(elevation);
  const kh = FILL * tanH;
  const kv = FILL * tanV;
  let side = 0;
  let top = -Infinity;
  let bottom = -Infinity;
  for (const { x, y, z, r } of points) {
    const up = y * cos - z * sin;
    const near = y * sin + z * cos;
    side = Math.max(side, (Math.abs(x) + r) / kh + near);
    top = Math.max(top, (up + r) / kv + near);
    bottom = Math.max(bottom, (r - up) / kv + near);
  }
  const distance = Math.max(side, (top + bottom) / 2);
  let lift = (kv * (top - bottom)) / 2;
  // Khi bề ngang quyết định khoảng cách thì khung còn thừa chiều dọc: dời dần để lề trên bằng lề dưới.
  for (let step = 0; step < 4; step++) {
    let above = -Infinity;
    let below = -Infinity;
    for (const { y, z, r } of points) {
      const up = y * cos - z * sin;
      const depth = distance - (y * sin + z * cos);
      above = Math.max(above, (up - lift + r) / depth);
      below = Math.max(below, (lift - up + r) / depth);
    }
    lift += ((above - below) * distance) / 2;
  }
  return { distance, lift };
}
