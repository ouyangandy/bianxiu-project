import { artPath } from "../data/seed.js";

let dbPromise;
function database() {
  if (!dbPromise)
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open("bianxiu-images", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("images");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  return dbPromise;
}
async function operation(mode, fn) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("images", mode),
      req = fn(tx.objectStore("images"));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error || Error("图片操作失败"));
  });
}
async function validateImage(blob) {
  if (
    !(blob instanceof Blob) ||
    !["image/png", "image/jpeg", "image/webp"].includes(blob.type) ||
    blob.size > 10 * 1024 * 1024 ||
    !blob.size
  )
    throw Error("请选择不超过 10 MB 的 PNG、JPEG 或 WebP 图片");
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
  } catch {
    throw Error("无法解码此图片，请重新选择");
  } finally {
    URL.revokeObjectURL(url);
  }
}
const media = {
  get: (id) => operation("readonly", (s) => s.get(id)),
  put: (id, blob) => operation("readwrite", (s) => s.put(blob, id)),
  remove: (id) => operation("readwrite", (s) => s.delete(id)),
  keys: () => operation("readonly", (s) => s.getAllKeys()),
};
async function cleanImages(data) {
  const keep = new Set(data.artworks.map((w) => w.image));
  for (const k of await media.keys()) if (!keep.has(k)) await media.remove(k);
}
let urls = [];
async function hydrate(root = document) {
  const current = urls;
  for (const img of root.querySelectorAll("img[data-image]")) {
    const id = img.dataset.image;
    if (id.startsWith("art:")) img.src = artPath(id.slice(4));
    else {
      try {
        const blob = await media.get(id);
        if (!blob) throw Error();
        if (!img.isConnected || urls !== current) continue;
        img.src = URL.createObjectURL(blob);
        urls.push(img.src);
      } catch {
        img.alt = "图片未能读取";
      }
    }
  }
}
function releaseImages() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
}

export { media, validateImage, cleanImages, hydrate, releaseImages };
