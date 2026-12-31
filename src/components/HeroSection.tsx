import { ArrowDown } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../data/sampleProducts';
import { ProductCategory } from '../types';

interface HeroSectionProps {
  tagline: string;
  onExploreCatalog: (category?: ProductCategory | 'Semua') => void;
}

export function HeroSection({ tagline, onExploreCatalog }: HeroSectionProps) {
  return (
    <section className="max-w-6xl mx-auto px-5 md:px-8 pt-6 pb-8 md:pt-10 md:pb-12">
      <div className="sketch-paper rounded-[34px] p-6 sm:p-8 lg:p-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left column: editorial copy & single focal CTA */}
        <div className="lg:col-span-5 flex flex-col justify-center animate-soft-fade">
          <p className="text-sm font-medium text-primary mb-3">
            Fashion anak usia 1–10 tahun
          </p>
          <h1
            className="font-display font-bold text-ink leading-[1.08] tracking-tight mb-5"
            style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.5rem)', textWrap: 'balance' }}
          >
            Baju lucu & nyaman untuk si kecil setiap hari
          </h1>
          <p className="text-[15px] md:text-base text-muted leading-relaxed max-w-[44ch] mb-8">
            {tagline} Pilihan gaun manis untuk anak perempuan dan setelan santai
            untuk anak laki-laki dari bahan katun lembut yang sejuk dipakai bermain.
          </p>

          <div className="flex flex-wrap items-center gap-4 mb-8">
            <button
              type="button"
              onClick={() => onExploreCatalog('Semua')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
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

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted pt-5 border-t border-border-warm">
            <span>Katun & linen lembut</span>
            <span aria-hidden="true">·</span>
            <span>Pesan langsung via WhatsApp</span>
            <span aria-hidden="true">·</span>
            <span>Siap kirim seluruh Indonesia</span>
          </div>
        </div>

        {/* Right column: studio editorial photo matching container height */}
        <div className="lg:col-span-7 animate-soft-fade">
          <div className="relative h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] rounded-[28px] overflow-hidden bg-surface">
            <img
              src={HERO_IMAGE_PATH}
              alt="Koleksi baju anak perempuan gaun floral peach dan kemeja linen biru anak laki-laki By Ibun Mecca"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center lg:h-full"
            />
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
