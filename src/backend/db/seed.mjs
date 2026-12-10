import { getDb } from './database.mjs';
import { hashPassword } from '../services/authService.mjs';
import { ensureStorageDirs } from '../services/storageService.mjs';
import { ensureVipCodes, DEFAULT_VIP_CODE_COUNT } from '../services/vipCodeService.mjs';
import { TOAN_11_CURRICULUM_DATA } from './toan11CurriculumData.mjs';

/**
 * Toàn bộ Cấu trúc Chương trình Toán 12 (12 Chương / Chuyên đề lớn & 148 Phần / Tiết học)
 * theo đúng sơ đồ lộ trình giảng dạy của Giáo viên.
 */
export const TOAN_12_CURRICULUM_DATA = [
  {
    name: 'CHƯƠNG I. ỨNG DỤNG ĐẠO HÀM ĐỂ KHẢO SÁT VÀ VẼ ĐỒ THỊ CỦA HÀM SỐ',
    description: 'Tính đơn điệu, Cực trị, GTLN-GTNN, Ứng dụng thực tiễn, Đường tiệm cận và Đồ thị hàm số',
    groups: [
      {
        groupName: 'HƯỚNG DẪN CÁCH HỌC',
        items: ['HƯỚNG DẪN HỌC 2009'],
      },
      {
        groupName: '[BÀI 1] TÍNH ĐƠN ĐIỆU CỦA HÀM SỐ',
        items: [
          '[TIẾT 1] Tìm khoảng Đồng biến, Nghịch biến',
          '[TIẾT 2] Các bài toán thực tế tính đơn điệu',
          'LUYỆN TẬP TRẮC NGHIỆM ĐÚNG SAI',
          '[TIẾT 3] Biện luận tính đơn điệu của hàm số (Buổi 1)',
          'Biện luận tính đơn điệu của hàm số (Buổi 2)',
          'Biện luận tính đơn điệu của hàm số (Buổi 3)',
          'TỔNG ÔN TÍNH ĐƠN ĐIỆU HÀM SỐ',
        ],
      },
      {
        groupName: '[BÀI 2] CỰC TRỊ HÀM SỐ',
        items: [
          '[TIẾT 1] Xác định cực trị (Cực đại, cực tiểu)',
          '[TIẾT 2] Khảo sát hàm số Mũ, Logarit, Lượng giác',
          'LUYỆN TẬP DẠNG BÀI “ĐÚNG SAI - TRẢ LỜI NGẮN”',
          'LUYỆN TẬP THÊM CỰC TRỊ HÀM SỐ',
          '[TIẾT 3] Biện luận cực trị hàm số Bậc 3',
          '[TIẾT 4] Biện luận cực trị hàm số bậc 2 trên bậc 1',
        ],
      },
      {
        groupName: '[BÀI 3] GTLN - GTNN CỦA HÀM SỐ',
        items: [
          '[TIẾT 1] Tìm GTLN, GTNN của hàm số trên đoạn',
          '[TIẾT 2] Tìm GTLN, GTNN của hàm số trên khoảng, đặt ẩn phụ',
          'LUYỆN TẬP DẠNG BÀI “ĐÚNG SAI” GTLN - GTNN CỦA HÀM SỐ',
          '[TIẾT 3] Tìm m để hàm số đạt GTLN, GTNN',
        ],
      },
      {
        groupName: '[BÀI 4] ỨNG DỤNG THỰC TIỄN CỦA ĐẠO HÀM',
        items: [
          '[TIẾT 1]: Ứng dụng đạo hàm tìm GTLN, GTNN - Bài toán liên quan đến thực tế',
          'BẤM MÁY TÍNH FX580 GIẢI ĐẠO HÀM',
          '[TIẾT 2]: Ứng dụng đạo hàm tìm GTLN, GTNN - Khối đa diện',
          '[TIẾT 3]: Ứng dụng đạo hàm tìm GTLN, GTNN - Khối tròn xoay',
          '[TIẾT 4]: Các bài toán tối ưu lợi nhuận',
          '[TIẾT 5]: Bài toán tăng giảm giá (Hàm cầu)',
          'LUYỆN TẬP TRẮC NGHIỆM BÀI TOÁN THỰC TẾ',
          'LUYỆN TẬP THÊM ĐÚNG SAI BÀI TOÁN THỰC TẾ KHÁC',
        ],
      },
      {
        groupName: '[BÀI 5] ĐƯỜNG TIỆM CẬN',
        items: [
          '[TIẾT 1] Xác định đường tiệm cận đứng, đường tiệm cận ngang',
          '[TIẾT 2] Biện luận đường tiệm cận đứng, tiệm cận ngang',
          '[TIẾT 3] Tiệm cận xiên',
        ],
      },
      {
        groupName: '[BÀI 6] ĐỒ THỊ HÀM SỐ',
        items: [
          '[TIẾT 1] KHẢO SÁT ĐỒ THỊ HÀM SỐ BẬC 3',
          '[TIẾT 2] KHẢO SÁT ĐỒ THỊ HÀM SỐ PHÂN THỨC BẬC NHẤT/BẬC NHẤT',
          '[TIẾT 3] KHẢO SÁT ĐỒ THỊ PHÂN THỨC BẬC 2 TRÊN BẬC 1',
          '[TIẾT 4] BÀI TOÁN THỰC TẾ ĐỒ THỊ',
          '[TIẾT 5] CÁC DẠNG ĐỒ THỊ HÀM SỐ ĐẶC BIỆT',
          '[TIẾT 6] ĐẾM SỐ NGHIỆM & BIỆN LUẬN PHƯƠNG TRÌNH DỰA VÀO ĐỒ THỊ',
          '[TIẾT 7] CÁC BÀI TOÁN TÌM M HÀM BẬC 3, PHÂN THỨC',
        ],
      },
      {
        groupName: 'ÔN TẬP TỔNG HỢP DẠNG CÂU ĐÚNG SAI',
        items: [
          'LUYỆN TẬP DẠNG BÀI "ĐÚNG SAI" ĐỒ THỊ HÀM SỐ',
          'LUYỆN TẬP DẠNG BÀI "ĐÚNG SAI" TƯƠNG GIAO ĐỒ THỊ',
          'LUYỆN TẬP ĐÚNG SAI HÀM SỐ BẬC 3 - HÀM PHÂN THỨC BẬC NHẤT',
          'LUYỆN TẬP ĐÚNG SAI HÀM PHÂN THỨC BẬC HAI TRÊN BẬC NHẤT',
        ],
      },
    ],
  },
  {
    name: 'THÍ SINH THI ĐGNL NÊN HỌC THÊM CÁC DẠNG BÀI SAU',
    description: 'Đơn điệu hàm hợp, Cực trị hàm hợp, Min-Max hàm hợp, Tương giao hàm hợp & Hàm trị tuyệt đối',
    groups: [
      {
        groupName: '[BÀI 1] ĐƠN ĐIỆU HÀM HỢP',
        items: [
          '[TIẾT 1] Tính đơn điệu của hàm hợp (Phần 1)',
          'Tính đơn điệu của hàm hợp (Phần 2)',
          '[TIẾT 2] Biện luận đơn điệu hàm hợp',
          '[TIẾT 3] Luyện tập thêm',
        ],
      },
      {
        groupName: '[BÀI 2] CỰC TRỊ HÀM HỢP',
        items: [
          '[TIẾT 1] Cực trị hàm hợp (Buổi 1)',
          'Cực trị hàm hợp (Buổi 2)',
          '[TIẾT 2] Luyện tập thêm',
        ],
      },
      {
        groupName: '[BÀI 3] MIN MAX HÀM HỢP',
        items: ['Minmax hàm hợp'],
      },
      {
        groupName: '[BÀI 4] TƯƠNG GIAO HÀM HỢP',
        items: [
          'Tiết 1: Đếm số nghiệm hàm hợp',
          'Tiết 2: Biện luận số nghiệm hàm hợp',
          'Tiết 3: Phương pháp ghép trục',
          'Tiết 4: Luyện tập thêm',
        ],
      },
      {
        groupName: '[BÀI 5] CỰC TRỊ HÀM SỐ CHỨA DẤU GIÁ TRỊ TUYỆT ĐỐI',
        items: ['Tiết 1: Cực trị hàm y=|f(x)|', 'Tiết 2: Cực trị hàm y=f(|x|)'],
      },
      {
        groupName: '[BÀI 6] MIN-MAX HÀM SỐ CHỨA DẤU GIÁ TRỊ TUYỆT ĐỐI',
        items: ['MIN-MAX HÀM SỐ CHỨA DẤU GIÁ TRỊ TUYỆT ĐỐI'],
      },
    ],
  },
  {
    name: 'CHƯƠNG II. VECTƠ VÀ HỆ TOẠ ĐỘ TRONG KHÔNG GIAN',
    description: 'Các phép toán vectơ, Góc & Tích vô hướng 2 vectơ, Công thức tọa độ Oxyz và Ứng dụng thực tế',
    groups: [
      {
        groupName: '[BÀI 1] CÁC PHÉP TOÁN VECTƠ TRONG KHÔNG GIAN',
        items: [
          'KHÁI NIỆM VÀ QUY TẮC VECTƠ TRONG KHÔNG GIAN',
          'PHÉP TOÁN VECTƠ TRONG HÌNH HỘP, LĂNG TRỤ',
          'LUYỆN TẬP THÊM',
          'BÀI TOÁN THỰC TẾ TỔNG HỢP LỰC',
        ],
      },
      {
        groupName: '[BÀI 2] GÓC GIỮA 2 VECTƠ - TÍCH VÔ HƯỚNG 2 VECTƠ',
        items: [
          'GÓC GIỮA 2 VECTƠ - TÍCH VÔ HƯỚNG 2 VECTƠ',
          'ĐỀ LUYỆN TẬP (CẤU TRÚC MỚI): GÓC GIỮA 2 VECTƠ - TÍCH VÔ HƯỚNG 2 VECTƠ',
        ],
      },
      {
        groupName: '[BÀI 3] CÔNG THỨC TỌA ĐỘ VECTƠ TRONG KHÔNG GIAN',
        items: [
          '[TIẾT 1] TỌA ĐỘ ĐIỂM - CÁC CÔNG THỨC VECTƠ',
          '[TIẾT 2] TÌM ĐIỂM THỎA MÃN ĐẲNG THỨC VECTƠ',
          '[TIẾT 3] TÍCH CÓ HƯỚNG CỦA VECTƠ VÀ ỨNG DỤNG',
          'HƯỚNG DẪN BẤM MÁY TÍNH TÍCH CÓ HƯỚNG',
          'HƯỚNG DẪN BẤM MÁY TÍNH TỌA ĐỘ VECTƠ TRONG KHÔNG GIAN (OXYZ)',
        ],
      },
      {
        groupName: '[BÀI 4] ỨNG DỤNG THỰC TẾ GẮN HỆ TRỤC OXYZ',
        items: [
          '[TIẾT 1] BÀI TOÁN THỰC TẾ XÁC ĐỊNH TỌA ĐỘ ĐIỂM TRONG KHÔNG GIAN',
          '[TIẾT 2] BÀI TOÁN THỰC TẾ XÁC ĐỊNH TỌA ĐỘ ĐIỂM TRONG KHÔNG GIAN',
          '[TIẾT 3] BÀI TOÁN THỰC TẾ XÁC ĐỊNH TỌA ĐỘ ĐIỂM TRONG KHÔNG GIAN',
        ],
      },
    ],
  },
  {
    name: 'ÔN TẬP GIỮA HỌC KÌ I',
    description: 'Hệ thống 12 Đề thi Ôn tập Giữa Học kì 1 Toán 12',
    groups: [
      {
        groupName: 'ÔN TẬP GIỮA HỌC KÌ I',
        items: Array.from({ length: 12 }, (_, i) => `ĐỀ THI GIỮA HỌC KÌ 1 - ĐỀ SỐ ${i + 1}`),
      },
    ],
  },
  {
    name: 'CHƯƠNG III. MẪU SỐ LIỆU GHÉP NHÓM',
    description: 'Khoảng tứ phân vị, Khoảng biến thiên, Phương sai, Độ lệch chuẩn và Ứng dụng thực tế',
    groups: [
      {
        groupName: '[BÀI 1] KHOẢNG TỨ PHÂN VỊ, KHOẢNG BIẾN THIÊN',
        items: ['KHOẢNG TỨ PHÂN VỊ - KHOẢNG BIẾN THIÊN'],
      },
      {
        groupName: '[BÀI 2] PHƯƠNG SAI VÀ ĐỘ LỆCH CHUẨN',
        items: ['TÍNH SỐ TRUNG BÌNH, PHƯƠNG SAI VÀ ĐỘ LỆCH CHUẨN'],
      },
      {
        groupName: '[BÀI 3] ÔN TẬP THỐNG KÊ L12 - ỨNG DỤNG THỰC TẾ',
        items: ['ÔN TẬP THỐNG KÊ L12 - ỨNG DỤNG THỰC TẾ'],
      },
    ],
  },
  {
    name: 'ÔN TẬP CUỐI HỌC KÌ I',
    description: 'Hệ thống 24 Đề thi Ôn tập Cuối Học kì 1 Toán 12',
    groups: [
      {
        groupName: 'ÔN TẬP CUỐI HỌC KÌ I',
        items: Array.from({ length: 24 }, (_, i) => `ĐỀ THI CUỐI HỌC KÌ 1 - ĐỀ SỐ ${i + 1}`),
      },
    ],
  },
  {
    name: 'CHƯƠNG IV. NGUYÊN HÀM. TÍCH PHÂN',
    description: 'Nguyên hàm, Tích phân và Ứng dụng Tích phân tính diện tích, thể tích, bài toán chuyển động',
    groups: [
      {
        groupName: '[BÀI 1] NGUYÊN HÀM',
        items: [
          '[TIẾT 1]: NGUYÊN HÀM CƠ BẢN',
          '[TIẾT 2]: NGUYÊN HÀM HÀM HỢP',
          '[TIẾT 3]: NGUYÊN HÀM HỮU TỈ',
          '[TIẾT 4]: NGUYÊN HÀM LƯỢNG GIÁC',
          'HƯỚNG DẪN BẤM MÁY TÍNH NGUYÊN HÀM',
          'LUYỆN TẬP THÊM NGUYÊN HÀM',
        ],
      },
      {
        groupName: '[BÀI 2] TÍCH PHÂN',
        items: ['TÍNH TÍCH PHÂN', 'HƯỚNG DẪN BẤM MÁY TÍNH TÍCH PHÂN', 'LUYỆN TẬP THÊM TÍCH PHÂN'],
      },
      {
        groupName: '[BÀI 3] ỨNG DỤNG TÍCH PHÂN',
        items: [
          '[TIẾT 1]: ỨNG DỤNG NGUYÊN HÀM GIẢI BÀI HÀM TỐC ĐỘ',
          '[TIẾT 2]: ỨNG DỤNG CƠ HỌC - BÀI TOÁN CHUYỂN ĐỘNG',
          'BÀI TOÁN CHUYỂN ĐỘNG - DẠNG BÀI ĐÚNG SAI',
          'LUYỆN TẬP THÊM: BÀI TOÁN CHUYỂN ĐỘNG & BÀI HÀM TỐC ĐỘ - DẠNG BÀI ĐÚNG SAI',
          '[TIẾT 3]: ỨNG DỤNG TÍCH PHÂN TÍNH DIỆN TÍCH (KHÔNG CÓ HÌNH VẼ)',
          '[TIẾT 4]: ỨNG DỤNG TÍCH PHÂN TÍNH DIỆN TÍCH (CÓ HÌNH VẼ ĐỒ THỊ)',
          '[TIẾT 5]: BÀI TOÁN THỰC TẾ TÍNH DIỆN TÍCH',
          '[TIẾT 6]: TÍNH THỂ TÍCH KHỐI TRÒN XOAY (KHÔNG CÓ HÌNH VẼ)',
          '[TIẾT 7]: TÍNH THỂ TÍCH KHỐI TRÒN XOAY (CÓ HÌNH VẼ ĐỒ THỊ)',
          'LUYỆN TẬP THÊM: ỨNG DỤNG HÌNH HỌC CỦA TÍCH PHÂN - DẠNG BÀI ĐÚNG SAI',
          '[TIẾT 8]: TÍNH THỂ TÍCH KHỐI TRÒN XOAY QUANH TRỤC TUNG',
          'LUYỆN TẬP THÊM: TỔNG ÔN TẬP NGUYÊN HÀM - TÍCH PHÂN',
          '[TIẾT 9] TÍNH THỂ TÍCH THIẾT DIỆN VUÔNG GÓC VỚI TRỤC HOÀNH',
        ],
      },
    ],
  },
  {
    name: 'CHƯƠNG V. PHƯƠNG TRÌNH MẶT PHẲNG, ĐƯỜNG THẲNG, MẶT CẦU TRONG KHÔNG GIAN',
    description: 'Phương trình mặt phẳng, Phương trình đường thẳng, Phương trình mặt cầu, Điểm và Hệ trục Oxyz',
    groups: [
      {
        groupName: '[BÀI 1] PHƯƠNG TRÌNH MẶT PHẲNG',
        items: [
          '[TIẾT 1]: XÁC ĐỊNH CÁC YẾU TỐ, TÍNH GÓC & TÌM VỊ TRÍ TƯƠNG ĐỐI',
          '[TIẾT 2]: LẬP PHƯƠNG TRÌNH KHI BIẾT VECTƠ PHÁP TUYẾN & ĐIỂM',
          '[TIẾT 3]: LẬP PHƯƠNG TRÌNH CÓ YẾU TỐ KHOẢNG CÁCH',
          'LUYỆN TẬP THÊM PHƯƠNG TRÌNH MẶT PHẲNG',
          '[TIẾT 4] CÁC BÀI TOÁN ỨNG DỤNG THỰC TẾ MẶT PHẲNG',
        ],
      },
      {
        groupName: '[BÀI 2] PHƯƠNG TRÌNH ĐƯỜNG THẲNG',
        items: [
          '[TIẾT 1]: XÁC ĐỊNH CÁC YẾU TỐ, TÌM VỊ TRÍ TƯƠNG ĐỐI, TÍNH KHOẢNG CÁCH',
          '[TIẾT 2]: LẬP PHƯƠNG TRÌNH KHI BIẾT VECTƠ CHỈ PHƯƠNG & ĐIỂM',
          '[TIẾT 3]: LẬP PHƯƠNG TRÌNH CÓ YẾU TỐ GIAO ĐIỂM',
          'LUYỆN TẬP THÊM PHƯƠNG TRÌNH ĐƯỜNG THẲNG',
          '[TIẾT 4]: TÌM ĐIỂM THUỘC ĐƯỜNG THẲNG',
          '[TIẾT 5]: BÀI TOÁN THỰC TẾ CHUYỂN ĐỘNG THẲNG – DẠNG BÀI ĐÚNG SAI',
        ],
      },
      {
        groupName: '[BÀI 3] PHƯƠNG TRÌNH MẶT CẦU',
        items: [
          '[TIẾT 1]: XÁC ĐỊNH CÁC YẾU TỐ, LẬP PHƯƠNG TRÌNH MẶT CẦU',
          '[TIẾT 2]: BÀI TOÁN VỊ TRÍ TƯƠNG ĐỐI TRONG MẶT CẦU',
          '[TIẾT 3]: ÔN TẬP PHƯƠNG TRÌNH MẶT CẦU - DẠNG BÀI ĐÚNG SAI',
          '[TIẾT 4]: ỨNG DỤNG THỰC TẾ MẶT CẦU',
          '[TIẾT 5]: BÀI TOÁN THỰC TẾ MẶT CẦU - DẠNG BÀI ĐÚNG SAI',
        ],
      },
      {
        groupName: '[BÀI 4] ĐIỂM TRONG KHÔNG GIAN',
        items: [
          '[TIẾT 1]: TÌM HÌNH CHIẾU & ĐIỂM ĐỐI XỨNG',
          '[TIẾT 2]: BÀI TOÁN MINMAX LIÊN QUAN ĐẾN HÌNH CHIẾU CỦA ĐIỂM',
          '[TIẾT 3]: ĐIỂM & ĐƯỜNG ĐẶC BIỆT TRONG TAM GIÁC',
        ],
      },
      {
        groupName: '[BÀI 5] BÀI TOÁN GẮN HỆ TRỤC OXYZ',
        items: [
          'PHẦN 1: BÀI TOÁN TÍNH GÓC',
          'PHẦN 2: BÀI TOÁN TÍNH KHOẢNG CÁCH',
          'PHẦN 3: GẮN HỆ TRỤC VÀO HÌNH LĂNG TRỤ XIÊN, HÌNH HỘP',
        ],
      },
    ],
  },
  {
    name: 'ÔN TẬP GIỮA HỌC KÌ II',
    description: 'Hệ thống 14 Đề thi Ôn tập Giữa Học kì 2 Toán 12',
    groups: [
      {
        groupName: 'ÔN TẬP GIỮA HỌC KÌ II',
        items: Array.from({ length: 14 }, (_, i) => `ĐỀ SỐ ${i + 1}`),
      },
    ],
  },
  {
    name: 'CHƯƠNG VI. XÁC SUẤT CÓ ĐIỀU KIỆN',
    description: 'Xác suất có điều kiện, Công thức xác suất toàn phần, Công thức Bayes và Sơ đồ hình cây',
    groups: [
      {
        groupName: '[BÀI MỞ ĐẦU]',
        items: ['ÔN TẬP XÁC SUẤT LỚP 11'],
      },
      {
        groupName: '[BÀI 1] XÁC SUẤT CÓ ĐIỀU KIỆN',
        items: [
          '[TIẾT 1]: CÔNG THỨC TÍNH XÁC SUẤT CÓ ĐIỀU KIỆN',
          '[TIẾT 2]: TÍNH XÁC SUẤT KHI BIẾT TRƯỚC XÁC SUẤT THÀNH PHẦN',
          '[TIẾT 3]: TÍNH XÁC SUẤT CÓ ĐIỀU KIỆN THEO CÔNG THỨC CỔ ĐIỂN',
          '[TIẾT 4]: TÍNH XÁC SUẤT CÓ ĐIỀU KIỆN - BÀI TOÁN ĐẾM HAI LẦN LIÊN TIẾP',
          '[TIẾT 5]: TÍNH XÁC SUẤT CÓ ĐIỀU KIỆN - BÀI TOÁN CHUYỂN BI HAI HỘP',
        ],
      },
      {
        groupName: '[BÀI 2] CÔNG THỨC XÁC SUẤT TOÀN PHẦN. CÔNG THỨC BAYES',
        items: ['[TIẾT 1]: CÔNG THỨC XÁC SUẤT TOÀN PHẦN', '[TIẾT 2]: CÔNG THỨC BAYES'],
      },
      {
        groupName: '[BÀI 3] SƠ ĐỒ HÌNH CÂY',
        items: ['LUYỆN TẬP SƠ ĐỒ HÌNH CÂY (PHẦN 1)', 'LUYỆN TẬP SƠ ĐỒ HÌNH CÂY (PHẦN 2)'],
      },
      {
        groupName: '[BÀI 4] LUYỆN TẬP THÊM',
        items: [
          'LUYỆN TẬP XÁC SUẤT CÓ ĐIỀU KIỆN (BUỔI 1)',
          'LUYỆN TẬP XÁC SUẤT CÓ ĐIỀU KIỆN (BUỔI 2)',
        ],
      },
    ],
  },
  {
    name: 'ÔN TẬP CUỐI HỌC KÌ II',
    description: 'Hệ thống 6 Đề thi Ôn tập Cuối Học kì 2 Toán 12',
    groups: [
      {
        groupName: 'ÔN TẬP CUỐI HỌC KÌ II',
        items: Array.from({ length: 6 }, (_, i) => `ĐỀ THI CUỐI HỌC KÌ 2 - ĐỀ SỐ ${i + 1}`),
      },
    ],
  },
  {
    name: 'MỘT SỐ CHUYÊN ĐỀ ĐÁNG CHÚ Ý TRONG ĐỀ THI THPTQG',
    description: 'Cấp số cộng, Cấp số nhân, Phương trình lượng giác, Đường đi tối ưu, Quy hoạch tuyến tính & Lãi suất',
    groups: [
      {
        groupName: '[BÀI 1] CẤP SỐ CỘNG',
        items: ['CẤP SỐ CỘNG'],
      },
      {
        groupName: '[BÀI 2] CẤP SỐ NHÂN',
        items: ['CẤP SỐ NHÂN'],
      },
      {
        groupName: '[BÀI 3] PHƯƠNG TRÌNH LƯỢNG GIÁC CƠ BẢN',
        items: ['PHƯƠNG TRÌNH LƯỢNG GIÁC CƠ BẢN'],
      },
      {
        groupName: '[BÀI 4] BÀI TOÁN TÌM ĐƯỜNG ĐI TỐI ƯU',
        items: ['BÀI TOÁN TÌM ĐƯỜNG ĐI TỐI ƯU'],
      },
      {
        groupName: '[BÀI 5] BÀI TOÁN QUY HOẠCH TUYẾN TÍNH',
        items: ['BÀI TOÁN QUY HOẠCH TUYẾN TÍNH'],
      },
      {
        groupName: '[BÀI 6] CHUYÊN ĐỀ TIỀN TỆ & LÃI SUẤT',
        items: [
          'PHẦN 1: BÀI TOÁN LÃI KÉP - GỬI TIỀN MỘT LẦN',
          'PHẦN 2: BÀI TOÁN LÃI KÉP - GỬI TIỀN ĐỀU ĐẶN & VAY TIỀN-TRẢ NỢ',
        ],
      },
    ],
  },
];

