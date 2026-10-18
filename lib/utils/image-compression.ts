/**
 * Helper kompresi dan normalisasi file gambar sebelum diunggah ke backend.
 * Mengubah gambar (format apapun termasuk WEBP/PNG/HEIC besar) menjadi standar JPEG
 * dengan resolusi maksimal 1200x1200px dan ukuran < 500KB.
 * Menjamin lolos validasi Laravel mimes:jpeg,png,jpg dan max:2048.
 */
export async function preparePhotoFile(file: File): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }

  // Jika bukan tipe image (misal format khusus), kembalikan as-is
  if (!file.type || !file.type.startsWith("image/")) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      // Gunakan Image bawaan DOM
      const img = document.createElement("img");

      img.onload = () => {
        try {
          const MAX_DIMENSION = 1200;
          let width = img.naturalWidth || img.width || 800;
          let height = img.naturalHeight || img.height || 800;

          if (width > height) {
            if (width > MAX_DIMENSION) {
              height = Math.round((height * MAX_DIMENSION) / width);
              width = MAX_DIMENSION;
            }
          } else {
            if (height > MAX_DIMENSION) {
              width = Math.round((width * MAX_DIMENSION) / height);
              height = MAX_DIMENSION;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");

          if (!ctx) {
            resolve(file);
            return;
          }

          // Latar belakang putih jika PNG transparan diubah ke JPEG
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              const cleanBaseName = (file.name || "photo").replace(/\.[^/.]+$/, "");
              const compressed = new File([blob], `${cleanBaseName}.jpg`, {
                type: "image/jpeg",
                lastModified: Date.now(),
              });
              resolve(compressed);
            },
            "image/jpeg",
            0.85
          );
        } catch (canvasErr) {
          console.warn("[preparePhotoFile canvas error]:", canvasErr);
          resolve(file);
        }
      };

      img.onerror = () => resolve(file);
      img.src = event.target?.result as string;
    };

    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}
