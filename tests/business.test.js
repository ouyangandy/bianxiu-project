import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { initialize, read } from "../src/services/storage.js";
import { works, fields } from "../src/services/artworks.js";
import { certificates } from "../src/services/certificates.js";
import { validate } from "../src/services/maintenance.js";

const values = new Map();
globalThis.localStorage = {
  getItem: (k) => values.get(k) ?? null,
  setItem: (k, v) => values.set(k, v),
};
let queue = Promise.resolve();
Object.defineProperty(navigator, "locks", {
  configurable: true,
  value: {
    request: (_key, fn) => {
      const next = queue.then(fn);
      queue = next.catch(() => {});
      return next;
    },
  },
});
beforeEach(async () => {
  values.clear();
  await initialize();
});
test("首次安装加载十二件作品，重复初始化不会覆盖已有变更", async () => {
  assert.equal(works.list().length, 12);
  await works.remove("bx-work-012");
  await initialize();
  assert.equal(works.list().length, 11);
});
test("草稿须先签发，发布后可查验；下架保留有效证书", async () => {
  const id = "bx-work-012";
  await assert.rejects(works.publish(id));
  const c = await certificates.issue(id);
  await works.publish(id);
  assert.ok(works.publicList().some((w) => w.id === id));
  assert.equal(
    certificates.lookup(" " + c.no.toLowerCase() + " ").artworkId,
    id,
  );
  await works.withdraw(id);
  assert.ok(!works.publicList().some((w) => w.id === id));
  assert.equal(certificates.lookup(c.no).status, "有效");
});
test("重复签发与删除保护，撤销同步下架，保留历史编号", async () => {
  const id = "bx-work-012";
  const [a, b] = await Promise.all([
    certificates.issue(id),
    certificates.issue(id),
  ]);
  assert.equal(a.no, b.no);
  await assert.rejects(works.remove(id));
  await works.publish(id);
  await certificates.revoke(a.no);
  assert.equal(works.get(id).status, "已下架");
  const c = await certificates.issue(id);
  assert.notEqual(c.no, a.no);
  assert.equal(certificates.lookup(a.no).status, "已撤销");
  await certificates.revoke(c.no);
  await works.remove(id);
  assert.equal(works.get(id).status, "已归档");
  assert.ok(!works.list().some((w) => w.id === id));
});
test("编辑关键字段必须确认重签，过期表单不能覆盖新档案", async () => {
  const id = "bx-work-001",
    w = works.get(id);
  const changes = { ...w, title: "新作品名" };
  await assert.rejects(works.save(changes, { id, revision: w.revision }));
  await works.save(changes, { id, revision: w.revision, allowRevoke: true });
  assert.equal(works.get(id).title, changes.title);
  assert.equal(certificates.active(id), undefined);
  await assert.rejects(works.save(w, { id, revision: w.revision }));
  assert.equal(
    certificates.list().find((x) => x.artworkId === id).snapshot.title,
    w.title,
  );
});
test("备份拒绝孤立证书、重复编号及缺少证书的公开作品", () => {
  const d = read();
  validate(d);
  const orphan = structuredClone(d);
  orphan.certificates[0].artworkId = "missing";
  assert.throws(() => validate(orphan));
  const dup = structuredClone(d);
  dup.certificates.push(dup.certificates[0]);
  assert.throws(() => validate(dup));
  d.certificates.shift();
  assert.throws(() => validate(d));
});
test("配额异常时不提交半套变更", async () => {
  const original = localStorage.setItem;
  localStorage.setItem = () => {
    throw Error("quota");
  };
  try {
    await assert.rejects(certificates.issue("bx-work-012"));
  } finally {
    localStorage.setItem = original;
  }
  assert.equal(certificates.active("bx-work-012"), undefined);
});
test("必要字段校验与未知编号", () => {
  assert.throws(() => fields({ ...works.list()[0], title: "   " }));
  assert.throws(() => fields({ ...works.list()[0], year: "abc" }));
  assert.equal(certificates.lookup("BX-2026-000000000000"), undefined);
});
