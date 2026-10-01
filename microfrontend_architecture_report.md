# Modifikasi Arsitektur Micro-Frontend

## [DIAGRAM] Diagram Arsitektur Micro-Frontend

```mermaid
flowchart TD
    Browser[Web Browser / Client]

    subgraph FrontendApp[Micro-Frontend Multi-Zones]
        direction TB

        subgraph MainZone[main-zone]
            direction TB
            MainProxy[Middleware Gateway<br/>Proteksi Rute dan Resolusi i18n]
            MainRoutes[Rute Aplikasi Utama<br/>Halaman Utama, Autentikasi, Akun Pengguna]
            MainProxy -->|Route Resolution| MainRoutes
        end

        subgraph ShopZone[shop-zone]
            direction TB
            ShopRouter[App Router dan Middleware<br/>Validasi Kepemilikan Rute]
            ShopDomain[Commerce Domain<br/>Product Catalog, Cart, Wishlist, Checkout]
            ShopRouter -->|Domain Rendering| ShopDomain
        end

        subgraph ContentZone[content-zone]
            direction TB
            ContentRouter[App Router dan Middleware<br/>Validasi Kepemilikan Rute]
            ContentDomain[Domain Konten<br/>Blog, FAQ, Kontak, Testimoni]
            ContentRouter -->|Domain Rendering| ContentDomain
        end

        subgraph AdminZone[admin-zone]
            direction TB
            AdminRouter[App Router dan Middleware<br/>Validasi Sesi dan RBAC]
            AdminDomain[Domain Administrasi dan Operasional<br/>Dasbor, Produk, Pesanan, Pengguna<br/>Juga mengonsumsi domain Shop, Content, dan Support]
            AdminRouter -->|Domain Rendering| AdminDomain
        end

        subgraph SharedLayer[Shared Packages]
            direction TB
            SharedUI["packages/shared<br/>Komponen UI, Tata Letak, dan Gaya"]
            SharedUtils["packages/shared<br/>Hooks, Formatter, RBAC, Klien API, State Klien"]
            DomainPkg["packages/domains<br/>auth, user, shop, content, admin, operations, support"]
            DomainPkg -->|Shared Dependency| SharedUI
            DomainPkg -->|Shared Dependency| SharedUtils
        end
    end

    subgraph BackendLayer[Backend, di luar cakupan modifikasi]
        ExpressApp[Express REST API]
        Database[(Basis Data)]
        ExpressApp -->|SQL Query| Database
        Database -->|Query Result| ExpressApp
    end

    Browser -->|HTTP Request| MainProxy
    MainProxy -->|Route Rewrite: Commerce Paths| ShopRouter
    MainProxy -->|Route Rewrite: Content Paths| ContentRouter
    MainProxy -->|Route Rewrite: Administration Paths| AdminRouter

    MainRoutes -->|Domain Dependency| DomainPkg
    ShopDomain -->|Domain Dependency| DomainPkg
    ContentDomain -->|Domain Dependency| DomainPkg
    AdminDomain -->|Domain Dependency| DomainPkg
    SharedUtils -->|API Request| ExpressApp
    ExpressApp -->|JSON Response Payload| SharedUtils
```

Diagram tersebut memperlihatkan arsitektur target Micro-Frontend dalam satu container frontend yang terdiri atas `main-zone`, `shop-zone`, `content-zone`, `admin-zone`, dan dua paket bersama, yaitu `packages/shared` serta `packages/domains`. `main-zone` berfungsi sebagai gateway pada satu alamat publik. Setelah permintaan diterima, rute utama dilayani oleh `main-zone`, sedangkan rute perdagangan, konten publik, dan administrasi diteruskan ke zona fungsional masing-masing melalui mekanisme rewrite. Dengan pola ini, setiap zona memiliki tanggung jawab domain yang jelas tanpa mengubah pengalaman pengguna menjadi beberapa situs yang terpisah. Secara dependensi, setiap zona bergantung pada `packages/domains` untuk logika domainnya dan pada `packages/shared` untuk komponen serta utilitas, sedangkan `packages/domains` sendiri bergantung pada `packages/shared`. Node backend dan basis data pada diagram disertakan sebagai konteks dan berada di luar cakupan modifikasi arsitektur frontend.

