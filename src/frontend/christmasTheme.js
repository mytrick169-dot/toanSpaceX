/**
 * Giao diện & Hoạt cảnh Giáng sinh Space X Math
 * - Tuyết rơi đa lớp mượt mà (Canvas, pointer-events: none)
 * - Ông già Noel di chuyển sinh động dọc cạnh dưới màn hình (kiểu nhân vật đi dạo)
 * - Trong túi quà là các thẻ kiến thức Toán trực quan (Bảng biến thiên, Đồ thị hàm số, Oxyz, Tích phân, Lượng giác...)
 * - Tự động chuyển chế độ Tập trung nhẹ nhàng khi học sinh đang làm bài thi (#/student/exam-take/)
 * - Hỗ trợ nút Bật/Tắt 1 chạm (lưu localStorage) và tôn trọng prefers-reduced-motion
 */

const STORAGE_KEY = 'spacex_christmas_mode';

const XmasState = {
  initialized: false,
  enabled: true,
  isExamFocus: false,
  rafId: null,
  lastTs: 0,
  canvas: null,
  ctx: null,
  flakes: [],
  santaEl: null,
  santaFlipEl: null,
  sleighEl: null,
  sleighFlipEl: null,
  giftsLayerEl: null,
  tipEl: null,
  santaX: 40,
  santaDir: 1, // 1: sang phải, -1: sang trái
  sleighX: -240,
  sleighDir: 1,
  sleighBaseY: 112,
  santaPausedUntil: 0,
  nextPauseAt: 0,
  nextGiftAt: 0,
  giftSeq: 0,
  tipSeq: 0,
  width: 1280,
  height: 800,
};

const MATH_CHEER_TIPS = [
  '🎄 Tặng bí kíp Bảng biến thiên!',
  '📈 Nhớ xét dấu y\' thật kỹ nhé!',
  '✨ Ôn cuối HK1 chạm mốc 9+ nào!',
  '🎁 Tích phân & Oxyz trong túi quà!',
  '❄️ Học đều mỗi ngày giữ chuỗi Streak!',
  '🔔 Chúc các em Giáng sinh vui vẻ!',
];

/**
 * 6 thẻ kiến thức Toán trực quan (SVG nguyên bản) bay ra từ túi quà Ông già Noel
 */
