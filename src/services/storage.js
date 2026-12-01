import { createSeed } from "../data/seed.js";

const KEY = "bianxiu.museum.v1";
const lock = "bianxiu.museum.write";
function read() {
  const raw = localStorage.getItem(KEY);
  if (raw === null) throw Error("本机档案尚未初始化，请刷新页面");
  const data = JSON.parse(raw);
  if (
    data.version !== 1 ||
    !Array.isArray(data.artworks) ||
    !Array.isArray(data.certificates)
  )
    throw Error("本机档案版本或格式无法读取");
  return data;
}
function exclusive(fn) {
  if (!navigator.locks)
    throw Error("请通过 localhost 或 HTTPS 打开，以安全保存本机档案");
  return navigator.locks.request(lock, fn);
}
async function initialize() {
  await exclusive(() => {
    if (localStorage.getItem(KEY) === null)
      localStorage.setItem(KEY, JSON.stringify(createSeed()));
    read();
  });
}
function commit(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}
function mutate(fn) {
  return exclusive(async () => {
    const data = read();
    const result = await fn(data);
    commit(data);
    return result;
  });
}

export { KEY, read, initialize, exclusive, commit, mutate };