`packages/shared` berperan sebagai dependensi lokal yang digunakan oleh seluruh zona, bukan sebagai server tersendiri. Paket tersebut menyediakan komponen UI, gaya, hook, aturan RBAC, utilitas, API client, dan state klien sehingga setiap aplikasi dapat mempertahankan konsistensi antarmuka serta menggunakan kontrak komunikasi yang sama terhadap Backend API. `packages/domains` melengkapinya sebagai satu definisi lapisan domain, yaitu `auth`, `user`, `shop`, `content`, `admin`, `operations`, dan `support`, sehingga zona hanya mengimpor domain yang benar-benar digunakannya dan tidak ada lagi salinan kode domain antar-aplikasi. Hubungan antarkomponen pada diagram dibedakan antara aliran permintaan pengguna, penerusan rute, dan ketergantungan kode bersama agar batas tanggung jawab arsitektur dapat diidentifikasi secara jelas.

## 1. Pembagian Zona Aplikasi

Pembagian aplikasi dilakukan berdasarkan batas domain bisnis dan karakteristik lalu lintas, bukan semata-mata berdasarkan pemisahan folder. Baseline pada `monolithic_architecture_report.md` menempatkan `auth`, `user`, `content`, `operations`, `shop`, `support`, dan `admin` di dalam satu `src/domains/`, dengan satu App Router serta satu siklus deployment. Modifikasi Micro-Frontend mempertahankan batas domain tersebut sebagai dasar pemetaan, kemudian mengelompokkan domain ke dalam empat aplikasi Next.js yang dapat dibangun, dijalankan, dan diskalakan secara independen.

Pemetaan tanggung jawab dari baseline ke implementasi akhir adalah sebagai berikut:

| Modul pada baseline monolitik | Zona Micro-Frontend | Implementasi dan karakteristik utama |
|---|---|---|
| `auth`, `user` | `main-zone` | Titik masuk publik, halaman utama, autentikasi, sesi, profil, dan akun pengguna; port 3000. |
| `shop` | `shop-zone` | Katalog, pencarian produk, keranjang, wishlist, checkout, dan alur transaksi; port 3001. |
| `content` | `content-zone` | Blog, FAQ, kontak, testimonial, dan informasi publik; port 3002. |
| `admin`, `operations`, `support` | `admin-zone` | Dashboard serta pengelolaan produk, pesanan, konten, pesan pelanggan, dan pengguna; port 3003. |
| `shared` | `packages/shared` | Komponen UI, gaya, hook, formatter, RBAC, SweetAlert, klien API, dan state klien yang digunakan lintas zona. |
| `domains` | `packages/domains` | Satu definisi lapisan domain (`auth`, `user`, `shop`, `content`, `admin`, `operations`, `support`) yang diimpor setiap zona sesuai kebutuhan. |

Pemetaan tersebut merupakan batas tanggung jawab runtime dan perutean. Setiap workspace tetap memiliki konfigurasi Next.js, middleware, autentikasi, serta konfigurasi lokalisasi yang diperlukan untuk menjalankan aplikasinya secara mandiri. Selanjutnya, setiap zona memiliki siklus perubahan, kebutuhan keamanan, serta pola beban yang berbeda. Pemisahan tersebut mengurangi keterikatan antara area transaksi, konten, autentikasi, dan operasional internal sehingga peningkatan beban pada satu domain tidak secara langsung mengharuskan seluruh aplikasi dibangun dan diskalakan sebagai satu unit. Perlu dicatat bahwa pemetaan di atas menunjukkan zona yang melayani rute beserta domain yang menjadi tanggung jawab utamanya; karena seluruh domain berbagi satu definisi di `packages/domains`, sebuah zona dapat mengimpor domain lain yang memang dibutuhkannya, misalnya `admin-zone` mengimpor domain `shop` dan `content` untuk halaman pengelolaan produk dan konten.

### `main-zone` — orkestrasi, halaman utama, autentikasi, dan akun pengguna

`main-zone` berjalan pada port 3000 dan menjadi titik masuk utama aplikasi. Zona ini menangani halaman beranda, autentikasi, endpoint NextAuth, serta area akun pengguna seperti profil dan riwayat pesanan. Selain melayani rute yang menjadi tanggung jawabnya sendiri, `main-zone` menjalankan fungsi gateway melalui konfigurasi `rewrites()`. Zona ini mengimpor domain `auth` untuk autentikasi dan `user` untuk profil serta riwayat pesanan.