const MATH_GIFT_CARDS = [
  {
    id: 'bbt',
    title: 'Bảng biến thiên',
    svg: `
      <svg viewBox="0 0 84 60" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="8" width="80" height="50" rx="6" fill="#fffdf8" stroke="#c89b54" stroke-width="1.8"/>
        <path d="M35 8 L42 2 L49 8" fill="#b22830"/>
        <circle cx="42" cy="7.5" r="2.8" fill="#f1bc7a" stroke="#b22830" stroke-width="1"/>
        <rect x="2" y="8" width="80" height="12" rx="5" fill="#b22830"/>
        <text x="42" y="16.5" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">BẢNG BIẾN THIÊN</text>
        <line x1="17" y1="20" x2="17" y2="56" stroke="#7c5b46" stroke-width="1"/>
        <line x1="5" y1="31" x2="79" y2="31" stroke="#7c5b46" stroke-width="0.9"/>
        <line x1="5" y1="42" x2="79" y2="42" stroke="#7c5b46" stroke-width="0.9"/>
        <text x="10.5" y="28" text-anchor="middle" font-size="7.5" font-style="italic" font-weight="700" fill="#2d1e17">x</text>
        <text x="10.5" y="39" text-anchor="middle" font-size="7.2" font-style="italic" font-weight="700" fill="#2d1e17">y'</text>
        <text x="10.5" y="52" text-anchor="middle" font-size="7.5" font-style="italic" font-weight="700" fill="#2d1e17">y</text>
        <text x="24" y="28" font-size="6.2" fill="#475569">-∞</text>
        <text x="40" y="28" font-size="6.2" font-weight="700" fill="#2d1e17">x₁</text>
        <text x="58" y="28" font-size="6.2" font-weight="700" fill="#2d1e17">x₂</text>
        <text x="71" y="28" font-size="6.2" fill="#475569">+∞</text>
        <text x="31" y="39" font-size="7" font-weight="800" fill="#15803d">+</text>
        <text x="42" y="39" font-size="6.5" font-weight="700" fill="#2d1e17">0</text>
        <text x="50" y="39" font-size="7.5" font-weight="800" fill="#dc2626">−</text>
        <text x="60" y="39" font-size="6.5" font-weight="700" fill="#2d1e17">0</text>
        <text x="69" y="39" font-size="7" font-weight="800" fill="#15803d">+</text>
        <path d="M23 54 L39 45 M39 45 L35.5 45.2 M39 45 L37.8 48" stroke="#15803d" stroke-width="1.4" stroke-linecap="round" fill="none"/>
        <path d="M44 45 L58 54 M58 54 L54.5 53.7 M58 54 L56.8 50.8" stroke="#dc2626" stroke-width="1.4" stroke-linecap="round" fill="none"/>
        <path d="M62 54 L76 45 M76 45 L72.5 45.2 M76 45 L74.8 48" stroke="#15803d" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      </svg>
    `,
  },
  {
    id: 'cubic',
    title: 'Đồ thị hàm bậc 3',
    svg: `
      <svg viewBox="0 0 84 60" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="8" width="80" height="50" rx="6" fill="#fffdf8" stroke="#c89b54" stroke-width="1.8"/>
        <rect x="2" y="8" width="80" height="11.5" rx="5" fill="#166534"/>
        <text x="42" y="16" text-anchor="middle" font-size="6.8" font-weight="800" fill="#fff">ĐỒ THỊ HÀM SỐ</text>
        <line x1="10" y1="41" x2="76" y2="41" stroke="#64748b" stroke-width="1"/>
        <line x1="38" y1="55" x2="38" y2="23" stroke="#64748b" stroke-width="1"/>
        <polygon points="76,41 72.5,39.2 72.5,42.8" fill="#64748b"/>
        <polygon points="38,22.5 36.2,26 39.8,26" fill="#64748b"/>
        <text x="73" y="48.5" font-size="6.5" font-style="italic" fill="#475569">x</text>
        <text x="41" y="27.5" font-size="6.5" font-style="italic" fill="#475569">y</text>
        <path d="M16 54 C24 22, 34 23, 42 38 C50 53, 60 52, 69 24" fill="none" stroke="#b22830" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="29.5" cy="29.2" r="2.2" fill="#f1bc7a" stroke="#b22830" stroke-width="1.1"/>
        <circle cx="54.8" cy="48.2" r="2.2" fill="#f1bc7a" stroke="#b22830" stroke-width="1.1"/>
      </svg>
    `,
  },
  {
    id: 'parabola',
    title: 'Parabol & Cực trị',
    svg: `
      <svg viewBox="0 0 84 60" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="8" width="80" height="50" rx="6" fill="#fffdf8" stroke="#c89b54" stroke-width="1.8"/>
        <rect x="2" y="8" width="80" height="11.5" rx="5" fill="#9a3412"/>
        <text x="42" y="16" text-anchor="middle" font-size="6.8" font-weight="800" fill="#fff">PARABOL y = ax²</text>
        <line x1="10" y1="48" x2="76" y2="48" stroke="#64748b" stroke-width="1"/>
        <line x1="42" y1="55" x2="42" y2="23" stroke="#64748b" stroke-width="1"/>
        <path d="M18 25 Q42 66 66 25" fill="none" stroke="#0f766e" stroke-width="2.3" stroke-linecap="round"/>
        <line x1="28" y1="45.5" x2="56" y2="45.5" stroke="#b22830" stroke-width="1.1" stroke-dasharray="2.5 2"/>
        <circle cx="42" cy="45.5" r="2.4" fill="#b22830"/>
      </svg>
    `,
  },
  {
    id: 'integral',
    title: 'Tích phân & Diện tích',
    svg: `
      <svg viewBox="0 0 84 60" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="8" width="80" height="50" rx="6" fill="#fffdf8" stroke="#c89b54" stroke-width="1.8"/>
        <rect x="2" y="8" width="80" height="11.5" rx="5" fill="#1e3a8a"/>
        <text x="42" y="16" text-anchor="middle" font-size="6.8" font-weight="800" fill="#fff">∫ TÍCH PHÂN f(x)dx</text>
        <path d="M24 49 L24 34 Q42 21 60 32 L60 49 Z" fill="#f1bc7a" fill-opacity="0.48"/>
        <line x1="10" y1="49" x2="75" y2="49" stroke="#475569" stroke-width="1"/>
        <line x1="16" y1="55" x2="16" y2="23" stroke="#475569" stroke-width="1"/>
        <path d="M14 40 Q42 18 72 36" fill="none" stroke="#1d4ed8" stroke-width="2.1" stroke-linecap="round"/>
        <line x1="24" y1="34" x2="24" y2="49" stroke="#b22830" stroke-width="1.1" stroke-dasharray="2 1.5"/>
        <line x1="60" y1="32" x2="60" y2="49" stroke="#b22830" stroke-width="1.1" stroke-dasharray="2 1.5"/>
        <text x="24" y="55.5" text-anchor="middle" font-size="6.2" font-weight="700" fill="#b22830">a</text>
        <text x="60" y="55.5" text-anchor="middle" font-size="6.2" font-weight="700" fill="#b22830">b</text>
        <text x="42" y="42" text-anchor="middle" font-size="8.5" font-weight="800" fill="#8f1d24">S</text>
      </svg>
    `,
  },
  {
    id: 'oxyz',
    title: 'Hình không gian Oxyz',
    svg: `
      <svg viewBox="0 0 84 60" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="8" width="80" height="50" rx="6" fill="#fffdf8" stroke="#c89b54" stroke-width="1.8"/>
        <rect x="2" y="8" width="80" height="11.5" rx="5" fill="#53382c"/>
        <text x="42" y="16" text-anchor="middle" font-size="6.8" font-weight="800" fill="#f1bc7a">KHÔNG GIAN Oxyz</text>
        <line x1="34" y1="45" x2="34" y2="23" stroke="#475569" stroke-width="1.1"/>
        <line x1="34" y1="45" x2="68" y2="45" stroke="#475569" stroke-width="1.1"/>
        <line x1="34" y1="45" x2="18" y2="54" stroke="#475569" stroke-width="1.1"/>
        <polygon points="34,25 22,51 60,45" fill="#b22830" fill-opacity="0.12" stroke="#b22830" stroke-width="1.5" stroke-linejoin="round"/>
        <line x1="34" y1="25" x2="48" y2="37" stroke="#b22830" stroke-width="1.2" stroke-dasharray="2.5 2"/>
        <line x1="22" y1="51" x2="48" y2="37" stroke="#b22830" stroke-width="1.1" stroke-dasharray="2.5 2"/>
        <line x1="60" y1="45" x2="48" y2="37" stroke="#b22830" stroke-width="1.2"/>
        <text x="37" y="27" font-size="6.2" font-weight="700" fill="#2d1e17">z</text>
        <text x="69" y="47" font-size="6.2" font-weight="700" fill="#2d1e17">y</text>
        <text x="13" y="55" font-size="6.2" font-weight="700" fill="#2d1e17">x</text>
      </svg>
    `,
  },
  {
    id: 'trig',
    title: 'Vòng tròn lượng giác',
    svg: `
      <svg viewBox="0 0 84 60" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="8" width="80" height="50" rx="6" fill="#fffdf8" stroke="#c89b54" stroke-width="1.8"/>
        <rect x="2" y="8" width="80" height="11.5" rx="5" fill="#0d623c"/>
        <text x="42" y="16" text-anchor="middle" font-size="6.5" font-weight="800" fill="#fff">sin²α + cos²α = 1</text>
        <line x1="16" y1="39" x2="68" y2="39" stroke="#64748b" stroke-width="0.9"/>
        <line x1="42" y1="55" x2="42" y2="23" stroke="#64748b" stroke-width="0.9"/>
        <circle cx="42" cy="39" r="14" fill="none" stroke="#0d623c" stroke-width="1.6"/>
        <line x1="42" y1="39" x2="52" y2="29" stroke="#b22830" stroke-width="1.8"/>
        <line x1="52" y1="29" x2="52" y2="39" stroke="#d97706" stroke-width="1.3" stroke-dasharray="2 1.5"/>
        <circle cx="52" cy="29" r="2.2" fill="#b22830"/>
        <text x="61" y="34" font-size="6.5" font-weight="700" fill="#b22830">M(α)</text>
      </svg>
    `,
  },
];

/**
 * SVG Ông già Noel vác túi quà kiến thức Toán học trực quan (Bảng biến thiên, Đồ thị, Oxyz, Tích phân)
 * Mặc định hướng mặt sang PHẢI (khi đi sang trái sẽ lật container bằng scaleX(-1))
 */
