/**
 * Cấu hình & các thành phần giao diện Cộng đồng Zalo + Trang chủ Công khai Space X Math
 * (Đổi link nhóm Zalo tại duy nhất hằng số ZALO_GROUP_URL bên dưới nếu cần sau này)
 */
export const ZALO_GROUP_URL = 'https://zalo.me/g/ow5tmp2mjni9wuupcmzc';
export const ZALO_GROUP_NAME = 'Cộng đồng Toán THPT – Space X Math';
export const HERO_SLIDE_COUNT = 3;
export const COMMUNITY_HIGHLIGHT_COUNT = 3;

import {
  renderChristmasGarlandHtml,
  renderSantaHatBadgeSvg,
  renderChristmasHeroSleighHtml,
  renderChristmasToggleBtn,
} from './christmasTheme.js';

/**
 * Huy hiệu logo hình bầu dục nguyên bản của Space X Math kèm mũ Ông già Noel mùa Giáng sinh
 */
export function renderBrandEmblemSvg(width = 104, variant = 'header') {
  const height = Math.round(width * 0.62);
  const hatSize = Math.max(20, Math.round(width * 0.3));
  const strokeMain = variant === 'dark' ? '#b22830' : '#ffffff';
  const strokeAccent = '#f1bc7a';
  const fillBg = variant === 'dark' ? '#b22830' : '#9c1f26';
  const textFill = '#ffffff';
  return `
    <span class="relative inline-flex items-center shrink-0">
      <svg width="${width}" height="${height}" viewBox="0 0 130 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Space X Math" class="shrink-0">
        <ellipse cx="65" cy="40" rx="62" ry="37" fill="${fillBg}" stroke="${strokeMain}" stroke-width="2.6"/>
        <ellipse cx="65" cy="40" rx="56.5" ry="31.5" stroke="${strokeAccent}" stroke-width="1" stroke-opacity="0.82"/>
        <path d="M32 25C47 13 83 13 98 25" stroke="${strokeAccent}" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="65" cy="17.5" r="2.6" fill="${strokeAccent}"/>
        <text x="65" y="44" text-anchor="middle" font-family="'Barlow Condensed', 'Be Vietnam Pro', Arial, sans-serif" font-weight="800" font-size="20.5" fill="${textFill}" letter-spacing="1.6">SPACE X</text>
        <line x1="28" y1="49.5" x2="102" y2="49.5" stroke="${strokeAccent}" stroke-width="0.9" stroke-opacity="0.72"/>
        <text x="65" y="61.5" text-anchor="middle" font-family="'Be Vietnam Pro', Arial, sans-serif" font-weight="800" font-size="10.2" fill="${strokeAccent}" letter-spacing="3.2">MATH</text>
      </svg>
      ${renderSantaHatBadgeSvg(hatSize)}
    </span>
  `;
}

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
      class="zalo-fab fixed bottom-6 right-5 z-[45] group inline-flex items-center gap-2.5 p-1.5 sm:pl-2 sm:pr-4 sm:py-1.5 rounded-full bg-[#0068FF] hover:bg-[#0052CC] text-white shadow-xl shadow-[#261710]/30 border-2 border-[#faf6f0] transition-all duration-200 hover:-translate-y-0.5"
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
 * Thẻ mời gọn lịch sự đặt dưới form Đăng nhập / Đăng ký / Quên mật khẩu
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
      class="mt-4 flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white hover:bg-[#fdf9f3] border border-[#dfd2c0] hover:border-[#b22830]/50 shadow-sm transition group"
    >
      <div class="flex items-center gap-3 min-w-0">
        ${renderZaloIconSvg(38, 'badge')}
        <div class="min-w-0 text-left">
          <div class="text-xs font-extrabold text-[#2d1e17] group-hover:text-[#b22830] transition truncate">
            ${title}
          </div>
          <div class="text-[11px] text-[#6c584c] mt-0.5 leading-snug">
            ${desc}
          </div>
        </div>
      </div>
      <span class="shrink-0 px-3 py-1.5 rounded-md bg-[#0068FF] text-white text-[11px] font-bold group-hover:bg-[#0052CC] transition">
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
    <div class="rounded-xl ${compact ? 'p-4' : 'p-5'} bg-gradient-to-r from-[#fffdf9] via-[#faf4ea] to-[#f4ebe0] border border-[#e0d2bf] border-l-4 border-l-[#b22830] shadow-sm flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-start sm:items-center gap-3.5 max-w-2xl">
        <div class="p-1 rounded-xl bg-white shadow-sm border border-[#e6dccf] shrink-0">
          ${renderZaloIconSvg(compact ? 38 : 44, 'badge')}
        </div>
        <div>
          <div class="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#b22830] bg-white px-2.5 py-0.5 rounded-full border border-[#e6c9be] mb-1">
            <span>●</span>
            <span>${badge}</span>
          </div>
          <div class="${compact ? 'text-sm' : 'text-base'} font-extrabold text-[#2d1e17] leading-snug">
            ${heading}
          </div>
          <p class="text-xs text-[#614d42] mt-1 leading-relaxed">
            ${sub}
          </p>
        </div>
      </div>
      <a
        href="${ZALO_GROUP_URL}"
        target="_blank"
        rel="noopener noreferrer"
        class="btn bg-[#0068FF] hover:bg-[#0052CC] text-white px-4 py-2.5 text-xs font-extrabold shadow-md shadow-blue-900/15 shrink-0"
      >
        ${renderZaloIconSvg(18, 'white')}
        <span>Tham gia nhóm Zalo →</span>
      </a>
    </div>
  `;
}

/**
 * Trang chủ Công khai (#/) thiết kế theo phong cách Editorial Đỏ đô – Nâu Espresso – Kem ấm
 * (Bố cục thanh điều hướng 2 tầng, banner trượt tràn viền, 3 dải chuyên đề xen kẽ, khối đôi Cộng đồng / Tin mới)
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

  const hk1Count = s.hk1Exams || 23;
  const hk1Chips = Array.from({ length: Math.min(24, hk1Count) }, (_, i) => {
    const num = i + 1;
    return `
      <button onclick="window.SpaceXApp.navigate('#/register')" class="hl-chip">
        <span class="w-1.5 h-1.5 rounded-full bg-[#b22830]"></span>
        <span>Đề số ${num}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="min-h-screen flex flex-col bg-[#faf6f0] text-[#2d1e17]">
      <!-- 1. HEADER ĐỎ ĐÔ 2 TẦNG CỐ ĐỊNH -->
      <header class="hl-header sticky top-0 z-30">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 flex items-stretch justify-between gap-4">
          <!-- Logo huy hiệu bầu dục bên trái -->
          <a href="#/" class="flex items-center py-2 sm:py-2.5 no-underline shrink-0" aria-label="Trang chủ Space X Math">
            <span class="hidden sm:inline-flex">${renderBrandEmblemSvg(106, 'header')}</span>
            <span class="inline-flex sm:hidden">${renderBrandEmblemSvg(76, 'header')}</span>
          </a>

          <!-- Cột phải Desktop: Hàng tiện ích trên + Thanh menu chữ in hoa dưới -->
          <div class="hidden lg:flex flex-col justify-between items-end flex-1 min-w-0">
            <!-- Hàng tiện ích trên -->
            <div class="flex items-center gap-2.5 pt-2.5 pb-1.5">
              <form onsubmit="window.SpaceXApp.handleLandingSearch(event)" class="relative flex items-center">
                <input
                  id="hl-search-input"
                  type="text"
                  placeholder="Từ khóa (VD: HK1, Toán 12, Toán 11)..."
                  class="w-60 xl:w-72 h-8 pl-3 pr-8 rounded-[3px] bg-white text-[#2d1e17] placeholder:text-[#8c786c] text-xs font-medium border-0 outline-none focus:ring-2 focus:ring-[#f1bc7a]"
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm đề thi"
                  class="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#53382c] hover:text-[#b22830] p-1"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                </button>
              </form>

              ${renderChristmasToggleBtn('landing')}

              <a
                href="${ZALO_GROUP_URL}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[3px] bg-white/14 hover:bg-white text-white hover:text-[#0068FF] border border-white/30 text-[11px] font-extrabold uppercase tracking-wide transition"
                title="Tham gia nhóm Zalo Cộng đồng Space X Math"
              >
                ${renderZaloIconSvg(16, 'badge')}
                <span>Zalo</span>
              </a>

              <button
                onclick="window.SpaceXApp.navigate('#/login')"
                class="h-8 px-3 rounded-[3px] border border-white/45 hover:bg-white/15 text-white text-[11px] font-extrabold uppercase tracking-wide transition"
              >
                Đăng nhập
              </button>

              <button
                onclick="window.SpaceXApp.navigate('#/register')"
                class="h-8 px-3.5 rounded-[3px] bg-[#f1bc7a] hover:bg-white text-[#3a1c11] text-[11px] font-black uppercase tracking-wide shadow-sm transition"
              >
                Đăng ký miễn phí
              </button>
            </div>

            <!-- Thanh menu điều hướng chính (hover nền nâu espresso #53382c) -->
            <nav class="flex items-center gap-0.5" aria-label="Điều hướng chính">
              <a href="#band-hk1" onclick="document.getElementById('band-hk1')?.scrollIntoView({behavior:'smooth'});return false;" class="hl-nav-link">
                ${hk1Count} Đề HK1
              </a>
              <a href="#band-toan12" onclick="document.getElementById('band-toan12')?.scrollIntoView({behavior:'smooth'});return false;" class="hl-nav-link">
                Toán 12
              </a>
              <a href="#band-toan11" onclick="document.getElementById('band-toan11')?.scrollIntoView({behavior:'smooth'});return false;" class="hl-nav-link">
                Toán 11
              </a>
              <a href="#landing-hk1" onclick="document.getElementById('landing-hk1')?.scrollIntoView({behavior:'smooth'});return false;" class="hl-nav-link">
                Kho Đề Thi
              </a>
              <a href="#landing-community" onclick="document.getElementById('landing-community')?.scrollIntoView({behavior:'smooth'});return false;" class="hl-nav-link">
                Cộng Đồng
              </a>
              <a href="#landing-news" onclick="document.getElementById('landing-news')?.scrollIntoView({behavior:'smooth'});return false;" class="hl-nav-link">
                Tin Mới
              </a>
              <button onclick="window.SpaceXApp.navigate('#/register')" class="hl-nav-link bg-[#53382c]/70">
                Vào Học →
              </button>
            </nav>
          </div>

          <!-- Nút hành động Mobile / Tablet -->
          <div class="flex lg:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onclick="window.SpaceXApp.toggleChristmasTheme()"
              title="Bật/tắt hiệu ứng Giáng sinh"
              class="w-8 h-8 rounded-[3px] bg-white/15 text-[#fde68a] border border-[#f1bc7a]/40 text-xs flex items-center justify-center"
            >
              ❄️
            </button>
            <button
              onclick="window.SpaceXApp.navigate('#/login')"
              class="px-2.5 py-1.5 rounded-[3px] border border-white/50 text-white text-[11px] font-bold whitespace-nowrap"
            >
              Đăng nhập
            </button>
            <button
              onclick="window.SpaceXApp.navigate('#/register')"
              class="px-2.5 py-1.5 rounded-[3px] bg-[#f1bc7a] text-[#3a1c11] text-[11px] font-black whitespace-nowrap"
            >
              Vào học
            </button>
            <button
              type="button"
              onclick="window.SpaceXApp.toggleLandingMenu()"
              aria-label="Mở menu điều hướng"
              class="w-9 h-9 rounded-[3px] bg-[#8c1c23] hover:bg-[#53382c] text-white flex items-center justify-center border border-white/25"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
                <line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Menu xổ xuống trên Mobile -->
        <div id="hl-mobile-menu" class="hidden lg:hidden bg-[#53382c] border-t border-[#f1bc7a]/25">
          <div class="max-w-7xl mx-auto px-4 py-3 flex flex-col divide-y divide-white/10 text-xs font-extrabold uppercase tracking-wider text-white">
            <a href="#band-hk1" onclick="window.SpaceXApp.toggleLandingMenu();document.getElementById('band-hk1')?.scrollIntoView({behavior:'smooth'});return false;" class="py-2.5 hover:text-[#f1bc7a]">Bộ ${hk1Count} Đề Cuối HK1</a>
            <a href="#band-toan12" onclick="window.SpaceXApp.toggleLandingMenu();document.getElementById('band-toan12')?.scrollIntoView({behavior:'smooth'});return false;" class="py-2.5 hover:text-[#f1bc7a]">Chuyên đề Toán 12</a>
            <a href="#band-toan11" onclick="window.SpaceXApp.toggleLandingMenu();document.getElementById('band-toan11')?.scrollIntoView({behavior:'smooth'});return false;" class="py-2.5 hover:text-[#f1bc7a]">Lộ trình Toán 11</a>
            <a href="#landing-hk1" onclick="window.SpaceXApp.toggleLandingMenu();document.getElementById('landing-hk1')?.scrollIntoView({behavior:'smooth'});return false;" class="py-2.5 hover:text-[#f1bc7a]">Mở nhanh danh sách đề</a>
            <a href="#landing-community" onclick="window.SpaceXApp.toggleLandingMenu();document.getElementById('landing-community')?.scrollIntoView({behavior:'smooth'});return false;" class="py-2.5 hover:text-[#f1bc7a]">Cộng đồng Zalo</a>
            <a href="#landing-news" onclick="window.SpaceXApp.toggleLandingMenu();document.getElementById('landing-news')?.scrollIntoView({behavior:'smooth'});return false;" class="py-2.5 hover:text-[#f1bc7a]">Tin mới & Cập nhật</a>
            <a href="${ZALO_GROUP_URL}" target="_blank" rel="noopener noreferrer" class="py-2.5 text-[#7cc0ff] flex items-center gap-2">
              ${renderZaloIconSvg(16, 'badge')}
              <span>Tham gia nhóm Zalo miễn phí →</span>
            </a>
          </div>
        </div>
        ${renderChristmasGarlandHtml()}
      </header>

      <!-- 2. HERO BANNER TRƯỢT TRÀN VIỀN MÙA GIÁNG SINH (3 SLIDE) -->
      <section class="relative w-full overflow-hidden bg-[#101c33]" aria-label="Banner nổi bật">
        ${renderChristmasHeroSleighHtml()}
        <div class="relative min-h-[450px] sm:min-h-[500px] lg:min-h-[540px]">
          <!-- Slide 0: Làng gỗ Bắc Âu mùa Giáng sinh -->
          <div
            data-hero-slide="0"
            class="hl-hero-slide is-active min-h-[450px] sm:min-h-[500px] lg:min-h-[540px] flex items-center bg-cover bg-[position:74%_center] sm:bg-right"
            style="background-image: url('/assets/xmas-hero-nordic.jpg');"
          >
            <div class="absolute inset-0 bg-gradient-to-r from-[#23070b]/94 via-[#4a0e16]/82 to-[#0e1b33]/42 md:from-[#2c080d]/94 md:via-[#5a121a]/62 md:to-[#0e1b33]/12"></div>
            <div class="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8 lg:px-10 py-12 sm:py-16">
              <div class="max-w-xl">
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#b22830]/75 border border-[#f1bc7a]/55 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-[#fde68a] mb-3 backdrop-blur-xs">
                  <span>🎄</span>
                  <span>Mùa Giáng sinh 2026 · Miễn phí 100% Toán 11 & 12</span>
                </div>
                <h1 class="font-display text-5xl sm:text-6xl lg:text-[74px] font-extrabold uppercase leading-[1.08] tracking-wide text-white drop-shadow-sm">
                  Chinh phục<br />
                  <span class="text-[#f1bc7a]">Toán THPT 8+ 9+</span>
                </h1>
                <p class="mt-4 text-sm sm:text-base text-[#faece0] leading-relaxed max-w-lg font-medium">
                  Trọn bộ <strong class="text-white">${hk1Count} đề ôn thi Cuối HK1 Toán 12</strong> và <strong class="text-white">${s.publishedExams} bộ đề chuyên đề</strong> chuẩn cấu trúc 3 dạng thức Bộ GD&ĐT. Đăng ký 15 giây — không cần Email hay OTP.
                </p>

                <!-- Dải số liệu thật từ CSDL -->
                <div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-b border-[#f1bc7a]/30 py-3 max-w-lg">
                  <div>
                    <div class="font-display text-2xl sm:text-3xl font-extrabold text-[#f1bc7a] leading-none">${hk1Count}</div>
                    <div class="text-[10px] font-bold uppercase tracking-wider text-[#f5dfd0] mt-1">Đề Cuối HK1</div>
                  </div>
                  <div class="w-px h-7 bg-[#f1bc7a]/30"></div>
                  <div>
                    <div class="font-display text-2xl sm:text-3xl font-extrabold text-white leading-none">${s.publishedExams}</div>
                    <div class="text-[10px] font-bold uppercase tracking-wider text-[#f5dfd0] mt-1">Tổng bộ đề</div>
                  </div>
                  <div class="w-px h-7 bg-[#f1bc7a]/30"></div>
                  <div>
                    <div class="font-display text-2xl sm:text-3xl font-extrabold text-white leading-none">${s.totalQuestions}</div>
                    <div class="text-[10px] font-bold uppercase tracking-wider text-[#f5dfd0] mt-1">Câu hỏi chuẩn</div>
                  </div>
                  <div class="w-px h-7 bg-[#f1bc7a]/30"></div>
                  <div>
                    <div class="font-display text-2xl sm:text-3xl font-extrabold text-[#f1bc7a] leading-none">0đ</div>
                    <div class="text-[10px] font-bold uppercase tracking-wider text-[#f5dfd0] mt-1">Học phí web</div>
                  </div>
                </div>

                <div class="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    onclick="window.SpaceXApp.navigate('#/register')"
                    class="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-[4px] bg-[#f1bc7a] hover:bg-white text-[#3a1c11] text-xs sm:text-[13px] font-black uppercase tracking-[0.09em] shadow-lg transition cursor-pointer"
                  >
                    Bắt đầu làm đề →
                  </button>
                  <a
                    href="${ZALO_GROUP_URL}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="hl-outline-btn hl-outline-cream"
                  >
                    ${renderZaloIconSvg(17, 'badge')}
                    <span>Vào nhóm Zalo</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <!-- Slide 1: Rừng thông tuyết rơi & Chuẩn 3 dạng thức Bộ GD&ĐT -->
          <div
            data-hero-slide="1"
            class="hl-hero-slide min-h-[450px] sm:min-h-[500px] lg:min-h-[540px] flex items-center bg-cover bg-[position:74%_center] sm:bg-right"
            style="background-image: url('/assets/xmas-hero-village.jpg');"
          >
            <div class="absolute inset-0 bg-gradient-to-r from-[#0b162a]/94 via-[#12223d]/82 to-[#0b162a]/35 md:via-[#12223d]/62 md:to-[#0b162a]/12"></div>
            <div class="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8 lg:px-10 py-12 sm:py-16">
              <div class="max-w-xl">
                <div class="inline-flex items-center gap-2 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-[#f1bc7a] mb-3">
                  <span class="w-7 h-[2px] bg-[#f1bc7a]"></span>
                  <span>Chuẩn cấu trúc đề minh họa Bộ GD&ĐT</span>
                </div>
                <h2 class="font-display text-5xl sm:text-6xl lg:text-[72px] font-extrabold uppercase leading-[1.08] tracking-wide text-white">
                  3 Dạng thức<br />
                  <span class="text-[#f1bc7a]">Chấm điểm tức thì</span>
                </h2>
                <p class="mt-4 text-sm sm:text-base text-[#f3e6d8] leading-relaxed max-w-lg font-medium">
                  Đầy đủ 12 câu Trắc nghiệm 4 lựa chọn, 4 câu Đúng/Sai và 6 câu Trả lời ngắn. Tự động quy đổi điểm chuẩn thang 10 ngay sau khi nộp, tự lưu nháp chống mất bài khi làm trên máy tính hoặc điện thoại.
                </p>
                <div class="mt-7 flex flex-wrap items-center gap-3">
                  <button onclick="window.SpaceXApp.navigate('#/register')" class="hl-outline-btn hl-outline-gold">
                    Khám phá thêm →
                  </button>
                  <a
                    href="#landing-hk1"
                    onclick="document.getElementById('landing-hk1')?.scrollIntoView({behavior:'smooth'});return false;"
                    class="hl-outline-btn hl-outline-cream"
                  >
                    Xem đủ ${hk1Count} đề HK1
                  </a>
                </div>
              </div>
            </div>
          </div>

          <!-- Slide 2: Thung lũng tuyết hoàng hôn & Cộng đồng Zalo -->
          <div
            data-hero-slide="2"
            class="hl-hero-slide min-h-[450px] sm:min-h-[500px] lg:min-h-[540px] flex items-center bg-cover bg-center"
            style="background-image: url('/assets/xmas-hero-alpine.jpg');"
          >
            <div class="absolute inset-0 bg-gradient-to-r from-[#1f1024]/93 via-[#2f1629]/80 to-[#1a132c]/45 md:to-[#1a132c]/20"></div>
            <div class="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8 lg:px-10 py-12 sm:py-16">
              <div class="max-w-xl">
                <div class="inline-flex items-center gap-2 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-[#f1bc7a] mb-3">
                  <span class="w-7 h-[2px] bg-[#f1bc7a]"></span>
                  <span>${ZALO_GROUP_NAME}</span>
                </div>
                <h2 class="font-display text-5xl sm:text-6xl lg:text-[72px] font-extrabold uppercase leading-[1.08] tracking-wide text-white">
                  Học cùng nhau<br />
                  <span class="text-[#f1bc7a]">Hỏi bài & Nhận đề</span>
                </h2>
                <p class="mt-4 text-sm sm:text-base text-[#f5e9dc] leading-relaxed max-w-lg font-medium">
                  Tham gia nhóm Zalo miễn phí để nhận file PDF đề ôn mới hàng tuần, gửi ảnh câu hỏi khó sau khi làm bài để được hướng dẫn chi tiết và cập nhật lịch ôn thi định kỳ.
                </p>
                <div class="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="${ZALO_GROUP_URL}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[4px] bg-[#0068FF] hover:bg-[#0052CC] text-white text-xs sm:text-[13px] font-black uppercase tracking-[0.07em] shadow-lg transition"
                  >
                    ${renderZaloIconSvg(19, 'white')}
                    <span>Tham gia nhóm Zalo ngay →</span>
                  </a>
                  <button onclick="window.SpaceXApp.navigate('#/register')" class="hl-outline-btn hl-outline-cream">
                    Tạo tài khoản web
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Nút chuyển trái / phải -->
          <button
            type="button"
            onclick="window.SpaceXApp.stepHeroSlide(-1)"
            aria-label="Banner trước"
            class="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-[#b22830] text-white items-center justify-center border border-white/25 transition"
          >
            ‹
          </button>
          <button
            type="button"
            onclick="window.SpaceXApp.stepHeroSlide(1)"
            aria-label="Banner tiếp theo"
            class="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/25 hover:bg-[#b22830] text-white items-center justify-center border border-white/25 transition"
          >
            ›
          </button>

          <!-- Chấm tròn chuyển slide dưới cùng -->
          <div class="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5" role="tablist" aria-label="Chọn slide banner">
            <button type="button" data-hero-dot="0" onclick="window.SpaceXApp.setHeroSlide(0)" aria-label="Slide 1" class="w-3 h-3 rounded-full border-2 border-white bg-[#f1bc7a] transition cursor-pointer"></button>
            <button type="button" data-hero-dot="1" onclick="window.SpaceXApp.setHeroSlide(1)" aria-label="Slide 2" class="w-3 h-3 rounded-full border-2 border-white/80 bg-transparent hover:bg-white/40 transition cursor-pointer"></button>
            <button type="button" data-hero-dot="2" onclick="window.SpaceXApp.setHeroSlide(2)" aria-label="Slide 3" class="w-3 h-3 rounded-full border-2 border-white/80 bg-transparent hover:bg-white/40 transition cursor-pointer"></button>
          </div>
        </div>
      </section>

      <!-- 3. DẢI CHUYÊN ĐỀ 1: 23 ĐỀ CUỐI HK1 (Nền nâu Espresso đậm - Chữ bên trái) -->
      <section
        id="band-hk1"
        class="relative w-full min-h-[410px] sm:min-h-[460px] lg:min-h-[500px] flex items-center overflow-hidden bg-[#24160f] bg-cover bg-[position:80%_center] sm:bg-right"
        style="background-image: url('/assets/band-hk1.jpg');"
      >
        <div class="absolute inset-0 bg-gradient-to-r from-[#170c08]/96 via-[#1d110b]/93 to-[#170c08]/88 md:from-[#1d110b]/96 md:via-[#24160f]/68 md:to-transparent"></div>
        <div class="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
          <div class="max-w-lg">
            <div class="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#e7c59a]/80 mb-2">
              Toán 12 · Luyện đề trực tuyến
            </div>
            <h2 class="font-display text-5xl sm:text-6xl font-extrabold uppercase text-[#f1bc7a] tracking-wide leading-[1.06]">
              ${hk1Count} Đề Cuối HK1
            </h2>
            <p class="mt-4 text-sm sm:text-[15px] text-[#f4eadf] leading-relaxed font-medium">
              Bộ đề Ôn tập Cuối Học Kì I gồm trọn bộ ${hk1Count} đề thi sát đề trường/sở, kèm đồ thị hàm số, hình vẽ và bảng biến thiên sắc nét. Bấm giờ thi thật hoặc làm tự do không giới hạn, đối chiếu đáp án chi tiết ngay lập tức.
            </p>
            <div class="mt-3 text-xs font-bold uppercase tracking-wider text-[#f1bc7a]/90">
              12 Trắc nghiệm &nbsp;•&nbsp; 4 Đúng/Sai &nbsp;•&nbsp; 6 Trả lời ngắn
            </div>
            <div class="mt-7 flex flex-wrap items-center gap-3">
              <button onclick="window.SpaceXApp.navigate('#/register')" class="hl-outline-btn hl-outline-gold">
                Khám phá thêm
              </button>
              <a
                href="#landing-hk1"
                onclick="document.getElementById('landing-hk1')?.scrollIntoView({behavior:'smooth'});return false;"
                class="text-xs font-bold uppercase tracking-wider text-[#f4eadf] hover:text-[#f1bc7a] underline underline-offset-4 px-2 py-2 transition"
              >
                Chọn nhanh đề →
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. DẢI CHUYÊN ĐỀ 2: TOÁN 12 SGK MỚI (Nền kem xanh dịu - Ảnh trái, Chữ bên phải) -->
      <section
        id="band-toan12"
        class="relative w-full min-h-[410px] sm:min-h-[460px] lg:min-h-[500px] flex items-center overflow-hidden bg-[#ebf0e9] bg-cover bg-[position:20%_center] sm:bg-left"
        style="background-image: url('/assets/band-toan12.jpg');"
      >
        <div class="absolute inset-0 bg-gradient-to-l from-[#ebf0e9]/98 via-[#ebf0e9]/95 to-[#ebf0e9]/90 md:from-[#ebf0e9]/97 md:via-[#ebf0e9]/68 md:to-transparent"></div>
        <div class="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8 lg:px-10 py-14 sm:py-16 flex justify-end">
          <div class="max-w-lg md:text-right">
            <div class="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0d623c]/80 mb-2">
              Trọng tâm 8+ 9+ · Theo từng tiết học
            </div>
            <h2 class="font-display text-5xl sm:text-6xl font-extrabold uppercase text-[#0d623c] tracking-wide leading-[1.02]">
              Toán 12 SGK Mới
            </h2>
            <p class="mt-4 text-sm sm:text-[15px] text-[#28362e] leading-relaxed font-medium">
              Phân chia bài bản theo ${s.grade12Chapters} chương trọng tâm: Ứng dụng đạo hàm khảo sát hàm số, Vectơ trong không gian, Hệ tọa độ Oxyz, Nguyên hàm – Tích phân và Thống kê. Luyện chắc bản chất trước khi bước vào giai đoạn tổng ôn.
            </p>
            <div class="mt-3 text-xs font-bold uppercase tracking-wider text-[#0d623c]">
              ${s.grade12Chapters} Chương học &nbsp;•&nbsp; Công thức LaTeX chuẩn &nbsp;•&nbsp; Miễn phí
            </div>
            <div class="mt-7 flex flex-wrap items-center md:justify-end gap-3">
              <button onclick="window.SpaceXApp.navigate('#/register')" class="hl-outline-btn hl-outline-green">
                Khám phá thêm
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. DẢI CHUYÊN ĐỀ 3: LỘ TRÌNH TOÁN 11 (Nền nâu đất ấm - Chữ bên trái) -->
      <section
        id="band-toan11"
        class="relative w-full min-h-[410px] sm:min-h-[460px] lg:min-h-[500px] flex items-center overflow-hidden bg-[#7a3c2c] bg-cover bg-[position:80%_center] sm:bg-right"
        style="background-image: url('/assets/band-toan11.jpg');"
      >
        <div class="absolute inset-0 bg-gradient-to-r from-[#542418]/96 via-[#662e20]/92 to-[#542418]/86 md:from-[#5e2a1d]/95 md:via-[#7a3c2c]/62 md:to-transparent"></div>
        <div class="relative z-10 max-w-6xl mx-auto w-full px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
          <div class="max-w-lg">
            <div class="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#fce0be]/85 mb-2">
              Nền tảng xuất phát sớm · Chuẩn SGK
            </div>
            <h2 class="font-display text-5xl sm:text-6xl font-extrabold uppercase text-[#fff3e2] tracking-wide leading-[1.02]">
              Lộ trình Toán 11
            </h2>
            <p class="mt-4 text-sm sm:text-[15px] text-[#fdecd8] leading-relaxed font-medium">
              Khung chương trình đầy đủ ${s.grade11Chapters} chương học bài bản từ Hàm số lượng giác, Dãy số – Cấp số, Giới hạn, Quan hệ song song & vuông góc trong không gian đến Hàm số Mũ – Lôgarit và Đạo hàm.
            </p>
            <div class="mt-3 text-xs font-bold uppercase tracking-wider text-[#fce0be]">
              ${s.grade11Chapters} Chương nền tảng &nbsp;•&nbsp; Cập nhật liên tục &nbsp;•&nbsp; Miễn phí
            </div>
            <div class="mt-7 flex flex-wrap items-center gap-3">
              <button onclick="window.SpaceXApp.navigate('#/register')" class="hl-outline-btn hl-outline-espresso">
                Khám phá thêm
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. DẢI MỞ NHANH BỘ 23 ĐỀ CUỐI HK1 -->
      <section id="landing-hk1" class="bg-[#faf6f0] border-b border-[#e5d9c8] py-10 sm:py-12">
        <div class="max-w-6xl mx-auto px-5 sm:px-8">
          <div class="flex flex-wrap items-end justify-between gap-4 mb-5">
            <div>
              <div class="w-12 h-1 bg-[#b22830] mb-2.5"></div>
              <h2 class="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#53382c] tracking-wide leading-none">
                Mở nhanh bộ ${hk1Count} Đề thi Cuối HK1
              </h2>
              <p class="text-xs sm:text-sm text-[#6c584c] mt-1.5">
                Chọn bất kỳ đề nào để đăng ký tài khoản miễn phí trong 15 giây và bắt đầu làm bài ngay
              </p>
            </div>
            <button onclick="window.SpaceXApp.navigate('#/register')" class="btn btn-primary text-xs uppercase tracking-wider px-5 py-2.5">
              Vào kho đề ngay →
            </button>
          </div>
          <div class="flex flex-wrap gap-2">
            ${hk1Chips}
          </div>
        </div>
      </section>

      <!-- 7. KHỐI ĐÔI 50/50 CUỐI TRANG: CỘNG ĐỒNG ZALO (TRÁI) & TIN MỚI NHẤT (PHẢI) -->
      <section class="grid grid-cols-1 lg:grid-cols-2 w-full">
        <!-- Nửa trái: Cộng đồng Zalo (phong cách khung "Quán mới" tối ấm) -->
        <div
          id="landing-community"
          class="relative min-h-[420px] sm:min-h-[470px] flex flex-col justify-between p-7 sm:p-10 lg:p-12 bg-[#23140e] bg-cover bg-center text-white overflow-hidden"
          style="background-image: url('/assets/community-study.jpg');"
        >
          <div class="absolute inset-0 bg-gradient-to-t from-[#190e09]/95 via-[#2a1710]/68 to-[#190e09]/58"></div>

          <div class="relative z-10 flex items-center justify-between gap-4">
            <h2 class="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-white">
              Cộng đồng Zalo
            </h2>
            <a
              href="${ZALO_GROUP_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-[#0068FF] border border-white/30 text-[11px] font-bold text-white transition"
            >
              ${renderZaloIconSvg(16, 'badge')}
              <span>Mở nhóm</span>
            </a>
          </div>

          <div class="relative z-10 mt-16 max-w-lg">
            <div data-comm-slide="0">
              <h3 class="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-[#f1bc7a]">
                Tặng file PDF đề ôn mới hàng tuần
              </h3>
              <p class="mt-2 text-xs sm:text-sm text-[#f3e8dc] leading-relaxed">
                Cập nhật sớm bộ đề kiểm tra trường/sở Toán 11 & 12, thông báo ngay khi có đề mới đăng trên web Space X Math.
              </p>
            </div>
            <div data-comm-slide="1" class="hidden">
              <h3 class="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-[#f1bc7a]">
                Hỏi bài khó & giải đáp sau bài thi
              </h3>
              <p class="mt-2 text-xs sm:text-sm text-[#f3e8dc] leading-relaxed">
                Chụp màn hình câu làm sai gửi trực tiếp vào nhóm để anh/thầy và các bạn cùng hướng dẫn chi tiết cách giải.
              </p>
            </div>
            <div data-comm-slide="2" class="hidden">
              <h3 class="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-[#f1bc7a]">
                Đồng hành mục tiêu 8+ / 9+ Toán THPT
              </h3>
              <p class="mt-2 text-xs sm:text-sm text-[#f3e8dc] leading-relaxed">
                Chia sẻ mẹo giải nhanh 3 dạng thức Bộ GD&ĐT, lịch ôn thi định kỳ và hỗ trợ cấp lại mật khẩu tài khoản nhanh chóng.
              </p>
            </div>

            <div class="mt-5 flex flex-wrap items-center gap-4">
              ${renderChristmasToggleBtn('landing')}

              <a
                href="${ZALO_GROUP_URL}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-[4px] bg-[#0068FF] hover:bg-[#0052CC] text-white text-xs font-extrabold uppercase tracking-wider shadow-md transition"
              >
                ${renderZaloIconSvg(18, 'white')}
                <span>Tham gia nhóm Zalo ngay ›</span>
              </a>
            </div>

            <!-- Chấm chuyển nội dung nổi bật -->
            <div class="mt-5 flex items-center gap-2">
              <button type="button" data-comm-dot="0" onclick="window.SpaceXApp.setCommunityHighlight(0)" aria-label="Điểm nổi bật 1" class="w-2.5 h-2.5 rounded-full bg-[#f1bc7a] cursor-pointer"></button>
              <button type="button" data-comm-dot="1" onclick="window.SpaceXApp.setCommunityHighlight(1)" aria-label="Điểm nổi bật 2" class="w-2.5 h-2.5 rounded-full bg-white/40 hover:bg-white/70 cursor-pointer"></button>
              <button type="button" data-comm-dot="2" onclick="window.SpaceXApp.setCommunityHighlight(2)" aria-label="Điểm nổi bật 3" class="w-2.5 h-2.5 rounded-full bg-white/40 hover:bg-white/70 cursor-pointer"></button>
            </div>
          </div>
        </div>

        <!-- Nửa phải: Tin mới nhất & Điểm nổi bật (phong cách khung kem nhạt) -->
        <div id="landing-news" class="hl-news-panel flex flex-col justify-between p-7 sm:p-10 lg:p-12">
          <div>
            <div class="flex items-baseline justify-between gap-4 pb-4 border-b border-[#dcd0bf]">
              <h2 class="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-[#53382c]">
                Tin mới nhất
              </h2>
              <button
                onclick="window.SpaceXApp.navigate('#/register')"
                class="text-xs font-bold text-[#53382c] hover:text-[#b22830] underline underline-offset-4 cursor-pointer transition"
              >
                Xem toàn bộ ›
              </button>
            </div>

            <div class="mt-5 space-y-4">
              <button
                onclick="window.SpaceXApp.navigate('#/register')"
                class="hl-news-row w-full text-left flex items-center gap-4 group cursor-pointer"
              >
                <div class="w-28 h-[72px] rounded-[3px] overflow-hidden shrink-0 bg-[#24160f] border border-[#dcd0bf]">
                  <img src="/assets/band-hk1.jpg" alt="Bộ đề Cuối HK1 Toán 12" class="hl-news-thumb w-full h-full object-cover object-right transition duration-300" loading="lazy" />
                </div>
                <div class="min-w-0">
                  <div class="hl-news-title text-xs sm:text-[13px] font-extrabold uppercase text-[#2d1e17] leading-snug transition">
                    Trọn bộ ${hk1Count} đề ôn thi Cuối HK1 Toán 12 đã sẵn sàng trên hệ thống
                  </div>
                  <div class="text-[11px] text-[#7a6456] font-medium mt-1">
                    📅 Miễn phí · ${s.totalQuestions} câu hỏi chuẩn 3 dạng thức Bộ GD&ĐT
                  </div>
                </div>
              </button>

              <button
                onclick="window.SpaceXApp.navigate('#/register')"
                class="hl-news-row w-full text-left flex items-center gap-4 group cursor-pointer"
              >
                <div class="w-28 h-[72px] rounded-[3px] overflow-hidden shrink-0 bg-[#8c1c23] border border-[#dcd0bf]">
                  <img src="/assets/hero-math.jpg" alt="Chấm điểm tự động thang 10" class="hl-news-thumb w-full h-full object-cover object-right transition duration-300" loading="lazy" />
                </div>
                <div class="min-w-0">
                  <div class="hl-news-title text-xs sm:text-[13px] font-extrabold uppercase text-[#2d1e17] leading-snug transition">
                    Chấm điểm tự động thang 10 & tự lưu nháp chống mất bài làm
                  </div>
                  <div class="text-[11px] text-[#7a6456] font-medium mt-1">
                    ⚡ Quy đổi tỉ lệ điểm chuẩn Trắc nghiệm, Đúng/Sai & Trả lời ngắn
                  </div>
                </div>
              </button>

              <button
                onclick="window.SpaceXApp.navigate('#/register')"
                class="hl-news-row w-full text-left flex items-center gap-4 group cursor-pointer"
              >
                <div class="w-28 h-[72px] rounded-[3px] overflow-hidden shrink-0 bg-[#ebf0e9] border border-[#dcd0bf]">
                  <img src="/assets/band-toan12.jpg" alt="Lộ trình Toán 11 và Toán 12" class="hl-news-thumb w-full h-full object-cover object-left transition duration-300" loading="lazy" />
                </div>
                <div class="min-w-0">
                  <div class="hl-news-title text-xs sm:text-[13px] font-extrabold uppercase text-[#2d1e17] leading-snug transition">
                    Theo dõi chuỗi Streak ngày, bảng xếp hạng & lịch sử điểm chi tiết
                  </div>
                  <div class="text-[11px] text-[#7a6456] font-medium mt-1">
                    🏆 Đầy đủ ${s.grade12Chapters} chương Toán 12 & ${s.grade11Chapters} chương Toán 11 SGK mới
                  </div>
                </div>
              </button>
            </div>
          </div>

          <!-- Thanh kêu gọi tham gia Zalo kiểu thanh đăng ký nhận bản tin -->
          <div class="mt-7 pt-5 border-t border-[#dcd0bf]">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#53382c] mb-2">
              Nhận file PDF đề mới & giải đáp bài tập qua Zalo
            </div>
            <div class="flex flex-col sm:flex-row items-stretch rounded-[3px] overflow-hidden border border-[#d1c1ad] shadow-sm">
              <div class="flex-1 bg-white px-3.5 py-2.5 text-xs text-[#5d493e] font-medium flex items-center gap-2">
                ${renderZaloIconSvg(18, 'badge')}
                <span class="truncate">${ZALO_GROUP_NAME}</span>
              </div>
              ${renderChristmasToggleBtn('landing')}

              <a
                href="${ZALO_GROUP_URL}"
                target="_blank"
                rel="noopener noreferrer"
                class="px-5 py-2.5 bg-[#b22830] hover:bg-[#53382c] text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 transition shrink-0"
              >
                <span>Vào ngay</span>
                <span>→</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- 8. FOOTER NÂU ESPRESSO (#53382C) -->
      <footer class="bg-[#53382c] text-[#f0e2d4] py-6 mt-auto border-t border-[#3b251c]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div class="flex flex-wrap items-center gap-3">
            <a
              href="${ZALO_GROUP_URL}"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Mở nhóm Zalo Space X Math"
              class="w-7 h-7 rounded-[3px] bg-white hover:bg-[#f1bc7a] flex items-center justify-center transition"
            >
              ${renderZaloIconSvg(18, 'badge')}
            </a>
            <span class="text-[#e6d5c3]">
              © 2026 <strong class="text-white">Space X Math</strong>. Nền tảng luyện đề Toán THPT miễn phí.
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold text-[#f3e5d7]">
            <button onclick="window.SpaceXApp.navigate('#/login')" class="hover:text-[#f1bc7a] transition cursor-pointer">Đăng nhập</button>
            <button onclick="window.SpaceXApp.navigate('#/register')" class="hover:text-[#f1bc7a] transition cursor-pointer">Đăng ký học sinh</button>
            <button onclick="window.SpaceXApp.navigate('#/forgot-password')" class="hover:text-[#f1bc7a] transition cursor-pointer">Quên mật khẩu</button>
            <a href="${ZALO_GROUP_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-[#f1bc7a] hover:text-white transition">
              <span>✉</span>
              <span>Nhóm Zalo Cộng đồng</span>
            </a>
          </div>
        </div>
      </footer>

      ${renderFloatingZaloButton()}
    </div>
  `;
}
