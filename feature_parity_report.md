# Laporan Validasi Kesetaraan Fitur dan Teknis (Feature Parity Report)

Laporan ini mendokumentasikan verifikasi kesetaraan antara `C:\SKRIPSI\CODE\Monolith` (versi monolitik) dan `C:\SKRIPSI\CODE\MicroFrontend` (versi micro-frontend). Verifikasi dilakukan langsung terhadap artefak kode kedua repositori melalui empat pendekatan: pembandingan himpunan rute, pembandingan inventaris berkas, pembandingan isi berkas byte-per-byte setelah normalisasi jalur impor, dan pembandingan versi dependensi yang benar-benar terpasang pada `node_modules`. Normalisasi jalur impor diperlukan karena ekstraksi paket bersama mengubah bentuk impor dari alias aplikasi menjadi nama paket, tanpa mengubah perilaku kode.

## 1. Kesetaraan Fitur (Feature Parity)

Pemetaan batas domain dari versi monolitik ke versi micro-frontend dilakukan tanpa mengubah ruang lingkup fungsional, sebagaimana ditunjukkan pada tabel berikut.

| Domain pada Monolitik | Zona Micro-Frontend | Rute yang dilayani |
|---|---|---|
| `auth`, `user` | `main-zone` | Beranda, autentikasi, profil, riwayat pesanan, syarat dan ketentuan |
| `shop` | `shop-zone` | Katalog, detail produk, keranjang, wishlist, checkout |
| `content` | `content-zone` | Blog, FAQ, kontak, testimoni |
| `admin`, `operations`, `support` | `admin-zone` | Dasbor, produk, pesanan, konten, pesan pelanggan, pengguna |

Bukti kesetaraan fitur yang paling kuat adalah kesamaan himpunan rute. Versi monolitik memiliki 28 rute dan versi micro-frontend juga 28 rute, dengan selisih himpunan **kosong pada kedua arah**: tidak ada rute yang hanya terdapat pada versi monolitik, dan tidak ada rute tambahan pada versi micro-frontend. Rute yang sama meliputi beranda, autentikasi, profil, riwayat pesanan, syarat dan ketentuan, katalog, detail produk, keranjang, wishlist, checkout, halaman sukses checkout, blog, detail blog, FAQ, kontak, testimoni, serta sepuluh rute administrasi. Halaman yang tidak ditemukan ditangani oleh rute `not-found` pada kedua versi, sehingga mekanisme fallback juga setara.

Pembandingan pada tingkat berkas aplikasi memperkuat temuan tersebut. Versi monolitik memiliki 60 berkas di bawah `src/app/[locale]`, dan seluruhnya memiliki padanan pada zona yang sesuai: **tidak ada satu berkas pun yang hilang**. Sebanyak 41 berkas identik byte-per-byte setelah normalisasi jalur impor, sedangkan 19 berkas berbeda dan seluruh penyebabnya terenumerasi ke dalam dua kategori yang tidak menyentuh logika bisnis, yaitu (i) perpindahan lokasi impor modul state klien ke paket bersama, dan (ii) penggantian pemanggilan `router.push()` menjadi `navigateByZone()`. Sebaran berkas yang berbeda adalah 5 berkas pada `main-zone`, 4 berkas pada `shop-zone`, dan 10 berkas pada `admin-zone`.

Lapisan domain juga diverifikasi secara terpisah. Dari 38 berkas domain pada versi monolitik, 27 berkas identik byte-per-byte, 5 berkas dipindahkan ke paket bersama (empat modul state klien dan satu komponen sinkronisasi wishlist), dan 6 berkas berbeda semata karena perubahan jalur impor, berkas barrel, serta re-ekspor tipe. Tidak ada berkas domain yang hilang, dan tidak ada logika domain yang ditulis ulang.

Sebagai pelengkap, lapisan lokalisasi juga dibandingkan: berkas `src/i18n` pada keempat zona — `config.ts`, `request.ts`, `messages/id.json`, dan `messages/en.json` — **identik byte-per-byte** dengan versi monolitik. Dengan demikian, konfigurasi bahasa dan seluruh isi kamus terjemahan tidak mengalami perubahan.