function renderWalkingSantaSvg() {
  return `
    <svg viewBox="0 0 220 165" width="166" height="124" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="xmas-santa-svg">
      <defs>
        <linearGradient id="xmSackGrad" x1="10" y1="55" x2="105" y2="138" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e3b778"/>
          <stop offset="55%" stop-color="#c38e4d"/>
          <stop offset="100%" stop-color="#8b5a2b"/>
        </linearGradient>
        <linearGradient id="xmCoatGrad" x1="95" y1="65" x2="165" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#dc2626"/>
          <stop offset="65%" stop-color="#b22830"/>
          <stop offset="100%" stop-color="#7f1d1d"/>
        </linearGradient>
        <linearGradient id="xmHatGrad" x1="92" y1="12" x2="155" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ef4444"/>
          <stop offset="100%" stop-color="#991b1b"/>
        </linearGradient>
        <filter id="xmSoftShadow" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#2d1e17" flood-opacity="0.28"/>
        </filter>
      </defs>

      <!-- Bóng đổ dưới chân -->
      <ellipse cx="114" cy="154" rx="68" ry="7" fill="#2d1e17" fill-opacity="0.22"/>

      <g class="xmas-santa-bob" filter="url(#xmSoftShadow)">
        <!-- ================================================================
             1. TÚI QUÀ KHỔNG LỒ ĐẦY KIẾN THỨC TOÁN TRỰC QUAN SAU LƯNG
             ================================================================ -->
        <g class="xmas-sack-sway">
          <!-- Thẻ 1 nhô ra khỏi miệng túi: ĐỒ THỊ HÀM BẬC 3 -->
          <g transform="translate(18 14) rotate(-14)">
            <rect x="0" y="0" width="46" height="36" rx="5" fill="#fffdf7" stroke="#b22830" stroke-width="1.8"/>
            <rect x="0" y="0" width="46" height="8" rx="4" fill="#166534"/>
            <text x="23" y="6" text-anchor="middle" font-size="5.3" font-weight="800" fill="#fff">ĐỒ THỊ</text>
            <line x1="6" y1="26" x2="40" y2="26" stroke="#64748b" stroke-width="0.9"/>
            <line x1="22" y1="33" x2="22" y2="11" stroke="#64748b" stroke-width="0.9"/>
            <path d="M8 32 C13 13, 19 13, 23 23 C27 33, 33 32, 38 13" stroke="#b22830" stroke-width="2" fill="none" stroke-linecap="round"/>
            <circle cx="15.5" cy="17.5" r="1.8" fill="#f1bc7a" stroke="#b22830" stroke-width="0.9"/>
            <circle cx="30.5" cy="29.5" r="1.8" fill="#f1bc7a" stroke="#b22830" stroke-width="0.9"/>
          </g>

          <!-- Thẻ 2 nhô ra khỏi miệng túi: BẢNG BIẾN THIÊN -->
          <g transform="translate(52 10) rotate(9)">
            <rect x="0" y="0" width="52" height="38" rx="5" fill="#fffdf7" stroke="#c89b54" stroke-width="1.8"/>
            <rect x="0" y="0" width="52" height="8.5" rx="4" fill="#b22830"/>
            <text x="26" y="6.3" text-anchor="middle" font-size="5" font-weight="800" fill="#fff">BẢNG BIẾN THIÊN</text>
            <line x1="11" y1="9" x2="11" y2="36" stroke="#7c5b46" stroke-width="0.8"/>
            <line x1="3" y1="18" x2="49" y2="18" stroke="#7c5b46" stroke-width="0.8"/>
            <line x1="3" y1="26" x2="49" y2="26" stroke="#7c5b46" stroke-width="0.8"/>
            <text x="7" y="15.5" text-anchor="middle" font-size="5.5" font-style="italic" font-weight="700" fill="#2d1e17">x</text>
            <text x="7" y="24" text-anchor="middle" font-size="5.5" font-style="italic" font-weight="700" fill="#2d1e17">y'</text>
            <text x="7" y="34" text-anchor="middle" font-size="5.5" font-style="italic" font-weight="700" fill="#2d1e17">y</text>
            <text x="19" y="24" font-size="6.2" font-weight="800" fill="#15803d">+</text>
            <text x="26" y="24" font-size="5.5" font-weight="700" fill="#2d1e17">0</text>
            <text x="32" y="24" font-size="6.5" font-weight="800" fill="#dc2626">−</text>
            <text x="39" y="24" font-size="5.5" font-weight="700" fill="#2d1e17">0</text>
            <text x="44" y="24" font-size="6.2" font-weight="800" fill="#15803d">+</text>
            <path d="M14 34 L25 28.5 L36 34 L47 28.5" stroke="#b22830" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          </g>

          <!-- Thẻ 3 nhô bên trái: HÌNH CHÓP Oxyz + TÍCH PHÂN -->
          <g transform="translate(8 42) rotate(-22)">
            <rect x="0" y="0" width="34" height="30" rx="5" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.6"/>
            <text x="17" y="11" text-anchor="middle" font-size="7.5" font-weight="900" fill="#1e3a8a">∫ f(x)</text>
            <polygon points="17,13 9,26 25,26" fill="#93c5fd" fill-opacity="0.5" stroke="#1d4ed8" stroke-width="1.2"/>
          </g>

          <!-- Thân túi quà bầu bĩnh -->
          <path d="M98 64 C84 52, 46 52, 26 66 C8 79, 8 112, 26 128 C44 143, 86 142, 102 124 C112 112, 110 78, 98 64 Z"
                fill="url(#xmSackGrad)" stroke="#5c3a1e" stroke-width="2.2"/>
          <!-- Nếp nhăn túi vải -->
          <path d="M40 76 C58 84, 78 86, 94 78" stroke="#7c4d24" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
          <path d="M32 104 C54 112, 76 112, 92 102" stroke="#7c4d24" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
          <!-- Dây buộc miệng túi màu đỏ vàng -->
          <path d="M96 63 C102 68, 106 76, 102 82" stroke="#b22830" stroke-width="4" stroke-linecap="round"/>
          <circle cx="98" cy="70" r="3.5" fill="#f1bc7a" stroke="#b22830" stroke-width="1.2"/>
          <!-- Huy hiệu Toán nhỏ trên thân túi -->
          <circle cx="56" cy="102" r="14" fill="#fffdf7" fill-opacity="0.92" stroke="#8b5a2b" stroke-width="1.4"/>
          <text x="56" y="106" text-anchor="middle" font-size="10.5" font-weight="900" fill="#b22830">π·∑·∫</text>
        </g>

        <!-- ================================================================
             2. ĐÔI ỦNG ĐI BỘ (NHỊP CHÂN LUÂN PHIÊN)
             ================================================================ -->
        <!-- Chân sau -->
        <g class="xmas-boot-l">
          <path d="M104 128 L96 145 C93 151, 98 155, 110 155 L120 155 C124 155, 125 150, 121 146 L116 142 L117 128 Z"
                fill="#4a2c18" stroke="#26140a" stroke-width="2"/>
          <path d="M99 149 L119 149" stroke="#f1bc7a" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
        </g>
        <!-- Chân trước -->
        <g class="xmas-boot-r">
          <path d="M132 128 L138 145 C140 151, 146 155, 158 155 L167 155 C171 155, 171 149, 166 145 L157 141 L148 126 Z"
                fill="#5c361d" stroke="#26140a" stroke-width="2"/>
          <path d="M142 149 L164 149" stroke="#f1bc7a" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
        </g>

        <!-- ================================================================
             3. THÂN ÁO ĐỎ NOEL + THẮT LƯNG VÀNG
             ================================================================ -->
        <path d="M94 74 C90 100, 92 124, 102 134 L156 134 C166 122, 166 96, 156 74 Z"
              fill="url(#xmCoatGrad)" stroke="#6b1118" stroke-width="2"/>
        <!-- Thắt lưng đen + khóa vàng -->
        <path d="M94 106 Q128 113 161 106 L160 116 Q128 123 95 116 Z" fill="#231812"/>
        <rect x="128" y="106" width="16" height="14" rx="3" fill="#f1bc7a" stroke="#7c4d12" stroke-width="1.8"/>
        <rect x="132" y="110" width="8" height="6" rx="1" fill="#231812"/>
        <!-- Viền bông trắng gấu áo -->
        <path d="M96 131 Q110 125 122 132 Q134 126 146 132 Q156 126 162 132 Q156 141 144 139 Q130 142 116 139 Q102 142 96 131 Z"
              fill="#ffffff" stroke="#e2d8cc" stroke-width="1.5"/>

        <!-- ================================================================
             4. CÁNH TAY TRƯỚC ÔM HỘP QUÀ TOÁN HỌC
             ================================================================ -->
        <path d="M148 82 C164 86, 172 98, 176 106" stroke="#b22830" stroke-width="15" stroke-linecap="round"/>
        <circle cx="174" cy="104" r="7.5" fill="#ffffff" stroke="#e2d8cc" stroke-width="1.4"/>
        <!-- Bàn tay găng ấm -->
        <circle cx="182" cy="104" r="6.8" fill="#fed7aa" stroke="#c2835b" stroke-width="1.4"/>

        <!-- Hộp quà xanh nhỏ trên tay (có công thức f(x)) -->
        <g transform="translate(178 76) rotate(6)">
          <rect x="0" y="6" width="30" height="25" rx="3.5" fill="#15803d" stroke="#0c4a26" stroke-width="1.6"/>
          <rect x="12" y="6" width="6" height="25" fill="#f1bc7a"/>
          <rect x="0" y="15" width="30" height="5" fill="#f1bc7a"/>
          <!-- Nơ đỏ -->
          <path d="M15 6 C9 -1, 4 3, 10 7 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"/>
          <path d="M15 6 C21 -1, 26 3, 20 7 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"/>
          <circle cx="15" cy="6.5" r="2.6" fill="#ef4444"/>
          <text x="15" y="25.5" text-anchor="middle" font-size="6.8" font-weight="900" fill="#ffffff">f(x)</text>
        </g>

        <!-- Cánh tay nắm dây túi -->
        <path d="M110 82 C100 84, 96 78, 98 70" stroke="#b22830" stroke-width="13" stroke-linecap="round"/>
        <circle cx="99" cy="70" r="6.2" fill="#ffffff" stroke="#e2d8cc" stroke-width="1.3"/>
        <circle cx="96" cy="67" r="5.5" fill="#fed7aa" stroke="#c2835b" stroke-width="1.3"/>

        <!-- ================================================================
             5. KHUÔN MẶT HIỀN HẬU, KÍNH TRÒN, RÂU TRẮNG & MŨ NOEL
             ================================================================ -->
        <!-- Đầu & mặt -->
        <circle cx="132" cy="54" r="23" fill="#fed7aa" stroke="#c2835b" stroke-width="1.6"/>
        <!-- Tai -->
        <circle cx="109" cy="55" r="5.2" fill="#fdba74" stroke="#c2835b" stroke-width="1.3"/>
        <!-- Râu trắng bồng bềnh -->
        <path d="M111 58 C108 77, 120 93, 136 93 C152 93, 161 78, 156 58 C150 64, 142 66, 134 65 C124 65, 117 63, 111 58 Z"
              fill="#ffffff" stroke="#e5ddd3" stroke-width="1.5"/>
        <!-- Ria mép -->
        <path d="M136 62 C128 58, 118 62, 118 68 C124 70, 132 69, 137 65 C142 69, 151 70, 156 67 C155 61, 145 58, 136 62 Z"
              fill="#ffffff" stroke="#e2d8cc" stroke-width="1.2"/>
        <!-- Miệng cười -->
        <path d="M132 70 Q137 76 142 70" stroke="#b22830" stroke-width="2" stroke-linecap="round" fill="#fca5a5"/>
        <!-- Má hồng -->
        <ellipse cx="123" cy="60" rx="4.2" ry="2.6" fill="#fb7185" fill-opacity="0.5"/>
        <ellipse cx="149" cy="60" rx="4.2" ry="2.6" fill="#fb7185" fill-opacity="0.5"/>
        <!-- Mũi tròn ửng hồng -->
        <ellipse cx="138" cy="58.5" rx="5.2" ry="4" fill="#f87171" stroke="#dc2626" stroke-width="1"/>
        <ellipse cx="139.5" cy="57.2" rx="1.7" ry="1.1" fill="#ffffff" fill-opacity="0.7"/>
        <!-- Đôi mắt vui tươi -->
        <circle cx="127" cy="51.5" r="2.6" fill="#1e293b"/>
        <circle cx="127.8" cy="50.7" r="0.9" fill="#ffffff"/>
        <circle cx="145" cy="51.5" r="2.6" fill="#1e293b"/>
        <circle cx="145.8" cy="50.7" r="0.9" fill="#ffffff"/>
        <!-- Kính gọng vàng thầy giáo Noel -->
        <circle cx="127" cy="52" r="6.2" fill="#ffffff" fill-opacity="0.22" stroke="#53382c" stroke-width="1.5"/>
        <circle cx="145" cy="52" r="6.2" fill="#ffffff" fill-opacity="0.22" stroke="#53382c" stroke-width="1.5"/>
        <line x1="133.2" y1="52" x2="138.8" y2="52" stroke="#53382c" stroke-width="1.5"/>
        <line x1="120.8" y1="52" x2="111" y2="53.5" stroke="#53382c" stroke-width="1.4"/>
        <!-- Lông mày trắng -->
        <path d="M122 43.5 Q127 40.5 132 43.5" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        <path d="M140 43.5 Q145 40.5 150 43.5" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>

        <!-- Mũ Ông già Noel có quả bông lúc lắc -->
        <path d="M108 38 C112 16, 138 11, 154 22 C164 29, 169 38, 173 43 C162 41, 155 37, 152 38 Z"
              fill="url(#xmHatGrad)" stroke="#7f1d1d" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- Viền mũ trắng -->
        <rect x="105" y="32" width="52" height="11" rx="5.5" fill="#ffffff" stroke="#e2d8cc" stroke-width="1.4"/>
        <!-- Quả bông trắng cuối mũ -->
        <g class="xmas-hat-pom">
          <circle cx="174" cy="43" r="6.5" fill="#ffffff" stroke="#e2d8cc" stroke-width="1.4"/>
        </g>
      </g>
    </svg>
  `;
}

