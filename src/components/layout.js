import { icon, link } from "./ui.js";

const pub = [
  ["/", "首页"],
  ["/culture", "汴绣文化"],
  ["/works", "作品展厅"],
  ["/verify", "证书查验"],
  ["/about", "关于平台"],
];
const adm = [
  ["/admin", "grid", "数据工作台"],
  ["/admin/works", "archive", "作品管理"],
  ["/admin/register", "edit", "作品登记"],
  ["/admin/certificates", "seal", "证书管理"],
  ["/admin/data", "info", "数据维护"],
];
const brand = () =>
  `<a class="brand" href="#/"><img src="./assets/seal.svg" alt=""><span><b>汴绣数字文化馆</b><small>BIAN EMBROIDERY MUSEUM</small></span></a>`;
function active(route, p) {
  return route === p ||
    (p !== "/" && p !== "/admin" && route.startsWith(p + "/"))
    ? ' aria-current="page"'
    : "";
}
function layout(path, content) {
  if (path.startsWith("/admin"))
    return `<div class="admin"><aside>${brand()}<p class="asidecaption">馆务管理</p><nav>${adm.map(([p, i, n]) => `<a href="#${p}"${active(path, p)}>${icon(i)}${n}</a>`).join("")}</nav><a class="back" href="#/">${icon("external")} 返回展馆</a></aside><div class="adminbody"><header class="admintop"><strong>汴绣数字文化管理平台</strong><span>本地演示环境</span></header><main id="main" class="adminmain">${content}</main></div></div>`;
  return `<header class="publichead"><div class="navwrap">${brand()}<nav id="publicnav">${pub.map(([p, n]) => `<a href="#${p}"${active(path, p)}>${n}</a>`).join("")}</nav><div class="headtools">${link("/admin", icon("grid") + " 管理工作台", "adminlink")}<button class="menutoggle" aria-label="打开导航" aria-expanded="false">${icon("menu")}</button></div></div></header><main id="main">${content}</main><footer><div>${brand()}<p>非遗汴绣数字文化管理平台</p></div><p>本地模拟系统 · 证书仅作演示<br>展品示意图均为本地设计素材</p></footer>`;
}

export { layout };
