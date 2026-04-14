import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  tenSanPham: { type: String, required: true },
  soLuong: { type: Number, default: 1 },
  donGia: { type: Number, default: 0 },
});

const orderSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },
    tenKhach: { type: String, required: true },
    soDienThoai: { type: String, required: true },
    diaChi: { type: String, required: true },
    sanPham: [orderItemSchema],
    maGiamGia: { type: String, default: '' },
    tongTien: { type: Number, default: 0 },
    phiShip: { type: Number, default: 0 },
    giamGia: { type: Number, default: 0 },
    thanhToan: { type: Number, default: 0 },
    trangThai: {
      type: String,
      enum: ['cho_xac_nhan', 'dang_xu_ly', 'dang_giao', 'da_giao', 'huy'],
      default: 'cho_xac_nhan',
    },
    ghiChu: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