/**
 * Đèn dây Giáng sinh lấp lánh nhẹ dưới thanh Header
 */
export function renderChristmasGarlandHtml() {
  const colors = ['#f1bc7a', '#ef4444', '#22c55e', '#38bdf8', '#fbbf24', '#fb7185'];
  const count = 24;
  const bulbs = Array.from({ length: count }, (_, i) => {
    const color = colors[i % colors.length];
    const delay = ((i * 0.27) % 2.4).toFixed(2);
    return `
      <span class="xmas-bulb-wrap">
        <span class="xmas-bulb-cap"></span>
        <span class="xmas-bulb" style="background:${color};box-shadow:0 0 8px ${color};animation-delay:${delay}s;"></span>
      </span>
    `;
  }).join('');

  return `
    <div class="xmas-garland-bar" aria-hidden="true">
      <div class="xmas-garland-wire"></div>
      <div class="xmas-garland-bulbs">${bulbs}</div>
    </div>
  `;
}

/**
 * Mũ Ông già Noel mini đội khéo trên góc logo Space X Math
 */
export function renderSantaHatBadgeSvg(size = 30) {
  return `
    <svg width="${size}" height="${Math.round(size * 0.85)}" viewBox="0 0 44 38" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="xmas-logo-hat">
      <path d="M5 27 C9 9, 25 5, 36 14 C39 17, 40 20, 41 23 C33 21, 28 21, 25 25 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="3" y="23" width="26" height="7.5" rx="3.8" transform="rotate(-7 3 23)" fill="#ffffff" stroke="#e2d8cc" stroke-width="1.3"/>
      <circle cx="40" cy="23.5" r="4.5" fill="#ffffff" stroke="#e2d8cc" stroke-width="1.3"/>
    </svg>
  `;
}

