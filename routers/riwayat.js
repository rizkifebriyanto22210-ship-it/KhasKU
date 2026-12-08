const express = require("express");
const router = express.Router();
const Pemasukan = require("../models/Pemasukan");
const Pengeluaran = require("../models/Pengeluaran");
const { requireLogin, requireClass } = require("../middleware/auth");
router.get("/", requireLogin, requireClass, async(req,res)=>{try{const [pemasukan,pengeluaran]=await Promise.all([Pemasukan.find({kelasId:req.kelasId}),Pengeluaran.find({kelasId:req.kelasId})]);const data=[...pemasukan.map(x=>({id:x._id,nama:x.nama,nominal:x.nominal,tanggal:x.tanggal,keterangan:x.keterangan,jenis:"Pemasukan"})),...pengeluaran.map(x=>({id:x._id,nama:x.nama,nominal:x.nominal,tanggal:x.tanggal,keterangan:x.keterangan,jenis:"Pengeluaran"}))].sort((a,b)=>new Date(b.tanggal)-new Date(a.tanggal));res.json({data});}catch(e){res.status(500).json({message:"Gagal mengambil riwayat transaksi."});}});
module.exports=router;
