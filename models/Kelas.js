const mongoose = require("mongoose");

const kelasSchema = new mongoose.Schema({
    nama: { type: String, required: true, trim: true },
    kode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    dibuatOleh: { type: String, default: null },
    aktif: { type: Boolean, default: true }
}, { timestamps: true });

kelasSchema.index({ kode: 1 }, { unique: true });
module.exports = mongoose.model("Kelas", kelasSchema);
