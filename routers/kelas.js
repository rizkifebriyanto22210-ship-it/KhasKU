const express = require("express");
const crypto = require("node:crypto");
const router = express.Router();
const Kelas = require("../models/Kelas");
const User = require("../models/User");
const { requireRole } = require("../middleware/auth");

function buatKode() { return crypto.randomBytes(4).toString("hex").toUpperCase(); }

// Daftar kelas hanya untuk superadmin.
router.get("/", requireRole("superadmin"), async (req, res) => {
    try {
        const data = await Kelas.find().sort({ createdAt: -1 }).lean();
        const jumlah = await User.aggregate([
            { $match: { kelasId: { $ne: null } } },
            { $group: { _id: "$kelasId", total: { $sum: 1 } } }
        ]);
        const counts = new Map(jumlah.map(x => [String(x._id), x.total]));
        res.json({ data: data.map(k => ({ ...k, jumlahAkun: counts.get(String(k._id)) || 0 })) });
    } catch (e) { res.status(500).json({ message: "Gagal mengambil daftar kelas." }); }
});

router.post("/", requireRole("superadmin"), async (req, res) => {
    try {
        const nama = String(req.body.nama || "").trim();
        if (!nama || nama.length > 80) return res.status(400).json({ message: "Nama kelas wajib diisi (maksimal 80 karakter)." });
        const sudahAda = await Kelas.findOne({ nama: { $regex: `^${nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: "i" } });
        if (sudahAda) return res.status(409).json({ message: "Nama kelas sudah terdaftar." });
        let kode, duplikat = true;
        while (duplikat) { kode = buatKode(); duplikat = !!(await Kelas.exists({ kode })); }
        const kelas = await Kelas.create({ nama, kode, dibuatOleh: req.session.user.username });
        res.status(201).json({ message: "Kelas berhasil dibuat.", data: kelas });
    } catch (e) { res.status(500).json({ message: "Gagal membuat kelas." }); }
});

router.patch("/:id/status", requireRole("superadmin"), async (req, res) => {
    try {
        if (typeof req.body.aktif !== "boolean") return res.status(400).json({ message: "Status tidak valid." });
        const kelas = await Kelas.findByIdAndUpdate(req.params.id, { aktif: req.body.aktif }, { new: true });
        if (!kelas) return res.status(404).json({ message: "Kelas tidak ditemukan." });
        res.json({ message: "Status kelas diperbarui.", data: kelas });
    } catch (e) { res.status(500).json({ message: "Gagal mengubah status kelas." }); }
});

module.exports = router;
