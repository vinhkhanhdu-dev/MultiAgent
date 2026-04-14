import Promotion from '../models/Promotion.js';
import Order from '../models/Order.js';

/* ─── Shipping zone table ─────────────────────────────────────────────────── */

// Simplified zone map: province → zone (1 = nội thành HCM, 2 = miền Nam, 3 = miền Trung, 4 = miền Bắc)
const ZONE_MAP = {
  'hồ chí minh': 1, 'tp hcm': 1, 'hcm': 1, 'tp.hcm': 1,
  'bình dương': 1, 'đồng nai': 1, 'long an': 1, 'bà rịa vũng tàu': 2,
  'tiền giang': 2, 'bến tre': 2, 'vĩnh long': 2, 'cần thơ': 2,
  'an giang': 2, 'kiên giang': 2, 'cà mau': 2, 'bạc liêu': 2,
  'sóc trăng': 2, 'trà vinh': 2, 'hậu giang': 2, 'đồng tháp': 2,
  'tây ninh': 2, 'bình phước': 2, 'lâm đồng': 3, 'đắk lắk': 3,
  'đắk nông': 3, 'gia lai': 3, 'kon tum': 3, 'khánh hòa': 3,
  'ninh thuận': 3, 'bình thuận': 3, 'phú yên': 3, 'quảng nam': 3,
  'quảng ngãi': 3, 'bình định': 3, 'thừa thiên huế': 3, 'đà nẵng': 3,
  'quảng trị': 3, 'quảng bình': 4, 'hà tĩnh': 4, 'nghệ an': 4,
  'thanh hóa': 4, 'ninh bình': 4, 'nam định': 4, 'thái bình': 4,
  'hà nam': 4, 'hưng yên': 4, 'hải dương': 4, 'hải phòng': 4,
  'hà nội': 4, 'bắc ninh': 4, 'vĩnh phúc': 4, 'phú thọ': 4,
  'thái nguyên': 4, 'bắc giang': 4, 'lạng sơn': 4, 'quảng ninh': 4,
  'bắc kạn': 4, 'cao bằng': 4, 'hòa bình': 4, 'sơn la': 4,
  'điện biên': 4, 'lai châu': 4, 'lào cai': 4, 'yên bái': 4,
  'tuyên quang': 4, 'hà giang': 4,
};

// Base rates (VND) per kg per zone, tiered by weight
const ZONE_RATES = {
  1: { base: 15000, perKg: 2500 },   // nội thành HCM
  2: { base: 22000, perKg: 3000 },   // miền Nam
  3: { base: 32000, perKg: 4000 },   // miền Trung
  4: { base: 42000, perKg: 5000 },   // miền Bắc
};

/* ─── Tool: Tìm khuyến mãi ───────────────────────────────────────────────── */

export async function timKhuyenMai({ danh_muc = '', gia_tri_don = 0 }) {
  const now = new Date();

  const query = {
    active: true,
    ngayBatDau: { $lte: now },
    ngayKetThuc: { $gte: now },
    donToiThieu: { $lte: gia_tri_don },
    $or: [
      { soLuotDung: null },
      { $expr: { $lt: ['$daSD', '$soLuotDung'] } },
    ],
  };

  // Filter by category if provided
  if (danh_muc) {
    query.$and = [
      {
        $or: [
          { danhMucApDung: { $size: 0 } },
          { danhMucApDung: { $in: [danh_muc.toLowerCase()] } },
        ],
      },
    ];
  }

  const promotions = await Promotion.find(query).sort({ giaTriGiam: -1 }).limit(5);

  if (promotions.length === 0) {
    return {
      co_khuyen_mai: false,
      thong_bao: 'Hiện không có chương trình khuyến mãi phù hợp.',
      khuyen_mai: [],
    };
  }

  const formatted = promotions.map((p) => ({
    ma_code: p.maCode,
    ten: p.tenChuongTrinh,
    mo_ta: p.moTa,
    loai_giam: p.loaiGiam,
    gia_tri_giam: p.giaTriGiam,
    gia_tri_giam_toi_da: p.giaTriGiamToiDa,
    don_toi_thieu: p.donToiThieu,
    han_su_dung: p.ngayKetThuc.toLocaleDateString('vi-VN'),
    con_lai: p.soLuotDung !== null ? p.soLuotDung - p.daSD : null,
  }));

  return {
    co_khuyen_mai: true,
    tong_so: formatted.length,
    khuyen_mai: formatted,
  };
}

/* ─── Tool: Tính phí ship ────────────────────────────────────────────────── */