/**
 * Khởi tạo dữ liệu nền tảng chuẩn:
 * - Tài khoản Admin mặc định
 * - Cấu trúc 12 Chương/Chuyên đề Toán 12
 * - Cấu trúc 13 Chương/Chuyên đề Toán 11
 * - Kho mã VIP khôi phục tài khoản
 */
export function ensureSeedData() {
  const db = getDb();
  ensureStorageDirs();

  // 1. Đảm bảo có tài khoản Giáo viên Quản trị (Admin)
  const adminExisting = db.prepare('SELECT id FROM users WHERE role_id = 1 LIMIT 1').get();
  if (!adminExisting) {
    const adminHash = hashPassword(process.env.ADMIN_INITIAL_PASSWORD || 'admin123');
    db.prepare(`
      INSERT INTO users (username, password_hash, full_name, nickname, class_name, role_id, status)
      VALUES ('admin', ?, 'Giáo viên Quản trị', 'Giáo viên', 'GV-THPT', 1, 'ACTIVE')
    `).run(adminHash);
  }

  // 2. Đảm bảo cây chương trình Toán 12 chuẩn 12 Chương / Chuyên đề đã được nạp
  const s1 = db.prepare('SELECT id FROM subjects WHERE id = 1').get();
  const chCount12 = db.prepare('SELECT COUNT(*) as c FROM chapters WHERE subject_id = 1').get()?.c || 0;
  if (!s1 || chCount12 < 12) {
    rebuildToan12Curriculum();
  }

  // 3. Đảm bảo cây chương trình Toán 11 chuẩn 13 Chương / Chuyên đề đã được nạp
  ensureToan11Curriculum();

  // 4. Đảm bảo Chương 6 (Ôn tập cuối HK1 Toán 12) luôn đủ 24 đề & tự động gắn lại đề thi mồ côi
  ensureHk1AndRelinkOrphans();

  // 5. Đảm bảo kho 20 mã VIP khôi phục mật khẩu cho học sinh đã được khởi tạo
  ensureVipCodes(DEFAULT_VIP_CODE_COUNT);
}

