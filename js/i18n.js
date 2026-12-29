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

export function saveLang(getStorage, lang) {
  try {
    getStorage().setItem(LANG_KEY, pickLang(lang));
  } catch {
    // Không lưu được thì lần sau dùng mặc định.
  }
}
