/**
 * Seed sample promotions into MongoDB.
 * Run once: node setup/seedPromotions.js
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Promotion from '../models/Promotion.js';

await mongoose.connect(process.env.MONGODB_URI);
console.log('Connected to MongoDB');

await Promotion.deleteMany({});

const now = new Date();
const oneMonthLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
const twoWeeksLater = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

const promotions = [
  {
    maCode: 'WELCOME10',
    tenChuongTrinh: 'Chào mừng khách mới - Giảm 10%',
    loaiGiam: 'phan_tram',
    giaTriGiam: 10,
    giaTriGiamToiDa: 100000,
    donToiThieu: 200000,
    danhMucApDung: [],
    ngayBatDau: now,
    ngayKetThuc: oneMonthLater,
    soLuotDung: 100,
    moTa: 'Giảm 10% cho đơn hàng đầu tiên, tối đa 100.000đ, đơn tối thiểu 200.000đ.',
    active: true,
  },
  {
    maCode: 'SALE200K',
    tenChuongTrinh: 'Giảm 200K đơn từ 1 triệu',
    loaiGiam: 'so_tien',
    giaTriGiam: 200000,
    giaTriGiamToiDa: null,
    donToiThieu: 1000000,
    danhMucApDung: [],
    ngayBatDau: now,
    ngayKetThuc: twoWeeksLater,
    soLuotDung: 50,
    moTa: 'Giảm thẳng 200.000đ cho đơn từ 1.000.000đ.',
    active: true,
  },
  {
    maCode: 'PHONE15',
    tenChuongTrinh: 'Điện thoại - Giảm 15%',
    loaiGiam: 'phan_tram',
    giaTriGiam: 15,
    giaTriGiamToiDa: 500000,
    donToiThieu: 500000,
    danhMucApDung: ['điện thoại', 'smartphone', 'phone'],
    ngayBatDau: now,
    ngayKetThuc: oneMonthLater,
    soLuotDung: null,
    moTa: 'Giảm 15% tất cả điện thoại, tối đa 500.000đ.',
    active: true,
  },
  {
    maCode: 'FREESHIP',
    tenChuongTrinh: 'Miễn phí vận chuyển toàn quốc',
    loaiGiam: 'so_tien',
    giaTriGiam: 50000,
    giaTriGiamToiDa: null,
    donToiThieu: 0,
    danhMucApDung: [],
    ngayBatDau: now,
    ngayKetThuc: twoWeeksLater,
    soLuotDung: 200,
    moTa: 'Miễn phí ship cho mọi đơn hàng, không giới hạn giá trị.',
    active: true,
  },
];

const result = await Promotion.insertMany(promotions);
console.log(`✅ Seeded ${result.length} promotions`);
result.forEach((p) => console.log(`  - ${p.maCode}: ${p.tenChuongTrinh}`));

await mongoose.disconnect();
console.log('Done.');
