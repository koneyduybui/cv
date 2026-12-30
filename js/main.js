import { STRINGS, initialLang, langOfUrl, saveLang, urlForLang } from "./i18n.js";
import { loadProjects, pickText } from "./projects.js";

const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const getStorage = () => window.localStorage;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Ngôn ngữ ---------- */

let lang = initialLang(location.search, getStorage);
let projects = null;

function applyLang() {
  const strings = STRINGS[lang];
  root.lang = lang;
  document.title = strings.title;
  $('meta[name="description"]').content = strings.description;
  for (const button of $$("[data-set-lang]")) {
    button.setAttribute("aria-pressed", String(button.dataset.setLang === lang));
  }
  for (const link of $$("[data-pdf-en]")) {
    link.setAttribute("href", lang === "vi" ? link.dataset.pdfVi : link.dataset.pdfEn);
  }
  for (const element of $$("[data-label-en]")) {
    element.setAttribute("aria-label", lang === "vi" ? element.dataset.labelVi : element.dataset.labelEn);
  }
  if (projects) renderProjects();
}

for (const button of $$("[data-set-lang]")) {
  button.addEventListener("click", () => {
    if (button.dataset.setLang === lang) return;
    const restore = holdPosition();
    lang = button.dataset.setLang;
    saveLang(getStorage, lang);
    history.replaceState(history.state, "", urlForLang(location.href, lang));
    applyLang();
    restore();
    updateScroll();
  });
}

// Back và Forward trả lại địa chỉ cũ, có thể ghi ngôn ngữ khác với ngôn ngữ đang hiện.
addEventListener("popstate", () => {
  if (langOfUrl(location.search) !== lang) history.replaceState(history.state, "", urlForLang(location.href, lang));
});

/* ---------- Giữ chỗ đang đọc khi đổi ngôn ngữ ---------- */

// Tìm phần tử tương ứng sau khi đổi ngôn ngữ: thẻ dự án được dựng lại, đoạn riêng từng ngôn ngữ có bản đôi.
function counterpart(element) {
  const list = $("#project-list");
  if (list.contains(element) && element !== list) {
    const path = [];
    for (let node = element; node !== list; node = node.parentElement) {
      path.unshift([...node.parentElement.children].indexOf(node));
    }
    return () => path.reduce((node, index) => node?.children[index], list);
  }
  const block = element.closest("[data-l]");
  if (!block) return () => element;
  const index = [...block.children].indexOf(element);
  return () => {
    const twin = block.parentElement.querySelector(`:scope > [data-l="${lang}"]`);
    return element === block ? twin : twin?.children[index];
  };
}

function holdPosition() {
  const headerBottom = siteHeader.getBoundingClientRect().bottom;
  let anchor = null;
  let anchorTop = 0;
  for (const element of $$("main :is(h1, h2, h3, p, li)")) {
    const box = element.getBoundingClientRect();
    if (!box.height || box.bottom <= headerBottom) continue;
    // Lấy phần tử đầu tiên bắt đầu dưới header; không có thì lấy đoạn dài đang phủ màn hình.
    if (!anchor || (anchorTop < headerBottom && box.top < innerHeight)) {
      anchor = element;
      anchorTop = box.top;
    }
    if (anchorTop >= headerBottom) break;
  }
  if (!anchor || scrollY === 0) return () => {};
  const find = counterpart(anchor);
  const align = () => {
    const target = find();
    if (target) scrollBy({ top: target.getBoundingClientRect().top - anchorTop, behavior: "instant" });
  };
  return () => {
    root.style.overflowAnchor = "none"; // tránh trình duyệt tự bù thêm lần nữa
    align();
    const settledAt = scrollY;
    // Lần đầu sang tiếng Việt còn tải thêm font, chữ có thể xuống dòng lại.
    document.fonts.ready.then(() => {
      if (Math.abs(scrollY - settledAt) < 1) align();
      root.style.overflowAnchor = "";
    });
  };
}

