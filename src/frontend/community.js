/**
 * Cấu hình & các thành phần giao diện Cộng đồng Zalo + Trang chủ Công khai Space X Math
 * (Đổi link nhóm Zalo tại duy nhất hằng số ZALO_GROUP_URL bên dưới nếu cần sau này)
 */
export const ZALO_GROUP_URL = 'https://zalo.me/g/ow5tmp2mjni9wuupcmzc';
export const ZALO_GROUP_NAME = 'Cộng đồng Toán THPT – Space X Math';

/**
 * Biểu tượng Zalo vector sắc nét (không phụ thuộc ảnh ngoài)
 */
export function renderZaloIconSvg(size = 22, variant = 'badge') {
  if (variant === 'white') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="shrink-0">
        <path d="M24 5C12.95 5 4 12.82 4 22.47c0 5.38 2.81 10.18 7.21 13.38-.32 2.48-1.36 5.13-2.66 6.86-.24.32.04.76.43.69 3.55-.64 7.01-2.06 9.27-3.44 1.82.46 3.74.71 5.75.71 11.05 0 20-7.82 20-17.47C44 12.82 35.05 5 24 5Z" fill="#FFFFFF"/>
        <text x="24" y="28.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="13.5" fill="#0068FF" letter-spacing="-0.4">Zalo</text>
      </svg>
    `;
  }
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="shrink-0">
      <rect width="48" height="48" rx="14" fill="#0068FF"/>
      <path d="M24 9C15.16 9 8 15.17 8 22.78c0 4.24 2.22 8.03 5.72 10.56-.25 1.95-1.08 4.03-2.1 5.39-.19.25.03.6.34.54 2.8-.5 5.53-1.62 7.31-2.71 1.44.36 2.95.56 4.73.56 8.84 0 16-6.17 16-13.78C40 15.17 32.84 9 24 9Z" fill="#FFFFFF"/>
      <text x="24" y="27.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="11.2" fill="#0068FF" letter-spacing="-0.3">Zalo</text>
    </svg>
  `;
}

/**
 * Nút Zalo nổi ở góc dưới bên phải (chỉ hiển thị cho Khách & Học sinh ngoài phòng thi)
 */
export function renderFloatingZaloButton() {
  return `
    <a
      href="${ZALO_GROUP_URL}"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Tham gia nhóm Zalo Cộng đồng Space X Math"
      class="zalo-fab fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-full bg-[#0068FF] hover:bg-[#0052CC] text-white shadow-xl shadow-blue-600/35 border-2 border-white transition-all duration-200 hover:-translate-y-0.5"
    >
      <span class="relative flex items-center justify-center w-9 h-9 rounded-full bg-white/15">
        <span class="zalo-pulse-ring"></span>
        ${renderZaloIconSvg(26, 'white')}
      </span>
      <span class="hidden sm:flex flex-col leading-tight text-left pr-0.5">
        <span class="text-[10px] font-semibold text-blue-100 uppercase tracking-wide">Hỏi bài & Nhận đề</span>
        <span class="text-xs font-extrabold text-white">Nhóm Zalo miễn phí</span>
      </span>
    </a>
  `;
}

/**
 * Thẻ mời gọn lịch sự đặt dưới form Đăng nhập / Đăng ký
 */
export function renderAuthZaloCard(variant = 'auth') {
  const title =
    variant === 'forgot'
      ? 'Chưa có Mã VIP? Nhắn vào nhóm Zalo để được cấp nhanh'
      : 'Tham gia nhóm Zalo Cộng đồng Space X Math';
  const desc =
    variant === 'forgot'
      ? 'Hỗ trợ cấp lại mật khẩu, giải đáp bài tập & gửi bộ đề PDF mới miễn phí.'
      : 'Nhận file PDF đề ôn mới mỗi tuần, hỏi bài khó & hỗ trợ tài khoản 24/7.';

  return `
    <a
      href="${ZALO_GROUP_URL}"
      target="_blank"
      rel="noopener noreferrer"
      class="mt-4 flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white hover:bg-blue-50/70 border border-blue-200/80 shadow-sm transition group"
    >
      <div class="flex items-center gap-3 min-w-0">
        ${renderZaloIconSvg(38, 'badge')}
        <div class="min-w-0 text-left">
          <div class="text-xs font-extrabold text-slate-900 group-hover:text-[#0068FF] transition truncate">
            ${title}
          </div>
          <div class="text-[11px] text-slate-500 mt-0.5 leading-snug">
            ${desc}
          </div>
        </div>
      </div>
      <span class="shrink-0 px-3 py-1.5 rounded-lg bg-[#0068FF] text-white text-[11px] font-bold group-hover:bg-[#0052CC] transition">
        Vào ngay →
      </span>
    </a>
  `;
}

