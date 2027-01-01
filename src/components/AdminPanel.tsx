import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  ImagePlus,
  LogIn,
  LogOut,
  MailCheck,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  displayAdminIdentity,
  isUsernameAuthEmail,
} from '../lib/firebase';
import { compressImageFile } from '../lib/imageUpload';
import {
  formatRupiah,
  sanitizeListInput,
  VALIDATION_LIMITS,
  validateProductInput,
  validateStoreSettings,
} from '../lib/validation';
import {
  createAdminAccount,
  createProduct,
  deleteAdminAccount,
  deleteProduct,
  fetchAdminAccounts,
  saveStoreSettings,
  updateProduct,
} from '../services/storeService';
import {
  AdminAccount,
  PRODUCT_CATEGORIES,
  Product,
  ProductCategory,
  ProductFormInput,
  StoreSettings,
} from '../types';
import { ProductImage } from './ProductImage';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isOwner: boolean;
  adminChecking: boolean;
  products: Product[];
  store: StoreSettings;
  onLogin: () => Promise<void>;
  onEmailLogin: (email: string, password: string) => Promise<string | null>;
  onPasswordReset: (email: string) => Promise<string | null>;
  onResendVerification: () => Promise<void>;
  onRefreshAuth: () => Promise<void>;
  onLogout: () => Promise<void>;
  onBackToStore: () => void;
  onRefreshData: () => Promise<void>;
  onNotify: (message: string) => void;
}

const EMPTY_FORM: ProductFormInput = {
  name: '',
  category: 'Perempuan',
  ageRange: '2–6 Tahun',
  price: 0,
  stock: 0,
  description: '',
  material: '',
  imageUrl: '',
  sizes: [],
  colors: [],
  isFeatured: true,
};

function parseFriendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed.error) {
      const lower = parsed.error.toLowerCase();
      if (lower.includes('quota')) {
        return 'Layanan sedang sibuk. Silakan coba lagi beberapa saat nanti.';
      }
      if (lower.includes('permission')) {
        return 'Akses ditolak. Pastikan Anda masuk sebagai pemilik toko dan aturan keamanan Firestore terbaru sudah di-Publish.';
      }
      if (lower.includes('timeout') || lower.includes('batas waktu')) {
        return parsed.error;
      }
      if (lower.includes('offline') || lower.includes('not found')) {
        return 'Database tidak dapat dihubungi. Periksa nilai firestoreDatabaseId pada konfigurasi Firebase.';
      }
      return parsed.error;
    }
  } catch {
    // Plain validation message
  }
  return raw || 'Terjadi kendala saat menyimpan perubahan.';
}

