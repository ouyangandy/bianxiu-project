import { read, exclusive, commit } from "./storage.js";
import { media, validateImage, cleanImages } from "./media.js";
import { fields } from "./artworks.js";
import { createSeed, boundFields } from "../data/seed.js";

const dataURL = (blob) =>
  new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => fail(r.error);
    r.readAsDataURL(blob);
  });
function backup() {
  return exclusive(async () => {
    const data = read(),
      images = {};
    for (const id of new Set(
      data.artworks.map((w) => w.image).filter((i) => i.startsWith("upload:")),
    )) {
      const blob = await media.get(id);
      if (!blob) throw Error("备份中止：所引用的图片缺失");
      images[id] = await dataURL(blob);
    }
    return JSON.stringify({ format: "bianxiu-backup", data, images });
  });
}
function validate(data) {
  if (
    data?.version !== 1 ||
    !Array.isArray(data.artworks) ||
    !Array.isArray(data.certificates)
  )
    throw Error("备份版本或数据格式无效");
  const ids = new Set(),
    numbers = new Set(),
    active = new Set();
  for (const w of data.artworks) {
    const clean = fields(w);
    if (
      Object.keys(clean).some((k) => clean[k] !== w[k]) ||
      !Number.isInteger(w.revision) ||
      w.revision < 1 ||
      typeof w.id !== "string" ||
      !/^[A-Za-z0-9-]{1,80}$/.test(w.id) ||
      ids.has(w.id) ||
      !["草稿", "已下架", "已发布", "已归档"].includes(w.status) ||
      !/^art:(0[1-9]|1[0-2])$|^upload:[a-f0-9-]{36}$/.test(w.image) ||
      typeof w.createdAt !== "string" ||
      isNaN(Date.parse(w.createdAt))
    )
      throw Error("作品数据无效");
    ids.add(w.id);
  }
  for (const c of data.certificates) {
    const w = data.artworks.find((a) => a.id === c.artworkId);
    if (
      !w ||
      !/^BX-\d{4}-[A-Z0-9]{12}$/.test(c.no) ||
      numbers.has(c.no) ||
      !["有效", "已撤销"].includes(c.status) ||
      c.mode !== "local-simulation" ||
      typeof c.issuedAt !== "string" ||
      isNaN(Date.parse(c.issuedAt)) ||
      !c.snapshot ||
      boundFields.some(
        (k) => !["string", "number"].includes(typeof c.snapshot[k]),
      )
    )
      throw Error("证书数据或关联无效");
    numbers.add(c.no);
    if (c.status === "有效") {
      if (
        active.has(w.id) ||
        w.status === "已归档" ||
        boundFields.some((k) => c.snapshot[k] !== w[k])
      )
        throw Error("证书与作品不一致");
      active.add(w.id);
    }
  }
  if (data.artworks.some((w) => w.status === "已发布" && !active.has(w.id)))
    throw Error("公开作品缺少有效证书");
}
async function prepare(file) {
  const obj = JSON.parse(await file.text());
  if (obj.format !== "bianxiu-backup") throw Error("请选择平台导出的备份");
  validate(obj.data);
  const assets = new Map();
  for (const id of new Set(
    obj.data.artworks
      .map((w) => w.image)
      .filter((x) => x.startsWith("upload:")),
  )) {
    const raw = obj.images?.[id];
    if (
      typeof raw !== "string" ||
      raw.length > 15e6 ||
      !/^data:image\/(jpeg|png|webp);base64,/.test(raw)
    )
      throw Error("备份缺少有效图片");
    const blob = await (await fetch(raw)).blob();
    await validateImage(blob);
    assets.set(id, blob);
  }
  return { data: obj.data, assets };
}
function restore({ data, assets }) {
  return exclusive(async () => {
    const fresh = [];
    try {
      for (const [old, blob] of assets) {
        const id = "upload:" + crypto.randomUUID();
        await media.put(id, blob);
        fresh.push(id);
        for (const w of data.artworks) if (w.image === old) w.image = id;
      }
      commit(data);
    } catch (e) {
      await Promise.all(fresh.map((k) => media.remove(k)));
      throw e;
    }
    await cleanImages(data);
  });
}
const reset = () => restore({ data: createSeed(), assets: new Map() });

export { backup, validate, prepare, restore, reset };
