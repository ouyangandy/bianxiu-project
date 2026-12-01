import { artPath } from "../data/seed.js";
import { works } from "../services/artworks.js";
import { icon, link, modal, esc } from "./ui.js";

const slides = [
  {
    image: "hero", title: "青绿山水", genre: "山水长卷",
    detail: "这幅展馆主题长卷以青绿群山为主景。近处松枝斜出，江岸向远处收窄，层层山脊在浅金色的绢地上逐渐隐去。沿画面横向观看，可以看到石青、石绿与赭色交替出现，水面的留白将密集的山纹隔开。",
    focus: "从右侧松枝看向远山，比较近景轮廓与远峰淡色的变化。"
  },
  {
    image: "02", title: "牡丹春信", genre: "花鸟花卉", workId: "bx-work-002",
    detail: "红牡丹与浅色牡丹在枝叶间错落开放，细蝶停留在花丛之外。花头的暖色与叶片的冷绿形成对照，花瓣边缘明亮，花心的层次更深。",
    focus: "沿外瓣向花心细看，再比较轻盈的蝶翼与厚实的花瓣。"
  },
  {
    image: "03", title: "松鹤长春", genre: "花鸟翎毛", workId: "bx-work-003",
    detail: "两只白鹤在松枝之间舒展双翼，羽翼的浅色与墨绿底色形成鲜明对照。一侧密集的松针与另一侧展开的飞羽相呼应，枝干的斜势将视线引向空中。",
    focus: "顺着两只鹤的翼尖观看，比较长羽的排列与松针的放射形态。"
  }
];

function introduction(slide) {
  const work = slide.workId && works.publicList().find(
    item => item.id === slide.workId && item.image === "art:" + slide.image
  );
  const facts = work
    ? [["类别", work.category], ["作者", work.author], ["创作年份", work.year], ["尺寸", work.size], ["材料", work.material]]
    : [["题材", slide.genre]];
  const title = work?.title || slide.title;
  return modal(title, `<article class="hero-exhibit">
    <figure><img class="enlarged" src="${artPath(slide.image)}" alt="${esc(slide.title)}完整图"><figcaption>汴绣题材示意图</figcaption></figure>
    <div><h3>作品介绍</h3><p class="exhibit-description">${esc(work?.description || slide.detail)}</p>
    <dl>${facts.map(([key, value]) => `<dt>${key}</dt><dd>${esc(value)}</dd>`).join("")}</dl>
    <h3>赏析提示</h3><p>${esc(slide.focus)}</p>
    ${work ? link("/works/" + encodeURIComponent(work.id), "查看作品档案", "textlink") : ""}</div>
  </article>`);
}

export function homeCarousel() {
  return `<section class="wrap hero" aria-label="汴绣主题展览">
    <div class="herobg" aria-hidden="true">${slides.map(({image}, i) =>
      `<img src="${artPath(image)}" alt="" class="${i === 0 ? "current" : ""}" decoding="async">`
    ).join("")}</div>
    <div class="heroink"></div>
    <button type="button" class="hero-open" data-open-slide aria-label="查看青绿山水作品介绍"></button>
    <div class="hero-inner">
      <div class="hero-copy"><div class="eyebrow"><i></i>非遗数字文化展馆</div>
        <h1>一针一线<span class="stamp">汴绣</span><br>绣见千年</h1>
        <p>循着丝线的经纬，走进开封汴绣的山水人间。</p>
        <div class="actions">${link("/works", icon("mountain") + " 探索作品展厅", "btn hero-primary")}${link("/culture", icon("book") + " 了解汴绣", "btn hero-quiet")}</div>
      </div>
      <div class="hero-bottom">
        <div class="slide-controls">
          <button type="button" data-step="-1" aria-label="上一幅主题图">${icon("prev")}</button>
          <div class="slide-indicators" role="group" aria-label="选择主题图">
            ${slides.map(({title}, i) =>
              `<button type="button" data-slide="${i}" aria-label="切换至${esc(title)}"${i === 0 ? ' aria-current="true"' : ""}></button>`
            ).join("")}
          </div>
          <button type="button" data-step="1" aria-label="下一幅主题图">${icon("next")}</button>
          <button type="button" class="slide-play" data-toggle aria-label="暂停自动切换"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path class="pause-glyph" d="M4 2h3v12H4zm5 0h3v12H9z"/><path class="play-glyph" d="M4 2l9 6-9 6z"/></svg></button>
        </div>
        <button type="button" class="hero-caption" data-open-slide><span data-title>青绿山水</span><span class="hero-caption-action">作品介绍</span>${icon("next")}</button>
      </div>
    </div>
  </section>`;
}

export function mountHomeCarousel(hero) {
  let index = 0;
  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let viewing = false;
  let timer;
  let mounted = true;
  const toggle = hero.querySelector("[data-toggle]");
  const images = hero.querySelectorAll(".herobg img");
  const indicators = hero.querySelectorAll("[data-slide]");

  function select(next) {
    const previous = index;
    const selected = (next + slides.length) % slides.length;
    if (selected === previous) return;
    hero.dataset.direction = next > index ? "next" : "prev";
    index = selected;
    images.forEach((image, i) => {
      image.classList.toggle("leaving", i === previous);
      image.classList.toggle("current", i === index);
    });
    indicators[previous].removeAttribute("aria-current");
    indicators[index].setAttribute("aria-current", "true");
    hero.querySelector("[data-title]").textContent = slides[index].title;
    hero.querySelector(".hero-open").ariaLabel = "查看" + slides[index].title + "作品介绍";
  }

  function schedule() {
    clearTimeout(timer);
    toggle.dataset.paused = String(paused);
    toggle.ariaLabel = paused ? "恢复自动切换" : "暂停自动切换";
    toggle.title = toggle.ariaLabel;
    if (!mounted || paused || viewing || document.hidden) return;
    timer = setTimeout(() => {
      select(index + 1);
      schedule();
    }, 5500);
  }

  async function click(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-open-slide")) {
      viewing = true;
      schedule();
      await introduction(slides[index]);
      viewing = false;
    } else if (button.hasAttribute("data-step")) {
      select(index + Number(button.dataset.step));
    } else if (button.hasAttribute("data-slide")) {
      select(Number(button.dataset.slide));
    } else if (button === toggle) {
      paused = !paused;
    }
    schedule();
  }

  hero.addEventListener("click", click);
  document.addEventListener("visibilitychange", schedule);
  schedule();
  return () => {
    mounted = false;
    clearTimeout(timer);
    hero.removeEventListener("click", click);
    document.removeEventListener("visibilitychange", schedule);
    if (viewing) document.querySelector("#dialog").close();
  };
}
