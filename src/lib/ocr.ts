'use client';

import { MAX_IMAGE_BYTES } from './limits';

export async function compressImage(file: File): Promise<Blob> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image is too large. Use a photo under 4 MB.');
  }
  const bitmap = await createImageBitmap(file);
  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process the image.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob) throw new Error('Could not compress the image.');
  return blob;
}

export async function ocrImage(file: File): Promise<string> {
  const blob = await compressImage(file);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const result = await worker.recognize(blob);
    const text = result.data.text.trim();
    if (!text) throw new Error('No text was found on that card.');
    return text;
  } finally {
    await worker.terminate();
  }
}
