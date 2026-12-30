export interface CompressedImageResult {
  dataUrl: string;
  byteSize: number;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file as data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDimension = 800,
  quality = 0.8,
): Promise<CompressedImageResult> {
  const originalDataUrl = await readFileAsDataUrl(file);

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return {
      dataUrl: originalDataUrl,
      byteSize: estimateDataUrlBytes(originalDataUrl),
    };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const { naturalWidth: width, naturalHeight: height } = img;
      if (!width || !height) {
        resolve({ dataUrl: originalDataUrl, byteSize: estimateDataUrlBytes(originalDataUrl) });
        return;
      }

      const scale = Math.min(1, maxDimension / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ dataUrl: originalDataUrl, byteSize: estimateDataUrlBytes(originalDataUrl) });
        return;
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const outputType = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
      const compressedDataUrl = canvas.toDataURL(outputType, quality);

      const originalBytes = estimateDataUrlBytes(originalDataUrl);
      const compressedBytes = estimateDataUrlBytes(compressedDataUrl);

      // Keep the original data URL if compression did not shrink it (e.g. tiny PNGs/SVGs).
      if (compressedBytes < originalBytes) {
        resolve({ dataUrl: compressedDataUrl, byteSize: compressedBytes });
      } else {
        resolve({ dataUrl: originalDataUrl, byteSize: originalBytes });
      }
    };
    img.onerror = () => {
      resolve({ dataUrl: originalDataUrl, byteSize: estimateDataUrlBytes(originalDataUrl) });
    };
    img.src = originalDataUrl;
  });
}
