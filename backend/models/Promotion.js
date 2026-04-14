import mongoose from 'mongoose';

const promotionSchema = new mongoose.Schema(
  {
    maCode: { type: String, required: true, unique: true, uppercase: true },
    tenChuongTrinh: { type: String, required: true },
    loaiGiam: {
      type: String,
      enum: ['phan_tram', 'so_tien'],
      default: 'phan_tram',
    },
    giaTriGiam: { type: Number, required: true }, // % hoặc VND
    giaTriGiamToiDa: { type: Number, default: null }, // cap khi loaiGiam = phan_tram
    donToiThieu: { type: Number, default: 0 },      // đơn tối thiểu để áp dụng
    danhMucApDung: [{ type: String }],              // [] = áp dụng tất cả
    ngayBatDau: { type: Date, required: true },
    ngayKetThuc: { type: Date, required: true },
    soLuotDung: { type: Number, default: null },    // null = không giới hạn
    daSD: { type: Number, default: 0 },
    moTa: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Virtual: còn hiệu lực không
promotionSchema.virtual('conHieuLuc').get(function () {
  const now = new Date();
  const withinDate = now >= this.ngayBatDau && now <= this.ngayKetThuc;
  const withinLimit = this.soLuotDung === null || this.daSD < this.soLuotDung;
  return this.active && withinDate && withinLimit;
});

export default mongoose.model('Promotion', promotionSchema);
