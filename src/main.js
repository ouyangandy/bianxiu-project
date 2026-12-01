import "./styles/site.css";
import { route } from "./router.js";
import { layout } from "./components/layout.js";
import { esc, link, date, toast, modal } from "./components/ui.js";
import { mountHomeCarousel } from "./components/home-carousel.js";
import { boundFields } from "./data/seed.js";
import { works } from "./services/artworks.js";
import { certificates } from "./services/certificates.js";
import { releaseImages, hydrate, validateImage } from "./services/media.js";
import { backup, restore, prepare, reset } from "./services/maintenance.js";
import { initialize, KEY } from "./services/storage.js";
import { exhibitImg } from "./pages/public/pages.js";

const app = document.querySelector("#app");
let dirty = false,
  lastHash = "",
  previewUrl = "",
  fileToken = 0;
let unmountCarousel;
const galleryPositions = new Map();
window.addEventListener(
  "scroll",
  () => {
    if (location.hash === lastHash && /^#\/works(?:\?|$)/.test(lastHash)) {
      galleryPositions.set(lastHash, window.scrollY);
    }
  },
  { passive: true },
);
function render(scroll = false) {
  try {
    unmountCarousel?.();
    unmountCarousel = undefined;
    const prev = lastHash;
    const { path, body } = route();
    lastHash = location.hash;
    dirty = false;
    fileToken++;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    releaseImages();
    app.innerHTML = layout(path, body);
    if (path === "/") unmountCarousel = mountHomeCarousel(app.querySelector(".hero"));
    hydrate(app);
    if (/^\/works\/[\w-]+$/.test(path)) {
      if (/^#\/works(?:\?|$)/.test(prev)) {
        history.replaceState({ ...history.state, galleryHash: prev }, "");
      }
      const crumb = app.querySelector(".crumb a");
      if (crumb && /^#\/works(?:\?|$)/.test(history.state?.galleryHash || "")) {
        crumb.href = history.state.galleryHash;
      }
    }
    const top = app.querySelector("h1");
    document.title =
      (path === "/" ? "首页" : top?.textContent || "档案") +
      " · 汴绣数字文化馆";
    if (scroll) {
      if (
        path === "/" &&
        lastHash.includes("category=") &&
        (prev === "" || prev.startsWith("#/"))
      )
        document.querySelector("#collection")?.scrollIntoView();
      else if (path === "/works" && /^#\/works\/[\w-]+$/.test(prev))
        window.scrollTo(0, galleryPositions.get(lastHash) || 0);
      else window.scrollTo(0, 0);
    }
  } catch (e) {
    app.innerHTML = `<main class="wrap innerpage"><h1>档案暂时无法读取</h1><p>${esc(e.message)}</p><button class="btn" data-op="retry">重试</button></main>`;
  }
}
async function boot() {
  try {
    await initialize();
    render(true);
  } catch (e) {
    app.innerHTML = `<main class="wrap innerpage"><h1>本地展馆未能打开</h1><p>${esc(e.message)}</p><button class="btn" data-op="retry">重试</button></main>`;
  }
}
window.addEventListener("hashchange", () => {
  if (
    dirty &&
    location.hash !== lastHash &&
    !confirm("有尚未保存的修改，确定离开？")
  ) {
    history.replaceState(null, "", lastHash);
    return;
  }
  render(true);
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === KEY || e.key === null) {
    if (document.querySelector("#editor"))
      toast("本机档案已更新，保存时将检查版本");
    else render();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.closest("#editor")) dirty = true;
});
document.addEventListener("change", async (e) => {
  const el = e.target;
  try {
    if (el.name === "photo") {
      const token = ++fileToken,
        preview = document.querySelector("#formpreview");
      el.setCustomValidity("");
      const file = el.files[0];
      if (!file) return;
      try {
        await validateImage(file);
      } catch (err) {
        if (token !== fileToken) return;
        el.setCustomValidity(err.message);
        el.reportValidity();
        throw err;
      }
      if (token !== fileToken) return;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      preview.src = previewUrl;
      preview.hidden = false;
    }
    if (el.id === "restorefile" && el.files[0]) {
      const pack = await prepare(el.files[0]);
      if (
        await modal(
          "覆盖当前档案？",
          `备份含 ${pack.data.artworks.length} 件作品、${pack.data.certificates.length} 条证书，恢复后将替换本机数据。`,
          "恢复备份",
        )
      ) {
        await restore(pack);
        render();
        toast("备份已恢复");
      }
      el.value = "";
    }
  } catch (err) {
    toast(err.message);
    if (el.id === "restorefile") el.value = "";
  }
});
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (f.closest("dialog")) return;
  e.preventDefault();
  if (f.dataset.search) {
    location.hash =
      f.dataset.search + "?" + new URLSearchParams(new FormData(f)).toString();
    return;
  }
  const btn = f.querySelector("button[type=submit],button:not([type])");
  if (btn?.disabled) return;
  if (btn) btn.disabled = true;
  try {
    if (f.id === "issueform") {
      const c = await certificates.issue(new FormData(f).get("id"));
      render();
      toast("已签发 " + c.no);
    }
    if (f.id === "editor") {
      const input = Object.fromEntries(new FormData(f)),
        id = f.dataset.id,
        w = id ? works.get(id) : null,
        changed =
          w &&
          boundFields.some((k) => String(w[k]) !== String(input[k]).trim());
      let allowRevoke = false;
      if (changed && certificates.active(id)) {
        allowRevoke = await modal(
          "修改证书绑定信息？",
          "保存后将撤销原证书，已发布作品会同步下架。",
          "确认保存",
        );
        if (!allowRevoke) return;
      }
      await works.save(input, {
        id,
        revision: Number(f.dataset.revision),
        file: input.photo?.size ? input.photo : null,
        allowRevoke,
      });
      dirty = false;
      location.hash = "/admin/works";
      toast("作品档案已保存");
    }
  } catch (err) {
    toast(err.message);
    const error = f.querySelector("#formerror");
    if (error) error.textContent = err.message;
  } finally {
    if (btn) btn.disabled = false;
  }
});
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button,[data-op]");
  if (!t) return;
  if (t.classList.contains("menutoggle")) {
    const nav = document.querySelector("#publicnav");
    nav.classList.toggle("open");
    t.setAttribute("aria-expanded", String(nav.classList.contains("open")));
    return;
  }
  if (t.dataset.zoom) {
    const w = works.get(t.dataset.zoom);
    if (w) {
      const closing = modal(w.title, exhibitImg(w, "enlarged"));
      await hydrate(document.querySelector("#dialog"));
      await closing;
    }
    return;
  }
  const { op, id } = t.dataset;
  if (!op) return;
  t.disabled = true;
  try {
    if (op === "retry") {
      await boot();
      return;
    }
    if (op === "copy-number") {
      await navigator.clipboard.writeText(id);
      t.textContent = "已复制";
      return;
    }
    if (op === "certificate") {
      const c = certificates.lookup(id);
      await modal(
        "模拟数字证书",
        `<h3>${esc(c.snapshot.title)}</h3><dl>${[
          ["证书编号", c.no],
          ["证书状态", c.status],
          ["创作者", c.snapshot.author],
          ["作品类别", c.snapshot.category],
          ["创作时间", c.snapshot.year],
          ["作品 ID", c.artworkId],
          ["签发日期", date(c.issuedAt)],
        ]
          .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`)
          .join(
            "",
          )}</dl><p class="muted">本地模拟证书，未进行区块链存证。</p><button type="button" class="action copy-number" data-op="copy-number" data-id="${esc(c.no)}">复制编号</button>${link("/verify?no=" + c.no, "前往公众查验", "textlink")}`,
      );
      return;
    }
    if (op === "backup") {
      const str = await backup(),
        url = URL.createObjectURL(
          new Blob([str], { type: "application/json" }),
        ),
        a = document.createElement("a");
      a.href = url;
      a.download =
        "汴绣数字文化馆备份-" + date(new Date().toISOString()) + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast("备份文件已生成");
      return;
    }
    const ask = {
      reset: [
        "恢复初始演示数据？",
        "当前档案、证书与上传图片将被替换。",
        "确认恢复",
      ],
      revoke: [
        "撤销此证书？",
        "旧编号将保留撤销记录，已发布的关联作品将同步下架。",
        "撤销证书",
      ],
      withdraw: [
        "下架此作品？",
        "作品将退出公开展厅，已有证书仍可查验。",
        "确认下架",
      ],
      remove: [
        t.textContent + "此作品？",
        "未签发过证书的档案将被删除；有签发历史的作品将归档。",
        "确认" + t.textContent,
      ],
    };
    if (ask[op] && !(await modal(...ask[op]))) return;
    const ops = {
      issue: () => certificates.issue(id),
      publish: () => works.publish(id),
      withdraw: () => works.withdraw(id),
      remove: () => works.remove(id),
      revoke: () => certificates.revoke(id),
      reset,
    };
    if (ops[op]) {
      await ops[op]();
      render();
      toast(
        {
          issue: "模拟证书已生成",
          publish: "作品已发布至展厅",
          withdraw: "作品已下架",
          remove: "作品档案已更新",
          revoke: "证书已撤销",
          reset: "已恢复初始演示数据",
        }[op],
      );
    }
  } catch (err) {
    toast(err.message);
  } finally {
    t.disabled = false;
  }
});
document.querySelector("#dialog").addEventListener("click", (e) => {
  if (e.target.closest("a[href]")) document.querySelector("#dialog").close();
});
boot();
