/** Pesan error auth yang ditampilkan ke pengguna; pesan batas percobaan dibuat menyebut detiknya. */
export function formatAuthErrorMessage(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  if (!msg) return "Terjadi kesalahan. Silakan coba beberapa saat lagi.";
  if (/too many (attempts|requests)/i.test(msg) || /throttle/i.test(msg)) {
    const matchSeconds = msg.match(/(\d+)\s*(?:seconds?|detik|s\b)/i);
    if (matchSeconds) {
      return `Terlalu banyak percobaan. Harap tunggu ${matchSeconds[1]} detik sebelum mencoba lagi.`;
    }
    return "Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba kembali.";
  }
  return msg;
}
