import {
  CartItem,
  CustomerCheckoutInfo,
  PRODUCT_CATEGORIES,
  ProductFormInput,
  StoreSettings,
} from '../types';

// Synced verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  productNameMin: 2,
  productNameMax: 80,
  ageRangeMin: 1,
  ageRangeMax: 30,
  priceMin: 1,
  priceMax: 100000000,
  stockMin: 0,
  stockMax: 100000,
  descriptionMax: 600,
  materialMax: 100,
  imageUrlMax: 200000,
  sizesMin: 1,
  sizesMax: 10,
  sizeItemMax: 20,
  colorsMin: 1,
  colorsMax: 10,
  colorItemMax: 30,
  storeNameMin: 2,
  storeNameMax: 60,
  whatsappMin: 8,
  whatsappMax: 20,
  taglineMax: 120,
} as const;

export const WHATSAPP_PATTERN = /^[0-9]{8,20}$/;

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === '') return true;
  if (trimmed.length > VALIDATION_LIMITS.imageUrlMax) return false;
  if (trimmed.length <= 500 && (/^https:\/\/.+$/.test(trimmed) || /^\/src\/assets\/.+$/.test(trimmed))) {
    return true;
  }
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function sanitizeListInput(raw: string, maxItems: number, maxLen: number): string[] {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const part of raw.split(',')) {
    const cleaned = part.trim().slice(0, maxLen);
    if (cleaned && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      items.push(cleaned);
    }
    if (items.length >= maxItems) break;
  }
  return items;
}

export function normalizeWhatsappNumber(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function validateProductInput(input: ProductFormInput): string | null {
  const name = input.name.trim();
  if (name.length < VALIDATION_LIMITS.productNameMin || name.length > VALIDATION_LIMITS.productNameMax) {
    return `Nama produk harus ${VALIDATION_LIMITS.productNameMin}–${VALIDATION_LIMITS.productNameMax} karakter.`;
  }
  if (!PRODUCT_CATEGORIES.includes(input.category)) {
    return 'Kategori produk tidak valid.';
  }
  const ageRange = input.ageRange.trim();
  if (ageRange.length < VALIDATION_LIMITS.ageRangeMin || ageRange.length > VALIDATION_LIMITS.ageRangeMax) {
    return `Rentang usia wajib diisi (maks. ${VALIDATION_LIMITS.ageRangeMax} karakter).`;
  }
  if (!Number.isFinite(input.price) || input.price < VALIDATION_LIMITS.priceMin || input.price > VALIDATION_LIMITS.priceMax) {
    return 'Harga harus berupa angka positif yang valid.';
  }
  if (
    !Number.isInteger(input.stock) ||
    input.stock < VALIDATION_LIMITS.stockMin ||
    input.stock > VALIDATION_LIMITS.stockMax
  ) {
    return 'Stok harus berupa bilangan bulat minimal 0.';
  }
  if (input.description.trim().length > VALIDATION_LIMITS.descriptionMax) {
    return `Deskripsi maksimal ${VALIDATION_LIMITS.descriptionMax} karakter.`;
  }
  if (input.material.trim().length > VALIDATION_LIMITS.materialMax) {
    return `Informasi bahan maksimal ${VALIDATION_LIMITS.materialMax} karakter.`;
  }
  if (!isSafeImageUrl(input.imageUrl)) {
    return 'URL foto harus kosong, diawali https://, atau menggunakan jalur aset lokal.';
  }
  if (input.sizes.length < VALIDATION_LIMITS.sizesMin || input.sizes.length > VALIDATION_LIMITS.sizesMax) {
    return `Masukkan minimal 1 dan maksimal ${VALIDATION_LIMITS.sizesMax} pilihan ukuran.`;
  }
  if (input.colors.length < VALIDATION_LIMITS.colorsMin || input.colors.length > VALIDATION_LIMITS.colorsMax) {
    return `Masukkan minimal 1 dan maksimal ${VALIDATION_LIMITS.colorsMax} pilihan warna.`;
  }
  return null;
}

export function sanitizeProductInput(input: ProductFormInput): ProductFormInput {
  return {
    name: input.name.trim().slice(0, VALIDATION_LIMITS.productNameMax),
    category: input.category,
    ageRange: input.ageRange.trim().slice(0, VALIDATION_LIMITS.ageRangeMax),
    price: Math.round(Math.min(VALIDATION_LIMITS.priceMax, Math.max(VALIDATION_LIMITS.priceMin, input.price))),
    stock: Math.floor(Math.min(VALIDATION_LIMITS.stockMax, Math.max(VALIDATION_LIMITS.stockMin, input.stock))),
    description: input.description.trim().slice(0, VALIDATION_LIMITS.descriptionMax),
    material: input.material.trim().slice(0, VALIDATION_LIMITS.materialMax),
    imageUrl: input.imageUrl.trim().slice(0, VALIDATION_LIMITS.imageUrlMax),
    sizes: input.sizes
      .map((s) => s.trim().slice(0, VALIDATION_LIMITS.sizeItemMax))
      .filter(Boolean)
      .slice(0, VALIDATION_LIMITS.sizesMax),
    colors: input.colors
      .map((c) => c.trim().slice(0, VALIDATION_LIMITS.colorItemMax))
      .filter(Boolean)
      .slice(0, VALIDATION_LIMITS.colorsMax),
    isFeatured: Boolean(input.isFeatured),
  };
}

export function validateStoreSettings(settings: StoreSettings): string | null {
  const name = settings.storeName.trim();
  if (name.length < VALIDATION_LIMITS.storeNameMin || name.length > VALIDATION_LIMITS.storeNameMax) {
    return `Nama toko harus ${VALIDATION_LIMITS.storeNameMin}–${VALIDATION_LIMITS.storeNameMax} karakter.`;
  }
  const wa = normalizeWhatsappNumber(settings.whatsappNumber);
  if (!WHATSAPP_PATTERN.test(wa)) {
    return 'Nomor WhatsApp harus terdiri dari 8–20 angka (contoh: 6281234567890).';
  }
  if (settings.tagline.trim().length > VALIDATION_LIMITS.taglineMax) {
    return `Slogan toko maksimal ${VALIDATION_LIMITS.taglineMax} karakter.`;
  }
  return null;
}

export function generateOrderCode(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BIM-${mm}${dd}-${rand}`;
}

export function buildWhatsappOrder(
  store: StoreSettings,
  items: CartItem[],
  customer: CustomerCheckoutInfo,
): { orderCode: string; message: string; whatsappUrl: string; total: number; itemCount: number } {
  const orderCode = generateOrderCode();
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} (${item.size} · ${item.color}) x${item.quantity} — ${formatRupiah(
        item.price * item.quantity,
      )}`,
  );

  const parts = [
    `Halo ${store.storeName}, saya ingin memesan:`,
    `Kode Pesanan: ${orderCode}`,
    '',
    ...lines,
    '',
    `Subtotal (${itemCount} item): ${formatRupiah(total)}`,
    '',
    `Nama Penerima: ${customer.customerName.trim()}`,
    `No. WhatsApp: ${customer.customerPhone.trim()}`,
    `Alamat Pengiriman: ${customer.address.trim()}`,
  ];

  if (customer.notes.trim()) {
    parts.push(`Catatan: ${customer.notes.trim()}`);
  }

  parts.push('', 'Mohon info ketersediaan stok dan ongkos kirim ya. Terima kasih!');

  const message = parts.join('\n');
  const waNumber = normalizeWhatsappNumber(store.whatsappNumber) || '6281234567890';
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;

  return { orderCode, message, whatsappUrl, total, itemCount };
}
