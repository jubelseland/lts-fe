/**
 * Normalizes and formats NIK (Nomor Induk Kependudukan).
 * Resolves scientific notation (e.g. "3.21101290811E+15" from Excel imports / float serialization)
 * into a full digit string (e.g. "3211012908110000").
 */
export function formatNik(...values: unknown[]): string {
  for (const raw of values) {
    if (raw == null) continue;

    let str = "";
    if (typeof raw === "number") {
      if (!Number.isFinite(raw)) continue;
      try {
        str = BigInt(Math.round(raw)).toString();
      } catch {
        str = raw.toLocaleString("fullwide", { useGrouping: false });
      }
    } else {
      str = String(raw).trim();
    }

    // Strip surrounding quotes if present (e.g. from Excel text escape: "'3211...'")
    str = str.replace(/^['"]+|['"]+$/g, "").trim();

    if (!str || str === "-" || str === "null" || str === "undefined") {
      continue;
    }

    // Check if the string is in scientific notation, e.g. 3.21101290811E+15, 3,21101290811e+15, 3.211e15
    const sciMatch = str.match(/^([+-]?\d+)(?:[.,](\d+))?[eE]([+-]?\d+)$/);
    if (sciMatch) {
      const [, intPart, decPart = "", expStr] = sciMatch;
      const exp = parseInt(expStr, 10);
      if (!Number.isNaN(exp)) {
        if (exp >= 0) {
          if (exp >= decPart.length) {
            str = intPart + decPart + "0".repeat(exp - decPart.length);
          } else {
            str = intPart + decPart.slice(0, exp) + "." + decPart.slice(exp);
          }
        } else {
          const absExp = Math.abs(exp);
          const cleanInt = intPart.replace(/^[+-]/, "");
          const padded = "0".repeat(absExp - 1) + cleanInt + decPart;
          str = (intPart.startsWith("-") ? "-" : "") + "0." + padded;
        }
      }
    }

    // Remove any remaining decimal part if it ends with .000 or similar
    if (str.includes(".")) {
      str = str.split(".")[0];
    }
    if (str.includes(",")) {
      str = str.split(",")[0];
    }

    return str;
  }

  return "-";
}
