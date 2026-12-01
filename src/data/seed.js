const categories = ["山水", "花鸟", "人物", "纹样"];
const titles = [
  "千里江山",
  "牡丹春信",
  "松鹤长春",
  "汴水虹桥",
  "庭院仕女",
  "翠羽清荷",
  "喜上梅梢",
  "秋山渔隐",
  "金龙盘云",
  "竹林雅集",
  "祥云团花",
  "柳岸楼阁",
];
const descriptions = [
  "青绿群峰在绢地上层层推远。沿近岸松枝望去，一叶小舟点出江面的宽阔，山体的冷色与丝地的暖金相互衬托。",
  "朱红、粉白两色牡丹并置，花瓣由深而浅地铺开。翩飞的小蝶留在枝叶之外，让繁密的花头有了呼吸的空间。",
  "两只白鹤展开双翼，掠过墨绿色绣地。松针、金褐色枝干与羽翼的长线形成疏密对照。",
  "弧形木桥横跨河道，沿岸街市和往来舟船围绕桥身展开。细小人物串联起桥面、船头与水边的生活场景。",
  "庭院中的两位仕女倚石相对，圆扇与花枝穿插其间。衣纹以柔和的弧线表现，绢地的留白让人物神态更加清晰。",
  "一只翠鸟立于荷梗之上。白荷、粉苞和圆叶以轻浅色调铺陈，鸟羽鲜明的蓝色成为画面焦点。",
  "两只喜鹊落在斜伸的梅枝间。粗细交错的树枝托住粉红梅花，深色羽毛与浅金丝地相互映衬。",
  "红叶框出近岸，远山与江面渐次展开。小舟置于开阔水面，以静景衬出秋山的层次。",
  "金色游龙在深色底纹上回旋。鳞片、龙须与祥云采用不同方向的线条，呈现盘绕的动势。",
  "人物与竹影构成林下雅集的意境。观看时可先辨人物姿态，再沿竹枝寻找画面的留白。",
  "祥云与团花以环绕、重复的方式组织纹样。疏密交替的线条让中心图案与周围装饰彼此呼应。",
  "楼阁临水，柳岸与远景相接。清淡设色衬出屋檐和枝条的细部，呈现水畔园林的宁静。",
];
const types = [0, 1, 1, 0, 2, 1, 1, 0, 3, 2, 3, 0];
const artists = ["汴梁绣坊", "花间绣坊", "清和绣坊", "汴水工坊"];
const boundFields = ["title", "author", "category", "year"];
const snapshot = (w) => Object.fromEntries(boundFields.map((k) => [k, w[k]]));
const artPath = (name) =>
  `${import.meta.env?.BASE_URL || "./"}assets/art/${name}.jpg`;
function createSeed() {
  const artworks = titles.map((title, i) => ({
    id: "bx-work-" + String(i + 1).padStart(3, "0"),
    title,
    author: artists[i % 4],
    category: categories[types[i]],
    year: 2024 - (i % 5),
    size: ["68 × 42 cm", "48 × 48 cm", "52 × 72 cm"][i % 3],
    material: "真丝绣线、绢地",
    description: descriptions[i],
    image: "art:" + String(i + 1).padStart(2, "0"),
    status: i === 11 ? "草稿" : i === 10 ? "已下架" : "已发布",
    createdAt: `2025-06-${String(15 - i).padStart(2, "0")}T09:00:00.000Z`,
    revision: 1,
  }));
  const certs = artworks.slice(0, 11).map((w, i) => ({
    no: "BX-2025-" + String(100001 + i).padStart(12, "0"),
    artworkId: w.id,
    issuedAt: w.createdAt,
    status: i === 10 ? "已撤销" : "有效",
    ...(i === 10 ? { revokedAt: "2025-07-01T09:00:00.000Z" } : {}),
    mode: "local-simulation",
    snapshot: snapshot(w),
  }));
  return { version: 1, artworks, certificates: certs };
}

export { categories, createSeed, boundFields, snapshot, artPath };
