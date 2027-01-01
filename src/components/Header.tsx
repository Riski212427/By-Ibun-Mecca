import { useState } from 'react';
import { Menu, ShoppingBag, UserCog, X } from 'lucide-react';
import { AppView, ProductCategory } from '../types';

interface HeaderProps {
  storeName: string;
  activeView: AppView;
  cartCount: number;
  onNavigateStore: (category?: ProductCategory | 'Semua') => void;
  onOpenAdmin: () => void;
  onOpenCart: () => void;
}

export function Header({
  storeName,
  activeView,
  cartCount,
  onNavigateStore,
  onOpenAdmin,
  onOpenCart,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLink = (action: () => void) => {
    action();
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-background/82 backdrop-blur-md border-b border-border-warm/80">
      <div className="w-full px-3 sm:px-5 md:px-6 h-14 md:h-16 flex items-center justify-between gap-2 md:gap-8">
        {/* Zone 1: By Ibun Mecca transparent PNG logo tucked in the top-left corner */}
        <button
          type="button"
          onClick={() => handleLink(() => onNavigateStore('Semua'))}
          className="flex items-center shrink-0 cursor-pointer rounded-lg py-1 transition-opacity hover:opacity-85"
          aria-label={storeName}
        >
          <img
            src="/assets/aistudio/logo_by_ibun_mecca.png"
            alt={storeName}
            className="h-7 sm:h-9 md:h-[40px] w-auto object-contain select-none"
          />
        </button>

        {/* Zone 2: 3 concise single-line text navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-muted"
        >
          <button
            type="button"
            onClick={() => onNavigateStore('Semua')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
              activeView === 'store'
                ? 'text-ink border-transparent hover:border-primary'
                : 'border-transparent hover:text-ink hover:border-primary/40'
            }`}
          >
            Koleksi
          </button>
          <button
            type="button"
            onClick={() => onNavigateStore('Perempuan')}
            className="hover:text-ink py-1 border-b-2 border-transparent hover:border-primary/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Perempuan
          </button>
          <button
            type="button"
            onClick={() => onNavigateStore('Laki-Laki')}
            className="hover:text-ink py-1 border-b-2 border-transparent hover:border-sky-accent/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Laki-Laki
          </button>
        </nav>

        {/* Zone 3: Primary Cart action & Admin icon on the right */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] sm:min-h-[40px]"
            aria-label={`Buka keranjang belanja, ${cartCount} barang`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span className="hidden sm:inline">Keranjang</span>
            {cartCount > 0 && (
              <span className="tabular-nums bg-white/25 px-1.5 py-0.5 rounded-full text-[11px] sm:text-xs leading-none">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleLink(onOpenAdmin)}
            title="Panel Admin"
            aria-label="Panel Admin"
            className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border transition-colors shrink-0 cursor-pointer ${
              activeView === 'admin'
                ? 'bg-primary-soft border-primary text-primary'
                : 'bg-surface/80 border-border-warm text-ink hover:bg-surface-soft hover:text-primary'
            }`}
          >
            <UserCog className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full text-ink hover:bg-surface-soft transition-colors shrink-0 cursor-pointer"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border-warm bg-background/95 backdrop-blur-md shadow-lg px-4 py-2.5">
          <nav className="flex flex-col gap-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => handleLink(() => onNavigateStore('Semua'))}
              className="text-left px-3 py-2.5 rounded-xl text-ink hover:bg-surface transition-colors"
            >
              Koleksi
            </button>
            <button
              type="button"
              onClick={() => handleLink(() => onNavigateStore('Perempuan'))}
              className="text-left px-3 py-2.5 rounded-xl text-ink hover:bg-surface transition-colors"
            >
              Perempuan
            </button>
            <button
              type="button"
              onClick={() => handleLink(() => onNavigateStore('Laki-Laki'))}
              className="text-left px-3 py-2.5 rounded-xl text-ink hover:bg-surface transition-colors"
            >
              Laki-Laki
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
