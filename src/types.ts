export type ProductCategory =
  | 'Perempuan'
  | 'Laki-Laki'
  | 'Unisex'
  | 'Setelan'
  | 'Aksesoris';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Perempuan',
  'Laki-Laki',
  'Unisex',
  'Setelan',
  'Aksesoris',
];

export type SortOption = 'newest' | 'price-asc' | 'price-desc';

export type AppView = 'store' | 'admin';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  ageRange: string;
  price: number;
  stock: number;
  description: string;
  material: string;
  imageUrl: string;
  sizes: string[];
  colors: string[];
  isFeatured: boolean;
  createdBy: string;
  updatedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
  isPreview?: boolean;
}

export interface ProductFormInput {
  name: string;
  category: ProductCategory;
  ageRange: string;
  price: number;
  stock: number;
  description: string;
  material: string;
  imageUrl: string;
  sizes: string[];
  colors: string[];
  isFeatured: boolean;
}

export interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  tagline: string;
  updatedBy?: string;
  updatedAtMs?: number;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  category: ProductCategory;
  price: number;
  imageUrl: string;
  size: string;
  color: string;
  quantity: number;
  maxStock: number;
}

export interface CustomerCheckoutInfo {
  customerName: string;
  customerPhone: string;
  address: string;
  notes: string;
}

export interface OrderSummary {
  orderCode: string;
  message: string;
  whatsappUrl: string;
  total: number;
  itemCount: number;
  customerName: string;
}

export interface AdminAccount {
  id: string;
  email: string;
  username?: string;
  role: 'admin';
  addedBy: string;
  addedAtMs: number;
}
