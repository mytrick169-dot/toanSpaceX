import { renderMathText } from './mathRenderer.js';
import {
  ZALO_GROUP_URL,
  HERO_SLIDE_COUNT,
  COMMUNITY_HIGHLIGHT_COUNT,
  renderBrandEmblemSvg,
  renderZaloIconSvg,
  renderFloatingZaloButton,
  renderAuthZaloCard,
  renderPublicLandingPage,
} from './community.js';
import {
  renderStudentDashboardView,
  renderStudentSubjectsView,
  renderStudentChaptersView,
  renderStudentExamsView,
  renderStudentExamTakeView,
  renderStudentResultView,
  renderStudentHistoryView,
  renderStudentLeaderboardView,
  formatRemainingTime,
  renderGithubContributionGraphHtml,
} from './studentViews.js';
import {
  renderAdminDashboardView,
  renderAdminStudentsView,
  renderAdminCurriculumView,
  renderAdminPdfUploadView,
  renderAdminPdfsView,
  renderAdminExamsView,
  renderAdminExamDetailStudioView,
  renderAdminQuestionsView,
  renderAdminStatisticsView,
} from './adminViews.js';
import {
  renderAdminLiveOverviewView,
  renderAdminLiveStudentMirrorView,
} from './adminLiveViews.js';
import {
  initChristmasTheme,
  setChristmasRouteContext,
  toggleChristmasTheme,
  renderChristmasGarlandHtml,
  renderChristmasToggleBtn,
} from './christmasTheme.js';

const AppState = {
  token: localStorage.getItem('spacex_math_token') || '',
  user: JSON.parse(localStorage.getItem('spacex_math_user') || 'null'),
  curriculum: null,
  activeExamTake: null,
  currentQuestionIdx: 0,
  countdownInterval: null,
  heroSlideIndex: 0,
  heroSlideInterval: null,
  communityHighlightIndex: 0,
  selectedPdfBase64: null,
  selectedPdfName: '',
  currentAdminExamDetail: null,
  allExamsCache: [],
  livePollingInterval: null,
  livePresenceTimer: null,
  shortAnswerSaveTimer: null,
  lastHeartbeatSentMs: 0,
  liveFetchSeq: 0,
  liveMode: null,
  liveStudentId: null,
  liveOverviewData: null,
  liveStudentData: null,
  liveUiState: {
    tab: 'live',
    filter: 'ALL',
    search: '',
    paused: false,
    showAnswers: true,
    followStudent: true,
    viewMode: 'single',
    selectedQIdx: 0,
    selectedAttemptId: null,
    explanationOpen: false,
  },
};

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function applyRefreshedToken(token) {
  if (token && typeof token === 'string' && token.length > 20) {
    AppState.token = token;
    localStorage.setItem('spacex_math_token', token);
  }
}

/**
 * Gọi REST API Backend kèm JWT Authorization Header & tự động gia hạn phiên
 */
async function apiFetch(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (AppState.token) {
    headers['Authorization'] = `Bearer ${AppState.token}`;
  }

  const res = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (data && data.refreshedToken) {
    applyRefreshedToken(data.refreshedToken);
  }

  if (!res.ok) {
    if (res.status === 401) {
      const inExamScreen =
        window.location.hash.startsWith('#/student/exam-take/') ||
        endpoint.includes('/save') ||
        endpoint.includes('/submit');
      if (!inExamScreen) {
        logout(false);
      }
    }
    const err = new Error(data.error || `Lỗi kết nối máy chủ (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/**
 * Hiển thị thông báo trạng thái (Toast Notification)
 */
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const bgCls =
    type === 'error'
      ? 'bg-red-600 text-white'
      : type === 'warning'
      ? 'bg-amber-500 text-slate-950'
      : 'bg-slate-900 text-white';
  el.className = `px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 transition-all ${bgCls}`;
  el.innerHTML = `<span>${type === 'error' ? '⚠️' : '✓'}</span><span>${message}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 300);
  }, 4200);
}

function showModal(htmlContent) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = `
    <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative">
        <button onclick="window.SpaceXApp.closeModal()" class="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold">
          ✕
        </button>
        ${htmlContent}
      </div>
    </div>
  `;
}

function closeModal() {
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) modalRoot.innerHTML = '';
}

function stopExamCountdown() {
  if (AppState.countdownInterval) {
    clearInterval(AppState.countdownInterval);
    AppState.countdownInterval = null;
  }
}

function stopHeroSlider() {
  if (AppState.heroSlideInterval) {
    clearInterval(AppState.heroSlideInterval);
    AppState.heroSlideInterval = null;
  }
}

function stopAdminLivePolling() {
  if (AppState.livePollingInterval) {
    clearInterval(AppState.livePollingInterval);
    AppState.livePollingInterval = null;
  }
  AppState.liveMode = null;
  AppState.liveStudentId = null;
}

function renderAdminLiveRoot({ force = false, preserveDetails = true } = {}) {
  const root = document.getElementById('admin-live-root');
  if (!root || !AppState.liveMode) return;

  const activeEl = document.activeElement;
  // Không thay DOM giữa chừng khi giáo viên đang mở dropdown chọn bài làm (trừ khi thao tác trực tiếp)
  if (!force && activeEl && root.contains(activeEl) && activeEl.tagName === 'SELECT') {
    return;
  }

  let savedSearchSel = null;
  if (activeEl && activeEl.id === 'admin-live-search') {
    savedSearchSel = {
      start: activeEl.selectionStart ?? activeEl.value.length,
      end: activeEl.selectionEnd ?? activeEl.value.length,
    };
  }

  const prevDetails = root.querySelector('details');
  if (preserveDetails && prevDetails) {
    AppState.liveUiState.explanationOpen = Boolean(prevDetails.open);
  }

  if (AppState.liveMode === 'overview' && AppState.liveOverviewData) {
    root.innerHTML = renderAdminLiveOverviewView(AppState.liveOverviewData, AppState.liveUiState);
  } else if (AppState.liveMode === 'student' && AppState.liveStudentData) {
    root.innerHTML = renderAdminLiveStudentMirrorView(AppState.liveStudentData, AppState.liveUiState);
  }

  if (savedSearchSel) {
    const newSearch = document.getElementById('admin-live-search');
    if (newSearch) {
      newSearch.focus({ preventScroll: true });
      try {
        newSearch.setSelectionRange(savedSearchSel.start, savedSearchSel.end);
      } catch {
        // ignore
      }
    }
  }

  if (AppState.liveUiState.explanationOpen) {
    const newDetails = root.querySelector('details');
    if (newDetails) newDetails.open = true;
  }
}

async function fetchAdminLiveOverview({ silent = true, forceRender = false } = {}) {
  const seq = ++AppState.liveFetchSeq;
  try {
    const data = await apiFetch('/api/admin/live');
    if (seq !== AppState.liveFetchSeq || AppState.liveMode !== 'overview') return;
    AppState.liveOverviewData = data;
    renderAdminLiveRoot({ force: forceRender, preserveDetails });
  } catch (err) {
    if (!silent) showToast(err.message, 'error');
  }
}

async function fetchAdminLiveStudent(studentId, { silent = true, forceRender = false, preserveDetails = true } = {}) {
  const sid = Number(studentId);
  if (!sid) return;
  const seq = ++AppState.liveFetchSeq;
  try {
    const reqAtt = AppState.liveUiState.selectedAttemptId;
    const qs = reqAtt ? `?attemptId=${encodeURIComponent(reqAtt)}` : '';
    const data = await apiFetch(`/api/admin/live/${sid}${qs}`);
    if (seq !== AppState.liveFetchSeq || AppState.liveMode !== 'student' || Number(AppState.liveStudentId) !== sid) {
      return;
    }
    AppState.liveStudentData = data;

    // Tự động bám theo câu học sinh đang xem nếu đang xem đúng lượt thi live của học sinh
    const actAtt = data.activeAttempt;
    if (actAtt && actAtt.questions?.length) {
      const isLiveSame =
        actAtt.attempt.status === 'IN_PROGRESS' &&
        data.student.isTakingExam &&
        Number(data.student.liveAttemptId) === Number(actAtt.attempt.id);
      if (AppState.liveUiState.followStudent && isLiveSame && Number.isInteger(data.student.liveQuestionIndex)) {
        const nextIdx = Math.max(
          0,
          Math.min(data.student.liveQuestionIndex, actAtt.questions.length - 1)
        );
        if (nextIdx !== AppState.liveUiState.selectedQIdx) {
          AppState.liveUiState.selectedQIdx = nextIdx;
          AppState.liveUiState.explanationOpen = false;
          preserveDetails = false;
        }
      } else {
        AppState.liveUiState.selectedQIdx = Math.max(
          0,
          Math.min(AppState.liveUiState.selectedQIdx || 0, actAtt.questions.length - 1)
        );
      }
    }

    renderAdminLiveRoot({ force: forceRender, preserveDetails });
  } catch (err) {
    if (!silent) showToast(err.message, 'error');
  }
}

function startAdminLivePolling(mode, studentId = null) {
  stopAdminLivePolling();
  AppState.liveMode = mode;
  AppState.liveStudentId = studentId ? Number(studentId) : null;
  AppState.livePollingInterval = setInterval(() => {
    if (AppState.liveUiState.paused) return;
    if (document.visibilityState === 'hidden') return;
    if (AppState.liveMode === 'overview') {
      fetchAdminLiveOverview({ silent: true });
    } else if (AppState.liveMode === 'student' && AppState.liveStudentId) {
      fetchAdminLiveStudent(AppState.liveStudentId, { silent: true });
    }
  }, 3000);
}

function applyHeroSlideDom(idx) {
  const safeIdx = ((idx % HERO_SLIDE_COUNT) + HERO_SLIDE_COUNT) % HERO_SLIDE_COUNT;
  AppState.heroSlideIndex = safeIdx;
  const slides = document.querySelectorAll('[data-hero-slide]');
  if (!slides.length) return;
  slides.forEach((el) => {
    const isMatch = Number(el.getAttribute('data-hero-slide')) === safeIdx;
    el.classList.toggle('is-active', isMatch);
  });
  document.querySelectorAll('[data-hero-dot]').forEach((dot) => {
    const isMatch = Number(dot.getAttribute('data-hero-dot')) === safeIdx;
    dot.classList.toggle('bg-[#f1bc7a]', isMatch);
    dot.classList.toggle('border-white', isMatch);
    dot.classList.toggle('bg-transparent', !isMatch);
    dot.classList.toggle('border-white/80', !isMatch);
  });
}

function startHeroSlider() {
  stopHeroSlider();
  applyHeroSlideDom(AppState.heroSlideIndex || 0);
  AppState.heroSlideInterval = setInterval(() => {
    const h = window.location.hash || '';
    if (AppState.token && AppState.user) {
      stopHeroSlider();
      return;
    }
    if (h !== '' && h !== '#/' && h !== '#/home') {
      stopHeroSlider();
      return;
    }
    applyHeroSlideDom((AppState.heroSlideIndex || 0) + 1);
  }, 6000);
}

