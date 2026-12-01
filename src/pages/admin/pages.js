import {
  esc,
  icon,
  link,
  badge,
  empty,
  heading,
  date,
} from "../../components/ui.js";
import { works } from "../../services/artworks.js";
import { certificates } from "../../services/certificates.js";
import { categories } from "../../data/seed.js";
import { exhibitImg } from "../public/pages.js";

const adminHeading = (en, title, action = "") =>
  `<div class="adminheading">${heading(en, title)}${action}</div>`;
const registerLink = () =>
  link("/admin/register", icon("plus") + " 登记作品", "btn primary");
const option = (v, label, current) =>
  `<option value="${esc(v)}"${v === current ? " selected" : ""}>${esc(label)}</option>`;
const action = (type, id, label) =>
  `<button type="button" class="action" data-op="${type}" data-id="${esc(id)}">${label}</button>`;
function dashboard() {
  const all = works.list(),
    pub = works.publicList(),
    cert = certificates.list().filter((c) => c.status === "有效"),
    pending = cert.filter((c) => works.get(c.artworkId)?.status !== "已发布");
  return (
    adminHeading("MUSEUM OVERVIEW", "数据工作台", registerLink()) +
    `<div class="metrics">${[
      ["馆藏作品", all.length, "/admin/works"],
      ["已发布作品", pub.length, "/admin/works?status=已发布"],
      ["有效证书", cert.length, "/admin/certificates?status=有效"],
      ["持证待发布", pending.length, "/admin/works?status=持证待发布"],
    ]
      .map(([t, n, p]) => link(p, `<span>${t}</span><b>${n}</b>`))
      .join(
        "",
      )}</div><section class="panel"><h2>作品分类统计</h2><div class="bars">${categories
      .map((c) => {
        const n = all.filter((w) => w.category === c).length;
        return `<div><span>${c}</span><div><i style="width:${(100 * n) / Math.max(1, all.length)}%"></i></div><b>${n}</b></div>`;
      })
      .join(
        "",
      )}</div></section><section class="panel"><h2>最近登记</h2>${table(all.slice(0, 5), false)}</section>`
  );
}
function table(rows, controls = true) {
  if (!rows.length) return empty();
  return `<div class="tablewrap"><table><thead><tr><th>作品档案</th><th>作品类别</th><th>发布状态</th><th>证书状态</th><th>登记日期</th><th>操作</th></tr></thead><tbody>${rows
    .map((w) => {
      const c = certificates.active(w.id);
      return `<tr><td><div class="cellwork">${exhibitImg(w)}<div><b>${esc(w.title)}</b><small>${esc(w.author)}</small></div></div></td><td>${esc(w.category)}</td><td>${badge(w.status)}</td><td>${c ? "有效" : "无有效证书"}</td><td>${date(w.createdAt)}</td><td><div class="rowactions">${link("/admin/works/" + w.id + "/preview", "查看")}${controls ? [link("/admin/works/" + w.id + "/edit", "编辑"), c ? (w.status === "已发布" ? action("withdraw", w.id, "下架") : action("publish", w.id, "发布")) : action("issue", w.id, "签发"), !c ? action("remove", w.id, certificates.list().some((x) => x.artworkId === w.id) ? "归档" : "删除") : ""].join("") : ""}</div></td></tr>`;
    })
    .join("")}</tbody></table></div>`;
}
function management(p) {
  const q = p.get("q") || "",
    s = p.get("status") || "",
    c = p.get("category") || "";
  const rows = works
    .list()
    .filter(
      (w) =>
        (w.title + w.author).includes(q) &&
        (!c || w.category === c) &&
        (!s ||
          (s === "持证待发布"
            ? w.status !== "已发布" && certificates.active(w.id)
            : s === w.status)),
    );
  return (
    adminHeading("ARTWORK ARCHIVE", "作品管理", registerLink()) +
    `<section class="panel"><form data-search="/admin/works" class="filterbar"><label class="search">${icon("search")}<input name="q" value="${esc(q)}" placeholder="作品名称或作者" aria-label="作品名称或作者"></label><select name="category" aria-label="分类">${["", ...categories].map((v) => option(v, v || "全部分类", c)).join("")}</select><select name="status" aria-label="状态">${["", "草稿", "已发布", "已下架", "持证待发布"].map((v) => option(v, v || "全部状态", s)).join("")}</select><button class="btn">查询</button></form><p class="muted">共 ${rows.length} 件作品</p>${table(rows)}</section>`
  );
}
function editor(id) {
  const w = id ? works.get(id) : {};
  if (!w || w.status === "已归档") return empty("未找到可编辑的作品");
  const f = (name, title, max, type = "text") =>
    `<label>${title}<input required type="${type}" name="${name}" value="${esc(w[name])}" ${type === "number" ? `min="1" max="${new Date().getFullYear()}"` : `maxlength="${max}"`}></label>`;
  return (
    adminHeading("ARTWORK REGISTRATION", id ? "编辑作品" : "作品登记") +
    `<form id="editor" data-id="${esc(id)}" data-revision="${esc(w.revision)}" class="panel editor"><h2>作品档案</h2><div class="formgrid">${f("title", "作品名称", 80)}${f("author", "创作者", 50)}<label>作品类别<select required name="category"><option value="">请选择类别</option>${categories.map((c) => option(c, c, w.category)).join("")}</select></label>${f("year", "创作年份", 4, "number")}${f("size", "作品尺寸（含单位）", 100)}${f("material", "创作材料", 100)}</div><label>作品介绍<textarea name="description" required maxlength="3000" rows="4">${esc(w.description)}</textarea></label><h2>作品图片</h2><label class="upload">${icon("upload")} 选择作品图片<input type="file" name="photo" accept="image/png,image/jpeg,image/webp" ${w.image ? "" : "required"}></label><p class="muted">支持 JPG、PNG、WebP，单张不超过 10 MB。</p><img class="formpreview" id="formpreview" ${w.image ? `data-image="${esc(w.image)}"` : "hidden"} alt="作品图片预览">${id && certificates.active(id) ? '<p class="note">修改证书绑定字段会撤销原证书并下架作品。保存前会显示确认提示。</p>' : ""}<div id="formerror" role="alert"></div><div class="actions"><button class="btn primary">保存作品</button>${link("/admin/works", "取消", "btn")}</div></form>`
  );
}
function certAdmin(p) {
  const q = p.get("q") || "",
    s = p.get("status") || "",
    rows = certificates
      .list()
      .filter(
        (c) =>
          (c.no + c.snapshot.title).toLowerCase().includes(q.toLowerCase()) &&
          (!s || s === c.status),
      ),
    eligible = works.list().filter((w) => !certificates.active(w.id));
  return (
    adminHeading("CERTIFICATE REGISTRY", "证书管理") +
    `<section class="panel"><h2>签发模拟证书</h2><form id="issueform" class="filterbar"><select required aria-label="待签发作品" name="id"><option value="">${eligible.length ? "选择待签发作品" : "暂无待签发作品"}</option>${eligible.map((w) => option(w.id, w.title + " · " + w.author, "")).join("")}</select><button class="btn primary" ${eligible.length ? "" : "disabled"}>生成证书</button></form><p class="muted">仅在本机生成模拟编号，未进行区块链存证。</p></section><section class="panel"><form data-search="/admin/certificates" class="filterbar"><input name="q" value="${esc(q)}" placeholder="证书编号或作品名称" aria-label="证书编号或作品名称"><select name="status" aria-label="证书状态">${["", "有效", "已撤销"].map((v) => option(v, v || "全部状态", s)).join("")}</select><button class="btn">查询</button></form>${rows.length ? `<div class="tablewrap"><table><thead><tr><th>证书编号</th><th>作品名称</th><th>颁发时间</th><th>证书状态</th><th>操作</th></tr></thead><tbody>${rows.map((c) => `<tr><td class="mono">${esc(c.no)}</td><td>${esc(c.snapshot.title)}</td><td>${date(c.issuedAt)}</td><td>${badge(c.status)}</td><td><div class="rowactions">${action("certificate", c.no, "查看")}${c.status === "有效" ? action("revoke", c.no, "撤销") : ""}</div></td></tr>`).join("")}</tbody></table></div>` : empty("暂无符合条件的证书")}</section>`
  );
}
function maintenance() {
  return (
    adminHeading("LOCAL DATA", "数据维护") +
    `<section class="panel"><h2>本机数据</h2><p>当前有 ${works.list().length} 件在册作品、${certificates.list().length} 条签发记录。作品档案和证书保存在 localStorage，上传图片保存在 IndexedDB。</p><div class="actions"><button data-op="backup" class="btn">导出完整备份</button><label class="btn filelabel">导入备份<input id="restorefile" type="file" accept=".json,application/json"></label></div></section><section class="panel"><h2>恢复初始演示数据</h2><p>此操作将以初始图录替换当前作品与证书，并移除当前上传的图片。建议先导出完整备份。</p><button data-op="reset" class="btn danger">恢复演示数据</button></section>`
  );
}

export { dashboard, management, editor, certAdmin, maintenance };