Karakteristik lalu lintas pada zona ini cenderung bersifat umum dan menjadi jalur awal bagi sebagian besar pengguna. Oleh karena itu, zona ini dipertahankan sebagai lapisan koordinasi yang stabil, sedangkan proses komputasi dengan karakteristik lebih khusus diteruskan ke zona yang sesuai. Pendekatan ini memungkinkan kapasitas gateway, mekanisme autentikasi, dan halaman utama dikelola secara terpisah dari beban katalog, konten, maupun administrasi.

### `shop-zone` — katalog, keranjang, wishlist, dan checkout

`shop-zone` berjalan pada port 3001 dan memiliki tanggung jawab terhadap alur perdagangan elektronik. Rute yang dipetakan ke zona ini meliputi `/[locale]/shop`, `/[locale]/shop/:path*`, `/[locale]/cart`, `/[locale]/cart/:path*`, `/[locale]/wishlist`, `/[locale]/wishlist/:path*`, `/[locale]/checkout`, serta `/[locale]/checkout/:path*`. Domain tersebut mencakup pengambilan katalog dan kategori, pencarian serta penyaringan produk, detail produk, keranjang, wishlist, checkout, dan proses yang berkaitan dengan pesanan, dan zona ini hanya mengimpor domain `shop`.

Lalu lintas pada domain perdagangan bersifat interaktif dan berpotensi memiliki frekuensi akses yang tinggi, terutama pada pengambilan katalog, perubahan filter, pengelolaan keranjang, dan proses checkout. Pemisahan menjadi zona tersendiri memungkinkan sumber daya komputasi dan strategi penskalaan difokuskan pada alur transaksi. Perubahan pada fitur perdagangan juga dapat dibangun dan diuji tanpa memaksa pembangunan ulang logika konten atau administrasi.

### `content-zone` — blog, informasi publik, FAQ, kontak, dan testimonial

`content-zone` berjalan pada port 3002 dan melayani domain informasi publik. Rute yang diarahkan ke zona ini meliputi `/[locale]/blog`, `/[locale]/blog/:path*`, `/[locale]/faq`, `/[locale]/contact`, dan `/[locale]/testimonials`. Secara domain, zona ini mencakup konten editorial, informasi bantuan, komunikasi pengunjung, serta materi pemasaran dan reputasi publik.

Pola akses pada zona konten umumnya bersifat baca-dominan dan tidak selalu beriringan dengan transaksi. Kondisi tersebut membuatnya sesuai untuk strategi caching, optimasi pengiriman halaman, dan penskalaan yang berbeda dari `shop-zone`. Isolasi juga mengurangi risiko bahwa perubahan pada Content Management System atau halaman blog memengaruhi alur checkout. Zona ini hanya mengimpor domain `content`.

### `admin-zone` — back-office dan operasi internal

`admin-zone` berjalan pada port 3003 dan melayani rute `/[locale]/admin` beserta seluruh subrutenya. Zona ini memuat dashboard, pengelolaan produk, pesanan, blog, FAQ, testimonial, pesan, dan pengguna. Berdasarkan struktur domain, cakupan ini berkaitan dengan `admin` dan `operations`, yaitu fungsi internal yang digunakan oleh peran administratif dengan hak akses berbeda. Selain itu, halaman pengelolaan produk dan konten pada zona ini mengimpor domain `shop` dan `content`, sedangkan pengelolaan pesan pelanggan mengimpor domain `support`.

Lalu lintas pada zona administrasi biasanya memiliki volume pengguna yang lebih rendah dibandingkan lalu lintas publik, tetapi setiap permintaan memiliki sensitivitas data dan persyaratan otorisasi yang lebih tinggi. Pemisahan `admin-zone` memungkinkan kebijakan akses berbasis peran, middleware autentikasi, serta kebutuhan komputasi dashboard dan operasi dikelola secara mandiri. Apabila terjadi lonjakan aktivitas operasional, kapasitas zona ini dapat ditingkatkan tanpa mengubah kapasitas area publik.

