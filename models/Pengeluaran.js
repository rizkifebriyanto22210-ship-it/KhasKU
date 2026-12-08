const mongoose = require("mongoose");
const schema = new mongoose.Schema({
    nama: { type: String, required: true },
    nominal: { type: Number, required: true, min: 0 },
    tanggal: { type: Date, required: true },
    keterangan: { type: String, default: "" },
    kelasId: { type: mongoose.Schema.Types.ObjectId, ref: "Kelas", required: true }
}, { timestamps: true });
schema.index({ kelasId: 1, tanggal: -1 });
module.exports = mongoose.model("Pengeluaran", schema);