/* ---------- Dự án ---------- */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function localizedEl(tag, className, localized) {
  const picked = pickText(localized, lang);
  if (!picked) return null;
  const node = el(tag, className, picked.text);
  if (picked.lang !== lang) node.lang = picked.lang;
  return node;
}

function projectCard(project) {
  const card = el("li", "project");
  const parts = [
    el("h3", "", project.name),
    localizedEl("p", "project-period", project.period),
    localizedEl("p", "project-description", project.description),
  ];
  if (project.tech.length) {
    const chips = el("ul", "chips");
    chips.append(...project.tech.map((name) => el("li", "", name)));
    parts.push(chips);
  }
  if (project.link) {
    const link = el("a", "project-link", STRINGS[lang].viewProject);
    link.href = project.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(el("span", "visually-hidden", `: ${project.name} ${STRINGS[lang].newTab}`));
    parts.push(link);
  }
  card.append(...parts.filter(Boolean));
  return card;
}

function renderProjects() {
  $("#project-list").replaceChildren(...projects.map(projectCard));
  // Không có dự án hợp lệ thì ẩn cả mục, kéo theo chấm trên đường tuyến, và link ở hai nav.
  $("#projects").hidden = !projects.length;
  for (const link of $$('a[href="#projects"]')) link.parentElement.hidden = !projects.length;
}

/* ---------- Menu điện thoại ---------- */

const menuButton = $("#menu-button");
const siteHeader = $(".site-header");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  siteHeader.classList.toggle("menu-open", open);
}

const isMenuOpen = () => menuButton.getAttribute("aria-expanded") === "true";

menuButton.addEventListener("click", () => setMenu(!isMenuOpen()));
$("#site-menu").addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && isMenuOpen()) {
    setMenu(false);
    menuButton.focus();
  }
});
// Chạm (pointerdown, vì iOS Safari có thể không phát click trên nền) hoặc chuyển focus ra ngoài thì đóng, để menu không che phần tử đang focus.
for (const type of ["pointerdown", "focusin"]) {
  document.addEventListener(type, (event) => {
    if (isMenuOpen() && !event.target.closest("#site-menu, #menu-button")) setMenu(false);
  });
}

/* ---------- Mục đang xem và đường tuyến ---------- */

const navLinks = $$(".site-nav a, #site-menu nav a");
const route = $("#route");
const routeTag = $("#route-tag");
const routeStops = $$(".route-stop");
const isVisible = (element) => element.getClientRects().length > 0;

function updateScroll() {
  const line = innerHeight * 0.4;
  const atEnd = scrollY + innerHeight >= root.scrollHeight - 2;
  const targets = [...new Set(navLinks.map((link) => link.hash))].filter((hash) => isVisible($(hash)));
  const passed = atEnd ? targets : targets.filter((hash) => $(hash).getBoundingClientRect().top <= line);
  // Hết trang thì mục vừa chọn có thể không lên tới đầu màn hình; vẫn tô sáng nó nếu còn thấy tiêu đề.
  const chosen = atEnd && targets.find((hash) => hash === location.hash && $(hash).getBoundingClientRect().top >= 0);
  const current = chosen || passed.pop();
  for (const link of navLinks) {
    if (link.hash === current) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }

  if (!routeTag.offsetParent) return;
  const top = route.getBoundingClientRect().top;
  const stops = routeStops.filter(isVisible).map((stop) => {
    const box = stop.getBoundingClientRect();
    return box.top + box.height / 2 - top;
  });
  const first = stops[0];
  const last = stops[stops.length - 1];
  let y = atEnd ? last : Math.min(Math.max(line - top, first), last);
  // Giảm chuyển động: thẻ nhảy thẳng tới chấm gần nhất phía trên thay vì trượt.
  if (reducedMotion.matches) y = stops.filter((stop) => stop <= y).pop() ?? first;
  routeTag.style.transform = `translateY(${y}px)`;
}

