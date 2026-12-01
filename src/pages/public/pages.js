import { homeCarousel } from "../../components/home-carousel.js";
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

const exhibitImg = (w, cls = "") =>
  `<img class="${cls}" data-image="${esc(w.image)}" alt="${esc(w.title)}" decoding="async">`;
function tile(w) {
  return `<a class="tile" href="#/works/${encodeURIComponent(w.id)}"><div class="artframe">${exhibitImg(w)}<span class="arttag">${esc(w.category)}</span></div><div class="tilebody"><h3>${esc(w.title)}</h3><p>${esc(w.author)}<i></i>${esc(w.year)} 年</p></div></a>`;
}
function chips(category, path, current = new URLSearchParams()) {
  const options = ["全部", ...categories].map((name) => {
    const params = new URLSearchParams(current);
    params.set("category", name);
    params.delete("page");
    return link(
      path + "?" + params,
      esc(name),
      name === category ? "selected" : "",
    );
  });
  return '<div class="chips">' + options.join("") + "</div>";
}
function home(params) {
  let cat = params.get("category") || "全部";
  const records = works.publicList();
  const shown = records
    .filter((w) => cat === "全部" || cat === w.category)
    .slice(0, 3);
  return `${homeCarousel()}
<section id="collection" class="wrap collection"><div class="sectionrow"><div><small class="overline"><i></i> CURATED COLLECTION</small><h2>馆藏精选</h2></div>${link("/works", "浏览全部作品", "textlink")}</div>${chips(cat, "/")}<div class="artgrid">${shown.map(tile).join("") || empty("此分类暂无公开展品")}</div></section>
<section class="wrap home-film" aria-labelledby="film-title">
  <div class="film-heading"><small class="overline"><i></i> MUSEUM FILM</small><h2 id="film-title">汴绣影像</h2></div>
  <div class="film-frame"><video controls autoplay muted playsinline loop preload="metadata" aria-label="汴绣影像"><source src="${new URL("../../../汴绣2.mp4", import.meta.url).href}" type="video/mp4">当前浏览器无法播放此视频。</video></div>
</section>
<section class="serviceband"><div class="wrap"><small class="overline"><i></i> MUSEUM SERVICES</small><h2>文化服务</h2><div class="services">${[
    ["/culture", "book", "汴绣文化", "从题材与针法，读懂一幅绣作。"],
    ["/verify", "seal", "数字证书查验", "凭编号查看作品档案与签发状态。"],
    ["/about", "info", "关于文化馆", "了解展馆与数字档案的使用方式。"],
  ]
    .map(([p, i, t, d]) =>
      link(p, `${icon(i)}<div><h3>${t}</h3><p>${d}</p></div>`),
    )
    .join("")}</div></div></section>`;
}
function gallery(params) {
  const cat = params.get("category") || "全部",
    q = params.get("q") || "",
    sort = params.get("sort") || "",
    all = works
      .publicList()
      .filter(
        (w) =>
          (cat === "全部" || w.category === cat) &&
          `${w.title} ${w.author}`.includes(q),
      );
  if (!sort) all.sort((a, b) => a.id.localeCompare(b.id));
  if (sort === "year") all.sort((a, b) => b.year - a.year);
  if (sort === "new")
    all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const page = Math.min(
    Math.max(1, Math.floor(Number(params.get("page"))) || 1),
    Math.max(1, Math.ceil(all.length / 9)),
  );
  return `<section class="wrap innerpage">${heading("THE COLLECTION", "作品展厅", "在山水、花鸟与人物之间，细赏丝线中的笔墨。")}<form class="filterbar" data-search="/works"><label class="search">${icon("search")}<input name="q" value="${esc(q)}" placeholder="搜索作品名称或作者" aria-label="搜索作品名称或作者"></label><input type="hidden" name="category" value="${esc(cat)}"><select aria-label="作品排序" name="sort"><option value="">图录顺序</option><option value="year" ${sort === "year" ? "selected" : ""}>创作年份从新到旧</option><option value="new" ${sort === "new" ? "selected" : ""}>最近登记</option></select><button class="btn primary">查询</button></form>${chips(cat, "/works", params)}<p class="muted">共 ${all.length} 件展品</p><div class="artgrid">${
    all
      .slice((page - 1) * 9, page * 9)
      .map(tile)
      .join("") ||
    empty("没有找到作品，请调整名称或分类") +
      link("/works", "清除筛选", "textlink clearfilter")
  }</div><div class="pages">${
    all.length > 9
      ? Array.from({ length: Math.ceil(all.length / 9) }, (_, i) => {
          const p = new URLSearchParams(params);
          p.set("page", i + 1);
          return link("/works?" + p, i + 1, page === i + 1 ? "selected" : "");
        }).join("")
      : ""
  }</div></section>`;
}
function detail(id, preview = false) {
  const w = preview
    ? works.get(id)
    : works.publicList().find((w) => w.id === id);
  if (!w) return missing();
  const c = certificates.active(id);
  return `<article class="wrap innerpage"><div class="crumb">${link(preview ? "/admin/works" : "/works", preview ? "作品管理" : "作品展厅")} / ${esc(w.title)}</div><div class="detailgrid"><figure><button class="zoom" data-zoom="${esc(w.id)}" aria-label="放大作品图">${exhibitImg(w)}</button><figcaption>${w.image.startsWith("upload:") ? "创作者上传作品图" : "本地设计 · 汴绣题材示意图"} · 点击图片放大</figcaption></figure><div><small class="overline">ARTWORK ARCHIVE</small><h1>${esc(w.title)}</h1>${badge(w.category)}<dl>${[
    ["作者", w.author],
    ["创作时间", w.year + " 年"],
    ["作品尺寸", w.size],
    ["创作材料", w.material],
  ]
    .map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`)
    .join(
      "",
    )}</dl><h3>作品介绍</h3><p class="longtext">${esc(w.description)}</p>${c ? link("/verify?no=" + encodeURIComponent(c.no), icon("seal") + " 查看模拟数字证书", "btn") : ""}</div></div></article>`;
}
function verify(params) {
  const no = params.get("no") || "",
    v = no ? certificates.lookup(no) : null;
  const sample = certificates.list().find((c) => c.status === "有效");
  return `<section class="wrap innerpage verify">${heading("CERTIFICATE VERIFICATION", "数字证书查验", "输入证书编号，查看关联作品及其签发记录。")}<div class="verifybox"><div class="verifyicon">${icon("seal")}</div><form data-search="/verify"><label for="verify-no">证书编号</label><div class="filterbar"><input required id="verify-no" name="no" value="${esc(no)}" placeholder="BX-年份-12位编号"><button class="btn primary">查验证书</button></div></form>${sample ? link("/verify?no=" + sample.no, "体验演示编号", "textlink") : ""}</div>${v ? `<section class="certsheet"><small class="overline">LOCAL DIGITAL CERTIFICATE</small><h2>${esc(v.snapshot.title)}</h2>${badge(v.status)}<dl>${[["证书编号", v.no], ["签发时间", date(v.issuedAt)], ["创作者", v.snapshot.author], ["分类", v.snapshot.category], ["创作年份", v.snapshot.year], ["作品 ID", v.artworkId], ["当前展示", works.get(v.artworkId)?.status || "已归档"], ...(v.revokedAt ? [["撤销日期", date(v.revokedAt)]] : [])].map(([k, x]) => `<dt>${k}</dt><dd>${esc(x)}</dd>`).join("")}</dl>${works.get(v.artworkId)?.status === "已发布" ? link("/works/" + v.artworkId, "浏览关联作品", "textlink") : ""}</section>` : no ? empty(/^BX-\d{4}-[A-Z0-9]{12}$/i.test(no.trim()) ? "本机未收录此编号" : "编号格式有误，请核对后重试") : ""}<p class="note">${icon("info")} 本地模拟证书，未进行区块链存证。查验范围为本浏览器保存的记录。</p></section>`;
}
function culture() {
  return `<article class="wrap innerpage">${heading("CULTURAL JOURNAL", "汴绣文化", "从一根丝线出发，观看开封刺绣的画意与手艺。")}<div class="journal"><div class="culture-art" role="img" aria-label="青绿山水题材示意图"></div><div>${[
    [
      "从汴京到开封",
      "汴绣得名于北宋都城汴京，即今天的河南开封。以绣线表现画意，是读懂这门手艺的一条线索。到了二十世纪九十年代，开封艺人又将人物肖像发展为新的创作方向。2008 年，汴绣入选第二批国家级非物质文化遗产名录。",
    ],
    [
      "从画稿到绣面",
      "构图、选线、配色与施针构成作品制作的重要环节。绣线的粗细、走向和密度影响色彩过渡，也让花瓣、羽毛与山石呈现不同质感。",
    ],
    [
      "记录与传承",
      "一件绣作的档案包含作者、创作时间、材料、尺寸与作品说明。将作品全貌和这些信息一起留下，能让后来观者在欣赏图像时，也读到创作背景。",
    ],
  ]
    .map(([t, p]) => `<section><h2>${t}</h2><p>${p}</p></section>`)
    .join(
      "",
    )}${link("/works", "进入作品展厅", "btn")}<p class="sourcelink"><a href="https://www.ihchina.cn/project_details/14179/" target="_blank" rel="noreferrer">史料来源 · 中国非物质文化遗产网《汴绣》</a></p></div></div></article>`;
}
function about() {
  return `<article class="wrap innerpage narrow">${heading("ABOUT THE MUSEUM", "关于平台", "非遗汴绣数字文化管理平台")}<div class="essay"><h2>一座可以参与的数字展馆</h2><p>公众可以浏览作品、阅读文化介绍，并凭编号查验作品的模拟数字证书。创作者可从“管理工作台”进入馆务空间，登记图像与资料、签发证书并发布展品。</p><h2>展品与图像</h2><p>初始图录中的作品档案、作者和证书均为演示数据，配图为本地设计的题材示意图。登记自己的作品后，可用实物照片建立新档案。</p><h2>本地演示环境</h2><p>本平台使用浏览器本地存储。数据只在当前浏览器与站点来源内共享，清除站点数据可能导致记录丢失。管理入口无身份认证，模拟证书未进行区块链存证。</p>${link("/admin", icon("grid") + " 进入管理工作台", "btn primary")}</div></article>`;
}
function missing() {
  return `<section class="wrap innerpage">${heading("ARCHIVE", "作品暂未公开或页面不存在")}${link("/works", "返回作品展厅", "btn")}</section>`;
}

export { home, gallery, detail, verify, culture, about, missing, exhibitImg };
