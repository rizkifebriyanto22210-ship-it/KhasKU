const express = require("express");
const router = express.Router();
const Pengeluaran = require("../models/Pengeluaran");
const { requireLogin, requireRole, requireClass } = require("../middleware/auth");
router.get("/", requireLogin, requireClass, async(req,res)=>{ try { const data=await Pengeluaran.find({kelasId:req.kelasId}).sort({tanggal:-1}); const total=data.reduce((sum,x)=>sum+Number(x.nominal||0),0); res.json({total,data}); } catch(e){res.status(500).json({message:"Gagal mengambil data pengeluaran."});} });
router.post("/", requireRole("admin", "bendahara"), requireClass, async(req,res)=>{ try { const {nama,nominal,tanggal,keterangan}=req.body; const nilai=Number(nominal); if(!nama||!Number.isFinite(nilai)||nilai<=0||!tanggal)return res.status(400).json({message:"Nama, nominal positif, dan tanggal wajib diisi."}); await Pengeluaran.create({nama:String(nama).trim(),nominal:nilai,tanggal,keterangan:keterangan||"",kelasId:req.kelasId}); if(req.accepts("html"))return res.redirect("/pengeluaran.html"); res.status(201).json({message:"Pengeluaran berhasil disimpan."}); } catch(e){res.status(500).json({message:"Gagal menyimpan pengeluaran."});} });
router.delete("/:id", requireRole("admin", "bendahara"), requireClass, async(req,res)=>{ try { const data=await Pengeluaran.findOneAndDelete({_id:req.params.id,kelasId:req.kelasId}); if(!data)return res.status(404).json({message:"Data tidak ditemukan."}); res.json({message:"Data berhasil dihapus."}); } catch(e){res.status(500).json({message:"Gagal menghapus data."});} });
module.exports=router;
