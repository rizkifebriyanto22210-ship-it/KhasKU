
require("dotenv").config();

const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const mongoose = require("mongoose");
const readline = require("node:readline/promises");

const KOLEKSI = [
    "users",
    "anggotas",
    "pemasukans",
    "pengeluarans"
];

async function main() {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI tidak ditemukan.");
    }

    await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 15000
    });

    const target = mongoose.connection.db;
    const sumber = mongoose.connection.client.db("test");

    console.log("Sumber:", sumber.databaseName);
    console.log("Tujuan:", target.databaseName);

    if (target.databaseName !== "khas-ku-dev") {
        throw new Error("Dibatalkan: database tujuan bukan khas-ku-dev.");
    }

    if (sumber.databaseName === target.databaseName) {
        throw new Error("Database sumber dan tujuan tidak boleh sama.");
    }

    const jumlahSumber = {};
    const jumlahTujuan = {};

    for (const nama of KOLEKSI) {
        jumlahSumber[nama] =
            await sumber.collection(nama).countDocuments();

        jumlahTujuan[nama] =
            await target.collection(nama).countDocuments();

        if (jumlahTujuan[nama] !== 0) {
            throw new Error(
                `Dibatalkan: koleksi tujuan ${nama} tidak kosong.`
            );
        }
    }

    if (jumlahSumber.users === 0) {
        throw new Error("Dibatalkan: tidak ada akun di database sumber.");
    }

    console.log("\nData yang akan disalin:");
    for (const nama of KOLEKSI) {
        console.log(
            `${nama}: ${jumlahSumber[nama]} dokumen`
        );
    }

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    const jawaban = await rl.question(
        "\nKetik SALIN TEST KE KHAS-KU-DEV untuk melanjutkan: "
    );

    rl.close();

    if (jawaban !== "SALIN TEST KE KHAS-KU-DEV") {
        console.log("Penyalinan dibatalkan. Tidak ada data yang disalin.");
        return;
    }

    for (const nama of KOLEKSI) {
        const dokumen = await sumber.collection(nama)
            .find({})
            .toArray();

        if (dokumen.length > 0) {
            await target.collection(nama).insertMany(dokumen);
        }

        console.log(`Berhasil menyalin ${nama}: ${dokumen.length}`);
    }

    console.log("\nVERIFIKASI HASIL:");

    for (const nama of KOLEKSI) {
        const jumlah = await target.collection(nama)
            .countDocuments();

        console.log(`${nama}: ${jumlah}`);
        
        if (jumlah !== jumlahSumber[nama]) {
            throw new Error(`Jumlah dokumen ${nama} tidak cocok.`);
        }
    }

    console.log("\nPENYALINAN BERHASIL.");
    console.log("Database test tetap tidak diubah.");
}

main()
    .catch(error => {
        console.error("\nPROSES GAGAL:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
