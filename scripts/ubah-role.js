
require("dotenv").config();

const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const mongoose = require("mongoose");
const User = require("../models/User");
const Kelas = require("../models/Kelas");

// Role yang boleh diubah melalui script ini.
// Superadmin sengaja tidak disertakan demi keamanan.
const ROLE_VALID = [
    "anggota",
    "bendahara",
    "admin"
];

async function ubahRole() {
    const username = process.argv[2]?.trim();
    const roleBaru = process.argv[3]?.trim().toLowerCase();

    if (!username || !roleBaru) {
        throw new Error(
            "Format: node scripts/ubah-role.js USERNAME ROLE"
        );
    }

    if (!ROLE_VALID.includes(roleBaru)) {
        throw new Error(
            "Role tidak valid. Pilihan: anggota, bendahara, admin."
        );
    }

    await mongoose.connect(process.env.MONGO_URI);

    // Pengaman: hanya database pengembangan.
    if (mongoose.connection.name !== "khas-ku-dev") {
        throw new Error(
            "DIBATALKAN: Script hanya boleh digunakan di khas-ku-dev."
        );
    }

    // Cari username di seluruh kelas.
    const user = await User.findOne({ username });

    if (!user) {
        throw new Error(
            `Akun ${username} tidak ditemukan.`
        );
    }

    // Superadmin tidak boleh diubah melalui script umum.
    if (user.role === "superadmin") {
        throw new Error(
            "Akun Superadmin dilindungi dan tidak bisa diubah."
        );
    }

    const roleLama = user.role;

    if (roleLama === roleBaru) {
        console.log("Role akun sudah sesuai.");
        return;
    }

    user.role = roleBaru;
    await user.save();

    let namaKelas = "Tidak memiliki kelas";

    if (user.kelasId) {
        const kelas = await Kelas.findById(user.kelasId);
        namaKelas = kelas?.nama || "Kelas tidak ditemukan";
    }

    console.log("\nPERUBAHAN ROLE BERHASIL");
    console.log("------------------------");
    console.log("Username :", user.username);
    console.log("Kelas    :", namaKelas);
    console.log("Role lama:", roleLama);
    console.log("Role baru:", user.role);
}

ubahRole()
    .catch(error => {
        console.error("\nGAGAL:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
