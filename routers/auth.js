const express = require("express");
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const scrypt = promisify(crypto.scrypt);
const router = express.Router();
const User = require("../models/User");
const Kelas = require("../models/Kelas");

async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const key = await scrypt(password, salt, 64);
    return `scrypt$${salt}$${key.toString("hex")}`;
}
async function verifyPassword(input, stored) {
    if (stored.startsWith("scrypt$")) {
        const [, salt, hash] = stored.split("$");
        const key = await scrypt(input, salt, 64);
        const expected = Buffer.from(hash, "hex");
        return expected.length === key.length && crypto.timingSafeEqual(expected, key);
    }
    return input === stored; // dukung password lama; setelah login sukses langsung di-hash.
}

router.post("/", async (req, res) => {
    try {
        const username = String(req.body.username || "").trim();
        const password = String(req.body.password || "");
        const user = await User.findOne({ username });
        if (!user || !(await verifyPassword(password, user.password))) return res.status(401).send("Username atau password salah");
        if (!user.password.startsWith("scrypt$")) { user.password = await hashPassword(password); await user.save(); }
        if (user.role !== "superadmin" && !user.kelasId) return res.status(403).send("Akun belum memiliki kelas. Silakan daftar menggunakan kode kelas.");
        let namaKelas = null;
        if (user.kelasId) {
            const kelas = await Kelas.findById(user.kelasId).select("nama aktif");
            if (!kelas || !kelas.aktif) return res.status(403).send("Kelas tidak ditemukan atau sedang dinonaktifkan.");
            namaKelas = kelas.nama;
        }
        req.session.regenerate(err => {
            if (err) return res.status(500).send("Gagal membuat sesi login.");
            req.session.user = { id: user._id.toString(), username: user.username, role: user.role, kelasId: user.kelasId ? user.kelasId.toString() : null, namaKelas };
            req.session.save(err2 => {
                if (err2) return res.status(500).send("Gagal menyimpan sesi login.");
                res.redirect(user.role === "superadmin" ? "/superadmin.html" : "/dashboard.html");
            });
        });
    } catch (error) { console.error("Error login:", error.message); res.status(500).send("Terjadi masalah pada server."); }
});

router.get("/me", (req, res) => {
    if (!req.session.user) return res.status(401).json({ message: "Belum login" });
    res.json(req.session.user);
});

router.post("/logout", (req, res) => {
    req.session.destroy(error => {
        if (error) return res.status(500).json({ message: "Gagal logout" });
        res.clearCookie("connect.sid");
        res.json({ message: "Logout berhasil" });
    });
});

router.post("/register", async (req, res) => {
    try {
        const username = String(req.body.username || "").trim();
        const password = String(req.body.password || "");
        const confirmPassword = String(req.body.confirmPassword || "");
        const kode = String(req.body.kodeKelas || "").trim().toUpperCase();
        if (username.length < 3 || username.length > 40) return res.status(400).send("Username harus 3–40 karakter.");
        if (password.length < 8) return res.status(400).send("Password minimal 8 karakter.");
        if (password !== confirmPassword) return res.status(400).send("Konfirmasi password tidak sama.");
        if (!kode) return res.status(400).send("Kode kelas wajib diisi.");
        if (await User.exists({ username })) return res.status(409).send("Username sudah digunakan.");
        const kelas = await Kelas.findOne({ kode, aktif: true });
        if (!kelas) return res.status(400).send("Kode kelas tidak valid atau kelas sedang tidak menerima anggota.");
        const user = await User.create({ username, password: await hashPassword(password), role: "anggota", kelasId: kelas._id });
        res.redirect("/login?daftar=berhasil");
    } catch (error) { console.error("Error register:", error.message); res.status(500).send("Gagal membuat akun."); }
});
module.exports = router;