async function logout(redirect = true) {
  stopExamCountdown();
  stopAdminLivePolling();
  if (AppState.livePresenceTimer) {
    clearTimeout(AppState.livePresenceTimer);
    AppState.livePresenceTimer = null;
  }
  if (AppState.shortAnswerSaveTimer) {
    clearTimeout(AppState.shortAnswerSaveTimer);
    AppState.shortAnswerSaveTimer = null;
  }
  try {
    if (AppState.token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${AppState.token}` },
      });
    }
  } catch (e) {
    // silent
  }
  AppState.token = '';
  AppState.user = null;
  AppState.activeExamTake = null;
  AppState.liveOverviewData = null;
  AppState.liveStudentData = null;
  localStorage.removeItem('spacex_math_token');
  localStorage.removeItem('spacex_math_user');
  if (redirect) {
    navigate('#/login');
  }
}

function buildStudentPresencePayload() {
  const hash = window.location.hash || '#/student/dashboard';
  const payload = {
    route: hash,
    tabVisible: document.visibilityState !== 'hidden',
  };
  const clean = hash.split('?')[0];
  if (clean.startsWith('#/student/exam-take/') && AppState.activeExamTake?.attempt?.id) {
    const questions = AppState.activeExamTake.questions || [];
    const idx = Math.max(0, Math.min(AppState.currentQuestionIdx || 0, Math.max(0, questions.length - 1)));
    const q = questions[idx];
    payload.attemptId = AppState.activeExamTake.attempt.id;
    payload.examTitle = AppState.activeExamTake.exam?.title || '';
    payload.questionIndex = idx;
    payload.questionNumber = q?.questionNumber || idx + 1;
    payload.totalQuestions = questions.length;
  }
  return payload;
}

async function sendHeartbeatNow() {
  if (!AppState.token) return;
  AppState.lastHeartbeatSentMs = Date.now();
  try {
    const bodyObj = AppState.user?.role === 'STUDENT' ? buildStudentPresencePayload() : {};
    const res = await fetch('/api/user/heartbeat', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${AppState.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bodyObj),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.refreshedToken) {
        applyRefreshedToken(data.refreshedToken);
      }
    }
  } catch (e) {
    // silent
  }
}

function sendStudentPresence({ immediate = false } = {}) {
  if (!AppState.token || AppState.user?.role !== 'STUDENT') return;
  if (AppState.livePresenceTimer) {
    clearTimeout(AppState.livePresenceTimer);
    AppState.livePresenceTimer = null;
  }
  if (immediate) {
    sendHeartbeatNow();
    return;
  }
  AppState.livePresenceTimer = setTimeout(() => {
    AppState.livePresenceTimer = null;
    sendHeartbeatNow();
  }, 350);
}

// Gửi Heartbeat định kỳ (10s khi học sinh đang làm bài thi, 45s ở các màn hình khác)
function startHeartbeatInterval() {
  setInterval(() => {
    if (!AppState.token) return;
    const isStudentTaking =
      AppState.user?.role === 'STUDENT' &&
      (window.location.hash || '').startsWith('#/student/exam-take/');
    const minIntervalMs = isStudentTaking ? 10000 : 45000;
    if (Date.now() - (AppState.lastHeartbeatSentMs || 0) >= minIntervalMs) {
      sendHeartbeatNow();
    }
  }, 10000);
}

function navigate(hash) {
  if (window.location.hash === hash) {
    handleRouteChange();
  } else {
    window.location.hash = hash;
  }
}

/**
 * Render Trang Quên mật khẩu (#/forgot-password) - Khôi phục bằng Mã VIP do Giáo viên cấp
 * Bước 1: Nhập Username + Mã VIP  ->  Bước 2: Hiện ô tạo mật khẩu mới
 */
function renderForgotPasswordPage() {
  const appRoot = document.getElementById('app-root');
  const lastUsername = (localStorage.getItem('spacex_last_username') || '').replace(/"/g, '&quot;');

  appRoot.innerHTML = `
    <div class="min-h-screen bg-[#faf6f0] xmas-auth-shell flex flex-col">
      <div class="h-2 bg-[#b22830] border-b border-[#f1bc7a]/60"></div>
      <div class="flex-1 flex flex-col justify-center py-10 px-4 pb-28">
      <div class="max-w-md w-full mx-auto">
        <div class="mb-4 flex items-center justify-between gap-2">
          <button type="button" onclick="window.SpaceXApp.navigate('#/')" class="text-xs font-bold text-[#6c584c] xmas-auth-sub hover:text-[#f1bc7a] transition inline-flex items-center gap-1">
            ← Về trang chủ Space X Math
          </button>
          <span class="text-[11px] font-bold text-[#8f1d24] bg-white/95 px-2.5 py-0.5 rounded-full border border-[#e6c9be] shadow-sm">🎄 Giáng sinh 2026</span>
        </div>
        <div class="text-center mb-6">
          <div class="inline-flex items-center justify-center mb-3 cursor-pointer" onclick="window.SpaceXApp.navigate('#/')">
            ${renderBrandEmblemSvg(92, 'dark')}
          </div>
          <h1 class="font-display text-3xl font-extrabold uppercase tracking-wide text-[#53382c] xmas-auth-title">Khôi phục Mật khẩu</h1>
          <p class="text-sm text-[#6c584c] xmas-auth-sub mt-1">
            Nhập tên đăng nhập và <strong>Mã VIP</strong> do Giáo viên cấp để tạo mật khẩu mới.
          </p>
        </div>

        <div class="card p-6 sm:p-8 shadow-lg border-[#e0d2bf]">
          <!-- BƯỚC 1: Xác thực Mã VIP -->
          <form id="forgot-step1" onsubmit="window.SpaceXApp.submitForgotVerify(event)" class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Tên đăng nhập (Username)</label>
              <input
                id="forgot-username"
                type="text"
                autocomplete="username"
                value="${lastUsername}"
                required
                placeholder="Nhập username của bạn (VD: an12a1)"
                class="input"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-amber-700 mb-1">Mã VIP (do Giáo viên cấp)</label>
              <input
                id="forgot-vipcode"
                type="text"
                autocomplete="off"
                autocapitalize="characters"
                spellcheck="false"
                required
                placeholder="VD: VIP-AB12-CD34"
                class="input font-mono tracking-wider uppercase border-amber-300"
              />
            </div>
            <button id="forgot-step1-btn" type="submit" class="btn w-full py-2.5 text-sm font-bold bg-amber-500 hover:bg-amber-600 text-white">
              Xác nhận Mã VIP →
            </button>
          </form>

          <!-- BƯỚC 2: Tạo mật khẩu mới (chỉ hiện khi Mã VIP hợp lệ) -->
          <form id="forgot-step2" onsubmit="window.SpaceXApp.submitForgotReset(event)" class="space-y-4 hidden">
            <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              ✓ Mã VIP hợp lệ! Tạo mật khẩu mới cho tài khoản
              <strong id="forgot-verified-name"></strong>
            </div>
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="block text-xs font-bold text-[#8f1d24]">Mật khẩu mới (Tối thiểu 6 ký tự)</label>
                <button
                  type="button"
                  onclick="window.SpaceXApp.togglePasswordField('forgot-newpwd', this)"
                  class="text-[11px] font-semibold text-[#b22830] hover:underline"
                >
                  👁️ Hiện mật khẩu
                </button>
              </div>
              <input
                id="forgot-newpwd"
                type="password"
                autocomplete="new-password"
                required
                minlength="6"
                placeholder="Nhập mật khẩu mới"
                class="input border-[#d8b8a8]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-[#8f1d24] mb-1">Nhập lại mật khẩu mới</label>
              <input
                id="forgot-confirmpwd"
                type="password"
                autocomplete="new-password"
                required
                minlength="6"
                placeholder="Nhập lại mật khẩu mới"
                class="input border-[#d8b8a8]"
              />
            </div>
            <button id="forgot-step2-btn" type="submit" class="btn btn-primary w-full py-2.5 text-sm font-bold">
              Lưu mật khẩu mới & Đăng nhập →
            </button>
            <button
              type="button"
              onclick="window.SpaceXApp.navigate('#/forgot-password')"
              class="w-full text-xs font-semibold text-slate-500 hover:underline"
            >
              ← Nhập lại Username / Mã VIP khác
            </button>
          </form>

          <div class="mt-6 pt-5 border-t border-slate-100 text-center space-y-2">
            <p class="text-[11px] text-slate-500">
              Chưa có Mã VIP? Vui lòng liên hệ trực tiếp <strong>Giáo viên</strong> qua nhóm Zalo bên dưới để được cấp.
            </p>
            <button
              type="button"
              onclick="window.SpaceXApp.navigate('#/login')"
              class="btn btn-secondary w-full py-2.5 text-xs font-bold"
            >
              ← Quay lại Đăng nhập
            </button>
          </div>
        </div>
        ${renderAuthZaloCard('forgot')}
      </div>
      </div>
      ${renderFloatingZaloButton()}
    </div>
  `;
}

/**
 * Render Trang Đăng nhập (#/login) và Đăng ký (#/register)
 */
function renderAuthPage(mode = 'login') {
  const appRoot = document.getElementById('app-root');
  const isLogin = mode === 'login';
  const lastUsername = localStorage.getItem('spacex_last_username') || '';

  appRoot.innerHTML = `
    <div class="min-h-screen bg-[#faf6f0] xmas-auth-shell flex flex-col">
      <div class="h-2 bg-[#b22830] border-b border-[#f1bc7a]/60"></div>
      <div class="flex-1 flex flex-col justify-center py-10 px-4 pb-28">
      <div class="max-w-md w-full mx-auto">
        <div class="mb-4 flex items-center justify-between gap-2">
          <button type="button" onclick="window.SpaceXApp.navigate('#/')" class="text-xs font-bold text-[#6c584c] xmas-auth-sub hover:text-[#f1bc7a] transition inline-flex items-center gap-1">
            ← Về trang chủ Space X Math
          </button>
          <span class="text-[11px] font-bold text-[#8f1d24] bg-white/95 px-2.5 py-0.5 rounded-full border border-[#e6c9be] shadow-sm">🎄 Giáng sinh 2026</span>
        </div>
        <div class="text-center mb-6 cursor-pointer" onclick="window.SpaceXApp.navigate('#/')">
          <div class="inline-flex items-center justify-center mb-2.5">
            ${renderBrandEmblemSvg(104, 'dark')}
          </div>
          <h1 class="font-display text-3xl font-extrabold uppercase tracking-wider text-[#53382c] xmas-auth-title">SPACE X MATH</h1>
          <p class="text-xs sm:text-sm text-[#6c584c] xmas-auth-sub mt-1">
            Nền tảng Học tập & Luyện thi Toán THPT Trực tuyến Miễn phí
          </p>
        </div>

        <div class="card p-6 sm:p-8 shadow-lg border-[#e0d2bf]">
          <!-- Chuyển đổi Đăng nhập / Đăng ký -->
          <div class="grid grid-cols-2 gap-1.5 p-1 bg-[#f2e9dc] rounded-lg mb-6">
            <button
              onclick="window.SpaceXApp.navigate('#/login')"
              class="py-2 rounded-md text-xs sm:text-sm font-extrabold uppercase tracking-wide transition ${
                isLogin ? 'bg-[#b22830] text-white shadow-sm' : 'text-[#5d493e] hover:text-[#b22830]'
              }"
            >
              Đăng nhập
            </button>
            <button
              onclick="window.SpaceXApp.navigate('#/register')"
              class="py-2 rounded-md text-xs sm:text-sm font-extrabold uppercase tracking-wide transition ${
                !isLogin ? 'bg-[#b22830] text-white shadow-sm' : 'text-[#5d493e] hover:text-[#b22830]'
              }"
            >
              Đăng ký Học sinh
            </button>
          </div>

          ${
            isLogin
              ? `
            <form onsubmit="window.SpaceXApp.submitLogin(event)" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Tên đăng nhập (Username hoặc Họ tên)</label>
                <input
                  id="auth-username"
                  name="username"
                  type="text"
                  autocomplete="username"
                  value="${lastUsername.replace(/"/g, '&quot;')}"
                  required
                  placeholder="Nhập username của bạn (VD: an12a1)"
                  class="input"
                />
              </div>
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-xs font-bold text-slate-700">Mật khẩu</label>
                  <button
                    type="button"
                    onclick="window.SpaceXApp.togglePasswordField('auth-password', this)"
                    class="text-[11px] font-semibold text-[#b22830] hover:underline"
                  >
                    👁️ Hiện mật khẩu
                  </button>
                </div>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autocomplete="current-password"
                  required
                  placeholder="Nhập mật khẩu"
                  class="input"
                />
              </div>
              <button type="submit" class="btn btn-primary w-full py-2.5 text-sm font-bold">
                Đăng nhập vào Hệ thống →
              </button>
              <div class="text-center">
                <button
                  type="button"
                  onclick="window.SpaceXApp.navigate('#/forgot-password')"
                  class="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  🔑 Quên mật khẩu? Khôi phục bằng Mã VIP
                </button>
              </div>
            </form>

            <!-- Gợi ý cho Học sinh mới chưa có tài khoản -->
            <div class="mt-6 pt-5 border-t border-slate-100 text-center">
              <div class="text-xs font-medium text-slate-600 mb-2.5">
                Học sinh mới chưa có tài khoản học tập?
              </div>
              <button
                type="button"
                onclick="window.SpaceXApp.navigate('#/register')"
                class="btn btn-secondary w-full py-2.5 text-xs font-bold text-[#b22830] border-[#dfc9ad] hover:bg-[#f5ece0]"
              >
                🎓 Nhấn vào đây để Tạo tài khoản Học sinh mới →
              </button>
            </div>
          `
              : `
            <form onsubmit="window.SpaceXApp.submitRegister(event)" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Họ và tên học sinh</label>
                <input
                  id="reg-fullname"
                  type="text"
                  autocomplete="off"
                  required
                  placeholder="Ví dụ: Nguyễn Văn An"
                  class="input"
                />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Lớp</label>
                  <input
                    id="reg-classname"
                    type="text"
                    autocomplete="off"
                    value="12A1"
                    required
                    placeholder="12A1"
                    class="input"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Biệt danh (Tùy chọn)</label>
                  <input
                    id="reg-nickname"
                    type="text"
                    autocomplete="off"
                    placeholder="VD: An MathPro"
                    class="input"
                  />
                </div>
              </div>
              <div class="pt-2 border-t border-[#efe5d8]">
                <label class="block text-xs font-bold text-[#8f1d24] mb-1">Tên đăng nhập (Username dùng để đăng nhập)</label>
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  autocomplete="username"
                  required
                  placeholder="Ví dụ: an12a1 (chữ không dấu & số)"
                  class="input border-[#d8b8a8]"
                />
              </div>
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-xs font-bold text-[#8f1d24]">Mật khẩu (Tối thiểu 6 ký tự)</label>
                  <button
                    type="button"
                    onclick="window.SpaceXApp.togglePasswordField('reg-password', this)"
                    class="text-[11px] font-semibold text-[#b22830] hover:underline"
                  >
                    👁️ Hiện mật khẩu
                  </button>
                </div>
                <input
                  id="reg-password"
                  name="password"
                  type="password"
                  autocomplete="new-password"
                  required
                  minlength="6"
                  placeholder="Nhập mật khẩu (ít nhất 6 ký tự)"
                  class="input border-[#d8b8a8]"
                />
              </div>
              <p class="text-xs text-slate-500">
                ✓ Không yêu cầu Email hay OTP. Bạn có thể đăng nhập bằng <strong>Username</strong> (hoặc <strong>Họ tên</strong>) ngay sau khi tạo tài khoản.
              </p>
              <button type="submit" class="btn btn-primary w-full py-2.5 text-sm font-bold">
                Tạo tài khoản Học sinh →
              </button>
            </form>
          `
          }
        </div>
        ${renderAuthZaloCard('auth')}
      </div>
      </div>
      ${renderFloatingZaloButton()}
    </div>
  `;
}

/**
 * Render Trang chủ Công khai (#/) khi chưa đăng nhập (hiển thị ngay & cập nhật số liệu thật từ SQLite)
 */
async function renderHomePage() {
  const appRoot = document.getElementById('app-root');
  AppState.heroSlideIndex = 0;
  appRoot.innerHTML = renderPublicLandingPage(AppState.publicStats || null, AppState.curriculum || null);
  startHeroSlider();
  try {
    const [statsRes, currRes] = await Promise.all([
      AppState.publicStats ? Promise.resolve(AppState.publicStats) : fetch('/api/public/stats').then((r) => (r.ok ? r.json() : null)),
      AppState.curriculum ? Promise.resolve(AppState.curriculum) : fetch('/api/curriculum').then((r) => (r.ok ? r.json() : null)),
    ]);
    const hasFresh = Boolean((!AppState.publicStats && statsRes) || (!AppState.curriculum && currRes));
    if (statsRes) AppState.publicStats = statsRes;
    if (currRes) AppState.curriculum = currRes;
    const h = window.location.hash || '';
    if (hasFresh && (!AppState.token || !AppState.user) && (h === '' || h === '#/' || h === '#/home')) {
      appRoot.innerHTML = renderPublicLandingPage(AppState.publicStats, AppState.curriculum);
      applyHeroSlideDom(AppState.heroSlideIndex || 0);
    }
  } catch {
    // Giữ nguyên giao diện đã render với số liệu mặc định nếu mạng chậm
  }
}

/**
 * Khung giao diện chính (Header + Thanh điều hướng cho Admin hoặc Học sinh + Main Content)
 */
function renderAppShell(contentHtml, activeRoute = '') {
  const appRoot = document.getElementById('app-root');
  const user = AppState.user;
  const isAdmin = user?.role === 'ADMIN';

  const navItems = isAdmin
    ? [
        { hash: '#/admin/dashboard', label: '📊 Dashboard' },
        { hash: '#/admin/live', label: '👁️ Trực tiếp 1-1' },
        { hash: '#/admin/pdf-upload', label: '✨ Upload PDF & AI' },
        { hash: '#/admin/exams', label: '📝 Đề thi' },
        { hash: '#/admin/questions', label: '❓ Câu hỏi' },
        { hash: '#/admin/pdfs', label: '📁 Kho PDF gốc' },
        { hash: '#/admin/curriculum', label: '📚 Chương & Bài học' },
        { hash: '#/admin/students', label: '👥 Học sinh' },
        { hash: '#/admin/statistics', label: '📈 Thống kê & Logs' },
      ]
    : [
        { hash: '#/student/dashboard', label: '🏠 Trang chủ' },
        { hash: '#/student/subjects', label: '📘 Môn học' },
        { hash: '#/student/chapters', label: '📂 Chương & Bài học' },
        { hash: '#/student/exams', label: '✍️ Danh sách Bài tập & Đề thi' },
        { hash: '#/student/history', label: '🕒 Lịch sử làm bài' },
        { hash: '#/student/leaderboard', label: '🏆 Bảng xếp hạng' },
      ];

  appRoot.innerHTML = `
    <div class="min-h-screen flex flex-col bg-[#faf6f0] xmas-app-shell">
      <!-- Top Header (Đỏ đô đặc trưng đồng bộ trang chủ) -->
      <header class="hl-header sticky top-0 z-30">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 cursor-pointer" onclick="window.SpaceXApp.navigate('${
            isAdmin ? '#/admin/dashboard' : '#/student/dashboard'
          }')">
            ${renderBrandEmblemSvg(72, 'header')}
            <div class="hidden sm:block">
              <div class="font-display font-extrabold text-white text-lg leading-none tracking-wider flex items-center gap-2 uppercase">
                SPACE X MATH
                <span class="px-2 py-0.5 rounded-[3px] font-sans text-[10px] font-extrabold uppercase tracking-normal ${
                  isAdmin ? 'bg-[#53382c] text-[#f1bc7a] border border-[#f1bc7a]/40' : 'bg-[#f1bc7a] text-[#3a1c11]'
                }">
                  ${isAdmin ? 'Giáo viên / Admin' : 'Học sinh THPT'}
                </span>
              </div>
              <div class="text-[11px] text-[#f6dfd0] mt-0.5">AI-Powered Exam & Learning Platform</div>
            </div>
          </div>

          <div class="flex items-center gap-2 sm:gap-2.5">
            <div class="hidden md:block text-right pr-1">
              <div class="text-xs font-bold text-white">${user?.fullName || ''}</div>
              <div class="text-[11px] text-[#f6dfd0]">@${user?.username || ''} • ${user?.className || ''}</div>
            </div>
            ${
              isAdmin
                ? `<button id="header-backup-btn" onclick="window.SpaceXApp.openBackupCenterModal()" class="btn bg-emerald-50 hover:bg-white text-emerald-900 border border-emerald-200 text-xs font-bold">
                     🛡️ Sao lưu CSDL
                   </button>`
                : `<a href="${ZALO_GROUP_URL}" target="_blank" rel="noopener noreferrer" class="btn bg-white hover:bg-[#f1bc7a] text-[#0068FF] hover:text-[#2d1e17] border border-white/80 text-xs font-extrabold shadow-sm">
                     ${renderZaloIconSvg(16, 'badge')}
                     <span class="hidden md:inline">Nhóm Zalo</span>
                   </a>`
            }
            ${renderChristmasToggleBtn('header')}
            <button onclick="window.SpaceXApp.openProfileModal()" class="btn bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs">
              🔑 Tài khoản
            </button>
            <button onclick="window.SpaceXApp.logout()" class="btn bg-[#53382c] hover:bg-[#3b251c] text-[#f6d9b3] border border-[#f1bc7a]/25 text-xs">
              Đăng xuất
            </button>
          </div>
        </div>

        <!-- Sub-navigation Bar (Kem ấm, tab đang chọn đỏ đô) -->
        <div class="bg-[#f3ece2] border-t border-[#8c1c23]/30">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto py-1.5">
            ${navItems
              .map((item) => {
                const isActive = activeRoute.startsWith(item.hash.split('?')[0]);
                return `
                  <button
                    onclick="window.SpaceXApp.navigate('${item.hash}')"
                    class="${isAdmin ? 'px-2.5' : 'px-3.5'} py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition ${
                      isActive
                        ? 'bg-[#b22830] text-white shadow-sm'
                        : 'text-[#4d372c] hover:bg-[#e5d9c8] hover:text-[#2d1e17]'
                    }"
                  >
                    ${item.label}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
        ${renderChristmasGarlandHtml()}
      </header>

      <!-- Main View Content -->
      <main id="main-view-container" class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        ${isAdmin ? '<div id="admin-backup-guard-banner"></div>' : ''}
        ${contentHtml}
      </main>

      <!-- Footer Nâu Espresso -->
      <footer class="bg-[#53382c] border-t border-[#3b251c] py-4 mt-10 text-[#efe1d3]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between text-xs gap-2">
          <div><strong class="text-white">Space X Math</strong> — Nền tảng Học tập & Luyện thi Toán THPT</div>
          <div class="flex flex-wrap items-center gap-3">
            <span>Chấm điểm tự động 3 dạng thức</span>
            ${
              !isAdmin
                ? `<a href="${ZALO_GROUP_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 font-bold text-[#f1bc7a] hover:text-white transition">
                     ${renderZaloIconSvg(15, 'badge')}
                     <span>Nhóm Zalo hỏi bài & nhận đề</span>
                   </a>`
                : '<span>• Bảo mật JWT • Sao lưu CSDL</span>'
            }
          </div>
        </div>
      </footer>
      ${!isAdmin && !window.location.hash.startsWith('#/student/exam-take/') ? renderFloatingZaloButton() : ''}
    </div>
  `;
  if (isAdmin) {
    window.SpaceXApp?.refreshAdminBackupBanner?.();
  } else if (user?.role === 'STUDENT') {
    sendStudentPresence({ immediate: true });
  }
}

/**
 * Bộ điều phối Route (Client Router kết nối trực tiếp với Backend API)
 */
async function handleRouteChange() {
  stopExamCountdown();
  stopHeroSlider();
  stopAdminLivePolling();
  const rawHash = window.location.hash || '';
  setChristmasRouteContext(rawHash);
  if (!rawHash.startsWith('#/student/exam-take/')) {
    AppState.activeExamTake = null;
  }

  if (!AppState.token || !AppState.user) {
    if (rawHash === '#/register') {
      renderAuthPage('register');
    } else if (rawHash === '#/forgot-password') {
      renderForgotPasswordPage();
    } else if (rawHash === '#/login') {
      renderAuthPage('login');
    } else {
      renderHomePage();
    }
    return;
  }

  const isAdmin = AppState.user.role === 'ADMIN';
  if (
    !rawHash ||
    rawHash === '#/' ||
    rawHash === '#/home' ||
    rawHash === '#/login' ||
    rawHash === '#/register' ||
    rawHash === '#/forgot-password'
  ) {
    navigate(isAdmin ? '#/admin/dashboard' : '#/student/dashboard');
    return;
  }

  const [routePath, queryString] = rawHash.split('?');
  const queryParams = new URLSearchParams(queryString || '');

  // Đảm bảo đã tải cây chương trình học
  if (!AppState.curriculum) {
    try {
      AppState.curriculum = await apiFetch('/api/curriculum');
    } catch {
      AppState.curriculum = { subjects: [], rawSubjects: [], rawChapters: [], rawLessons: [] };
    }
  }

  try {
    // ---------------- STUDENT ROUTES ----------------
    if (routePath === '#/student/dashboard') {
      const data = await apiFetch('/api/student/dashboard');
      renderAppShell(renderStudentDashboardView(data), routePath);
      return;
    }

    if (routePath === '#/student/subjects') {
      AppState.curriculum = await apiFetch('/api/curriculum');
      renderAppShell(renderStudentSubjectsView(AppState.curriculum), routePath);
      return;
    }

    if (routePath === '#/student/chapters') {
      AppState.curriculum = await apiFetch('/api/curriculum');
      const subjId = queryParams.get('subjectId') || AppState.currentSubjectId || 1;
      AppState.currentSubjectId = Number(subjId);
      renderAppShell(
        renderStudentChaptersView(AppState.curriculum, AppState.currentSubjectId),
        routePath
      );
      return;
    }

    if (routePath === '#/student/exams') {
      const filters = {
        chapterId: queryParams.get('chapterId') || '',
        lessonId: queryParams.get('lessonId') || '',
        examType: queryParams.get('examType') || '',
      };
      const qs = new URLSearchParams();
      if (filters.chapterId) qs.set('chapterId', filters.chapterId);
      if (filters.lessonId) qs.set('lessonId', filters.lessonId);
      if (filters.examType) qs.set('examType', filters.examType);
      const { exams } = await apiFetch(`/api/student/exams?${qs.toString()}`);
      AppState.allExamsCache = exams;
      renderAppShell(renderStudentExamsView(exams, AppState.curriculum, filters), routePath);
      return;
    }

    const examTakeMatch = routePath.match(/^#\/student\/exam-take\/(\d+)$/);
    if (examTakeMatch) {
      const attemptId = Number(examTakeMatch[1]);
      const takeState = await apiFetch(`/api/student/attempts/${attemptId}/take`);
      if (takeState.attempt.status !== 'IN_PROGRESS') {
        clearLocalExamDraft(attemptId);
        navigate(`#/student/result/${attemptId}`);
        return;
      }
      mergeLocalExamDraftIntoTakeState(attemptId, takeState);
      AppState.activeExamTake = takeState;
      AppState.currentQuestionIdx = 0;
      renderAppShell(renderStudentExamTakeView(takeState, 0), '#/student/exams');
      startClientSyncedCountdown();
      return;
    }

    const resultMatch = routePath.match(/^#\/student\/result\/(\d+)$/);
    if (resultMatch) {
      const attemptId = Number(resultMatch[1]);
      const resData = await apiFetch(`/api/student/attempts/${attemptId}/result`);
      renderAppShell(renderStudentResultView(resData), '#/student/history');
      return;
    }

    if (routePath === '#/student/history') {
      const { history } = await apiFetch('/api/student/history');
      renderAppShell(renderStudentHistoryView(history), routePath);
      return;
    }

    if (routePath === '#/student/leaderboard') {
      const periodType = queryParams.get('periodType') || 'ALL_TIME';
      const lbData = await apiFetch(`/api/leaderboard?periodType=${periodType}`);
      renderAppShell(renderStudentLeaderboardView(lbData), routePath);
      return;
    }

    // ---------------- ADMIN ROUTES ----------------
    if (routePath === '#/admin/dashboard') {
      const data = await apiFetch('/api/admin/dashboard');
      renderAppShell(renderAdminDashboardView(data), routePath);
      return;
    }

    if (routePath === '#/admin/live') {
      if (!isAdmin) {
        navigate('#/student/dashboard');
        return;
      }
      const data = await apiFetch('/api/admin/live');
      AppState.liveOverviewData = data;
      renderAppShell(`<div id="admin-live-root">${renderAdminLiveOverviewView(data, AppState.liveUiState)}</div>`, routePath);
      startAdminLivePolling('overview');
      return;
    }

    const adminLiveStudentMatch = routePath.match(/^#\/admin\/live\/(\d+)$/);
    if (adminLiveStudentMatch) {
      if (!isAdmin) {
        navigate('#/student/dashboard');
        return;
      }
      const studentId = Number(adminLiveStudentMatch[1]);
      if (Number(AppState.liveStudentId) !== studentId) {
        AppState.liveUiState.selectedAttemptId = null;
        AppState.liveUiState.selectedQIdx = 0;
        AppState.liveUiState.tab = 'live';
        AppState.liveUiState.followStudent = true;
        AppState.liveUiState.explanationOpen = false;
      }
      const reqAtt = queryParams.get('attemptId');
      if (reqAtt && Number(reqAtt) > 0) {
        AppState.liveUiState.selectedAttemptId = Number(reqAtt);
      }
      const qs = AppState.liveUiState.selectedAttemptId
        ? `?attemptId=${encodeURIComponent(AppState.liveUiState.selectedAttemptId)}`
        : '';
      const data = await apiFetch(`/api/admin/live/${studentId}${qs}`);
      AppState.liveStudentData = data;
      if (
        data.activeAttempt?.attempt?.status === 'IN_PROGRESS' &&
        data.student.isTakingExam &&
        Number.isInteger(data.student.liveQuestionIndex) &&
        data.activeAttempt.questions?.length
      ) {
        AppState.liveUiState.selectedQIdx = Math.max(
          0,
          Math.min(data.student.liveQuestionIndex, data.activeAttempt.questions.length - 1)
        );
      }
      renderAppShell(
        `<div id="admin-live-root">${renderAdminLiveStudentMirrorView(data, AppState.liveUiState)}</div>`,
        routePath
      );
      startAdminLivePolling('student', studentId);
      return;
    }

    if (routePath === '#/admin/students') {
      const search = queryParams.get('search') || '';
      const status = queryParams.get('status') || '';
      const { students } = await apiFetch(
        `/api/admin/students?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`
      );
      renderAppShell(renderAdminStudentsView(students, { search, status }), routePath);
      return;
    }

    if (routePath === '#/admin/curriculum') {
      AppState.curriculum = await apiFetch('/api/curriculum');
      const subjId = queryParams.get('subjectId') || AppState.currentSubjectId || 1;
      AppState.currentSubjectId = Number(subjId);
      renderAppShell(renderAdminCurriculumView(AppState.curriculum, AppState.currentSubjectId), routePath);
      return;
    }

    if (routePath === '#/admin/pdf-upload') {
      const [aiStatus, curr, pdfsRes] = await Promise.all([
        apiFetch('/api/admin/ai/status'),
        apiFetch('/api/curriculum'),
        apiFetch('/api/admin/pdfs'),
      ]);
      AppState.curriculum = curr;
      const qSubjectId = queryParams.get('subjectId') || '';
      const qChapterId = queryParams.get('chapterId') || '';
      const qLessonId = queryParams.get('lessonId') || '';
      const foundLesson = qLessonId
        ? (curr.rawLessons || []).find((l) => Number(l.id) === Number(qLessonId))
        : null;
      const foundChapter = (qChapterId || foundLesson?.chapter_id)
        ? (curr.rawChapters || []).find((c) => Number(c.id) === Number(qChapterId || foundLesson?.chapter_id))
        : null;
      const resolvedSubjectId = qSubjectId || foundChapter?.subject_id || AppState.currentSubjectId || 1;
      AppState.currentSubjectId = Number(resolvedSubjectId);
      const prefill = {
        subjectId: AppState.currentSubjectId,
        chapterId: qChapterId || foundLesson?.chapter_id || '',
        lessonId: qLessonId,
        title: foundLesson ? `BTVN - ${foundLesson.name}` : '',
      };
      renderAppShell(renderAdminPdfUploadView(aiStatus, curr, pdfsRes.pdfs, prefill), routePath);
      return;
    }

    if (routePath === '#/admin/pdfs') {
      const [pdfsRes, examsRes] = await Promise.all([
        apiFetch('/api/admin/pdfs'),
        apiFetch('/api/admin/exams'),
      ]);
      AppState.allExamsCache = examsRes.exams;
      renderAppShell(renderAdminPdfsView(pdfsRes.pdfs, examsRes.exams), routePath);
      return;
    }

    if (routePath === '#/admin/exams') {
      const { exams } = await apiFetch('/api/admin/exams');
      AppState.allExamsCache = exams;
      renderAppShell(renderAdminExamsView(exams), routePath);
      return;
    }

    const adminExamDetailMatch = routePath.match(/^#\/admin\/exam-detail\/(\d+)$/);
    if (adminExamDetailMatch) {
      const examId = Number(adminExamDetailMatch[1]);
      const [{ exam, attempts }, curr] = await Promise.all([
        apiFetch(`/api/admin/exams/${examId}`),
        apiFetch('/api/curriculum'),
      ]);
      AppState.currentAdminExamDetail = exam;
      AppState.curriculum = curr;
      renderAppShell(renderAdminExamDetailStudioView(exam, attempts, curr), '#/admin/exams');
      return;
    }

    if (routePath === '#/admin/questions') {
      const onlyNeedsReview = queryParams.get('needsReview') === 'true';
      const { questions } = await apiFetch(
        `/api/admin/questions${onlyNeedsReview ? '?needsReview=true' : ''}`
      );
      renderAppShell(renderAdminQuestionsView(questions, onlyNeedsReview), routePath);
      return;
    }

    if (routePath === '#/admin/statistics') {
      const [statsData, lbData, aiStatus] = await Promise.all([
        apiFetch('/api/admin/statistics'),
        apiFetch('/api/leaderboard?periodType=ALL_TIME'),
        apiFetch('/api/admin/ai/status'),
      ]);
      renderAppShell(renderAdminStatisticsView(statsData, lbData, aiStatus), routePath);
      return;
    }

    // Fallback
    navigate(isAdmin ? '#/admin/dashboard' : '#/student/dashboard');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/**
 * Đồng hồ đếm ngược kiểm soát chặt chẽ từ thời gian hết hạn trên Backend
 * Khi hết thời gian: Tự động khóa giao diện, tự động gửi bài làm và chuyển sang màn hình kết quả
 */
function startClientSyncedCountdown() {
  stopExamCountdown();
  const attempt = AppState.activeExamTake?.attempt;
  if (!attempt || attempt.remainingSeconds === null || attempt.remainingSeconds === undefined) {
    return;
  }

  let remaining = Number(attempt.remainingSeconds);
  AppState.countdownInterval = setInterval(async () => {
    remaining = Math.max(0, remaining - 1);
    if (AppState.activeExamTake?.attempt) {
      AppState.activeExamTake.attempt.remainingSeconds = remaining;
    }
    const el = document.getElementById('exam-countdown-display');
    if (el) {
      el.textContent = formatRemainingTime(remaining);
      if (remaining <= 60) {
        el.classList.add('text-red-600');
      }
    }

    if (remaining <= 0) {
      stopExamCountdown();
      showToast('Đã hết thời gian làm bài! Hệ thống đang tự động khóa và nộp bài của bạn...', 'warning');
      await executeSubmitExam(true);
    }
  }, 1000);
}

/**
 * Thu thập toàn bộ câu trả lời nháp hiện tại để gửi lưu hoặc chấm điểm
 */
function getLocalExamDraftKey(attemptId) {
  return `spacex_exam_draft_${attemptId}`;
}

function saveLocalExamDraft(attemptId, answersPayload) {
  if (!attemptId) return;
  try {
    localStorage.setItem(getLocalExamDraftKey(attemptId), JSON.stringify(answersPayload));
  } catch {
    // ignore quota error
  }
}

function clearLocalExamDraft(attemptId) {
  if (!attemptId) return;
  try {
    localStorage.removeItem(getLocalExamDraftKey(attemptId));
  } catch {
    // ignore
  }
}

function mergeLocalExamDraftIntoTakeState(attemptId, takeState) {
  try {
    const raw = localStorage.getItem(getLocalExamDraftKey(attemptId));
    if (!raw) return;
    const savedList = JSON.parse(raw);
    if (!Array.isArray(savedList)) return;
    const map = new Map(savedList.map((item) => [Number(item.questionId), item]));
    for (const q of takeState.questions || []) {
      const local = map.get(Number(q.id));
      if (!local) continue;
      q.studentDraft = q.studentDraft || {};
      if (!q.studentDraft.selectedOption && local.selectedOption) {
        q.studentDraft.selectedOption = local.selectedOption;
        q.studentDraft.isAnswered = true;
      }
      if (
        (!q.studentDraft.tfAnswers || Object.keys(q.studentDraft.tfAnswers).length === 0) &&
        local.tfAnswers &&
        Object.keys(local.tfAnswers).length > 0
      ) {
        q.studentDraft.tfAnswers = local.tfAnswers;
        q.studentDraft.isAnswered = true;
      }
      if (!q.studentDraft.shortAnswer && local.shortAnswer) {
        q.studentDraft.shortAnswer = local.shortAnswer;
        q.studentDraft.isAnswered = true;
      }
      if (local.isFlagged) q.studentDraft.isFlagged = true;
    }
  } catch {
    // ignore
  }
}

function openQuickReloginAndSubmitModal(isAutoSubmitted = false) {
  const rememberedUser = (AppState.user?.username || localStorage.getItem('spacex_last_username') || '').replace(/"/g, '&quot;');
  showModal(`
    <form onsubmit="window.SpaceXApp.submitQuickReloginAndSubmit(event, ${Boolean(isAutoSubmitted)})" class="space-y-4">
      <div class="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
        <strong>🛡️ Bài làm của bạn vẫn được giữ nguyên 100%!</strong><br/>
        Phiên đăng nhập vừa hết hạn. Hãy nhập lại mật khẩu bên dưới để hệ thống <strong>tự động nộp bài ngay lập tức</strong> mà không mất bất kỳ câu nào bạn đã làm.
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">Tên đăng nhập</label>
        <input id="quick-relogin-username" type="text" required value="${rememberedUser}" class="input text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">Mật khẩu</label>
        <input id="quick-relogin-password" type="password" required autofocus placeholder="Nhập mật khẩu tài khoản của bạn..." class="input text-sm" />
      </div>
      <div id="quick-relogin-error" class="hidden text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5"></div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary">Đóng</button>
        <button id="btn-quick-relogin-submit" type="submit" class="btn btn-primary font-bold">
          🔐 Đăng nhập lại & Nộp bài ngay
        </button>
      </div>
    </form>
  `);
}

function collectCurrentDraftAnswersPayload() {
  const questions = AppState.activeExamTake?.questions || [];
  return questions.map((q) => ({
    questionId: q.id,
    selectedOption: q.studentDraft?.selectedOption || null,
    tfAnswers: q.studentDraft?.tfAnswers || null,
    shortAnswer: q.studentDraft?.shortAnswer ?? null,
    isFlagged: Boolean(q.studentDraft?.isFlagged),
  }));
}

async function syncDraftToBackend() {
  const attemptId = AppState.activeExamTake?.attempt?.id;
  if (!attemptId) return;
  const answersPayload = collectCurrentDraftAnswersPayload();
  // Luôn lưu dự phòng ngay vào trình duyệt học sinh (0% mất đáp án kể cả khi rớt mạng hay hết phiên)
  saveLocalExamDraft(attemptId, answersPayload);
  try {
    const res = await apiFetch(`/api/student/attempts/${attemptId}/save`, {
      method: 'PUT',
      body: JSON.stringify({ answers: answersPayload }),
    });
    if (res.expiredOrSubmitted) {
      stopExamCountdown();
      clearLocalExamDraft(attemptId);
      showToast('Thời gian làm bài trên máy chủ đã kết thúc. Chuyển tới trang kết quả!', 'warning');
      navigate(`#/student/result/${attemptId}`);
    }
  } catch {
    // Bỏ qua lỗi mạng/hết phiên tạm thời — đáp án đã được bảo toàn trong localStorage
  }
}

async function executeSubmitExam(isAutoSubmitted = false) {
  stopExamCountdown();
  if (AppState.shortAnswerSaveTimer) {
    clearTimeout(AppState.shortAnswerSaveTimer);
    AppState.shortAnswerSaveTimer = null;
  }
  const attemptId = AppState.activeExamTake?.attempt?.id;
  if (!attemptId) return;
  const answersPayload = collectCurrentDraftAnswersPayload();
  saveLocalExamDraft(attemptId, answersPayload);
  closeModal();

  try {
    await apiFetch(`/api/student/attempts/${attemptId}/submit`, {
      method: 'POST',
      body: JSON.stringify({
        isAutoSubmitted,
        answers: answersPayload,
      }),
    });
    clearLocalExamDraft(attemptId);
    showToast(
      isAutoSubmitted
        ? 'Hết giờ! Hệ thống đã tự động nộp bài và chấm điểm hoàn tất.'
        : 'Nộp bài thành công! Hệ thống đã chấm điểm bài thi của bạn.'
    );
    navigate(`#/student/result/${attemptId}`);
  } catch (err) {
    if (err.status === 401 || String(err.message || '').includes('hết hạn')) {
      showToast('Phiên đăng nhập vừa hết hạn. Hãy đăng nhập lại ngay tại hộp thoại để nộp bài (0% mất đáp án)!', 'warning');
      openQuickReloginAndSubmitModal(isAutoSubmitted);
      return;
    }
    showToast(err.message, 'error');
  }
}

/**
 * Đối tượng toàn cục gắn với các sự kiện trên giao diện
 */
window.SpaceXApp = {
  navigate,
  closeModal,
  logout,

  showActivityTooltip(text) {
    const banner = document.getElementById('gh-selected-day-banner');
    if (banner) banner.textContent = text;
  },

  togglePasswordField(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
      input.type = 'text';
      if (btnEl) btnEl.textContent = '🙈 Ẩn mật khẩu';
    } else {
      input.type = 'password';
      if (btnEl) btnEl.textContent = '👁️ Hiện mật khẩu';
    }
  },

  async submitLogin(e) {
    e.preventDefault();
    const u = document.getElementById('auth-username').value;
    const p = document.getElementById('auth-password').value;
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: u, password: p }),
      });
      AppState.token = data.token;
      AppState.user = data.user;
      localStorage.setItem('spacex_math_token', data.token);
      localStorage.setItem('spacex_math_user', JSON.stringify(data.user));
      localStorage.setItem('spacex_last_username', data.user.username);
      showToast(`Chào mừng ${data.user.fullName} quay trở lại!`);
      navigate(data.user.role === 'ADMIN' ? '#/admin/dashboard' : '#/student/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async submitForgotVerify(e) {
    e.preventDefault();
    const username = document.getElementById('forgot-username').value.trim();
    const vipCode = document.getElementById('forgot-vipcode').value.trim();
    const btn = document.getElementById('forgot-step1-btn');
    if (btn) btn.disabled = true;
    try {
      const data = await apiFetch('/api/auth/forgot-password/verify', {
        method: 'POST',
        body: JSON.stringify({ username, vipCode }),
      });
      AppState.forgotPassword = { username: data.username, vipCode };
      document.getElementById('forgot-verified-name').textContent = `${data.fullName} (@${data.username})`;
      document.getElementById('forgot-step1').classList.add('hidden');
      document.getElementById('forgot-step2').classList.remove('hidden');
      document.getElementById('forgot-newpwd').focus();
      showToast(data.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  },

  async submitForgotReset(e) {
    e.preventDefault();
    const ctx = AppState.forgotPassword;
    if (!ctx) {
      showToast('Vui lòng xác nhận lại Mã VIP.', 'error');
      navigate('#/forgot-password');
      return;
    }
    const newPassword = document.getElementById('forgot-newpwd').value;
    const confirmPassword = document.getElementById('forgot-confirmpwd').value;
    if (newPassword.trim().length < 6) {
      showToast('Mật khẩu mới phải có ít nhất 6 ký tự.', 'error');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      showToast('Mật khẩu nhập lại không khớp.', 'error');
      return;
    }
    const btn = document.getElementById('forgot-step2-btn');
    if (btn) btn.disabled = true;
    try {
      const data = await apiFetch('/api/auth/forgot-password/reset', {
        method: 'POST',
        body: JSON.stringify({
          username: ctx.username,
          vipCode: ctx.vipCode,
          newPassword,
          confirmPassword,
        }),
      });
      AppState.forgotPassword = null;
      AppState.token = data.token;
      AppState.user = data.user;
      localStorage.setItem('spacex_math_token', data.token);
      localStorage.setItem('spacex_math_user', JSON.stringify(data.user));
      localStorage.setItem('spacex_last_username', data.user.username);
      showToast(data.message);
      navigate('#/student/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  },

  async copyShareLink(hashPath = '#/register') {
    const shareUrl = `${window.location.origin}/${hashPath}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`Đã sao chép đường link công khai: ${shareUrl}`);
    } catch {
      prompt('Sao chép đường link công khai dưới đây để gửi cho học sinh:', shareUrl);
    }
  },

  async submitRegister(e) {
    e.preventDefault();
    const fullName = document.getElementById('reg-fullname').value;
    const username = document.getElementById('reg-username').value;
    const className = document.getElementById('reg-classname').value;
    const nickname = document.getElementById('reg-nickname').value;
    const password = document.getElementById('reg-password').value;
    try {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, username, className, nickname, password }),
      });
      AppState.token = data.token;
      AppState.user = data.user;
      localStorage.setItem('spacex_math_token', data.token);
      localStorage.setItem('spacex_math_user', JSON.stringify(data.user));
      localStorage.setItem('spacex_last_username', data.user.username);
      showToast(`Đăng ký thành công! Tài khoản @${data.user.username} (${data.user.fullName}) đã được lưu.`);
      navigate('#/student/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  openProfileModal() {
    const u = AppState.user || {};
    showModal(`
      <h3 class="text-lg font-bold text-slate-900 mb-4">Cài đặt Tài khoản & Đổi mật khẩu</h3>
      <form onsubmit="window.SpaceXApp.saveOwnProfile(event)" class="space-y-3 pb-5 border-b border-slate-200">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Họ và tên</label>
            <input id="prof-fullname" type="text" value="${u.fullName || ''}" class="input text-sm" required />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Biệt danh (Hiển thị trên Bảng xếp hạng)</label>
            <input id="prof-nickname" type="text" value="${u.nickname || ''}" class="input text-sm" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary text-xs">Lưu thông tin cá nhân</button>
      </form>

      <form onsubmit="window.SpaceXApp.changeOwnPassword(event)" class="space-y-3 pt-4">
        <h4 class="text-sm font-bold text-slate-800">Đổi mật khẩu đăng nhập</h4>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Mật khẩu hiện tại</label>
            <input id="prof-cur-pwd" type="password" required class="input text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Mật khẩu mới (ít nhất 6 ký tự)</label>
            <input id="prof-new-pwd" type="password" required minlength="6" class="input text-sm" />
          </div>
        </div>
        <button type="submit" class="btn btn-secondary text-xs">Cập nhật mật khẩu</button>
      </form>
    `);
  },

  async saveOwnProfile(e) {
    e.preventDefault();
    try {
      const fullName = document.getElementById('prof-fullname').value;
      const nickname = document.getElementById('prof-nickname').value;
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, nickname }),
      });
      AppState.user = res.user;
      localStorage.setItem('spacex_math_user', JSON.stringify(res.user));
      showToast(res.message);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async changeOwnPassword(e) {
    e.preventDefault();
    try {
      const currentPassword = document.getElementById('prof-cur-pwd').value;
      const newPassword = document.getElementById('prof-new-pwd').value;
      const res = await apiFetch('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      showToast(res.message);
      closeModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ---------------- CHỨC NĂNG HỌC SINH ----------------
  applyStudentExamFilter() {
    const ch = document.getElementById('student-filter-chapter')?.value || '';
    const les = document.getElementById('student-filter-lesson')?.value || '';
    const tp = document.getElementById('student-filter-type')?.value || '';
    const qs = new URLSearchParams();
    if (ch) qs.set('chapterId', ch);
    if (les) qs.set('lessonId', les);
    if (tp) qs.set('examType', tp);
    navigate(`#/student/exams${qs.toString() ? `?${qs.toString()}` : ''}`);
  },

  openStartExamModal(examId) {
    const durations = [15, 30, 45, 60, 90];
    showModal(`
      <div class="space-y-4">
        <div class="badge badge-info">CHUẨN BỊ LÀM BÀI THI</div>
        <h3 class="text-xl font-bold text-slate-900">Chọn Thời gian Làm bài theo nhu cầu của bạn</h3>
        <p class="text-sm text-slate-600">
          Thời gian được đếm ngược và kiểm soát trực tiếp từ máy chủ Backend. Khi hết giờ, hệ thống sẽ tự động khóa giao diện, nộp bài và chấm điểm.
        </p>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
          ${durations
            .map(
              (m) => `
            <label class="cursor-pointer">
              <input type="radio" name="exam_duration_choice" value="${m}" ${
                m === 45 ? 'checked' : ''
              } class="peer sr-only" />
              <div class="p-3.5 rounded-xl border-2 border-slate-200 peer-checked:border-blue-600 peer-checked:bg-blue-50 text-center transition">
                <div class="text-lg font-extrabold text-slate-900">${m} phút</div>
                <div class="text-xs text-slate-500">Đếm ngược</div>
              </div>
            </label>
          `
            )
            .join('')}
          <label class="cursor-pointer">
            <input type="radio" name="exam_duration_choice" value="0" class="peer sr-only" />
            <div class="p-3.5 rounded-xl border-2 border-slate-200 peer-checked:border-blue-600 peer-checked:bg-blue-50 text-center transition">
              <div class="text-lg font-extrabold text-emerald-700">∞ Tự do</div>
              <div class="text-xs text-slate-500">Không giới hạn giờ</div>
            </div>
          </label>
        </div>

        <div class="pt-4 flex items-center justify-end gap-2">
          <button onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary">Hủy</button>
          <button onclick="window.SpaceXApp.startExamNow(${examId})" class="btn btn-primary font-bold">
            🚀 Bắt đầu làm bài ngay
          </button>
        </div>
      </div>
    `);
  },

  async startExamNow(examId) {
    const selectedRadio = document.querySelector('input[name="exam_duration_choice"]:checked');
    const selectedDurationMinutes = selectedRadio ? Number(selectedRadio.value) : 45;
    closeModal();
    try {
      const payload = await apiFetch(`/api/student/exams/${examId}/start`, {
        method: 'POST',
        body: JSON.stringify({ selectedDurationMinutes }),
      });
      navigate(`#/student/exam-take/${payload.attempt.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  switchExamQuestion(newIdx) {
    if (!AppState.activeExamTake) return;
    const total = AppState.activeExamTake.questions.length;
    if (newIdx < 0 || newIdx >= total) return;
    const changed = AppState.currentQuestionIdx !== newIdx;
    AppState.currentQuestionIdx = newIdx;
    const container = document.getElementById('main-view-container');
    if (container) {
      container.innerHTML = renderStudentExamTakeView(AppState.activeExamTake, newIdx);
    }
    if (changed) {
      sendStudentPresence();
    }
  },

  selectMultipleChoiceOption(qIdx, optionKey) {
    const q = AppState.activeExamTake?.questions?.[qIdx];
    if (!q) return;
    q.studentDraft = q.studentDraft || {};
    q.studentDraft.selectedOption = optionKey;
    q.studentDraft.isAnswered = true;
    window.SpaceXApp.switchExamQuestion(qIdx);
    syncDraftToBackend();
  },

  selectTrueFalseStatement(qIdx, stmtKey, boolVal) {
    const q = AppState.activeExamTake?.questions?.[qIdx];
    if (!q) return;
    q.studentDraft = q.studentDraft || {};
    q.studentDraft.tfAnswers = q.studentDraft.tfAnswers || {};
    q.studentDraft.tfAnswers[stmtKey] = boolVal;
    q.studentDraft.isAnswered = true;
    window.SpaceXApp.switchExamQuestion(qIdx);
    syncDraftToBackend();
  },

  inputShortAnswer(qIdx, val) {
    const q = AppState.activeExamTake?.questions?.[qIdx];
    if (!q) return;
    q.studentDraft = q.studentDraft || {};
    q.studentDraft.shortAnswer = val;
    q.studentDraft.isAnswered = Boolean(val && String(val).trim().length > 0);
    const attemptId = AppState.activeExamTake?.attempt?.id;
    if (attemptId) {
      saveLocalExamDraft(attemptId, collectCurrentDraftAnswersPayload());
    }
    if (AppState.shortAnswerSaveTimer) {
      clearTimeout(AppState.shortAnswerSaveTimer);
    }
    AppState.shortAnswerSaveTimer = setTimeout(() => {
      AppState.shortAnswerSaveTimer = null;
      syncDraftToBackend();
    }, 450);
  },

  toggleFlagCurrentQuestion(qIdx) {
    const q = AppState.activeExamTake?.questions?.[qIdx];
    if (!q) return;
    q.studentDraft = q.studentDraft || {};
    q.studentDraft.isFlagged = !q.studentDraft.isFlagged;
    window.SpaceXApp.switchExamQuestion(qIdx);
    syncDraftToBackend();
  },

  confirmSubmitExam() {
    const questions = AppState.activeExamTake?.questions || [];
    const total = questions.length;
    const answered = questions.filter((q) => {
      const d = q.studentDraft || {};
      if (q.questionType === 'MULTIPLE_CHOICE') return Boolean(d.selectedOption);
      if (q.questionType === 'TRUE_FALSE')
        return ['a', 'b', 'c', 'd'].some((k) => d.tfAnswers?.[k] === true || d.tfAnswers?.[k] === false);
      return Boolean(d.shortAnswer && String(d.shortAnswer).trim());
    }).length;

    const unanswered = total - answered;
    showModal(`
      <div class="space-y-4">
        <h3 class="text-xl font-bold text-slate-900">Xác nhận Nộp bài thi</h3>
        <p class="text-sm text-slate-600">
          Bạn đã hoàn thành <strong>${answered} / ${total} câu hỏi</strong>.
          ${
            unanswered > 0
              ? `<span class="text-amber-700 font-semibold">Còn ${unanswered} câu hỏi chưa làm (sẽ được tính 0 điểm nếu bỏ trống).</span>`
              : `<span class="text-emerald-700 font-semibold">Bạn đã trả lời đầy đủ tất cả các câu hỏi!</span>`
          }
        </p>
        <div class="flex justify-end gap-2 pt-3">
          <button onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary">Quay lại kiểm tra</button>
          <button onclick="window.SpaceXApp.submitExamConfirmed()" class="btn btn-primary font-bold">
            ✓ Chắc chắn Nộp bài & Chấm điểm
          </button>
        </div>
      </div>
    `);
  },

  async submitExamConfirmed() {
    await executeSubmitExam(false);
  },

  loadLeaderboardView(periodType) {
    navigate(`#/student/leaderboard?periodType=${periodType}`);
  },

  // ---------------- CHỨC NĂNG QUẢN TRỊ ADMIN ----------------
  searchAdminStudents() {
    const s = document.getElementById('admin-student-search')?.value || '';
    const st = document.getElementById('admin-student-status')?.value || '';
    navigate(`#/admin/students?search=${encodeURIComponent(s)}&status=${encodeURIComponent(st)}`);
  },

  openCreateStudentModal() {
    showModal(`
      <h3 class="text-lg font-bold text-slate-900 mb-4">Tạo tài khoản Học sinh mới</h3>
      <form onsubmit="window.SpaceXApp.createStudentSubmit(event)" class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Họ và tên học sinh</label>
          <input id="adm-st-name" type="text" required placeholder="Ví dụ: Đặng Hoàng Phúc" class="input text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Username đăng nhập</label>
            <input id="adm-st-user" type="text" required placeholder="phuc12a1" class="input text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Lớp</label>
            <input id="adm-st-class" type="text" value="12A1" required class="input text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Mật khẩu khởi tạo (Tối thiểu 6 ký tự)</label>
          <input id="adm-st-pwd" type="password" required minlength="6" placeholder="Nhập mật khẩu" class="input text-sm" />
        </div>
        <div class="pt-3 flex justify-end gap-2">
          <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs">Hủy</button>
          <button type="submit" class="btn btn-primary text-xs">Tạo tài khoản</button>
        </div>
      </form>
    `);
  },

  async createStudentSubmit(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/students', {
        method: 'POST',
        body: JSON.stringify({
          fullName: document.getElementById('adm-st-name').value,
          username: document.getElementById('adm-st-user').value,
          className: document.getElementById('adm-st-class').value,
          password: document.getElementById('adm-st-pwd').value,
        }),
      });
      showToast(res.message);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  togglePasswordVisibility(studentId, pwd) {
    const el = document.getElementById(`pwd-val-${studentId}`);
    if (!el) return;
    if (el.dataset.revealed === 'true') {
      el.textContent = '••••••••';
      el.dataset.revealed = 'false';
    } else {
      el.textContent = pwd || '(Trống)';
      el.dataset.revealed = 'true';
    }
  },

  copyPassword(pwd) {
    if (!pwd) {
      showToast('Tài khoản này chưa có mật khẩu text. Vui lòng bấm "Đổi MK" để cấp mới.', 'warning');
      return;
    }
    navigator.clipboard.writeText(pwd).then(() => {
      showToast(`Đã sao chép mật khẩu: "${pwd}" vào bộ nhớ tạm!`, 'success');
    }).catch(() => {
      prompt('Mật khẩu của học sinh là:', pwd);
    });
  },

  copyText(text, label = 'nội dung') {
    navigator.clipboard.writeText(text).then(() => {
      showToast(`Đã sao chép ${label}: "${text}"`, 'success');
    }).catch(() => {
      prompt(`Sao chép ${label}:`, text);
    });
  },

  switchStudentModalTab(tabId) {
    const tabs = ['tab-sessions', 'tab-attempts', 'tab-audit'];
    tabs.forEach((t) => {
      const pane = document.getElementById(`pane-${t}`);
      const btn = document.getElementById(`btn-${t}`);
      if (pane) pane.classList.toggle('hidden', t !== tabId);
      if (btn) {
        if (t === tabId) {
          btn.className = 'px-3 py-2 text-xs font-bold border-b-2 border-blue-600 text-blue-600 transition';
        } else {
          btn.className = 'px-3 py-2 text-xs font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-700 transition';
        }
      }
    });
  },

  async viewStudentDetailModal(studentId) {
    try {
      const data = await apiFetch(`/api/admin/students/${studentId}`);
      const {
        student,
        attempts = [],
        loginLogs = [],
        activityLogs = [],
        dailyStats = [],
        contributionGraph,
      } = data;

      const now = Date.now();
      const lastSeenMs = student.last_seen_at ? new Date(student.last_seen_at).getTime() : 0;
      const isOnline = lastSeenMs > 0 && now - lastSeenMs < 4 * 60 * 1000;
      const totalOnlineMin = Math.round((student.total_online_seconds || 0) / 60);

      const totalAttempts = attempts.length;
      const avgScore = totalAttempts > 0
        ? (attempts.reduce((acc, a) => acc + Number(a.total_score || 0), 0) / totalAttempts).toFixed(1)
        : '0.0';
      const maxScore = totalAttempts > 0
        ? Math.max(...attempts.map((a) => Number(a.total_score || 0))).toFixed(1)
        : '0.0';

      const safePwd = escapeHtml(student.plain_password || '').replace(/'/g, "\\'");

      showModal(`
        <div class="space-y-4 max-w-4xl text-left">
          <!-- Header Profile Học sinh -->
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold flex items-center justify-center text-lg shadow-sm">
                ${(student.full_name || 'H').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-xl font-bold text-slate-900">${escapeHtml(student.full_name)}</h3>
                  <span class="inline-block px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800">
                    Lớp ${escapeHtml(student.class_name || '12A1')}
                  </span>
                  ${
                    isOnline
                      ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Đang Online
                        </span>`
                      : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600">
                          <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Offline
                        </span>`
                  }
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                  <span>Username: <strong class="text-blue-700 font-mono">@${escapeHtml(student.username)}</strong></span>
                  <span>•</span>
                  <span>Mật khẩu: <strong class="text-slate-800 font-mono bg-slate-100 px-2 py-0.5 rounded border">${student.plain_password ? escapeHtml(student.plain_password) : '(Chưa lưu text)'}</strong></span>
                  <button type="button" onclick="window.SpaceXApp.copyPassword('${safePwd}')" class="text-blue-600 hover:underline">📋 Copy MK</button>
                  <span>•</span>
                  <span>Ngày tạo: ${(student.created_at || '').slice(0, 10)}</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <button onclick="window.SpaceXApp.openResetStudentPasswordModal(${student.id}, '${escapeHtml(student.username)}', '${escapeHtml(student.full_name)}')" class="btn btn-secondary text-xs">
                🔑 Cấp lại Mật khẩu
              </button>
            </div>
          </div>

          <!-- 4 Thẻ KPI Tóm tắt -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="text-[11px] font-semibold text-slate-500 uppercase">Thời lượng Online</div>
              <div class="text-lg font-black text-blue-700 mt-0.5">${totalOnlineMin} <span class="text-xs font-normal">phút</span></div>
              <div class="text-[10px] text-slate-400">~ ${(totalOnlineMin / 60).toFixed(1)} giờ tích lũy</div>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="text-[11px] font-semibold text-slate-500 uppercase">Đề đã nộp</div>
              <div class="text-lg font-black text-slate-900 mt-0.5">${totalAttempts} <span class="text-xs font-normal">lượt</span></div>
              <div class="text-[10px] text-slate-400">Bài tập & Đề thi</div>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="text-[11px] font-semibold text-slate-500 uppercase">Điểm TB / Cao nhất</div>
              <div class="text-lg font-black text-emerald-600 mt-0.5">${avgScore} <span class="text-xs font-normal text-slate-400">/ ${maxScore}</span></div>
              <div class="text-[10px] text-slate-400">Thang điểm 10</div>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="text-[11px] font-semibold text-slate-500 uppercase">Chuỗi ngày Streak</div>
              <div class="text-lg font-black text-amber-600 mt-0.5">🔥 ${student.streak_days || 0} <span class="text-xs font-normal text-slate-500">ngày</span></div>
              <div class="text-[10px] text-slate-400">Kỷ lục: ${student.best_streak_days || 0} ngày</div>
            </div>
          </div>

          <!-- 3 Tab Navigation -->
          <div class="border-b border-slate-200 flex items-center gap-2 pt-2">
            <button
              id="btn-tab-sessions"
              onclick="window.SpaceXApp.switchStudentModalTab('tab-sessions')"
              class="px-3 py-2 text-xs font-bold border-b-2 border-blue-600 text-blue-600 transition"
            >
              🕒 Nhật ký Đăng nhập & Đăng xuất (${loginLogs.length} phiên)
            </button>
            <button
              id="btn-tab-attempts"
              onclick="window.SpaceXApp.switchStudentModalTab('tab-attempts')"
              class="px-3 py-2 text-xs font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-700 transition"
            >
              📝 Lịch sử Làm đề & Điểm số (${attempts.length} bài)
            </button>
            <button
              id="btn-tab-audit"
              onclick="window.SpaceXApp.switchStudentModalTab('tab-audit')"
              class="px-3 py-2 text-xs font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-700 transition"
            >
              🕵️ Chi tiết Hành vi & Biểu đồ 14 ngày
            </button>
          </div>

          <!-- PANE 1: NHẬT KÝ ĐĂNG NHẬP / ĐĂNG XUẤT -->
          <div id="pane-tab-sessions" class="space-y-3">
            <div class="max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <th class="p-2.5">Phiên #</th>
                    <th class="p-2.5">Đăng nhập (Login)</th>
                    <th class="p-2.5">Đăng xuất (Logout)</th>
                    <th class="p-2.5">Thời lượng</th>
                    <th class="p-2.5">Thiết bị</th>
                    <th class="p-2.5">Địa chỉ IP</th>
                    <th class="p-2.5">Trạng thái</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${
                    loginLogs.length === 0
                      ? `<tr><td colspan="7" class="p-4 text-center text-slate-400">Chưa có nhật ký phiên đăng nhập nào ghi nhận.</td></tr>`
                      : loginLogs.map((log, idx) => `
                        <tr class="hover:bg-slate-50">
                          <td class="p-2.5 font-bold text-slate-500">#${loginLogs.length - idx}</td>
                          <td class="p-2.5 font-semibold text-slate-800">${log.login_at ? log.login_at.slice(0, 19).replace('T', ' ') : '---'}</td>
                          <td class="p-2.5 text-slate-600">${log.logout_at ? log.logout_at.slice(0, 19).replace('T', ' ') : '<span class="text-emerald-600 font-semibold">Đang duy trì</span>'}</td>
                          <td class="p-2.5 font-bold text-blue-700">${log.duration_seconds ? Math.round(log.duration_seconds / 60) + ' phút' : '---'}</td>
                          <td class="p-2.5"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">${escapeHtml(log.device_type || 'Máy tính')}</span></td>
                          <td class="p-2.5 font-mono text-slate-500 text-[11px]">${escapeHtml(log.ip_address || '---')}</td>
                          <td class="p-2.5">
                            ${
                              !log.logout_at
                                ? `<span class="badge badge-success text-[10px]">Đang mở</span>`
                                : `<span class="badge badge-neutral text-[10px]">Đã thoát</span>`
                            }
                          </td>
                        </tr>
                      `).join('')
                  }
                </tbody>
              </table>
            </div>
          </div>

          <!-- PANE 2: LỊCH SỬ LÀM ĐỀ & ĐIỂM SỐ -->
          <div id="pane-tab-attempts" class="space-y-3 hidden">
            <div class="max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <th class="p-2.5">Đề kiểm tra</th>
                    <th class="p-2.5">Thời gian nộp</th>
                    <th class="p-2.5">Điểm số</th>
                    <th class="p-2.5">Đúng / Sai</th>
                    <th class="p-2.5">Thời gian làm</th>
                    <th class="p-2.5 text-right">Chi tiết bài làm</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${
                    attempts.length === 0
                      ? `<tr><td colspan="6" class="p-4 text-center text-slate-400">Học sinh chưa làm đề thi nào.</td></tr>`
                      : attempts.map((a) => {
                          const sc = Number(a.total_score || 0);
                          const scColor = sc >= 8 ? 'text-emerald-600' : sc >= 5 ? 'text-blue-600' : 'text-amber-600';
                          return `
                        <tr class="hover:bg-slate-50">
                          <td class="p-2.5">
                            <div class="font-bold text-slate-900">${escapeHtml(a.exam_title || 'Bài tập')}</div>
                            <div class="text-[10px] text-slate-400">${escapeHtml(a.chapter_name || '')}</div>
                          </td>
                          <td class="p-2.5 text-slate-600">${(a.submitted_at || a.started_at || '').slice(0, 19).replace('T', ' ')}</td>
                          <td class="p-2.5"><span class="text-sm font-black ${scColor}">${a.total_score}/10</span></td>
                          <td class="p-2.5 text-slate-700">Đúng <strong class="text-emerald-600">${a.correct_count}</strong> / Sai <strong class="text-red-500">${a.wrong_count}</strong></td>
                          <td class="p-2.5 text-slate-500">${a.time_spent_seconds ? Math.round(a.time_spent_seconds / 60) + ' phút' : '---'}</td>
                          <td class="p-2.5 text-right">
                            <button onclick="window.SpaceXApp.closeModal(); window.SpaceXApp.navigate('#/student/review/${a.id}')" class="btn btn-secondary text-[11px] px-2 py-1">
                              Xem bài làm →
                            </button>
                          </td>
                        </tr>
                      `;
                        }).join('')
                  }
                </tbody>
              </table>
            </div>
          </div>

          <!-- PANE 3: AUDIT TRAIL HÀNH VI & BIỂU ĐỒ 14 NGÀY -->
          <div id="pane-tab-audit" class="space-y-4 hidden">
            <!-- Timeline hành vi gần nhất -->
            <div>
              <h5 class="text-xs font-bold text-slate-700 uppercase mb-2">Dòng thời gian hành vi (Audit Trail gần nhất)</h5>
              <div class="max-h-48 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                ${
                  activityLogs.length === 0
                    ? `<p class="text-xs text-slate-400 text-center py-2">Chưa ghi nhận hành vi cụ thể nào.</p>`
                    : activityLogs.map((act) => {
                        let icon = 'ℹ️';
                        let actionLabel = act.action_type;
                        if (act.action_type === 'LOGIN') { icon = '🟢'; actionLabel = 'Đăng nhập hệ thống'; }
                        else if (act.action_type === 'LOGOUT') { icon = '🚪'; actionLabel = 'Đăng xuất khỏi hệ thống'; }
                        else if (act.action_type === 'START_EXAM') { icon = '📖'; actionLabel = 'Bắt đầu làm bài: ' + (act.target_title || ''); }
                        else if (act.action_type === 'SUBMIT_EXAM') { icon = '📝'; actionLabel = 'Nộp bài thi: ' + (act.target_title || ''); }

                        return `
                          <div class="flex items-start justify-between gap-2 text-xs p-2 rounded bg-white border border-slate-100">
                            <div class="flex items-start gap-2">
                              <span>${icon}</span>
                              <div>
                                <span class="font-bold text-slate-800">${escapeHtml(actionLabel)}</span>
                                ${act.details ? `<div class="text-[11px] text-slate-500">${escapeHtml(act.details)}</div>` : ''}
                              </div>
                            </div>
                            <div class="text-[10px] text-slate-400 whitespace-nowrap text-right">
                              ${(act.created_at || '').slice(0, 19).replace('T', ' ')}
                            </div>
                          </div>
                        `;
                      }).join('')
                }
              </div>
            </div>

            <!-- Bảng học tập 14 ngày qua -->
            <div>
              <h5 class="text-xs font-bold text-slate-700 uppercase mb-2">Thống kê học tập 14 ngày gần nhất</h5>
              <div class="max-h-40 overflow-y-auto border border-slate-200 rounded-xl">
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                      <th class="p-2">Ngày</th>
                      <th class="p-2">Thời gian Online</th>
                      <th class="p-2">Đề hoàn thành</th>
                      <th class="p-2">Điểm đạt được</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${
                      dailyStats.length === 0
                        ? `<tr><td colspan="4" class="p-2 text-center text-slate-400">Chưa có dữ liệu thống kê theo ngày.</td></tr>`
                        : dailyStats.map((d) => `
                          <tr class="hover:bg-slate-50">
                            <td class="p-2 font-mono font-semibold text-slate-700">${d.activity_date}</td>
                            <td class="p-2 font-bold text-blue-700">⚡ ${d.online_minutes || 0} phút</td>
                            <td class="p-2 text-slate-700">${d.completed_exams_count || d.submission_count || 0} đề</td>
                            <td class="p-2 font-bold text-emerald-600">${d.total_score_earned || 0} đ</td>
                          </tr>
                        `).join('')
                    }
                  </tbody>
                </table>
              </div>
            </div>

            ${renderGithubContributionGraphHtml(contributionGraph, 'Biểu đồ Nhiệt Hoạt động Học tập (Contribution Graph)')}
          </div>
        </div>
      `);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  openResetStudentPasswordModal(studentId, username, fullName) {
    showModal(`
      <h3 class="text-lg font-bold text-slate-900 mb-2">Cấp lại Mật khẩu Tạm thời cho Học sinh</h3>
      <p class="text-xs text-slate-500 mb-4">
        Học sinh: <strong>${fullName}</strong> (<code>@${username}</code>). Mật khẩu mới sẽ được mã hóa bảo mật (Scrypt/Argon2).
      </p>
      <form onsubmit="window.SpaceXApp.submitResetStudentPassword(event, ${studentId})" class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Mật khẩu tạm thời mới</label>
          <input id="reset-st-pwd" type="text" value="123456" required minlength="6" class="input text-sm font-mono" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs">Hủy</button>
          <button type="submit" class="btn btn-primary text-xs">Lưu mật khẩu mới</button>
        </div>
      </form>
    `);
  },

  async submitResetStudentPassword(e, studentId) {
    e.preventDefault();
    try {
      const newPassword = document.getElementById('reset-st-pwd').value;
      const res = await apiFetch(`/api/admin/students/${studentId}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      showToast(res.message);
      closeModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async toggleStudentLockStatus(studentId, newStatus) {
    try {
      const res = await apiFetch(`/api/admin/students/${studentId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteStudentAccount(studentId, fullName) {
    if (!confirm(`Bạn có chắc chắn muốn xóa tài khoản học sinh "${fullName}" không?`)) return;
    try {
      const res = await apiFetch(`/api/admin/students/${studentId}`, { method: 'DELETE' });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ---------------- KHO MÃ VIP KHÔI PHỤC MẬT KHẨU (ADMIN) ----------------
  async openVipCodesModal() {
    try {
      const data = await apiFetch('/api/admin/vip-codes');
      const codes = data.codes || [];
      const activeCount = codes.filter((c) => c.is_active).length;

      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h3 class="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>🔑</span> Kho Mã VIP Khôi phục Mật khẩu
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">
                Độc quyền dành riêng cho Giáo viên. Cung cấp 1 mã cho học sinh khi các em quên mật khẩu để tự tạo mật khẩu mới.
              </p>
            </div>
            <button
              onclick="window.SpaceXApp.addMoreVipCodes(5)"
              class="btn btn-secondary text-xs font-bold text-amber-700 border-amber-300 hover:bg-amber-50 whitespace-nowrap"
            >
              + Sinh thêm 5 mã VIP
            </button>
          </div>

          <div class="flex items-center justify-between text-xs text-slate-600 bg-amber-50 p-3 rounded-xl border border-amber-200">
            <div>
              Tổng số mã: <strong>${codes.length} mã</strong> • Đang hoạt động: <strong class="text-emerald-700">${activeCount} mã</strong>
            </div>
            <div class="text-[11px] text-amber-900">
              💡 Bấm <strong>Sao chép</strong> để gửi nhanh mã cho học sinh qua Zalo/Facebook/SMS
            </div>
          </div>

          <div class="max-h-[55vh] overflow-y-auto space-y-2 pr-1">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${codes
                .map(
                  (c, idx) => `
                <div class="p-3 rounded-xl border ${
                  c.is_active ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-50 border-slate-200 opacity-60'
                } flex flex-col justify-between gap-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-semibold text-slate-400">#${idx + 1}</span>
                    <span class="font-mono text-sm font-extrabold ${
                      c.is_active
                        ? 'text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded'
                        : 'text-slate-500 line-through'
                    }">
                      ${c.code}
                    </span>
                    <span class="badge ${c.is_active ? 'badge-success' : 'badge-danger'} text-[10px] px-1.5 py-0.5">
                      ${c.is_active ? 'Sẵn sàng' : 'Tạm khóa'}
                    </span>
                  </div>

                  <div class="text-[11px] text-slate-500 flex items-center justify-between">
                    <span>
                      Đã dùng: <strong>${c.use_count || 0} lần</strong>
                      ${c.last_used_username ? `(@${c.last_used_username})` : ''}
                    </span>
                    ${
                      c.last_used_at
                        ? `<span class="text-[10px] text-slate-400">${c.last_used_at.slice(0, 16)}</span>`
                        : ''
                    }
                  </div>

                  <div class="flex items-center justify-end gap-1.5 pt-1.5 border-t border-slate-100">
                    <button
                      onclick="window.SpaceXApp.copyVipCode('${c.code}')"
                      class="btn text-xs py-1 px-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold"
                      title="Sao chép mã VIP để gửi cho học sinh"
                    >
                      📋 Sao chép mã
                    </button>
                    <button
                      onclick="window.SpaceXApp.regenerateVipCode(${c.id})"
                      class="btn text-xs py-1 px-2 bg-slate-100 text-slate-700 hover:bg-slate-200"
                      title="Đổi sang mã mới nếu nghi ngờ mã bị lộ"
                    >
                      🔄 Đổi mã
                    </button>
                    <button
                      onclick="window.SpaceXApp.toggleVipCodeActive(${c.id}, ${!c.is_active})"
                      class="btn text-xs py-1 px-2 ${
                        c.is_active
                          ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }"
                      title="${c.is_active ? 'Tạm khóa mã này' : 'Mở khóa mã này'}"
                    >
                      ${c.is_active ? '🔒 Khóa' : '🔓 Mở'}
                    </button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="flex justify-between items-center pt-2 border-t border-slate-200">
            <span class="text-xs text-slate-400">
              Học sinh truy cập: <strong>#/forgot-password</strong>
            </span>
            <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs font-bold">
              Đóng lại
            </button>
          </div>
        </div>
      `);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async copyVipCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Đã sao chép mã VIP: ${code}`);
    } catch {
      prompt('Mã VIP khôi phục mật khẩu:', code);
    }
  },

  async regenerateVipCode(id) {
    if (!confirm('Bạn có chắc chắn muốn đổi sang mã VIP mới không? Mã cũ sẽ lập tức hết hiệu lực.')) return;
    try {
      const res = await apiFetch(`/api/admin/vip-codes/${id}/regenerate`, { method: 'POST' });
      showToast(res.message);
      this.openVipCodesModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async toggleVipCodeActive(id, newActive) {
    try {
      const res = await apiFetch(`/api/admin/vip-codes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: newActive }),
      });
      showToast(res.message);
      this.openVipCodesModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async addMoreVipCodes(count = 5) {
    try {
      const res = await apiFetch('/api/admin/vip-codes', {
        method: 'POST',
        body: JSON.stringify({ count }),
      });
      showToast(res.message);
      this.openVipCodesModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ---------------- QUẢN LÝ CHƯƠNG & BÀI HỌC ----------------
  openAddChapterModal() {
    const rawSubjects = AppState.curriculum?.rawSubjects || [];
    showModal(`
      <h3 class="text-lg font-bold text-slate-900 mb-4">Thêm Chương học mới</h3>
      <form onsubmit="window.SpaceXApp.submitAddChapter(event)" class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Môn học</label>
          <select id="new-ch-subject" class="input text-sm">
            ${rawSubjects.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Tên Chương</label>
          <input id="new-ch-name" type="text" required placeholder="Ví dụ: Chương 5: Phương trình mặt cầu" class="input text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Mô tả ngắn</label>
          <input id="new-ch-desc" type="text" placeholder="Nội dung trọng tâm của chương" class="input text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Thứ tự hiển thị</label>
          <input id="new-ch-order" type="number" value="5" class="input text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs">Hủy</button>
          <button type="submit" class="btn btn-primary text-xs">Lưu Chương mới</button>
        </div>
      </form>
    `);
  },

  async submitAddChapter(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/chapters', {
        method: 'POST',
        body: JSON.stringify({
          subjectId: document.getElementById('new-ch-subject').value,
          name: document.getElementById('new-ch-name').value,
          description: document.getElementById('new-ch-desc').value,
          orderIndex: document.getElementById('new-ch-order').value,
        }),
      });
      showToast(res.message);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  openAddLessonModal(defaultChapterId = null) {
    const rawChapters = AppState.curriculum?.rawChapters || [];
    showModal(`
      <h3 class="text-lg font-bold text-slate-900 mb-4">Thêm Bài học mới</h3>
      <form onsubmit="window.SpaceXApp.submitAddLesson(event)" class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Thuộc Chương</label>
          <select id="new-les-chapter" class="input text-sm">
            ${rawChapters
              .map(
                (c) =>
                  `<option value="${c.id}" ${defaultChapterId === c.id ? 'selected' : ''}>${c.name}</option>`
              )
              .join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Tên Bài học</label>
          <input id="new-les-name" type="text" required placeholder="Ví dụ: Bài 4: Khảo sát sự biến thiên và vẽ đồ thị hàm số" class="input text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Mô tả bài học</label>
          <input id="new-les-desc" type="text" placeholder="Tóm tắt kiến thức bài học" class="input text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs">Hủy</button>
          <button type="submit" class="btn btn-primary text-xs">Lưu Bài học</button>
        </div>
      </form>
    `);
  },

  async submitAddLesson(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/lessons', {
        method: 'POST',
        body: JSON.stringify({
          chapterId: document.getElementById('new-les-chapter').value,
          name: document.getElementById('new-les-name').value,
          description: document.getElementById('new-les-desc').value,
        }),
      });
      showToast(res.message);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteChapter(chId, name) {
    if (!confirm(`Xóa chương "${name}"?`)) return;
    try {
      const res = await apiFetch(`/api/admin/chapters/${chId}`, { method: 'DELETE' });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteLesson(lId, name) {
    if (!confirm(`Xóa bài học "${name}"?`)) return;
    try {
      const res = await apiFetch(`/api/admin/lessons/${lId}`, { method: 'DELETE' });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ---------------- ĐIỀU HƯỚNG MÔN HỌC & KHỐI LỚP (TOÁN 11 & TOÁN 12) ----------------
  async downloadDatabaseBackup() {
    try {
      const res = await fetch('/api/admin/system/export-db', {
        headers: { Authorization: `Bearer ${AppState.token}` },
      });
      if (!res.ok) throw new Error('Không thể tải file sao lưu cơ sở dữ liệu.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'spacexmath.db';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Đã tải file sao lưu spacexmath.db thành công!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  selectSubjectAndNavigate(subjectId) {
    AppState.currentSubjectId = Number(subjectId);
    navigate(`#/student/chapters?subjectId=${subjectId}`);
  },

  selectSubjectAndNavigateAdmin(subjectId) {
    AppState.currentSubjectId = Number(subjectId);
    navigate(`#/admin/curriculum?subjectId=${subjectId}`);
  },

  // ---------------- CẤU HÌNH GEMINI AI & UPLOAD PDF TỰ ĐỘNG TẠO ĐỀ ----------------
  jumpToUploadForLesson(chapterId, lessonId, subjectId) {
    if (subjectId) AppState.currentSubjectId = Number(subjectId);
    navigate(
      `#/admin/pdf-upload?chapterId=${chapterId}&lessonId=${lessonId}${
        subjectId ? `&subjectId=${subjectId}` : ''
      }`
    );
  },

  onUploadSubjectChange(subjectId) {
    AppState.currentSubjectId = Number(subjectId);
    const chapterSelect = document.getElementById('upload-chapter-id');
    if (!chapterSelect) return;
    const rawChapters = AppState.curriculum?.rawChapters || [];
    const filteredChapters = rawChapters.filter((c) => Number(c.subject_id) === Number(subjectId));
    chapterSelect.innerHTML = filteredChapters
      .map((c) => `<option value="${c.id}">${c.name}</option>`)
      .join('');
    if (filteredChapters.length > 0) {
      this.onUploadChapterChange(filteredChapters[0].id);
    } else {
      const lessonSelect = document.getElementById('upload-lesson-id');
      if (lessonSelect) lessonSelect.innerHTML = '<option value="">-- Chọn Phần / Tiết học --</option>';
    }
  },

  onUploadChapterChange(chapterId) {
    const lessonSelect = document.getElementById('upload-lesson-id');
    if (!lessonSelect) return;
    const rawLessons = AppState.curriculum?.rawLessons || [];
    const filtered = rawLessons.filter((l) => Number(l.chapter_id) === Number(chapterId));
    const groups = [];
    const map = new Map();
    for (const les of filtered) {
      const gName = les.description || 'CÁC PHẦN HỌC';
      if (!map.has(gName)) {
        const gObj = { groupName: gName, items: [] };
        map.set(gName, gObj);
        groups.push(gObj);
      }
      map.get(gName).items.push(les);
    }
    lessonSelect.innerHTML =
      `<option value="">-- Chọn Phần / Tiết học --</option>` +
      groups
        .map(
          (grp) =>
            `<optgroup label="${grp.groupName.replace(/"/g, '&quot;')}">${grp.items
              .map((l) => `<option value="${l.id}">${l.name}</option>`)
              .join('')}</optgroup>`
        )
        .join('');
  },

  onEditExamChapterChange(chapterId) {
    const lessonSelect = document.getElementById('edit-exam-lesson');
    if (!lessonSelect) return;
    const rawLessons = AppState.curriculum?.rawLessons || [];
    const filtered = rawLessons.filter((l) => Number(l.chapter_id) === Number(chapterId));
    const groups = [];
    const map = new Map();
    for (const les of filtered) {
      const gName = les.description || 'CÁC PHẦN HỌC';
      if (!map.has(gName)) {
        const gObj = { groupName: gName, items: [] };
        map.set(gName, gObj);
        groups.push(gObj);
      }
      map.get(gName).items.push(les);
    }
    lessonSelect.innerHTML =
      `<option value="">-- Chọn Phần / Tiết học --</option>` +
      groups
        .map(
          (grp) =>
            `<optgroup label="${grp.groupName.replace(/"/g, '&quot;')}">${grp.items
              .map((l) => `<option value="${l.id}">${l.name}</option>`)
              .join('')}</optgroup>`
        )
        .join('');
  },

  toggleAiConfigPanel() {
    const el = document.getElementById('ai-config-Collapse');
    if (el) el.classList.toggle('hidden');
  },

  async saveAiConfig() {
    const keyInput = document.getElementById('cfg-gemini-key')?.value || '';
    const modelInput = document.getElementById('cfg-gemini-model')?.value || 'gemini-2.5-pro';
    try {
      const res = await apiFetch('/api/admin/ai/config', {
        method: 'PUT',
        body: JSON.stringify({
          geminiApiKey: keyInput ? keyInput : '__KEEP__',
          geminiModel: modelInput,
        }),
      });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  handlePdfFileSelected(inputEl) {
    const file = inputEl.files?.[0];
    if (!file) return;
    AppState.selectedPdfExtractedText = '';
    const reader = new FileReader();
    reader.onload = async () => {
      AppState.selectedPdfBase64 = reader.result;
      AppState.selectedPdfName = file.name;
      const lbl = document.getElementById('selected-pdf-label');
      if (lbl) {
        lbl.innerHTML = `<span class="text-emerald-700">✓ Đã chọn file: ${file.name} (${Math.max(
          1,
          Math.round(file.size / 1024)
        )} KB)</span>`;
      }
      const titleInput = document.getElementById('upload-exam-title');
      if (titleInput && !titleInput.value) {
        titleInput.value = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      }

      // Hỗ trợ trích xuất lớp văn bản phía trình duyệt bằng Mozilla PDF.js (nếu có)
      if (window.pdfjsLib) {
        try {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          const arrayBuffer = await file.arrayBuffer();
          const pdfDoc = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          const pageTexts = [];
          for (let p = 1; p <= pdfDoc.numPages; p++) {
            const page = await pdfDoc.getPage(p);
            const textContent = await page.getTextContent();
            const strings = textContent.items.map((item) => item.str || '');
            pageTexts.push(`--- PAGE ${p} ---\n` + strings.join(' '));
          }
          AppState.selectedPdfExtractedText = pageTexts.join('\n\n').trim();
        } catch {
          // Bỏ qua nếu PDF không có lớp text hoặc offline
        }
      }
    };
    reader.readAsDataURL(file);
  },

  async reparseExamFromPdf(examId) {
    try {
      showToast('⏳ Đang phân tích lại file PDF gốc và trích xuất câu hỏi + hình vẽ + bảng đáp án...');
      const res = await apiFetch(`/api/admin/exams/${examId}/reparse`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      showToast(res.message || `Đã trích xuất thành công ${res.exam?.questions?.length || 0} câu hỏi!`);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async loadSamplePdfIntoUploader(pdfId, fileName) {
    try {
      showToast(`Đang nạp file PDF mẫu "${fileName}"...`);
      const res = await fetch(`/api/storage/pdfs/${pdfId}/download`);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        AppState.selectedPdfBase64 = reader.result;
        AppState.selectedPdfName = fileName;
        const lbl = document.getElementById('selected-pdf-label');
        if (lbl) {
          lbl.innerHTML = `<span class="text-emerald-700">✓ Đã nạp file PDF mẫu: ${fileName} (${Math.max(
            1,
            Math.round(blob.size / 1024)
          )} KB) — Nhấn nút Bắt đầu Phân tích bên dưới!</span>`;
        }
        const titleInput = document.getElementById('upload-exam-title');
        if (titleInput) {
          titleInput.value = fileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
        }
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async executePdfUploadAndAiParse() {
    if (!AppState.selectedPdfBase64) {
      showToast('Vui lòng chọn một file PDF từ máy tính (hoặc nhấn chọn file PDF mẫu) trước khi phân tích!', 'error');
      return;
    }

    const btn = document.getElementById('btn-start-ai-parse');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Đang gửi PDF tới Gemini AI Engine & Trích xuất câu hỏi...';
    }

    // Hiệu ứng cập nhật tiến trình 10 bước trực quan
    const highlightStep = (stepNum) => {
      for (let i = 1; i <= 10; i++) {
        const el = document.getElementById(`ai-step-item-${i}`);
        if (!el) continue;
        if (i < stepNum) {
          el.className =
            'p-2.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold flex items-center gap-2.5';
        } else if (i === stepNum) {
          el.className =
            'p-2.5 rounded-lg border-2 border-blue-600 bg-blue-50 text-blue-950 font-bold flex items-center gap-2.5 shadow-sm';
        }
      }
    };

    try {
      highlightStep(1);
      await new Promise((r) => setTimeout(r, 250));
      highlightStep(3);
      await new Promise((r) => setTimeout(r, 250));
      highlightStep(6);

      const curSubj = Number(document.getElementById('upload-subject-id')?.value || 1);
      const payload = {
        pdfBase64: AppState.selectedPdfBase64,
        fileName: AppState.selectedPdfName || (curSubj === 2 ? 'De_Thi_Toan_11.pdf' : 'De_Thi_Toan_12.pdf'),
        clientExtractedText: AppState.selectedPdfExtractedText || '',
        title: document.getElementById('upload-exam-title')?.value || '',
        subjectId: curSubj,
        examType: document.getElementById('upload-exam-type')?.value || 'EXAM',
        chapterId: document.getElementById('upload-chapter-id')?.value || null,
        lessonId: document.getElementById('upload-lesson-id')?.value || null,
        defaultDurationMinutes: document.getElementById('upload-duration')?.value || 45,
        allowUnlimitedTime: document.getElementById('upload-unlimited')?.checked ?? true,
        allowReview: document.getElementById('upload-allow-review')?.checked ?? true,
      };

      const res = await apiFetch('/api/admin/pdfs/upload-and-parse', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      highlightStep(10);
      AppState.selectedPdfBase64 = null;
      AppState.selectedPdfName = '';

      showToast(
        `Chuyển đổi thành công ${res.exam.questions.length} câu hỏi! Đang mở Bản xem trước (AI Review Studio)...`
      );
      navigate(`#/admin/exam-detail/${res.exam.id}`);
    } catch (err) {
      showToast(err.message, 'error');
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🚀 Bắt đầu Phân tích PDF & Tự động Tạo Đề thi bằng AI';
      }
    }
  },

  switchUploadMode(mode) {
    const tabApi = document.getElementById('upload-mode-tab-api');
    const tabWeb = document.getElementById('upload-mode-tab-web');
    const webPanel = document.getElementById('gemini-web-guide-panel');
    const btnApi = document.getElementById('btn-start-ai-parse');
    const btnWeb = document.getElementById('btn-start-import-json');

    if (mode === 'web') {
      if (tabApi) tabApi.className = 'px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition';
      if (tabWeb) tabWeb.className = 'px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white transition shadow-sm';
      webPanel?.classList.remove('hidden');
      btnApi?.classList.add('hidden');
      btnWeb?.classList.remove('hidden');
    } else {
      if (tabApi) tabApi.className = 'px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white transition shadow-sm';
      if (tabWeb) tabWeb.className = 'px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition';
      webPanel?.classList.add('hidden');
      btnApi?.classList.remove('hidden');
      btnWeb?.classList.add('hidden');
    }
  },

  copyGeminiPrompt() {
    const promptText = `Bạn là một chuyên gia số hóa đề thi Toán THPT của Bộ Giáo dục & Đào tạo.
Hãy đọc kỹ file PDF đề thi đính kèm và trích xuất TOÀN BỘ câu hỏi ra định dạng JSON chuẩn theo đúng cấu trúc sau (chỉ trả về khối mã JSON duy nhất, không thêm bất kỳ lời chào hay giải thích nào khác):

\`\`\`json
{
  "exam_title": "Tên đề thi (lấy theo tiêu đề trong PDF)",
  "questions": [
    {
      "question_number": 1,
      "question_type": "multiple_choice",
      "content": "Nội dung câu hỏi, toàn bộ công thức toán viết dạng LaTeX kẹp giữa $...$ hoặc $$...$$",
      "images": [
        {
          "page": 1,
          "bbox": [150, 600, 350, 950],
          "caption": "Mô tả hình vẽ hoặc đồ thị"
        }
      ],
      "svg_diagram": "<svg viewBox=\\"0 0 300 200\\">...</svg>",
      "options": {
        "A": "Phương án A",
        "B": "Phương án B",
        "C": "Phương án C",
        "D": "Phương án D"
      },
      "correct_answer": "A",
      "explanation": "Lời giải chi tiết nếu có"
    },
    {
      "question_number": 2,
      "question_type": "true_false",
      "content": "Nội dung câu hỏi Đúng/Sai...",
      "statements": {
        "a": { "content": "Mệnh đề a", "correct": true },
        "b": { "content": "Mệnh đề b", "correct": false },
        "c": { "content": "Mệnh đề c", "correct": true },
        "d": { "content": "Mệnh đề d", "correct": false }
      },
      "explanation": "Lời giải chi tiết..."
    },
    {
      "question_number": 3,
      "question_type": "short_answer",
      "content": "Nội dung câu hỏi trả lời ngắn...",
      "correct_answer": "2.5",
      "explanation": "Lời giải chi tiết..."
    }
  ]
}
\`\`\`

Quy tắc bắt buộc:
1. Đối chiếu Bảng đáp án ở các trang cuối file PDF để điền chính xác "correct_answer" hoặc "correct: true/false" cho từng câu.
2. Công thức toán học bắt buộc viết dạng LaTeX ($...$).
3. Với câu hỏi CÓ HÌNH VẼ, ĐỒ THỊ, BẢNG BIẾN THIÊN:
   - Bắt buộc ghi nhận vào mảng "images" với số trang "page" (bắt đầu từ 1) và tọa độ hộp cắt "bbox": [ymin, xmin, ymax, xmax] (thang điểm 0..1000 bao quanh hình vẽ đó).
   - Nếu có thể, tạo thêm mã vector "svg_diagram" (ví dụ đồ thị, bảng biến thiên, hình không gian) để hiển thị trực tiếp.
4. Không bỏ sót bất kỳ câu hỏi nào trong đề.`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(promptText).then(() => {
        showToast('Đã sao chép Câu lệnh Prompt chuẩn vào bộ nhớ đệm! Thầy chỉ cần mở Gemini Web và dán vào.', 'success');
      }).catch(() => {
        showToast('Vui lòng sao chép câu lệnh thủ công từ hướng dẫn.', 'error');
      });
    } else {
      showToast('Đã sẵn sàng câu lệnh Prompt!', 'success');
    }
  },

  async executeImportGeminiJson() {
    const jsonContent = document.getElementById('gemini-web-json-input')?.value?.trim();
    if (!jsonContent) {
      showToast('Vui lòng dán đoạn mã JSON từ Gemini Web vào ô nhập liệu!', 'error');
      return;
    }

    const btn = document.getElementById('btn-start-import-json');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Đang phân tích JSON & Tự động cắt hình vẽ từ PDF...';
    }

    try {
      let parsed;
      try {
        let cleaned = jsonContent.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        parsed = JSON.parse(cleaned);
      } catch (parseErr) {
        throw new Error('Nội dung JSON không đúng định dạng: ' + parseErr.message);
      }

      // Tự động cắt hình ảnh từ PDF bằng tọa độ bbox (nếu có PDF và bbox)
      const croppedFigures = [];
      if (window.pdfjsLib && AppState.selectedPdfBase64) {
        try {
          const rawBase64 = AppState.selectedPdfBase64.replace(/^data:application\/pdf;base64,/, '');
          const binaryString = atob(rawBase64);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          const pdfDoc = await window.pdfjsLib.getDocument({ data: bytes.buffer }).promise;
          const questionsList = Array.isArray(parsed.questions) ? parsed.questions : [];

          for (const q of questionsList) {
            // Khi Gemini đã tạo hình vẽ vector SVG đẹp rồi, KHÔNG CẦN chụp/cắt màn hình ảnh gốc nữa
            if (q.svg_diagram && String(q.svg_diagram).trim().length > 30) {
              continue;
            }
            const imgInfo = q.images?.[0];
            if (imgInfo && Array.isArray(imgInfo.bbox) && imgInfo.bbox.length === 4) {
              const pageNum = Math.min(Math.max(1, Number(imgInfo.page || 1)), pdfDoc.numPages);
              const page = await pdfDoc.getPage(pageNum);
              const viewport = page.getViewport({ scale: 2.0 });
              const canvas = document.createElement('canvas');
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              const ctx = canvas.getContext('2d');
              await page.render({ canvasContext: ctx, viewport }).promise;

              const [ymin, xmin, ymax, xmax] = imgInfo.bbox;
              const cropX = Math.max(0, (xmin / 1000) * canvas.width);
              const cropY = Math.max(0, (ymin / 1000) * canvas.height);
              const cropW = Math.min(canvas.width - cropX, ((xmax - xmin) / 1000) * canvas.width);
              const cropH = Math.min(canvas.height - cropY, ((ymax - ymin) / 1000) * canvas.height);

              if (cropW > 10 && cropH > 10) {
                const subCanvas = document.createElement('canvas');
                subCanvas.width = cropW;
                subCanvas.height = cropH;
                const subCtx = subCanvas.getContext('2d');
                subCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
                croppedFigures.push({
                  questionNumber: q.question_number,
                  page: pageNum,
                  dataUrl: subCanvas.toDataURL('image/jpeg', 0.92),
                  caption: imgInfo.caption || `Hình vẽ Câu ${q.question_number}`
                });
              }
            }
          }
        } catch (cropErr) {
          console.warn('[Auto Crop Warning]:', cropErr);
        }
      }

      const payload = {
        jsonContent,
        croppedFigures,
        pdfBase64: AppState.selectedPdfBase64 || null,
        fileName: AppState.selectedPdfName || 'De_Thi_Toan.pdf',
        title: document.getElementById('upload-exam-title')?.value || '',
        subjectId: document.getElementById('upload-subject-id')?.value || 1,
        examType: document.getElementById('upload-exam-type')?.value || 'EXAM',
        chapterId: document.getElementById('upload-chapter-id')?.value || null,
        lessonId: document.getElementById('upload-lesson-id')?.value || null,
        defaultDurationMinutes: document.getElementById('upload-duration')?.value || 45,
        allowUnlimitedTime: document.getElementById('upload-unlimited')?.checked ?? true,
        allowReview: document.getElementById('upload-allow-review')?.checked ?? true,
      };

      const res = await apiFetch('/api/admin/exams/import-json', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      AppState.selectedPdfBase64 = null;
      AppState.selectedPdfName = '';

      showToast(res.message || 'Tạo đề thi từ Gemini Web thành công!', 'success');
      navigate(`#/admin/exam-detail/${res.exam.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '✨ Tạo Đề Thi Ngay Từ Dữ Liệu Gemini Web (0đ API)';
      }
    }
  },

  // ---------------- QUẢN LÝ FILE PDF GỐC ----------------
  openLinkPdfExamsModal(pdfId) {
    const exams = AppState.allExamsCache || [];
    showModal(`
      <h3 class="text-lg font-bold text-slate-900 mb-2">Gắn Tài liệu PDF gốc với các Bộ bài tập / Đề thi</h3>
      <p class="text-xs text-slate-500 mb-4">
        Bạn có thể gắn một file PDF gốc với nhiều bộ bài tập hoặc đề kiểm tra khác nhau.
      </p>
      <div class="space-y-2 max-h-60 overflow-y-auto border border-slate-200 rounded-xl p-3">
        ${exams
          .map(
            (ex) => `
          <label class="flex items-center gap-2.5 p-2 rounded hover:bg-slate-50 text-sm cursor-pointer">
            <input type="checkbox" name="link_pdf_exam_cb" value="${ex.id}" ${
              ex.pdf_document_id === pdfId ? 'checked' : ''
            } />
            <span class="font-medium text-slate-800">${ex.title}</span>
          </label>
        `
          )
          .join('')}
      </div>
      <div class="flex justify-end gap-2 pt-4">
        <button onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs">Hủy</button>
        <button onclick="window.SpaceXApp.saveLinkPdfExams(${pdfId})" class="btn btn-primary text-xs">
          💾 Lưu liên kết PDF
        </button>
      </div>
    `);
  },

  async saveLinkPdfExams(pdfId) {
    const checked = Array.from(document.querySelectorAll('input[name="link_pdf_exam_cb"]:checked')).map((el) =>
      Number(el.value)
    );
    try {
      const res = await apiFetch(`/api/admin/pdfs/${pdfId}`, {
        method: 'PUT',
        body: JSON.stringify({ linkedExamIds: checked }),
      });
      showToast(res.message);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  triggerReplacePdf(pdfId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf,.pdf';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await apiFetch(`/api/admin/pdfs/${pdfId}`, {
            method: 'PUT',
            body: JSON.stringify({
              fileName: file.name,
              newPdfBase64: reader.result,
            }),
          });
          showToast(res.message);
          handleRouteChange();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  },

  async deletePdfDocument(pdfId, title) {
    if (!confirm(`Xóa file PDF gốc "${title}"?`)) return;
    try {
      const res = await apiFetch(`/api/admin/pdfs/${pdfId}`, { method: 'DELETE' });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  // ---------------- QUẢN LÝ ĐỀ THI & CÂU HỎI ----------------
  async saveExamMetadata(examId) {
    try {
      const res = await apiFetch(`/api/admin/exams/${examId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: document.getElementById('edit-exam-title').value,
          chapterId: document.getElementById('edit-exam-chapter').value,
          lessonId: document.getElementById('edit-exam-lesson').value || null,
          examType: document.getElementById('edit-exam-type').value,
          defaultDurationMinutes: document.getElementById('edit-exam-duration').value,
          allowUnlimitedTime: document.getElementById('edit-exam-unlimited').checked,
          allowReview: document.getElementById('edit-exam-review').checked,
        }),
      });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async publishExamStatus(examId, newStatus) {
    try {
      const res = await apiFetch(`/api/admin/exams/${examId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async submitQuickReloginAndSubmit(event, isAutoSubmitted = false) {
    event.preventDefault();
    const username = document.getElementById('quick-relogin-username')?.value?.trim();
    const password = document.getElementById('quick-relogin-password')?.value || '';
    const errEl = document.getElementById('quick-relogin-error');
    const btn = document.getElementById('btn-quick-relogin-submit');
    if (errEl) errEl.classList.add('hidden');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Đang đăng nhập & nộp bài...';
    }
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      AppState.token = data.token;
      AppState.user = data.user;
      localStorage.setItem('spacex_math_token', data.token);
      localStorage.setItem('spacex_math_user', JSON.stringify(data.user));
      localStorage.setItem('spacex_last_username', data.user?.username || username);
      await executeSubmitExam(isAutoSubmitted);
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message || 'Sai tên đăng nhập hoặc mật khẩu.';
        errEl.classList.remove('hidden');
      }
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🔐 Đăng nhập lại & Nộp bài ngay';
      }
    }
  },

  async restoreDefaultCurriculum() {
    if (!confirm('Khôi phục toàn bộ các mục bài học / đề ôn tập đã bị xóa nhầm và tự động gắn lại các đề thi bị mất liên kết?')) {
      return;
    }
    try {
      const res = await apiFetch('/api/admin/curriculum/restore-default', { method: 'POST' });
      showToast(res.message, 'success');
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async openBackupCenterModal() {
    showModal(`<div class="py-8 text-center text-sm text-slate-500">⏳ Đang kiểm tra trạng thái Bảo vệ & Sao lưu CSDL...</div>`);
    try {
      const st = await apiFetch('/api/admin/system/backup-status');
      const sizeMb = ((st.dbSize || 0) / (1024 * 1024)).toFixed(2);
      const snapshots = st.snapshots || [];

      showModal(`
        <div class="space-y-5">
          <div>
            <h3 class="text-xl font-bold text-slate-900">🛡️ Trung tâm Bảo vệ, Sao lưu & Khôi phục CSDL</h3>
            <p class="text-xs text-slate-500 mt-1">
              Bảo vệ toàn vẹn 100% Đề thi, Câu hỏi, Hình vẽ & Điểm học sinh với 3 lớp sao lưu tự động.
            </p>
          </div>

          <!-- Thống kê hiện tại -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="p-3 rounded-xl bg-blue-50 border border-blue-200 text-center">
              <div class="text-lg font-extrabold text-blue-800">${st.stats?.exams || 0}</div>
              <div class="text-[11px] font-semibold text-blue-700">Đề đang hoạt động</div>
            </div>
            <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <div class="text-lg font-extrabold text-emerald-800">${st.stats?.questions || 0}</div>
              <div class="text-[11px] font-semibold text-emerald-700">Tổng số câu hỏi</div>
            </div>
            <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-center">
              <div class="text-lg font-extrabold text-indigo-800">${st.stats?.students || 0}</div>
              <div class="text-[11px] font-semibold text-indigo-700">Tài khoản Học sinh</div>
            </div>
            <div class="p-3 rounded-xl bg-slate-100 border border-slate-200 text-center">
              <div class="text-lg font-extrabold text-slate-800">${sizeMb} MB</div>
              <div class="text-[11px] font-semibold text-slate-600">Dung lượng SQLite</div>
            </div>
          </div>

          <!-- Thao tác nhanh: Tải về / Khôi phục từ file .db / Chụp Snapshot -->
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div class="text-xs font-bold text-slate-800 uppercase">1. Sao lưu & Khôi phục Trực tiếp</div>
            <div class="flex flex-wrap items-center gap-2">
              <button onclick="window.SpaceXApp.downloadDatabaseBackup()" class="btn btn-primary text-xs">
                💾 Tải file sao lưu (.db) về máy
              </button>
              <button onclick="window.SpaceXApp.createManualSnapshot()" class="btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
                📸 Chụp Snapshot ngay lúc này
              </button>
              <label class="btn btn-secondary text-xs cursor-pointer">
                📂 Nạp file .db khôi phục CSDL
                <input type="file" accept=".db,.gz,.sqlite" class="hidden" onchange="window.SpaceXApp.uploadAndRestoreDb(this)" />
              </label>
            </div>
          </div>

          <!-- Tự động đồng bộ Đám mây (GitHub Backup Branch - Miễn phí 100%) -->
          <form onsubmit="window.SpaceXApp.saveCloudBackupSettings(event)" class="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-bold text-emerald-900 uppercase">2. ☁️ Tự động Đồng bộ Đám mây Vĩnh viễn (Miễn phí 100%)</div>
              <span class="badge ${st.cloud?.configured && st.cloud?.tokenSource === 'env' ? 'badge-success' : 'badge-warning'}">
                ${
                  st.cloud?.configured && st.cloud?.tokenSource === 'env'
                    ? '✓ Đang bật bền vững (Render Env • AES-256)'
                    : st.cloud?.configured
                    ? '⚠️ Đang lưu Token trong SQLite (sẽ mất khi Render reset!)'
                    : '⚠️ Chưa gắn GitHub Token'
                }
              </span>
            </div>
            <p class="text-xs text-emerald-800">
              Khi bật tính năng này, mọi đề thi mới thầy up & điểm bài làm học sinh sẽ <strong>tự động nén, mã hóa AES-256-GCM và đẩy lên nhánh riêng <code>${st.cloud?.branch || 'db-backup'}</code> trên GitHub (không giới hạn 1 MB)</strong>, và tự động khôi phục lại mỗi khi máy chủ Render khởi động lại!
            </p>
            ${
              !st.isPersistentDisk && (!st.cloud?.configured || st.cloud?.tokenSource !== 'env')
                ? `<div class="p-3 rounded-lg bg-red-50 border border-red-300 text-xs text-red-900 space-y-1">
                     <div class="font-bold">🚨 BẮT BUỘC làm 1 lần để Render Free KHÔNG BAO GIỜ mất đề nữa:</div>
                     <div>1. Vào GitHub → <strong>Settings → Developer settings → Personal access tokens → Fine-grained tokens</strong> → tạo token có quyền <strong>Contents: Read and write</strong> cho kho <code>${st.cloud?.repo || 'mytrick169-dot/toanSpaceX'}</code>.</div>
                     <div>2. Vào <strong>Render Dashboard → dịch vụ toanspacex → Environment</strong> → bấm <strong>Add Environment Variable</strong>: Key = <code>DB_BACKUP_GITHUB_TOKEN</code>, Value = dán token vừa tạo → <strong>Save Changes</strong>.</div>
                     <div class="text-[11px] text-red-700"><em>(Không nên chỉ dán vào ô bên dưới vì ổ đĩa Render Free sẽ xóa sạch SQLite kể cả token mỗi khi tự khởi động lại!)</em></div>
                   </div>`
                : ''
            }
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div class="sm:col-span-2">
                <label class="block text-[11px] font-bold text-slate-700 mb-1">GitHub Personal Access Token (Quyền Contents: Read & Write)</label>
                <input id="cloud-backup-token" type="password" placeholder="${st.cloud?.configured ? `Đã lưu (${st.cloud.maskedToken}) - Để trống nếu giữ nguyên` : 'Dán ghp_... hoặc github_pat_...'}" class="input text-xs font-mono" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Kho GitHub (owner/repo)</label>
                <input id="cloud-backup-repo" type="text" value="${st.cloud?.repo || 'mytrick169-dot/toanSpaceX'}" class="input text-xs font-mono" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Nhánh lưu Backup riêng</label>
                <input id="cloud-backup-branch" type="text" value="${st.cloud?.branch || 'db-backup'}" class="input text-xs font-mono" />
              </div>
            </div>
            ${
              st.cloud?.lastSyncAt
                ? `<div class="text-[11px] text-emerald-700">✓ Đồng bộ Đám mây thành công gần nhất: <strong>${new Date(st.cloud.lastSyncAt).toLocaleString('vi-VN')}</strong></div>`
                : ''
            }
            ${
              st.cloud?.lastError
                ? `<div class="text-[11px] text-red-600">⚠️ Lỗi đồng bộ gần nhất: ${st.cloud.lastError}</div>`
                : ''
            }
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <button type="submit" class="btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                💾 Lưu cấu hình & Đồng bộ ngay
              </button>
              ${
                st.cloud?.configured
                  ? `<button type="button" onclick="window.SpaceXApp.triggerCloudSyncNow()" class="btn btn-secondary text-xs">☁️ Đồng bộ lên Cloud ngay</button>
                     <button type="button" onclick="window.SpaceXApp.triggerCloudRestoreNow()" class="btn bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs">⬇️ Khôi phục từ Cloud</button>`
                  : ''
              }
            </div>
          </form>

          <!-- Danh sách bản chụp tự động trên Server -->
          <div class="space-y-2">
            <div class="text-xs font-bold text-slate-800 uppercase">3. Các bản Snapshot tự động trên máy chủ (${snapshots.length} bản)</div>
            <div class="max-h-48 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
              ${
                snapshots.length === 0
                  ? `<div class="p-3 text-xs text-slate-400 text-center">Chưa có bản snapshot nào.</div>`
                  : snapshots
                      .map(
                        (s) => `
                    <div class="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <div class="truncate">
                        <div class="font-mono font-semibold text-slate-800 truncate">${s.fileName}</div>
                        <div class="text-[11px] text-slate-500">${(s.size / 1024 / 1024).toFixed(2)} MB • ${new Date(s.createdAt).toLocaleString('vi-VN')}</div>
                      </div>
                      <button onclick="window.SpaceXApp.restoreSnapshotFile('${s.fileName}')" class="btn btn-secondary text-[11px] py-1 px-2.5 shrink-0">
                        ♻️ Khôi phục
                      </button>
                    </div>
                  `
                      )
                      .join('')
              }
            </div>
          </div>
        </div>
      `);
    } catch (err) {
      closeModal();
      showToast(err.message, 'error');
    }
  },

  async createManualSnapshot() {
    try {
      const res = await apiFetch('/api/admin/system/snapshot', { method: 'POST' });
      showToast(res.message, 'success');
      this.openBackupCenterModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async restoreSnapshotFile(fileName) {
    if (!confirm(`Khôi phục toàn bộ cơ sở dữ liệu về mốc "${fileName}"? (Hệ thống vẫn sẽ tự chụp 1 bản bảo vệ trước khi khôi phục.)`)) {
      return;
    }
    try {
      const res = await apiFetch('/api/admin/system/restore-snapshot', {
        method: 'POST',
        body: JSON.stringify({ fileName }),
      });
      showToast(res.message, 'success');
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async uploadAndRestoreDb(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    if (!confirm(`Xác nhận nạp file "${file.name}" để khôi phục toàn bộ cơ sở dữ liệu? Hệ thống sẽ kiểm tra toàn vẹn file trước khi áp dụng.`)) {
      inputEl.value = '';
      return;
    }
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await apiFetch('/api/admin/system/restore-db', {
            method: 'POST',
            body: JSON.stringify({ dbBase64: reader.result }),
          });
          showToast(res.message, 'success');
          closeModal();
          handleRouteChange();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async saveCloudBackupSettings(event) {
    event.preventDefault();
    try {
      const token = document.getElementById('cloud-backup-token')?.value?.trim();
      const repo = document.getElementById('cloud-backup-repo')?.value?.trim();
      const branch = document.getElementById('cloud-backup-branch')?.value?.trim();
      const res = await apiFetch('/api/admin/system/cloud-backup-config', {
        method: 'PUT',
        body: JSON.stringify({ token, repo, branch }),
      });
      showToast(res.message, res.syncResult?.error ? 'warning' : 'success');
      this.openBackupCenterModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async triggerCloudSyncNow() {
    try {
      const res = await apiFetch('/api/admin/system/cloud-sync-now', {
        method: 'POST',
        body: JSON.stringify({ force: false }),
      });
      showToast(res.message, 'success');
      this._cachedBackupStatus = res.status || null;
      this.refreshAdminBackupBanner(true);
      this.openBackupCenterModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async triggerCloudRestoreNow() {
    if (!confirm('Tải bản sao lưu mới nhất từ GitHub Cloud (db-backup) về khôi phục đè lên máy chủ hiện tại? (Hệ thống sẽ chụp 1 bản bảo vệ trước khi ghi đè.)')) {
      return;
    }
    try {
      const res = await apiFetch('/api/admin/system/cloud-restore-now', {
        method: 'POST',
        body: JSON.stringify({ force: true }),
      });
      showToast(res.message, 'success');
      this._cachedBackupStatus = res.status || null;
      this.refreshAdminBackupBanner(true);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async refreshAdminBackupBanner(forceFetch = false) {
    try {
      const bannerEl = document.getElementById('admin-backup-guard-banner');
      const btnEl = document.getElementById('header-backup-btn');
      if (!bannerEl && !btnEl) return;

      const now = Date.now();
      if (forceFetch || !this._cachedBackupStatus || now - (this._cachedBackupAt || 0) > 60000) {
        this._cachedBackupStatus = await apiFetch('/api/admin/system/backup-status');
        this._cachedBackupAt = now;
      }
      const st = this._cachedBackupStatus;
      const isSafe = Boolean(st?.isPersistentDisk || (st?.cloud?.configured && st?.cloud?.tokenSource === 'env'));

      if (btnEl) {
        if (isSafe) {
          btnEl.className = 'btn bg-emerald-50 hover:bg-white text-emerald-900 border border-emerald-200 text-xs font-bold';
          btnEl.textContent = '☁️ Sao lưu: ĐÃ BẬT';
        } else {
          btnEl.className = 'btn bg-amber-300 hover:bg-amber-200 text-[#4a0d12] border-2 border-white text-xs font-black animate-pulse shadow-md';
          btnEl.textContent = '⚠️ Chưa bật Sao lưu!';
        }
      }

      if (bannerEl) {
        if (!isSafe) {
          bannerEl.innerHTML = `
            <div class="mb-5 p-3.5 rounded-xl bg-red-50 border-2 border-red-300 flex flex-wrap items-center justify-between gap-3">
              <div class="text-xs sm:text-sm text-red-900">
                🚨 <strong>CẢNH BÁO CHỐNG MẤT DỮ LIỆU:</strong> Máy chủ đang chạy trên ổ đĩa tạm (chưa gắn <code>DB_BACKUP_GITHUB_TOKEN</code> trong Render Environment). Mọi đề thi mới up hoặc điểm học sinh <strong>sẽ mất khi Render tự khởi động lại</strong> nếu thầy chưa bật Sao lưu Đám mây hoặc tải file <code>.db</code>!
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button onclick="window.SpaceXApp.openBackupCenterModal()" class="btn bg-red-600 hover:bg-red-700 text-white text-xs font-bold">
                  🛡️ Bật sao lưu ngay
                </button>
                <button onclick="window.SpaceXApp.downloadDatabaseBackup()" class="btn bg-white hover:bg-red-100 text-red-800 border border-red-300 text-xs font-semibold">
                  💾 Tải .db dự phòng
                </button>
              </div>
            </div>
          `;
        } else if (st?.cloud?.status === 'ERROR' && st?.cloud?.lastError) {
          bannerEl.innerHTML = `
            <div class="mb-5 p-3 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <div>⚠️ <strong>Lưu ý đồng bộ Cloud:</strong> Lần đồng bộ gần nhất báo lỗi: <code>${st.cloud.lastError}</code></div>
              <button onclick="window.SpaceXApp.openBackupCenterModal()" class="btn bg-amber-600 hover:bg-amber-700 text-white text-xs">Kiểm tra →</button>
            </div>
          `;
        } else {
          bannerEl.innerHTML = '';
        }
      }
    } catch {
      // ignore banner fetch errors
    }
  },

  async restoreExam(examId) {
    try {
      const res = await apiFetch(`/api/admin/exams/${examId}/restore`, { method: 'POST' });
      showToast(res.message, 'success');
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteExamPermanent(examId, title) {
    if (!confirm(`CẢNH BÁO: Xóa VĨNH VIỄN đề "${title}" khỏi Thùng rác? Thao tác này sẽ xóa sạch câu hỏi & điểm thi của đề này!`)) {
      return;
    }
    try {
      const res = await apiFetch(`/api/admin/exams/${examId}?permanent=true`, { method: 'DELETE' });
      showToast(res.message, 'warning');
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteExam(examId, title) {
    if (!confirm(`Đưa đề thi "${title}" vào Thùng rác? (Thầy vẫn có thể khôi phục lại bất cứ lúc nào.)`)) return;
    try {
      const res = await apiFetch(`/api/admin/exams/${examId}`, { method: 'DELETE' });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async moveQuestionOrder(examId, currentIdx, direction) {
    const questions = AppState.currentAdminExamDetail?.questions || [];
    const targetIdx = currentIdx + direction;
    if (targetIdx < 0 || targetIdx >= questions.length) return;
    const ids = questions.map((q) => q.id);
    const temp = ids[currentIdx];
    ids[currentIdx] = ids[targetIdx];
    ids[targetIdx] = temp;

    try {
      await apiFetch(`/api/admin/exams/${examId}/reorder`, {
        method: 'PUT',
        body: JSON.stringify({ questionIds: ids }),
      });
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  openEditQuestionModal(questionId) {
    const questions = AppState.currentAdminExamDetail?.questions || [];
    const q = questions.find((item) => item.id === Number(questionId));
    if (!q) return;

    const isMC = q.questionType === 'MULTIPLE_CHOICE';
    const isTF = q.questionType === 'TRUE_FALSE';
    const isSA = q.questionType === 'SHORT_ANSWER';

    showModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-bold text-slate-900">
            Chỉnh sửa & Xác nhận Câu ${q.questionNumber} (${q.questionType})
          </h3>
          ${
            q.needsReview
              ? `<span class="badge badge-danger">Đang chờ duyệt (NEEDS_REVIEW)</span>`
              : `<span class="badge badge-success">Đã xác nhận (verified)</span>`
          }
        </div>

        <form onsubmit="window.SpaceXApp.saveEditedQuestionSubmit(event, ${q.id}, '${q.questionType}')" class="space-y-3">
          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Số thứ tự câu</label>
              <input id="eq-num" type="number" value="${q.questionNumber}" class="input text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Số điểm</label>
              <input id="eq-points" type="number" step="0.05" value="${q.points}" class="input text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Trang nguồn PDF</label>
              <input id="eq-page" type="number" value="${q.sourcePage || 1}" class="input text-xs" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Nội dung câu hỏi (Hỗ trợ công thức LaTeX $...$)</label>
            <textarea id="eq-content" rows="3" class="input text-sm font-mono" required>${q.content}</textarea>
          </div>

          <!-- Đính kèm / Cập nhật hình ảnh minh họa cho câu hỏi -->
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs text-slate-600">
              🖼️ Hình ảnh / Đồ thị câu hỏi:
              <input id="eq-image-url" type="text" value="${q.imageUrl || ''}" placeholder="URL ảnh hoặc tải ảnh cắt từ máy tính" class="input text-xs mt-1" />
            </div>
            <div>
              <input id="eq-image-file" type="file" accept="image/*" class="hidden" onchange="window.SpaceXApp.uploadQuestionImageFile(this)" />
              <button type="button" onclick="document.getElementById('eq-image-file').click()" class="btn btn-secondary text-xs">
                📤 Tải ảnh đồ thị lên
              </button>
            </div>
          </div>

          ${
            isMC
              ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${['A', 'B', 'C', 'D']
                .map(
                  (k) => `
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Phương án ${k}</label>
                  <input id="eq-opt-${k}" type="text" value="${q.options?.[k] || ''}" required class="input text-xs font-mono" />
                </div>
              `
                )
                .join('')}
            </div>
            <div>
              <label class="block text-xs font-bold text-emerald-700 mb-1">Đáp án chính xác (A, B, C hoặc D)</label>
              <select id="eq-correct-mc" class="input text-sm font-bold text-emerald-800" required>
                <option value="">-- Chọn đáp án đúng --</option>
                ${['A', 'B', 'C', 'D']
                  .map(
                    (k) =>
                      `<option value="${k}" ${q.correctAnswer === k ? 'selected' : ''}>Phương án ${k}</option>`
                  )
                  .join('')}
              </select>
            </div>
          `
              : ''
          }

          ${
            isTF
              ? `
            <div class="space-y-2">
              <div class="text-xs font-bold text-slate-700">Nội dung & Đáp án 4 mệnh đề a, b, c, d:</div>
              ${['a', 'b', 'c', 'd']
                .map((k) => {
                  const st = q.statements?.[k] || {};
                  return `
                    <div class="grid grid-cols-12 gap-2 items-center">
                      <div class="col-span-9">
                        <input id="eq-tf-content-${k}" type="text" value="${st.content || ''}" placeholder="Mệnh đề ${k})" class="input text-xs font-mono" required />
                      </div>
                      <div class="col-span-3">
                        <select id="eq-tf-ans-${k}" class="input text-xs font-bold">
                          <option value="true" ${st.correct === true ? 'selected' : ''}>Đúng</option>
                          <option value="false" ${st.correct === false ? 'selected' : ''}>Sai</option>
                        </select>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
              : ''
          }

          ${
            isSA
              ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-emerald-700 mb-1">Đáp án chuẩn</label>
                <input id="eq-sa-val" type="text" value="${q.correctAnswer || ''}" required placeholder="Ví dụ: 24 hoặc 0.5" class="input text-sm font-bold" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Các cách viết tương đương (cách nhau dấu phẩy)</label>
                <input id="eq-sa-eq" type="text" value="${(q.equivalentAnswers || []).join(', ')}" placeholder="0.5, 0,5, 1/2" class="input text-xs font-mono" />
              </div>
            </div>
          `
              : ''
          }

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Lời giải chi tiết (Hỗ trợ LaTeX)</label>
            <textarea id="eq-explanation" rows="2" class="input text-xs font-mono">${q.explanation || ''}</textarea>
          </div>

          <div class="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs">Hủy</button>
            <button type="submit" class="btn bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs">
              ✓ Lưu & Xác nhận câu hỏi (Verified)
            </button>
          </div>
        </form>
      </div>
    `);
  },

  uploadQuestionImageFile(inputEl) {
    const file = inputEl.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/api/admin/figures/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: reader.result, prefix: 'q_fig' }),
        });
        const urlInput = document.getElementById('eq-image-url');
        if (urlInput) urlInput.value = res.imageUrl;
        showToast('Đã tải hình ảnh đồ thị lên thành công!');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
    reader.readAsDataURL(file);
  },

  async saveEditedQuestionSubmit(e, questionId, qType) {
    e.preventDefault();
    const payload = {
      questionNumber: document.getElementById('eq-num').value,
      points: document.getElementById('eq-points').value,
      sourcePage: document.getElementById('eq-page').value,
      content: document.getElementById('eq-content').value,
      imageUrl: document.getElementById('eq-image-url').value || null,
      explanation: document.getElementById('eq-explanation').value,
      questionType: qType,
      markVerified: true,
    };

    if (qType === 'MULTIPLE_CHOICE') {
      payload.options = {
        A: document.getElementById('eq-opt-A').value,
        B: document.getElementById('eq-opt-B').value,
        C: document.getElementById('eq-opt-C').value,
        D: document.getElementById('eq-opt-D').value,
      };
      payload.correctAnswer = document.getElementById('eq-correct-mc').value;
      if (!payload.correctAnswer) {
        showToast('Vui lòng chọn đáp án đúng (A, B, C hoặc D)!', 'error');
        return;
      }
    } else if (qType === 'TRUE_FALSE') {
      payload.statements = {};
      payload.correctAnswer = {};
      for (const k of ['a', 'b', 'c', 'd']) {
        const cText = document.getElementById(`eq-tf-content-${k}`).value;
        const cBool = document.getElementById(`eq-tf-ans-${k}`).value === 'true';
        payload.statements[k] = { content: cText, correct: cBool };
        payload.correctAnswer[k] = cBool;
      }
    } else {
      payload.correctAnswer = document.getElementById('eq-sa-val').value;
      payload.equivalentAnswers = document.getElementById('eq-sa-eq').value;
    }

    try {
      const res = await apiFetch(`/api/admin/questions/${questionId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast(res.message);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  openAddQuestionModal(examId) {
    showModal(`
      <h3 class="text-lg font-bold text-slate-900 mb-3">Thêm Câu hỏi mới vào Đề thi</h3>
      <form onsubmit="window.SpaceXApp.submitNewQuestion(event, ${examId})" class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Dạng câu hỏi</label>
            <select id="nq-type" class="input text-xs">
              <option value="MULTIPLE_CHOICE">Trắc nghiệm 4 lựa chọn (A, B, C, D)</option>
              <option value="SHORT_ANSWER">Câu hỏi Trả lời ngắn</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Điểm số</label>
            <input id="nq-points" type="number" step="0.25" value="1.0" class="input text-xs" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Nội dung câu hỏi (Hỗ trợ LaTeX $...$)</label>
          <textarea id="nq-content" rows="3" required placeholder="Nhập nội dung câu hỏi..." class="input text-sm font-mono"></textarea>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input id="nq-opt-A" type="text" placeholder="Phương án A (Nếu trắc nghiệm)" class="input text-xs" />
          <input id="nq-opt-B" type="text" placeholder="Phương án B" class="input text-xs" />
          <input id="nq-opt-C" type="text" placeholder="Phương án C" class="input text-xs" />
          <input id="nq-opt-D" type="text" placeholder="Phương án D" class="input text-xs" />
        </div>
        <div>
          <label class="block text-xs font-bold text-emerald-700 mb-1">Đáp án đúng (A/B/C/D hoặc Giá trị số trả lời ngắn)</label>
          <input id="nq-ans" type="text" required placeholder="Ví dụ: A hoặc 24" class="input text-sm font-bold" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="window.SpaceXApp.closeModal()" class="btn btn-secondary text-xs">Hủy</button>
          <button type="submit" class="btn btn-primary text-xs">Thêm câu hỏi</button>
        </div>
      </form>
    `);
  },

  async submitNewQuestion(e, examId) {
    e.preventDefault();
    const qType = document.getElementById('nq-type').value;
    try {
      const res = await apiFetch('/api/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          examId,
          questionType: qType,
          points: document.getElementById('nq-points').value,
          content: document.getElementById('nq-content').value,
          options: {
            A: document.getElementById('nq-opt-A').value || 'A',
            B: document.getElementById('nq-opt-B').value || 'B',
            C: document.getElementById('nq-opt-C').value || 'C',
            D: document.getElementById('nq-opt-D').value || 'D',
          },
          correctAnswer: document.getElementById('nq-ans').value,
        }),
      });
      showToast(res.message);
      closeModal();
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async deleteQuestionItem(questionId, qNum) {
    if (!confirm(`Xóa Câu ${qNum} khỏi đề thi?`)) return;
    try {
      const res = await apiFetch(`/api/admin/questions/${questionId}`, { method: 'DELETE' });
      showToast(res.message);
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async saveLeaderboardSettings() {
    try {
      const enabled = document.getElementById('lb-cfg-enabled')?.checked ?? true;
      const isPublic = document.getElementById('lb-cfg-public')?.checked ?? true;
      const allowNickname = document.getElementById('lb-cfg-nickname')?.checked ?? true;
      const res = await apiFetch('/api/admin/leaderboard/settings', {
        method: 'PUT',
        body: JSON.stringify({ enabled, isPublic, allowNickname }),
      });
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  setHeroSlide(idx) {
    applyHeroSlideDom(idx);
    startHeroSlider();
  },

  stepHeroSlide(delta) {
    applyHeroSlideDom((AppState.heroSlideIndex || 0) + delta);
    startHeroSlider();
  },

  toggleLandingMenu() {
    const el = document.getElementById('hl-mobile-menu');
    if (el) el.classList.toggle('hidden');
  },

  handleLandingSearch(e) {
    if (e && e.preventDefault) e.preventDefault();
    const raw = (document.getElementById('hl-search-input')?.value || '').trim().toLowerCase();
    if (!raw) {
      document.getElementById('landing-hk1')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (/zalo|nhóm|nhom|cộng đồng|cong dong|hỏi|hoi/.test(raw)) {
      document.getElementById('landing-community')?.scrollIntoView({ behavior: 'smooth' });
    } else if (/11|lượng giác|luong giac|dãy|day|giới hạn|gioi han|logarit|mũ|mu/.test(raw)) {
      document.getElementById('band-toan11')?.scrollIntoView({ behavior: 'smooth' });
    } else if (/12|oxyz|tích phân|tich phan|nguyên hàm|nguyen ham|đạo hàm|dao ham|vecto/.test(raw)) {
      document.getElementById('band-toan12')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      document.getElementById('landing-hk1')?.scrollIntoView({ behavior: 'smooth' });
    }
  },

  setCommunityHighlight(idx) {
    const safeIdx = ((idx % COMMUNITY_HIGHLIGHT_COUNT) + COMMUNITY_HIGHLIGHT_COUNT) % COMMUNITY_HIGHLIGHT_COUNT;
    AppState.communityHighlightIndex = safeIdx;
    document.querySelectorAll('[data-comm-slide]').forEach((el) => {
      el.classList.toggle('hidden', Number(el.getAttribute('data-comm-slide')) !== safeIdx);
    });
    document.querySelectorAll('[data-comm-dot]').forEach((dot) => {
      const isMatch = Number(dot.getAttribute('data-comm-dot')) === safeIdx;
      dot.classList.toggle('bg-[#f1bc7a]', isMatch);
      dot.classList.toggle('bg-white/40', !isMatch);
    });
  },

  async saveGeminiAiConfig(e) {
    if (e && e.preventDefault) e.preventDefault();
    try {
      const apiKeyInput = document.getElementById('ai-cfg-api-key');
      const modelSelect = document.getElementById('ai-cfg-model');
      const geminiApiKey = apiKeyInput?.value?.trim();
      const geminiModel = modelSelect?.value;

      showToast('Đang kết nối và lưu cấu hình Gemini AI...');
      const body = { geminiModel };
      if (geminiApiKey) {
        body.geminiApiKey = geminiApiKey;
      }
      const res = await apiFetch('/api/admin/ai/config', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      showToast(res.message || 'Đã kích hoạt Google Gemini AI thành công!');
      handleRouteChange();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  toggleChristmasTheme() {
    const enabled = toggleChristmasTheme();
    showToast(
      enabled
        ? '🎄 Đã bật hiệu ứng Giáng sinh & Ông già Noel kiến thức Toán!'
        : 'Đã tắt hiệu ứng Giáng sinh — chế độ học tối giản.'
    );
  },

  // ---------------- CHẾ ĐỘ XEM TRỰC TIẾP 1-1 (ADMIN) ----------------
  setAdminLiveFilter(filterKey) {
    AppState.liveUiState.filter = filterKey || 'ALL';
    renderAdminLiveRoot({ force: true });
  },

  setAdminLiveSearch(val) {
    AppState.liveUiState.search = val || '';
    renderAdminLiveRoot({ force: true });
  },

  toggleAdminLivePause() {
    AppState.liveUiState.paused = !AppState.liveUiState.paused;
    renderAdminLiveRoot({ force: true });
    if (!AppState.liveUiState.paused) {
      window.SpaceXApp.refreshAdminLiveNow();
    }
  },

  refreshAdminLiveNow() {
    if (AppState.liveMode === 'overview') {
      fetchAdminLiveOverview({ silent: false, forceRender: true });
    } else if (AppState.liveMode === 'student' && AppState.liveStudentId) {
      fetchAdminLiveStudent(AppState.liveStudentId, { silent: false, forceRender: true });
    }
  },

  setAdminLiveTab(tabKey) {
    AppState.liveUiState.tab = tabKey || 'live';
    renderAdminLiveRoot({ force: true });
  },

  setAdminLiveAttempt(attemptId) {
    AppState.liveUiState.selectedAttemptId = Number(attemptId) > 0 ? Number(attemptId) : null;
    AppState.liveUiState.selectedQIdx = 0;
    AppState.liveUiState.explanationOpen = false;
    if (AppState.liveStudentId) {
      fetchAdminLiveStudent(AppState.liveStudentId, { silent: false, forceRender: true, preserveDetails: false });
    }
  },

  openAdminLiveAttempt(attemptId) {
    AppState.liveUiState.tab = 'live';
    AppState.liveUiState.viewMode = 'single';
    AppState.liveUiState.selectedAttemptId = Number(attemptId) > 0 ? Number(attemptId) : null;
    AppState.liveUiState.selectedQIdx = 0;
    AppState.liveUiState.explanationOpen = false;
    if (AppState.liveStudentId) {
      fetchAdminLiveStudent(AppState.liveStudentId, { silent: false, forceRender: true, preserveDetails: false });
    }
  },

  toggleAdminLiveShowAnswers(checked) {
    AppState.liveUiState.showAnswers = Boolean(checked);
    renderAdminLiveRoot({ force: true });
  },

  toggleAdminLiveFollow(checked) {
    AppState.liveUiState.followStudent = Boolean(checked);
    const data = AppState.liveStudentData;
    const actAtt = data?.activeAttempt;
    const isLiveSame =
      actAtt?.attempt?.status === 'IN_PROGRESS' &&
      data?.student?.isTakingExam &&
      Number(data.student.liveAttemptId) === Number(actAtt.attempt.id);
    if (
      AppState.liveUiState.followStudent &&
      isLiveSame &&
      Number.isInteger(data.student.liveQuestionIndex) &&
      actAtt.questions?.length
    ) {
      AppState.liveUiState.selectedQIdx = Math.max(
        0,
        Math.min(data.student.liveQuestionIndex, actAtt.questions.length - 1)
      );
      AppState.liveUiState.explanationOpen = false;
      renderAdminLiveRoot({ force: true, preserveDetails: false });
      return;
    }
    renderAdminLiveRoot({ force: true });
  },

  setAdminLiveViewMode(mode) {
    AppState.liveUiState.viewMode = mode === 'all' ? 'all' : 'single';
    renderAdminLiveRoot({ force: true });
  },

  selectAdminLiveQuestion(idx, switchToSingle = false) {
    const total = AppState.liveStudentData?.activeAttempt?.questions?.length || 0;
    if (idx < 0 || idx >= total) return;
    AppState.liveUiState.selectedQIdx = idx;
    AppState.liveUiState.explanationOpen = false;
    // Khi giáo viên chủ động bấm sang câu khác, tắt tự bám để không bị giật ngược về câu HS sau 3s
    const liveIdx = AppState.liveStudentData?.student?.liveQuestionIndex;
    if (Number.isInteger(liveIdx) && liveIdx !== idx) {
      AppState.liveUiState.followStudent = false;
    }
    if (switchToSingle) {
      AppState.liveUiState.viewMode = 'single';
    }
    renderAdminLiveRoot({ force: true, preserveDetails: false });
  },

  jumpToStudentLiveQuestion() {
    const data = AppState.liveStudentData;
    if (!data) return;
    const qLen = data.activeAttempt?.questions?.length || 0;
    AppState.liveUiState.followStudent = true;
    AppState.liveUiState.viewMode = 'single';
    if (Number.isInteger(data.student?.liveQuestionIndex) && qLen > 0) {
      AppState.liveUiState.selectedQIdx = Math.max(0, Math.min(data.student.liveQuestionIndex, qLen - 1));
    }
    AppState.liveUiState.explanationOpen = false;
    renderAdminLiveRoot({ force: true, preserveDetails: false });
  },
};

window.addEventListener('hashchange', handleRouteChange);
document.addEventListener('visibilitychange', () => {
  if (!AppState.token) return;
  if (AppState.user?.role === 'STUDENT') {
    sendStudentPresence({ immediate: true });
  } else if (AppState.user?.role === 'ADMIN' && document.visibilityState === 'visible' && !AppState.liveUiState.paused) {
    if (AppState.liveMode === 'overview') {
      fetchAdminLiveOverview({ silent: true });
    } else if (AppState.liveMode === 'student' && AppState.liveStudentId) {
      fetchAdminLiveStudent(AppState.liveStudentId, { silent: true });
    }
  }
});
window.addEventListener('DOMContentLoaded', () => {
  initChristmasTheme();
  startHeartbeatInterval();
  handleRouteChange();
});

