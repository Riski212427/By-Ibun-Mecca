# Security Specification — By Ibun Mecca

## 1. Data Invariants
1. **Default Deny**: Semua path di luar `/products`, `/settings/store`, dan `/admins` ditolak untuk baca maupun tulis.
2. **Public Catalog Read, Admin-Only Write**: Pengunjung tanpa login hanya boleh membaca `/products` dan `/settings/store`. Tidak ada operasi `create`, `update`, atau `delete` yang diizinkan bagi non-admin.
3. **Verified Admin Identity**: Hak admin hanya diberikan kepada pengguna dengan `request.auth.token.email_verified == true` yang emailnya `riskiromdoni24@gmail.com` atau UID-nya terdaftar di `/admins/{uid}`.
4. **Immutable Ownership & Timestamps**: `createdBy` dan `createdAt` tidak dapat diubah setelah dokumen produk dibuat; `createdAt` dan `updatedAt` harus persis `request.time`.
5. **Bounded Payload & Safe URLs**: Semua string memiliki batas panjang maksimum, array `sizes` dan `colors` dibatasi 1–10 elemen, dan `imageUrl` hanya menerima string kosong, `https://...`, atau `/src/assets/...` (menolak `javascript:` dan `data:`).
6. **Zero Shadow Fields**: Setiap `create` memakai `hasAll()` dan `hasOnly()`; setiap `update` memakai `affectedKeys().hasOnly()`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Product Create**: Pengunjung anonim mengirim `POST /products/p1` -> `PERMISSION_DENIED`.
2. **Non-Admin Signed-In Product Delete**: User Google biasa menghapus `/products/p1` -> `PERMISSION_DENIED`.
3. **Email Spoofing Attack**: Token mengklaim `email == 'riskiromdoni24@gmail.com'` tetapi `email_verified == false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Product**: Admin menyisipkan field tak dikenal `isFree: true` pada `create` -> `PERMISSION_DENIED`.
5. **Self-Assigned Admin Escalation**: User biasa mencoba membuat `/admins/{selfUid}` dengan `role: "admin"` -> `PERMISSION_DENIED`.
6. **XSS URL Poisoning**: Admin menyimpan `imageUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
7. **Base64 Bloat Attack**: Admin menyimpan `imageUrl: "data:image/png;base64,..."` -> `PERMISSION_DENIED`.
8. **Invalid Path ID Poisoning**: Membuat `/products/invalid$id/../hack` -> `PERMISSION_DENIED`.
9. **Immutable Timestamp Tampering**: Admin mengubah `createdAt` saat `update` produk -> `PERMISSION_DENIED`.
10. **Negative Price / Stock Attack**: Admin menulis `price: -5000` atau `stock: -1` -> `PERMISSION_DENIED`.
11. **Unbounded Array Attack**: Admin menulis `sizes` berisi 25 elemen -> `PERMISSION_DENIED`.
12. **WhatsApp Format Poisoning**: Admin menulis `whatsappNumber: "+62 812-abc"` (bukan digit murni) -> `PERMISSION_DENIED`.

## 3. Verification Note
Aturan diperiksa secara statis menggunakan `@firebase/eslint-plugin-security-rules` dan disinkronkan verbatim dengan skema `firebase-blueprint.json` serta validator klien `src/lib/validation.ts`.
