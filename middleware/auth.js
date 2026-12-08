const Kelas = require("../models/Kelas");

const requireLogin = (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ message: "Silakan login terlebih dahulu." });
    next();
};

const requireRole = (...roles) => (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ message: "Silakan login terlebih dahulu." });
    if (!roles.includes(req.session.user.role)) return res.status(403).json({ message: "Kamu tidak memiliki izin untuk tindakan ini." });
    next();
};

// Semua data operasional wajib memiliki tenant/kelas dari session server.
const requireClass = async (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ message: "Silakan login terlebih dahulu." });
    if (req.session.user.role === "superadmin") return res.status(403).json({ message: "Superadmin tidak mengakses data kas kelas melalui endpoint anggota kelas." });
    if (!req.session.user.kelasId) return res.status(403).json({ message: "Akun belum terhubung ke kelas. Keluar lalu daftar kembali menggunakan kode kelas yang benar." });
    try {
        const kelas = await Kelas.findOne({ _id: req.session.user.kelasId, aktif: true }).select("_id");
        if (!kelas) return res.status(403).json({ message: "Kelas tidak aktif atau tidak ditemukan. Hubungi superadmin." });
        req.kelasId = kelas._id;
        next();
    } catch (error) {
        return res.status(500).json({ message: "Gagal memverifikasi kelas akun." });
    }
};

module.exports = { requireLogin, requireRole, requireClass };