/**
 * Nạp lại toàn bộ 12 Chương/Chuyên đề và các Phần/Tiết học của Toán 12 (subject_id = 1)
 */
export function rebuildToan12Curriculum() {
  const db = getDb();

  db.exec('PRAGMA foreign_keys = OFF;');
  try {
    const s1 = db.prepare('SELECT id FROM subjects WHERE id = 1').get();
    if (!s1) {
      db.prepare(`
        INSERT INTO subjects (id, name, grade, description, order_index)
        VALUES (1, 'Toán học 12', 12, 'Chương trình Toán lớp 12 THPT & Luyện thi Tốt nghiệp THPT Quốc gia - ĐGNL', 1)
      `).run();
    }

    const oldChapters = db.prepare('SELECT id FROM chapters WHERE subject_id = 1').all();
    const oldIds = oldChapters.map((c) => c.id);
    if (oldIds.length > 0) {
      db.prepare(`DELETE FROM lessons WHERE chapter_id IN (${oldIds.map(() => '?').join(',')})`).run(...oldIds);
      db.prepare('DELETE FROM chapters WHERE subject_id = 1').run();
    }

    const insertChapter = db.prepare(`
      INSERT INTO chapters (id, subject_id, name, description, order_index)
      VALUES (?, 1, ?, ?, ?)
    `);

    const insertLesson = db.prepare(`
      INSERT INTO lessons (id, chapter_id, name, description, order_index)
      VALUES (?, ?, ?, ?, ?)
    `);

    let lessonIdCounter = 1;
    let vectorDotProductChapterId = 3;
    let vectorDotProductLessonId = null;

    TOAN_12_CURRICULUM_DATA.forEach((ch, chIdx) => {
      const chapterId = chIdx + 1;
      insertChapter.run(chapterId, ch.name, ch.description, chapterId);

      let orderInChapter = 1;
      for (const grp of ch.groups) {
        for (const itemTitle of grp.items) {
          const currentLessonId = lessonIdCounter++;
          insertLesson.run(
            currentLessonId,
            chapterId,
            itemTitle,
            grp.groupName,
            orderInChapter++
          );

          if (itemTitle === 'GÓC GIỮA 2 VECTƠ - TÍCH VÔ HƯỚNG 2 VECTƠ') {
            vectorDotProductChapterId = chapterId;
            vectorDotProductLessonId = currentLessonId;
          }
        }
      }
    });

    // Gắn đề BTVN Tích vô hướng của 2 vectơ (id = 5) vào đúng bài "[BÀI 2] GÓC GIỮA 2 VECTƠ - TÍCH VÔ HƯỚNG 2 VECTƠ"
    if (vectorDotProductLessonId) {
      db.prepare('UPDATE exams SET subject_id = 1, chapter_id = ?, lesson_id = ? WHERE id = 5').run(
        vectorDotProductChapterId,
        vectorDotProductLessonId
      );
      db.prepare('UPDATE pdf_documents SET subject_id = 1, chapter_id = ?, lesson_id = ? WHERE id = 5').run(
        vectorDotProductChapterId,
        vectorDotProductLessonId
      );
    }

    // Gắn đề BTVN Tính đơn điệu hàm số Buổi 1 (id = 9), Tài liệu Buổi 2 (id = 10), BTVN Buổi 2 (id = 11) và BTVN Đúng/Sai (id = 12) vào Chương I
    db.prepare('UPDATE exams SET subject_id = 1, chapter_id = 1, lesson_id = 2 WHERE id = 9').run();
    db.prepare('UPDATE pdf_documents SET subject_id = 1, chapter_id = 1, lesson_id = 2 WHERE id = 9').run();
    db.prepare('UPDATE exams SET subject_id = 1, chapter_id = 1, lesson_id = 3 WHERE id = 10').run();
    db.prepare('UPDATE pdf_documents SET subject_id = 1, chapter_id = 1, lesson_id = 3 WHERE id = 10').run();
    db.prepare('UPDATE exams SET subject_id = 1, chapter_id = 1, lesson_id = 3 WHERE id = 11').run();
    db.prepare('UPDATE pdf_documents SET subject_id = 1, chapter_id = 1, lesson_id = 3 WHERE id = 11').run();
    db.prepare('UPDATE exams SET subject_id = 1, chapter_id = 1, lesson_id = 4 WHERE id = 12').run();
    db.prepare('UPDATE pdf_documents SET subject_id = 1, chapter_id = 1, lesson_id = 4 WHERE id = 12').run();
  } finally {
    db.exec('PRAGMA foreign_keys = ON;');
  }
}