## 2. Kesetaraan Antarmuka (UI Parity)

Komponen antarmuka pada versi monolitik berada di `src/shared/` dan diekstraksi menjadi `packages/shared/src/` pada versi micro-frontend. Hasil pembandingan pada lapisan ini: 69 berkas pada versi monolitik dan 81 berkas pada paket bersama, dengan **66 berkas identik byte-per-byte** setelah normalisasi jalur impor atau setara 95,7 persen. Tidak ada satu pun berkas antarmuka versi monolitik yang hilang.

Dua belas berkas tambahan pada versi micro-frontend seluruhnya bersifat infrastruktur arsitektur dan bukan komponen visual: modul peta zona, modul peta rute, modul resolusi tautan lintas zona, komponen `ZoneAwareLink`, komponen sinkronisasi wishlist, tiga modul state klien, serta dua berkas deklarasi tipe. Tidak ada komponen visual baru yang ditambahkan, dan tidak ada gaya baru yang diperkenalkan.

Tiga berkas paket bersama yang berbeda dapat dijelaskan secara lengkap tanpa menyentuh aspek visual:

| Berkas | Penyebab perbedaan | Dampak visual |
|---|---|---|
| `components/layout/Header/Header.tsx` | Jalur impor modul state keranjang dipindahkan ke paket bersama | tidak ada |
| `hooks/useAuthGate.ts` | Pengalihan ke halaman masuk menggunakan `navigateByZone()` | tidak ada |
| `lib/api.ts` | Pencatatan galat transport yang tidak memblokir antarmuka | tidak ada |

Tidak ada perbedaan pada struktur markup, nama kelas gaya, maupun berkas CSS Modules. Seluruh berkas gaya dipindahkan secara identik, sehingga komponen yang dirender pada `shop-zone` menggunakan definisi gaya yang sama persis dengan versi monolitik. Sebagai contoh konkret, komponen `OrderStatus` pada kedua versi kini identik setelah normalisasi jalur impor, termasuk kosakata status pesanan yang digunakan.

Perlu dinyatakan sebagai batasan bahwa verifikasi pada bagian ini bersifat struktural pada tingkat kode. Pembuktian visual empiris, misalnya pembandingan tangkapan layar secara piksel, tidak termasuk dalam cakupan laporan ini dan disarankan sebagai validasi pelengkap.

## 3. Kesetaraan Basis Teknologi (Technical Stack Parity)

Pembandingan versi dilakukan terhadap versi yang benar-benar terpasang pada `node_modules` kedua repositori, bukan hanya terhadap rentang versi yang dideklarasikan. Seluruh dependensi runtime yang dideklarasikan versi monolitik memiliki versi terpasang yang identik pada versi micro-frontend.

| Dependensi | Versi terpasang (kedua versi) |
|---|---|
| next | 16.3.4 |
| react, react-dom | 19.2.8 |
| next-auth | 5.0.0-beta.32 |
| next-intl | 4.14.2 |
| zustand | 5.0.15 |
| three, @types/three | 0.186.1, 0.186.0 |
| @react-three/fiber, @react-three/drei | 9.8.1, 10.7.9 |
| framer-motion, gsap, @gsap/react | 13.4.4, 3.15.0, 2.1.2 |
| lucide-react | 1.39.0 |
| recharts | 3.10.1 |
| zod | 4.5.4 |
| react-hook-form, @hookform/resolvers | 7.87.0, 5.9.1 |
| @tiptap/react, @tiptap/starter-kit | 3.31.0 |
| sweetalert2, sweetalert2-react-content | 11.26.25, 5.1.2 |
| @lottiefiles/dotlottie-react, lottie-react, ogl | 0.19.16, 3.1.1, 1.0.11 |

Perkakas pengembangan juga disetarakan: `typescript` 7.0.2, `@types/node` 22.20.4, `@types/react` 19.2.18, `@types/react-dom` 19.2.5, dan `eslint` 9.39.5 terpasang pada versi yang sama di kedua repositori. Versi TypeScript dideklarasikan satu kali pada tingkat workspace micro-frontend sehingga tidak terdapat dua versi berbeda di dalam satu pohon dependensi.

