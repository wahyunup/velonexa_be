# Velonexa Backend

Velonexa dibangun untuk membuat pengalaman sosial terasa lebih hidup: pengguna bisa berbagi foto, berinteraksi, mengikuti akun lain, lalu tetap terhubung lewat chat dan notifikasi realtime. Backend ini menjadi fondasi yang menghubungkan semua pengalaman tersebut - mulai dari REST API, database, sampai layanan gambar.

## Apa yang bisa dilakukan?

- Berbagi foto lewat feed, lalu mengedit, menghapus, menjelajahi, dan menyukai postingan.
- Menambahkan komentar, menyukai komentar, menyimpan feed sebagai bookmark, dan mengikuti pengguna lain.
- Mengirim chat dan menerima notifikasi secara realtime.
- Mengunggah gambar feed dan foto profil ke Cloudinary.

## Teknologi di balik Velonexa

Teknologinya dipilih untuk mendukung API yang terstruktur, data yang konsisten, dan interaksi realtime:

- **Node.js (ES Modules)** sebagai runtime aplikasi.
- **Express 5** untuk membangun REST API dan mengatur middleware.
- **PostgreSQL** sebagai database, dengan **Prisma 6** untuk akses data dan migrasi.
- **Socket.IO** untuk chat dan notifikasi realtime.
- **Cloudinary** untuk menyimpan dan memproses gambar.
- **JWT**, cookie, dan **bcrypt** untuk alur autentikasi dan pengelolaan password.
- **Supabase JS** tersedia untuk integrasi Supabase.
- **Helmet**, **CORS**, dan **express-rate-limit** untuk membantu mengatur keamanan HTTP dan pembatasan request.
- **Vercel** sebagai target deployment yang sudah dikonfigurasi di `vercel.json`.

## Coba jalankan di lokal

Untuk mulai, siapkan Node.js dan npm, database PostgreSQL, serta akun Cloudinary jika ingin mencoba upload gambar.

### 1. Install dependency

```bash
npm install
```

### 2. Siapkan environment

Salin `.env.example` menjadi `.env`, lalu isi dengan konfigurasi milikmu:

```bash
cp .env.example .env
```

Kalau menggunakan Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Berikut variabel yang dipakai backend:

| Variabel | Untuk apa? |
| --- | --- |
| `DATABASE_URL` | Connection string PostgreSQL untuk Prisma. |
| `DIRECT_URL` | Koneksi langsung PostgreSQL untuk Prisma. |
| `ACCESS_TOKEN_SECRET` | Secret untuk access token. |
| `REFRESH_TOKEN_SECRET` | Secret untuk refresh token dan pemeriksaan autentikasi. |
| `CLOUDINARY_NAME` | Cloud name Cloudinary. |
| `CLOUDINARY_API_KEY` | API key Cloudinary. |
| `CLOUDINARY_API_SECRET` | API secret Cloudinary. |
| `X_APIKEY_KEEPALIVE` | API key untuk endpoint keepalive. |
| `SUPABASE_URL` | URL project Supabase, jika integrasi Supabase digunakan. |
| `SUPABASE_KEY` | Key Supabase, jika integrasi Supabase digunakan. |
| `PORT` | Port server; default-nya `3001`. |
| `PRODUCTION_URL` | Origin frontend production yang diizinkan untuk REST API dan Socket.IO. |

Untuk menjalankan backend, isi `DATABASE_URL`, `DIRECT_URL`, `ACCESS_TOKEN_SECRET`, dan `REFRESH_TOKEN_SECRET`. Konfigurasi Cloudinary dibutuhkan untuk upload gambar; konfigurasi keepalive dan Supabase hanya dibutuhkan jika integrasi tersebut digunakan. Simpan secret di `.env` dan jangan commit atau membagikannya.

### 3. Siapkan database

Terapkan migrasi database yang sudah tersedia:

```bash
npx prisma migrate deploy
```

Prisma Client biasanya dibuat otomatis saat `npm install`. Kalau perlu membuatnya lagi:

```bash
npx prisma generate
```

