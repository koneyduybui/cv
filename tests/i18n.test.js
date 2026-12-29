import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LANG_KEY, STRINGS, pickLang, readLang, saveLang } from "../js/i18n.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const storageWith = (value) => ({ getItem: (key) => (key === LANG_KEY ? value : null) });
const blocked = () => { throw new Error("SecurityError"); };

test("mặc định tiếng Anh, chỉ nhận en và vi", () => {
  assert.equal(pickLang("vi"), "vi");
  for (const value of ["en", null, undefined, "", "fr", "VI"]) assert.equal(pickLang(value), "en");
});

test("đọc và lưu lựa chọn", () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(readLang(() => storage), "en");
  saveLang(() => storage, "vi");
  assert.equal(readLang(() => storage), "vi");
});

test("localStorage bị chặn thì dùng mặc định, không ném lỗi", () => {
  assert.equal(readLang(blocked), "en");
  assert.doesNotThrow(() => saveLang(blocked, "vi"));
});

test("script trong head chọn cùng ngôn ngữ với i18n.js", () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const run = (storage) => {
    const root = { lang: "en", classList: { add() {} } };
    new Function("document", "localStorage", script)({ documentElement: root }, storage);
    return root.lang;
  };
  for (const value of ["vi", "en", null, "fr"]) {
    assert.equal(run(storageWith(value)), readLang(() => storageWith(value)));
  }
  assert.equal(run({ getItem: blocked }), "en");
});

test("hai ngôn ngữ có đủ chuỗi, index.html đủ cặp en và vi", () => {
  assert.deepEqual(Object.keys(STRINGS.vi), Object.keys(STRINGS.en));
  const count = (lang) => html.split(`data-l="${lang}"`).length - 1;
  assert.ok(count("en") > 0);
  assert.equal(count("en"), count("vi"));
  assert.ok(html.includes(`<title>${STRINGS.en.title}</title>`));
});