Penyetaraan TypeScript memiliki alasan metodologis tambahan. TypeScript 7 merupakan kompiler native generasi baru, bukan sekadar kenaikan nomor versi, sehingga langkah pemeriksaan tipe menjadi jauh lebih singkat. Pada pengukuran indikatif terhadap satu aplikasi yang sama, pemeriksaan tipe selesai dalam 0,82 detik dengan TypeScript 7.0.2 dibandingkan 4,31 detik dengan implementasi JavaScript sebelumnya. Konsekuensinya, waktu build lebih didominasi oleh proses kompilasi aplikasi itu sendiri — yaitu faktor arsitektur yang memang menjadi objek penelitian — bukan oleh langkah pemeriksaan tipe.

Satu-satunya perkakas yang hanya ada pada versi micro-frontend adalah `turbo` 2.11.5 sebagai orkestrator tugas workspace dan `npm` workspaces sebagai mekanisme pengelolaan paket. Keduanya merupakan perkakas build dan bukan dependensi runtime, sehingga tidak memengaruhi bundel yang dikirim ke peramban.

Karena tidak terdapat perbedaan versi pada seluruh dependensi runtime, variasi performa runtime tidak dapat disebabkan oleh ketidaksesuaian versi pustaka. Dengan penyetaraan versi perkakas, pengukuran waktu build juga terbebas dari pengaruh perbedaan kompilator.

## 4. Isolasi Variabel Arsitektur (Architectural Variable Isolation)

Rekapitulasi bukti kesetaraan disajikan pada tabel berikut.

| Aspek | Bukti kuantitatif | Status |
|---|---|---|
| Fitur | 28 rute berbanding 28 rute dengan selisih himpunan kosong; 60 berkas aplikasi tanpa berkas hilang; 41 identik setelah normalisasi dan 19 berbeda dengan penyebab terenumerasi | Konstan |
| Antarmuka | 66 dari 69 berkas paket bersama identik setelah normalisasi; 0 berkas hilang; 12 berkas tambahan bersifat infrastruktur | Konstan |
| Basis teknologi | Seluruh dependensi runtime identik pada versi terpasang; TypeScript 7.0.2 dan `@types/node` 22.20.4 identik | Konstan |
| Topologi arsitektur | Satu origin publik, reverse proxy internal berbasis rewrite, `assetPrefix` per zona, dan navigasi dokumen antar-zona | **Variabel independen** |

Perbedaan yang tersisa antara kedua versi seluruhnya merupakan konsekuensi langsung dari perubahan topologi arsitektur. Penggunaan `ZoneAwareLink` dan `navigateByZone` diperlukan karena navigasi antar-zona harus berupa pemuatan dokumen baru pada komposisi berbasis rute. Pemindahan modul state klien ke paket bersama diperlukan karena komponen antarmuka bersama tidak boleh bergantung pada modul internal salah satu zona. Selain kedua hal tersebut, terdapat satu perbedaan kecil pada `lib/api.ts` berupa pencatatan kegagalan transport yang tidak mengubah permintaan maupun respons terhadap Backend API.

Dengan fitur, antarmuka, dan basis teknologi sebagai konstanta yang telah diverifikasi secara kuantitatif, variabel independen yang tersisa dan terisolasi adalah topologi arsitektur itu sendiri, yaitu perpindahan dari aplikasi tunggal menjadi empat aplikasi yang dikomposisikan pada lapisan rute melalui satu origin publik. Validitas tersebut didukung oleh tiga kondisi yang telah dipenuhi: himpunan rute setara tanpa selisih, versi seluruh dependensi runtime dan perkakas kompilasi setara, serta kosakata domain yang setara.

Oleh karena itu, setiap perbedaan kinerja yang terukur pada Bab 5 — baik waktu build maupun metrik Lighthouse — dapat diatribusikan secara sah pada perubahan topologi arsitektur, bukan pada perbedaan fitur, antarmuka, maupun basis teknologi.
