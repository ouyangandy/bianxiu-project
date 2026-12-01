import { read, mutate, exclusive, commit } from "./storage.js";
import { media, validateImage } from "./media.js";
import { categories, boundFields } from "../data/seed.js";
import { activeIn, revokeIn } from "./certificates.js";

function fields(input) {
  const result = {};
  for (const [k, max] of Object.entries({
    title: 80,
    author: 50,
    category: 20,
    size: 100,
    material: 100,
    description: 3000,
  })) {
    result[k] = String(input[k] ?? "").trim();
    if (!result[k] || result[k].length > max)
      throw Error("请完整填写作品档案，并检查字段长度");
  }
  result.year = Number(input.year);
  if (
    !Number.isInteger(result.year) ||
    result.year < 1 ||
    result.year > new Date().getFullYear()
  )
    throw Error("请输入有效创作年份");
  if (!categories.includes(result.category)) throw Error("作品分类无效");
  return result;
}
const list = () =>
  read()
    .artworks.filter((w) => w.status !== "已归档")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const works = {
  list,
  publicList: () => list().filter((w) => w.status === "已发布"),
  get: (id) => read().artworks.find((w) => w.id === id),
  async save(input, { id, revision, file, allowRevoke = false } = {}) {
    const clean = fields(input);
    if (file) await validateImage(file);
    return exclusive(async () => {
      const d = read(),
        w = id ? d.artworks.find((x) => x.id === id) : null;
      if (id && (!w || w.status === "已归档" || w.revision !== revision))
        throw Error("档案已变更，请重新打开编辑页");
      if (!file && !w?.image) throw Error("请选择作品图片");
      const c = activeIn(d, id);
      if (c && boundFields.some((k) => clean[k] !== w[k])) {
        if (!allowRevoke) throw Error("修改绑定信息前须确认撤销证书");
        revokeIn(d, c);
      }
      const old = w?.image;
      const newId = file ? "upload:" + crypto.randomUUID() : old;
      if (file) await media.put(newId, file);
      const next = {
        ...(w || {
          id: crypto.randomUUID(),
          status: "草稿",
          createdAt: new Date().toISOString(),
        }),
        ...clean,
        image: newId,
        revision: (w?.revision || 0) + 1,
        updatedAt: new Date().toISOString(),
      };
      if (w) Object.assign(w, next);
      else d.artworks.unshift(next);
      try {
        commit(d);
      } catch (e) {
        if (file) await media.remove(newId);
        throw e;
      }
      if (
        file &&
        old?.startsWith("upload:") &&
        !d.artworks.some((x) => x.image === old)
      )
        await media.remove(old).catch(() => {});
      return next;
    });
  },
  publish: (id) =>
    mutate((d) => {
      const w = d.artworks.find((x) => x.id === id && x.status !== "已归档");
      if (!w || !activeIn(d, id)) throw Error("发布前请先签发有效证书");
      w.status = "已发布";
      w.revision++;
    }),
  withdraw: (id) =>
    mutate((d) => {
      const w = d.artworks.find((x) => x.id === id);
      if (w?.status !== "已发布") throw Error("作品当前未发布");
      w.status = "已下架";
      w.revision++;
    }),
  remove: (id) =>
    exclusive(async () => {
      const d = read();
      if (activeIn(d, id)) throw Error("作品持有有效证书，无法删除");
      const w = d.artworks.find((x) => x.id === id);
      if (!w) throw Error("作品不存在");
      if (d.certificates.some((c) => c.artworkId === id)) {
        w.status = "已归档";
        w.revision++;
      } else d.artworks = d.artworks.filter((x) => x.id !== id);
      commit(d);
      if (
        w.image.startsWith("upload:") &&
        !d.artworks.some((x) => x.image === w.image)
      )
        await media.remove(w.image).catch(() => {});
    }),
};

export { works, fields };