let scrollQueued = false;
function queueScrollUpdate() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(() => {
    scrollQueued = false;
    updateScroll();
  });
}
addEventListener("scroll", queueScrollUpdate, { passive: true });
addEventListener("hashchange", queueScrollUpdate); // chọn mục khác khi đang ở cuối trang thì không có sự kiện scroll
new ResizeObserver(queueScrollUpdate).observe(document.body);
new ResizeObserver(() => {
  root.style.setProperty("--header-now", `${siteHeader.offsetHeight}px`);
}).observe(siteHeader);

/* ---------- Cảnh 3D ---------- */

const stage = $("#stage");
const motionButton = $("#motion-button");

async function startScene() {
  const canvas = $("#scene");
  const compact = matchMedia("(max-width: 63.99em)").matches;
  try {
    // Xin context trước: không có WebGL thì khỏi tải Three.js.
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
    if (!context) return;
    const { createScene } = await import("./scene.js");
    let playing = true;
    let canMove = true;
    const syncButton = () => {
      motionButton.hidden = !canMove || reducedMotion.matches;
      motionButton.dataset.playing = String(playing);
    };
    let lost = false;
    const scene = await createScene({
      canvas,
      context,
      compact,
      hero: $("#hero"),
      reduced: reducedMotion.matches,
      onFreeze() {
        canMove = false;
        syncButton();
      },
      onLost() {
        lost = true;
        canMove = false;
        delete stage.dataset.ready;
        syncButton();
      },
    });
    motionButton.addEventListener("click", () => {
      playing = !playing;
      scene.setPlaying(playing);
      syncButton();
    });
    reducedMotion.addEventListener("change", () => {
      scene.setReduced(reducedMotion.matches);
      syncButton();
    });
    if (!lost) stage.dataset.ready = "true";
    syncButton();
  } catch {
    // Giữ hình SVG tĩnh.
    delete stage.dataset.ready;
    motionButton.hidden = true;
  }
}

function whenIdle(callback) {
  if ("requestIdleCallback" in window) requestIdleCallback(callback, { timeout: 2000 });
  else setTimeout(callback, 200);
}

/* ---------- Mở link có #mục ---------- */

// Script trong head của index.html theo dõi xem người xem đã tự cuộn chưa; xem giải thích ở đó.
const follow = window.hashFollow;

function settleHash() {
  // Đã cuộn khỏi chỗ vừa đặt nhưng sự kiện scroll chưa kịp phát.
  if (follow.active && follow.y !== null) follow.check();
  if (!follow.active) return;
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  follow.y = scrollY;
}

/* ---------- Giữ vị trí khi tải lại ---------- */

// Chrome lưu vị trí kèm phần tử neo; tải lại thì nó cuộn theo neo khi trang mới dựng một phần nên dừng gần đầu trang.
// Tắt neo lúc rời trang để Chrome chỉ lưu số đo cuộn.
addEventListener("pagehide", () => {
  root.style.overflowAnchor = "none";
  root.getBoundingClientRect(); // buộc áp dụng ngay, trước khi vị trí được lưu
});
addEventListener("pageshow", (event) => {
  if (event.persisted) root.style.overflowAnchor = "";
});

/* ---------- Khởi động ---------- */

const pageLoaded = new Promise((resolve) => {
  if (document.readyState === "complete") resolve();
  else addEventListener("load", resolve, { once: true });
});

applyLang();
updateScroll();
settleHash();

const layoutSettled = pageLoaded.then(() => document.fonts.ready).then(() => {
  settleHash();
  root.classList.add("smooth");
});
const projectsSettled = loadProjects("./projects.json").then((loaded) => {
  // Xét trước khi dựng thẻ: dựng xong trang dài ra, không còn biết vị trí cũ do ai đặt.
  if (follow.active) follow.check();
  projects = loaded;
  renderProjects();
  settleHash();
  updateScroll();
});
Promise.all([layoutSettled, projectsSettled]).then(follow.stop);
pageLoaded.then(() => whenIdle(startScene));
