// Smart client-side image compression keeping photos sharp while drastically reducing file size.

export const COMPRESSION_PROFILES = {
  branding: { maxDim: 600, quality: 0.9, minQuality: 0.78, targetBytes: 220 * 1024, label: 'Logo' },
  principal: { maxDim: 900, quality: 0.85, minQuality: 0.72, targetBytes: 240 * 1024, label: 'Foto Kepala Sekolah' },
  guru: { maxDim: 800, quality: 0.85, minQuality: 0.72, targetBytes: 220 * 1024, label: 'Foto Guru' },
  tendik: { maxDim: 800, quality: 0.85, minQuality: 0.72, targetBytes: 220 * 1024, label: 'Foto Tendik' },
  news: { maxDim: 1400, quality: 0.84, minQuality: 0.7, targetBytes: 450 * 1024, label: 'Gambar Berita' },
  'galeri-foto': { maxDim: 1400, quality: 0.84, minQuality: 0.7, targetBytes: 450 * 1024, label: 'Foto Galeri' },
  ppdb: { maxDim: 1600, quality: 0.86, minQuality: 0.74, targetBytes: 650 * 1024, label: 'Berkas PPDB' },
  default: { maxDim: 1280, quality: 0.84, minQuality: 0.7, targetBytes: 400 * 1024, label: 'Gambar' },
};

const COMPRESSIBLE_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const COMPRESSIBLE_EXT = new Set(['jpg', 'jpeg', 'png', 'webp']);

export function getCompressionProfile(folder) {
  const key = String(folder || '').toLowerCase().trim();
  return COMPRESSION_PROFILES[key] || COMPRESSION_PROFILES.default;
}

export function isCompressibleImage(file) {
  if (!file) return false;
  const type = String(file.type || '').toLowerCase();
  if (type === 'image/gif' || type === 'image/svg+xml') return false;
  if (COMPRESSIBLE_MIME.has(type)) return true;
  const ext = String(file.name || '').split('.').pop()?.toLowerCase() || '';
  return COMPRESSIBLE_EXT.has(ext);
}

export function computeTargetDimensions(width, height, maxDim) {
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  const limit = Math.max(64, Math.round(Number(maxDim) || 1280));
  const longest = Math.max(w, h);
  if (longest <= limit) {
    return { width: w, height: h, resized: false };
  }
  const scale = limit / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    resized: true,
  };
}

export function buildCompressedFileName(originalName, outputMime) {
  const base = String(originalName || 'image').replace(/\.[^.]+$/, '') || 'image';
  const ext = outputMime === 'image/webp' ? 'webp' : outputMime === 'image/png' ? 'png' : 'jpg';
  return base + '.' + ext;
}

export function formatBytesId(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return Math.round(b / 1024) + ' KB';
  return (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise(function (resolve) {
    if (!canvas || typeof canvas.toBlob !== 'function') {
      resolve(null);
      return;
    }
    canvas.toBlob(function (blob) { resolve(blob); }, mime, quality);
  });
}

async function decodeImageSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: function () { bitmap.close?.(); },
      };
    } catch (e) {
      // Fallback to HTMLImageElement below
    }
  }
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: function () { URL.revokeObjectURL(url); },
      });
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca gambar untuk dikompres.'));
    };
    img.src = url;
  });
}

// Step-down halving produces noticeably sharper portraits & text than a single big downscale
function drawSharpResized(source, srcW, srcH, dstW, dstH, fillBg) {
  let curCanvas = document.createElement('canvas');
  let curW = srcW;
  let curH = srcH;
  curCanvas.width = curW;
  curCanvas.height = curH;
  const initCtx = curCanvas.getContext('2d');
  initCtx.imageSmoothingEnabled = true;
  initCtx.imageSmoothingQuality = 'high';
  if (fillBg) {
    initCtx.fillStyle = fillBg;
    initCtx.fillRect(0, 0, curW, curH);
  }
  initCtx.drawImage(source, 0, 0, curW, curH);

  while (curW * 0.5 > dstW && curH * 0.5 > dstH) {
    const nextW = Math.max(dstW, Math.round(curW * 0.5));
    const nextH = Math.max(dstH, Math.round(curH * 0.5));
    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sCtx = step.getContext('2d');
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    if (fillBg) {
      sCtx.fillStyle = fillBg;
      sCtx.fillRect(0, 0, nextW, nextH);
    }
    sCtx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
    curCanvas = step;
    curW = nextW;
    curH = nextH;
  }

  if (curW === dstW && curH === dstH) return curCanvas;

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = dstW;
  finalCanvas.height = dstH;
  const fCtx = finalCanvas.getContext('2d');
  fCtx.imageSmoothingEnabled = true;
  fCtx.imageSmoothingQuality = 'high';
  if (fillBg) {
    fCtx.fillStyle = fillBg;
    fCtx.fillRect(0, 0, dstW, dstH);
  }
  fCtx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, dstW, dstH);
  return finalCanvas;
}

