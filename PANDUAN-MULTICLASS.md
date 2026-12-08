# Panduan upgrade KhasKU ke Multi Class

## Perubahan yang disiapkan
- Superadmin menjadi satu-satunya role yang dapat membuat kelas.
- Setiap kelas memiliki kode unik untuk pendaftaran anggota.
- Akun baru mendaftar dengan kode kelas; akun masuk sebagai `anggota`.
- Semua endpoint data kelas memfilter berdasarkan `kelasId` yang berasal dari session server.
- Anggota, pemasukan, pengeluaran, iuran, riwayat, dan daftar akun dibatasi ke kelas pengguna.
- Superadmin diarahkan ke `superadmin.html` untuk membuat/mengelola kelas.
- Password lama tetap dapat dipakai saat login pertama; setelah login berhasil, password otomatis di-hash memakai scrypt. Password baru langsung di-hash.
- Data lama dipindahkan ke kelas pertama melalui script migrasi yang dapat diulang tanpa membuat kelas duplikat.

## File penting
- `routers/kelas.js`: API pengelolaan kelas untuk superadmin.
- `public/superadmin.html`: halaman pengelolaan kelas.
- `middleware/auth.js`: autentikasi, role, dan pemeriksaan kelas aktif.
- `scripts/migrate-khas-ku.js`: migrasi data lama.
- `.env.example`: contoh variabel lingkungan. Jangan mengunggah `.env` asli.

## Urutan penerapan aman
1. **Jangan jalankan migrasi sebelum backup.** Buat backup database MongoDB Atlas (snapshot atau export koleksi `users`, `kelas`, `anggotas`, `pemasukans`, `pengeluarans`, dan `sessions`).
2. Pastikan akun superadmin yang sudah ada benar-benar memiliki `role: "superadmin"`.
3. Pastikan `MONGO_URI`, `SESSION_SECRET`, dan `SUPERADMIN_USERNAME` tersedia di environment deployment/terminal. Gunakan secret acak yang panjang untuk `SESSION_SECRET`; jangan memakai nilai contoh.
4. Tentukan nama kelas yang akan menampung data lama. Script memakai `LEGACY_CLASS_NAME=RPL 2` sebagai nilai awal karena script migrasi sebelumnya di project juga menargetkan `RPL 2`. Jika nama kelas sebenarnya berbeda, ubah environment `LEGACY_CLASS_NAME` sebelum migrasi.
5. Jalankan migrasi **sekali** dari lingkungan yang terhubung ke database yang benar: `npm run migrate:multiclass`.
6. Simpan kode kelas yang dicetak oleh migrasi. Kode ini dipakai siswa baru untuk bergabung ke kelas pertama.
7. Deploy kode aplikasi. Pastikan environment variables Vercel sudah diatur untuk environment yang benar.
8. Uji login superadmin, pembuatan kelas baru, registrasi dengan kode yang benar/salah, dan uji dua akun dari kelas berbeda. Pastikan masing-masing hanya melihat data kelasnya.

## Catatan penting
- Script migrasi tidak dijalankan otomatis oleh server atau Vercel.
- Migrasi hanya mengisi `kelasId` yang masih kosong; `kelasId` yang sudah ada tidak ditimpa.
- Superadmin tetap global dan tidak dimasukkan ke kelas.
- Username tetap unik secara global.
- Akun lama yang sudah memiliki `kelasId` tidak dipindahkan. Periksa kondisi database sebelum migrasi.
- File `.env`, `.git`, `node_modules`, dan `recovery-codes.txt` sengaja tidak disertakan dalam paket distribusi. Pertahankan `.env` lokal/Vercel yang asli dan jangan pernah membagikan isinya.
- Lakukan uji di salinan/staging database terlebih dahulu bila memungkinkan. Perubahan skema ini belum diuji terhadap database produksi karena tidak menjalankan migrasi ke akun MongoDB pengguna.
