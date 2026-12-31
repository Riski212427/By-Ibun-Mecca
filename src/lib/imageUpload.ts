const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
const TARGET_MAX_DATA_URL_LENGTH = 180000; // ~135 KB raw JPEG, safely below Firestore 1 MB limit

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file foto.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(file: File): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Ukuran file foto maksimal 15 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }

  // Try progressive resize + quality steps until under TARGET_MAX_DATA_URL_LENGTH
  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 760, quality: 0.78 },
    { maxDim: 680, quality: 0.72 },
    { maxDim: 600, quality: 0.66 },
    { maxDim: 520, quality: 0.6 },
    { maxDim: 440, quality: 0.54 },
  ];

  let result = '';
  for (const { maxDim, quality } of attempts) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    canvas.width = width;
    canvas.height = height;
    // Fill warm cream background so transparent PNGs blend nicely with product cards
    ctx.fillStyle = '#fbf6ee';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    result = canvas.toDataURL('image/jpeg', quality);
    if (result.length <= TARGET_MAX_DATA_URL_LENGTH) {
      return result;
    }
  }

  if (result.length > TARGET_MAX_DATA_URL_LENGTH) {
    throw new Error('Foto terlalu detail untuk dikompres. Silakan pilih foto lain.');
  }

  return result;
}
