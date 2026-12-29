/**
 * Compresses an uploaded image file to a lightweight data URL so localStorage
 * does not overflow its ~5 MB quota when users upload large smartphone photos.
 * SVG files are returned as-is since they are typically small vector assets.
 */
export function compressImageFile(
  file: File,
  options?: { maxDimension?: number; quality?: number },
): Promise<string> {
  const maxDimension = options?.maxDimension ?? 900;
  const quality = options?.quality ?? 0.78;

  return new Promise((resolve, reject) => {
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Gagal membaca berkas SVG.'));
      };
      reader.onerror = () => reject(new Error('Gagal membaca berkas SVG.'));
      reader.readAsDataURL(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung kompresi gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        // Preserve transparency for PNG logos when small; otherwise re-encode as JPEG
        let dataUrl = canvas.toDataURL(outputType, quality);
        if (outputType === 'image/png' && dataUrl.length > 350_000) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Gagal memproses gambar.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Format gambar tidak dapat dibaca.'));
    };
    img.src = objectUrl;
  });
}
