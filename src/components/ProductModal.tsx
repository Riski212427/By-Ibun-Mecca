import { useEffect, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { formatRupiah } from '../lib/validation';
import { Product } from '../types';
import { ProductImage } from './ProductImage';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] || 'All Size');
      setSelectedColor(product.colors[0] || 'Standar');
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const isOutOfStock = product.stock <= 0;

  const handleConfirm = () => {
    if (isOutOfStock) return;
    onAddToCart(product, selectedSize, selectedColor, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-ink/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="relative w-full max-w-4xl max-h-[90dvh] overflow-y-auto bg-background rounded-t-[28px] sm:rounded-[28px] border border-border-warm shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="sticky sm:absolute top-3 right-3 sm:top-4 sm:right-4 float-right sm:float-none -mb-10 sm:mb-0 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-background/95 shadow-sm border border-border-warm text-ink flex items-center justify-center hover:bg-surface transition-colors cursor-pointer mr-3 sm:mr-0"
          aria-label="Tutup detail produk"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left: Product image */}
          <div className="md:col-span-6 bg-surface md:rounded-l-[28px] overflow-hidden">
            <div className="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[420px]">
              <ProductImage
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="md:col-span-6 p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted mb-2">
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.ageRange}</span>
                <span aria-hidden="true">·</span>
                <span className={isOutOfStock ? 'text-primary font-medium' : ''}>
                  {isOutOfStock ? 'Stok habis' : `Stok ${product.stock}`}
                </span>
              </div>

              <h2
                id="product-modal-title"
                className="font-display text-2xl sm:text-[26px] font-bold text-ink leading-tight mb-2"
              >
                {product.name}
              </h2>

              <p className="text-xl font-bold text-primary tabular-nums mb-4">
                {formatRupiah(product.price)}
              </p>

              <p className="text-sm text-muted leading-relaxed mb-4">
                {product.description || 'Koleksi baju anak import & thrift pilihan yang bersih dan siap pakai.'}
              </p>

              {product.material && (
                <p className="text-xs text-muted pb-5 mb-5 border-b border-border-warm">
                  <span className="font-semibold text-ink">Bahan & Kondisi:</span> {product.material}
                </p>
              )}

              {/* Size Selector */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-ink">Pilih Ukuran</span>
                  <span className="text-xs text-muted">{selectedSize}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] border ${
                          active
                            ? 'bg-ink text-white border-ink'
                            : 'bg-surface text-ink border-border-warm hover:border-ink/40'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Selector */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-ink">Pilih Warna</span>
                  <span className="text-xs text-muted">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => {
                    const active = color === selectedColor;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] border ${
                          active
                            ? 'bg-primary-soft text-ink border-primary'
                            : 'bg-surface text-ink border-border-warm hover:border-primary/40'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-primary" />}
                        <span>{color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="pt-4 border-t border-border-warm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-ink">Jumlah</span>
                <div className="inline-flex items-center rounded-full border border-border-warm bg-surface p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-ink hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    disabled={quantity >= product.stock || isOutOfStock}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-ink hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                disabled={isOutOfStock}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:bg-muted/40 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[48px]"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {isOutOfStock
                    ? 'Stok Habis'
                    : `Tambah ke Keranjang · ${formatRupiah(product.price * quantity)}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