/**
 * Xe tuần lộc Ông già Noel bay lướt nhẹ trên bầu trời Hero Banner trang chủ
 */
export function renderChristmasHeroSleighHtml() {
  return `
    <div class="xmas-hero-sleigh" aria-hidden="true">
      <svg width="210" height="58" viewBox="0 0 210 58" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Dải sao bụi vàng phía sau xe -->
        <circle cx="8" cy="36" r="1.6" fill="#fde68a" opacity="0.6"/>
        <circle cx="19" cy="30" r="2.2" fill="#f1bc7a" opacity="0.75"/>
        <circle cx="30" cy="38" r="1.5" fill="#fffbeb" opacity="0.8"/>
        <!-- Xe trượt tuyết & Ông già Noel -->
        <path d="M36 44 C56 46, 86 46, 102 39" stroke="#f1bc7a" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M44 37 L54 44 M82 37 L88 43" stroke="#f1bc7a" stroke-width="2" stroke-linecap="round"/>
        <path d="M42 27 C42 36, 52 39, 76 39 C88 39, 95 34, 96 27 L86 27 C84 32, 76 32, 72 28 L42 27 Z" fill="#dc2626" stroke="#f1bc7a" stroke-width="1.4"/>
        <!-- Túi quà trên xe có chữ π -->
        <circle cx="56" cy="24" r="9" fill="#d49b54" stroke="#f1bc7a" stroke-width="1.2"/>
        <text x="56" y="27.5" text-anchor="middle" font-size="9" font-weight="900" fill="#7f1d1d">π</text>
        <!-- Ông già Noel ngồi lái -->
        <circle cx="75" cy="22" r="5" fill="#fed7aa"/>
        <path d="M70 20 C72 13, 80 13, 83 18 Z" fill="#dc2626"/>
        <circle cx="83" cy="18" r="2" fill="#ffffff"/>
        <!-- Dây cương vàng -->
        <path d="M84 26 Q114 33 145 25" stroke="#f1bc7a" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.85"/>
        <path d="M84 28 Q134 38 182 26" stroke="#f1bc7a" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.75"/>
        <!-- Tuần lộc 1 -->
        <g transform="translate(132 14)">
          <ellipse cx="14" cy="17" rx="9" ry="4.5" fill="#f6d3a5"/>
          <path d="M20 15 L25 9 L29 10 L26 14" fill="#f6d3a5"/>
          <path d="M24 9 L22 3 M25 8 L28 4" stroke="#fde68a" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="29.5" cy="10.2" r="1.5" fill="#ef4444"/>
          <path d="M9 20 L5 28 M13 21 L12 29 M18 20 L22 27 M21 19 L27 25" stroke="#f6d3a5" stroke-width="1.8" stroke-linecap="round"/>
        </g>
        <!-- Tuần lộc 2 mũi đỏ Rudolph -->
        <g transform="translate(172 10)">
          <ellipse cx="14" cy="17" rx="9.5" ry="4.6" fill="#fde68a"/>
          <path d="M21 15 L26 9 L30 10 L27 14" fill="#fde68a"/>
          <path d="M25 9 L23 2 M26 8 L30 3" stroke="#fffbeb" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="31" cy="10.2" r="2.1" fill="#ef4444"/>
          <circle cx="31" cy="10.2" r="4.5" fill="#ef4444" fill-opacity="0.3"/>
          <path d="M9 20 L4 28 M13 21 L12 29 M18 20 L23 27 M21 19 L28 24" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>
        </g>
      </svg>
    </div>
  `;
}

/**
 * Nút Bật/Tắt hiệu ứng Giáng sinh (gọn đẹp trên Header)
 */