/**
 * Nạp toàn bộ 13 Chương/Chuyên đề và các Nhóm bài học Toán 11 (subject_id = 2)
 */
export function ensureToan11Curriculum() {
  const db = getDb();

  // 1. Đảm bảo môn học Toán 11 tồn tại
  let toan11 = db.prepare('SELECT id FROM subjects WHERE id = 2').get();
  if (!toan11) {
    db.prepare(`
      INSERT INTO subjects (id, name, grade, description, order_index)
      VALUES (2, 'Toán học 11', 11, 'Chương trình Toán lớp 11 THPT & Hệ thống Ôn tập Giữa kì - Cuối kì - Luyện thi sớm 12', 2)
    `).run();
  }

  // 2. Kiểm tra số lượng chương của Toán 11
  const chCount = db.prepare('SELECT COUNT(*) as c FROM chapters WHERE subject_id = 2').get().c;
  if (chCount < 13) {
    db.exec('PRAGMA foreign_keys = OFF;');
    try {
      const oldChapters = db.prepare('SELECT id FROM chapters WHERE subject_id = 2').all();
      const oldIds = oldChapters.map((c) => c.id);
      if (oldIds.length > 0) {
        db.prepare(`DELETE FROM lessons WHERE chapter_id IN (${oldIds.map(() => '?').join(',')})`).run(...oldIds);
        db.prepare('DELETE FROM chapters WHERE subject_id = 2').run();
      }

      const insertChapter = db.prepare(`
        INSERT INTO chapters (id, subject_id, name, description, order_index)
        VALUES (?, 2, ?, ?, ?)
      `);

      const insertLesson = db.prepare(`
        INSERT INTO lessons (id, chapter_id, name, description, order_index)
        VALUES (?, ?, ?, ?, ?)
      `);

      let lessonIdCounter = 1001; // ID bài học Toán 11 bắt đầu từ 1001 để không xung đột với Toán 12

      TOAN_11_CURRICULUM_DATA.forEach((ch, chIdx) => {
        const chapterId = 101 + chIdx; // ID chương Toán 11 từ 101 đến 113
        insertChapter.run(chapterId, ch.name, ch.description, chIdx + 1);

        let orderInChapter = 1;
        for (const grp of ch.groups) {
          for (const itemTitle of grp.items) {
            const currentLessonId = lessonIdCounter++;
            insertLesson.run(
              currentLessonId,
              chapterId,
              itemTitle,
              grp.groupName,
              orderInChapter++
            );
          }
        }
      });
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }
}

/**
 * Đảm bảo Chương 6 (ÔN TẬP CUỐI HỌC KÌ I - Toán 12) luôn có đủ 24 đề (ĐỀ SỐ 1 -> ĐỀ SỐ 24)
 * đồng thời tự động gắn lại các bộ đề bị mồ côi (lesson_id IS NULL) về đúng ô bài học.
 */
export function ensureHk1AndRelinkOrphans() {
  const db = getDb();
  const ch6 = db.prepare('SELECT * FROM chapters WHERE id = 6').get();
  if (!ch6) return { restoredLessons: 0, relinkedExams: 0 };

  db.prepare(
    "UPDATE chapters SET description = 'Hệ thống 24 Đề thi Ôn tập Cuối Học kì 1 Toán 12', is_deleted = 0 WHERE id = 6"
  ).run();

  let restoredLessons = 0;
  for (let i = 1; i <= 24; i++) {
    const targetName = `ĐỀ THI CUỐI HỌC KÌ 1 - ĐỀ SỐ ${i}`;
    const existing = db
      .prepare('SELECT id, is_deleted, order_index FROM lessons WHERE chapter_id = 6 AND UPPER(TRIM(name)) = UPPER(?)')
      .get(targetName);

    if (existing) {
      if (existing.is_deleted || existing.order_index !== i) {
        db.prepare('UPDATE lessons SET is_deleted = 0, order_index = ?, description = ? WHERE id = ?').run(
          i,
          'ÔN TẬP CUỐI HỌC KÌ I',
          existing.id
        );
        if (existing.is_deleted) restoredLessons++;
      }
    } else {
      // Ưu tiên khôi phục đúng ID gốc (85..103 cho Đề 1..19), và 2001..2005 cho Đề 20..24 để không trùng Chương 7
      const preferredId = i <= 19 ? 84 + i : 2000 + (i - 19);
      const idOccupied = db.prepare('SELECT id FROM lessons WHERE id = ?').get(preferredId);
      if (!idOccupied) {
        db.prepare(
          'INSERT INTO lessons (id, chapter_id, name, description, order_index, is_deleted) VALUES (?, 6, ?, ?, ?, 0)'
        ).run(preferredId, targetName, 'ÔN TẬP CUỐI HỌC KÌ I', i);
      } else {
        db.prepare(
          'INSERT INTO lessons (chapter_id, name, description, order_index, is_deleted) VALUES (6, ?, ?, ?, 0)'
        ).run(targetName, 'ÔN TẬP CUỐI HỌC KÌ I', i);
      }
      restoredLessons++;
    }
  }

  // Tự động gắn lại các đề thi (và pdf_documents) bị mồ côi lesson_id IS NULL về đúng bài học theo tên đề
  const relinkedExams = relinkOrphanExams(db);
  return { restoredLessons, relinkedExams };
}

/**
 * Tự động tìm và gắn lại các đề thi bị mất liên kết lesson_id (do lỡ tay xóa dòng bài học)
 */
export function relinkOrphanExams(dbObj = null) {
  const db = dbObj || getDb();
  const orphanExams = db
    .prepare(
      `SELECT e.id, e.title, e.chapter_id, e.pdf_document_id
       FROM exams e
       LEFT JOIN lessons l ON e.lesson_id = l.id
       WHERE e.status != 'TRASHED'
         AND (e.lesson_id IS NULL OR l.id IS NULL OR COALESCE(l.is_deleted, 0) = 1)`
    )
    .all();

  if (orphanExams.length === 0) return 0;

  const allLessons = db
    .prepare('SELECT id, chapter_id, name FROM lessons WHERE COALESCE(is_deleted, 0) = 0')
    .all();

  let count = 0;
  for (const ex of orphanExams) {
    const titleUpper = String(ex.title || '').toUpperCase();
    // Ưu tiên khớp chính xác số đề trong Chương 6 (ĐỀ SỐ X)
    let matched = null;
    const deNumMatch = titleUpper.match(/ĐỀ\s*(?:THI\s*CUỐI\s*HỌC\s*KÌ\s*1\s*-\s*)?ĐỀ\s*SỐ\s*(\d+)/);
    if (deNumMatch && Number(ex.chapter_id) === 6) {
      const target = `ĐỀ THI CUỐI HỌC KÌ 1 - ĐỀ SỐ ${Number(deNumMatch[1])}`;
      matched = allLessons.find((l) => l.chapter_id === 6 && l.name.toUpperCase() === target);
    }
    if (!matched) {
      // Khớp tên bài học trong cùng chương
      const candidates = allLessons
        .filter((l) => !ex.chapter_id || Number(l.chapter_id) === Number(ex.chapter_id))
        .sort((a, b) => b.name.length - a.name.length);
      matched = candidates.find((l) => titleUpper.includes(l.name.toUpperCase()));
    }

    if (matched) {
      db.prepare('UPDATE exams SET chapter_id = ?, lesson_id = ? WHERE id = ?').run(
        matched.chapter_id,
        matched.id,
        ex.id
      );
      if (ex.pdf_document_id) {
        db.prepare('UPDATE pdf_documents SET chapter_id = ?, lesson_id = ? WHERE id = ?').run(
          matched.chapter_id,
          matched.id,
          ex.pdf_document_id
        );
      }
      count++;
    }
  }
  return count;
}

/**
 * Khôi phục mọi Chương & Bài học mặc định bị xóa nhầm (không đụng chạm hay xóa dữ liệu đã có)
 */
export function restoreAllMissingCurriculumItems() {
  const db = getDb();
  let restoredCount = 0;

  // 1. Bỏ cờ soft-delete cho toàn bộ chương & bài học đang bị ẩn
  const rCh = db.prepare('UPDATE chapters SET is_deleted = 0 WHERE COALESCE(is_deleted, 0) = 1').run();
  const rLes = db.prepare('UPDATE lessons SET is_deleted = 0 WHERE COALESCE(is_deleted, 0) = 1').run();
  restoredCount += Number(rCh.changes || 0) + Number(rLes.changes || 0);

  // 2. Đảm bảo đủ 24 đề Chương 6 & gắn lại đề mồ côi
  const hk1 = ensureHk1AndRelinkOrphans();
  restoredCount += hk1.restoredLessons;

  // 3. Kiểm tra tất cả các chương còn lại của Toán 12 và Toán 11, chèn lại bài học nào từng bị xóa cứng
  const restoreDataset = (dataset, chapterIdOffset) => {
    dataset.forEach((ch, chIdx) => {
      const chapterId = chapterIdOffset + chIdx + 1;
      const chRow = db.prepare('SELECT id FROM chapters WHERE id = ?').get(chapterId);
      if (!chRow) return;
      let orderInChapter = 1;
      for (const grp of ch.groups) {
        for (const itemTitle of grp.items) {
          const exists = db
            .prepare('SELECT id FROM lessons WHERE chapter_id = ? AND UPPER(TRIM(name)) = UPPER(?)')
            .get(chapterId, itemTitle);
          if (!exists) {
            db.prepare(
              'INSERT INTO lessons (chapter_id, name, description, order_index, is_deleted) VALUES (?, ?, ?, ?, 0)'
            ).run(chapterId, itemTitle, grp.groupName, orderInChapter);
            restoredCount++;
          }
          orderInChapter++;
        }
      }
    });
  };

  restoreDataset(TOAN_12_CURRICULUM_DATA, 0);
  restoreDataset(TOAN_11_CURRICULUM_DATA, 100);

  const relinkedExams = relinkOrphanExams(db);
  return { restoredCount, relinkedExams: hk1.relinkedExams + relinkedExams };
}
