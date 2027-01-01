import { MessageCircle } from 'lucide-react';
import { DEFAULT_STORE_SETTINGS } from '../data/sampleProducts';
import { ProductCategory, StoreSettings } from '../types';
import { normalizeWhatsappNumber } from '../lib/validation';

interface FooterProps {
  store: StoreSettings;
  onNavigateStore: (category?: ProductCategory | 'Semua') => void;
}

const LEGACY_DEFAULT_TAGLINE = 'Baju katun lembut dan manis untuk hari ceria si kecil.';

export function Footer({ store, onNavigateStore }: FooterProps) {
  const waDigits = normalizeWhatsappNumber(store.whatsappNumber) || '6281234567890';
  const waLink = `https://wa.me/${waDigits}`;
  const trimmedTagline = store.tagline.trim();
  const displayTagline =
    !trimmedTagline || trimmedTagline === LEGACY_DEFAULT_TAGLINE
      ? DEFAULT_STORE_SETTINGS.tagline
      : trimmedTagline;

  return (
    <footer className="border-t border-border-warm/80 bg-background/84 backdrop-blur-md mt-10 sm:mt-16">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-start">
          <div>
            <p className="font-display text-lg font-bold text-ink mb-2">{store.storeName}</p>
            <p className="text-sm text-muted leading-relaxed max-w-xs">{displayTagline}</p>
          </div>

          <div className="flex flex-col gap-2 text-sm text-muted">
            <p className="font-semibold text-ink mb-1">Jelajahi</p>
            <button
              type="button"
              onClick={() => onNavigateStore('Semua')}
              className="text-left hover:text-ink transition-colors w-fit cursor-pointer"
            >
              Semua Koleksi
            </button>
            <button
              type="button"
              onClick={() => onNavigateStore('Perempuan')}
              className="text-left hover:text-ink transition-colors w-fit cursor-pointer"
            >
              Baju Anak Perempuan
            </button>
            <button
              type="button"
              onClick={() => onNavigateStore('Laki-Laki')}
              className="text-left hover:text-ink transition-colors w-fit cursor-pointer"
            >
              Baju Anak Laki-Laki
            </button>
          </div>

          <div>
            <p className="font-semibold text-ink text-sm mb-2">Layanan Pelanggan</p>
            <p className="text-sm text-muted mb-3">Senin – Sabtu · 09.00 – 20.00 WIB</p>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat WhatsApp Toko</span>
            </a>
          </div>
        </div>

        <div className="mt-8 sm:mt-10 pt-5 sm:pt-6 border-t border-border-warm flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted text-center sm:text-left">
          <p>© {new Date().getFullYear()} {store.storeName}. Hak cipta dilindungi.</p>
          <p>Fashion anak perempuan & laki-laki</p>
        </div>
      </div>
    </footer>
  );
}