Dengan pembagian tersebut, keempat zona memiliki karakteristik penskalaan yang berbeda: `main-zone` mengutamakan stabilitas jalur masuk dan identitas, `shop-zone` mengutamakan kapasitas transaksi, `content-zone` mengutamakan efisiensi penyajian konten, dan `admin-zone` mengutamakan keamanan serta keandalan operasi internal.

## 2. Struktur Monorepo dan Utilitas Bersama

Struktur repositori menggunakan NPM Workspaces pada tingkat akar proyek. Konfigurasi `package.json` mendeklarasikan `apps/*` dan `packages/*` sebagai workspace, sehingga `main-zone`, `shop-zone`, `content-zone`, `admin-zone`, `@cheerfully/shared`, dan `@cheerfully/domains` dikelola dalam satu monorepo. Ketergantungan lokal dinyatakan oleh setiap aplikasi melalui `"@cheerfully/shared": "*"` dan `"@cheerfully/domains": "*"`. NPM kemudian membuat hubungan paket lokal tanpa memerlukan publikasi paket ke registry eksternal pada setiap perubahan.

Turborepo digunakan sebagai orkestrator tugas lintas workspace. Konfigurasi `turbo.json` menetapkan bahwa tugas `build` bergantung pada build paket yang menjadi dependensi melalui `dependsOn: ["^build"]`, menyimpan keluaran `.next/**` sebagai keluaran tugas, serta mengatur dependensi untuk tugas `lint`. Tugas `dev` dibuat persisten dan tidak menggunakan cache karena merupakan proses pengembangan yang terus berjalan. Pengaturan tersebut mendukung eksekusi tugas secara terkoordinasi, pemanfaatan cache pada proses yang dapat diulang, dan pemrosesan paralel ketika tidak terdapat dependensi antaraplikasi.

Komponen yang pada baseline berada di `src/shared/` diekstraksi ke `packages/shared/` agar dapat dikonsumsi lintas aplikasi. Isinya meliputi komponen antarmuka seperti `Button`, `Card`, `Header`, `Footer`, animasi, bagian halaman beranda, gaya global, variabel desain, hook autentikasi, formatter, SweetAlert, aturan RBAC, serta klien HTTP pada `src/lib/api.ts` dan state klien pada `src/state/` yang memuat store autentikasi, keranjang, dan wishlist. Keempat aplikasi mendeklarasikan `@cheerfully/shared` dan mengaktifkan `transpilePackages` pada `next.config.ts`, sedangkan konfigurasi TypeScript masing-masing mengarahkan alias paket ke sumber pada monorepo.

Lapisan domain diekstraksi ke `packages/domains` sebagai satu definisi untuk seluruh zona. Paket ini memuat `auth`, `user`, `shop`, `content`, `admin`, `operations`, dan `support`, masing-masing beserta layanan, tipe, dan komponen domainnya. Sebelum konsolidasi, setiap zona menyimpan salinan seluruh domain sehingga terdapat 32 salinan; setelah konsolidasi tersisa tujuh definisi unik dan 152 berkas domain dihapus dari direktori aplikasi. Konsolidasi ini juga menyeimbangkan perbandingan dengan baseline monolitik, karena proses build setiap zona tidak lagi melakukan pemeriksaan tipe terhadap berkas domain yang tidak digunakannya.

Strategi tersebut mencegah duplikasi kode presentasi. Perubahan terhadap warna, tipografi, perilaku tombol, tata letak, atau utilitas bersama dapat diterapkan melalui satu sumber kode dan kemudian digunakan kembali oleh seluruh zona. Dengan demikian, independensi deployment tetap dipertahankan pada tingkat aplikasi, sementara konsistensi desain dan perilaku antarmuka dipertahankan pada tingkat paket bersama.

## 3. Konfigurasi Multi-Zones dan Perutean

Next.js Multi-Zones diterapkan dengan menjadikan `main-zone` sebagai pemilik domain publik dan reverse proxy internal. Setiap zona berjalan sebagai aplikasi Next.js mandiri pada port yang berbeda, tetapi pengguna mengakses satu origin publik, yaitu `http://localhost:3000` pada konfigurasi pengembangan. `main-zone` memeriksa pola rute dan meneruskan permintaan ke alamat zona yang sesuai. Pada sisi zona tujuan, `assetPrefix` digunakan untuk membedakan aset statis yang dihasilkan oleh masing-masing aplikasi.

