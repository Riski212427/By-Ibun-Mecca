import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { buildWhatsappOrder, formatRupiah } from '../lib/validation';
import { CartItem, CustomerCheckoutInfo, OrderSummary, StoreSettings } from '../types';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  store: StoreSettings;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onNotify: (message: string) => void;
}

const EMPTY_CUSTOMER: CustomerCheckoutInfo = {
  customerName: '',
  customerPhone: '',
  address: '',
  notes: '',
};

export function CartDrawer({
  open,
  items,
  store,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onNotify,
}: CartDrawerProps) {
  const [customer, setCustomer] = useState<CustomerCheckoutInfo>(EMPTY_CUSTOMER);
  const [formError, setFormError] = useState('');
  const [orderSummary, setOrderSummary] = useState<OrderSummary | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && items.length > 0 && orderSummary) {
      // Allow starting fresh if user returns with new items
      setOrderSummary(null);
    }
  }, [open, items.length]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (customer.customerName.trim().length < 2) {
      setFormError('Mohon isi nama penerima minimal 2 karakter.');
      return;
    }
    if (customer.customerPhone.replace(/\D/g, '').length < 8) {
      setFormError('Mohon isi nomor WhatsApp pembeli yang valid.');
      return;
    }
    if (customer.address.trim().length < 8) {
      setFormError('Mohon isi alamat pengiriman lengkap agar mudah dikonfirmasi.');
      return;
    }

    setFormError('');
    const result = buildWhatsappOrder(store, items, customer);
    setOrderSummary({
      ...result,
      customerName: customer.customerName.trim(),
    });
    setCopied(false);
    onClearCart();
    onNotify('Ringkasan pesanan siap dikirim ke WhatsApp.');
  };

  const handleCopyMessage = async () => {
    if (!orderSummary) return;
    try {
      await navigator.clipboard.writeText(orderSummary.message);
      setCopied(true);
      onNotify('Teks pesanan berhasil disalin.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify('Tidak dapat menyalin otomatis, silakan blok teks secara manual.');
    }
  };

  const handleStartNew = () => {
    setOrderSummary(null);
    setCustomer(EMPTY_CUSTOMER);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang belanja"
    >
      <aside
        className="w-full max-w-md h-[100dvh] bg-background border-l border-border-warm shadow-2xl flex flex-col animate-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-border-warm flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              {orderSummary ? 'Pesanan Siap Dikirim' : 'Keranjang Belanja'}
            </h2>
            {!orderSummary && (
              <p className="text-xs text-muted tabular-nums">
                {totalCount > 0 ? `${totalCount} item dipilih` : 'Belum ada barang'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-surface-soft text-ink flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
          {orderSummary ? (
            <div className="flex flex-col gap-5">
              <div className="bg-sage-soft border border-sage-accent/20 rounded-2xl p-5 text-center">
                <CheckCircle2 className="w-10 h-10 text-sage-accent mx-auto mb-2.5" strokeWidth={1.8} />
                <p className="font-display text-lg font-bold text-ink mb-1">
                  Terima kasih, {orderSummary.customerName}
                </p>
                <p className="text-xs text-muted tabular-nums">
                  Kode Pesanan: <span className="font-semibold text-ink">{orderSummary.orderCode}</span>
                  {' · '}
                  {orderSummary.itemCount} item ({formatRupiah(orderSummary.total)})
                </p>
              </div>

              <div className="bg-surface border border-border-warm rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-ink">Pratinjau Pesan WhatsApp</span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap break-words text-xs text-muted font-sans leading-relaxed max-h-56 overflow-y-auto">
                  {orderSummary.message}
                </pre>
              </div>

              <a
                href={orderSummary.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-sage-accent text-white text-sm font-semibold hover:opacity-90 transition-opacity min-h-[48px]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Kirim via WhatsApp Sekarang</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handleStartNew}
                className="w-full py-2.5 text-sm font-semibold text-muted hover:text-ink transition-colors cursor-pointer"
              >
                Kembali ke Katalog
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-3xl bg-surface flex items-center justify-center text-primary/70 mb-4">
                <ShoppingBag className="w-7 h-7" strokeWidth={1.6} />
              </div>
              <p className="font-display text-lg font-bold text-ink mb-1">
                Keranjang masih kosong
              </p>
              <p className="text-sm text-muted max-w-[26ch] mb-6">
                Yuk pilih baju lucu untuk si kecil dari katalog kami terlebih dahulu.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
              >
                Lihat Koleksi
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {/* Item list */}
              <ul className="divide-y divide-border-warm">
                {items.map((item) => (
                  <li key={item.key} className="py-4 first:pt-0 flex gap-3">
                    <div className="w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-surface shrink-0">
                      <ProductImage src={item.imageUrl} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          className="text-muted hover:text-primary transition-colors p-1 shrink-0 cursor-pointer"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-muted mt-0.5">
                        {item.size} · {item.color}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-2.5">
                        <span className="text-sm font-bold text-ink tabular-nums">
                          {formatRupiah(item.price * item.quantity)}
                        </span>
                        <div className="inline-flex items-center rounded-full border border-border-warm bg-surface p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, -1)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-ink hover:bg-white transition-colors cursor-pointer"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, 1)}
                            disabled={item.quantity >= item.maxStock}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-ink hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"
                            aria-label="Tambah jumlah"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Checkout Form */}
              <form
                id="wa-checkout-form"
                onSubmit={handleCheckout}
                className="pt-5 border-t border-border-warm flex flex-col gap-3.5"
              >
                <p className="text-sm font-bold text-ink">Data Pengiriman</p>

                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-medium text-muted mb-1">
                    Nama Penerima
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customer.customerName}
                    onChange={(e) => setCustomer((c) => ({ ...c, customerName: e.target.value }))}
                    placeholder="Contoh: Bunda Nadia"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-medium text-muted mb-1">
                    Nomor WhatsApp Pembeli
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={customer.customerPhone}
                    onChange={(e) => setCustomer((c) => ({ ...c, customerPhone: e.target.value }))}
                    placeholder="Contoh: 081234567890"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60 tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-address" className="block text-xs font-medium text-muted mb-1">
                    Alamat Pengiriman
                  </label>
                  <textarea
                    id="checkout-address"
                    required
                    rows={2}
                    value={customer.address}
                    onChange={(e) => setCustomer((c) => ({ ...c, address: e.target.value }))}
                    placeholder="Jalan, nomor rumah, kecamatan, kota"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60 resize-none"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-notes" className="block text-xs font-medium text-muted mb-1">
                    Catatan (opsional)
                  </label>
                  <input
                    id="checkout-notes"
                    type="text"
                    value={customer.notes}
                    onChange={(e) => setCustomer((c) => ({ ...c, notes: e.target.value }))}
                    placeholder="Contoh: Bungkus kado atau pesan warna cadangan"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-primary bg-primary-soft px-3 py-2 rounded-xl">
                    {formError}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Sticky Footer Total */}
        {!orderSummary && items.length > 0 && (
          <div className="px-4 sm:px-6 py-4 border-t border-border-warm bg-background shrink-0 flex flex-col gap-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Subtotal ({totalCount} item)</span>
              <span className="text-lg font-bold text-ink tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>
            <button
              type="submit"
              form="wa-checkout-form"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer min-h-[48px]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Pesan via WhatsApp</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