/**
 * Thẻ đồng hành Zalo dùng trên Dashboard học sinh & màn hình Kết quả bài thi
 */
export function renderZaloBannerCard({ compact = false, context = 'dashboard', wrongCount = 0 } = {}) {
  const isResult = context === 'result';
  const badge = isResult ? 'HỖ TRỢ GIẢI ĐÁP SAU BÀI THI' : 'CỘNG ĐỒNG HỌC TẬP MIỄN PHÍ';
  const heading = isResult
    ? wrongCount > 0
      ? `Bạn còn ${wrongCount} câu làm sai? Gửi ngay vào nhóm Zalo để được giải chi tiết!`
      : 'Làm bài cực tốt! Vào nhóm Zalo để nhận thêm bộ đề mới & file PDF luyện thi'
    : 'Vào nhóm Zalo Space X Math — Nhận đề PDF mới & hỏi bài khó mỗi ngày';
  const sub = isResult
    ? 'Chụp màn hình câu hỏi chưa hiểu gửi vào nhóm Zalo Cộng đồng — anh/thầy và các bạn sẽ hướng dẫn tận tình, đồng thời cập nhật đề ôn tập mới hàng tuần.'
    : 'Nơi tổng hợp bộ đề ôn thi Cuối HK1 & THPT Quốc gia mới nhất, giải đáp thắc mắc bài tập, chia sẻ mẹo giải nhanh và thông báo lịch thi thử.';

  return `
    <div class="rounded-2xl ${compact ? 'p-4' : 'p-5'} bg-gradient-to-r from-[#0068FF]/8 via-blue-50 to-indigo-50 border border-[#0068FF]/25 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-start sm:items-center gap-3.5 max-w-2xl">
        <div class="p-1 rounded-2xl bg-white shadow-sm border border-blue-100 shrink-0">
          ${renderZaloIconSvg(compact ? 38 : 44, 'badge')}
        </div>
        <div>
          <div class="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0068FF] bg-white/90 px-2.5 py-0.5 rounded-full border border-blue-200/80 mb-1">
            <span>●</span>
            <span>${badge}</span>
          </div>
          <div class="${compact ? 'text-sm' : 'text-base'} font-extrabold text-slate-900 leading-snug">
            ${heading}
          </div>
          <p class="text-xs text-slate-600 mt-1 leading-relaxed">
            ${sub}
          </p>
        </div>
      </div>
      <a
        href="${ZALO_GROUP_URL}"
        target="_blank"
        rel="noopener noreferrer"
        class="btn bg-[#0068FF] hover:bg-[#0052CC] text-white px-4 py-2.5 text-xs font-extrabold shadow-md shadow-blue-600/20 shrink-0"
      >
        ${renderZaloIconSvg(18, 'white')}
        <span>Tham gia nhóm Zalo →</span>
      </a>
    </div>
  `;
}

/**
 * Trang chủ Công khai (#/) theo phong cách EdTech hiện đại, chuyên nghiệp
 */
