const shapes = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  seal: '<path d="m12 2 8 4v6c0 5-5 8-8 10-3-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>',
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
  mountain: '<path d="m2 20 7-14 5 9 3-6 5 11zM6 12l3 1 2-3"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  prev: '<path d="m14 5-7 7 7 7"/>',
  next: '<path d="m10 5 7 7-7 7"/>',
  edit: '<path d="m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  archive:
    '<rect x="3" y="5" width="18" height="4" rx="1"/><path d="M5 9v12h14V9m-10 4h6"/>',
  upload: '<path d="M12 16V3m-6 6 6-6 6 6M3 16v5h18v-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  external: '<path d="M14 3h7v7m0-7L10 14M11 5H4v15h15v-7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
};
function icon(name) {
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${shapes[name] || shapes.grid}</svg>`;
}
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const date = (v) => (v ? String(v).slice(0, 10) : "—");
const link = (path, label, cls = "") =>
  `<a class="${cls}" href="#${esc(path)}">${label}</a>`;
const badge = (s) =>
  `<span class="badge ${["已发布", "有效"].includes(s) ? "good" : ""}">${esc(s)}</span>`;
const empty = (s = "暂无符合条件的记录") =>
  `<div class="empty">${icon("archive")}<p>${esc(s)}</p></div>`;
const heading = (en, title, desc = "") =>
  `<div class="heading"><small>${esc(en)}</small><h1>${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ""}</div>`;
let timer;
function toast(msg) {
  const el = document.querySelector("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove("show"), 3500);
}
function modal(title, body, confirmLabel) {
  return new Promise((resolve) => {
    const el = document.querySelector("#dialog");
    el.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><div class="modalbody">${body}</div><div class="actions">${confirmLabel ? '<button value="cancel" class="btn">取消</button>' : ""}<button class="btn primary" value="ok">${esc(confirmLabel || "关闭")}</button></div></form>`;
    el.returnValue = "";
    el.onclose = () => resolve(el.returnValue === "ok");
    el.showModal();
  });
}

export { icon, esc, date, link, badge, empty, heading, toast, modal };
