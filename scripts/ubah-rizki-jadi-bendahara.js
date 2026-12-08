
require("dotenv").config();

const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const mongoose = require("mongoose");
const User = require("../models/User");
const Kelas = require("../models/Kelas");

async function ubahRole() {
    await mongoose.connect(process.env.MONGO_URI);

    if (mongoose.connection.name !== "khas-ku-dev") {
        throw new Error("DIBATALKAN: Bukan database khas-ku-dev!");
    }

    const kelas = await Kelas.findOne({ nama: "RPL 3" });

    if (!kelas) {
        throw new Error("Kelas RPL 3 tidak ditemukan.");
    }

    const user = await User.findOne({
        username: "RIZKIRPL3",
        kelasId: kelas._id
    });

    if (!user) {
        throw new Error("Akun RIZKIRPL3 tidak ditemukan di RPL 3.");
    }

    if (user.role !== "anggota") {
        throw new Error(
            `Role saat ini ${user.role}, perubahan dibatalkan.`
        );
    }

    user.role = "bendahara";
    await user.save();

    console.log("BERHASIL!");
    console.log("Username:", user.username);
    console.log("Kelas:", kelas.nama);
    console.log("Role baru:", user.role);
}

ubahRole()
    .catch(error => {
        console.error("GAGAL:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