export function renderChristmasToggleBtn(variant = 'header') {
  const on = isChristmasEnabled();
  if (variant === 'landing') {
    return `
      <button
        type="button"
        data-xmas-toggle
        onclick="window.SpaceXApp.toggleChristmasTheme()"
        title="Bật hoặc tắt hiệu ứng tuyết rơi & Ông già Noel"
        class="inline-flex items-center gap-1 h-8 px-2.5 rounded-[3px] bg-white/14 hover:bg-white/25 text-[#fde68a] border border-[#f1bc7a]/40 text-[11px] font-extrabold uppercase tracking-wide transition cursor-pointer"
      >
        <span>❄️</span>
        <span data-xmas-label>${on ? 'Noel: Bật' : 'Noel: Tắt'}</span>
      </button>
    `;
  }
  return `
    <button
      type="button"
      data-xmas-toggle
      onclick="window.SpaceXApp.toggleChristmasTheme()"
      title="Bật hoặc tắt hiệu ứng tuyết rơi & Ông già Noel"
      class="btn bg-white/15 hover:bg-white/25 text-[#fde68a] border border-[#f1bc7a]/40 text-xs font-bold"
    >
      <span>❄️</span>
      <span class="hidden sm:inline" data-xmas-label>${on ? 'Noel: Bật' : 'Noel: Tắt'}</span>
    </button>
  `;
}

export function isChristmasEnabled() {
  return XmasState.enabled;
}

function renderGlobalSkySleighSvg() {
  return `
    <svg width="230" height="66" viewBox="0 0 230 66" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="xmas-sky-sleigh-svg">
      <!-- Bụi sao vàng & ký hiệu toán nhỏ lấp lánh phía sau -->
      <circle cx="8" cy="40" r="1.8" fill="#fde68a" opacity="0.65"/>
      <circle cx="20" cy="32" r="2.4" fill="#f1bc7a" opacity="0.8"/>
      <circle cx="32" cy="43" r="1.7" fill="#fffbeb" opacity="0.85"/>
      <text x="16" y="24" font-size="9" font-weight="800" fill="#fde68a" opacity="0.85">∫</text>
      <text x="29" y="54" font-size="8" font-weight="800" fill="#bae6fd" opacity="0.8">π</text>

      <!-- Thanh trượt vàng của xe -->
      <path d="M40 50 C64 52, 98 52, 114 43" stroke="#f1bc7a" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M49 42 L59 50 M90 42 L97 48" stroke="#f1bc7a" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Thân xe trượt tuyết đỏ đô viền vàng -->
      <path d="M46 31 C46 41, 58 44, 84 44 C98 44, 106 38, 107 30 L96 30 C94 36, 84 36, 79 31 L46 31 Z" fill="#dc2626" stroke="#f1bc7a" stroke-width="1.6"/>

      <!-- Túi quà kiến thức Toán sau xe có thẻ đồ thị nhỏ -->
      <g transform="translate(51 11) rotate(-10)">
        <rect x="0" y="0" width="22" height="16" rx="2.5" fill="#fffdf7" stroke="#f1bc7a" stroke-width="1.2"/>
        <path d="M3 13 C7 3, 12 3, 15 9 C17 13, 19 10, 20 3" stroke="#b22830" stroke-width="1.5" fill="none"/>
      </g>
      <circle cx="62" cy="27" r="10.5" fill="#d49b54" stroke="#f1bc7a" stroke-width="1.3"/>
      <text x="62" y="31" text-anchor="middle" font-size="9.5" font-weight="900" fill="#7f1d1d">f(x)</text>

      <!-- Ông già Noel ngồi lái vẫy tay -->
      <circle cx="84" cy="24" r="5.6" fill="#fed7aa"/>
      <path d="M78 27 C79 33, 88 33, 90 27 Z" fill="#ffffff"/>
      <path d="M78 21 C80 13, 89 13, 93 19 Z" fill="#dc2626"/>
      <rect x="77" y="19.5" width="13" height="2.8" rx="1.4" fill="#ffffff"/>
      <circle cx="93.5" cy="19" r="2.2" fill="#ffffff"/>

      <!-- Dây cương lấp lánh -->
      <path d="M93 29 Q126 37 160 28" stroke="#f1bc7a" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.9"/>
      <path d="M93 31 Q148 42 198 28" stroke="#fde68a" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.8"/>

      <!-- Tuần lộc 1 -->
      <g transform="translate(144 16)">
        <ellipse cx="15" cy="19" rx="10" ry="5" fill="#f6d3a5"/>
        <path d="M22 17 L27 10 L32 11 L29 16" fill="#f6d3a5"/>
        <path d="M26 10 L24 3 M28 9 L31 4" stroke="#fde68a" stroke-width="1.3" stroke-linecap="round"/>
        <circle cx="32.5" cy="11.2" r="1.6" fill="#ef4444"/>
        <path d="M10 22 L5 31 M14 23 L13 32 M19 22 L24 30 M23 21 L29 27" stroke="#f6d3a5" stroke-width="2" stroke-linecap="round"/>
      </g>
      <!-- Tuần lộc đầu đàn mũi đỏ phát sáng Rudolph -->
      <g transform="translate(186 11)">
        <ellipse cx="15" cy="19" rx="10.5" ry="5.2" fill="#fde68a"/>
        <path d="M23 17 L28 10 L33 11 L30 16" fill="#fde68a"/>
        <path d="M27 10 L25 2 M29 9 L33 3" stroke="#fffbeb" stroke-width="1.4" stroke-linecap="round"/>
        <circle cx="34" cy="11.2" r="2.3" fill="#ef4444"/>
        <circle cx="34" cy="11.2" r="5.5" fill="#ef4444" fill-opacity="0.35"/>
        <path d="M10 22 L4 31 M14 23 L13 32 M20 22 L25 30 M23 21 L31 26" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>
      </g>
    </svg>
  `;
}

function loadSavedPreference() {
  // Luôn mặc định BẬT hiệu ứng Giáng sinh trừ khi người dùng tự bấm nút Tắt
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'off') return false;
  } catch {
    // ignore
  }
  return true;
}

