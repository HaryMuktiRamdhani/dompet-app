# Dompet — Pengelola Keuangan Pribadi

Aplikasi mobile Android (juga jalan di iOS) untuk mencatat keuangan pribadi dengan gaya **Modern Dark-First Fintech**.

**Teknologi:** React Native + Expo SDK 58 + Expo Router + TypeScript + NativeWind (Tailwind CSS v3) + `react-native-svg` + `lucide-react-native`.

## Cara Menjalankan

```bash
npm install
npx expo start
```

Lalu scan QR code dengan aplikasi **Expo Go** di HP Android kamu (HP dan laptop harus satu jaringan Wi-Fi).

Jika HP tidak bisa terhubung ke laptop, coba mode tunnel: `npx expo start --tunnel`.

> **Penting — versi Expo Go:** proyek ini memakai **Expo SDK 58**. Expo Go dari Play Store harus mendukung SDK 58.
> Jika muncul pesan "project is incompatible with this version of Expo Go", perbarui Expo Go dari Play Store.
> Expo menyebut versi Play Store akan pindah ke SDK 59 pada awal Januari 2027. Bila itu sudah terjadi, pasang
> Expo Go untuk SDK 58 dari https://expo.dev/go, atau upgrade proyek (`npx expo install expo@latest --fix`).

## Fitur

- **Beranda** — total saldo gabungan, aksi cepat (Transfer / Budget / Lainnya), slider kartu "Dompet Saya", dan bottom sheet putih berisi 5 transaksi terbaru.
- **Transaksi** — riwayat lengkap, pencarian, filter kategori / dompet / bulan, serta dialog konfirmasi saat edit dan hapus.
- **Tombol `+` di tengah** — bottom sheet tambah transaksi (Keluar / Masuk / Transfer) dengan nominal cepat `5rb`, `10rb`, `20rb`, `50rb`. Saldo dan daftar transaksi langsung ter-update lewat React Context.
- **Analitik** — filter pil, grafik garis bezier halus pemasukan vs pengeluaran (ketuk bulan untuk memilih), kartu Total Masuk / Total Keluar, dan banner insight perubahan pengeluaran.
- **Profil** — kategori kustom, toggle Mode Gelap/Terang, placeholder Export PDF/Excel, placeholder sinkronisasi cloud, dan tombol "Cek Update".

## Struktur Folder

```
dompet-app/
├── app/
│   ├── _layout.tsx            # Root: font, provider, status bar
│   └── (tabs)/
│       ├── _layout.tsx        # Bottom tab + sheet tambah transaksi
│       ├── index.tsx          # Beranda
│       ├── transactions.tsx   # Transaksi
│       ├── analytics.tsx      # Analitik
│       └── profile.tsx        # Profil
├── components/
│   ├── AddTransactionSheet.tsx
│   ├── ConfirmDialog.tsx
│   ├── CustomTabBar.tsx
│   ├── LineChart.tsx
│   ├── Money.tsx
│   ├── PickerModal.tsx
│   ├── TransactionItem.tsx
│   ├── Txt.tsx
│   └── WalletCard.tsx
├── constants/
│   ├── icons.ts               # Pemetaan ikon kategori (lucide)
│   └── theme.ts               # Token warna & font
├── context/
│   └── FinanceContext.tsx     # State global dompet, transaksi, kategori, tema
├── data/
│   └── mockData.ts            # Data contoh (dompet, kategori, transaksi)
├── types/
│   └── finance.ts
├── utils/
│   ├── date.ts
│   └── formatCurrency.ts      # Format Rupiah (IDR)
├── app.json
├── babel.config.js
├── global.css
├── metro.config.js
├── nativewind-env.d.ts
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

## Catatan

- Data bersifat **contoh dan hanya tersimpan di memori**. Menutup aplikasi akan mengembalikan data ke `data/mockData.ts`.
- Saldo setiap dompet dihitung dari `openingBalance` + seluruh transaksi, jadi tambah, edit, dan hapus transaksi selalu konsisten.
- Warna dan token desain ada di `constants/theme.ts` dan `tailwind.config.js`.
- Untuk mengecek tipe: `npm run typecheck`.
