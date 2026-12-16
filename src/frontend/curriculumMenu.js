/**
 * Giao diện "Thực đơn Chương & Bài học" phong cách Highlands Coffee Order (order.highlandscoffee.com.vn)
 * Dùng chung cho: Học sinh (#/student/chapters), Giáo viên (#/admin/curriculum) và Khách xem thử (#/menu).
 *
 * Lưu ý quan trọng:
 * - TUYỆT ĐỐI chỉ hiển thị duy nhất 1 khối lớp (Toán 12 hoặc Toán 11) tại một thời điểm, không trộn lẫn.
 * - Tất cả hình ly/phương thức toán đều là SVG nguyên bản 100%, không sao chép logo/ảnh bản quyền.
 */

const TRAY_STORAGE_KEY = 'spacex_study_tray_v1';

/**
 * 1. Đọc / ghi "Khay ôn tập hôm nay" (tương tự giỏ chọn món trên trang order)
 */
export function loadStudyTray() {
  try {
    const raw = localStorage.getItem(TRAY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStudyTray(items) {
  try {
    localStorage.setItem(TRAY_STORAGE_KEY, JSON.stringify((items || []).slice(0, 30)));
  } catch {
    // ignore storage quota errors
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsStr(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' ');
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

/**
 * 2. Bảng "Dòng vị đồ uống" ánh xạ thông minh cho từng chương Toán 11 & 12
 */
export const CHAPTER_FLAVORS = {
  hk_final: {
    key: 'hk_final',
    series: 'Signature Hot',
    drinkTag: 'Phin Đặc Biệt',
    cup: 'signature',
    glyph: '★',
    primary: '#b22830',
    deep: '#6e141a',
    accent: '#f1bc7a',
    softBg: '#fdf1ee',
    softBg2: '#f6dfd8',
    border: '#e7c1b8',
    textDark: '#6e141a',
    bannerText: '#ffffff',
    bannerSub: '#fbe4db',
  },
  hk_mid: {
    key: 'hk_mid',
    series: 'Combo Ôn Thi',
    drinkTag: 'Combo Giữa Kì',
    cup: 'signature',
    glyph: '✦',
    primary: '#992638',
    deep: '#5b131f',
    accent: '#f6d29f',
    softBg: '#fcf0f2',
    softBg2: '#f4dce0',
    border: '#e4bfc6',
    textDark: '#5b131f',
    bannerText: '#ffffff',
    bannerSub: '#f8dfe4',
  },
  derivative: {
    key: 'derivative',
    series: 'Cà Phê Phin',
    drinkTag: 'Đậm Đà Cốt Lõi',
    cup: 'phin',
    glyph: "f'",
    primary: '#53382c',
    deep: '#2c1b13',
    accent: '#f1bc7a',
    softBg: '#f6efe8',
    softBg2: '#eadccc',
    border: '#d9c5b0',
    textDark: '#382218',
    bannerText: '#f6d9b3',
    bannerSub: '#efe2d4',
  },
  dgnl: {
    key: 'dgnl',
    series: 'PhinĐI Đậm Vị',
    drinkTag: 'PhinĐI Nâng Cao',
    cup: 'phindi',
    glyph: '9+',
    primary: '#6b4226',
    deep: '#3a200f',
    accent: '#f4c78a',
    softBg: '#f8f0e6',
    softBg2: '#eddcc7',
    border: '#dcc3a5',
    textDark: '#4a2a14',
    bannerText: '#f8dfb9',
    bannerSub: '#f1e4d4',
  },
  vector: {
    key: 'vector',
    series: 'Freeze Trà Xanh',
    drinkTag: 'Mát Lạnh 3D',
    cup: 'freeze',
    glyph: '↗',
    primary: '#0d623c',
    deep: '#073c24',
    accent: '#b9e4c9',
    softBg: '#eaf4ee',
    softBg2: '#d5e9dd',
    border: '#b5d6c3',
    textDark: '#09452a',
    bannerText: '#ffffff',
    bannerSub: '#d9f0e2',
  },
  oxyz: {
    key: 'oxyz',
    series: 'MatchaĐI 3D',
    drinkTag: 'Không Gian Oxyz',
    cup: 'freeze',
    glyph: 'xyz',
    primary: '#166552',
    deep: '#0c3e32',
    accent: '#c2eadf',
    softBg: '#eaf5f2',
    softBg2: '#d4eae4',
    border: '#b4d8ce',
    textDark: '#0e4739',
    bannerText: '#ffffff',
    bannerSub: '#d7f0e9',
  },
  integral: {
    key: 'integral',
    series: 'Trà Thạch Đào',
    drinkTag: 'Thanh Mát Tích Phân',
    cup: 'tea',
    glyph: '∫',
    primary: '#9e4f34',
    deep: '#612b19',
    accent: '#fbd8b4',
    softBg: '#fcf2ec',
    softBg2: '#f5e0d3',
    border: '#e5c4b0',
    textDark: '#6b311d',
    bannerText: '#fff3e5',
    bannerSub: '#fae4d4',
  },
  stats: {
    key: 'stats',
    series: 'Bánh Ngọt & Cacao',
    drinkTag: 'Mousse Dữ Liệu',
    cup: 'cake',
    glyph: 'σ',
    primary: '#8a5a24',
    deep: '#4f310f',
    accent: '#f7d69e',
    softBg: '#fbf4e8',
    softBg2: '#f3e5cc',
    border: '#e2cca4',
    textDark: '#593812',
    bannerText: '#fff4df',
    bannerSub: '#f6e7cc',
  },
  prob: {
    key: 'prob',
    series: 'Trà Sen Vàng',
    drinkTag: 'Sen Vàng Xác Suất',
    cup: 'tea',
    glyph: 'P',
    primary: '#b07228',
    deep: '#6b4110',
    accent: '#fde4b0',
    softBg: '#fdf6e7',
    softBg2: '#f7e9c9',
    border: '#e8d2a2',
    textDark: '#704512',
    bannerText: '#fff8e8',
    bannerSub: '#f9ebd0',
  },
  trig: {
    key: 'trig',
    series: 'Trà Thạch Vải',
    drinkTag: 'Sóng Lượng Giác',
    cup: 'tea',
    glyph: 'sin',
    primary: '#a33349',
    deep: '#601827',
    accent: '#f8c8d1',
    softBg: '#fdf0f3',
    softBg2: '#f6dce2',
    border: '#e7bfc8',
    textDark: '#681a2a',
    bannerText: '#ffffff',
    bannerSub: '#fae0e5',
  },
  sequence: {
    key: 'sequence',
    series: 'Bánh Mì Que',
    drinkTag: 'Giòn Rụm Dãy Số',
    cup: 'cake',
    glyph: 'uₙ',
    primary: '#7c4d2b',
    deep: '#472914',
    accent: '#f2cfa8',
    softBg: '#f9f2ea',
    softBg2: '#efe1d1',
    border: '#dcc4a9',
    textDark: '#4f2e17',
    bannerText: '#fff3e4',
    bannerSub: '#f4e4d3',
  },
  geometry: {
    key: 'geometry',
    series: 'Freeze Bạc Hà',
    drinkTag: 'Hình Khối 3D',
    cup: 'freeze',
    glyph: '△',
    primary: '#1f5b6b',
    deep: '#103640',
    accent: '#bee4ee',
    softBg: '#ebf5f8',
    softBg2: '#d6eaf0',
    border: '#b5d6e0',
    textDark: '#123e4a',
    bannerText: '#ffffff',
    bannerSub: '#d8eef4',
  },
  limit: {
    key: 'limit',
    series: 'Trà Xanh Đậu Đỏ',
    drinkTag: 'Giới Hạn Tinh Khiết',
    cup: 'tea',
    glyph: 'lim',
    primary: '#3f6336',
    deep: '#22391c',
    accent: '#cde6c5',
    softBg: '#eff5ed',
    softBg2: '#dcead8',
    border: '#bfd6b8',
    textDark: '#26401f',
    bannerText: '#ffffff',
    bannerSub: '#e0f0db',
  },
  explog: {
    key: 'explog',
    series: 'PhinĐI Hạnh Nhân',
    drinkTag: 'Mũ & Lôgarit',
    cup: 'phindi',
    glyph: 'log',
    primary: '#7d3b26',
    deep: '#471e11',
    accent: '#f4c7b4',
    softBg: '#fbf1ed',
    softBg2: '#f3dfd6',
    border: '#e2c1b3',
    textDark: '#4f2214',
    bannerText: '#fff2ec',
    bannerSub: '#f7e2d9',
  },
  thpt: {
    key: 'thpt',
    series: 'Espresso Tuyển Chọn',
    drinkTag: 'Tinh Hoa THPTQG',
    cup: 'phin',
    glyph: '∑',
    primary: '#4a2b36',
    deep: '#29151c',
    accent: '#f0c6d3',
    softBg: '#f8eff2',
    softBg2: '#eddbe1',
    border: '#dabcc6',
    textDark: '#361c25',
    bannerText: '#fceef2',
    bannerSub: '#f0dde3',
  },
};

const FALLBACK_KEYS = ['derivative', 'vector', 'integral', 'prob', 'geometry', 'explog'];

export function getChapterTheme(chapter, index = 0) {
  const n = normalizeText(chapter?.name || '');
  if (/cuoi hoc ki|cuoi ki|on tap hoc ki/.test(n) && !/giua/.test(n)) return CHAPTER_FLAVORS.hk_final;
  if (/giua hoc ki|giua ki/.test(n)) return CHAPTER_FLAVORS.hk_mid;
  if (/dgnl|danh gia nang luc/.test(n)) return CHAPTER_FLAVORS.dgnl;
  if (/thptqg|thpt quoc gia/.test(n)) return CHAPTER_FLAVORS.thpt;
  if (/nguyen ham|tich phan/.test(n)) return CHAPTER_FLAVORS.integral;
  if (/phuong trinh mat phang|mat cau|duong thang/.test(n)) return CHAPTER_FLAVORS.oxyz;
  if (/vecto|he toa do/.test(n)) return CHAPTER_FLAVORS.vector;
  if (/mau so lieu|thong ke/.test(n)) return CHAPTER_FLAVORS.stats;
  if (/xac suat/.test(n)) return CHAPTER_FLAVORS.prob;
  if (/luong giac/.test(n)) return CHAPTER_FLAVORS.trig;
  if (/day so|cap so/.test(n)) return CHAPTER_FLAVORS.sequence;
  if (/gioi han|lien tuc/.test(n)) return CHAPTER_FLAVORS.limit;
  if (/mu|logarit/.test(n)) return CHAPTER_FLAVORS.explog;
  if (/song song|vuong goc|hinh khong gian/.test(n)) return CHAPTER_FLAVORS.geometry;
  if (/dao ham/.test(n)) return CHAPTER_FLAVORS.derivative;
  return CHAPTER_FLAVORS[FALLBACK_KEYS[index % FALLBACK_KEYS.length]];
}

/**
 * Rút gọn tên chương dài (toàn chữ in hoa) thành nhãn thực đơn ngắn gọn, dễ quét
 */
export function getShortChapterLabel(chapter) {
  const raw = String(chapter?.name || '').trim();
  const n = normalizeText(raw);
  if (/cuoi hoc ki i\b|cuoi hoc ki 1\b|on tap hoc ki i\b/.test(n) && !/ii|2/.test(n)) return 'Ôn thi Cuối HK1';
  if (/cuoi hoc ki ii|cuoi hoc ki 2|on tap hoc ki ii|on tap hoc ki 2/.test(n)) return 'Ôn thi Cuối HK2';
  if (/giua hoc ki i\b|giua hoc ki 1\b/.test(n) && !/ii|2/.test(n)) return 'Ôn thi Giữa HK1';
  if (/giua hoc ki ii|giua hoc ki 2/.test(n)) return 'Ôn thi Giữa HK2';
  if (/dgnl/.test(n)) return 'Chuyên đề ĐGNL';
  if (/thptqg/.test(n)) return 'Chuyên đề THPTQG';
  if (/ung dung dao ham/.test(n)) return 'Ch.I · Đạo hàm';
  if (/vecto va he toa do/.test(n)) return 'Ch.II · Vectơ';
  if (/mau so lieu ghep nhom/.test(n) && /chuong iii/.test(n)) return 'Ch.III · Thống kê';
  if (/nguyen ham/.test(n)) return 'Ch.IV · Tích phân';
  if (/mat phang/.test(n)) return 'Ch.V · Oxyz';
  if (/xac suat co dieu kien/.test(n)) return 'Ch.VI · Xác suất';
  if (/luong giac/.test(n)) return 'Ch.I · Lượng giác';
  if (/day so/.test(n)) return 'Ch.II · Dãy số';
  if (/song song/.test(n)) return 'Ch.IV · Song song';
  if (/gioi han/.test(n)) return 'Ch.V · Giới hạn';
  if (/mu va ham so logarit/.test(n)) return 'Ch.VI · Mũ & Log';
  if (/vuong goc/.test(n)) return 'Ch.VII · Vuông góc';
  if (/chuong viii.*xac suat/.test(n)) return 'Ch.VIII · Xác suất';
  if (/chuong ix.*dao ham/.test(n)) return 'Ch.IX · Đạo hàm';
  return raw.length > 22 ? raw.slice(0, 21) + '…' : raw;
}

/**
 * Tách nhãn nhỏ ([TIẾT 1], ĐỀ SỐ 5, PHẦN 2...) và tiêu đề chính gọn gàng cho mỗi thẻ bài học
 */
function parseLessonDisplay(lesson, idx) {
  const raw = String(lesson?.name || '').trim();
  let code = `Mục ${String(idx + 1).padStart(2, '0')}`;
  let title = raw;

  const tietMatch = raw.match(/^\[?(TIẾT|TIET)\s*(\d+)\]?\s*[:\-–.]?\s*(.*)$/i);
  const deMatch = raw.match(/(ĐỀ SỐ|DE SO|ĐỀ|DE)\s*(\d+)/i);
  const phanMatch = raw.match(/^(PHẦN|PHAN)\s*(\d+)\s*[:\-–.]?\s*(.*)$/i);

  if (tietMatch) {
    code = `Tiết ${String(tietMatch[2]).padStart(2, '0')}`;
    title = tietMatch[3] || raw;
  } else if (phanMatch) {
    code = `Phần ${String(phanMatch[2]).padStart(2, '0')}`;
    title = phanMatch[3] || raw;
  } else if (deMatch && /đề|de/i.test(raw)) {
    code = `Đề ${String(deMatch[2]).padStart(2, '0')}`;
    title = raw;
  }

  return { code, title: title || raw, full: raw };
}

/**
 * Rút gọn nhãn nhóm [BÀI 1] TÍNH ĐƠN ĐIỆU...
 */
function formatGroupPill(groupName) {
  const g = String(groupName || '').trim();
  const m = g.match(/^\[?(BÀI\s*[\d&]+|BÀI MỞ ĐẦU)\]?\s*[:\-–.]?\s*(.*)$/i);
  if (m) {
    const rest = (m[2] || '').trim();
    const shortRest = rest.length > 22 ? rest.slice(0, 21) + '…' : rest;
    return shortRest ? `${m[1].toUpperCase()} · ${shortRest}` : m[1].toUpperCase();
  }
  return g.length > 28 ? g.slice(0, 27) + '…' : g;
}

/**
 * 3. Minh họa SVG nguyên bản hình ly đồ uống / bánh ngọt cách điệu kết hợp ký hiệu Toán học
 */
export function renderDrinkMathSvg(theme, size = 78, glyphOverride = '') {
  const glyph = escapeHtml(glyphOverride || theme.glyph || '∑');
  const gSize = glyph.length >= 3 ? 13 : glyph.length === 2 ? 16 : 19;
  const p = theme.primary;
  const d = theme.deep;
  const a = theme.accent;

  if (theme.cup === 'freeze') {
    // Ly Freeze nắp vòm kèm lớp kem & ký hiệu Toán
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="48" cy="85" rx="22" ry="4.5" fill="${d}" fill-opacity="0.16"/>
        <path d="M55 8L61 10L54 34L48 32L55 8Z" fill="#b22830"/>
        <path d="M26 36C26 22 36 14 48 14C60 14 70 22 70 36H26Z" fill="#ffffff" stroke="${d}" stroke-opacity="0.18" stroke-width="1.5"/>
        <path d="M31 36C33 26 40 21 48 21C56 21 63 26 65 36H31Z" fill="${a}" fill-opacity="0.55"/>
        <rect x="23" y="34" width="50" height="5" rx="2.5" fill="#ffffff" stroke="${p}" stroke-width="1.6"/>
        <path d="M27 39H69L63 79C62.5 81.8 60.1 84 57.2 84H38.8C35.9 84 33.5 81.8 33 79L27 39Z" fill="${p}"/>
        <path d="M30 58C38 54 54 63 66 57L63 79C62.5 81.8 60.1 84 57.2 84H38.8C35.9 84 33.5 81.8 33 79L30 58Z" fill="${d}" fill-opacity="0.45"/>
        <ellipse cx="48" cy="60" rx="14" ry="11" fill="#ffffff" fill-opacity="0.95"/>
        <text x="48" y="65" text-anchor="middle" font-family="'Be Vietnam Pro', Arial, sans-serif" font-weight="900" font-size="${gSize}" fill="${p}">${glyph}</text>
      </svg>
    `;
  }

  if (theme.cup === 'tea') {
    // Ly Trà trái cây cao thanh thoát có lát trang trí & ký hiệu Toán
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="48" cy="85" rx="20" ry="4.2" fill="${d}" fill-opacity="0.16"/>
        <rect x="53" y="10" width="5" height="22" rx="2.5" transform="rotate(11 53 10)" fill="${d}"/>
        <circle cx="62" cy="28" r="7.5" fill="${a}" stroke="${p}" stroke-width="1.5"/>
        <rect x="25" y="29" width="46" height="5.5" rx="2.75" fill="#ffffff" stroke="${p}" stroke-width="1.6"/>
        <path d="M28 34.5H68L62.5 79C62.1 81.8 59.7 84 56.8 84H39.2C36.3 84 33.9 81.8 33.5 79L28 34.5Z" fill="${p}"/>
        <path d="M30 46H66L62.5 79C62.1 81.8 59.7 84 56.8 84H39.2C36.3 84 33.9 81.8 33.5 79L30 46Z" fill="${d}" fill-opacity="0.28"/>
        <rect x="35" y="40" width="6" height="6" rx="1.5" transform="rotate(-12 35 40)" fill="#ffffff" fill-opacity="0.55"/>
        <rect x="52" y="39" width="6.5" height="6.5" rx="1.5" transform="rotate(14 52 39)" fill="#ffffff" fill-opacity="0.55"/>
        <circle cx="48" cy="61" r="12.5" fill="#ffffff" fill-opacity="0.96"/>
        <text x="48" y="66.5" text-anchor="middle" font-family="'Be Vietnam Pro', Arial, sans-serif" font-weight="900" font-size="${gSize}" fill="${p}">${glyph}</text>
      </svg>
    `;
  }

  if (theme.cup === 'phindi') {
    // Ly PhinĐI bầu tròn 2 tầng kem sữa hiện đại
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="48" cy="85" rx="21" ry="4.2" fill="${d}" fill-opacity="0.16"/>
        <rect x="51" y="10" width="5" height="20" rx="2.5" transform="rotate(8 51 10)" fill="${p}"/>
        <rect x="24" y="28" width="48" height="6" rx="3" fill="${d}"/>
        <path d="M27 34H69L66 70C65.2 78.2 58.3 84 50 84H46C37.7 84 30.8 78.2 30 70L27 34Z" fill="${a}"/>
        <path d="M27 34H69L67.6 51C60 55 52 46 44 51C36 56 30 50 28.4 51L27 34Z" fill="${p}"/>
        <path d="M29 63C39 59 54 67 66.8 61L66 70C65.2 78.2 58.3 84 50 84H46C37.7 84 30.8 78.2 30 70L29 63Z" fill="${d}" fill-opacity="0.88"/>
        <ellipse cx="48" cy="60" rx="14.5" ry="11.5" fill="#ffffff" stroke="${p}" stroke-width="1.4"/>
        <text x="48" y="65" text-anchor="middle" font-family="'Be Vietnam Pro', Arial, sans-serif" font-weight="900" font-size="${gSize}" fill="${d}">${glyph}</text>
      </svg>
    `;
  }

  if (theme.cup === 'cake') {
    // Đĩa bánh mousse / hộp điểm tâm nhiều lớp
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="48" cy="79" rx="30" ry="6" fill="${d}" fill-opacity="0.16"/>
        <ellipse cx="48" cy="76" rx="28" ry="5" fill="#ffffff" stroke="${p}" stroke-opacity="0.35" stroke-width="1.5"/>
        <rect x="24" y="40" width="48" height="33" rx="6" fill="${p}"/>
        <rect x="24" y="51" width="48" height="7" fill="${a}"/>
        <rect x="24" y="64" width="48" height="9" rx="3" fill="${d}"/>
        <path d="M24 44C24 38 30 34 36 34H60C66 34 72 38 72 44H24Z" fill="${a}"/>
        <circle cx="48" cy="29" r="5" fill="#b22830"/>
        <circle cx="48" cy="56" r="11.5" fill="#ffffff"/>
        <text x="48" y="61" text-anchor="middle" font-family="'Be Vietnam Pro', Arial, sans-serif" font-weight="900" font-size="${gSize}" fill="${d}">${glyph}</text>
      </svg>
    `;
  }

  if (theme.cup === 'signature') {
    // Ly Signature đỏ đô – vàng đồng đặc trưng (dành cho bộ Đề thi HK1 / HK2)
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="48" cy="85" rx="22" ry="4.5" fill="${d}" fill-opacity="0.2"/>
        <rect x="54" y="9" width="5" height="20" rx="2.5" transform="rotate(10 54 9)" fill="${a}"/>
        <path d="M22 28C22 25.8 23.8 24 26 24H70C72.2 24 74 25.8 74 28V31H22V28Z" fill="${d}"/>
        <rect x="20" y="30" width="56" height="5" rx="2.5" fill="#ffffff" stroke="${d}" stroke-width="1.4"/>
        <path d="M25 35H71L64.5 79C64.1 81.8 61.7 84 58.8 84H37.2C34.3 84 31.9 81.8 31.5 79L25 35Z" fill="${p}"/>
        <path d="M27.5 51H68.5L66.5 67H29.5L27.5 51Z" fill="${a}" fill-opacity="0.22"/>
        <ellipse cx="48" cy="59" rx="16.5" ry="12.5" fill="${d}" stroke="#ffffff" stroke-width="1.8"/>
        <ellipse cx="48" cy="59" rx="13.5" ry="9.5" stroke="${a}" stroke-width="0.9"/>
        <text x="48" y="64.5" text-anchor="middle" font-family="'Be Vietnam Pro', Arial, sans-serif" font-weight="900" font-size="${gSize}" fill="${a}">${glyph}</text>
      </svg>
    `;
  }

  // Mặc định: Ly Cà phê Phin truyền thống (2 lớp cà phê & sữa đặc)
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="48" cy="85" rx="20" ry="4.2" fill="${d}" fill-opacity="0.18"/>
      <rect x="33" y="16" width="30" height="4" rx="2" fill="${a}"/>
      <rect x="36" y="20" width="24" height="10" rx="1.5" fill="${d}" fill-opacity="0.85"/>
      <rect x="24" y="30" width="48" height="4" rx="2" fill="${a}"/>
      <path d="M28 34H68L63 79C62.6 81.8 60.2 84 57.3 84H38.7C35.8 84 33.4 81.8 33 79L28 34Z" fill="${p}"/>
      <path d="M31.5 66H64.5L63 79C62.6 81.8 60.2 84 57.3 84H38.7C35.8 84 33.4 81.8 33 79L31.5 66Z" fill="${a}"/>
      <circle cx="48" cy="52" r="12" fill="#ffffff" fill-opacity="0.95"/>
      <text x="48" y="57.5" text-anchor="middle" font-family="'Be Vietnam Pro', Arial, sans-serif" font-weight="900" font-size="${gSize}" fill="${d}">${glyph}</text>
    </svg>
  `;
}

function groupLessonsBySection(lessons = []) {
  const groups = [];
  const map = new Map();
  for (const les of lessons) {
    const gName = (les.description || 'DANH SÁCH BÀI HỌC').trim();
    if (!map.has(gName)) {
      const gObj = { groupName: gName, items: [] };
      map.set(gName, gObj);
      groups.push(gObj);
    }
    map.get(gName).items.push(les);
  }
  return groups;
}

/**
 * 4. Render 1 thẻ bài học kiểu thẻ đồ uống trên order.highlandscoffee.com.vn
 */
function renderLessonMenuCard({ mode, subject, chapter, lesson, index, theme, groupLabel, isInTray }) {
  const isAdmin = mode === 'admin';
  const isGuest = mode === 'guest';
  const sets = Number(lesson.totalSets || 0);
  const isReady = sets > 0;
  const parsed = parseLessonDisplay(lesson, index);
  const isHot = isReady && theme.key === 'hk_final';

  const openAction = isGuest
    ? `window.SpaceXApp.navigate('#/register')`
    : isAdmin
    ? `window.SpaceXApp.jumpToUploadForLesson(${chapter.id}, ${lesson.id}, ${subject.id})`
    : `window.SpaceXApp.navigate('#/student/exams?chapterId=${chapter.id}&lessonId=${lesson.id}')`;

  const cardGlyph = isHot ? parsed.code.replace(/\D+/g, '') || theme.glyph : theme.glyph;

  return `
    <div
      class="hl-menu-card group bg-white rounded-2xl border ${
        isReady ? 'border-[#dfd0bc]' : 'border-[#ebe2d6]'
      } hover:border-[#b22830]/65 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col"
    >
      <!-- Khung ảnh ly đồ uống + ký hiệu toán -->
      <div
        onclick="${openAction}"
        class="relative h-32 flex items-center justify-center cursor-pointer overflow-hidden px-3"
        style="background: radial-gradient(circle at 50% 62%, ${theme.softBg2} 0%, ${theme.softBg} 68%, #ffffff 100%);"
      >
        <!-- Nhãn mã tiết / đề góc trên trái -->
        <span
          class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border shadow-sm"
          style="background: ${isHot ? '#b22830' : '#ffffff'}; color: ${isHot ? '#ffffff' : theme.textDark}; border-color: ${isHot ? '#b22830' : theme.border};"
        >
          ${isHot ? `🔥 ${escapeHtml(parsed.code)}` : escapeHtml(parsed.code)}
        </span>

        <!-- Trạng thái có đề góc trên phải -->
        ${
          isReady
            ? `<span class="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold shadow-sm">
                 <span>●</span><span>Sẵn sàng</span>
               </span>`
            : `<span class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/80 text-[#8b7669] border border-[#e3d7c8] text-[10px] font-semibold">
                 ${isAdmin ? 'Trống' : 'Sắp mở'}
               </span>`
        }

        <div class="transform group-hover:scale-110 group-hover:-translate-y-0.5 transition duration-300 ${
          isReady ? '' : 'opacity-75'
        }">
          ${renderDrinkMathSvg(theme, 88, cardGlyph)}
        </div>
      </div>

      <!-- Nội dung thẻ -->
      <div class="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <div onclick="${openAction}" class="cursor-pointer min-w-0">
          <div class="text-[10px] font-extrabold uppercase tracking-wider truncate" style="color: ${theme.primary};">
            ${escapeHtml(groupLabel || theme.drinkTag)}
          </div>
          <h4
            title="${escapeHtml(parsed.full)}"
            class="mt-1 text-[13px] font-extrabold text-[#2d1e17] group-hover:text-[#b22830] leading-snug line-clamp-2 transition"
          >
            ${escapeHtml(parsed.title)}
          </h4>
        </div>

        <!-- Hàng dưới: "Giá" (số bộ đề) + nút "+" tròn chọn nhanh -->
        <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-[#f1e9de]">
          <div class="min-w-0">
            ${
              isReady
                ? `<div class="text-sm font-black text-[#b22830] leading-none">${sets} bộ đề</div>
                   <div class="text-[10px] font-semibold text-emerald-700 mt-1 truncate">${
                     isAdmin ? 'Đã có PDF · Bảo vệ' : 'Miễn phí · Làm ngay'
                   }</div>`
                : `<div class="text-xs font-extrabold text-[#857063] leading-none">${
                    isAdmin ? 'Chưa có PDF' : 'Chưa có đề'
                  }</div>
                   <div class="text-[10px] text-[#a08d80] mt-1 truncate">${
                     isAdmin ? 'Nhấn + để tải lên' : 'Đang cập nhật'
                   }</div>`
            }
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            ${
              isAdmin
                ? `
                  ${
                    isReady
                      ? `<span class="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center text-xs" title="Đã khóa xóa vì mục này đang có đề thi">🔒</span>`
                      : `<button
                           type="button"
                           onclick="window.SpaceXApp.deleteLesson(${lesson.id}, '${escapeJsStr(lesson.name)}')"
                           title="Ẩn mục bài học trống này"
                           class="w-8 h-8 rounded-full bg-[#faf6f0] hover:bg-red-50 border border-[#dfd2c0] hover:border-red-300 text-[#8b7669] hover:text-red-600 flex items-center justify-center text-xs transition cursor-pointer"
                         >✕</button>`
                  }
                  <button
                    type="button"
                    onclick="${openAction}"
                    title="Upload PDF vào phần này"
                    class="w-9 h-9 rounded-full bg-[#b22830] hover:bg-[#53382c] text-white font-black text-base flex items-center justify-center shadow-sm transition cursor-pointer"
                  >+</button>
                `
                : `
                  <button
                    type="button"
                    onclick="window.SpaceXApp.toggleStudyTray(${subject.id}, ${chapter.id}, ${lesson.id}, '${escapeJsStr(
                      parsed.title
                    )}', '${escapeJsStr(getShortChapterLabel(chapter))}', ${sets}, '${mode}')"
                    title="${isInTray ? 'Bỏ khỏi khay ôn tập' : 'Thêm vào khay ôn tập'}"
                    class="w-8 h-8 rounded-full border flex items-center justify-center text-xs font-black transition cursor-pointer ${
                      isInTray
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-[#faf6f0] border-[#d9cbb8] text-[#53382c] hover:border-[#b22830] hover:text-[#b22830]'
                    }"
                  >${isInTray ? '✓' : '+'}</button>
                  <button
                    type="button"
                    onclick="${openAction}"
                    title="${isGuest ? 'Đăng ký miễn phí để làm bài' : isReady ? 'Vào làm bài ngay' : 'Xem mục này'}"
                    class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-black shadow-sm transition cursor-pointer ${
                      isReady
                        ? 'bg-[#b22830] hover:bg-[#53382c] text-white'
                        : 'bg-[#efe6d8] hover:bg-[#53382c] text-[#53382c] hover:text-white'
                    }"
                  >→</button>
                `
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * 5. Render dạng dòng gọn (tùy chọn nhanh cho Admin khi cần quản lý/upload nhiều dòng liên tiếp)
 */
function renderAdminCompactRow({ subject, chapter, lesson, theme }) {
  const sets = Number(lesson.totalSets || 0);
  const isReady = sets > 0;
  return `
    <div class="px-4 py-2.5 hover:bg-[#faf6f0] transition flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2 min-w-0">
        <span class="w-2 h-2 rounded-full shrink-0" style="background:${isReady ? '#16a34a' : theme.border};"></span>
        <span class="text-xs sm:text-sm font-semibold text-[#2d1e17]">${escapeHtml(lesson.name)}</span>
        ${
          isReady
            ? `<span class="badge badge-success">✓ Đã có ${sets} bộ đề</span>`
            : `<span class="text-xs text-[#9b887b]">(Chưa có PDF)</span>`
        }
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button
          onclick="window.SpaceXApp.jumpToUploadForLesson(${chapter.id}, ${lesson.id}, ${subject.id})"
          class="btn btn-primary text-xs py-1 px-3"
        >
          📤 Upload PDF
        </button>
        ${
          isReady
            ? `<span class="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-1 font-semibold">🔒 Đã bảo vệ</span>`
            : `<button
                 onclick="window.SpaceXApp.deleteLesson(${lesson.id}, '${escapeJsStr(lesson.name)}')"
                 class="text-xs text-[#8c786c] hover:text-red-600 hover:underline font-medium px-2"
               >Ẩn mục</button>`
        }
      </div>
    </div>
  `;
}

/**
 * 6. Component chính: "Thực đơn Chương & Bài học" (Highlands Order style)
 */
export function renderCurriculumMenuView({
  mode = 'student',
  curriculum = null,
  selectedSubjectId = null,
  uiState = {},
} = {}) {
  const isAdmin = mode === 'admin';
  const isGuest = mode === 'guest';
  const subjects = curriculum?.subjects || [];
  const effectiveSubjId =
    Number(selectedSubjectId) ||
    Number(typeof window !== 'undefined' ? window.SpaceXApp?.currentSubjectId : 0) ||
    subjects[0]?.id ||
    1;
  const activeSubject = subjects.find((s) => Number(s.id) === effectiveSubjId) || subjects[0];

  if (!activeSubject) {
    return `<div class="card p-10 text-center text-sm text-[#6c584c]">Chưa có dữ liệu chương trình học.</div>`;
  }

  const chapters = activeSubject.chapters || [];
  const activeChapter = uiState.chapterId || 'ALL'; // 'ALL' | 'READY' | number/string
  const searchQuery = String(uiState.search || '');
  const normQuery = normalizeText(searchQuery);
  const onlyReady = Boolean(uiState.onlyReady) || activeChapter === 'READY';
  const layout = isAdmin && uiState.layout === 'list' ? 'list' : 'cards';
  const activeGroups = uiState.activeGroups || {}; // { [chapterId]: groupName }
  const expandedChapters = uiState.expandedChapters || {}; // { [chapterId]: true }

  const tray = !isAdmin && typeof localStorage !== 'undefined' ? loadStudyTray() : [];
  const trayIds = new Set(tray.map((x) => Number(x.lessonId)));

  // Thống kê từng chương
  const chapterMeta = chapters.map((ch, idx) => {
    const lessons = ch.lessons || [];
    const readyCount = lessons.filter((l) => Number(l.totalSets || 0) > 0).length;
    const totalSets = lessons.reduce((acc, l) => acc + Number(l.totalSets || 0), 0);
    return {
      ch,
      idx,
      theme: getChapterTheme(ch, idx),
      shortLabel: getShortChapterLabel(ch),
      lessonCount: lessons.length,
      readyCount,
      totalSets,
    };
  });

  const totalLessons = chapterMeta.reduce((a, m) => a + m.lessonCount, 0);
  const totalReady = chapterMeta.reduce((a, m) => a + m.readyCount, 0);

  // Lọc chương hiển thị (chỉ trong duy nhất activeSubject — tuyệt đối không trộn lớp 11 & 12)
  const visibleMeta = chapterMeta.filter((m) => {
    if (activeChapter !== 'ALL' && activeChapter !== 'READY' && String(m.ch.id) !== String(activeChapter)) {
      return false;
    }
    if (onlyReady && m.readyCount === 0) return false;
    if (normQuery) {
      const chMatch = normalizeText(m.ch.name).includes(normQuery) || normalizeText(m.theme.series).includes(normQuery);
      if (chMatch) return true;
      return (m.ch.lessons || []).some(
        (l) => normalizeText(l.name).includes(normQuery) || normalizeText(l.description).includes(normQuery)
      );
    }
    return true;
  });

  const switchSubjFn = isAdmin
    ? 'selectSubjectAndNavigateAdmin'
    : isGuest
    ? 'selectSubjectGuestMenu'
    : 'selectSubjectAndNavigate';

  // Thanh danh mục hình tròn cuộn ngang (đặc trưng order.highlandscoffee.com.vn)
  const circleStripHtml = `
    <div class="hl-cat-strip flex items-start gap-3 overflow-x-auto pb-2 pt-1">
      <button
        type="button"
        onclick="window.SpaceXApp.setMenuChapter('ALL', '${mode}')"
        class="shrink-0 w-[76px] flex flex-col items-center gap-1.5 group cursor-pointer"
      >
        <div class="w-14 h-14 rounded-full flex items-center justify-center text-lg font-black transition border-2 ${
          activeChapter === 'ALL' && !onlyReady
            ? 'bg-[#b22830] border-[#b22830] text-[#f1bc7a] ring-4 ring-[#b22830]/20 scale-105'
            : 'bg-white border-[#dfd2c0] text-[#53382c] group-hover:border-[#b22830]'
        }">
          ✦
        </div>
        <span class="text-[11px] leading-tight text-center font-extrabold ${
          activeChapter === 'ALL' && !onlyReady ? 'text-[#b22830]' : 'text-[#4d372c]'
        }">Tất cả<br/>(${chapters.length})</span>
      </button>

      ${
        totalReady > 0
          ? `
        <button
          type="button"
          onclick="window.SpaceXApp.setMenuChapter('READY', '${mode}')"
          class="shrink-0 w-[76px] flex flex-col items-center gap-1.5 group cursor-pointer"
        >
          <div class="relative w-14 h-14 rounded-full flex items-center justify-center text-lg transition border-2 ${
            onlyReady && activeChapter === 'READY'
              ? 'bg-[#b22830] border-[#b22830] text-white ring-4 ring-[#b22830]/20 scale-105'
              : 'bg-[#fdf1ee] border-[#e7c1b8] text-[#b22830] group-hover:border-[#b22830]'
          }">
            🔥
            <span class="absolute -top-1 -right-1 px-1.5 rounded-full bg-emerald-600 text-white text-[9px] font-black leading-4">${totalReady}</span>
          </div>
          <span class="text-[11px] leading-tight text-center font-extrabold ${
            onlyReady && activeChapter === 'READY' ? 'text-[#b22830]' : 'text-[#4d372c]'
          }">Đề sẵn<br/>(Hot)</span>
        </button>`
          : ''
      }

      ${chapterMeta
        .map((m) => {
          const isAct = String(activeChapter) === String(m.ch.id);
          return `
            <button
              type="button"
              onclick="window.SpaceXApp.setMenuChapter('${m.ch.id}', '${mode}')"
              title="${escapeHtml(m.ch.name)}"
              class="shrink-0 w-[82px] flex flex-col items-center gap-1.5 group cursor-pointer"
            >
              <div
                class="relative w-14 h-14 rounded-full flex items-center justify-center transition border-2 overflow-visible"
                style="background: ${m.theme.softBg2}; border-color: ${isAct ? '#b22830' : m.theme.border}; ${
            isAct ? 'box-shadow: 0 0 0 4px rgba(178,40,48,0.2); transform: scale(1.06);' : ''
          }"
              >
                ${renderDrinkMathSvg(m.theme, 44)}
                ${
                  m.readyCount > 0
                    ? `<span class="absolute -top-1 -right-1 px-1.5 rounded-full bg-[#b22830] text-white text-[9px] font-black leading-4">${m.readyCount}</span>`
                    : ''
                }
              </div>
              <span class="text-[10.5px] leading-tight text-center font-bold line-clamp-2 ${
                isAct ? 'text-[#b22830] font-extrabold' : 'text-[#4d372c] group-hover:text-[#b22830]'
              }">${escapeHtml(m.shortLabel)}</span>
            </button>
          `;
        })
        .join('')}
    </div>
  `;

  // Thanh sidebar trái cố định trên Desktop
  const sidebarHtml = `
    <aside class="hidden lg:block lg:col-span-3">
      <div class="bg-white rounded-2xl border border-[#e5d9c8] shadow-sm overflow-hidden sticky top-[128px] max-h-[calc(100vh-146px)] flex flex-col">
        <div class="px-4 py-3 bg-[#53382c] text-white flex items-center justify-between">
          <div class="font-display text-lg font-extrabold uppercase tracking-wider text-[#f1bc7a]">
            Thực đơn ${escapeHtml(activeSubject.name)}
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-white">${chapters.length} mục</span>
        </div>

        <div class="overflow-y-auto divide-y divide-[#f3ece2] p-1.5 space-y-0.5">
          <button
            type="button"
            onclick="window.SpaceXApp.setMenuChapter('ALL', '${mode}')"
            class="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition cursor-pointer ${
              activeChapter === 'ALL' && !onlyReady
                ? 'bg-[#fdf1ee] text-[#b22830] font-extrabold border-l-4 border-[#b22830]'
                : 'text-[#3d281e] hover:bg-[#faf6f0] font-semibold'
            }"
          >
            <span class="flex items-center gap-2.5 text-xs">
              <span class="w-8 h-8 rounded-full bg-[#b22830] text-[#f1bc7a] flex items-center justify-center text-sm shrink-0">✦</span>
              <span>Tất cả chương</span>
            </span>
            <span class="text-[11px] font-bold text-[#7a6456]">${totalLessons}</span>
          </button>

          ${
            totalReady > 0
              ? `
            <button
              type="button"
              onclick="window.SpaceXApp.setMenuChapter('READY', '${mode}')"
              class="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition cursor-pointer ${
                activeChapter === 'READY' && onlyReady
                  ? 'bg-[#fdf1ee] text-[#b22830] font-extrabold border-l-4 border-[#b22830]'
                  : 'text-[#3d281e] hover:bg-[#faf6f0] font-semibold'
              }"
            >
              <span class="flex items-center gap-2.5 text-xs">
                <span class="w-8 h-8 rounded-full bg-[#fdf1ee] border border-[#e7c1b8] flex items-center justify-center text-sm shrink-0">🔥</span>
                <span>Món Hot · Có đề sẵn</span>
              </span>
              <span class="px-2 py-0.5 rounded-full bg-[#b22830] text-white text-[10px] font-black">${totalReady}</span>
            </button>`
              : ''
          }

          ${chapterMeta
            .map((m) => {
              const isAct = String(activeChapter) === String(m.ch.id);
              return `
                <button
                  type="button"
                  onclick="window.SpaceXApp.setMenuChapter('${m.ch.id}', '${mode}')"
                  title="${escapeHtml(m.ch.name)}"
                  class="w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition cursor-pointer ${
                    isAct
                      ? 'bg-[#fdf1ee] text-[#b22830] border-l-4 border-[#b22830]'
                      : 'text-[#3d281e] hover:bg-[#faf6f0]'
                  }"
                >
                  <span class="flex items-center gap-2.5 min-w-0">
                    <span
                      class="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 border"
                      style="background:${m.theme.softBg2}; color:${m.theme.primary}; border-color:${m.theme.border};"
                    >${escapeHtml(m.theme.glyph)}</span>
                    <span class="min-w-0">
                      <span class="block text-xs ${isAct ? 'font-extrabold text-[#b22830]' : 'font-bold text-[#2d1e17]'} truncate">
                        ${escapeHtml(m.shortLabel)}
                      </span>
                      <span class="block text-[10px] text-[#836e61] truncate">${escapeHtml(m.theme.series)}</span>
                    </span>
                  </span>
                  <span class="text-[10px] font-extrabold shrink-0 px-1.5 py-0.5 rounded-full ${
                    m.readyCount > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-[#9b887b]'
                  }">
                    ${m.readyCount > 0 ? `${m.readyCount}/${m.lessonCount}` : m.lessonCount}
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          !isAdmin
            ? `
          <div class="p-3 bg-[#faf6f0] border-t border-[#e5d9c8]">
            <button
              type="button"
              onclick="window.SpaceXApp.openStudyTrayModal('${mode}')"
              class="w-full btn btn-primary py-2 text-xs font-extrabold justify-between"
            >
              <span>☕ Khay ôn tập của bạn</span>
              <span class="px-2 py-0.5 rounded-full bg-[#f1bc7a] text-[#3a1c11] text-[10px] font-black">${tray.length}</span>
            </button>
          </div>`
            : ''
        }
      </div>
    </aside>
  `;

  // Nội dung chính các chương
  const sectionsHtml =
    visibleMeta.length === 0
      ? `
        <div class="bg-white rounded-2xl border border-[#e5d9c8] p-12 text-center">
          <div class="inline-flex mb-3">${renderDrinkMathSvg(CHAPTER_FLAVORS.derivative, 72, '?')}</div>
          <h3 class="text-base font-extrabold text-[#2d1e17]">Không tìm thấy bài học phù hợp</h3>
          <p class="text-xs sm:text-sm text-[#6c584c] mt-1">
            Thử đổi từ khóa tìm kiếm hoặc bấm đặt lại bộ lọc để xem toàn bộ thực đơn ${escapeHtml(activeSubject.name)}.
          </p>
          <button
            type="button"
            onclick="window.SpaceXApp.resetMenuFilters('${mode}')"
            class="btn btn-primary mt-4 text-xs"
          >
            Xem lại toàn bộ chương →
          </button>
        </div>`
      : visibleMeta
          .map((m) => {
            const { ch, theme, readyCount, lessonCount } = m;
            const chMatchesQuery =
              normQuery &&
              (normalizeText(ch.name).includes(normQuery) || normalizeText(theme.series).includes(normQuery));

            let filteredLessons = (ch.lessons || []).filter((l) => {
              if (onlyReady && Number(l.totalSets || 0) === 0) return false;
              if (normQuery && !chMatchesQuery) {
                return normalizeText(l.name).includes(normQuery) || normalizeText(l.description).includes(normQuery);
              }
              return true;
            });

            const groups = groupLessonsBySection(filteredLessons);
            const selectedGrp = activeGroups[ch.id] || 'ALL';
            const hasMultiGroups = groups.length > 1;
            const displayGroups =
              hasMultiGroups && selectedGrp !== 'ALL'
                ? groups.filter((g) => g.groupName === selectedGrp)
                : groups;

            // Khi xem 'ALL' tất cả chương cùng lúc và chưa tìm kiếm, thu gọn chương quá dài (> 6 mục) để trang gọn mượt
            const isSingleFocused = String(activeChapter) === String(ch.id) || Boolean(normQuery) || onlyReady;
            const isExpanded = Boolean(expandedChapters[ch.id]) || isSingleFocused || selectedGrp !== 'ALL';
            const INITIAL_LIMIT = isAdmin && layout === 'list' ? 12 : 6;

            // Đếm tổng số mục đang hiển thị trong displayGroups
            const flatCount = displayGroups.reduce((a, g) => a + g.items.length, 0);
            const shouldCollapse = !isExpanded && flatCount > INITIAL_LIMIT;

            // Nếu thu gọn, ưu tiên hiển thị những mục ĐÃ CÓ ĐỀ trước (tối đa INITIAL_LIMIT mục để trang 'Tất cả' gọn mượt)
            let allowedSet = null;
            if (shouldCollapse) {
              const allItems = displayGroups.flatMap((g) => g.items);
              const readyItems = allItems.filter((l) => Number(l.totalSets || 0) > 0);
              const picked = readyItems.slice(0, INITIAL_LIMIT);
              for (const it of allItems) {
                if (picked.length >= INITIAL_LIMIT) break;
                if (!picked.includes(it)) picked.push(it);
              }
              allowedSet = new Set(picked.map((x) => x.id));
            }

            let runningIdx = 0;

            return `
              <section class="space-y-4">
                <!-- Banner đầu chương phong cách dòng đồ uống -->
                <div
                  class="rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden"
                  style="background: linear-gradient(115deg, ${theme.deep} 0%, ${theme.primary} 100%); color: ${theme.bannerText};"
                >
                  <div class="flex items-center gap-3.5 flex-1 min-w-0 relative z-10">
                    <div class="w-14 h-14 rounded-2xl bg-white/95 shadow-md flex items-center justify-center shrink-0">
                      ${renderDrinkMathSvg(theme, 48)}
                    </div>
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider"
                          style="background: ${theme.accent}; color: ${theme.deep};"
                        >
                          ${escapeHtml(theme.series)} · ${escapeHtml(theme.drinkTag)}
                        </span>
                        <span class="text-[11px] font-bold" style="color: ${theme.bannerSub};">
                          ${readyCount > 0 ? `✓ ${readyCount}/${lessonCount} mục có đề` : `${lessonCount} bài học`}
                        </span>
                      </div>
                      <h3 class="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide leading-tight">
                        ${escapeHtml(ch.name)}
                      </h3>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 shrink-0 relative z-10">
                    ${
                      isAdmin
                        ? `
                          <button
                            type="button"
                            onclick="window.SpaceXApp.openAddLessonModal(${ch.id})"
                            class="px-3 py-1.5 rounded-lg bg-white hover:bg-[#f1bc7a] text-[#2d1e17] font-extrabold text-xs transition cursor-pointer"
                          >+ Thêm Phần / Tiết</button>
                          <button
                            type="button"
                            onclick="window.SpaceXApp.deleteChapter(${ch.id}, '${escapeJsStr(ch.name)}')"
                            class="px-2.5 py-1.5 rounded-lg bg-black/25 hover:bg-black/45 text-white border border-white/25 text-xs font-semibold transition cursor-pointer"
                          >Xóa</button>
                        `
                        : `
                          <button
                            type="button"
                            onclick="${
                              isGuest
                                ? `window.SpaceXApp.navigate('#/register')`
                                : `window.SpaceXApp.navigate('#/student/exams?chapterId=${ch.id}')`
                            }"
                            class="px-3.5 py-2 rounded-lg bg-white hover:bg-[#f1bc7a] text-[#2d1e17] font-extrabold text-xs shadow-sm transition cursor-pointer"
                          >Tất cả đề chương này →</button>
                        `
                    }
                  </div>
                </div>

                <!-- Thanh chọn nhanh [BÀI 1], [BÀI 2]... khi chương có nhiều bài -->
                ${
                  hasMultiGroups
                    ? `
                  <div class="hl-cat-strip flex items-center gap-1.5 overflow-x-auto pb-1.5">
                    <button
                      type="button"
                      onclick="window.SpaceXApp.setMenuChapterGroup(${ch.id}, 'ALL', '${mode}')"
                      class="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition cursor-pointer ${
                        selectedGrp === 'ALL'
                          ? 'bg-[#53382c] text-[#f1bc7a] border-[#53382c]'
                          : 'bg-white text-[#53382c] border-[#dfd2c0] hover:border-[#b22830]'
                      }"
                    >Tất cả (${filteredLessons.length})</button>
                    ${groups
                      .map((g) => {
                        const isGAct = selectedGrp === g.groupName;
                        return `
                          <button
                            type="button"
                            onclick="window.SpaceXApp.setMenuChapterGroup(${ch.id}, '${escapeJsStr(g.groupName)}', '${mode}')"
                            title="${escapeHtml(g.groupName)}"
                            class="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                              isGAct
                                ? 'bg-[#b22830] text-white border-[#b22830]'
                                : 'bg-white text-[#4d372c] border-[#dfd2c0] hover:border-[#b22830]'
                            }"
                          >${escapeHtml(formatGroupPill(g.groupName))} (${g.items.length})</button>
                        `;
                      })
                      .join('')}
                  </div>`
                    : ''
                }

                <!-- Lưới thẻ bài học (hoặc danh sách gọn cho Admin) -->
                <div class="space-y-4">
                  ${displayGroups
                    .map((grp) => {
                      const items = allowedSet ? grp.items.filter((x) => allowedSet.has(x.id)) : grp.items;
                      if (items.length === 0) return '';
                      const grpHeader = hasMultiGroups
                        ? `
                          <div class="flex items-center gap-2 mb-2.5">
                            <span class="w-2 h-2 rounded-full" style="background:${theme.primary};"></span>
                            <h4 class="text-xs font-extrabold uppercase tracking-wider text-[#53382c]">
                              ${escapeHtml(grp.groupName)}
                            </h4>
                            <span class="text-[11px] font-semibold text-[#8c786c]">(${grp.items.length})</span>
                          </div>`
                        : '';

                      if (isAdmin && layout === 'list') {
                        return `
                          <div class="bg-white rounded-xl border border-[#e5d9c8] overflow-hidden">
                            ${
                              hasMultiGroups
                                ? `<div class="px-4 py-2 bg-[#f5ece0] border-b border-[#e5d9c8] text-xs font-extrabold uppercase text-[#53382c]">${escapeHtml(
                                    grp.groupName
                                  )} (${grp.items.length})</div>`
                                : ''
                            }
                            <div class="divide-y divide-[#f1e9de]">
                              ${items
                                .map((les) => renderAdminCompactRow({ subject: activeSubject, chapter: ch, lesson: les, theme }))
                                .join('')}
                            </div>
                          </div>
                        `;
                      }

                      return `
                        <div>
                          ${grpHeader}
                          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                            ${items
                              .map((les) => {
                                const card = renderLessonMenuCard({
                                  mode,
                                  subject: activeSubject,
                                  chapter: ch,
                                  lesson: les,
                                  index: runningIdx++,
                                  theme,
                                  groupLabel: hasMultiGroups ? formatGroupPill(grp.groupName) : theme.drinkTag,
                                  isInTray: trayIds.has(Number(les.id)),
                                });
                                return card;
                              })
                              .join('')}
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>

                ${
                  shouldCollapse
                    ? `
                  <div class="text-center pt-1">
                    <button
                      type="button"
                      onclick="window.SpaceXApp.expandMenuChapter(${ch.id}, '${mode}')"
                      class="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white hover:bg-[#53382c] text-[#53382c] hover:text-[#f1bc7a] border border-[#d6c5b0] text-xs font-extrabold shadow-sm transition cursor-pointer"
                    >
                      Xem đầy đủ ${flatCount} mục trong ${escapeHtml(m.shortLabel)} (+${flatCount - INITIAL_LIMIT} mục) ↓
                    </button>
                  </div>`
                    : ''
                }
              </section>
            `;
          })
          .join('');

  return `
    <div class="space-y-5">
      <!-- 1. Tiêu đề + Chuyển khối lớp + Thanh tìm kiếm kiểu Order -->
      <div class="bg-white rounded-2xl border border-[#e5d9c8] p-4 sm:p-5 shadow-sm space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#b22830]">
              <span>☕</span>
              <span>Thực đơn học tập Space X Math</span>
            </div>
            <h1 class="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-[#53382c] leading-tight mt-0.5">
              ${escapeHtml(activeSubject.name)} — Chọn chương & bài học
            </h1>
            <p class="text-xs sm:text-sm text-[#6c584c] mt-0.5">
              ${
                isAdmin
                  ? `Mỗi chương được chia theo "dòng vị" trực quan. Bấm dấu <strong>+</strong> trên bất kỳ thẻ nào để Upload PDF vào đúng vị trí.`
                  : `Chọn chương như chọn đồ uống yêu thích: <strong>${chapters.length} chương</strong> · <strong>${totalLessons} tiết học</strong> · <strong class="text-[#b22830]">${totalReady} mục đã có đề sẵn</strong>.`
              }
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            ${
              isAdmin
                ? `
                  <div class="inline-flex rounded-lg bg-[#f3ece2] p-0.5 border border-[#dfd2c0]">
                    <button type="button" onclick="window.SpaceXApp.setMenuLayout('cards')" class="px-2.5 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      layout === 'cards' ? 'bg-[#b22830] text-white' : 'text-[#53382c]'
                    }">◫ Thẻ thực đơn</button>
                    <button type="button" onclick="window.SpaceXApp.setMenuLayout('list')" class="px-2.5 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      layout === 'list' ? 'bg-[#b22830] text-white' : 'text-[#53382c]'
                    }">☰ Danh sách gọn</button>
                  </div>
                  <button onclick="window.SpaceXApp.restoreDefaultCurriculum()" class="btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
                    ♻️ Khôi phục
                  </button>
                  <button onclick="window.SpaceXApp.openAddChapterModal()" class="btn btn-primary text-xs">
                    + Thêm Chương
                  </button>
                  <button onclick="window.SpaceXApp.openAddLessonModal()" class="btn btn-secondary text-xs">
                    + Thêm Tiết
                  </button>
                `
                : `
                  <button
                    type="button"
                    onclick="window.SpaceXApp.openStudyTrayModal('${mode}')"
                    class="btn bg-[#53382c] hover:bg-[#3b251c] text-[#f1bc7a] text-xs font-extrabold"
                  >
                    ☕ Khay ôn tập (${tray.length})
                  </button>
                  <button
                    type="button"
                    onclick="window.SpaceXApp.navigate('${isGuest ? '#/register' : '#/student/exams'}')"
                    class="btn btn-primary text-xs font-extrabold"
                  >
                    ${isGuest ? 'Đăng ký làm bài →' : 'Tất cả bộ đề →'}
                  </button>
                `
            }
          </div>
        </div>

        <!-- Hàng điều khiển: Chọn Lớp 12 / Lớp 11 + Ô tìm kiếm + Nút lọc nhanh "Chỉ có đề" -->
        <div class="flex flex-wrap items-center gap-3 pt-3 border-t border-[#f0e7da]">
          <div class="inline-flex rounded-xl bg-[#f3ece2] p-1 border border-[#e2d4c2]">
            ${subjects
              .map((s) => {
                const isCur = Number(s.id) === Number(activeSubject.id);
                return `
                  <button
                    type="button"
                    onclick="window.SpaceXApp.${switchSubjFn}(${s.id})"
                    class="px-4 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                      isCur ? 'bg-[#b22830] text-white shadow-sm' : 'text-[#53382c] hover:text-[#b22830]'
                    }"
                  >
                    ${escapeHtml(s.name)} (${s.chapters?.length || 0})
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="relative flex-1 min-w-[210px]">
            <input
              id="hl-menu-search"
              type="text"
              value="${escapeHtml(searchQuery)}"
              oninput="window.SpaceXApp.onMenuSearchInput(this.value, '${mode}', event)"
              oncompositionend="window.SpaceXApp.onMenuSearchInput(this.value, '${mode}', event)"
              placeholder="Tìm tên bài học, chương, dạng toán (VD: cực trị, HK1, Oxyz)..."
              class="input pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#faf6f0] focus:bg-white"
            />
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b7669] text-sm pointer-events-none">🔍</span>
            ${
              searchQuery
                ? `<button
                     type="button"
                     onclick="window.SpaceXApp.onMenuSearchInput('', '${mode}')"
                     class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8b7669] hover:text-[#b22830] text-xs font-bold cursor-pointer"
                   >✕</button>`
                : ''
            }
          </div>

          ${
            totalReady > 0
              ? `
            <button
              type="button"
              onclick="window.SpaceXApp.toggleMenuOnlyReady('${mode}')"
              class="px-3.5 py-2 rounded-lg text-xs font-extrabold border transition cursor-pointer shrink-0 ${
                onlyReady
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-[#faf6f0] text-[#53382c] border-[#dfd2c0] hover:border-emerald-500'
              }"
            >
              ${onlyReady ? '✓ Đang lọc: Có đề sẵn' : `🔥 Chỉ hiện có đề (${totalReady})`}
            </button>`
              : ''
          }
        </div>

        <!-- 2. Dải danh mục hình tròn cuộn ngang (đặc trưng order.highlandscoffee.com.vn) -->
        ${circleStripHtml}
      </div>

      <!-- 3. Bố cục chính 2 cột: Sidebar danh mục trái (Desktop) + Lưới thực đơn bài học phải -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        ${sidebarHtml}
        <div class="lg:col-span-9 space-y-7 min-w-0">
          ${sectionsHtml}
        </div>
      </div>
    </div>
  `;
}

/**
 * 7. Nội dung Modal "Khay ôn tập" (giống popup giỏ hàng xem các bài học đã chọn)
 */
export function renderStudyTrayModalHtml(mode = 'student') {
  const isGuest = mode === 'guest';
  const items = loadStudyTray();
  if (items.length === 0) {
    return `
      <div class="text-center py-6">
        <div class="inline-flex mb-3">${renderDrinkMathSvg(CHAPTER_FLAVORS.hk_final, 72)}</div>
        <h3 class="font-display text-2xl font-extrabold uppercase text-[#53382c]">Khay ôn tập đang trống</h3>
        <p class="text-xs sm:text-sm text-[#6c584c] mt-1 max-w-sm mx-auto">
          Bấm dấu <strong>+</strong> nhỏ trên bất kỳ thẻ bài học nào trong thực đơn để ghim vào danh sách cần ôn hôm nay.
        </p>
      </div>
    `;
  }

  return `
    <div class="space-y-4">
      <div class="flex items-center justify-between pr-8">
        <div>
          <h3 class="font-display text-2xl font-extrabold uppercase text-[#53382c]">
            ☕ Khay ôn tập của bạn (${items.length})
          </h3>
          <p class="text-xs text-[#6c584c]">Danh sách các bài học bạn đã ghim để làm ngay trong buổi học này.</p>
        </div>
      </div>

      <div class="divide-y divide-[#efe6d8] border border-[#e5d9c8] rounded-xl overflow-hidden max-h-[55vh] overflow-y-auto">
        ${items
          .map(
            (it, idx) => `
          <div class="p-3 bg-white hover:bg-[#faf6f0] flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-7 h-7 rounded-full bg-[#fdf1ee] text-[#b22830] border border-[#e7c1b8] text-xs font-black flex items-center justify-center shrink-0">
                ${idx + 1}
              </span>
              <div class="min-w-0">
                <div class="text-[10px] font-extrabold uppercase text-[#8c786c] truncate">${escapeHtml(it.chapterLabel || '')}</div>
                <div class="text-xs sm:text-sm font-bold text-[#2d1e17] truncate">${escapeHtml(it.title || '')}</div>
                <div class="text-[10px] font-semibold ${
                  Number(it.sets || 0) > 0 ? 'text-emerald-700' : 'text-[#9b887b]'
                }">${Number(it.sets || 0) > 0 ? `✓ Có ${it.sets} bộ đề sẵn` : 'Chưa cập nhật đề'}</div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onclick="window.SpaceXApp.closeModal();window.SpaceXApp.navigate('${
                  isGuest ? '#/register' : `#/student/exams?chapterId=${it.chapterId}&lessonId=${it.lessonId}`
                }')"
                class="btn btn-primary text-xs py-1.5 px-3"
              >${isGuest ? 'Đăng ký' : 'Vào làm →'}</button>
              <button
                type="button"
                onclick="window.SpaceXApp.removeStudyTrayItem(${it.lessonId}, '${mode}')"
                class="w-7 h-7 rounded-full bg-[#faf6f0] hover:bg-red-50 text-[#8c786c] hover:text-red-600 text-xs font-bold cursor-pointer"
                title="Bỏ khỏi khay"
              >✕</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onclick="window.SpaceXApp.clearStudyTray('${mode}')"
          class="text-xs font-bold text-[#8c786c] hover:text-red-600 hover:underline cursor-pointer"
        >Xóa toàn bộ khay</button>
        <button
          type="button"
          onclick="window.SpaceXApp.closeModal()"
          class="btn btn-secondary text-xs"
        >Tiếp tục chọn bài</button>
      </div>
    </div>
  `;
}
