import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LANG_KEY, STRINGS, initialLang, langFromSearch, langOfUrl, pickLang, readLang, saveLang, urlForLang } from "../js/i18n.js";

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

test("ngôn ngữ trên URL: chỉ nhận vi và en", () => {
  assert.equal(langFromSearch("?lang=vi"), "vi");
  assert.equal(langFromSearch("?x=1&lang=en"), "en");
  for (const search of ["", "?", "?lang=", "?lang=fr", "?lang=VI", "?language=vi"]) assert.equal(langFromSearch(search), null);
});

test("URL thắng lựa chọn đã lưu, giá trị lạ thì bỏ qua", () => {
  assert.equal(initialLang("?lang=vi", () => storageWith("en")), "vi");
  assert.equal(initialLang("?lang=en", () => storageWith("vi")), "en");
  assert.equal(initialLang("?lang=fr", () => storageWith("vi")), "vi");
  assert.equal(initialLang("", () => storageWith(null)), "en");
  assert.equal(initialLang("?lang=vi", blocked), "vi");
});

test("đổi ngôn ngữ cập nhật URL, giữ #mục và tham số khác", () => {
  const base = "https://example.com/cv/";
  assert.equal(urlForLang(`${base}#skills`, "vi"), `${base}?lang=vi#skills`);
  assert.equal(urlForLang(`${base}?lang=vi#skills`, "en"), `${base}#skills`);
  assert.equal(urlForLang(`${base}?a=1&lang=fr`, "vi"), `${base}?a=1&lang=vi`);
});

test("địa chỉ đổi theo ngôn ngữ nào thì thể hiện đúng ngôn ngữ đó", () => {
  for (const search of ["", "?lang=vi", "?lang=en", "?lang=fr", "?a=1&lang=vi"]) {
    for (const lang of ["en", "vi"]) {
      assert.equal(langOfUrl(new URL(urlForLang(`https://example.com/cv/${search}#skills`, lang)).search), lang, `${search} ${lang}`);
    }
  }
  assert.equal(langOfUrl("?lang=en"), "en");
});

test("script trong head chọn cùng ngôn ngữ với i18n.js", () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const run = (search, storage) => {
    const root = { lang: "en", classList: { add() {} } };
    new Function("document", "localStorage", "location", script)({ documentElement: root }, storage, { search });
    return root.lang;
  };
  for (const search of ["", "?lang=vi", "?lang=en", "?lang=fr", "?a=1&lang=vi"]) {
    for (const value of ["vi", "en", null, "fr"]) {
      const storage = storageWith(value);
      assert.equal(run(search, storage), initialLang(search, () => storage), `${search} ${value}`);
    }
    assert.equal(run(search, { getItem: blocked }), initialLang(search, blocked));
  }
});

test("hai ngôn ngữ có đủ chuỗi, index.html đủ cặp en và vi", () => {
  assert.deepEqual(Object.keys(STRINGS.vi), Object.keys(STRINGS.en));
  const count = (lang) => html.split(`data-l="${lang}"`).length - 1;
  assert.ok(count("en") > 0);
  assert.equal(count("en"), count("vi"));
  assert.ok(html.includes(`<title>${STRINGS.en.title}</title>`));
});
