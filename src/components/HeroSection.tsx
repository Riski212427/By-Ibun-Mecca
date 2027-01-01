import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../data/sampleProducts';
import { formatRupiah } from '../lib/validation';
import { Product, ProductCategory } from '../types';

interface HeroSectionProps {
  tagline: string;
  products: Product[];
  onExploreCatalog: (category?: ProductCategory | 'Semua') => void;
  onSelectProduct: (product: Product) => void;
}

const AUTO_SLIDE_MS = 4500;
const MAX_HERO_SLIDES = 5;

export function HeroSection({
  tagline,
  products,
  onExploreCatalog,
  onSelectProduct,
}: HeroSectionProps) {
  const slides = useMemo(() => {
    const withPhotos = products.filter((p) => p.imageUrl && p.imageUrl.trim().length > 0);
    return [...withPhotos]
      .sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return b.createdAtMs - a.createdAtMs;
      })
      .slice(0, MAX_HERO_SLIDES);
  }, [products]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] ?? null;

  useEffect(() => {
    if (slides.length < 2 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  const handlePrev = () => {
    if (slides.length < 2) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    if (slides.length < 2) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section className="max-w-6xl mx-auto px-4 md:px-8 pt-4 pb-6 md:pt-10 md:pb-12">
      <div className="sketch-paper rounded-[26px] sm:rounded-[34px] p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          {/* Left column: editorial copy & single focal CTA */}
          <div className="lg:col-span-5 flex flex-col justify-center animate-soft-fade">
            <h1
              className="font-display font-bold text-ink leading-[1.08] tracking-tight mb-4 sm:mb-5"
              style={{ fontSize: 'clamp(1.9rem, 4.2vw, 3.5rem)', textWrap: 'balance' }}
            >
              Baju anak import & thrift unik untuk si kecil
            </h1>
            <p className="text-sm sm:text-[15px] md:text-base text-muted leading-relaxed max-w-[44ch] mb-6 sm:mb-8">
              {tagline} Pilihan model luar negeri dan preloved terawat yang sudah
              disortir bersih satu per satu — stok terbatas, siapa cepat dia dapat.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 mb-6 sm:mb-8">
              <button
                type="button"
                onClick={() => onExploreCatalog('Semua')}
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                <span>Lihat Koleksi</span>
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onExploreCatalog('Perempuan')}
                className="text-sm font-semibold text-ink hover:text-primary border-b border-ink/25 hover:border-primary pb-0.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Perempuan
              </button>
              <button
                type="button"
                onClick={() => onExploreCatalog('Laki-Laki')}
                className="text-sm font-semibold text-ink hover:text-sky-accent border-b border-ink/25 hover:border-sky-accent pb-0.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Laki-Laki
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted pt-4 sm:pt-5 border-t border-border-warm">
              <span>Import & thrift pilihan</span>
              <span aria-hidden="true">·</span>
              <span>Bersih & siap pakai</span>
              <span aria-hidden="true">·</span>
              <span>Siap kirim seluruh Indonesia</span>
            </div>
          </div>

          {/* Right column: automatic product showcase slider with static fallback */}
          <div className="lg:col-span-7 animate-soft-fade">
            <div
              className="relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[420px] rounded-[22px] sm:rounded-[28px] overflow-hidden bg-surface group"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onFocusCapture={() => setIsPaused(true)}
              onBlurCapture={() => setIsPaused(false)}
            >
              {slides.length === 0 ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Koleksi baju anak perempuan gaun floral peach dan kemeja linen biru anak laki-laki By Ibun Mecca"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center lg:h-full"
                />
              ) : (
                <>
                  {slides.map((product, index) => {
                    const isActive = index === safeIndex;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        aria-hidden={!isActive}
                        tabIndex={isActive ? 0 : -1}
                        aria-label={`Lihat detail ${product.name}`}
                        className={`absolute inset-0 w-full h-full text-left cursor-pointer transition-opacity duration-700 ease-in-out focus:outline-none ${
                          isActive ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                        }`}
                      >
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent" />
                      </button>
                    );
                  })}

                  {/* Active product caption overlay */}
                  {activeSlide && (
                    <div className="absolute inset-x-0 bottom-0 z-20 p-4 sm:p-6 flex flex-col items-start gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-4 pointer-events-none">
                      <div className="w-full min-w-0 text-white">
                        <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.08em] text-white/85 mb-0.5 sm:mb-1">
                          {activeSlide.isFeatured ? 'Pilihan Favorit' : 'Produk Terbaru'} ·{' '}
                          {activeSlide.category}
                        </p>
                        <p className="font-display text-base sm:text-xl font-bold leading-tight truncate">
                          {activeSlide.name}
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-white/95 mt-0.5 tabular-nums">
                          {formatRupiah(activeSlide.price)}
                        </p>
                      </div>

                      {slides.length > 1 && (
                        <div className="flex items-center gap-1.5 shrink-0 sm:pb-1 pointer-events-auto">
                          {slides.map((product, index) => {
                            const isActive = index === safeIndex;
                            return (
                              <button
                                key={product.id}
                                type="button"
                                onClick={() => setActiveIndex(index)}
                                aria-label={`Tampilkan produk ${index + 1}: ${product.name}`}
                                aria-current={isActive ? 'true' : undefined}
                                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                                  isActive
                                    ? 'w-6 bg-white'
                                    : 'w-2 bg-white/50 hover:bg-white/80'
                                }`}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Subtle previous / next controls */}
                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Produk sebelumnya"
                        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-ink shadow-sm flex items-center justify-center transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Produk berikutnya"
                        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-ink shadow-sm flex items-center justify-center transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
