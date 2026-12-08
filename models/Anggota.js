const mongoose = require("mongoose");
const anggotaSchema = new mongoose.Schema({
    nama: { type: String, required: true, trim: true },
    kelas: { type: String, required: true, trim: true },
    kelasId: { type: mongoose.Schema.Types.ObjectId, ref: "Kelas", required: true }
}, { timestamps: true });
anggotaSchema.index({ kelasId:  1, nama: 1 });
module.exports = mongoose.model("Anggota", anggotaSchema);
