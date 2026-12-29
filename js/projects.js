const LANGS = ["en", "vi"];

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// Nhận chuỗi hoặc {en, vi}; trả về object chỉ gồm ngôn ngữ có chữ, hoặc null.
function cleanLocalized(value) {
  if (typeof value === "string") {
    const text = cleanText(value);
    return text ? { en: text, vi: text } : null;
  }
  if (!value || typeof value !== "object") return null;
  const result = {};
  for (const lang of LANGS) {
    const text = cleanText(value[lang]);
    if (text) result[lang] = text;
  }
  return Object.keys(result).length ? result : null;
}

function cleanLink(value) {
  try {
    const url = new URL(cleanText(value));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function normalizeProjects(raw) {
  if (!Array.isArray(raw)) return [];
  // flat(): chép cả khối [ ... ] vào giữa ngoặc có sẵn thì mảng bị lồng một cấp.
  return raw
    .flat()
    .filter((item) => item && cleanText(item.name))
    .map((item) => ({
      name: cleanText(item.name),
      description: cleanLocalized(item.description),
      tech: Array.isArray(item.tech) ? item.tech.map(cleanText).filter(Boolean) : [],
      period: cleanLocalized(item.period),
      link: cleanLink(item.link),
    }));
}

// Thiếu ngôn ngữ đang chọn thì dùng bản còn lại; kèm lang để trình đọc màn hình đọc đúng giọng.
export function pickText(localized, lang) {
  if (!localized) return null;
  const used = localized[lang] ? lang : LANGS.find((code) => localized[code]);
  return used ? { text: localized[used], lang: used } : null;
}

export async function loadProjects(url, timeoutMs = 5000) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const response = await fetch(url, { cache: "no-cache", signal: abort.signal });
    return response.ok ? normalizeProjects(await response.json()) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