Berikut potongan `apps/main-zone/next.config.ts` yang berkaitan dengan perutean; properti lain seperti konfigurasi `images` tidak ditampilkan. Berkas ini tidak lagi memuat daftar rute, melainkan mendelegasikan penyusunan rewrites kepada peta rute bersama:

```typescript
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { buildZoneRewrites } from '@cheerfully/shared/lib/zone-routes';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  transpilePackages: ['@cheerfully/shared', '@cheerfully/domains'],
  async rewrites() {
    return buildZoneRewrites();
  },
};

export default withNextIntl(nextConfig);
```

Sumber kebenaran perutean tidak lagi berada pada berkas konfigurasi, melainkan pada dua modul di paket bersama. Modul pertama menyimpan identitas dan konektivitas setiap zona, sedangkan modul kedua menyimpan kepemilikan rute beserta pembangkit aturan rewrite. Berikut bentuk ringkas keduanya:

```typescript
export const ZONES: Record<ZoneKey, ZoneDefinition> = {
  main: { key: 'main', assetPrefix: '', originEnvVar: 'MAIN_ZONE_URL', devOrigin: 'http://localhost:3000' },
  shop: { key: 'shop', assetPrefix: '/shop-zone', originEnvVar: 'SHOP_ZONE_URL', devOrigin: 'http://localhost:3001' },
  content: { key: 'content', assetPrefix: '/content-zone', originEnvVar: 'CONTENT_ZONE_URL', devOrigin: 'http://localhost:3002' },
  admin: { key: 'admin', assetPrefix: '/admin-zone', originEnvVar: 'ADMIN_ZONE_URL', devOrigin: 'http://localhost:3003' },
};
```

```typescript
export const ZONE_ROUTES: ZoneRoute[] = [
  { prefix: '/shop', zone: 'shop' },
  { prefix: '/cart', zone: 'shop' },
  { prefix: '/checkout', zone: 'shop' },
  { prefix: '/wishlist', zone: 'shop' },
  { prefix: '/blog', zone: 'content' },
  { prefix: '/faq', zone: 'content' },
  { prefix: '/contact', zone: 'content' },
  { prefix: '/testimonials', zone: 'content' },
  { prefix: '/admin', zone: 'admin' },
];
```

Fungsi `buildZoneRewrites()` menyusun 21 aturan dari kedua tabel tersebut: tiga aturan aset statis berbentuk `/<zona>/_next/:path*` yang ditempatkan lebih dahulu, serta 18 aturan halaman yang terdiri atas dua pola untuk setiap rute yang dimiliki zona, yaitu pola dasar dan pola `/:path*`. Pola locale dibentuk dari konstanta `LOCALES` sehingga menghasilkan bentuk `/:locale(id|en)/...`, sedangkan tujuan setiap aturan diambil dari `originEnvVar` masing-masing zona dengan `devOrigin` sebagai nilai cadangan pada lingkungan pengembangan. Karena daftar rute hanya hidup di satu tempat, middleware zona, tautan klien, dan aturan rewrite gateway tidak dapat lagi berbeda pendapat.

Ketika pengguna meminta, misalnya, `http://localhost:3000/id/shop`, Next.js pada `main-zone` mencocokkan permintaan tersebut dengan aturan `source: '/:locale(id|en)/shop'` yang dihasilkan `buildZoneRewrites()`, menangkap nilai `id` sebagai parameter `locale`, kemudian meneruskannya ke `http://localhost:3001/id/shop` sesuai nilai `destination`. Proses ini merupakan reverse proxy internal karena alamat yang terlihat oleh pengguna tetap berada pada origin utama dan tidak memerlukan pengalihan HTTP ke port 3001. Pola `/:path*` memastikan subrute seperti detail produk dapat diteruskan dengan parameter locale yang sama. Aturan aset statis ditempatkan lebih awal agar permintaan berkas JavaScript, CSS, dan aset `_next` milik setiap zona juga memperoleh tujuan yang tepat. Sebagai konsekuensinya, tidak ada lagi rute yang terlewat pendaftarannya seperti pada konfigurasi manual sebelumnya.