export function tinhPhiShip({ tinh_thanh, quan_huyen = '', can_nang = 0.5, gia_tri_don = 0 }) {
  const province = tinh_thanh.toLowerCase().trim();
  const zone = ZONE_MAP[province] || 3; // default miền Trung nếu không nhận dạng được

  const { base, perKg } = ZONE_RATES[zone];
  const weight = Math.max(can_nang, 0.5); // tối thiểu 0.5kg
  const extraKg = Math.max(weight - 1, 0); // 1kg đầu tính base
  let phi = Math.round(base + extraKg * perKg);

  // Freeship khi đơn >= 500k
  const freeship = gia_tri_don >= 500000;
  if (freeship) phi = 0;

  const zoneNames = { 1: 'Nội thành TP.HCM', 2: 'Miền Nam', 3: 'Miền Trung', 4: 'Miền Bắc' };

  return {
    tinh_thanh: tinh_thanh,
    quan_huyen: quan_huyen || 'không xác định',
    khu_vuc: zoneNames[zone],
    can_nang_kg: weight,
    phi_ship: phi,
    freeship,
    thong_tin: freeship
      ? `Miễn phí vận chuyển! Đơn hàng của bạn đạt điều kiện freeship (>= 500.000đ).`
      : `Phí vận chuyển đến ${tinh_thanh}: ${phi.toLocaleString('vi-VN')}đ cho ${weight}kg.`,
    thoi_gian_du_kien: zone === 1 ? '1-2 ngày' : zone === 2 ? '2-3 ngày' : zone === 3 ? '3-5 ngày' : '4-6 ngày',
  };
}

/* ─── Tool: Tạo đơn hàng ─────────────────────────────────────────────────── */

export async function taoDonHang({ ten_khach, so_dien_thoai, dia_chi, san_pham, ma_giam_gia = '', conversationId = null }) {
  // Validate required fields
  if (!ten_khach || !so_dien_thoai || !dia_chi) {
    return { thanh_cong: false, loi: 'Thiếu thông tin: cần tên, số điện thoại và địa chỉ.' };
  }
  if (!san_pham || san_pham.length === 0) {
    return { thanh_cong: false, loi: 'Chưa có sản phẩm trong đơn hàng.' };
  }

  // Calculate totals
  const tongTien = san_pham.reduce((sum, item) => sum + (item.donGia || 0) * (item.soLuong || 1), 0);

  // Apply promotion if provided
  let giamGia = 0;
  let promotionApplied = null;

  if (ma_giam_gia) {
    const now = new Date();
    const promo = await Promotion.findOne({
      maCode: ma_giam_gia.toUpperCase(),
      active: true,
      ngayBatDau: { $lte: now },
      ngayKetThuc: { $gte: now },
    });

    if (promo && tongTien >= promo.donToiThieu) {
      if (promo.loaiGiam === 'phan_tram') {
        giamGia = Math.round(tongTien * (promo.giaTriGiam / 100));
        if (promo.giaTriGiamToiDa) giamGia = Math.min(giamGia, promo.giaTriGiamToiDa);
      } else {
        giamGia = promo.giaTriGiam;
      }
      await Promotion.findByIdAndUpdate(promo._id, { $inc: { daSD: 1 } });
      promotionApplied = promo.tenChuongTrinh;
    }
  }

  // Estimate shipping
  const phiShip = tongTien >= 500000 ? 0 : 30000; // simplified
  const thanhToan = Math.max(tongTien - giamGia + phiShip, 0);

  const order = await Order.create({
    conversationId,
    tenKhach: ten_khach,
    soDienThoai: so_dien_thoai,
    diaChi: dia_chi,
    sanPham: san_pham.map((sp) => ({
      tenSanPham: sp.ten_san_pham || sp.tenSanPham || 'Sản phẩm',
      soLuong: sp.so_luong || sp.soLuong || 1,
      donGia: sp.don_gia || sp.donGia || 0,
    })),
    maGiamGia: ma_giam_gia?.toUpperCase() || '',
    tongTien,
    phiShip,
    giamGia,
    thanhToan,
  });

  return {
    thanh_cong: true,
    ma_don_hang: order._id.toString(),
    ten_khach,
    so_dien_thoai,
    dia_chi,
    san_pham: order.sanPham,
    tong_tien: tongTien,
    phi_ship: phiShip,
    giam_gia: giamGia,
    khuyen_mai_ap_dung: promotionApplied,
    thanh_toan: thanhToan,
    trang_thai: 'Chờ xác nhận',
    thong_bao: `Đơn hàng #${order._id.toString().slice(-8).toUpperCase()} đã được tạo thành công! Chúng tôi sẽ liên hệ ${so_dien_thoai} để xác nhận trong vòng 30 phút.`,
  };
}

/* ─── OpenAI tool definitions (for Router Agent) ─────────────────────────── */

