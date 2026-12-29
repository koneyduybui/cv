export const LANG_KEY = "cv-lang";

export const STRINGS = {
  en: {
    title: "Bui Le Ngoc Duy – IT Engineer",
    description: "IT engineer working on airport network infrastructure in Vietnam.",
    viewProject: "View project",
    newTab: "(opens in a new tab)",
  },
  vi: {
    title: "Bùi Lê Ngọc Duy – Kỹ sư CNTT",
    description: "Kỹ sư CNTT làm hạ tầng mạng sân bay tại Việt Nam.",
    viewProject: "Xem dự án",
    newTab: "(mở trong tab mới)",
  },
};

export function pickLang(value) {
  return value === "vi" ? "vi" : "en";
}

// getStorage là hàm vì chỉ riêng việc truy cập window.localStorage cũng có thể ném lỗi khi bị chặn.
export function readLang(getStorage) {
  try {
    return pickLang(getStorage().getItem(LANG_KEY));
  } catch {
    return "en";
  }
}

// Ngôn ngữ ghi trên URL (?lang=vi, ?lang=en); giá trị khác coi như không có.
export function langFromSearch(search) {
  const value = new URLSearchParams(search).get("lang");
  return value === "vi" || value === "en" ? value : null;
}

// Ngôn ngữ mà địa chỉ thể hiện: không ghi gì là tiếng Anh, khớp urlForLang.
export function langOfUrl(search) {
  return langFromSearch(search) ?? "en";
}

// URL thắng lựa chọn đã lưu, nhưng không ghi đè nó.
export function initialLang(search, getStorage) {
  return langFromSearch(search) ?? readLang(getStorage);
}

// Địa chỉ để chép gửi đi đúng ngôn ngữ: tiếng Việt có ?lang=vi, tiếng Anh là mặc định nên bỏ tham số.
export function urlForLang(href, lang) {
  const url = new URL(href);
  if (lang === "vi") url.searchParams.set("lang", "vi");
  else url.searchParams.delete("lang");
  return url.href;
}

export function saveLang(getStorage, lang) {
  try {
    getStorage().setItem(LANG_KEY, pickLang(lang));
  } catch {
    // Không lưu được thì lần sau dùng mặc định.
  }
}
