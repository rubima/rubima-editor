import type { ImageAsset, ImageOptimizeOptions } from '../types';

const uid = () => Math.random().toString(36).slice(2, 10);

function extensionForMime(mime: ImageOptimizeOptions['format']): string {
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/png') return 'png';
  return 'jpg';
}

export function sanitizeImageBasename(rawName: string, fallbackIndex: number): string {
  const withoutExt = rawName.replace(/\.[^.]+$/, '');
  const cleaned = withoutExt
    .normalize('NFKC')
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || `image-${String(fallbackIndex).padStart(2, '0')}`;
}

export function makeUniqueFilename(
  base: string,
  ext: string,
  existing: Set<string>,
): string {
  let candidate = `${base}.${ext}`;
  let n = 2;
  while (existing.has(candidate)) {
    candidate = `${base}-${n}.${ext}`;
    n += 1;
  }
  return candidate;
}

/**
 * ブラウザ内 Canvas でリサイズ＆再エンコードを行う。
 * 再エンコードによりスマホ写真の GPS 等の EXIF メタデータも自動的に除去される。
 */
export async function optimizeImageFile(
  file: File,
  options: ImageOptimizeOptions,
  existingNames: Set<string>,
  nextIndex: number,
): Promise<ImageAsset> {
  const bitmap = await createImageBitmap(file);
  try {
    let targetW = bitmap.width;
    let targetH = bitmap.height;

    if (options.maxDimension > 0 && Math.max(targetW, targetH) > options.maxDimension) {
      const ratio = options.maxDimension / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context が取得できませんでした');

    // JPEG 出力時は透過背景を白で塗る
    if (options.format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('画像の変換に失敗しました'))),
        options.format,
        options.format === 'image/png' ? undefined : options.quality,
      );
    });

    const base = sanitizeImageBasename(file.name, nextIndex);
    const ext = extensionForMime(options.format);
    const filename = makeUniqueFilename(base, ext, existingNames);

    return {
      id: uid(),
      filename,
      blob,
      mimeType: options.format,
      width: targetW,
      height: targetH,
      originalSize: file.size,
      optimizedSize: blob.size,
    };
  } finally {
    bitmap.close();
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
