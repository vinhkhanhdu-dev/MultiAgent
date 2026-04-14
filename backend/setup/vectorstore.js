/**
 * One-time setup: create OpenAI vector store + upload product catalog.
 * Run: node setup/vectorstore.js
 * Then paste the printed VECTOR_STORE_ID into your .env file.
 */
import 'dotenv/config';
import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Sample product catalog ───────────────────────────────────────────────────
const PRODUCT_CATALOG = `# DANH MỤC SẢN PHẨM

## ĐIỆN THOẠI

### iPhone 15 Pro Max
- Giá: 29.990.000đ
- Màu sắc: Titan tự nhiên, Titan đen, Titan trắng, Titan xanh
- Bộ nhớ: 256GB, 512GB, 1TB
- Chip: A17 Pro — hiệu năng mạnh mẽ nhất
- Camera: 48MP main + 12MP ultra wide + 12MP 5x telephoto
- Pin: 4422mAh, sạc nhanh 27W
- Màn hình: 6.7" Super Retina XDR ProMotion 120Hz
- Điểm nổi bật: Action Button, Dynamic Island, USB-C, Ti-tan cao cấp

### Samsung Galaxy S24 Ultra
- Giá: 27.990.000đ
- Màu sắc: Titanium Black, Titanium Gray, Titanium Violet, Titanium Yellow
- Bộ nhớ: 256GB, 512GB, 1TB
- Chip: Snapdragon 8 Gen 3 for Galaxy
- Camera: 200MP main + 12MP ultra wide + 10MP 3x + 50MP 5x
- Bút S Pen tích hợp
- Pin: 5000mAh, sạc nhanh 45W
- Màn hình: 6.8" Dynamic AMOLED 2X 120Hz

### OPPO Reno 11 F
- Giá: 8.990.000đ
- Màu sắc: Xanh, Vàng hồng
- Bộ nhớ: 256GB
- Chip: MediaTek Dimensity 7050
- Camera: 64MP main + 8MP ultra wide + 2MP macro
- Pin: 5000mAh, sạc siêu nhanh 67W SUPERVOOC
- Màn hình: 6.7" AMOLED 120Hz
- Điểm nổi bật: Giá tốt, thiết kế đẹp, pin trâu

## LAPTOP

### MacBook Pro 14 M3 Pro
- Giá: 52.990.000đ
- RAM: 18GB / 36GB
- SSD: 512GB / 1TB / 2TB
- Chip: Apple M3 Pro — 11 nhân CPU, 14 nhân GPU
- Màn hình: 14.2" Liquid Retina XDR 120Hz ProMotion
- Pin: ~18 giờ
- Điểm nổi bật: Hiệu năng vượt trội, màn hình ProMotion, nhiều cổng kết nối

### Dell XPS 15
- Giá: 42.990.000đ
- RAM: 16GB / 32GB DDR5
- SSD: 512GB / 1TB NVMe
- CPU: Intel Core i7-13700H / i9-13900H
- GPU: NVIDIA RTX 4060
- Màn hình: 15.6" OLED 3.5K 60Hz
- Pin: ~13 giờ
- Điểm nổi bật: Màn OLED đẹp, hiệu năng tốt cho creator

### ASUS Vivobook 15
- Giá: 14.990.000đ
- RAM: 8GB / 16GB DDR4
- SSD: 512GB NVMe
- CPU: Intel Core i5-1235U / AMD Ryzen 5 5600H
- Màn hình: 15.6" FHD IPS 60Hz
- Pin: ~8 giờ
- Điểm nổi bật: Giá tốt, phù hợp học tập văn phòng

## PHỤ KIỆN

### Apple AirPods Pro 2
- Giá: 5.990.000đ
- Chống ồn chủ động (ANC) thế hệ 2
- Âm thanh vòm Spatial Audio
- Pin: 6h (ANC bật) + 24h với case
- Chống nước IPX4
- Chip H2

### Cáp sạc USB-C 100W (2m)
- Giá: 299.000đ
- Hỗ trợ Power Delivery 100W
- Dài 2m, bọc dù bền

### Ốp lưng MagSafe iPhone 15 series
- Giá: 450.000đ
- Tương thích MagSafe, chất liệu silicon cao cấp
- Có màu: Đen, Trắng, Xanh Navy, Hồng Pastel

## CHÍNH SÁCH BÁN HÀNG

### Bảo hành
- Điện thoại: 12 tháng chính hãng
- Laptop: 12-24 tháng tùy hãng
- Phụ kiện: 6 tháng

### Đổi trả
- 30 ngày đổi trả nếu lỗi sản xuất
- 7 ngày đổi mới 1-1 nếu lỗi nặng

### Thanh toán
- Tiền mặt, chuyển khoản, thẻ ATM/Visa/Master
- Trả góp 0% lãi suất qua thẻ tín dụng 3-12 tháng
- Trả góp qua Home Credit, HD Saison với điện thoại > 3 triệu

### Giao hàng
- Nội thành HCM: 2-4 tiếng (phí 15.000đ, miễn phí đơn > 500K)
- Tỉnh thành khác: 1-5 ngày (tính theo khu vực)
- Giao hàng hỏa tốc: cộng thêm 30.000đ
`;

async function main() {
  console.log('Creating vector store...');

  // Write catalog to temp file
  const tmpPath = path.join(__dirname, '_catalog_tmp.txt');
  fs.writeFileSync(tmpPath, PRODUCT_CATALOG, 'utf-8');

  // Upload file to OpenAI
  console.log('Uploading product catalog...');
  const file = await openai.files.create({
    file: fs.createReadStream(tmpPath),
    purpose: 'assistants',
  });
  console.log(`File uploaded: ${file.id}`);

  // Create vector store
  const vs = await openai.vectorStores.create({
    name: 'Product Catalog',
    file_ids: [file.id],
  });
  console.log(`\nVector store created: ${vs.id}`);

  // Poll until ready
  console.log('Waiting for indexing...');
  let status = vs;
  while (status.file_counts.in_progress > 0) {
    await new Promise((r) => setTimeout(r, 2000));
    status = await openai.vectorStores.retrieve(vs.id);
    process.stdout.write('.');
  }
  console.log('\nIndexing complete!');
  console.log(`\n✅ Add this to your .env:\nVECTOR_STORE_ID=${vs.id}\n`);

  // Clean up temp file
  fs.unlinkSync(tmpPath);
}

main().catch(console.error);