Di sisi aplikasi tujuan, `shop-zone`, `content-zone`, dan `admin-zone` menggunakan `assetPrefix` masing-masing, yaitu `/shop-zone`, `/content-zone`, dan `/admin-zone`. Pengaturan tersebut menjaga agar referensi aset hasil build tidak bertabrakan ketika seluruh aplikasi disajikan melalui origin publik yang sama. Middleware pada setiap zona juga memverifikasi kepemilikan rute melalui fungsi `isOwnedByZone()` dari peta rute bersama dan mengarahkan permintaan yang bukan tanggung jawabnya kembali ke origin publik yang diresolusi oleh `resolveZoneOrigin('main')`.

### Soft Navigation dan Hard Navigation

Navigasi internal dan navigasi lintas zona diterapkan dengan mekanisme yang berbeda. Komponen `ZoneAwareLink` pada `packages/shared/src/components/navigation/ZoneAwareLink.tsx` menentukan zona asal dan zona tujuan berdasarkan pathname. Apabila kedua pathname berada pada zona yang sama, komponen menggunakan `next/link` sehingga perpindahan halaman berlangsung sebagai soft navigation tanpa memuat ulang seluruh dokumen. Apabila pathname berada pada zona yang berbeda, komponen menggunakan elemen HTML `<a>` sehingga browser melakukan hard navigation dan permintaan baru kembali melewati `main-zone` serta aturan `rewrites()`. Tautan lintas zona diarahkan secara absolut ke origin publik melalui `toPublicOriginHref()` yang membaca `NEXT_PUBLIC_APP_URL`, sehingga perpindahan tidak bergantung pada redirect zona asal ketika zona diakses langsung melalui portnya sendiri.

Navigasi programatik menggunakan helper `navigateByZone` dengan kebijakan yang sama. Helper tersebut mempertahankan `router.push()` untuk rute dalam zona yang sama dan menggunakan `window.location.assign()` untuk rute lintas zona. Dengan demikian, perpindahan dari beranda ke toko, dari toko ke konten, atau dari aplikasi publik ke administrasi selalu memuat aplikasi zona tujuan secara mandiri, sedangkan perpindahan seperti katalog ke keranjang tetap memanfaatkan soft navigation. Seluruh rute yang dimiliki setiap zona memperoleh jalur penerusan eksplisit dari gateway karena aturan rewrite dibangkitkan dari peta rute bersama, termasuk `/[locale]/wishlist` yang sebelumnya harus ditambahkan secara manual.

## 4. Penyesuaian Manajemen Status (State) dan Lokalisasi

### Lokalisasi (`i18n`)

Konfigurasi `next-intl` sengaja direplikasi pada setiap zona. Masing-masing aplikasi memiliki `src/i18n/config.ts`, `src/i18n/request.ts`, serta kamus `src/i18n/messages/id.json` dan `src/i18n/messages/en.json`. Plugin `next-intl` juga dipasang pada konfigurasi Next.js setiap zona dengan konfigurasi request lokalnya. Semua zona menggunakan locale `id` dan `en`, dengan `id` sebagai locale bawaan dan `localePrefix: 'always'` sehingga pola URL selalu memuat locale.

Duplikasi kamus merupakan trade-off arsitektural. Kamus tidak dipaksa menjadi dependensi runtime lintas zona karena hal tersebut dapat menimbulkan dependency hell: setiap aplikasi harus mengikuti versi, resolusi modul, dan siklus build paket lokalisasi yang sama. Dengan menyimpan dictionary pada masing-masing aplikasi, setiap zona dapat dibangun dan dideploy secara independen serta dapat memuat hanya konfigurasi `next-intl` yang diperlukan oleh prosesnya. Konsekuensinya, perubahan teks harus disinkronkan pada empat lokasi agar tidak terjadi perbedaan terjemahan. Duplikasi kamus ini sengaja dipertahankan dan alasannya berbeda dengan lapisan domain: kamus adalah aset runtime yang harus tersedia pada setiap proses zona, sedangkan domain adalah kode logika yang cukup memiliki satu definisi pada `packages/domains`.

### Manajemen status