export function renderPublicLandingPage(stats = null, curriculum = null) {
  const s = stats || {
    publishedExams: 37,
    totalQuestions: 949,
    hk1Exams: 23,
    totalStudents: 17,
    grade12Chapters: 12,
    grade11Chapters: 13,
  };

  const hk1Chapter = (curriculum?.rawChapters || []).find((c) => Number(c.id) === 6 || /CUỐI HỌC KÌ/i.test(c.name || ''));
  const hk1Count = s.hk1Exams || 23;

  const hk1Chips = Array.from({ length: Math.min(12, hk1Count) }, (_, i) => {
    const num = i + 1;
    return `
      <button
        onclick="window.SpaceXApp.navigate('#/register')"
        class="px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-xs font-bold text-slate-700 hover:text-blue-700 transition flex items-center gap-1.5 shadow-sm"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
        <span>Đề số ${num}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="min-h-screen flex flex-col bg-white text-slate-900">
      <!-- 1. Sticky Top Header -->
      <header class="bg-white/95 backdrop-blur-md border-b border-slate-200/90 sticky top-0 z-30">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#/" class="flex items-center gap-3 no-underline">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-800 text-white font-black flex items-center justify-center text-sm shadow-md shadow-blue-600/25">
              SX
            </div>
            <div>
              <div class="font-extrabold text-slate-900 text-base leading-none tracking-tight">
                SPACE X <span class="text-blue-600">MATH</span>
              </div>
              <div class="text-[11px] font-medium text-slate-500 mt-1">
                Hệ thống luyện đề Toán THPT
              </div>
            </div>
          </a>

          <nav class="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <a href="#landing-tracks" onclick="document.getElementById('landing-tracks')?.scrollIntoView({behavior:'smooth'});return false;" class="hover:text-blue-700 transition">Lộ trình miễn phí</a>
            <a href="#landing-hk1" onclick="document.getElementById('landing-hk1')?.scrollIntoView({behavior:'smooth'});return false;" class="hover:text-blue-700 transition">Bộ ${hk1Count} đề HK1</a>
            <a href="#landing-features" onclick="document.getElementById('landing-features')?.scrollIntoView({behavior:'smooth'});return false;" class="hover:text-blue-700 transition">Ưu điểm</a>
            <a href="#landing-community" onclick="document.getElementById('landing-community')?.scrollIntoView({behavior:'smooth'});return false;" class="hover:text-[#0068FF] transition">Cộng đồng</a>
          </nav>

          <div class="flex items-center gap-2 sm:gap-2.5">
            <a
              href="${ZALO_GROUP_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0068FF]/10 hover:bg-[#0068FF] text-[#0068FF] hover:text-white text-xs font-extrabold transition"
            >
              ${renderZaloIconSvg(16, 'badge')}
              <span>Nhóm Zalo</span>
            </a>
            <button
              onclick="window.SpaceXApp.navigate('#/login')"
              class="btn btn-secondary text-xs font-bold px-3.5 py-2"
            >
              Đăng nhập
            </button>
            <button
              onclick="window.SpaceXApp.navigate('#/register')"
              class="btn bg-slate-900 hover:bg-blue-800 text-white text-xs font-extrabold px-4 py-2 shadow-sm"
            >
              Vào học →
            </button>
          </div>
        </div>
      </header>

      <!-- 2. Full-Width Cobalt-Blue Hero Band (phong cách cổng EdTech hiện đại) -->
      <section class="hero-grid-bg relative overflow-hidden py-7 sm:py-10">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <!-- Cột trái: Danh mục nhanh -->
            <aside class="lg:col-span-3 bg-white rounded-2xl shadow-xl shadow-blue-950/20 p-2.5 flex flex-col justify-between order-2 lg:order-1">
              <div class="divide-y divide-slate-100">
                <button onclick="window.SpaceXApp.navigate('#/register')" class="w-full text-left px-3.5 py-3 rounded-xl hover:bg-blue-50 transition flex items-center justify-between gap-2 group">
                  <span class="text-[13px] font-bold text-slate-800 group-hover:text-blue-700">Bộ ${hk1Count} Đề Cuối HK1 (Toán 12)</span>
                  <span class="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold shrink-0">HOT</span>
                </button>
                <button onclick="window.SpaceXApp.navigate('#/register')" class="w-full text-left px-3.5 py-3 rounded-xl hover:bg-blue-50 transition flex items-center justify-between gap-2 group">
                  <span class="text-[13px] font-semibold text-slate-700 group-hover:text-blue-700">Chuyên đề Toán 12 (SGK mới)</span>
                  <span class="text-slate-400 text-xs">›</span>
                </button>
                <button onclick="window.SpaceXApp.navigate('#/register')" class="w-full text-left px-3.5 py-3 rounded-xl hover:bg-blue-50 transition flex items-center justify-between gap-2 group">
                  <span class="text-[13px] font-semibold text-slate-700 group-hover:text-blue-700">Chuyên đề Toán 11 (${s.grade11Chapters} chương)</span>
                  <span class="text-slate-400 text-xs">›</span>
                </button>
                <button onclick="window.SpaceXApp.navigate('#/register')" class="w-full text-left px-3.5 py-3 rounded-xl hover:bg-blue-50 transition flex items-center justify-between gap-2 group">
                  <span class="text-[13px] font-semibold text-slate-700 group-hover:text-blue-700">Luyện 3 dạng thức Bộ GD&ĐT</span>
                  <span class="text-slate-400 text-xs">›</span>
                </button>
                <button onclick="window.SpaceXApp.navigate('#/register')" class="w-full text-left px-3.5 py-3 rounded-xl hover:bg-blue-50 transition flex items-center justify-between gap-2 group">
                  <span class="text-[13px] font-semibold text-slate-700 group-hover:text-blue-700">Bảng xếp hạng & Streak ngày</span>
                  <span class="text-slate-400 text-xs">›</span>
                </button>
              </div>
              <a
                href="${ZALO_GROUP_URL}"
                target="_blank"
                rel="noopener noreferrer"
                class="mt-2 px-3.5 py-2.5 rounded-xl bg-[#0068FF]/10 hover:bg-[#0068FF] text-[#0068FF] hover:text-white transition flex items-center justify-between gap-2 group"
              >
                <span class="flex items-center gap-2 text-xs font-extrabold">
                  ${renderZaloIconSvg(20, 'badge')}
                  <span>Nhóm Zalo hỏi bài 24/7</span>
                </span>
                <span class="text-xs font-bold">→</span>
              </a>
            </aside>

            <!-- Cột phải: Banner chính nổi bật -->
            <div class="lg:col-span-9 rounded-2xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-800 p-6 sm:p-9 text-white shadow-xl shadow-blue-950/25 relative overflow-hidden flex flex-col justify-between order-1 lg:order-2 border border-white/15">
              <!-- Họa tiết đồ thị toán học trang trí nền -->
              <svg class="absolute -right-8 -bottom-10 w-80 h-80 opacity-15 pointer-events-none select-none" viewBox="0 0 320 320" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <line x1="20" y1="260" x2="300" y2="260" stroke="white" stroke-width="2"/>
                <line x1="60" y1="20" x2="60" y2="300" stroke="white" stroke-width="2"/>
                <path d="M 35 280 C 95 60, 175 290, 290 50" stroke="white" stroke-width="5" stroke-linecap="round"/>
                <polygon points="180,110 265,165 225,245 140,210" stroke="white" stroke-width="2.5" stroke-dasharray="6 5" fill="rgba(255,255,255,0.08)"/>
                <circle cx="118" cy="145" r="7" fill="#FDE047"/>
                <circle cx="204" cy="204" r="7" fill="#FDE047"/>
              </svg>

              <div class="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div class="md:col-span-8 space-y-4">
                  <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-300 text-slate-950 text-xs font-black tracking-wide shadow-sm">
                    <span>✨ MIỄN PHÍ 100%</span>
                    <span>•</span>
                    <span>TOÁN 11 & 12 THPT</span>
                  </div>

                  <div class="inline-block bg-white text-blue-950 px-5 py-3 rounded-2xl shadow-lg">
                    <h1 class="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                      CÔNG PHÁ <span class="text-red-600">TOÁN THPT</span> 8+ 9+
                    </h1>
                  </div>

                  <ul class="space-y-2 text-sm sm:text-[15px] font-medium text-blue-50 pt-1">
                    <li class="flex items-start gap-2.5">
                      <span class="w-5 h-5 rounded-full bg-emerald-400/25 text-emerald-200 flex items-center justify-center text-xs font-bold mt-0.5 shrink-0">✓</span>
                      <span>Trọn bộ <strong>${hk1Count} đề ôn tập Cuối HK1 Toán 12</strong> & kho chuyên đề SGK mới</span>
                    </li>
                    <li class="flex items-start gap-2.5">
                      <span class="w-5 h-5 rounded-full bg-emerald-400/25 text-emerald-200 flex items-center justify-center text-xs font-bold mt-0.5 shrink-0">✓</span>
                      <span>Đầy đủ 3 dạng thức chuẩn Bộ GD&ĐT: Trắc nghiệm, Đúng/Sai, Trả lời ngắn</span>
                    </li>
                    <li class="flex items-start gap-2.5">
                      <span class="w-5 h-5 rounded-full bg-emerald-400/25 text-emerald-200 flex items-center justify-center text-xs font-bold mt-0.5 shrink-0">✓</span>
                      <span>Chấm điểm tự động thang 10 ngay lập tức, tự lưu nháp chống mất bài</span>
                    </li>
                    <li class="flex items-start gap-2.5">
                      <span class="w-5 h-5 rounded-full bg-amber-300/30 text-amber-200 flex items-center justify-center text-xs font-bold mt-0.5 shrink-0">✓</span>
                      <span>Tham gia <strong>nhóm Zalo cộng đồng</strong> giải đáp câu khó & nhận đề PDF mới</span>
                    </li>
                  </ul>

                  <div class="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onclick="window.SpaceXApp.navigate('#/register')"
                      class="btn bg-white hover:bg-amber-300 text-blue-900 font-black px-5 py-3 text-sm rounded-xl shadow-lg shadow-blue-950/20"
                    >
                      🚀 Bắt đầu làm đề miễn phí →
                    </button>
                    <a
                      href="${ZALO_GROUP_URL}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn bg-[#0068FF] hover:bg-[#0052CC] text-white border border-white/35 font-extrabold px-4 py-3 text-sm rounded-xl shadow-md"
                    >
                      ${renderZaloIconSvg(20, 'white')}
                      <span>Vào nhóm Zalo hỏi bài</span>
                    </a>
                  </div>
                </div>

                <!-- Thẻ mô phỏng phiếu điểm bên phải banner -->
                <div class="hidden md:block md:col-span-4">
                  <div class="rounded-2xl bg-white/12 backdrop-blur-md border border-white/25 p-4 space-y-3 shadow-2xl">
                    <div class="flex items-center justify-between">
                      <span class="text-[11px] font-bold text-blue-100 uppercase tracking-wider">Kho học liệu thật</span>
                      <span class="px-2 py-0.5 rounded-full bg-emerald-400 text-emerald-950 text-[10px] font-black">Đang mở</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5">
                      <div class="rounded-xl bg-white/95 text-slate-900 p-3 text-center">
                        <div class="text-2xl font-black text-blue-700">${hk1Count}</div>
                        <div class="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Đề Cuối HK1</div>
                      </div>
                      <div class="rounded-xl bg-white/95 text-slate-900 p-3 text-center">
                        <div class="text-2xl font-black text-indigo-700">${s.publishedExams}</div>
                        <div class="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Tổng bộ đề</div>
                      </div>
                      <div class="rounded-xl bg-white/95 text-slate-900 p-3 text-center">
                        <div class="text-2xl font-black text-emerald-600">${s.totalQuestions}</div>
                        <div class="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Câu hỏi chuẩn</div>
                      </div>
                      <div class="rounded-xl bg-white/95 text-slate-900 p-3 text-center">
                        <div class="text-2xl font-black text-amber-600">0đ</div>
                        <div class="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Học phí web</div>
                      </div>
                    </div>
                    <div class="text-[11px] text-center text-blue-100 font-medium pt-0.5">
                      ✓ Đăng ký 15 giây — không cần Email/OTP
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. KẾT NỐI CỘNG ĐỒNG (lấy cảm hứng mục Kết nối Mạng xã hội của các cổng luyện thi) -->
      <section id="landing-community" class="py-12 sm:py-14 bg-white border-b border-slate-100">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 uppercase tracking-wide">
            Kết nối cộng đồng học tập
          </h2>
          <p class="text-sm text-slate-500 mt-1.5">
            Học Toán THPT, nhận file PDF đề mới và hỏi bài khó miễn phí cùng ${ZALO_GROUP_NAME}
          </p>
          <div class="w-16 h-1 bg-emerald-500 rounded-full mx-auto mt-3.5"></div>

          <div class="mt-8 inline-flex flex-col sm:flex-row items-center gap-5 p-5 sm:px-8 sm:py-6 rounded-3xl bg-gradient-to-br from-blue-50/90 via-white to-sky-50 border-2 border-[#0068FF]/20 shadow-lg shadow-blue-600/5 text-left max-w-2xl w-full">
            <a
              href="${ZALO_GROUP_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="shrink-0 w-20 h-20 rounded-full bg-[#0068FF] flex items-center justify-center shadow-lg shadow-blue-600/30 ring-4 ring-blue-100 hover:scale-105 transition"
              aria-label="Mở nhóm Zalo Space X Math"
            >
              ${renderZaloIconSvg(52, 'white')}
            </a>
            <div class="flex-1 text-center sm:text-left">
              <div class="text-lg font-extrabold text-slate-900">${ZALO_GROUP_NAME}</div>
              <p class="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Gửi ảnh câu hỏi khó khi làm đề để được giải chi tiết, nhận thông báo ngay khi có đề ôn tập mới và trao đổi kinh nghiệm đạt 8+ / 9+ Toán.
              </p>
              <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                <span class="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">📄 Tặng PDF đề mới</span>
                <span class="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">💡 Giải đáp bài khó</span>
                <span class="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">🎯 Lịch ôn thi định kỳ</span>
              </div>
            </div>
            <a
              href="${ZALO_GROUP_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn bg-[#0068FF] hover:bg-[#0052CC] text-white font-extrabold px-5 py-3 rounded-xl text-xs sm:text-sm shadow-md shrink-0 w-full sm:w-auto"
            >
              Tham gia ngay →
            </a>
          </div>
        </div>
      </section>

      <!-- 4. LỘ TRÌNH & BỘ ĐỀ NỔI BẬT (lưới 3 cột chuẩn EdTech) -->
      <section id="landing-tracks" class="py-12 sm:py-16 bg-slate-50/70">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="text-center max-w-2xl mx-auto">
            <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 uppercase tracking-wide">
              Lộ trình & Bộ đề nổi bật dành cho học sinh
            </h2>
            <p class="text-sm text-slate-500 mt-1.5">
              Biên soạn bám sát chương trình SGK mới & cấu trúc đề minh họa Bộ GD&ĐT
            </p>
            <div class="w-16 h-1 bg-blue-600 rounded-full mx-auto mt-3.5"></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
            <!-- Card 1: 23 Đề HK1 -->
            <div class="course-card bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
              <div class="h-44 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 p-5 relative overflow-hidden flex flex-col justify-between text-white">
                <div class="flex items-center justify-between">
                  <span class="px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[10px] font-black uppercase">Hot nhất</span>
                  <span class="text-xs font-bold text-blue-100">Toán 12</span>
                </div>
                <div>
                  <div class="text-3xl font-black tracking-tight">${hk1Count} ĐỀ CUỐI HK1</div>
                  <div class="text-xs text-blue-100 mt-1 font-medium">12 TN • 4 Đúng/Sai • 6 Trả lời ngắn</div>
                </div>
                <svg class="absolute -right-6 -bottom-6 w-32 h-32 opacity-15" viewBox="0 0 120 120" fill="none" aria-hidden="true">
                  <circle cx="60" cy="60" r="46" stroke="white" stroke-width="6"/>
                  <path d="M36 62 L52 78 L86 42" stroke="white" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <div class="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div class="text-[11px] font-bold text-blue-600 uppercase">Luyện đề trực tuyến</div>
                  <h3 class="text-base font-extrabold text-slate-900 mt-1">
                    ${hk1Chapter?.name || 'Ôn tập Cuối Học Kì I'} – Toán 12
                  </h3>
                  <p class="text-xs text-slate-600 mt-2 leading-relaxed">
                    Trọn bộ ${hk1Count} đề thi thử sát đề trường/sở kèm hình vẽ, đồ thị và bảng biến thiên sắc nét. Bấm giờ thi thật hoặc làm tự do không giới hạn.
                  </p>
                </div>
                <div class="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div class="text-[11px] text-slate-400">📚 ${hk1Count} đề • Chấm điểm ngay</div>
                    <div class="text-base font-black text-red-600 mt-0.5">MIỄN PHÍ</div>
                  </div>
                  <button onclick="window.SpaceXApp.navigate('#/register')" class="text-xs font-extrabold text-emerald-700 hover:text-emerald-800 hover:underline">
                    Làm bài ngay →
                  </button>
                </div>
              </div>
            </div>

            <!-- Card 2: Chuyên đề Toán 12 -->
            <div class="course-card bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
              <div class="h-44 bg-gradient-to-br from-cyan-600 via-sky-700 to-blue-900 p-5 relative overflow-hidden flex flex-col justify-between text-white">
                <div class="flex items-center justify-between">
                  <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase">Trọng tâm 8+ 9+</span>
                  <span class="text-xs font-bold text-sky-100">Toán 12</span>
                </div>
                <div>
                  <div class="text-2xl font-black tracking-tight">CHUYÊN ĐỀ TOÁN 12</div>
                  <div class="text-xs text-sky-100 mt-1 font-medium">Đạo hàm • Oxyz • Nguyên hàm • Tích phân</div>
                </div>
                <svg class="absolute -right-4 -bottom-6 w-36 h-36 opacity-20" viewBox="0 0 140 120" fill="none" aria-hidden="true">
                  <path d="M10 100 C 40 10, 85 115, 130 20" stroke="white" stroke-width="6" stroke-linecap="round"/>
                </svg>
              </div>
              <div class="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div class="text-[11px] font-bold text-sky-700 uppercase">Lộ trình theo từng tiết</div>
                  <h3 class="text-base font-extrabold text-slate-900 mt-1">
                    Chinh phục Bản chất & Vận dụng Toán 12
                  </h3>
                  <p class="text-xs text-slate-600 mt-2 leading-relaxed">
                    Phân chia bài bản theo ${s.grade12Chapters} chương trọng tâm: Ứng dụng đạo hàm, Vectơ trong không gian, Hệ tọa độ Oxyz, Nguyên hàm – Tích phân và Thống kê.
                  </p>
                </div>
                <div class="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div class="text-[11px] text-slate-400">📚 ${s.grade12Chapters} chương • Đáp án chi tiết</div>
                    <div class="text-base font-black text-red-600 mt-0.5">MIỄN PHÍ</div>
                  </div>
                  <button onclick="window.SpaceXApp.navigate('#/register')" class="text-xs font-extrabold text-emerald-700 hover:text-emerald-800 hover:underline">
                    Vào học ngay →
                  </button>
                </div>
              </div>
            </div>

            <!-- Card 3: Toán 11 -->
            <div class="course-card bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
              <div class="h-44 bg-gradient-to-br from-indigo-600 via-violet-700 to-slate-900 p-5 relative overflow-hidden flex flex-col justify-between text-white">
                <div class="flex items-center justify-between">
                  <span class="px-2.5 py-0.5 rounded-full bg-emerald-300 text-emerald-950 text-[10px] font-black uppercase">SGK mới</span>
                  <span class="text-xs font-bold text-indigo-100">Toán 11</span>
                </div>
                <div>
                  <div class="text-2xl font-black tracking-tight">LỘ TRÌNH TOÁN 11</div>
                  <div class="text-xs text-indigo-100 mt-1 font-medium">Lượng giác • Hình không gian • Đạo hàm</div>
                </div>
                <svg class="absolute -right-4 -bottom-4 w-32 h-32 opacity-20" viewBox="0 0 120 120" fill="none" aria-hidden="true">
                  <polygon points="60,12 108,92 18,92" stroke="white" stroke-width="5" fill="none"/>
                  <line x1="60" y1="12" x2="52" y2="92" stroke="white" stroke-width="3" stroke-dasharray="5 4"/>
                </svg>
              </div>
              <div class="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div class="text-[11px] font-bold text-indigo-700 uppercase">Nền tảng xuất phát sớm</div>
                  <h3 class="text-base font-extrabold text-slate-900 mt-1">
                    Hệ thống ${s.grade11Chapters} Chương Toán 11 Chuẩn SGK
                  </h3>
                  <p class="text-xs text-slate-600 mt-2 leading-relaxed">
                    Khung chương trình đầy đủ ${s.grade11Chapters} chương học bài bản từ Lượng giác, Dãy số, Giới hạn, Quan hệ song song – vuông góc đến Mũ & Lôgarit.
                  </p>
                </div>
                <div class="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div class="text-[11px] text-slate-400">📚 ${s.grade11Chapters} chương • Cập nhật liên tục</div>
                    <div class="text-base font-black text-red-600 mt-0.5">MIỄN PHÍ</div>
                  </div>
                  <button onclick="window.SpaceXApp.navigate('#/register')" class="text-xs font-extrabold text-emerald-700 hover:text-emerald-800 hover:underline">
                    Khám phá ngay →
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Dải xem nhanh bộ 23 đề HK1 -->
          <div id="landing-hk1" class="mt-8 p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 class="text-base font-extrabold text-slate-900">
                  ⚡ Mở nhanh bộ ${hk1Count} Đề thi Cuối Học Kì 1 (Toán 12)
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  Chọn bất kỳ đề nào để đăng ký miễn phí và bắt đầu làm bài ngay
                </p>
              </div>
              <button onclick="window.SpaceXApp.navigate('#/register')" class="btn btn-primary text-xs font-bold">
                Xem đủ ${hk1Count} đề →
              </button>
            </div>
            <div class="flex flex-wrap gap-2">
              ${hk1Chips}
              ${
                hk1Count > 12
                  ? `<button onclick="window.SpaceXApp.navigate('#/register')" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold transition shadow-sm">
                       +${hk1Count - 12} đề khác (đến Đề ${hk1Count}) →
                     </button>`
                  : ''
              }
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Ưu điểm nổi bật -->
      <section id="landing-features" class="py-12 sm:py-16 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="text-center max-w-2xl mx-auto">
            <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 uppercase tracking-wide">
              Vì sao học sinh chọn Space X Math?
            </h2>
            <div class="w-16 h-1 bg-emerald-500 rounded-full mx-auto mt-3"></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mt-9">
            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div class="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center text-xl mb-4">⚡</div>
              <h3 class="text-base font-extrabold text-slate-900">Chấm điểm tự động thang 10</h3>
              <p class="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Tự động quy đổi đúng tỉ lệ điểm Bộ GD&ĐT cho cả 3 dạng thức: Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý và Trả lời ngắn (hỗ trợ cả dấu chấm, dấu phẩy).
              </p>
            </div>
            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div class="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl mb-4">📐</div>
              <h3 class="text-base font-extrabold text-slate-900">Công thức & Hình vẽ sắc nét</h3>
              <p class="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Hiển thị công thức LaTeX chuẩn KaTeX, đồ thị hàm số & bảng biến thiên rõ ràng trên cả máy tính lẫn điện thoại. Tự lưu nháp khi đang làm bài.
              </p>
            </div>
            <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div class="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl mb-4">🔥</div>
              <h3 class="text-base font-extrabold text-slate-900">Theo dõi tiến độ & Hỏi bài Zalo</h3>
              <p class="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Ghi nhận chuỗi ngày học liên tiếp (Streak), biểu đồ hoạt động, bảng xếp hạng và kết nối trực tiếp nhóm Zalo để hỏi đáp bất kỳ câu nào làm sai.
              </p>
            </div>
          </div>

          <div class="mt-10">
            ${renderZaloBannerCard({ context: 'dashboard' })}
          </div>
        </div>
      </section>

      <!-- 6. Footer -->
      <footer class="bg-slate-900 text-slate-300 py-8 mt-auto">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-blue-600 text-white font-black flex items-center justify-center text-xs">SX</div>
            <div>
              <div class="font-extrabold text-white">Space X Math</div>
              <div class="text-slate-400">Nền tảng luyện đề & học tập Toán THPT miễn phí</div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-4 font-semibold">
            <button onclick="window.SpaceXApp.navigate('#/login')" class="hover:text-white transition">Đăng nhập</button>
            <button onclick="window.SpaceXApp.navigate('#/register')" class="hover:text-white transition">Đăng ký học sinh</button>
            <button onclick="window.SpaceXApp.navigate('#/forgot-password')" class="hover:text-white transition">Quên mật khẩu</button>
            <a href="${ZALO_GROUP_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-sky-300 hover:text-white transition">
              ${renderZaloIconSvg(16, 'badge')}
              <span>Nhóm Zalo Cộng đồng</span>
            </a>
          </div>
        </div>
      </footer>

      ${renderFloatingZaloButton()}
    </div>
  `;
}
