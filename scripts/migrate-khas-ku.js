require("dotenv").config();
const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const Kelas = require("../models/Kelas");
const User = require("../models/User");
const Anggota = require("../models/Anggota");
const Pemasukan = require("../models/Pemasukan");
const Pengeluaran = require("../models/Pengeluaran");

async function migrasi() {
    const uri = process.env.MONGO_URI;
    const usernameSuperadmin = process.env.SUPERADMIN_USERNAME;
    const namaKelasLama = (process.env.LEGACY_CLASS_NAME || "RPL 2").trim();
    if (!uri || !usernameSuperadmin) throw new Error("MONGO_URI dan SUPERADMIN_USERNAME wajib diatur.");
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
    const superadmin = await User.findOne({ username: usernameSuperadmin });
    if (!superadmin || superadmin.role !== "superadmin") throw new Error("Akun superadmin tidak ditemukan atau role bukan superadmin.");

    // Buat/ambil kelas lama; kode hanya dibuat sekali agar tidak berubah saat script diulang.
    let kelas = await Kelas.findOne({ nama: namaKelasLama });
    if (!kelas) {
        let kode;
        do { kode = crypto.randomBytes(4).toString("hex").toUpperCase(); }
        while (await Kelas.exists({ kode }));
        kelas = await Kelas.create({ nama: namaKelasLama, kode, dibuatOleh: superadmin.username, aktif: true });
    } else if (!kelas.kode) {
        let kode;
        do { kode = crypto.randomBytes(4).toString("hex").toUpperCase(); }
        while (await Kelas.exists({ kode }));
        kelas.kode = kode;
        kelas.aktif = true;
        await kelas.save();
    }

    const filterBelumPunyaKelas = { $or: [{ kelasId: null }, { kelasId: { $exists: false } }] };
    const [akun, anggota, pemasukan, pengeluaran] = await Promise.all([
        User.updateMany({ _id: { $ne: superadmin._id }, ...filterBelumPunyaKelas }, { $set: { kelasId: kelas._id } }),
        Anggota.updateMany(filterBelumPunyaKelas, { $set: { kelasId: kelas._id, kelas: namaKelasLama } }),
        Pemasukan.updateMany(filterBelumPunyaKelas, { $set: { kelasId: kelas._id } }),
        Pengeluaran.updateMany(filterBelumPunyaKelas, { $set: { kelasId: kelas._id } })
    ]);
    console.log("\nMIGRASI BERHASIL");
    console.log("Kelas lama:", kelas.nama);
    console.log("Kode kelas:", kelas.kode);
    console.log("Akun dipindahkan:", akun.modifiedCount);
    console.log("Anggota dipindahkan:", anggota.modifiedCount);
    console.log("Pemasukan dipindahkan:", pemasukan.modifiedCount);
    console.log("Pengeluaran dipindahkan:", pengeluaran.modifiedCount);
    console.log("Superadmin tetap global:", superadmin.username);
}
migrasi().catch(e => { console.error("MIGRASI GAGAL:", e.message); process.exitCode = 1; }).finally(async () => mongoose.disconnect());