export async function compressImageFile(file, folder) {
  const originalBytes = file ? Number(file.size) || 0 : 0;
  if (!isCompressibleImage(file) || typeof document === 'undefined') {
    return { file, originalBytes, compressedBytes: originalBytes, didCompress: false, savedPercent: 0 };
  }

  const profile = typeof folder === 'object' && folder ? folder : getCompressionProfile(folder);
  const keepAlpha = String(file.type || '').toLowerCase() === 'image/png' || String(file.name || '').toLowerCase().endsWith('.png');
  let decoded = null;

  try {
    decoded = await decodeImageSource(file);
    const target = computeTargetDimensions(decoded.width, decoded.height, profile.maxDim);
    const canvas = drawSharpResized(decoded.source, decoded.width, decoded.height, target.width, target.height, null);

    // Prefer WebP (smaller at equal visual sharpness and supports transparency).
    // Fallback to JPEG if browser lacks WebP encoding (e.g. older Safari).
    let outputMime = 'image/webp';
    let q = profile.quality;
    let blob = await canvasToBlob(canvas, outputMime, q);
    if (!blob || blob.type !== 'image/webp') {
      outputMime = keepAlpha ? 'image/png' : 'image/jpeg';
      blob = await canvasToBlob(canvas, outputMime, q);
    }

    // Gently lower quality only when still above target size, preserving sharpness above minQuality
    while (blob && blob.size > profile.targetBytes && outputMime !== 'image/png' && q - 0.05 >= profile.minQuality) {
      q = Number((q - 0.05).toFixed(2));
      const nextBlob = await canvasToBlob(canvas, outputMime, q);
      if (!nextBlob || nextBlob.size >= blob.size) break;
      blob = nextBlob;
    }

    if (!blob || (!target.resized && blob.size >= originalBytes)) {
      return {
        file,
        originalBytes,
        compressedBytes: originalBytes,
        width: decoded.width,
        height: decoded.height,
        didCompress: false,
        savedPercent: 0,
      };
    }

    // If resizing made PNG larger than original (rare), try JPEG with white background only when not branding
    if (outputMime === 'image/png' && blob.size > originalBytes && folder !== 'branding') {
      const whiteCanvas = drawSharpResized(decoded.source, decoded.width, decoded.height, target.width, target.height, '#ffffff');
      const jpgBlob = await canvasToBlob(whiteCanvas, 'image/jpeg', profile.quality);
      if (jpgBlob && jpgBlob.size < blob.size) {
        blob = jpgBlob;
        outputMime = 'image/jpeg';
      }
    }

    if (blob.size >= originalBytes) {
      return {
        file,
        originalBytes,
        compressedBytes: originalBytes,
        width: decoded.width,
        height: decoded.height,
        didCompress: false,
        savedPercent: 0,
      };
    }

    const compressedName = buildCompressedFileName(file.name, outputMime);
    const compressedFile = new File([blob], compressedName, { type: outputMime, lastModified: Date.now() });
    const savedPercent = originalBytes > 0 ? Math.min(99, Math.max(1, Math.round(((originalBytes - blob.size) / originalBytes) * 100))) : 0;

    return {
      file: compressedFile,
      originalBytes,
      compressedBytes: blob.size,
      width: target.width,
      height: target.height,
      didCompress: true,
      savedPercent,
      format: outputMime,
    };
  } catch (err) {
    // Graceful fallback: upload original file if compression fails for any reason
    return { file, originalBytes, compressedBytes: originalBytes, didCompress: false, savedPercent: 0 };
  } finally {
    decoded?.cleanup?.();
  }
}
