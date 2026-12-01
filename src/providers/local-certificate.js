import { snapshot } from "../data/seed.js";

/** Build the immutable issuance fields. Storage and lifecycle belong to the service. */
export function issueLocalCertificate(artwork, numberExists) {
  const issuedAt = new Date();
  let no;
  do {
    const suffix = crypto
      .randomUUID()
      .replaceAll("-", "")
      .slice(0, 12)
      .toUpperCase();
    no = `BX-${issuedAt.getFullYear()}-${suffix}`;
  } while (numberExists(no));

  return {
    no,
    artworkId: artwork.id,
    issuedAt: issuedAt.toISOString(),
    status: "有效",
    snapshot: snapshot(artwork),
    mode: "local-simulation",
  };
}
