const mongoose = require("mongoose");
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["superadmin", "admin", "bendahara", "anggota"], default: "anggota" },
    kelasId: { type: mongoose.Schema.Types.ObjectId, ref: "Kelas", default: null }
}, { timestamps: true });
module.exports = mongoose.model("User", userSchema);
