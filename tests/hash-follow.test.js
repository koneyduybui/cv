import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]).find((code) => code.includes("hashFollow"));

// Trang giả: cao 5000, màn hình 800, mục nằm ở sectionY.
function open({ hash = "#skills", type = "navigate", sectionY = 2000 } = {}) {
  const listeners = {};
  const page = { sectionY };
  const window = {
    scrollY: 0,
    innerHeight: 800,
    addEventListener: (name, handler) => { listeners[name] = handler; },
    removeEventListener: (name) => { delete listeners[name]; },
  };
  const root = { scrollHeight: 5000, style: {} };
  const target = { getBoundingClientRect: () => ({ top: page.sectionY - window.scrollY }) };
  new Function("window", "document", "location", "performance", "getComputedStyle", script)(
    window,
    { documentElement: root, getElementById: () => target },
    { hash },
    { getEntriesByType: () => [{ type }] },
    () => ({ scrollPaddingTop: "80px" }),
  );
  const scroll = (y) => { window.scrollY = y; listeners.scroll?.(); };
  return { follow: window.hashFollow, listeners, page, root, scroll };
}

test("trình duyệt nhảy tới #mục thì vẫn theo, chữ dàn lại không tính là người xem cuộn", () => {
  const { follow, page, root, scroll } = open();
  scroll(1920);
  assert.equal(follow.active, true);
  assert.equal(root.style.overflowAnchor, "none");
  page.sectionY = 2300;
  scroll(1920);
  assert.equal(follow.active, true);
});

test("người xem thao tác hoặc kéo thanh cuộn thì thôi theo và trả overflow-anchor", () => {
  for (const name of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    const { follow, listeners, root } = open();
    listeners[name]();
    assert.equal(follow.active, false, name);
    assert.equal(root.style.overflowAnchor, "");
  }
  const { follow, scroll } = open();
  scroll(1920);
  scroll(1500);
  assert.equal(follow.active, false);
});

test("mục gần cuối trang: dừng ở hết trang vẫn là do trình duyệt đặt", () => {
  const { follow, scroll } = open({ sectionY: 4700 });
  scroll(4200);
  assert.equal(follow.active, true);
});

test("chỉ theo khi mở link có #mục, không theo khi tải lại, quay lại", () => {
  for (const options of [{ hash: "" }, { type: "reload" }, { type: "back_forward" }]) {
    const { follow, root } = open(options);
    assert.equal(follow.active, false);
    assert.equal(root.style.overflowAnchor, undefined);
  }
});