export function AdminPanel({
  user,
  authReady,
  isAdmin,
  isOwner,
  adminChecking,
  products,
  store,
  onLogin,
  onEmailLogin,
  onPasswordReset,
  onResendVerification,
  onRefreshAuth,
  onLogout,
  onBackToStore,
  onRefreshData,
  onNotify,
}: AdminPanelProps) {
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormInput>(EMPTY_FORM);
  const [sizesText, setSizesText] = useState('');
  const [colorsText, setColorsText] = useState('');
  const [priceText, setPriceText] = useState('');
  const [stockText, setStockText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragOverPhoto, setDragOverPhoto] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [settingsForm, setSettingsForm] = useState<StoreSettings>(store);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [resendingVerification, setResendingVerification] = useState(false);

  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [adminFormError, setAdminFormError] = useState('');
  const [deleteAdminTarget, setDeleteAdminTarget] = useState<AdminAccount | null>(null);
  const [deletingAdmin, setDeletingAdmin] = useState(false);

  useEffect(() => {
    setSettingsForm(store);
  }, [store]);

  useEffect(() => {
    if (!isOwner || !user) {
      setAdminAccounts([]);
      return;
    }
    let cancelled = false;
    setLoadingAdmins(true);
    fetchAdminAccounts()
      .then((list) => {
        if (!cancelled) setAdminAccounts(list);
      })
      .catch(() => {
        if (!cancelled) setAdminFormError('Daftar akun admin belum dapat dimuat.');
      })
      .finally(() => {
        if (!cancelled) setLoadingAdmins(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOwner, user]);

  const openCreateForm = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setSizesText('');
    setColorsText('');
    setPriceText('');
    setStockText('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      category: product.category,
      ageRange: product.ageRange,
      price: product.price,
      stock: product.stock,
      description: product.description,
      material: product.material,
      imageUrl: product.imageUrl,
      sizes: product.sizes,
      colors: product.colors,
      isFeatured: product.isFeatured,
    });
    setSizesText(product.sizes.join(', '));
    setColorsText(product.colors.join(', '));
    setPriceText(String(product.price));
    setStockText(String(product.stock));
    setFormError('');
    setFormOpen(true);
  };

  const handleProcessPhotoFile = async (file: File) => {
    setUploadingPhoto(true);
    setFormError('');
    try {
      const dataUrl = await compressImageFile(file);
      setForm((f) => ({ ...f, imageUrl: dataUrl }));
      onNotify('Foto produk siap disimpan.');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Gagal memproses foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePhotoInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleProcessPhotoFile(file);
    }
    e.target.value = '';
  };

  const handlePhotoDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleProcessPhotoFile(file);
    }
  };

  const handleProductSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const payload: ProductFormInput = {
      ...form,
      price: Number(priceText),
      stock: Number(stockText),
      sizes: sanitizeListInput(sizesText, VALIDATION_LIMITS.sizesMax, VALIDATION_LIMITS.sizeItemMax),
      colors: sanitizeListInput(colorsText, VALIDATION_LIMITS.colorsMax, VALIDATION_LIMITS.colorItemMax),
    };

    const validationError = validateProductInput(payload);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload, user.uid);
        onNotify(`Produk "${payload.name}" berhasil diperbarui.`);
      } else {
        await createProduct(payload, user.uid);
        onNotify(`Produk "${payload.name}" berhasil ditambahkan.`);
      }
      setFormOpen(false);
      await onRefreshData();
    } catch (error) {
      setFormError(parseFriendlyError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      onNotify(`Produk "${deleteTarget.name}" telah dihapus.`);
      setDeleteTarget(null);
      await onRefreshData();
    } catch (error) {
      onNotify(parseFriendlyError(error));
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const err = validateStoreSettings(settingsForm);
    if (err) {
      setSettingsError(err);
      return;
    }
    setSettingsSaving(true);
    setSettingsError('');
    try {
      await saveStoreSettings(settingsForm, user.uid);
      onNotify('Pengaturan toko dan nomor WhatsApp berhasil disimpan.');
      await onRefreshData();
    } catch (error) {
      setSettingsError(parseFriendlyError(error));
    } finally {
      setSettingsSaving(false);
    }
  };

  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  return (
    <section className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10">
      <div className="flex flex-nowrap items-center justify-between gap-2 mb-6 sm:mb-8">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Etalase</span>
          </button>
        </div>

        {user && (
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-ink">
                {user.displayName || displayAdminIdentity(user.email)}
              </p>
              <p className="text-xs text-muted">{displayAdminIdentity(user.email)}</p>
            </div>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border-warm bg-surface text-xs font-semibold text-ink hover:bg-surface-soft transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        )}
      </div>

      {/* Loading Auth State */}
      {!authReady || adminChecking ? (
        <div className="sketch-paper rounded-3xl p-12 text-center text-sm text-muted">
          Memeriksa sesi login admin...
        </div>
      ) : !user ? (
        /* Signed Out View */
        <div className="max-w-md mx-auto sketch-paper rounded-[24px] sm:rounded-3xl p-6 sm:p-9">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto mb-4">
              <LogIn className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Masuk sebagai Admin
            </h2>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthError('');
              setAuthNotice('');
              if (!loginEmail.trim() || !loginPassword) {
                setAuthError('Mohon isi username/email dan kata sandi.');
                return;
              }
              setAuthSubmitting(true);
              const err = await onEmailLogin(loginEmail, loginPassword);
              setAuthSubmitting(false);
              if (err) {
                setAuthError(err);
              } else {
                setLoginPassword('');
              }
            }}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Username atau Email
              </label>
              <input
                id="admin-login-email"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={loginEmail}
                onChange={(e) => {
                  setLoginEmail(e.target.value);
                  setAuthError('');
                  setAuthNotice('');
                }}
                placeholder="Contoh: ibunmecca"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs font-semibold text-ink"
                >
                  Kata Sandi
                </label>
                <button
                  type="button"
                  disabled={authSubmitting}
                  onClick={async () => {
                    setAuthError('');
                    setAuthNotice('');
                    if (!loginEmail.trim()) {
                      setAuthError('Isi alamat email dulu untuk reset kata sandi.');
                      return;
                    }
                    setAuthSubmitting(true);
                    const err = await onPasswordReset(loginEmail);
                    setAuthSubmitting(false);
                    if (err) {
                      setAuthError(err);
                    } else {
                      setAuthNotice('Tautan reset kata sandi telah dikirim ke email Anda.');
                    }
                  }}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer disabled:opacity-60"
                >
                  Lupa kata sandi?
                </button>
              </div>
              <div className="relative">
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {authError}
              </p>
            )}
            {authNotice && (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                {authNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer min-h-[46px] disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{authSubmitting ? 'Memproses...' : 'Masuk'}</span>
            </button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <span className="h-px flex-1 bg-border-warm" />
            <span className="text-xs text-muted">atau</span>
            <span className="h-px flex-1 bg-border-warm" />
          </div>

          <button
            type="button"
            disabled={authSubmitting}
            onClick={() => void onLogin()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-full border border-border-warm bg-background text-sm font-semibold text-ink hover:bg-surface-soft transition-colors cursor-pointer min-h-[46px] disabled:opacity-60"
          >
            <span>Masuk dengan Google</span>
          </button>
        </div>
      ) : !user.emailVerified && !isAdmin && !isUsernameAuthEmail(user.email) ? (
        /* Signed In with unverified real email, Waiting for Email Verification */
        <div className="max-w-lg mx-auto sketch-paper rounded-[24px] sm:rounded-3xl p-6 sm:p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-butter-soft text-butter-accent flex items-center justify-center mx-auto mb-4">
            <MailCheck className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink mb-2">
            Verifikasi Email Dulu
          </h2>
          <p className="text-sm text-muted leading-relaxed mb-6">
            Anda masuk sebagai <span className="font-semibold text-ink">{user.email}</span>.
            Klik tautan verifikasi yang dikirim ke kotak masuk (atau folder spam) email Anda
            sebelum membuka panel admin.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void onRefreshAuth()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Sudah Verifikasi</span>
            </button>
            <button
              type="button"
              disabled={resendingVerification}
              onClick={async () => {
                setResendingVerification(true);
                await onResendVerification();
                setResendingVerification(false);
              }}
              className="px-5 py-2.5 rounded-full border border-border-warm bg-background text-sm font-semibold text-ink hover:bg-surface-soft transition-colors cursor-pointer disabled:opacity-60"
            >
              {resendingVerification ? 'Mengirim...' : 'Kirim Ulang Email'}
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="px-5 py-2.5 rounded-full border border-border-warm bg-surface text-sm font-semibold text-muted hover:text-ink transition-colors cursor-pointer"
            >
              Ganti Akun
            </button>
          </div>
        </div>
      ) : !isAdmin ? (
        /* Non-Admin Signed-In Notice */
        <div className="max-w-lg mx-auto sketch-paper rounded-[24px] sm:rounded-3xl p-6 sm:p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-butter-soft text-butter-accent flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink mb-2">
            Akun Belum Terdaftar Admin
          </h2>
          <p className="text-sm text-muted leading-relaxed mb-6">
            Anda masuk sebagai <span className="font-semibold text-ink">{user.email}</span>.
            Hanya akun pemilik toko yang diizinkan mengelola katalog produk.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
            >
              Kembali Belanja
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="px-5 py-2.5 rounded-full border border-border-warm bg-background text-sm font-semibold text-ink hover:bg-surface-soft transition-colors cursor-pointer"
            >
              Ganti Akun
            </button>
          </div>
        </div>
      ) : (
        /* Verified Admin Workspace */
        <div className="flex flex-col gap-6 sm:gap-8">
          {/* Summary Row */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="sketch-card rounded-2xl p-3 sm:p-5">
              <p className="text-[11px] sm:text-xs text-muted leading-tight mb-1">Total Produk</p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {products.length}
              </p>
            </div>
            <div className="sketch-card rounded-2xl p-3 sm:p-5">
              <p className="text-[11px] sm:text-xs text-muted leading-tight mb-1">Total Unit Stok</p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {totalStock}
              </p>
            </div>
            <div className="sketch-card rounded-2xl p-3 sm:p-5">
              <p className="text-[11px] sm:text-xs text-muted leading-tight mb-1">Stok Menipis (≤ 5)</p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {lowStockCount}
              </p>
            </div>
          </div>

          {/* Product Management Header */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">Daftar Produk</h2>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-primary text-white text-xs sm:text-sm font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] sm:min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Produk</span>
            </button>
          </div>

          {/* Product Table & Mobile Cards */}
          <div className="sketch-paper rounded-[24px] sm:rounded-3xl overflow-hidden">
            {products.length === 0 ? (
              <div className="p-8 sm:p-10 text-center text-sm text-muted">
                Belum ada produk. Klik tombol <strong>Tambah Produk</strong> untuk mulai
                menambahkan koleksi.
              </div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="md:hidden divide-y divide-border-warm">
                  {products.map((product) => (
                    <div key={product.id} className="p-3.5 sm:p-4 flex gap-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-surface shrink-0 border border-border-warm/60">
                        <ProductImage src={product.imageUrl} alt={product.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink leading-snug line-clamp-2">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-muted mt-0.5 line-clamp-1">
                          {product.category} · {product.ageRange}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-ink tabular-nums">
                              {formatRupiah(product.price)}
                            </span>
                            <span className="text-muted">·</span>
                            <span
                              className={`tabular-nums ${
                                product.stock <= 5
                                  ? 'font-semibold text-primary'
                                  : 'text-muted'
                              }`}
                            >
                              Stok {product.stock}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(product)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-border-warm bg-background text-xs font-semibold text-ink hover:bg-surface transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Ubah</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-primary/25 text-xs font-semibold text-primary hover:bg-primary-soft transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[680px]">
                  <thead className="bg-surface text-xs text-muted border-b border-border-warm">
                    <tr>
                      <th className="py-3.5 px-5 font-semibold">Produk</th>
                      <th className="py-3.5 px-4 font-semibold">Kategori & Usia</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Harga</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Stok</th>
                      <th className="py-3.5 px-5 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-warm">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-surface/50 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3.5">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface shrink-0">
                              <ProductImage src={product.imageUrl} alt={product.name} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-ink truncate max-w-[240px]">
                                {product.name}
                              </p>
                              <p className="text-xs text-muted truncate max-w-[240px]">
                                {product.sizes.join(', ')}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-muted">
                          {product.category} · {product.ageRange}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-ink tabular-nums">
                          {formatRupiah(product.price)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums">
                          <span
                            className={
                              product.stock <= 5
                                ? 'font-semibold text-primary'
                                : 'text-ink'
                            }
                          >
                            {product.stock}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(product)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border-warm text-xs font-semibold text-ink hover:bg-surface transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Ubah</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-primary/25 text-xs font-semibold text-primary hover:bg-primary-soft transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </div>

          {/* Store Settings Form */}
          <div className="sketch-paper rounded-[24px] sm:rounded-3xl p-5 sm:p-6 md:p-8">
            <h2 className="font-display text-xl font-bold text-ink mb-1">
              Pengaturan Toko & WhatsApp
            </h2>
            <p className="text-sm text-muted mb-6">
              Nomor WhatsApp ini akan menjadi tujuan otomatis setiap pesanan dari keranjang belanja.
            </p>

            <form
              onSubmit={handleSaveSettings}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div>
                <label htmlFor="setting-store-name" className="block text-xs font-semibold text-ink mb-1.5">
                  Nama Toko
                </label>
                <input
                  id="setting-store-name"
                  type="text"
                  maxLength={VALIDATION_LIMITS.storeNameMax}
                  required
                  value={settingsForm.storeName}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, storeName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border-warm text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="setting-whatsapp" className="block text-xs font-semibold text-ink mb-1.5">
                  Nomor WhatsApp Toko (awalan 62)
                </label>
                <input
                  id="setting-whatsapp"
                  type="tel"
                  maxLength={VALIDATION_LIMITS.whatsappMax}
                  required
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, whatsappNumber: e.target.value }))
                  }
                  placeholder="6281234567890"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border-warm text-sm text-ink tabular-nums"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="setting-tagline" className="block text-xs font-semibold text-ink mb-1.5">
                  Slogan Singkat
                </label>
                <input
                  id="setting-tagline"
                  type="text"
                  maxLength={VALIDATION_LIMITS.taglineMax}
                  value={settingsForm.tagline}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, tagline: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border-warm text-sm text-ink"
                />
              </div>

              {settingsError && (
                <p className="md:col-span-2 text-xs font-medium text-primary bg-primary-soft px-3.5 py-2 rounded-xl">
                  {settingsError}
                </p>
              )}

              <div className="md:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={settingsSaving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-ink text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{settingsSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Owner-only Admin Account Management */}
          {isOwner && (
            <div className="sketch-paper rounded-[24px] sm:rounded-3xl p-5 sm:p-6 md:p-8">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink mb-1">
                Kelola Akun Admin
              </h2>
              <p className="text-sm text-muted mb-6">
                Buat akun admin baru dengan username dan kata sandi (tanpa perlu akun Google).
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAdminFormError('');
                  setCreatingAdmin(true);
                  try {
                    const created = await createAdminAccount(
                      newAdminUsername,
                      newAdminPassword,
                      user.uid,
                    );
                    setAdminAccounts((prev) => [created, ...prev]);
                    setNewAdminUsername('');
                    setNewAdminPassword('');
                    setShowNewAdminPassword(false);
                    onNotify(`Akun admin "${created.username || created.email}" berhasil dibuat.`);
                  } catch (error) {
                    setAdminFormError(parseFriendlyError(error));
                  } finally {
                    setCreatingAdmin(false);
                  }
                }}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end mb-7"
              >
                <div className="md:col-span-5">
                  <label
                    htmlFor="new-admin-username"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="new-admin-username"
                    type="text"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={32}
                    value={newAdminUsername}
                    onChange={(e) => {
                      setNewAdminUsername(e.target.value);
                      setAdminFormError('');
                    }}
                    placeholder="Contoh: bunda atau ibunmecca"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border-warm text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="md:col-span-5">
                  <label
                    htmlFor="new-admin-password"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Kata Sandi (min. 6 karakter)
                  </label>
                  <div className="relative">
                    <input
                      id="new-admin-password"
                      type={showNewAdminPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newAdminPassword}
                      onChange={(e) => {
                        setNewAdminPassword(e.target.value);
                        setAdminFormError('');
                      }}
                      placeholder="Buat kata sandi"
                      className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-background border border-border-warm text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewAdminPassword((prev) => !prev)}
                      aria-label={showNewAdminPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-ink cursor-pointer"
                    >
                      {showNewAdminPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={creatingAdmin}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{creatingAdmin ? 'Menyimpan...' : 'Tambah'}</span>
                  </button>
                </div>

                {adminFormError && (
                  <p className="md:col-span-12 text-xs font-medium text-primary bg-primary-soft px-3.5 py-2 rounded-xl">
                    {adminFormError}
                  </p>
                )}
              </form>

              <div className="border-t border-border-warm pt-5">
                <p className="text-xs font-semibold text-muted mb-3">
                  Daftar Admin Tambahan ({adminAccounts.length})
                </p>
                {loadingAdmins ? (
                  <p className="text-sm text-muted">Memuat daftar admin...</p>
                ) : adminAccounts.length === 0 ? (
                  <p className="text-sm text-muted">
                    Belum ada akun admin tambahan. Tambahkan username di atas untuk mulai memberi akses.
                  </p>
                ) : (
                  <div className="divide-y divide-border-warm rounded-2xl border border-border-warm bg-background overflow-hidden">
                    {adminAccounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {displayAdminIdentity(acc.email, acc.username)}
                          </p>
                          <p className="text-xs text-muted">
                            {isUsernameAuthEmail(acc.email) ? 'Akun Username' : acc.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeleteAdminTarget(acc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-primary bg-primary-soft hover:bg-primary hover:text-white transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Admin Confirmation Modal */}
      {deleteAdminTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45 backdrop-blur-[2px]"
          onClick={() => !deletingAdmin && setDeleteAdminTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Hapus akses admin"
        >
          <div
            className="w-full max-w-sm sketch-paper rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold text-ink mb-2">
              Hapus Akses Admin?
            </h3>
            <p className="text-sm text-muted leading-relaxed mb-6">
              Akun{' '}
              <strong className="text-ink">
                {displayAdminIdentity(deleteAdminTarget.email, deleteAdminTarget.username)}
              </strong>{' '}
              tidak akan bisa lagi mengelola produk atau pengaturan toko.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingAdmin}
                onClick={() => setDeleteAdminTarget(null)}
                className="px-4 py-2 rounded-full border border-border-warm bg-background text-sm font-semibold text-ink hover:bg-surface-soft transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingAdmin}
                onClick={async () => {
                  setDeletingAdmin(true);
                  try {
                    await deleteAdminAccount(deleteAdminTarget.id);
                    setAdminAccounts((prev) =>
                      prev.filter((a) => a.id !== deleteAdminTarget.id),
                    );
                    onNotify(
                      `Akses admin "${displayAdminIdentity(
                        deleteAdminTarget.email,
                        deleteAdminTarget.username,
                      )}" berhasil dihapus.`,
                    );
                    setDeleteAdminTarget(null);
                  } catch (error) {
                    setAdminFormError(parseFriendlyError(error));
                    setDeleteAdminTarget(null);
                  } finally {
                    setDeletingAdmin(false);
                  }
                }}
                className="px-5 py-2 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
              >
                {deletingAdmin ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/45 backdrop-blur-[2px]"
          onClick={() => setFormOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={editingProduct ? 'Ubah produk' : 'Tambah produk baru'}
        >
          <div
            className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-background border border-border-warm rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-8 shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-5 sm:mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                {editingProduct ? 'Ubah Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-surface-soft text-ink flex items-center justify-center cursor-pointer"
                aria-label="Tutup form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="prod-name" className="block text-xs font-semibold text-ink mb-1">
                  Nama Produk
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.productNameMax}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Dress Import Korea Bunga Peach"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="prod-category" className="block text-xs font-semibold text-ink mb-1">
                  Kategori
                </label>
                <select
                  id="prod-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value as ProductCategory }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prod-age" className="block text-xs font-semibold text-ink mb-1">
                  Rentang Usia
                </label>
                <input
                  id="prod-age"
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.ageRangeMax}
                  value={form.ageRange}
                  onChange={(e) => setForm((f) => ({ ...f, ageRange: e.target.value }))}
                  placeholder="Contoh: 2–6 Tahun"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="prod-price" className="block text-xs font-semibold text-ink mb-1">
                  Harga (Rp)
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={1}
                  max={VALIDATION_LIMITS.priceMax}
                  required
                  value={priceText}
                  onChange={(e) => setPriceText(e.target.value)}
                  placeholder="Contoh: 129000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60 tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="prod-stock" className="block text-xs font-semibold text-ink mb-1">
                  Stok Tersedia
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min={0}
                  max={VALIDATION_LIMITS.stockMax}
                  step={1}
                  required
                  value={stockText}
                  onChange={(e) => setStockText(e.target.value)}
                  placeholder="Contoh: 1"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60 tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="prod-sizes" className="block text-xs font-semibold text-ink mb-1">
                  Ukuran (pisahkan dengan koma)
                </label>
                <input
                  id="prod-sizes"
                  type="text"
                  required
                  value={sizesText}
                  onChange={(e) => setSizesText(e.target.value)}
                  placeholder="Contoh: 1-2T, 3-4T, 5-6T"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60"
                />
              </div>

              <div>
                <label htmlFor="prod-colors" className="block text-xs font-semibold text-ink mb-1">
                  Warna (pisahkan dengan koma)
                </label>
                <input
                  id="prod-colors"
                  type="text"
                  required
                  value={colorsText}
                  onChange={(e) => setColorsText(e.target.value)}
                  placeholder="Contoh: Krem, Peach, Biru"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prod-material" className="block text-xs font-semibold text-ink mb-1">
                  Bahan & Kondisi
                </label>
                <input
                  id="prod-material"
                  type="text"
                  maxLength={VALIDATION_LIMITS.materialMax}
                  value={form.material}
                  onChange={(e) => setForm((f) => ({ ...f, material: e.target.value }))}
                  placeholder="Contoh: Katun import · Like new 9/10"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink placeholder:text-muted/60"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prod-desc" className="block text-xs font-semibold text-ink mb-1">
                  Deskripsi Produk
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  maxLength={VALIDATION_LIMITS.descriptionMax}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Tulis brand/asal import, detail kondisi (like new atau minus ringan), serta ukuran aktual bila perlu."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm text-ink resize-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prod-image" className="block text-xs font-semibold text-ink mb-2">
                  Foto Produk
                </label>

                <input
                  ref={fileInputRef}
                  id="prod-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoInputChange}
                  className="hidden"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverPhoto(true);
                  }}
                  onDragLeave={() => setDragOverPhoto(false)}
                  onDrop={handlePhotoDrop}
                  className={`rounded-2xl border-2 border-dashed p-4 transition-colors flex flex-col sm:flex-row items-center gap-4 ${
                    dragOverPhoto
                      ? 'border-primary bg-primary-soft/40'
                      : 'border-border-warm bg-surface/70'
                  }`}
                >
                  <div className="w-32 aspect-[4/3] rounded-xl overflow-hidden bg-background border border-border-warm shrink-0">
                    {form.imageUrl ? (
                      <ProductImage src={form.imageUrl} alt={form.name || 'Pratinjau foto'} />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-muted gap-1">
                        <ImagePlus className="w-6 h-6 text-primary/70" strokeWidth={1.6} />
                        <span className="text-[11px]">Belum ada foto</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 text-center sm:text-left min-w-0">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingPhoto
                            ? 'Memproses foto...'
                            : form.imageUrl
                              ? 'Ganti Foto'
                              : 'Upload Foto'}
                        </span>
                      </button>

                      {form.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, imageUrl: '' }))}
                          className="px-3.5 py-2 rounded-full border border-border-warm bg-background text-xs font-semibold text-muted hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                      Pilih dari galeri/kamera atau tarik foto ke sini (JPG, PNG, WebP).
                      Otomatis dikompres agar cepat dimuat.
                    </p>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                    className="w-4 h-4 accent-primary rounded"
                  />
                  <span>Tampilkan sebagai produk unggulan</span>
                </label>
              </div>

              {formError && (
                <p className="sm:col-span-2 text-xs font-medium text-primary bg-primary-soft px-3.5 py-2.5 rounded-xl">
                  {formError}
                </p>
              )}

              <div className="sm:col-span-2 pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-border-warm text-sm font-semibold text-ink hover:bg-surface transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Menyimpan...'
                    : editingProduct
                      ? 'Simpan Perubahan'
                      : 'Tambahkan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45 backdrop-blur-[2px]"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus produk"
        >
          <div
            className="w-full max-w-sm bg-background border border-border-warm rounded-3xl p-6 shadow-2xl text-center animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold text-ink mb-2">Hapus Produk?</h3>
            <p className="text-sm text-muted mb-6">
              Produk <span className="font-semibold text-ink">"{deleteTarget.name}"</span> akan
              dihapus permanen dari katalog toko.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-5 py-2.5 rounded-full border border-border-warm text-sm font-semibold text-ink hover:bg-surface transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 transition-colors cursor-pointer"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