Autentikasi lintas zona dijaga dengan menyamakan `NEXTAUTH_SECRET` pada berkas `.env` seluruh aplikasi. `NEXTAUTH_URL` juga diarahkan ke origin publik yang sama, yaitu `http://localhost:3000` pada lingkungan pengembangan, sedangkan `MAIN_ZONE_URL` pada zona pendukung mengarah ke `main-zone`. Kesamaan secret memungkinkan setiap instance NextAuth memvalidasi dan mendekripsi token JWT pada cookie yang diterbitkan oleh instance lain. Karena peralihan zona tetap berlangsung pada host publik yang sama, cookie autentikasi dapat dikirim secara konsisten saat pengguna berpindah dari halaman utama ke toko, konten, atau administrasi. Kesamaan secret harus dipertahankan pada seluruh lingkungan deployment; nilai rahasia tidak boleh diganti dengan nilai berbeda antar-zona.

Zustand memiliki karakteristik yang berbeda dari cookie NextAuth. Setiap zona memuat instance store JavaScript-nya sendiri sehingga state dalam memori tidak dibagi secara langsung antarproses atau antarbundle. Pada implementasi ini, store autentikasi, keranjang, dan wishlist didefinisikan satu kali pada `packages/shared/src/state/`; store autentikasi dan keranjang memakai middleware `persist` dengan `localStorage` bernama `cheerfully-auth` dan `cheerfully-cart`, sedangkan store wishlist disinkronkan dari server melalui komponen `WishlistSync`. Karena seluruh zona diakses melalui origin publik yang sama, zona yang baru dimuat dapat membaca nilai persisten tersebut dan melakukan rehidrasi. Dengan demikian, keranjang dan sebagian state autentikasi tampak berkesinambungan bagi pengguna, meskipun secara teknis state tersebut dipulihkan dari penyimpanan peramban, bukan dipindahkan dari instance Zustand pada zona sebelumnya. Cookie NextAuth tetap menjadi sumber autentikasi lintas server, sedangkan Zustand berperan sebagai state sisi klien yang dipersistenkan.

## 5. Alur Komunikasi Sistem

Diagram sekuensial berikut menggambarkan siklus pengambilan data frontend secara umum pada arsitektur Micro-Frontend, sehingga berlaku untuk seluruh zona dan tidak terikat pada satu rute tertentu:

```mermaid
sequenceDiagram
autonumber
actor User as Pengguna

box rgba(255, 255, 200, 0.3) Frontend Micro-Frontend Multi-Zones
participant Gateway@{ "type": "boundary" } as Middleware Gateway<br/>main-zone
participant ZoneRouter@{ "type": "boundary" } as App Router<br/>zona tujuan
participant ZoneUI@{ "type": "entity" } as Domain Client Component
participant ZoneSvc@{ "type": "control" } as Domain API Service
participant SharedFetch@{ "type": "control" } as Shared API Fetcher
end

box rgba(200, 200, 255, 0.3) Backend System
participant BackendAPI as Express REST API
end

User->>Gateway: Mengakses halaman pada origin publik
Gateway->>Gateway: Memeriksa locale, proteksi rute, dan status sesi
Gateway->>Gateway: Mencocokkan aturan rewrite dari peta rute bersama
Gateway->>ZoneRouter: Meneruskan permintaan ke zona pemilik rute
ZoneRouter->>ZoneRouter: Resolusi rute komponen
ZoneRouter-->>Gateway: Mengirim HTML/RSC beserta referensi aset
Gateway-->>User: Mengembalikan respons pada URL publik yang sama

Note over Gateway, ZoneRouter: Aset zona diminta melalui jalur ber-prefix dan diteruskan oleh gateway

Note over User, ZoneUI: Fase Interaksi dan Eksekusi Klien setelah hidrasi bundel zona
User->>ZoneUI: Berinteraksi dengan antarmuka domain

ZoneUI->>ZoneSvc: Meminta data spesifik domain
ZoneSvc->>SharedFetch: Menyiapkan HTTP request

SharedFetch->>BackendAPI: Melakukan HTTP Request
BackendAPI->>BackendAPI: Memproses request
BackendAPI-->>SharedFetch: Mengembalikan HTTP Response

SharedFetch-->>ZoneSvc: Ekstraksi data respons
ZoneSvc-->>ZoneUI: Memetakan data ke model domain

ZoneUI->>ZoneUI: Memperbarui state komponen
ZoneUI-->>User: Me-render ulang tampilan data
```

