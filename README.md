# PERBAKIN BANJARBARU

Project React + Vite untuk PERBAKIN BANJARBARU. Versi ini sudah disesuaikan agar bisa di-deploy ke Vercel tanpa mengganti database Supabase yang sudah ada.

## Database

Database tetap memakai Supabase project lama:

- Project ID: `rxjpllxzayakrplwekff`
- Endpoint frontend: `https://rxjpllxzayakrplwekff.supabase.co`
- Edge Function yang dipakai aplikasi: `make-server-36820f0a`

Konfigurasi default ada di `utils/supabase/info.tsx`. Di Vercel, environment variable bersifat opsional karena file tersebut sudah memiliki fallback ke database lama.

## Jalankan lokal

```bash
npm install --legacy-peer-deps
npm run dev
```

## Build lokal

```bash
npm run build
```

## Deploy ke Vercel

1. Upload/push folder ini ke GitHub.
2. Import repository di Vercel.
3. Framework preset: `Vite`.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Install command: `npm install --legacy-peer-deps`.
7. Deploy.

File `vercel.json` sudah disiapkan agar routing React tidak 404 saat halaman seperti `/data-atlet`, `/absensi`, atau `/skoring` dibuka langsung.

## Environment variable Vercel, opsional

Boleh ditambahkan di Settings → Environment Variables:

```env
VITE_SUPABASE_PROJECT_ID=rxjpllxzayakrplwekff
VITE_SUPABASE_ANON_KEY=public_anon_key_supabase_yang_sama
```

Jika tidak diisi, aplikasi tetap memakai database lama dari fallback.
