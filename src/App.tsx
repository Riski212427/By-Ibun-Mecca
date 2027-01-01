import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  Heart,
  MessageCircle,
  PackageCheck,
  Search,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductImage } from './components/ProductImage';
import { ProductModal } from './components/ProductModal';
import { DEFAULT_STORE_SETTINGS } from './data/sampleProducts';
import {
  auth,
  googleProvider,
  isUsernameAuthEmail,
  loginIdentifierToEmail,
  OWNER_EMAIL,
} from './lib/firebase';
import { formatRupiah } from './lib/validation';
import {
  checkIsUserAdmin,
  fetchProducts,
  fetchStoreSettings,
} from './services/storeService';
import {
  AppView,
  CartItem,
  PRODUCT_CATEGORIES,
  Product,
  ProductCategory,
  SortOption,
  StoreSettings,
} from './types';

const CART_STORAGE_KEY = 'by_ibun_mecca_cart_v1';

function loadStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const catalogRef = useRef<HTMLElement | null>(null);

  const [activeView, setActiveView] = useState<AppView>('store');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecking, setAdminChecking] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'Semua'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadStoredCart());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [cartItems]);

  const loadStoreData = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError('');
    try {
      const [items, settings] = await Promise.all([fetchProducts(), fetchStoreSettings()]);
      setProducts(items);
      setStoreSettings(settings);
    } catch (error) {
      console.error('Failed to load catalog:', error);
      setCatalogError('Koleksi belum dapat dimuat saat ini. Silakan coba muat ulang beberapa saat lagi.');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadStoreData();
  }, [loadStoreData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        setAdminChecking(true);
        const ok = await checkIsUserAdmin(
          currentUser.uid,
          currentUser.email,
          currentUser.emailVerified,
        );
        setIsAdmin(ok);
        setAdminChecking(false);
      } else {
        setIsAdmin(false);
        setAdminChecking(false);
      }
    });
    return unsubscribe;
  }, []);

  const mapAuthError = (error: unknown): string => {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email atau kata sandi salah.';
      case 'auth/invalid-email':
        return 'Format email tidak valid.';
      case 'auth/user-disabled':
        return 'Akun ini sedang dinonaktifkan.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
      case 'auth/network-request-failed':
        return 'Koneksi internet bermasalah. Silakan coba lagi.';
      default:
        return 'Gagal memproses autentikasi. Silakan coba kembali.';
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Berhasil masuk dengan akun Google.');
    } catch (error) {
      console.error('Google Sign-In failed:', error);
      notify('Login Google dibatalkan atau gagal. Silakan coba kembali.');
    }
  };

  const handleEmailLogin = async (identifier: string, password: string): Promise<string | null> => {
    const trimmed = identifier.trim();
    const authEmail = loginIdentifierToEmail(trimmed);
    const isUsernameLogin = !trimmed.includes('@');
    try {
      const cred = await signInWithEmailAndPassword(auth, authEmail, password);
      if (!isUsernameLogin && !cred.user.emailVerified) {
        notify('Berhasil masuk. Verifikasi email Anda dulu jika akun ini bukan username admin.');
      } else {
        notify('Berhasil masuk.');
      }
      return null;
    } catch (error) {
      console.error('Credential Sign-In failed:', error);
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-email'
      ) {
        return 'Username/email atau kata sandi salah.';
      }
      return mapAuthError(error);
    }
  };

  const handlePasswordReset = async (identifier: string): Promise<string | null> => {
    const trimmed = identifier.trim();
    if (!trimmed.includes('@') || isUsernameAuthEmail(trimmed)) {
      return 'Reset kata sandi lewat email hanya untuk akun email asli. Untuk akun username, minta pemilik toko membuat ulang akun.';
    }
    try {
      await sendPasswordResetEmail(auth, trimmed);
      notify('Tautan reset kata sandi telah dikirim ke email Anda.');
      return null;
    } catch (error) {
      console.error('Password reset failed:', error);
      return mapAuthError(error);
    }
  };

  const handleResendVerification = async (): Promise<void> => {
    const current = auth.currentUser;
    if (!current) return;
    try {
      await sendEmailVerification(current);
      notify('Email verifikasi baru sudah dikirim. Cek kotak masuk atau folder spam.');
    } catch (error) {
      console.error('Verification email failed:', error);
      notify(mapAuthError(error));
    }
  };

  const handleRefreshAuth = async (): Promise<void> => {
    const current = auth.currentUser;
    if (!current) return;
    setAdminChecking(true);
    try {
      await current.reload();
      await current.getIdToken(true);
      const refreshed = auth.currentUser;
      if (refreshed) {
        setUser(refreshed);
        const ok = await checkIsUserAdmin(
          refreshed.uid,
          refreshed.email,
          refreshed.emailVerified,
        );
        setIsAdmin(ok);
        if (refreshed.emailVerified && ok) {
          notify('Email terverifikasi. Selamat datang di panel admin.');
        } else if (!refreshed.emailVerified) {
          notify('Email masih belum terverifikasi. Klik tautan di email Anda terlebih dahulu.');
        }
      }
    } catch (error) {
      console.error('Auth refresh failed:', error);
      notify('Gagal memeriksa status verifikasi. Silakan coba lagi.');
    } finally {
      setAdminChecking(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      notify('Anda telah keluar.');
    } catch {
      notify('Gagal keluar dari sesi saat ini.');
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCategory = categoryFilter === 'Semua' || product.category === categoryFilter;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.ageRange.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [products, categoryFilter, searchQuery, sortBy]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  const handleNavigateStore = (category?: ProductCategory | 'Semua') => {
    setActiveView('store');
    if (category) {
      setCategoryFilter(category);
    }
    window.setTimeout(() => {
      if (category && catalogRef.current) {
        catalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  };

  const handleAddToCart = (product: Product, size: string, color: string, quantity: number) => {
    const key = `${product.id}__${size}__${color}`;
    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((item) => (item.key === key ? { ...item, quantity: nextQty } : item));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          imageUrl: product.imageUrl,
          size,
          color,
          quantity: Math.min(product.stock, quantity),
          maxStock: product.stock,
        },
      ];
    });
    notify(`${product.name} (${size}) masuk ke keranjang.`);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(item.maxStock, next) };
        })
        .filter((item): item is CartItem => item !== null),
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen flex flex-col text-ink">
        <div className="storybook-backdrop" aria-hidden="true" />
        <div className="relative z-10 flex flex-col min-h-screen">
        <Header
          storeName={storeSettings.storeName}
          activeView={activeView}
          cartCount={cartCount}
          onNavigateStore={handleNavigateStore}
          onOpenAdmin={() => {
            setActiveView('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCart={() => setCartOpen(true)}
        />

        <main className="flex-1">
          {activeView === 'admin' ? (
            <AdminPanel
              user={user}
              authReady={authReady}
              isAdmin={isAdmin}
              isOwner={Boolean(
                user?.emailVerified && user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase(),
              )}
              adminChecking={adminChecking}
              products={products}
              store={storeSettings}
              onLogin={handleLogin}
              onEmailLogin={handleEmailLogin}
              onPasswordReset={handlePasswordReset}
              onResendVerification={handleResendVerification}
              onRefreshAuth={handleRefreshAuth}
              onLogout={handleLogout}
              onBackToStore={() => handleNavigateStore('Semua')}
              onRefreshData={loadStoreData}
              onNotify={notify}
            />
          ) : (
            <>
              <HeroSection
                tagline={storeSettings.tagline}
                products={products}
                onExploreCatalog={(cat) => handleNavigateStore(cat || 'Semua')}
                onSelectProduct={(product) => setSelectedProduct(product)}
              />

              {/* Catalog Section */}
              <section
                ref={catalogRef}
                id="katalog"
                className="max-w-6xl mx-auto px-4 md:px-8 pt-6 sm:pt-10 pb-10 sm:pb-12 scroll-mt-20"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 md:gap-4 mb-5 sm:mb-6 sketch-paper rounded-[22px] sm:rounded-[26px] px-4 py-4 sm:px-6 sm:py-5">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                      Kurasi Import & Thrift Si Kecil
                    </h2>
                    <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                      Setiap model terbatas — klik produk untuk cek kondisi, bahan, ukuran, atau warna.
                    </p>
                  </div>
                  <p className="text-xs text-muted tabular-nums">
                    Menampilkan {filteredProducts.length} produk
                  </p>
                </div>

                {catalogError && (
                  <p className="mb-5 text-xs text-muted bg-butter-soft/70 border border-butter-accent/20 rounded-xl px-4 py-2.5">
                    {catalogError}
                  </p>
                )}

                {/* Filter & Search Toolbar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
                  <div
                    role="tablist"
                    aria-label="Filter kategori produk"
                    className="flex items-center gap-1 p-1 sm:p-1.5 rounded-2xl bg-background/88 backdrop-blur-sm border border-border-warm overflow-x-auto max-w-full shadow-sm"
                  >
                    {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => {
                      const active = categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setCategoryFilter(cat)}
                          className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                            active
                              ? 'bg-background text-ink shadow-sm'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                    <div className="relative flex-1 sm:w-64">
                      <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari gaun, piyama, setelan..."
                        aria-label="Cari produk"
                        className="w-full min-h-[42px] pl-10 pr-4 py-2.5 rounded-full bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/70"
                      />
                    </div>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Urutkan produk"
                      className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 rounded-full bg-surface border border-border-warm text-sm text-ink font-medium cursor-pointer"
                    >
                      <option value="newest">Terbaru</option>
                      <option value="price-asc">Harga Terendah</option>
                      <option value="price-desc">Harga Tertinggi</option>
                    </select>
                  </div>
                </div>

                {/* Product Grid */}
                {loadingCatalog ? (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-7">
                    {[1, 2, 3, 4, 5, 6].map((idx) => (
                      <div key={idx} className="animate-pulse">
                        <div className="aspect-square sm:aspect-[4/3] rounded-[16px] sm:rounded-[24px] bg-surface mb-3 sm:mb-4" />
                        <div className="h-3 w-20 sm:w-28 bg-surface rounded mb-2" />
                        <div className="h-4 sm:h-5 w-full sm:w-48 bg-surface rounded mb-2" />
                        <div className="h-4 w-20 sm:w-24 bg-surface rounded" />
                      </div>
                    ))}
                  </div>
                ) : products.length === 0 ? (
                  <div className="sketch-paper rounded-3xl px-6 py-16 text-center">
                    <p className="font-display text-xl font-bold text-ink mb-2">
                      Koleksi terbaru segera hadir
                    </p>
                    <p className="text-sm text-muted max-w-md mx-auto">
                      Kami sedang menyiapkan pilihan baju lucu terbaik untuk si kecil. Silakan
                      hubungi kami melalui WhatsApp untuk informasi ketersediaan stok.
                    </p>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="sketch-paper rounded-3xl px-6 py-14 text-center">
                    <p className="font-display text-xl font-bold text-ink mb-2">
                      Produk belum ditemukan
                    </p>
                    <p className="text-sm text-muted mb-5">
                      Coba ubah kata kunci pencarian atau pilih kategori lain.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('Semua');
                        setSearchQuery('');
                      }}
                      className="px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-7">
                    {filteredProducts.map((product) => (
                      <article
                        key={product.id}
                        className="group sketch-card flex flex-col rounded-[20px] sm:rounded-[26px] p-2 sm:p-3 cursor-pointer transition-all duration-200 hover:-translate-y-1"
                        onClick={() => setSelectedProduct(product)}
                      >
                        <div className="aspect-square sm:aspect-[4/3] rounded-[14px] sm:rounded-[18px] overflow-hidden bg-surface mb-2.5 sm:mb-3.5 border border-border-warm/60">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>

                        <div className="flex flex-col flex-1 px-1 sm:px-1.5 pb-1">
                          <p className="text-[11px] sm:text-xs text-muted mb-1 line-clamp-1">
                            {product.category} · {product.ageRange}
                            {product.stock <= 0 ? ' · Habis' : ''}
                          </p>
                          <h3 className="font-display text-sm sm:text-[17px] font-bold text-ink group-hover:text-primary transition-colors leading-snug mb-1 sm:mb-1.5 line-clamp-2">
                            {product.name}
                          </h3>
                          <div className="mt-auto flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 pt-1">
                            <span className="text-sm sm:text-[15px] font-bold text-ink tabular-nums">
                              {formatRupiah(product.price)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProduct(product);
                              }}
                              className="text-[11px] sm:text-xs font-semibold text-primary hover:text-primary-hover whitespace-nowrap cursor-pointer"
                            >
                              Pilih Varian
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Soft Value / Craftsmanship Section */}
              <section className="max-w-6xl mx-auto px-4 md:px-8 pt-4 sm:pt-6 pb-6 sm:pb-8">
                <div className="sketch-paper rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 md:p-12">
                  <div className="max-w-xl mb-6 sm:mb-8">
                    <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-ink mb-2">
                      Disortir satu per satu, bersih & siap pakai
                    </h2>
                    <p className="text-sm text-muted leading-relaxed">
                      Setiap koleksi {storeSettings.storeName} dipilih langsung dari barang import
                      luar negeri dan thrift terawat agar tetap nyaman serta stylish dipakai si kecil.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-7 pt-5 sm:pt-6 border-t border-border-warm">
                    <div>
                      <div className="w-10 h-10 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mb-3.5">
                        <Heart className="w-5 h-5" strokeWidth={1.8} />
                      </div>
                      <h3 className="font-display text-base font-bold text-ink mb-1">
                        Import & Thrift Pilihan
                      </h3>
                      <p className="text-sm text-muted leading-relaxed">
                        Model unik dari luar negeri dan preloved pilihan dengan kondisi terawat
                        dan stok terbatas tiap itemnya.
                      </p>
                    </div>

                    <div>
                      <div className="w-10 h-10 rounded-2xl bg-sky-soft text-sky-accent flex items-center justify-center mb-3.5">
                        <Sparkles className="w-5 h-5" strokeWidth={1.8} />
                      </div>
                      <h3 className="font-display text-base font-bold text-ink mb-1">
                        Dicek Detail & Higienis
                      </h3>
                      <p className="text-sm text-muted leading-relaxed">
                        Setiap pakaian diperiksa kondisinya secara jujur, dicuci bersih, dan
                        dikemas rapi sebelum dikirim.
                      </p>
                    </div>

                    <div>
                      <div className="w-10 h-10 rounded-2xl bg-sage-soft text-sage-accent flex items-center justify-center mb-3.5">
                        <MessageCircle className="w-5 h-5" strokeWidth={1.8} />
                      </div>
                      <h3 className="font-display text-base font-bold text-ink mb-1">
                        Tanya Detail via WhatsApp
                      </h3>
                      <p className="text-sm text-muted leading-relaxed">
                        Bisa minta foto detail, cek kondisi, ukuran, serta ongkos kirim langsung
                        bersama admin sebelum pembayaran.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-border-warm flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-2.5 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-ink/70 shrink-0" />
                      Pengiriman ke seluruh Indonesia
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-ink/70 shrink-0" />
                      Stok terbatas, siapa cepat dia dapat
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <PackageCheck className="w-4 h-4 text-ink/70 shrink-0" />
                      Dikemas rapi & higienis
                    </span>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>

        <Footer
          store={storeSettings}
          onNavigateStore={handleNavigateStore}
        />

        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
        />

        <CartDrawer
          open={cartOpen}
          items={cartItems}
          store={storeSettings}
          onClose={() => setCartOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onNotify={notify}
        />

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2.5 px-4 py-2.5 sm:py-3 rounded-2xl sm:rounded-full bg-ink text-white text-xs sm:text-sm font-medium shadow-xl max-w-[92vw]"
          >
            <CheckCircle2 className="w-4 h-4 text-butter-accent shrink-0" />
            <span className="leading-snug">{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 text-white/70 hover:text-white cursor-pointer shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        </div>
      </div>
    </ErrorBoundary>
  );
}
