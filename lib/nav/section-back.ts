/**
 * Hierarchical back for PWA headers.
 * Never use browser history (`router.back`) for these buttons:
 *   - section root  → role dashboard (beranda)
 *   - nested page   → its section parent
 */

function normalizePath(pathname: string) {
  const path = pathname.split("?")[0]?.split("#")[0] ?? pathname;
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path || "/";
}

function roleHome(pathname: string) {
  if (pathname.startsWith("/pelatih")) return "/pelatih/dashboard";
  if (pathname.startsWith("/orang-tua")) return "/orang-tua/dashboard";
  return "/siswa/dashboard";
}

/** Exact path → parent. Nested aliases listed before their section root. */
const EXACT_PARENT: Record<string, string> = {
  "/siswa/merchandise": "/siswa/dashboard",
  "/siswa/merchandise/favorit": "/siswa/merchandise",
  "/siswa/merchandise/pesanan": "/siswa/merchandise",
  "/siswa/keranjang": "/siswa/merchandise",
  "/siswa/notifikasi": "/siswa/dashboard",
  "/siswa/turnamen": "/siswa/dashboard",
  "/siswa/raport": "/siswa/dashboard",
  "/siswa/absensi": "/siswa/dashboard",
  "/siswa/izin": "/siswa/dashboard",
  "/siswa/jadwal": "/siswa/dashboard",
  "/siswa/kelas": "/siswa/dashboard",
  "/siswa/lainnya": "/siswa/dashboard",
  "/siswa/cidera": "/siswa/dashboard",
  "/siswa/cidera/riwayat": "/siswa/cidera",
  "/siswa/pembayaran": "/siswa/dashboard",
  "/siswa/tim": "/siswa/lainnya",
  "/siswa/chat-admin": "/siswa/lainnya",
  "/siswa/profil-akademi": "/siswa/dashboard",
  "/siswa/profil-ssb": "/siswa/dashboard",
  "/siswa/scan-qr": "/siswa/dashboard",
  "/siswa/dashboard/akun": "/siswa/dashboard",

  "/pelatih/notifikasi": "/pelatih/dashboard",
  "/pelatih/kelas": "/pelatih/dashboard",
  "/pelatih/jadwal": "/pelatih/dashboard",
  "/pelatih/izin": "/pelatih/dashboard",
  "/pelatih/materi": "/pelatih/dashboard",
  "/pelatih/cidera": "/pelatih/dashboard",
  "/pelatih/absensi": "/pelatih/dashboard",
  "/pelatih/absen-masuk": "/pelatih/dashboard",
  "/pelatih/dashboard/akun": "/pelatih/dashboard",
};

/** Longest prefix wins (dynamic segments). */
const PREFIX_PARENT: Array<[prefix: string, parent: string]> = [
  ["/siswa/merchandise/pembayaran", "/siswa/merchandise"],
  ["/siswa/merchandise/", "/siswa/merchandise"],
  ["/siswa/turnamen/", "/siswa/turnamen"],
  ["/siswa/cidera/", "/siswa/cidera"],
  ["/siswa/pengumuman/", "/siswa/dashboard"],
  ["/siswa/banner/", "/siswa/dashboard"],
  ["/pelatih/absen-masuk/kamera", "/pelatih/absen-masuk"],
  ["/pelatih/absen-masuk/riwayat", "/pelatih/absen-masuk"],
  ["/pelatih/kelas/", "/pelatih/kelas"],
  ["/pelatih/cidera/", "/pelatih/cidera"],
  ["/pelatih/pengumuman/", "/pelatih/dashboard"],
  ["/pelatih/banner/", "/pelatih/dashboard"],
];

export function sectionBackHref(pathname: string) {
  const path = normalizePath(pathname);
  const exact = EXACT_PARENT[path];
  if (exact) return exact;

  const prefixes = [...PREFIX_PARENT].sort((a, b) => b[0].length - a[0].length);
  for (const [prefix, parent] of prefixes) {
    if (path === prefix || path.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`)) {
      return parent;
    }
  }

  return roleHome(path);
}