function createFlake(randomY = false) {
  const w = XmasState.width || window.innerWidth || 1280;
  const h = XmasState.height || window.innerHeight || 800;
  const focus = XmasState.isExamFocus;

  // Khi đang làm bài thi: tuyết vẫn rơi thơ mộng quanh 2 bên trời đêm và rải nhẹ toàn màn hình
  let x = Math.random() * w;
  if (focus && Math.random() < 0.62) {
    x = Math.random() < 0.5 ? Math.random() * (w * 0.22) : w - Math.random() * (w * 0.22);
  }

  const layer = Math.random(); // 0..1 độ sâu
  return {
    x,
    y: randomY ? Math.random() * h : -12 - Math.random() * 40,
    r: focus ? 1.5 + layer * 2.5 : 1.6 + layer * 3.4,
    vy: (focus ? 20 : 28) + layer * (focus ? 26 : 44),
    vx: -10 + Math.random() * 20,
    phase: Math.random() * Math.PI * 2,
    swayAmp: 12 + Math.random() * 22,
    swayFreq: 0.65 + Math.random() * 0.95,
    alpha: (focus ? 0.36 : 0.52) + layer * (focus ? 0.36 : 0.44),
    isCrystal: layer > (focus ? 0.8 : 0.72),
    rot: Math.random() * Math.PI,
    rotSpeed: (-0.6 + Math.random() * 1.2) * 0.9,
  };
}

function rebuildFlakes() {
  const w = window.innerWidth || 1280;
  const isMobile = w < 640;
  const targetCount = XmasState.isExamFocus ? (isMobile ? 20 : 38) : isMobile ? 40 : 78;
  XmasState.flakes = Array.from({ length: targetCount }, () => createFlake(true));
}

function resizeCanvas() {
  if (!XmasState.canvas || !XmasState.ctx) return;
  const w = window.innerWidth || 1280;
  const h = window.innerHeight || 800;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  XmasState.width = w;
  XmasState.height = h;
  XmasState.canvas.width = Math.round(w * dpr);
  XmasState.canvas.height = Math.round(h * dpr);
  XmasState.canvas.style.width = `${w}px`;
  XmasState.canvas.style.height = `${h}px`;
  XmasState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawCrystalFlake(ctx, x, y, r, rot, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = `rgba(147, 197, 253, ${(alpha * 0.48).toFixed(2)})`;
  ctx.lineWidth = Math.max(1.4, r * 0.42);
  ctx.lineCap = 'round';
  const arm = r * 1.45;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    ctx.stroke();
    ctx.rotate(Math.PI / 3);
  }
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
  ctx.lineWidth = Math.max(0.8, r * 0.24);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    ctx.stroke();
    ctx.rotate(Math.PI / 3);
  }
  ctx.restore();
}

function spawnMathGiftFromSack() {
  if (!XmasState.giftsLayerEl || !XmasState.enabled) return;
  const card = MATH_GIFT_CARDS[XmasState.giftSeq % MATH_GIFT_CARDS.length];
  XmasState.giftSeq += 1;

  // Vị trí miệng túi quà theo hướng Ông già Noel đang đi
  const santaWidth = XmasState.isExamFocus ? 114 : window.innerWidth < 640 ? 124 : 166;
  const sackOffsetX = XmasState.santaDir === 1 ? santaWidth * 0.28 : santaWidth * 0.72;
  const startX = Math.max(12, Math.min((XmasState.width || 1280) - 86, XmasState.santaX + sackOffsetX - 36));
  const driftX = (Math.random() - 0.5) * 44;

  const el = document.createElement('div');
  el.className = `xmas-floating-gift${XmasState.isExamFocus ? ' is-subtle' : ''}`;
  el.style.left = `${Math.round(startX)}px`;
  el.style.setProperty('--xmas-drift-x', `${Math.round(driftX)}px`);
  el.innerHTML = card.svg;

  XmasState.giftsLayerEl.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 4300);
}

function showBriefCheerTip() {
  if (!XmasState.tipEl || XmasState.isExamFocus || !XmasState.enabled) return;
  const text = MATH_CHEER_TIPS[XmasState.tipSeq % MATH_CHEER_TIPS.length];
  XmasState.tipSeq += 1;
  XmasState.tipEl.textContent = text;
  XmasState.tipEl.classList.add('is-visible');
  setTimeout(() => {
    XmasState.tipEl?.classList.remove('is-visible');
  }, 2800);
}