export const TOOL_DEFINITIONS = [
  {
    type: 'function',
    name: 'tim_khuyen_mai',
    description: 'Tìm kiếm các chương trình khuyến mãi, mã giảm giá đang có hiệu lực. Gọi khi khách hỏi về khuyến mãi, giảm giá, mã code, ưu đãi.',
    parameters: {
      type: 'object',
      properties: {
        danh_muc: {
          type: 'string',
          description: 'Danh mục sản phẩm khách quan tâm (ví dụ: điện thoại, laptop, phụ kiện). Để trống nếu không rõ.',
        },
        gia_tri_don: {
          type: 'number',
          description: 'Giá trị đơn hàng dự kiến (VND). Dùng 0 nếu chưa biết.',
        },
      },
      required: [],
    },
  },
  {
    type: 'function',
    name: 'tinh_phi_ship',
    description: 'Tính phí vận chuyển đến địa chỉ khách hàng. Gọi khi khách hỏi về phí ship, phí giao hàng, thời gian giao hàng.',
    parameters: {
      type: 'object',
      properties: {
        tinh_thanh: {
          type: 'string',
          description: 'Tỉnh/thành phố giao hàng (ví dụ: Hà Nội, TP.HCM, Đà Nẵng).',
        },
        quan_huyen: {
          type: 'string',
          description: 'Quận/huyện giao hàng (tùy chọn).',
        },
        can_nang: {
          type: 'number',
          description: 'Cân nặng đơn hàng tính bằng kg. Mặc định 0.5 kg nếu không rõ.',
        },
        gia_tri_don: {
          type: 'number',
          description: 'Giá trị đơn hàng (VND). Dùng để xác định freeship.',
        },
      },
      required: ['tinh_thanh'],
    },
  },
  {
    type: 'function',
    name: 'tao_don_hang',
    description: 'Tạo đơn hàng mới cho khách hàng. Chỉ gọi khi đã có đủ: tên khách, số điện thoại, địa chỉ, và ít nhất 1 sản phẩm.',
    parameters: {
      type: 'object',
      properties: {
        ten_khach: {
          type: 'string',
          description: 'Tên đầy đủ của khách hàng.',
        },
        so_dien_thoai: {
          type: 'string',
          description: 'Số điện thoại khách hàng.',
        },
        dia_chi: {
          type: 'string',
          description: 'Địa chỉ giao hàng đầy đủ.',
        },
        san_pham: {
          type: 'array',
          description: 'Danh sách sản phẩm trong đơn hàng.',
          items: {
            type: 'object',
            properties: {
              ten_san_pham: { type: 'string', description: 'Tên sản phẩm' },
              so_luong: { type: 'number', description: 'Số lượng' },
              don_gia: { type: 'number', description: 'Đơn giá (VND)' },
            },
            required: ['ten_san_pham'],
          },
        },
        ma_giam_gia: {
          type: 'string',
          description: 'Mã giảm giá (nếu khách có).',
        },
      },
      required: ['ten_khach', 'so_dien_thoai', 'dia_chi', 'san_pham'],
    },
  },
  {
    type: 'function',
    name: 'createOrderFromAssistant',
    description: 'Tạo đơn hàng mới hoặc cập nhật đơn cho khách. Gọi khi khách đã chốt đơn và đủ thông tin: tên khách, số điện thoại, địa chỉ, sản phẩm.',
    parameters: {
      type: 'object',
      properties: {
        ten_khach: {
          type: 'string',
          description: 'Tên đầy đủ của khách hàng.',
        },
        so_dien_thoai: { type: 'string', description: 'Số điện thoại khách hàng.' },
        dia_chi: { type: 'string', description: 'Địa chỉ giao hàng đầy đủ.' },
        san_pham: {
          type: 'array',
          description: 'Danh sách sản phẩm trong đơn hàng.',
          items: {
            type: 'object',
            properties: {
              ten_san_pham: { type: 'string', description: 'Tên sản phẩm' },
              so_luong: { type: 'number', description: 'Số lượng' },
              don_gia: { type: 'number', description: 'Đơn giá (VND)' },
            },
            required: ['ten_san_pham'],
          },
        },
        ma_giam_gia: {
          type: 'string',
          description: 'Mã giảm giá (nếu khách có).',
        },
      },
      required: ['ten_khach', 'so_dien_thoai', 'dia_chi', 'san_pham'],
    },
  },
  {
    type: 'function',
    name: 'createOrderFromAssistant',
    description: 'Tạo đơn hàng mới hoặc cập nhật đơn cho khách. Gọi khi khách đã chốt đơn và đủ thông tin: tên khách, số điện thoại, địa chỉ, sản phẩm.',
    parameters: {
      type: 'object',
      properties: {
        ten_khach: {
          type: 'string',
          description: 'Tên đầy đủ của khách hàng.',
        },
        so_dien_thoai: { type: 'string', description: 'Số điện thoại khách hàng.' },
        dia_chi: { type: 'string', description: 'Địa chỉ giao hàng đầy đủ.' },
        san_pham: {
          type: 'array',
          description: 'Danh sách sản phẩm trong đơn hàng.',
          items: {
            type: 'object',
            properties: {
              ten_san_pham: { type: 'string', description: 'Tên sản phẩm' },
              so_luong: { type: 'number', description: 'Số lượng' },
              don_gia: { type: 'number', description: 'Đơn giá (VND)' },
            },
            required: ['ten_san_pham'],
          },
        },
        ma_giam_gia: {
          type: 'string',
          description: 'Mã giảm giá (nếu khách có).',
        },
      },
      required: ['ten_khach', 'so_dien_thoai', 'dia_chi', 'san_pham'],
    },
  },
];
