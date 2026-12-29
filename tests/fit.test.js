import test from "node:test";
import assert from "node:assert/strict";
import { fitCamera, spreadYaw } from "../js/fit.js";

const rad = (degrees) => (degrees * Math.PI) / 180;
const tanV = Math.tan(rad(17.5));
const ring = Array.from({ length: 72 }, (_, i) => {
  const angle = rad(i * 5);
  return { x: 3.4 * Math.cos(angle), y: i % 9 ? 0 : 1.3, z: 3 * Math.sin(angle), r: 0 };
});

function extent(points, elevation, { distance, lift }, tanH) {
  let x = 0;
  let top = -Infinity;
  let bottom = -Infinity;
  for (const p of points) {
    const depth = distance - (p.y * Math.sin(elevation) + p.z * Math.cos(elevation));
    const up = (p.y * Math.cos(elevation) - p.z * Math.sin(elevation) - lift) / depth / tanV;
    x = Math.max(x, Math.abs(p.x) / depth / tanH);
    top = Math.max(top, up);
    bottom = Math.max(bottom, -up);
  }
  return { x, y: Math.max(top, bottom), offset: Math.abs(top - bottom) };
}

test("mọi góc ngẩng và tỉ lệ khung: không cắt mép, sát lề, cân giữa theo chiều dọc", () => {
  const points = spreadYaw(ring, rad(16));
  for (const aspect of [0.7, 1, 1.3, 2.5, 3.6]) {
    for (let degrees = 19; degrees <= 60; degrees++) {
      const elevation = rad(degrees);
      const { x, y, offset } = extent(points, elevation, fitCamera(points, elevation, tanV * aspect, tanV), tanV * aspect);
      assert.ok(Math.max(x, y) <= 0.9601, `aspect ${aspect}, ${degrees} độ: ${x}, ${y}`);
      assert.ok(offset < 0.01, `lệch dọc: aspect ${aspect}, ${degrees} độ: ${offset}`);
      assert.ok(Math.max(x, y) >= 0.93, `quá nhỏ: aspect ${aspect}, ${degrees} độ: ${x}, ${y}`);
    }
  }
});

test("spreadYaw giữ khoảng cách tới trục đứng", () => {
  const [first] = spreadYaw([{ x: 3, y: 1, z: 4, r: 0.2 }], 0.3);
  assert.ok(Math.abs(Math.hypot(first.x, first.z) - 5) < 1e-9);
  assert.equal(first.y, 1);
  assert.equal(first.r, 0.2);
});