Sebagai contoh penerapan siklus tersebut, dimulai ketika pengguna meminta URL publik `/id/shop` melalui browser. Permintaan tersebut diterima oleh `main-zone` pada port 3000, kemudian middleware memeriksa locale, rute yang dilindungi, dan status sesi apabila diperlukan. Setelah itu, aturan `rewrites()` yang dibangkitkan dari peta rute bersama mencocokkan pola rute perdagangan, mempertahankan parameter locale `id`, dan melakukan reverse proxy internal ke `shop-zone` pada port 3001 tanpa mengubah URL yang ditampilkan pada browser. `shop-zone` menerima rute tersebut dan mengirimkan keluaran aplikasi beserta aset yang diperlukan; browser kemudian menjalankan JavaScript dan melakukan hidrasi komponen halaman. Setelah hidrasi, `shopApi` pada `packages/domains/src/shop/services/shopApi.ts` menggunakan klien HTTP dari `packages/shared/src/lib/api.ts` untuk mengirim permintaan data ke Backend API pada port 5000, menerima data produk beserta metadata pagination, dan memperbarui state antarmuka katalog. Pada arsitektur monolitik, resolusi rute, rendering halaman, dan pemanggilan layanan aplikasi berlangsung di dalam satu aplikasi dan satu proses deployment; pada arsitektur ini, resolusi awal dilakukan oleh `main-zone`, rendering domain dilakukan oleh `shop-zone`, dan komunikasi data menggunakan lapisan layanan bersama menuju Backend API, sehingga komponen tersebut dapat dibangun, dijalankan, dan diskalakan secara independen tanpa mengubah pengalaman pengguna sebagai satu situs.

Catatan penting untuk lingkungan pengembangan: ketika halaman zona disajikan melalui `rewrites()` milik main-zone, WebSocket HMR milik zona tidak dapat di-upgrade oleh proxy rewrite tersebut. React debug channel menumpang pada socket itu, sehingga halaman zona sempat tidak pernah melakukan hidrasi dan hanya menampilkan skeleton tanpa satu pun permintaan data. Kondisi ini diselesaikan dengan menonaktifkan `experimental.reactDebugChannel` pada `shop-zone`, `content-zone`, dan `admin-zone`. Jalur debug channel hanya aktif pada dev server, sehingga pada hasil build produksi tidak ada socket yang ditunggu dan hidrasi berjalan normal. Karena itu seluruh pengukuran performa pada penelitian ini dilakukan terhadap hasil build produksi.

## 6. Hasil Modifikasi Arsitektur

Hasil modifikasi mengubah baseline monolitik menjadi infrastruktur yang terdiri atas empat layanan aplikasi Next.js yang independen: `main-zone`, `shop-zone`, `content-zone`, dan `admin-zone`. Independensi tersebut terlihat pada workspace, port, proses build, middleware, konfigurasi Next.js, serta batas domain masing-masing. Pada saat yang sama, reverse proxy Multi-Zones, locale yang konsisten, cookie autentikasi dengan `NEXTAUTH_SECRET` yang seragam, state klien yang dipersistenkan, komponen pada `packages/shared/`, serta lapisan domain tunggal pada `packages/domains/` mempertahankan pengalaman pengguna sebagai satu website yang seamless.

Dengan demikian, arsitektur Micro-Frontend telah memiliki pemisahan tanggung jawab dan jalur komunikasi yang terdefinisi, tetapi tetap mempertahankan satu entry point publik dan satu kontrak API. Setelah konsolidasi lapisan domain, ketujuh domain hanya memiliki satu definisi, rute setiap zona tidak lagi terduplikasi, dan seluruh salinan berkas domain pada empat aplikasi telah dihapus. Dengan kesetaraan logika aplikasi dan antarmuka tersebut, perbedaan waktu build maupun metrik Lighthouse dapat diatribusikan pada perbedaan arsitektur, bukan pada perbedaan kode. Infrastruktur ini siap digunakan sebagai variabel kontrol Micro-Frontend dalam pengujian performa, termasuk pengukuran waktu build pada kedua arsitektur serta metrik runtime dari Lighthouse pada himpunan halaman yang sama, dengan seluruh pengukuran dilakukan terhadap hasil build produksi.