Mau mencoba dengan data contoh? Jalankan seed berikut untuk membuat atau memperbarui akun contoh dan data keepalive:

```bash
npm run seed
```

Seed ditujukan untuk development. Sebelum menjalankannya di production, cek dulu isi `prisma/seed.js`.

### 4. Nyalakan server

Untuk development - server otomatis dimulai ulang saat ada perubahan:

```bash
npm run dev
```

Untuk menjalankan server secara langsung:

```bash
npm start
```

Secara default, server tersedia di `http://localhost:3001`. Kamu bisa mengganti port lewat `PORT` di `.env`. Endpoint REST berada langsung di root URL, contohnya `/feeds`, `/users`, dan `/notifications`.

## Kenalan dengan struktur folder

```text
api/
  index.js                 Adapter yang mengekspor Express app
prisma/
  schema.prisma            Model data dan konfigurasi Prisma
  migrations/              Riwayat perubahan database
  seed.js                  Data contoh untuk development
socket/
  index.js                 Registrasi handler Socket.IO
  chatSocket.js            Event chat realtime
  notificationSocket.js   Event notifikasi realtime
src/
  index.js                 Setup Express app, middleware, dan routes
  server.js                HTTP server lokal dan Socket.IO
  config/                  Konfigurasi layanan eksternal
  controllers/             Logika request dan alur fitur
  lib/                     Client dan helper yang dipakai bersama
  middleware/              Autentikasi, upload, error, dan rate limit
  models/                  Operasi data melalui Prisma
  routes/                  Pemetaan endpoint ke controller
  utils/                   Helper upload dan validasi gambar
```

## Cara kerjanya

Saat dijalankan di lokal, request masuk melalui `src/server.js`. File ini menyalakan HTTP server sekaligus Socket.IO, lalu memakai Express app dari `src/index.js`. Di dalam Express, middleware dipasang lebih dulu, lalu route dari `src/routes/index.js` mengarahkan request ke fitur yang sesuai.

Untuk REST API, alurnya adalah **route -> middleware -> controller -> model -> database**. Controller mengatur proses fitur, sementara model menggunakan Prisma Client dari `src/lib/prisma.js` untuk mengakses data. Untuk fitur realtime, handler di folder `socket/` menangani koneksi, chat, dan notifikasi.

Saat deployment, `vercel.json` mengarahkan request REST ke Express app di `src/index.js`; entry point ini berbeda dari `src/server.js` yang dipakai untuk menjalankan server lokal.

Socket.IO production dijalankan sebagai Vercel Function tersendiri di `api/socket-io.js`, dengan path `/api/socket-io/socket.io`, WebSocket-only transport, dan Fluid Compute yang diaktifkan melalui `vercel.json`. Set `PRODUCTION_URL`, `ACCESS_TOKEN_SECRET`, `DATABASE_URL`, dan `DIRECT_URL` di Environment Variables Vercel. `PRODUCTION_URL` harus berisi origin frontend, misalnya `https://velonexa.vercel.app`. `ACCESS_TOKEN_SECRET` harus sama dengan secret yang digunakan untuk membuat access token. Client harus terhubung ke domain backend Vercel dengan path tersebut dan mengirim access token pada handshake:

```js
io("https://<backend-project>.vercel.app", {
  path: "/api/socket-io/socket.io",
  transports: ["websocket"],
  auth: { token: accessToken },
});
```

WebSocket dapat ditutup saat durasi Function habis, jadi client perlu menangani reconnect (aktif secara default di Socket.IO). Server otomatis memasukkan kembali koneksi ke room saat tersambung ulang. Room disimpan per instance; tanpa adapter eksternal, broadcast antarkoneksi yang masuk ke instance berbeda tidak dijamin.

## Script yang tersedia

| Perintah | Kapan dipakai? |
| --- | --- |
| `npm run dev` | Saat mengembangkan fitur; menggunakan Nodemon. |
| `npm start` | Menjalankan server secara langsung. |
| `npm run seed` | Mengisi atau memperbarui data contoh. |
| `npm run build` | Saat ini tidak ada proses build khusus untuk backend. |

