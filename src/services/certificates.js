import { read, mutate } from "./storage.js";
import { issueLocalCertificate } from "../providers/local-certificate.js";

const activeIn = (d, id) =>
  d.certificates.find((c) => c.artworkId === id && c.status === "有效");
function revokeIn(d, c) {
  if (!c || c.status !== "有效") throw Error("证书已经撤销或不存在");
  c.status = "已撤销";
  c.revokedAt = new Date().toISOString();
  const w = d.artworks.find((x) => x.id === c.artworkId);
  if (w.status === "已发布") w.status = "已下架";
  w.revision++;
}
const certificates = {
  list: () =>
    read().certificates.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)),
  active: (id) => activeIn(read(), id),
  lookup: (no) =>
    read().certificates.find((c) => c.no === no.trim().toUpperCase()),
  issue: (id) =>
    mutate((d) => {
      const w = d.artworks.find((x) => x.id === id && x.status !== "已归档");
      if (!w) throw Error("作品不存在");
      const current = activeIn(d, id);
      if (current) return current;
      const c = issueLocalCertificate(w, (no) =>
        d.certificates.some((record) => record.no === no),
      );
      d.certificates.push(c);
      w.revision++;
      return c;
    }),
  revoke: (no) =>
    mutate((d) =>
      revokeIn(
        d,
        d.certificates.find((c) => c.no === no),
      ),
    ),
};

export { certificates, activeIn, revokeIn };
