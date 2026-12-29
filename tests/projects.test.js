import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadProjects, normalizeProjects, pickText } from "../js/projects.js";

const full = {
  name: "Demo",
  description: { en: "English", vi: "Tiếng Việt" },
  tech: ["Cisco", "Python"],
  period: { en: "March 2025", vi: "03/2025" },
  link: "https://example.com/demo",
};

test("mảng rỗng và dữ liệu không phải mảng trả về rỗng", () => {
  for (const raw of [[], null, undefined, {}, { name: "x" }, "chuỗi", 5]) {
    assert.deepEqual(normalizeProjects(raw), []);
  }
});

test("mục đầy đủ giữ nguyên nội dung", () => {
  assert.deepEqual(normalizeProjects([full]), [full]);
});

test("bỏ mục thiếu tên, giữ các mục còn lại theo thứ tự", () => {
  const raw = [{ name: "A" }, {}, null, "x", { name: "  " }, { name: 7 }, { name: "B" }];
  assert.deepEqual(normalizeProjects(raw).map((p) => p.name), ["A", "B"]);
});

test("mảng lồng một cấp do chép dư ngoặc vẫn hiện đủ", () => {
  assert.deepEqual(normalizeProjects([[full]]), [full]);
  assert.deepEqual(normalizeProjects([{ name: "A" }, [{ name: "B" }, {}]]).map((p) => p.name), ["A", "B"]);
  assert.deepEqual(normalizeProjects([[[full]]]), []);
});

test("chỉ có tên thì trường tùy chọn rỗng", () => {
  assert.deepEqual(normalizeProjects([{ name: " A " }]), [
    { name: "A", description: null, tech: [], period: null, link: null },
  ]);
});

test("trùng tên vẫn hiện cả hai", () => {
  assert.equal(normalizeProjects([{ name: "A" }, { name: "A" }]).length, 2);
});

test("thiếu một ngôn ngữ thì dùng bản còn lại", () => {
  const [onlyEn, onlyVi] = normalizeProjects([
    { name: "A", description: { en: "English" } },
    { name: "B", description: { en: " ", vi: "Tiếng Việt" } },
  ]);
  assert.deepEqual(pickText(onlyEn.description, "vi"), { text: "English", lang: "en" });
  assert.deepEqual(pickText(onlyVi.description, "en"), { text: "Tiếng Việt", lang: "vi" });
  assert.equal(pickText(null, "en"), null);
});

test("period nhận chuỗi hoặc đối tượng", () => {
  const [text, object, bad] = normalizeProjects([
    { name: "A", period: "2025" },
    { name: "B", period: { en: "May 2025", vi: "05/2025" } },
    { name: "C", period: 2025 },
  ]);
  assert.equal(pickText(text.period, "vi").text, "2025");
  assert.equal(pickText(text.period, "en").text, "2025");
  assert.equal(pickText(object.period, "vi").text, "05/2025");
  assert.equal(bad.period, null);
});

test("chỉ nhận link http và https", () => {
  const link = (value) => normalizeProjects([{ name: "A", link: value }])[0].link;
  assert.equal(link("https://example.com/a"), "https://example.com/a");
  assert.equal(link("http://example.com/a"), "http://example.com/a");
  for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "java\nscript:alert(1)", "data:text/html,x", "example.com", "", 5, null]) {
    assert.equal(link(bad), null);
  }
});

test("tech sai kiểu hoặc có phần tử hỏng thì lọc bỏ", () => {
  const tech = (value) => normalizeProjects([{ name: "A", tech: value }])[0].tech;
  assert.deepEqual(tech(["Cisco", "", 3, null, " AWS "]), ["Cisco", "AWS"]);
  assert.deepEqual(tech("Cisco"), []);
});

test("tải lỗi, sai cú pháp hoặc quá giờ trả về rỗng", async (t) => {
  const reply = (body, status = 200) => async () => new Response(body, { status });
  const mock = t.mock.method(globalThis, "fetch", reply('[{"name":"A"}]'));
  assert.equal((await loadProjects("x")).length, 1);
  mock.mock.mockImplementation(reply('[{"name":"A"},]'));
  assert.deepEqual(await loadProjects("x"), []);
  mock.mock.mockImplementation(reply("[]", 404));
  assert.deepEqual(await loadProjects("x"), []);
  mock.mock.mockImplementation(async () => { throw new TypeError("offline"); });
  assert.deepEqual(await loadProjects("x"), []);
  mock.mock.mockImplementation((url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  }));
  assert.deepEqual(await loadProjects("x", 20), []);
});

test("projects.json là mảng hợp lệ và không mục nào bị bỏ qua", () => {
  const raw = JSON.parse(readFileSync(new URL("../projects.json", import.meta.url), "utf8"));
  assert.ok(Array.isArray(raw));
  assert.equal(normalizeProjects(raw).length, raw.flat().length);
});