function updateSanta(now, dtSec) {
  if (!XmasState.santaEl || !XmasState.santaFlipEl) return;
  const w = XmasState.width || window.innerWidth || 1280;
  const santaWidth = XmasState.isExamFocus ? 132 : w < 640 ? 126 : 166;
  const minX = 10;
  const maxX = Math.max(minX + 40, w - santaWidth - 16);

  const isPaused = now < XmasState.santaPausedUntil;
  if (!isPaused) {
    const speed = XmasState.isExamFocus ? 32 : w < 640 ? 38 : 56;
    XmasState.santaX += XmasState.santaDir * speed * dtSec;

    if (XmasState.santaX >= maxX) {
      XmasState.santaX = maxX;
      XmasState.santaDir = -1;
      XmasState.santaPausedUntil = now + 750;
    } else if (XmasState.santaX <= minX) {
      XmasState.santaX = minX;
      XmasState.santaDir = 1;
      XmasState.santaPausedUntil = now + 750;
    }

    // Thỉnh thoảng dừng nhẹ vẫy tay và thả 1 thẻ kiến thức Toán (ngoài phòng thi)
    if (!XmasState.isExamFocus && now >= XmasState.nextPauseAt) {
      XmasState.santaPausedUntil = now + 2000;
      XmasState.nextPauseAt = now + 11000 + Math.random() * 5000;
      spawnMathGiftFromSack();
      showBriefCheerTip();
    }
  }

  XmasState.santaEl.classList.toggle('is-paused', isPaused);
  XmasState.santaEl.style.transform = `translate3d(${XmasState.santaX.toFixed(1)}px, 0, 0)`;
  XmasState.santaFlipEl.style.transform = XmasState.santaDir === 1 ? 'scaleX(1)' : 'scaleX(-1)';

  // Thả thẻ kiến thức Toán (Bảng biến thiên, Đồ thị, Oxyz, Tích phân...) đều đặn từ túi quà
  if (now >= XmasState.nextGiftAt) {
    spawnMathGiftFromSack();
    XmasState.nextGiftAt = now + (XmasState.isExamFocus ? 5200 : 3000 + Math.random() * 1200);
  }

  // Di chuyển xe tuần lộc Ông già Noel lướt qua bầu trời đêm trên toàn bộ web
  if (XmasState.sleighEl && XmasState.sleighFlipEl) {
    const sleighSpeed = XmasState.isExamFocus ? 42 : 64;
    XmasState.sleighX += XmasState.sleighDir * sleighSpeed * dtSec;
    if (XmasState.sleighDir === 1 && XmasState.sleighX > w + 260) {
      XmasState.sleighDir = -1;
      XmasState.sleighBaseY = XmasState.isExamFocus ? 106 : 112 + Math.random() * 90;
    } else if (XmasState.sleighDir === -1 && XmasState.sleighX < -280) {
      XmasState.sleighDir = 1;
      XmasState.sleighBaseY = XmasState.isExamFocus ? 106 : 112 + Math.random() * 90;
    }
    const waveY = Math.sin(now * 0.0014) * 14;
    const tilt = Math.cos(now * 0.0014) * 3 * XmasState.sleighDir;
    XmasState.sleighEl.style.transform = `translate3d(${XmasState.sleighX.toFixed(1)}px, ${(XmasState.sleighBaseY + waveY).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
    XmasState.sleighFlipEl.style.transform = XmasState.sleighDir === 1 ? 'scaleX(1)' : 'scaleX(-1)';
  }
}

function tick(now) {
  if (!XmasState.enabled) {
    XmasState.rafId = null;
    return;
  }
  XmasState.rafId = requestAnimationFrame(tick);

  if (document.visibilityState === 'hidden') {
    XmasState.lastTs = now;
    return;
  }

  const dtSec = XmasState.lastTs ? Math.min(0.05, Math.max(0.001, (now - XmasState.lastTs) / 1000)) : 0.016;
  XmasState.lastTs = now;

  // 1. Vẽ tuyết rơi trên Canvas
  const ctx = XmasState.ctx;
  if (ctx) {
    const w = XmasState.width;
    const h = XmasState.height;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < XmasState.flakes.length; i++) {
      const f = XmasState.flakes[i];
      f.y += f.vy * dtSec;
      f.phase += f.swayFreq * dtSec;
      f.x += (f.vx + Math.sin(f.phase) * f.swayAmp) * dtSec;
      f.rot += f.rotSpeed * dtSec;

      if (f.y > h + 14) {
        XmasState.flakes[i] = createFlake(false);
        continue;
      }
      if (f.x < -16) f.x = w + 12;
      else if (f.x > w + 16) f.x = -12;

      if (f.isCrystal) {
        drawCrystalFlake(ctx, f.x, f.y, f.r, f.rot, f.alpha);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
        ctx.fill();
        if (!XmasState.isExamFocus && f.r > 2.2) {
          ctx.strokeStyle = `rgba(148, 188, 232, ${(f.alpha * 0.42).toFixed(2)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
  }

  // 2. Di chuyển Ông già Noel & thả thẻ kiến thức Toán
  updateSanta(now, dtSec);
}

function syncDomState() {
  const overlay = document.getElementById('xmas-overlay-root');
  document.body.classList.toggle('xmas-disabled', !XmasState.enabled);
  document.body.classList.toggle('xmas-exam-focus', XmasState.isExamFocus);
  if (overlay) {
    overlay.style.display = XmasState.enabled ? '' : 'none';
  }
  document.querySelectorAll('[data-xmas-label]').forEach((el) => {
    el.textContent = XmasState.enabled ? 'Noel: Bật' : 'Noel: Tắt';
  });
}

function startLoop() {
  if (!XmasState.enabled || XmasState.rafId) return;
  XmasState.lastTs = performance.now();
  XmasState.rafId = requestAnimationFrame(tick);
}

function stopLoop() {
  if (XmasState.rafId) {
    cancelAnimationFrame(XmasState.rafId);
    XmasState.rafId = null;
  }
  if (XmasState.ctx) {
    XmasState.ctx.clearRect(0, 0, XmasState.width, XmasState.height);
  }
}

export function initChristmasTheme() {
  if (XmasState.initialized) return;
  XmasState.initialized = true;
  XmasState.enabled = loadSavedPreference();

  const overlay = document.createElement('div');
  overlay.id = 'xmas-overlay-root';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <canvas id="xmas-snow-canvas"></canvas>
    <div id="xmas-sleigh-stage">
      <div id="xmas-sky-sleigh">
        <div id="xmas-sky-sleigh-flip">
          ${renderGlobalSkySleighSvg()}
        </div>
      </div>
    </div>
    <div id="xmas-santa-stage">
      <div id="xmas-gifts-layer"></div>
      <div id="xmas-santa-walker">
        <div id="xmas-santa-tip"></div>
        <div id="xmas-santa-flip">
          ${renderWalkingSantaSvg()}
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  XmasState.canvas = document.getElementById('xmas-snow-canvas');
  XmasState.ctx = XmasState.canvas?.getContext('2d') || null;
  XmasState.santaEl = document.getElementById('xmas-santa-walker');
  XmasState.santaFlipEl = document.getElementById('xmas-santa-flip');
  XmasState.sleighEl = document.getElementById('xmas-sky-sleigh');
  XmasState.sleighFlipEl = document.getElementById('xmas-sky-sleigh-flip');
  XmasState.giftsLayerEl = document.getElementById('xmas-gifts-layer');
  XmasState.tipEl = document.getElementById('xmas-santa-tip');

  resizeCanvas();
  rebuildFlakes();

  const now = performance.now();
  XmasState.santaX = Math.min(120, Math.max(24, (XmasState.width || 1280) * 0.1));
  XmasState.sleighX = Math.min(260, Math.max(40, (XmasState.width || 1280) * 0.16));
  XmasState.sleighBaseY = 114;
  XmasState.nextPauseAt = now + 9000;
  XmasState.nextGiftAt = now + 500;

  window.addEventListener('resize', () => {
    resizeCanvas();
    rebuildFlakes();
  });

  syncDomState();
  if (XmasState.enabled) {
    startLoop();
  }
}

export function setChristmasRouteContext(hash = '') {
  const clean = String(hash || '').split('?')[0];
  const nextFocus = clean.startsWith('#/student/exam-take/');
  const changed = nextFocus !== XmasState.isExamFocus;
  XmasState.isExamFocus = nextFocus;
  if (changed) {
    rebuildFlakes();
    if (nextFocus && XmasState.tipEl) {
      XmasState.tipEl.classList.remove('is-visible');
    }
  }
  syncDomState();
}

export function toggleChristmasTheme() {
  XmasState.enabled = !XmasState.enabled;
  try {
    localStorage.setItem(STORAGE_KEY, XmasState.enabled ? 'on' : 'off');
  } catch {
    // ignore
  }
  syncDomState();
  if (XmasState.enabled) {
    resizeCanvas();
    rebuildFlakes();
    const now = performance.now();
    XmasState.nextGiftAt = now + 1200;
    startLoop();
  } else {
    stopLoop();
  }
  return XmasState.enabled;
}
