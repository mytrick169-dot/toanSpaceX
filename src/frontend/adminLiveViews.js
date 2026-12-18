import { renderMathText } from './mathRenderer.js';
import { renderStudentDashboardView, formatRemainingTime } from './studentViews.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseUtcDateMs(dtStr) {
  if (!dtStr) return 0;
  const s = String(dtStr).trim();
  if (!s) return 0;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
    const ms = Date.parse(`${s.replace(' ', 'T')}Z`);
    return Number.isNaN(ms) ? 0 : ms;
  }
  const ms = Date.parse(s);
  return Number.isNaN(ms) ? 0 : ms;
}

function formatVnDateTime(dtStr, withSeconds = false) {
  const ms = parseUtcDateMs(dtStr);
  if (!ms) return '---';
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  const time = withSeconds
    ? `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${time} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatVnTimeOnly(dtStr) {
  const ms = parseUtcDateMs(dtStr);
  if (!ms) return '--:--:--';
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatRelativeAgo(dtStr) {
  const ms = parseUtcDateMs(dtStr);
  if (!ms) return 'Chưa có hoạt động';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 5) return 'Vừa xong';
  if (diffSec < 60) return `${diffSec} giây trước`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} ngày trước`;
}

function getInitials(fullName) {
  const parts = String(fullName || 'HS').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function renderStatusBadge(student, compact = false) {
  const sizeCls = compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  if (student.isTakingExam && student.tabVisible === false) {
    return `
      <span class="inline-flex items-center gap-1.5 ${sizeCls} rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300">
        <span class="relative flex h-2 w-2">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-amber-600"></span>
        </span>
        Đang làm bài • Rời tab
      </span>
    `;
  }
  if (student.isTakingExam) {
    return `
      <span class="inline-flex items-center gap-1.5 ${sizeCls} rounded-full font-bold bg-red-100 text-[#8f1d24] border border-red-300">
        <span class="relative flex h-2 w-2">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-[#b22830]"></span>
        </span>
        Đang làm bài trực tiếp
      </span>
    `;
  }
  if (student.isOnline && student.tabVisible === false) {
    return `
      <span class="inline-flex items-center gap-1.5 ${sizeCls} rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <span class="w-2 h-2 rounded-full bg-amber-500"></span>
        Online • Đang rời tab
      </span>
    `;
  }
  if (student.isOnline) {
    return `
      <span class="inline-flex items-center gap-1.5 ${sizeCls} rounded-full font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
        <span class="relative flex h-2 w-2">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        Đang Online
      </span>
    `;
  }
  if (student.hasInProgressAttempt) {
    return `
      <span class="inline-flex items-center gap-1.5 ${sizeCls} rounded-full font-bold bg-sky-50 text-sky-800 border border-sky-200">
        <span class="w-2 h-2 rounded-full bg-sky-500"></span>
        Offline • Còn bài làm dở
      </span>
    `;
  }
  return `
    <span class="inline-flex items-center gap-1.5 ${sizeCls} rounded-full font-semibold bg-slate-100 text-slate-600 border border-slate-200">
      <span class="w-2 h-2 rounded-full bg-slate-400"></span>
      Offline
    </span>
  `;
}

/**
 * 1. PHÒNG THEO DÕI TRỰC TIẾP 1-1 TOÀN LỚP (#/admin/live)
 */
export function renderAdminLiveOverviewView(data, uiState = {}) {
  const summary = data?.summary || { total: 0, online: 0, takingExam: 0, awayTab: 0, inProgressTotal: 0, offline: 0 };
  const allStudents = Array.isArray(data?.students) ? data.students : [];
  const filter = uiState.filter || 'ALL';
  const searchRaw = uiState.search || '';
  const search = searchRaw.trim().toLowerCase();
  const paused = Boolean(uiState.paused);
  const lastUpdated = data?.serverTime ? formatVnTimeOnly(data.serverTime) : '--:--:--';

  const filtered = allStudents.filter((s) => {
    if (filter === 'TAKING' && !s.isTakingExam) return false;
    if (filter === 'ONLINE' && !s.isOnline) return false;
    if (filter === 'IN_PROGRESS' && !s.hasInProgressAttempt) return false;
    if (search) {
      const hay = `${s.fullName} ${s.username} ${s.className} ${s.activeAttempt?.examTitle || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const filterPills = [
    { key: 'ALL', label: `Tất cả (${summary.total})` },
    { key: 'TAKING', label: `🔴 Đang làm bài (${summary.takingExam})` },
    { key: 'ONLINE', label: `🟢 Đang Online (${summary.online})` },
    { key: 'IN_PROGRESS', label: `⏳ Có bài làm dở (${summary.inProgressTotal})` },
  ];

  return `
    <div class="space-y-5">
      <!-- Header -->
      <div class="card p-5 bg-gradient-to-r from-[#3b251c] via-[#53382c] to-[#8f1d24] text-white border-0 shadow-md">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/15 border border-[#f1bc7a]/40 text-[#fce0be] text-[11px] font-bold uppercase tracking-wide mb-2">
              <span class="relative flex h-2 w-2">
                ${
                  paused
                    ? `<span class="relative inline-flex rounded-full h-2 w-2 bg-slate-300"></span>`
                    : `<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f1bc7a] opacity-80"></span>
                       <span class="relative inline-flex rounded-full h-2 w-2 bg-[#f1bc7a]"></span>`
                }
              </span>
              <span>${paused ? 'Đã tạm dừng tự cập nhật' : 'Đang tự cập nhật mỗi 3 giây'} • Đồng bộ lúc ${lastUpdated}</span>
            </div>
            <h1 class="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide">
              Phòng Theo dõi Trực tiếp 1-1
            </h1>
            <p class="text-xs sm:text-sm text-[#f7e5d7] mt-1 max-w-2xl">
              Quan sát toàn bộ hoạt động làm bài của từng học sinh bên trong Space X Math theo thời gian thực (chế độ chỉ xem, không ảnh hưởng bài làm của học sinh).
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="window.SpaceXApp.toggleAdminLivePause()" class="btn bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-bold">
              ${paused ? '▶️ Tiếp tục (3s)' : '⏸️ Tạm dừng'}
            </button>
            <button onclick="window.SpaceXApp.refreshAdminLiveNow()" class="btn bg-[#f1bc7a] hover:bg-white text-[#3a1c11] text-xs font-extrabold">
              🔄 Làm mới ngay
            </button>
            <button onclick="window.SpaceXApp.navigate('#/admin/students')" class="btn bg-[#2d1e17] hover:bg-black/60 text-[#f6d9b3] border border-[#f1bc7a]/30 text-xs">
              ← Quản lý Học sinh
            </button>
          </div>
        </div>
      </div>

      <!-- 4 KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div class="card p-4 border-l-4 border-l-[#b22830] bg-white">
          <div class="text-xs font-bold uppercase text-[#8f1d24]">Đang làm bài ngay lúc này</div>
          <div class="text-3xl font-black text-[#b22830] mt-1">${summary.takingExam} <span class="text-xs font-medium text-slate-500">học sinh</span></div>
          <div class="text-[11px] text-slate-500 mt-0.5">Ưu tiên hiển thị trên cùng</div>
        </div>
        <div class="card p-4 border-l-4 border-l-emerald-500 bg-white">
          <div class="text-xs font-bold uppercase text-emerald-700">Đang Online</div>
          <div class="text-3xl font-black text-emerald-700 mt-1">${summary.online} <span class="text-xs font-medium text-slate-500">/ ${summary.total} em</span></div>
          <div class="text-[11px] text-slate-500 mt-0.5">Hoạt động trong 4 phút gần nhất</div>
        </div>
        <div class="card p-4 border-l-4 border-l-amber-500 bg-white">
          <div class="text-xs font-bold uppercase text-amber-700">Đang rời tab</div>
          <div class="text-3xl font-black text-amber-600 mt-1">${summary.awayTab} <span class="text-xs font-medium text-slate-500">học sinh</span></div>
          <div class="text-[11px] text-slate-500 mt-0.5">Chuyển sang tab hoặc cửa sổ khác</div>
        </div>
        <div class="card p-4 border-l-4 border-l-[#53382c] bg-white">
          <div class="text-xs font-bold uppercase text-[#53382c]">Có bài làm dở</div>
          <div class="text-3xl font-black text-[#53382c] mt-1">${summary.inProgressTotal} <span class="text-xs font-medium text-slate-500">lượt thi</span></div>
          <div class="text-[11px] text-slate-500 mt-0.5">Chưa bấm nộp (kể cả đã offline)</div>
        </div>
      </div>

      <!-- Bộ lọc & Tìm kiếm -->
      <div class="card p-3.5 bg-white flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5">
          ${filterPills
            .map(
              (p) => `
            <button
              type="button"
              onclick="window.SpaceXApp.setAdminLiveFilter('${p.key}')"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                filter === p.key
                  ? 'bg-[#b22830] text-white border-[#b22830] shadow-xs'
                  : 'bg-[#faf6f0] text-[#4d372c] border-[#e0cbb2] hover:bg-[#efe4d4]'
              }"
            >
              ${p.label}
            </button>
          `
            )
            .join('')}
        </div>
        <div class="flex-1 min-w-[220px] max-w-sm">
          <input
            id="admin-live-search"
            type="text"
            value="${escapeHtml(searchRaw)}"
            oninput="window.SpaceXApp.setAdminLiveSearch(this.value)"
            placeholder="Tìm tên, @username, lớp hoặc tên đề..."
            class="input text-xs w-full"
          />
        </div>
      </div>

      <!-- Danh sách thẻ học sinh -->
      ${
        filtered.length === 0
          ? `<div class="card p-10 text-center bg-white">
               <div class="text-3xl mb-2">👀</div>
               <div class="text-sm font-bold text-slate-700">Chưa có học sinh nào khớp bộ lọc hiện tại.</div>
               <p class="text-xs text-slate-500 mt-1">Khi học sinh đăng nhập hoặc mở đề trên Space X Math, màn hình này sẽ tự động cập nhật sau 3 giây.</p>
               ${
                 filter !== 'ALL' || search
                   ? `<button onclick="window.SpaceXApp.setAdminLiveFilter('ALL'); window.SpaceXApp.setAdminLiveSearch('');" class="btn btn-secondary text-xs mt-3">Xem toàn bộ ${summary.total} học sinh</button>`
                   : ''
               }
             </div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${filtered.map((s) => renderLiveStudentCard(s)).join('')}
             </div>`
      }
    </div>
  `;
}

function renderLiveStudentCard(s) {
  const att = s.activeAttempt;
  const pct = att && att.totalQuestions > 0 ? Math.round((att.answeredCount / att.totalQuestions) * 100) : 0;
  const borderCls = s.isTakingExam
    ? s.tabVisible === false
      ? 'border-2 border-amber-400 bg-amber-50/20'
      : 'border-2 border-[#b22830]/70 bg-red-50/15'
    : s.isOnline
      ? 'border border-emerald-300 bg-white'
      : 'border border-slate-200 bg-white';

  return `
    <div class="card p-4 ${borderCls} flex flex-col justify-between gap-3 hover:shadow-md transition">
      <div class="space-y-3">
        <!-- Dòng trên: Avatar + Tên + Badge -->
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${
              s.isTakingExam
                ? 'bg-[#b22830] text-white'
                : s.isOnline
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#e8dccb] text-[#53382c]'
            }">
              ${escapeHtml(getInitials(s.fullName))}
            </div>
            <div class="min-w-0">
              <div class="font-bold text-slate-900 text-sm truncate">${escapeHtml(s.fullName)}</div>
              <div class="text-xs text-slate-500 truncate">
                @${escapeHtml(s.username)} • Lớp <strong>${escapeHtml(s.className || '---')}</strong>
              </div>
              <div class="text-[11px] text-slate-400 mt-0.5">
                🕒 ${formatRelativeAgo(s.lastSeenAt)}
              </div>
            </div>
          </div>
          <div class="shrink-0 text-right space-y-1">
            ${renderStatusBadge(s, true)}
            ${
              s.tabSwitchCount > 0
                ? `<div class="text-[10px] font-bold text-amber-700">⚠️ Đã rời tab ${s.tabSwitchCount} lần</div>`
                : ''
            }
          </div>
        </div>

        <!-- Màn hình hiện tại -->
        <div class="px-3 py-2 rounded-lg bg-[#faf6f0] border border-[#e6d7c3] text-xs text-[#3b251c] flex items-center gap-2">
          <span class="shrink-0">📍</span>
          <span class="font-semibold truncate" title="${escapeHtml(s.routeLabel)}">${escapeHtml(s.routeLabel)}</span>
        </div>

        <!-- Tiến độ bài đang làm (nếu có) -->
        ${
          att
            ? `
          <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-bold text-slate-800 truncate flex-1" title="${escapeHtml(att.examTitle)}">
                📝 ${escapeHtml(att.examTitle)}
              </div>
              <div class="text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                att.isExpired
                  ? 'bg-red-100 text-red-700'
                  : 'bg-white border border-slate-200 text-slate-700'
              }">
                ${att.isExpired ? 'Hết giờ' : `⏱ ${formatRemainingTime(att.remainingSeconds)}`}
              </div>
            </div>
            <div class="flex items-center gap-2.5">
              <div class="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div class="h-full ${s.isTakingExam ? 'bg-[#b22830]' : 'bg-emerald-500'} transition-all" style="width: ${pct}%"></div>
              </div>
              <span class="text-xs font-bold text-slate-700 shrink-0">${att.answeredCount}/${att.totalQuestions} câu (${pct}%)</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                ${att.questionNumber ? `<strong class="text-[#b22830]">Đang xem Câu ${att.questionNumber}</strong>` : 'Chờ tín hiệu câu hiện tại'}
                ${att.flaggedCount > 0 ? ` • 🚩 ${att.flaggedCount} câu đánh dấu` : ''}
              </span>
              <span>${att.lastAnswerAt ? `Lưu nháp: ${formatRelativeAgo(att.lastAnswerAt)}` : 'Chưa chọn câu nào'}</span>
            </div>
          </div>
        `
            : `
          <div class="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>Đã nộp: <strong class="text-slate-800">${s.submissionCount} lượt</strong></span>
            <span>Điểm TB: <strong class="text-[#b22830]">${s.averageScore}/10</strong></span>
            <span>🔥 ${s.streakDays} ngày</span>
          </div>
        `
        }
      </div>

      <!-- Nút mở màn hình 1-1 -->
      <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <span class="text-[11px] text-slate-400">
          ${att ? `Lượt #${att.attemptId}` : 'Xem trang chủ, bài nộp & nhật ký'}
        </span>
        <button
          onclick="window.SpaceXApp.navigate('#/admin/live/${s.id}')"
          class="btn ${
            s.isTakingExam
              ? 'bg-[#b22830] hover:bg-[#8f1d24] text-white'
              : 'bg-[#53382c] hover:bg-[#3b251c] text-white'
          } text-xs font-bold px-3.5 py-1.5 shadow-xs"
        >
          👁️ Xem 1-1 trực tiếp →
        </button>
      </div>
    </div>
  `;
}

/**
 * 2. PHÒNG XEM TRỰC TIẾP 1-1 CỦA 1 HỌC SINH (#/admin/live/:studentId)
 */
export function renderAdminLiveStudentMirrorView(data, uiState = {}) {
  const { student, dashboard, attempts = [], activeAttempt, loginLogs = [], activityLogs = [], dailyStats = [] } = data;
  const tab = uiState.tab || 'live';
  const paused = Boolean(uiState.paused);
  const lastUpdated = data?.serverTime ? formatVnTimeOnly(data.serverTime) : '--:--:--';

  const tabs = [
    { key: 'live', label: activeAttempt?.attempt?.status === 'IN_PROGRESS' ? '🔴 Đang làm trực tiếp' : '📝 Màn hình bài làm' },
    { key: 'dashboard', label: '🏠 Góc nhìn Trang chủ HS' },
    { key: 'attempts', label: `🕒 Tất cả bài làm (${attempts.length})` },
    { key: 'logs', label: '📋 Nhật ký & Đường đi' },
  ];

  return `
    <div class="space-y-4">
      <!-- Banner phía trên: Chế độ chỉ xem + Thông tin sống của HS -->
      <div class="card p-4 bg-gradient-to-r from-[#2d1e17] via-[#53382c] to-[#8f1d24] text-white border-0 shadow-lg">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="space-y-1.5 min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-[#f1bc7a] text-[#2d1e17] text-[10px] font-black uppercase tracking-wider">
                👁️ CHẾ ĐỘ XEM 1-1 • CHỈ XEM
              </span>
              ${renderStatusBadge(student, true)}
              ${
                student.tabSwitchCount > 0
                  ? `<span class="px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-300 text-amber-100 text-[11px] font-bold">
                       ⚠️ Rời tab ${student.tabSwitchCount} lần
                     </span>`
                  : ''
              }
              <span class="text-[11px] text-[#f6dfd0]">
                ${paused ? '⏸️ Tạm dừng' : `🟢 Tự cập nhật 3s • ${lastUpdated}`}
              </span>
            </div>

            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                ${escapeHtml(student.fullName)}
              </h1>
              <span class="text-xs text-[#f6dfd0]">
                @${escapeHtml(student.username)} • Lớp <strong>${escapeHtml(student.className || '---')}</strong>
                • Online hôm nay: <strong>${student.todayOnlineMinutes || 0} phút</strong>
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#fce0be]">
              <span class="font-semibold">📍 Hiện tại: ${escapeHtml(student.routeLabel)}</span>
              <span class="text-[#f6dfd0]/80">• Tín hiệu gần nhất: ${formatRelativeAgo(student.lastSeenAt)}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button onclick="window.SpaceXApp.toggleAdminLivePause()" class="btn bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-bold">
              ${paused ? '▶️ Tiếp tục' : '⏸️ Tạm dừng'}
            </button>
            <button onclick="window.SpaceXApp.refreshAdminLiveNow()" class="btn bg-[#f1bc7a] hover:bg-white text-[#3a1c11] text-xs font-extrabold">
              🔄 Làm mới
            </button>
            <button onclick="window.SpaceXApp.navigate('#/admin/live')" class="btn bg-black/30 hover:bg-black/50 text-[#f6d9b3] border border-[#f1bc7a]/30 text-xs">
              ← Danh sách 1-1
            </button>
          </div>
        </div>
        <div class="mt-2 pt-2 border-t border-white/15 text-[11px] text-[#f6dfd0]/85 flex flex-wrap items-center justify-between gap-2">
          <span>🔒 Thao tác tại đây <strong>không làm thay đổi hay nộp bài</strong> của học sinh.</span>
          <span>Phạm vi theo dõi: chỉ hoạt động bên trong tab web Space X Math.</span>
        </div>
      </div>

      <!-- 4 Tab con -->
      <div class="flex flex-wrap items-center gap-1.5 bg-[#f3ece2] p-1.5 rounded-xl border border-[#e0cbb2]">
        ${tabs
          .map(
            (t) => `
          <button
            type="button"
            onclick="window.SpaceXApp.setAdminLiveTab('${t.key}')"
            class="px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              tab === t.key
                ? 'bg-[#b22830] text-white shadow-sm'
                : 'text-[#4d372c] hover:bg-[#e5d9c8]'
            }"
          >
            ${t.label}
          </button>
        `
          )
          .join('')}
      </div>

      <!-- Nội dung từng tab -->
      ${
        tab === 'live'
          ? renderMirrorLiveExamTab(student, attempts, activeAttempt, uiState)
          : tab === 'dashboard'
            ? renderMirrorDashboardTab(student, dashboard)
            : tab === 'attempts'
              ? renderMirrorAttemptsTab(attempts, activeAttempt?.attempt?.id)
              : renderMirrorLogsTab(student, loginLogs, activityLogs, dailyStats)
      }
    </div>
  `;
}

function renderMirrorLiveExamTab(student, attempts, activeAttempt, uiState) {
  const showAnswers = uiState.showAnswers !== false;
  const followStudent = uiState.followStudent !== false;
  const viewMode = uiState.viewMode || 'single';

  const attemptPickerHtml =
    attempts.length > 0
      ? `
      <div class="flex items-center gap-2 flex-1 min-w-[260px]">
        <label class="text-xs font-bold text-slate-600 shrink-0">Chọn bài làm:</label>
        <select
          onchange="window.SpaceXApp.setAdminLiveAttempt(this.value)"
          class="input text-xs flex-1"
        >
          ${attempts
            .map((a) => {
              const selected = activeAttempt && Number(activeAttempt.attempt.id) === Number(a.id);
              const tag =
                a.status === 'IN_PROGRESS'
                  ? '🔴 ĐANG LÀM'
                  : a.status === 'AUTO_SUBMITTED'
                    ? `⏰ TỰ NỘP (${a.total_score}/10)`
                    : `✓ ĐÃ NỘP (${a.total_score}/10)`;
              return `<option value="${a.id}" ${selected ? 'selected' : ''}>#${a.id} • ${tag} — ${escapeHtml(a.exam_title)} (${a.answered_count}/${a.total_questions})</option>`;
            })
            .join('')}
        </select>
      </div>
    `
      : '';

  if (!activeAttempt) {
    const latestSubmitted = attempts[0] || null;
    return `
      <div class="card p-8 bg-white text-center space-y-4">
        <div class="text-4xl">🖥️</div>
        <div class="space-y-1">
          <h2 class="text-lg font-bold text-slate-900">
            ${escapeHtml(student.fullName)} hiện không có bài nào đang mở làm dở
          </h2>
          <p class="text-sm text-slate-600">
            Màn hình hiện tại: <strong class="text-[#b22830]">${escapeHtml(student.routeLabel)}</strong>
          </p>
          <p class="text-xs text-slate-500">
            Ngay khi học sinh bấm "Bắt đầu làm bài" bất kỳ đề nào, màn hình này sẽ tự động hiển thị trực tiếp sau 3 giây.
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button onclick="window.SpaceXApp.setAdminLiveTab('dashboard')" class="btn bg-[#53382c] hover:bg-[#3b251c] text-white text-xs font-bold">
            🏠 Xem Góc nhìn Trang chủ HS
          </button>
          ${
            latestSubmitted
              ? `<button onclick="window.SpaceXApp.openAdminLiveAttempt(${latestSubmitted.id})" class="btn bg-[#b22830] hover:bg-[#8f1d24] text-white text-xs font-bold">
                   👁️ Soi bài nộp gần nhất (#${latestSubmitted.id} • ${latestSubmitted.total_score ?? '---'}/10)
                 </button>`
              : ''
          }
          <button onclick="window.SpaceXApp.setAdminLiveTab('logs')" class="btn btn-secondary text-xs">
            📋 Xem Nhật ký & Đường đi
          </button>
        </div>
      </div>
    `;
  }

  const { attempt, exam, questions = [], liveSummary } = activeAttempt;
  const isLiveInProgress = attempt.status === 'IN_PROGRESS';
  const isViewingStudentsLiveAttempt =
    isLiveInProgress &&
    student.isTakingExam &&
    Number(student.liveAttemptId) === Number(attempt.id);
  const studentQIdx =
    isViewingStudentsLiveAttempt && Number.isInteger(student.liveQuestionIndex)
      ? Math.max(0, Math.min(student.liveQuestionIndex, Math.max(0, questions.length - 1)))
      : null;

  const totalQ = questions.length;
  const rawIdx = Number.isInteger(uiState.selectedQIdx) ? uiState.selectedQIdx : 0;
  const safeIdx = Math.max(0, Math.min(rawIdx, Math.max(0, totalQ - 1)));
  const currentQ = questions[safeIdx];
  const pct = totalQ > 0 ? Math.round((liveSummary.answeredCount / totalQ) * 100) : 0;

  return `
    <div class="space-y-4">
      <!-- Thanh công cụ điều khiển chế độ xem -->
      <div class="card p-3.5 bg-white flex flex-wrap items-center justify-between gap-3">
        ${attemptPickerHtml}
        <div class="flex flex-wrap items-center gap-3">
          <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              ${showAnswers ? 'checked' : ''}
              onchange="window.SpaceXApp.toggleAdminLiveShowAnswers(this.checked)"
              class="rounded border-slate-300 text-[#b22830]"
            />
            Hiện đáp án chuẩn & điểm tạm
          </label>
          ${
            isLiveInProgress
              ? `
            <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                ${followStudent ? 'checked' : ''}
                onchange="window.SpaceXApp.toggleAdminLiveFollow(this.checked)"
                class="rounded border-slate-300 text-[#b22830]"
              />
              Tự bám câu HS đang xem
            </label>
          `
              : ''
          }
          <div class="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
            <button
              type="button"
              onclick="window.SpaceXApp.setAdminLiveViewMode('single')"
              class="px-2.5 py-1 text-xs font-bold ${viewMode === 'single' ? 'bg-[#53382c] text-white' : 'text-slate-600 hover:bg-slate-200'}"
            >
              Xem từng câu
            </button>
            <button
              type="button"
              onclick="window.SpaceXApp.setAdminLiveViewMode('all')"
              class="px-2.5 py-1 text-xs font-bold ${viewMode === 'all' ? 'bg-[#53382c] text-white' : 'text-slate-600 hover:bg-slate-200'}"
            >
              Bảng tất cả câu
            </button>
          </div>
        </div>
      </div>

      <!-- Khung tóm tắt bài làm -->
      <div class="card p-4 bg-white border ${isLiveInProgress ? 'border-[#b22830]/40' : 'border-slate-200'}">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              ${
                isLiveInProgress
                  ? attempt.isExpired
                    ? `<span class="badge bg-red-100 text-red-800 border border-red-300">⏰ Hết giờ (chưa bấm nộp)</span>`
                    : `<span class="badge bg-red-100 text-[#8f1d24] border border-red-300">🔴 ĐANG LÀM BÀI</span>`
                  : `<span class="badge badge-success">✓ ${attempt.status === 'AUTO_SUBMITTED' ? 'Tự động nộp' : 'Đã nộp bài'}</span>`
              }
              <span class="text-xs text-slate-500">Lượt #${attempt.id} • Bắt đầu: ${formatVnDateTime(attempt.startedAt, true)}</span>
              ${
                liveSummary.lastAnswerAt
                  ? `<span class="text-xs text-emerald-700 font-semibold">• Lưu nháp: ${formatRelativeAgo(liveSummary.lastAnswerAt)}</span>`
                  : ''
              }
            </div>
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900">${escapeHtml(exam.title)}</h2>
          </div>

          <div class="flex flex-wrap items-center gap-3 shrink-0">
            ${
              isLiveInProgress
                ? `
              <div class="px-3.5 py-2 rounded-xl border ${attempt.isExpired ? 'border-red-400 bg-red-50' : 'border-blue-300 bg-blue-50'} text-center">
                <div class="text-[10px] font-bold uppercase ${attempt.isExpired ? 'text-red-700' : 'text-blue-700'}">Thời gian còn</div>
                <div class="text-base font-mono font-extrabold ${attempt.isExpired ? 'text-red-800' : 'text-blue-900'}">
                  ${attempt.isExpired ? '00:00' : formatRemainingTime(attempt.remainingSeconds)}
                </div>
              </div>
            `
                : ''
            }
            ${
              showAnswers
                ? `
              <div class="px-3.5 py-2 rounded-xl border border-[#b22830]/40 bg-[#faf6f0] text-center">
                <div class="text-[10px] font-bold uppercase text-[#53382c]">${isLiveInProgress ? 'Điểm tạm tính' : 'Điểm chính thức'}</div>
                <div class="text-base font-black text-[#b22830]">
                  ${isLiveInProgress ? liveSummary.provisionalScore : (attempt.totalScore ?? liveSummary.provisionalScore)} / 10
                </div>
              </div>
            `
                : ''
            }
          </div>
        </div>

        <!-- Thanh tiến độ & bộ đếm đúng/sai -->
        <div class="mt-3 space-y-2">
          <div class="flex items-center gap-3">
            <div class="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full bg-emerald-500 transition-all" style="width: ${pct}%"></div>
            </div>
            <span class="text-xs font-bold text-slate-700 shrink-0">Đã làm: ${liveSummary.answeredCount}/${totalQ} (${pct}%)</span>
          </div>
          ${
            showAnswers
              ? `
            <div class="flex flex-wrap items-center gap-3 text-xs">
              <span class="font-bold text-emerald-700">✓ Đúng: ${liveSummary.correctCount}</span>
              ${liveSummary.partialCount > 0 ? `<span class="font-bold text-amber-700">◐ Đúng 1 phần (Đ/S): ${liveSummary.partialCount}</span>` : ''}
              <span class="font-bold text-red-600">✕ Sai: ${liveSummary.wrongCount}</span>
              <span class="font-semibold text-slate-500">○ Chưa làm: ${liveSummary.blankCount}</span>
              ${liveSummary.flaggedCount > 0 ? `<span class="font-bold text-amber-600">🚩 Đánh dấu: ${liveSummary.flaggedCount}</span>` : ''}
            </div>
          `
              : ''
          }
        </div>
      </div>

      <!-- Chế độ xem: Từng câu vs Bảng tất cả -->
      ${
        viewMode === 'all'
          ? renderAllQuestionsOverviewTable(questions, studentQIdx, showAnswers)
          : renderSingleQuestionMirror(questions, currentQ, safeIdx, studentQIdx, showAnswers, isLiveInProgress)
      }
    </div>
  `;
}

function renderSingleQuestionMirror(questions, currentQ, safeIdx, studentQIdx, showAnswers, isLiveInProgress) {
  const totalQ = questions.length;
  const isStudentHere = studentQIdx !== null && studentQIdx === safeIdx;
  const studentElsewhere = studentQIdx !== null && studentQIdx !== safeIdx;

  const imgSrc = currentQ?.imageUrl || (Array.isArray(currentQ?.images) && currentQ.images[0]) || '';

  return `
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-5">
      <!-- Cột trái: Câu hỏi & Đáp án HS (CHỈ ĐỌC) -->
      <div class="lg:col-span-3 card p-5 sm:p-6 bg-white flex flex-col justify-between min-h-[420px]">
        ${
          !currentQ
            ? `<p class="text-slate-500 text-sm">Đề thi chưa có câu hỏi.</p>`
            : `
          <div>
            ${
              studentElsewhere
                ? `
              <div class="mb-4 px-3.5 py-2 rounded-lg bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
                <span>Học sinh hiện đang xem <strong>Câu ${questions[studentQIdx]?.questionNumber || studentQIdx + 1}</strong> (thầy đang tự xem Câu ${currentQ.questionNumber}).</span>
                <button onclick="window.SpaceXApp.jumpToStudentLiveQuestion()" class="font-bold text-blue-700 hover:underline">
                  Nhảy về câu HS đang xem →
                </button>
              </div>
            `
                : ''
            }

            <!-- Header câu hỏi -->
            <div class="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-3 py-1 rounded-lg bg-[#b22830] text-white font-bold text-sm">
                  Câu ${currentQ.questionNumber} / ${totalQ}
                </span>
                <span class="badge badge-neutral">
                  ${
                    currentQ.questionType === 'MULTIPLE_CHOICE'
                      ? 'Trắc nghiệm 4 đáp án'
                      : currentQ.questionType === 'TRUE_FALSE'
                        ? 'Đúng / Sai (a, b, c, d)'
                        : 'Trả lời ngắn'
                  }
                </span>
                <span class="text-xs text-slate-500">(${currentQ.points} điểm)</span>
                ${
                  isStudentHere
                    ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-[#8f1d24] border border-red-300 text-xs font-bold">
                         <span class="w-2 h-2 rounded-full bg-[#b22830] animate-ping"></span>
                         HS đang ở câu này
                       </span>`
                    : ''
                }
                ${
                  currentQ.studentDraft?.isFlagged
                    ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold">🚩 HS đánh dấu</span>`
                    : ''
                }
              </div>

              ${showAnswers ? renderProvisionalResultPill(currentQ.provisionalCheck) : ''}
            </div>

            <!-- Đề bài -->
            <div class="mt-4 text-base sm:text-lg text-slate-900 leading-relaxed font-medium">
              ${renderMathText(currentQ.content)}
            </div>

            <!-- Hình vẽ / SVG -->
            ${
              currentQ.svgDiagram
                ? `<div class="my-4 p-3 bg-slate-50 rounded-xl border border-slate-200 max-w-xl mx-auto">
                     ${currentQ.svgDiagram}
                   </div>`
                : imgSrc
                  ? `<div class="my-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                       <img src="${escapeHtml(imgSrc)}" alt="Hình minh họa câu ${currentQ.questionNumber}" class="max-h-72 mx-auto rounded" />
                     </div>`
                  : ''
            }

            <!-- Phương án & đối chiếu đáp án (CHỈ ĐỌC) -->
            <div class="mt-5">
              ${renderReadOnlyQuestionOptions(currentQ, showAnswers)}
            </div>

            <!-- Lời giải (nếu bật hiện đáp án và có lời giải) -->
            ${
              showAnswers && currentQ.explanation
                ? `
              <details class="mt-5 p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 text-sm">
                <summary class="font-bold text-amber-900 cursor-pointer select-none">💡 Xem lời giải tham khảo</summary>
                <div class="mt-2 pt-2 border-t border-amber-200/70 text-slate-800 leading-relaxed">
                  ${renderMathText(currentQ.explanation)}
                </div>
              </details>
            `
                : ''
            }
          </div>

          <!-- Điều hướng dưới cùng -->
          <div class="mt-6 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              onclick="window.SpaceXApp.selectAdminLiveQuestion(${safeIdx - 1})"
              class="btn btn-secondary text-xs"
              ${safeIdx === 0 ? 'disabled style="opacity:0.4;cursor:not-allowed"' : ''}
            >
              ← Câu trước
            </button>
            <span class="text-xs text-slate-400">
              ${
                currentQ.studentDraft?.isAnswered && currentQ.studentDraft?.updatedAt
                  ? `HS cập nhật câu này lúc ${formatVnTimeOnly(currentQ.studentDraft.updatedAt)}`
                  : isLiveInProgress
                    ? 'Học sinh chưa chọn đáp án câu này'
                    : 'Học sinh bỏ trống câu này'
              }
            </span>
            <button
              onclick="window.SpaceXApp.selectAdminLiveQuestion(${safeIdx + 1})"
              class="btn btn-secondary text-xs"
              ${safeIdx >= totalQ - 1 ? 'disabled style="opacity:0.4;cursor:not-allowed"' : ''}
            >
              Câu tiếp →
            </button>
          </div>
        `
        }
      </div>

      <!-- Cột phải: Bảng câu hỏi (Question Palette) -->
      <div class="card p-4 bg-white h-fit space-y-3.5">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900">Sơ đồ câu hỏi</h3>
          <span class="text-[11px] text-slate-500">${totalQ} câu</span>
        </div>
        <div class="grid grid-cols-5 gap-2">
          ${questions
            .map((q, idx) => {
              const isSelected = idx === safeIdx;
              const isStu = studentQIdx !== null && idx === studentQIdx;
              const flagged = Boolean(q.studentDraft?.isFlagged);
              const st = q.provisionalCheck?.status || 'blank';

              let cls = 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
              if (showAnswers) {
                if (st === 'correct') cls = 'bg-emerald-600 text-white border-emerald-600';
                else if (st === 'partial') cls = 'bg-amber-500 text-white border-amber-500';
                else if (st === 'wrong') cls = 'bg-red-600 text-white border-red-600';
              } else if (q.studentDraft?.isAnswered) {
                cls = 'bg-emerald-600 text-white border-emerald-600';
              }

              if (isSelected) cls += ' ring-2 ring-[#2d1e17] ring-offset-2';
              else if (isStu) cls += ' ring-2 ring-blue-600 ring-offset-2';

              return `
                <button
                  type="button"
                  onclick="window.SpaceXApp.selectAdminLiveQuestion(${idx})"
                  title="Câu ${q.questionNumber}${isStu ? ' (HS đang xem)' : ''}${flagged ? ' (Đánh dấu)' : ''}"
                  class="relative h-10 rounded-lg border font-bold text-xs flex items-center justify-center transition ${cls}"
                >
                  ${q.questionNumber}
                  ${
                    isStu
                      ? `<span class="absolute -top-1 -right-1 flex h-3 w-3">
                           <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-80"></span>
                           <span class="relative inline-flex rounded-full h-3 w-3 bg-blue-600 border border-white"></span>
                         </span>`
                      : flagged
                        ? `<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white"></span>`
                        : ''
                  }
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="space-y-1.5 text-[11px] text-slate-600 pt-3 border-t border-slate-100">
          ${
            studentQIdx !== null
              ? `<div class="flex items-center gap-2 font-semibold text-blue-700">
                   <span class="w-3 h-3 rounded-full bg-blue-600 inline-block"></span>
                   <span>Câu HS đang xem (Câu ${questions[studentQIdx]?.questionNumber})</span>
                 </div>`
              : ''
          }
          ${
            showAnswers
              ? `
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-emerald-600 inline-block"></span><span>Đúng hoàn toàn</span></div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-amber-500 inline-block"></span><span>Đúng 1 phần (Đúng/Sai)</span></div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-red-600 inline-block"></span><span>Sai</span></div>
          `
              : `<div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-emerald-600 inline-block"></span><span>Đã trả lời</span></div>`
          }
          <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-slate-200 inline-block"></span><span>Chưa trả lời</span></div>
          <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-amber-400 inline-block"></span><span>Chấm vàng: HS đánh dấu</span></div>
        </div>
      </div>
    </div>
  `;
}

function renderProvisionalResultPill(check) {
  if (!check || check.status === 'blank') {
    return `<span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold">○ Chưa làm (0đ)</span>`;
  }
  if (check.status === 'correct') {
    return `<span class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold">✓ Đúng (+${check.earnedPoints}đ)</span>`;
  }
  if (check.status === 'partial') {
    const matched = check.detail?.matchedSubCount ?? 0;
    return `<span class="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold">◐ Đúng ${matched}/4 ý (+${check.earnedPoints}đ)</span>`;
  }
  return `<span class="px-2.5 py-1 rounded-lg bg-red-100 text-red-700 border border-red-300 text-xs font-bold">✕ Sai (0đ)</span>`;
}

function renderReadOnlyQuestionOptions(q, showAnswers) {
  const draft = q.studentDraft || {};

  if (q.questionType === 'MULTIPLE_CHOICE') {
    const correctKey = String(q.correctAnswer || '').trim().toUpperCase();
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${(q.options || [])
          .map((opt) => {
            const key = String(opt.option_key || '').toUpperCase();
            const isPicked = String(draft.selectedOption || '').toUpperCase() === key;
            const isCorrect = showAnswers && correctKey && key === correctKey;

            let boxCls = 'border-slate-200 bg-white text-slate-800';
            let keyCls = 'bg-slate-100 text-slate-700';
            let tag = '';

            if (isPicked && showAnswers && isCorrect) {
              boxCls = 'border-2 border-emerald-600 bg-emerald-50 text-emerald-950';
              keyCls = 'bg-emerald-600 text-white';
              tag = `<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">HS chọn ✓</span>`;
            } else if (isPicked && showAnswers && !isCorrect) {
              boxCls = 'border-2 border-red-500 bg-red-50 text-red-950';
              keyCls = 'bg-red-600 text-white';
              tag = `<span class="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">HS chọn ✕</span>`;
            } else if (isPicked) {
              boxCls = 'border-2 border-blue-600 bg-blue-50 text-blue-950';
              keyCls = 'bg-blue-600 text-white';
              tag = `<span class="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">HS chọn</span>`;
            } else if (isCorrect) {
              boxCls = 'border-2 border-emerald-500 border-dashed bg-emerald-50/50 text-emerald-950';
              keyCls = 'bg-emerald-100 text-emerald-800';
              tag = `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">Đáp án chuẩn</span>`;
            }

            return `
              <div class="p-3.5 rounded-xl border ${boxCls} flex items-start gap-3">
                <span class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${keyCls}">
                  ${escapeHtml(opt.option_key)}
                </span>
                <div class="flex-1 min-w-0">
                  <div class="text-sm sm:text-base leading-relaxed">${renderMathText(opt.content)}</div>
                  ${tag ? `<div class="mt-1.5">${tag}</div>` : ''}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  if (q.questionType === 'TRUE_FALSE') {
    const tfDraft = draft.tfAnswers || {};
    const tfCorrect = q.correctAnswer && typeof q.correctAnswer === 'object' ? q.correctAnswer : {};
    return `
      <div class="space-y-2.5">
        ${(q.options || [])
          .map((opt) => {
            const k = opt.option_key;
            const rawS = tfDraft[k];
            const sVal = rawS === true || rawS === 'true' ? true : rawS === false || rawS === 'false' ? false : null;
            const rawC = tfCorrect[k];
            const cVal = rawC === true || rawC === 'true' ? true : rawC === false || rawC === 'false' ? false : null;
            const subOk = showAnswers && sVal !== null && cVal !== null && sVal === cVal;
            const subBad = showAnswers && sVal !== null && cVal !== null && sVal !== cVal;

            const rowCls = subOk
              ? 'border-emerald-300 bg-emerald-50/60'
              : subBad
                ? 'border-red-300 bg-red-50/60'
                : 'border-slate-200 bg-slate-50/60';

            return `
              <div class="p-3.5 rounded-xl border ${rowCls} flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-start gap-2 flex-1 min-w-[220px]">
                  <span class="font-bold text-[#b22830]">${escapeHtml(k)})</span>
                  <div class="text-sm sm:text-base text-slate-900">${renderMathText(opt.content)}</div>
                </div>
                <div class="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                  <span class="px-2.5 py-1 rounded-lg font-bold border ${
                    sVal === true
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : sVal === false
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-white text-slate-400 border-slate-200'
                  }">
                    HS: ${sVal === true ? 'Đúng' : sVal === false ? 'Sai' : 'Chưa chọn'}
                  </span>
                  ${
                    showAnswers && cVal !== null
                      ? `<span class="px-2.5 py-1 rounded-lg font-bold bg-white border ${
                          subOk ? 'border-emerald-400 text-emerald-700' : subBad ? 'border-red-400 text-red-700' : 'border-slate-300 text-slate-700'
                        }">
                           Chuẩn: ${cVal ? 'Đúng' : 'Sai'} ${subOk ? '✓' : subBad ? '✕' : ''}
                         </span>`
                      : ''
                  }
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // SHORT_ANSWER
  const studentText = String(draft.shortAnswer ?? '').trim();
  const standardText = String(q.correctAnswer ?? '').trim();
  const isOk = showAnswers && q.provisionalCheck?.status === 'correct';
  const isBad = showAnswers && q.provisionalCheck?.status === 'wrong';

  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
      <div class="p-4 rounded-xl border-2 ${
        isOk
          ? 'border-emerald-500 bg-emerald-50'
          : isBad
            ? 'border-red-500 bg-red-50'
            : studentText
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-200 bg-slate-50'
      }">
        <div class="text-xs font-bold uppercase text-slate-500 mb-1">Học sinh đang nhập</div>
        <div class="text-lg font-mono font-extrabold ${studentText ? 'text-slate-900' : 'text-slate-400 italic'}">
          ${studentText ? escapeHtml(studentText) : '(Chưa nhập)'}
        </div>
      </div>
      ${
        showAnswers
          ? `
        <div class="p-4 rounded-xl border border-emerald-300 bg-emerald-50/50">
          <div class="text-xs font-bold uppercase text-emerald-700 mb-1">Đáp án chuẩn</div>
          <div class="text-lg font-mono font-extrabold text-emerald-900">
            ${standardText ? escapeHtml(standardText) : '---'}
          </div>
          ${
            Array.isArray(q.equivalentAnswers) && q.equivalentAnswers.length > 1
              ? `<div class="text-[11px] text-emerald-700 mt-1">Chấp nhận: ${escapeHtml(q.equivalentAnswers.join(' | '))}</div>`
              : ''
          }
        </div>
      `
          : ''
      }
    </div>
  `;
}

function formatCompactAnswer(q, isCorrectKey = false) {
  if (q.questionType === 'MULTIPLE_CHOICE') {
    const val = isCorrectKey ? q.correctAnswer : q.studentDraft?.selectedOption;
    return val ? String(val).toUpperCase() : '—';
  }
  if (q.questionType === 'TRUE_FALSE') {
    const map = isCorrectKey ? q.correctAnswer || {} : q.studentDraft?.tfAnswers || {};
    const parts = ['a', 'b', 'c', 'd'].map((k) => {
      const v = map[k];
      if (v === true || v === 'true') return 'Đ';
      if (v === false || v === 'false') return 'S';
      return '·';
    });
    return parts.every((p) => p === '·') ? '—' : parts.join(' ');
  }
  const val = isCorrectKey ? q.correctAnswer : q.studentDraft?.shortAnswer;
  const s = String(val ?? '').trim();
  return s || '—';
}

function renderAllQuestionsOverviewTable(questions, studentQIdx, showAnswers) {
  return `
    <div class="card bg-white overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="bg-[#f3ece2] text-[#3b251c] border-b border-[#e0cbb2]">
              <th class="p-3 font-bold">Câu</th>
              <th class="p-3 font-bold">Dạng</th>
              <th class="p-3 font-bold">Trạng thái</th>
              <th class="p-3 font-bold">Học sinh chọn</th>
              ${showAnswers ? '<th class="p-3 font-bold">Đáp án chuẩn</th><th class="p-3 font-bold">Kết quả</th>' : ''}
              <th class="p-3 font-bold">Cập nhật</th>
              <th class="p-3 font-bold text-right">Xem</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${questions
              .map((q, idx) => {
                const isStu = studentQIdx !== null && idx === studentQIdx;
                const st = q.provisionalCheck?.status || 'blank';
                const rowBg = isStu ? 'bg-blue-50/70' : idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white';
                const typeLabel =
                  q.questionType === 'MULTIPLE_CHOICE' ? 'TN' : q.questionType === 'TRUE_FALSE' ? 'Đ/S' : 'TLN';
                return `
                  <tr class="${rowBg} hover:bg-[#faf6f0] transition">
                    <td class="p-3 font-extrabold text-slate-900">
                      Câu ${q.questionNumber}
                      ${isStu ? `<span class="ml-1 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px]">Đang xem</span>` : ''}
                      ${q.studentDraft?.isFlagged ? `<span class="ml-1">🚩</span>` : ''}
                    </td>
                    <td class="p-3"><span class="badge badge-neutral text-[10px]">${typeLabel}</span></td>
                    <td class="p-3">
                      ${
                        q.studentDraft?.isAnswered
                          ? `<span class="text-emerald-700 font-semibold">Đã làm</span>`
                          : `<span class="text-slate-400">Trống</span>`
                      }
                    </td>
                    <td class="p-3 font-mono font-bold text-slate-900">${escapeHtml(formatCompactAnswer(q, false))}</td>
                    ${
                      showAnswers
                        ? `
                      <td class="p-3 font-mono font-bold text-emerald-700">${escapeHtml(formatCompactAnswer(q, true))}</td>
                      <td class="p-3">
                        ${
                          st === 'correct'
                            ? `<span class="text-emerald-700 font-bold">✓ Đúng (+${q.provisionalCheck.earnedPoints})</span>`
                            : st === 'partial'
                              ? `<span class="text-amber-700 font-bold">◐ ${q.provisionalCheck.detail?.matchedSubCount || 0}/4 ý (+${q.provisionalCheck.earnedPoints})</span>`
                              : st === 'wrong'
                                ? `<span class="text-red-600 font-bold">✕ Sai (0)</span>`
                                : `<span class="text-slate-400">—</span>`
                        }
                      </td>
                    `
                        : ''
                    }
                    <td class="p-3 text-slate-500">
                      ${q.studentDraft?.isAnswered && q.studentDraft?.updatedAt ? formatVnTimeOnly(q.studentDraft.updatedAt) : '---'}
                    </td>
                    <td class="p-3 text-right">
                      <button
                        onclick="window.SpaceXApp.selectAdminLiveQuestion(${idx}, true)"
                        class="text-[#b22830] font-bold hover:underline"
                      >
                        Soi câu →
                      </button>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMirrorDashboardTab(student, dashboard) {
  return `
    <div class="space-y-3">
      <style>
        .admin-mirror-readonly button,
        .admin-mirror-readonly a {
          pointer-events: none;
          cursor: default;
        }
        .admin-mirror-readonly .gh-cell {
          pointer-events: auto;
          cursor: pointer;
        }
      </style>
      <div class="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
        <span>
          🔒 <strong>Góc nhìn Trang chủ của ${escapeHtml(student.fullName)}</strong> — giống hệt màn hình học sinh nhìn thấy. Các nút bấm đã được khóa để tránh thao tác nhầm.
        </span>
        <span class="text-amber-700">Rê chuột vào ô vuông biểu đồ để xem từng ngày</span>
      </div>
      <div class="admin-mirror-readonly rounded-2xl border-2 border-dashed border-[#d9c3a7] p-3 sm:p-4 bg-[#faf6f0]">
        ${renderStudentDashboardView(dashboard)}
      </div>
    </div>
  `;
}

function renderMirrorAttemptsTab(attempts, selectedAttemptId) {
  if (!attempts.length) {
    return `
      <div class="card p-10 bg-white text-center text-slate-500 text-sm">
        Học sinh này chưa mở hoặc nộp bất kỳ đề thi nào.
      </div>
    `;
  }

  return `
    <div class="card bg-white overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="bg-[#f3ece2] text-[#3b251c] border-b border-[#e0cbb2]">
              <th class="p-3 font-bold">Lượt</th>
              <th class="p-3 font-bold">Đề thi / Bài tập</th>
              <th class="p-3 font-bold">Trạng thái</th>
              <th class="p-3 font-bold">Tiến độ</th>
              <th class="p-3 font-bold">Điểm</th>
              <th class="p-3 font-bold">Đúng / Sai / Trống</th>
              <th class="p-3 font-bold">Thời gian</th>
              <th class="p-3 font-bold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${attempts
              .map((a) => {
                const isSelected = Number(selectedAttemptId) === Number(a.id);
                const isIp = a.status === 'IN_PROGRESS';
                return `
                  <tr class="${isSelected ? 'bg-[#faf6f0]' : 'bg-white'} hover:bg-slate-50">
                    <td class="p-3 font-mono font-bold text-slate-700">#${a.id}</td>
                    <td class="p-3">
                      <div class="font-bold text-slate-900">${escapeHtml(a.exam_title)}</div>
                      <div class="text-[11px] text-slate-500">${escapeHtml(a.chapter_name || '')}</div>
                    </td>
                    <td class="p-3">
                      ${
                        isIp
                          ? a.isExpired
                            ? `<span class="badge bg-red-100 text-red-700 text-[10px]">Hết giờ</span>`
                            : `<span class="badge bg-red-100 text-[#8f1d24] text-[10px]">🔴 Đang làm</span>`
                          : `<span class="badge badge-success text-[10px]">${a.status === 'AUTO_SUBMITTED' ? 'Tự động nộp' : 'Đã nộp'}</span>`
                      }
                    </td>
                    <td class="p-3 font-semibold">${a.answered_count}/${a.total_questions} câu</td>
                    <td class="p-3 font-extrabold ${isIp ? 'text-slate-400' : 'text-[#b22830]'}">
                      ${isIp ? 'Đang làm' : `${a.total_score ?? 0} / 10`}
                    </td>
                    <td class="p-3 text-slate-600">
                      ${
                        isIp
                          ? '—'
                          : `<span class="text-emerald-700 font-bold">${a.correct_count || 0}</span> / <span class="text-red-600 font-bold">${a.wrong_count || 0}</span> / ${a.blank_count || 0}`
                      }
                    </td>
                    <td class="p-3 text-slate-500">
                      <div>Bắt đầu: ${formatVnDateTime(a.started_at)}</div>
                      ${a.submitted_at ? `<div>Nộp: ${formatVnDateTime(a.submitted_at)}</div>` : ''}
                    </td>
                    <td class="p-3 text-right">
                      <button
                        onclick="window.SpaceXApp.openAdminLiveAttempt(${a.id})"
                        class="btn ${isIp ? 'bg-[#b22830] text-white' : 'btn-secondary'} text-xs px-2.5 py-1"
                      >
                        👁️ ${isIp ? 'Xem trực tiếp' : 'Soi bài làm'}
                      </button>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMirrorLogsTab(student, loginLogs, activityLogs, dailyStats) {
  const trail = Array.isArray(student.recentTrail) ? student.recentTrail : [];
  const trailIcon = (type) => {
    if (type === 'TAB_HIDDEN') return '⚠️';
    if (type === 'TAB_VISIBLE') return '✅';
    if (type === 'EXAM_OPEN') return '📝';
    if (type === 'QUESTION') return '👉';
    if (type === 'ANSWER_SAVE') return '💾';
    return '📍';
  };

  return `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <!-- Đường đi trực tiếp trong phiên hiện tại -->
      <div class="card p-4 bg-white space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900">📍 Đường đi trực tiếp phiên này</h3>
          <span class="text-[11px] text-slate-400">25 thao tác gần nhất</span>
        </div>
        ${
          trail.length === 0
            ? `<p class="text-xs text-slate-500 py-4 text-center">Chưa ghi nhận chuyển trang nào trong phiên máy chủ hiện tại.</p>`
            : `<div class="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                ${trail
                  .map(
                    (ev) => `
                  <div class="px-3 py-2 rounded-lg text-xs flex items-start gap-2 border ${
                    ev.type === 'TAB_HIDDEN'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : ev.type === 'TAB_VISIBLE'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-slate-50 border-slate-100 text-slate-800'
                  }">
                    <span class="shrink-0">${trailIcon(ev.type)}</span>
                    <div class="flex-1 min-w-0">
                      <div class="font-semibold">${escapeHtml(ev.label)}</div>
                    </div>
                    <span class="text-[10px] font-mono text-slate-500 shrink-0">${formatVnTimeOnly(ev.at)}</span>
                  </div>
                `
                  )
                  .join('')}
               </div>`
        }
      </div>

      <!-- Thống kê 14 ngày gần nhất -->
      <div class="card p-4 bg-white space-y-3">
        <h3 class="text-sm font-bold text-slate-900">📊 Hoạt động 14 ngày gần nhất</h3>
        ${
          dailyStats.length === 0
            ? `<p class="text-xs text-slate-500 py-4 text-center">Chưa có dữ liệu học tập 14 ngày qua.</p>`
            : `<div class="overflow-x-auto max-h-80 overflow-y-auto">
                <table class="w-full text-xs text-left">
                  <thead class="bg-slate-50 text-slate-600 sticky top-0">
                    <tr>
                      <th class="p-2">Ngày</th>
                      <th class="p-2">Online</th>
                      <th class="p-2">Lượt nộp</th>
                      <th class="p-2">Đề hoàn thành</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${dailyStats
                      .map(
                        (d) => `
                      <tr>
                        <td class="p-2 font-mono font-semibold">${escapeHtml(d.activity_date)}</td>
                        <td class="p-2 text-blue-700 font-bold">${d.online_minutes || 0} phút</td>
                        <td class="p-2">${d.submission_count || 0}</td>
                        <td class="p-2">${d.completed_exams_count || 0}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
               </div>`
        }
      </div>

      <!-- Lịch sử phiên đăng nhập -->
      <div class="card p-4 bg-white space-y-3">
        <h3 class="text-sm font-bold text-slate-900">🔑 Lịch sử đăng nhập (30 gần nhất)</h3>
        ${
          loginLogs.length === 0
            ? `<p class="text-xs text-slate-500 py-4 text-center">Chưa có nhật ký đăng nhập.</p>`
            : `<div class="overflow-x-auto max-h-72 overflow-y-auto">
                <table class="w-full text-xs text-left">
                  <thead class="bg-slate-50 text-slate-600 sticky top-0">
                    <tr>
                      <th class="p-2">Vào</th>
                      <th class="p-2">Ra / Hoạt động cuối</th>
                      <th class="p-2">Thời lượng</th>
                      <th class="p-2">Thiết bị</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${loginLogs
                      .map(
                        (l) => `
                      <tr>
                        <td class="p-2 whitespace-nowrap">${formatVnDateTime(l.login_at)}</td>
                        <td class="p-2 whitespace-nowrap">${l.logout_at ? formatVnDateTime(l.logout_at) : `<span class="text-emerald-700 font-semibold">${formatVnDateTime(l.last_active_at)}</span>`}</td>
                        <td class="p-2 whitespace-nowrap">${Math.round((l.duration_seconds || 0) / 60)} phút</td>
                        <td class="p-2 text-slate-500">${escapeHtml(l.device_type || 'Web')}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
               </div>`
        }
      </div>

      <!-- Nhật ký hoạt động hệ thống -->
      <div class="card p-4 bg-white space-y-3">
        <h3 class="text-sm font-bold text-slate-900">🧾 Nhật ký hệ thống (40 gần nhất)</h3>
        ${
          activityLogs.length === 0
            ? `<p class="text-xs text-slate-500 py-4 text-center">Chưa có nhật ký hoạt động.</p>`
            : `<div class="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                ${activityLogs
                  .map(
                    (a) => `
                  <div class="px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 text-xs flex items-start justify-between gap-2">
                    <div>
                      <span class="font-bold text-[#53382c]">[${escapeHtml(a.action_type)}]</span>
                      <span class="text-slate-700 ml-1">${escapeHtml(a.details || '')}</span>
                    </div>
                    <span class="text-[10px] text-slate-400 whitespace-nowrap">${formatVnDateTime(a.created_at)}</span>
                  </div>
                `
                  )
                  .join('')}
               </div>`
        }
      </div>
    </div>
  `;
}
