const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(value: string) {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const isHex = entity[1]?.toLowerCase() === "x";
      const code = Number.parseInt(entity.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/**
 * Ubah HTML (termasuk HTML yang ter-encode, mis. `&lt;p&gt;&lt;/p&gt;`)
 * menjadi teks polos. Tag dibuang sebelum dan sesudah decode entity
 * supaya tidak ada sisa tag yang tampil di UI.
 */
export function htmlToText(value: string) {
  let current = value;

  for (let pass = 0; pass < 3; pass += 1) {
    const stripped = current
      .replace(/<\s*br\s*\/?>/gi, " ")
      .replace(/<\/(p|div|li|h[1-6])\s*>/gi, " ")
      .replace(/<[^>]*>/g, " ");
    const decoded = decodeEntities(stripped);
    if (decoded === current) break;
    current = decoded;
  }

  return current.replace(/\s+/g, " ").trim();
}

export function containsHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value) || /&lt;\/?[a-z][\s\S]*?&gt;/i.test(value);
}
