import { gradeSingleQuestion } from './gradingService.mjs';
import { getStudentContributionGraph, getLeaderboardData } from './activityAndLeaderboardService.mjs';

const ONLINE_WINDOW_MS = 4 * 60 * 1000;
const MAX_TRAIL_ITEMS = 25;

// Lưu trạng thái hiện diện tạm thời trong RAM (không ghi spam SQLite, không làm bật cờ sao lưu đám mây)
const presenceMap = new Map();

/**
 * Parse chuỗi thời gian UTC từ SQLite ('YYYY-MM-DD HH:MM:SS') hoặc ISO 8601 sang epoch ms
 */
export function parseUtcDateMs(dtStr) {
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

function clampString(val, maxLen = 200) {
  if (val === null || val === undefined) return '';
  return String(val).trim().slice(0, maxLen);
}

/**
 * Chuyển hash route phía học sinh sang mô tả tiếng Việt dễ hiểu cho giáo viên
 */
export function describeStudentRoute(route, meta = {}) {
  const clean = clampString(route, 200).split('?')[0];
  const examTitle = clampString(meta.examTitle, 120);
  const qNum = Number(meta.questionNumber) > 0 ? Number(meta.questionNumber) : null;
  const qTotal = Number(meta.totalQuestions) > 0 ? Number(meta.totalQuestions) : null;

  if (!clean || clean === '#/student/dashboard') return 'Trang chủ học sinh';
  if (clean === '#/student/subjects') return 'Đang xem Môn học';
  if (clean === '#/student/chapters') return 'Đang xem Chương & Bài học';
  if (clean === '#/student/exams') return 'Đang xem Danh sách bài tập & đề thi';
  if (clean === '#/student/history') return 'Đang xem Lịch sử làm bài';
  if (clean === '#/student/leaderboard') return 'Đang xem Bảng xếp hạng';

  const takeMatch = clean.match(/^#\/student\/exam-take\/(\d+)$/);
  if (takeMatch) {
    const titlePart = examTitle || `Lượt thi #${takeMatch[1]}`;
    if (qNum && qTotal) return `Đang làm: ${titlePart} (Câu ${qNum}/${qTotal})`;
    if (qNum) return `Đang làm: ${titlePart} (Câu ${qNum})`;
    return `Đang làm: ${titlePart}`;
  }

  const resMatch = clean.match(/^#\/student\/result\/(\d+)$/);
  if (resMatch) {
    return `Đang xem kết quả bài thi #${resMatch[1]}`;
  }

  return 'Đang học trên Space X Math';
}

function pushTrail(trail, entry) {
  const prev = trail[0];
  if (
    prev &&
    prev.type === entry.type &&
    prev.route === entry.route &&
    prev.questionNumber === entry.questionNumber &&
    prev.label === entry.label
  ) {
    return trail;
  }
  return [entry, ...trail].slice(0, MAX_TRAIL_ITEMS);
}

/**
 * Ghi nhận trạng thái hoạt động trực tiếp trong ứng dụng của học sinh (từ heartbeat)
 */
export function recordStudentPresence(userId, payload = {}) {
  const uid = Number(userId);
  if (!uid) return null;

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const prev = presenceMap.get(uid);
  const body = payload && typeof payload === 'object' ? payload : {};

  const hasRoute = typeof body.route === 'string' && body.route.trim().length > 0;
  const route = hasRoute ? clampString(body.route, 200) : prev?.route || '#/student/dashboard';
  const cleanPath = route.split('?')[0];
  const isExamTakeRoute = cleanPath.startsWith('#/student/exam-take/');

  let attemptId = prev?.attemptId ?? null;
  let questionIndex = prev?.questionIndex ?? null;
  let questionNumber = prev?.questionNumber ?? null;
  let totalQuestions = prev?.totalQuestions ?? null;
  let examTitle = prev?.examTitle ?? '';

  if (hasRoute && !isExamTakeRoute) {
    attemptId = null;
    questionIndex = null;
    questionNumber = null;
    totalQuestions = null;
    examTitle = '';
  } else {
    if (body.attemptId !== undefined) {
      attemptId = Number(body.attemptId) > 0 ? Number(body.attemptId) : null;
    } else if (isExamTakeRoute) {
      const m = cleanPath.match(/^#\/student\/exam-take\/(\d+)$/);
      if (m) attemptId = Number(m[1]);
    }
    if (body.questionIndex !== undefined && body.questionIndex !== null) {
      const parsedIdx = Number(body.questionIndex);
      if (Number.isFinite(parsedIdx) && parsedIdx >= 0 && parsedIdx < 500) {
        questionIndex = Math.floor(parsedIdx);
      }
    }
    if (body.questionNumber !== undefined && body.questionNumber !== null) {
      const parsedNum = Number(body.questionNumber);
      if (Number.isFinite(parsedNum) && parsedNum >= 1 && parsedNum <= 500) {
        questionNumber = Math.floor(parsedNum);
      }
    }
    if (body.totalQuestions !== undefined && body.totalQuestions !== null) {
      const parsedTotal = Number(body.totalQuestions);
      if (Number.isFinite(parsedTotal) && parsedTotal >= 0 && parsedTotal <= 500) {
        totalQuestions = Math.floor(parsedTotal);
      }
    }
    if (typeof body.examTitle === 'string' && body.examTitle.trim()) {
      examTitle = clampString(body.examTitle, 160);
    }
  }

  const tabVisible =
    typeof body.tabVisible === 'boolean' ? body.tabVisible : prev ? prev.tabVisible : true;

  let tabSwitchCount = prev?.tabSwitchCount || 0;
  let awaySince = prev?.awaySince || null;

  // Reset bộ đếm rời tab khi học sinh chuyển sang lượt thi khác
  if (attemptId !== (prev?.attemptId ?? null)) {
    tabSwitchCount = 0;
    awaySince = null;
  }

  const routeLabel = describeStudentRoute(route, { examTitle, questionNumber, totalQuestions });
  let recentTrail = Array.isArray(prev?.recentTrail) ? [...prev.recentTrail] : [];

  if (!prev) {
    recentTrail = pushTrail(recentTrail, {
      at: nowIso,
      type: isExamTakeRoute ? 'EXAM_OPEN' : 'NAV',
      label: routeLabel,
      route: cleanPath,
      attemptId,
      questionNumber,
    });
  } else {
    if (prev.route.split('?')[0] !== cleanPath) {
      recentTrail = pushTrail(recentTrail, {
        at: nowIso,
        type: isExamTakeRoute ? 'EXAM_OPEN' : 'NAV',
        label: routeLabel,
        route: cleanPath,
        attemptId,
        questionNumber,
      });
    } else if (isExamTakeRoute && questionNumber && prev.questionNumber !== questionNumber) {
      recentTrail = pushTrail(recentTrail, {
        at: nowIso,
        type: 'QUESTION',
        label: `Chuyển sang Câu ${questionNumber}${totalQuestions ? `/${totalQuestions}` : ''}`,
        route: cleanPath,
        attemptId,
        questionNumber,
      });
    }

    if (prev.tabVisible !== false && tabVisible === false) {
      tabSwitchCount += 1;
      awaySince = nowIso;
      recentTrail = pushTrail(recentTrail, {
        at: nowIso,
        type: 'TAB_HIDDEN',
        label: 'Rời khỏi tab Space X Math (chuyển tab / cửa sổ khác)',
        route: cleanPath,
        attemptId,
        questionNumber,
      });
    } else if (prev.tabVisible === false && tabVisible === true) {
      awaySince = null;
      recentTrail = pushTrail(recentTrail, {
        at: nowIso,
        type: 'TAB_VISIBLE',
        label: 'Quay lại tab Space X Math',
        route: cleanPath,
        attemptId,
        questionNumber,
      });
    }
  }

  if (!tabVisible && !awaySince) {
    awaySince = nowIso;
  }

  const record = {
    userId: uid,
    route,
    routeLabel,
    attemptId,
    questionIndex,
    questionNumber,
    totalQuestions,
    examTitle,
    tabVisible,
    awaySince,
    tabSwitchCount,
    updatedAt: now,
    updatedAtIso: nowIso,
    lastAnswerAt: prev?.lastAnswerAt || null,
    recentTrail,
  };

  presenceMap.set(uid, record);
  return record;
}

/**
 * Đánh dấu học sinh vừa lưu đáp án nháp (hỗ trợ cả tab cũ chưa gửi heartbeat mới)
 */
export function touchStudentPresenceFromSave(userId, attemptId) {
  const uid = Number(userId);
  if (!uid) return;
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const prev = presenceMap.get(uid);
  if (prev) {
    prev.updatedAt = now;
    prev.updatedAtIso = nowIso;
    prev.lastAnswerAt = nowIso;
    if (Number(attemptId) > 0 && !prev.attemptId) {
      prev.attemptId = Number(attemptId);
      prev.route = `#/student/exam-take/${attemptId}`;
      prev.routeLabel = describeStudentRoute(prev.route, prev);
    }
  } else {
    presenceMap.set(uid, {
      userId: uid,
      route: `#/student/exam-take/${attemptId}`,
      routeLabel: `Đang làm bài (Lượt #${attemptId})`,
      attemptId: Number(attemptId) || null,
      questionIndex: null,
      questionNumber: null,
      totalQuestions: null,
      examTitle: '',
      tabVisible: true,
      awaySince: null,
      tabSwitchCount: 0,
      updatedAt: now,
      updatedAtIso: nowIso,
      lastAnswerAt: nowIso,
      recentTrail: [
        {
          at: nowIso,
          type: 'ANSWER_SAVE',
          label: `Đang lưu đáp án lượt thi #${attemptId}`,
          route: `#/student/exam-take/${attemptId}`,
          attemptId: Number(attemptId) || null,
          questionNumber: null,
        },
      ],
    });
  }
}

export function clearStudentPresence(userId) {
  presenceMap.delete(Number(userId));
}

export function getStudentPresence(userId) {
  return presenceMap.get(Number(userId)) || null;
}

/**
 * Tính trạng thái Online / Đang làm bài kết hợp RAM presence + SQLite fallback
 */
export function computeStudentLiveState(db, studentRow, now = Date.now()) {
  const presence = presenceMap.get(Number(studentRow.id)) || null;
  const presenceFresh = Boolean(presence && now - presence.updatedAt < ONLINE_WINDOW_MS);

  const dbLastSeenMs = parseUtcDateMs(studentRow.last_seen_at);
  const dbLastLogoutMs = parseUtcDateMs(studentRow.last_logout_at);
  const dbOnline =
    dbLastSeenMs > 0 &&
    now - dbLastSeenMs < ONLINE_WINDOW_MS &&
    (!dbLastLogoutMs || dbLastSeenMs > dbLastLogoutMs);

  const isOnline = presenceFresh || dbOnline;
  const effectiveLastSeenMs = Math.max(presence?.updatedAt || 0, dbLastSeenMs);
  const effectiveLastSeenIso = effectiveLastSeenMs > 0 ? new Date(effectiveLastSeenMs).toISOString() : null;

  const latestInProgress = db
    .prepare(
      `SELECT ea.id, ea.exam_id, ea.started_at, ea.expires_at, ea.selected_duration_minutes,
              e.title as exam_title, e.exam_type,
              (SELECT COUNT(*) FROM questions q WHERE q.exam_id = ea.exam_id) as total_questions,
              (SELECT COUNT(*) FROM student_answers sa WHERE sa.attempt_id = ea.id AND sa.is_answered = 1) as answered_count,
              (SELECT COUNT(*) FROM student_answers sa WHERE sa.attempt_id = ea.id AND sa.is_flagged = 1) as flagged_count,
              (SELECT MAX(sa.updated_at) FROM student_answers sa WHERE sa.attempt_id = ea.id) as last_answer_at
       FROM exam_attempts ea
       JOIN exams e ON ea.exam_id = e.id
       WHERE ea.user_id = ? AND ea.status = 'IN_PROGRESS'
       ORDER BY ea.id DESC LIMIT 1`
    )
    .get(studentRow.id);

  let activeAttempt = null;
  if (latestInProgress) {
    const expiresMs = parseUtcDateMs(latestInProgress.expires_at);
    const remainingSeconds = latestInProgress.expires_at
      ? Math.max(0, Math.floor((expiresMs - now) / 1000))
      : null;
    const isExpired = Boolean(latestInProgress.expires_at && now >= expiresMs);
    const lastAnswerMs = Math.max(
      parseUtcDateMs(latestInProgress.last_answer_at),
      presence?.attemptId === latestInProgress.id ? parseUtcDateMs(presence.lastAnswerAt) : 0
    );

    const sameLiveAttempt = presenceFresh && presence?.attemptId === latestInProgress.id;
    activeAttempt = {
      attemptId: latestInProgress.id,
      examId: latestInProgress.exam_id,
      examTitle: latestInProgress.exam_title,
      examType: latestInProgress.exam_type,
      startedAt: latestInProgress.started_at,
      expiresAt: latestInProgress.expires_at,
      selectedDurationMinutes: latestInProgress.selected_duration_minutes,
      remainingSeconds,
      isExpired,
      totalQuestions: Number(latestInProgress.total_questions || 0),
      answeredCount: Number(latestInProgress.answered_count || 0),
      flaggedCount: Number(latestInProgress.flagged_count || 0),
      questionIndex: sameLiveAttempt ? presence.questionIndex : null,
      questionNumber: sameLiveAttempt ? presence.questionNumber : null,
      lastAnswerAt: lastAnswerMs > 0 ? new Date(lastAnswerMs).toISOString() : null,
      lastAnswerMs,
    };
  }

  const presenceOnExam = Boolean(presenceFresh && presence.route.split('?')[0].startsWith('#/student/exam-take/'));
  const recentAnswerOnInProgress = Boolean(
    activeAttempt && activeAttempt.lastAnswerMs > 0 && now - activeAttempt.lastAnswerMs < ONLINE_WINDOW_MS
  );
  const isTakingExam = Boolean(isOnline && (presenceOnExam || (activeAttempt && recentAnswerOnInProgress)));
  const tabVisible = presenceFresh ? presence.tabVisible : true;

  let route = presenceFresh ? presence.route : '';
  let routeLabel = '';
  if (presenceFresh) {
    routeLabel = describeStudentRoute(presence.route, {
      examTitle: presence.examTitle || (activeAttempt?.attemptId === presence.attemptId ? activeAttempt.examTitle : ''),
      questionNumber: presence.questionNumber,
      totalQuestions: presence.totalQuestions || (activeAttempt?.attemptId === presence.attemptId ? activeAttempt.totalQuestions : null),
    });
  } else if (isTakingExam && activeAttempt) {
    route = `#/student/exam-take/${activeAttempt.attemptId}`;
    routeLabel = `Đang làm: ${activeAttempt.examTitle} (${activeAttempt.answeredCount}/${activeAttempt.totalQuestions} câu)`;
  } else if (isOnline) {
    routeLabel = 'Đang trực tuyến trên Space X Math';
  } else if (activeAttempt) {
    routeLabel = `Còn bài làm dở: ${activeAttempt.examTitle}`;
  } else {
    routeLabel = 'Ngoại tuyến';
  }

  return {
    isOnline,
    isTakingExam,
    hasInProgressAttempt: Boolean(activeAttempt),
    tabVisible,
    awaySince: presenceFresh && !tabVisible ? presence.awaySince : null,
    tabSwitchCount: presenceFresh ? presence.tabSwitchCount : 0,
    route,
    routeLabel,
    lastSeenAt: effectiveLastSeenIso,
    lastSeenMs: effectiveLastSeenMs,
    activeAttempt,
    presence: presenceFresh
      ? {
          route: presence.route,
          routeLabel,
          attemptId: presence.attemptId,
          questionIndex: presence.questionIndex,
          questionNumber: presence.questionNumber,
          totalQuestions: presence.totalQuestions,
          tabVisible: presence.tabVisible,
          awaySince: presence.awaySince,
          tabSwitchCount: presence.tabSwitchCount,
          updatedAt: presence.updatedAtIso,
        }
      : null,
    recentTrail: presence?.recentTrail || [],
  };
}

/**
 * Dựng payload Trang chủ học sinh (dùng chung cho /api/student/dashboard và chế độ xem 1-1 của Admin)
 */
export function buildStudentDashboardPayload(db, user) {
  const statsRow = db
    .prepare(
      `SELECT COUNT(id) as total_submissions,
              COUNT(DISTINCT exam_id) as completed_exams,
              COALESCE(ROUND(AVG(total_score), 2), 0) as average_score,
              COALESCE(ROUND(MAX(total_score), 2), 0) as highest_score
       FROM exam_attempts
       WHERE user_id = ? AND status IN ('SUBMITTED', 'AUTO_SUBMITTED')`
    )
    .get(user.id);

  const contributionGraph = getStudentContributionGraph(user.id);
  const leaderboard = getLeaderboardData({ periodType: 'ALL_TIME', viewerRole: user.role || 'STUDENT' });

  const allPublishedExams = db
    .prepare(
      `SELECT e.*,
              s.name as subject_name,
              c.name as chapter_name,
              l.name as lesson_name,
              p.file_name as pdf_file_name,
              (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) as question_count
       FROM exams e
       LEFT JOIN subjects s ON e.subject_id = s.id
       LEFT JOIN chapters c ON e.chapter_id = c.id
       LEFT JOIN lessons l ON e.lesson_id = l.id
       LEFT JOIN pdf_documents p ON e.pdf_document_id = p.id
       WHERE e.status = 'PUBLISHED'
       ORDER BY e.id DESC`
    )
    .all();

  const studentAttempts = db
    .prepare('SELECT exam_id, status, total_score FROM exam_attempts WHERE user_id = ?')
    .all(user.id);

  const enrichedExams = allPublishedExams.map((e) => {
    const myAtts = studentAttempts.filter((a) => a.exam_id === e.id);
    const completedAtts = myAtts.filter((a) => a.status === 'SUBMITTED' || a.status === 'AUTO_SUBMITTED');
    const inProgressAtt = myAtts.find((a) => a.status === 'IN_PROGRESS');
    return {
      ...e,
      myAttemptCount: completedAtts.length,
      myBestScore:
        completedAtts.length > 0 ? Math.max(...completedAtts.map((a) => Number(a.total_score))) : null,
      completionStatus: inProgressAtt
        ? 'IN_PROGRESS'
        : completedAtts.length > 0
          ? 'COMPLETED'
          : 'NOT_STARTED',
    };
  });

  return {
    user,
    stats: {
      completedExamsCount: statsRow.completed_exams,
      totalSubmissions: statsRow.total_submissions,
      averageScore: statsRow.average_score,
      highestScore: statsRow.highest_score,
      streakDays: contributionGraph.summary.currentStreak,
      bestStreakDays: contributionGraph.summary.bestStreak,
    },
    contributionGraph,
    latestExams: enrichedExams.slice(0, 6),
    unfinishedExams: enrichedExams.filter((e) => e.completionStatus !== 'COMPLETED').slice(0, 6),
    leaderboard: leaderboard.entries.slice(0, 5),
  };
}

/**
 * Đọc chi tiết 1 lượt làm bài ở chế độ CHỈ ĐỌC tuyệt đối cho Admin
 * (KHÔNG gọi checkAndEnforceServerTimer để tránh vô tình tự nộp bài của học sinh khi thầy đang xem)
 */
export function buildAdminReadOnlyAttempt(db, studentId, attemptId) {
  const attempt = db
    .prepare('SELECT * FROM exam_attempts WHERE id = ? AND user_id = ?')
    .get(Number(attemptId), Number(studentId));
  if (!attempt) return null;

  const exam = db
    .prepare(
      `SELECT e.*,
              s.name as subject_name,
              c.name as chapter_name,
              l.name as lesson_name,
              p.file_name as pdf_file_name,
              p.title as pdf_title
       FROM exams e
       LEFT JOIN subjects s ON e.subject_id = s.id
       LEFT JOIN chapters c ON e.chapter_id = c.id
       LEFT JOIN lessons l ON e.lesson_id = l.id
       LEFT JOIN pdf_documents p ON e.pdf_document_id = p.id
       WHERE e.id = ?`
    )
    .get(attempt.exam_id);
  if (!exam) return null;

  const qRows = db
    .prepare('SELECT * FROM questions WHERE exam_id = ? ORDER BY order_index ASC, id ASC')
    .all(attempt.exam_id);

  const savedAnswers = db
    .prepare('SELECT * FROM student_answers WHERE attempt_id = ?')
    .all(attempt.id);
  const ansByQId = new Map(savedAnswers.map((sa) => [sa.question_id, sa]));

  let rawEarnedPoints = 0;
  let rawMaxPoints = 0;
  let answeredCount = 0;
  let flaggedCount = 0;
  let correctCount = 0;
  let partialCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  let latestAnswerMs = 0;

  const questions = qRows.map((q) => {
    const opts = db
      .prepare(
        'SELECT option_key, content, image_url FROM question_options WHERE question_id = ? ORDER BY order_index ASC'
      )
      .all(q.id);
    const correctRow = db.prepare('SELECT * FROM correct_answers WHERE question_id = ?').get(q.id);
    const saved = ansByQId.get(q.id);

    let images = [];
    try {
      images = JSON.parse(q.images_json || '[]');
    } catch {
      images = [];
    }

    let tfSaved = {};
    if (saved?.tf_answers) {
      try {
        tfSaved = JSON.parse(saved.tf_answers);
      } catch {
        tfSaved = {};
      }
    }

    const qPoints = Number(q.points || 0.25);
    rawMaxPoints += qPoints;

    const studentDraft = {
      selectedOption: saved?.selected_option || '',
      tfAnswers: tfSaved,
      shortAnswer: saved?.short_answer ?? '',
      isFlagged: Boolean(saved?.is_flagged),
      isAnswered: Boolean(saved?.is_answered),
      updatedAt: saved?.updated_at ? new Date(parseUtcDateMs(saved.updated_at)).toISOString() : null,
    };

    const saMs = parseUtcDateMs(saved?.updated_at);
    if (saMs > latestAnswerMs && studentDraft.isAnswered) {
      latestAnswerMs = saMs;
    }

    if (studentDraft.isFlagged) flaggedCount++;

    const gradeRes = gradeSingleQuestion(q, correctRow, {
      selectedOption: studentDraft.selectedOption,
      tfAnswers: studentDraft.tfAnswers,
      shortAnswer: studentDraft.shortAnswer,
    });

    if (gradeRes.isAnswered) {
      studentDraft.isAnswered = true;
      answeredCount++;
    }

    const isPartial = Boolean(
      q.question_type === 'TRUE_FALSE' &&
        gradeRes.isAnswered &&
        !gradeRes.isCorrect &&
        gradeRes.earnedPoints > 0
    );

    let checkStatus = 'blank';
    if (!gradeRes.isAnswered) {
      blankCount++;
      checkStatus = 'blank';
    } else if (gradeRes.isCorrect) {
      correctCount++;
      checkStatus = 'correct';
    } else if (isPartial) {
      partialCount++;
      checkStatus = 'partial';
    } else {
      wrongCount++;
      checkStatus = 'wrong';
    }

    rawEarnedPoints += gradeRes.earnedPoints;

    let parsedCorrectAnswer = correctRow?.answer_key || '';
    if (q.question_type === 'TRUE_FALSE') {
      try {
        parsedCorrectAnswer = JSON.parse(correctRow?.answer_key || '{}');
      } catch {
        parsedCorrectAnswer = {};
      }
    } else if (q.question_type === 'SHORT_ANSWER') {
      parsedCorrectAnswer = correctRow?.short_answer_value || correctRow?.answer_key || '';
    }

    let equivalentAnswers = [];
    if (correctRow?.equivalent_answers) {
      try {
        equivalentAnswers = JSON.parse(correctRow.equivalent_answers);
      } catch {
        equivalentAnswers = [];
      }
    }

    return {
      id: q.id,
      questionNumber: q.question_number,
      questionType: q.question_type,
      content: q.content,
      imageUrl: q.image_url,
      images,
      svgDiagram: q.svg_diagram,
      sourcePage: q.source_page,
      points: qPoints,
      options: opts,
      studentDraft,
      correctAnswer: parsedCorrectAnswer,
      equivalentAnswers,
      explanation: correctRow?.explanation || '',
      provisionalCheck: {
        isAnswered: gradeRes.isAnswered,
        isCorrect: gradeRes.isCorrect,
        isPartial,
        status: checkStatus,
        earnedPoints: Number(gradeRes.earnedPoints.toFixed(4)),
        maxPoints: qPoints,
        detail: gradeRes.detail,
      },
    };
  });

  const now = Date.now();
  const expiresMs = parseUtcDateMs(attempt.expires_at);
  const remainingSeconds =
    attempt.status === 'IN_PROGRESS' && attempt.expires_at
      ? Math.max(0, Math.floor((expiresMs - now) / 1000))
      : null;
  const isExpired = Boolean(
    attempt.status === 'IN_PROGRESS' && attempt.expires_at && now >= expiresMs
  );
  const provisionalScore =
    rawMaxPoints > 0 ? Number(((rawEarnedPoints / rawMaxPoints) * 10).toFixed(2)) : 0;

  return {
    attempt: {
      id: attempt.id,
      examId: attempt.exam_id,
      status: attempt.status,
      selectedDurationMinutes: attempt.selected_duration_minutes,
      startedAt: attempt.started_at,
      expiresAt: attempt.expires_at,
      submittedAt: attempt.submitted_at,
      totalScore: attempt.total_score,
      maxScore: attempt.max_score || 10,
      remainingSeconds,
      isExpired,
    },
    exam: {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      examType: exam.exam_type,
      chapterName: exam.chapter_name || '',
      lessonName: exam.lesson_name || '',
      totalPoints: exam.total_points || 10,
      pdfDocumentId: exam.pdf_document_id,
      pdfTitle: exam.pdf_title || exam.pdf_file_name || '',
    },
    questions,
    liveSummary: {
      totalQuestions: questions.length,
      answeredCount,
      flaggedCount,
      correctCount,
      partialCount,
      wrongCount,
      blankCount,
      rawEarnedPoints: Number(rawEarnedPoints.toFixed(4)),
      rawMaxPoints: Number(rawMaxPoints.toFixed(4)),
      provisionalScore,
      lastAnswerAt: latestAnswerMs > 0 ? new Date(latestAnswerMs).toISOString() : null,
    },
  };
}

/**
 * Danh sách tổng quan toàn lớp cho phòng Xem trực tiếp 1-1 (#/admin/live)
 */
export function buildAdminLiveOverview(db) {
  const now = Date.now();
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.nickname, u.class_name, u.status,
              u.last_login_at, u.last_logout_at, u.last_seen_at, u.streak_days,
              COUNT(ea.id) as submission_count,
              COALESCE(ROUND(AVG(ea.total_score), 2), 0) as average_score
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN exam_attempts ea ON ea.user_id = u.id AND ea.status IN ('SUBMITTED', 'AUTO_SUBMITTED')
       WHERE r.name = 'STUDENT'
       GROUP BY u.id
       ORDER BY u.id DESC`
    )
    .all();

  const students = rows.map((s) => {
    const live = computeStudentLiveState(db, s, now);
    return {
      id: s.id,
      username: s.username,
      fullName: s.full_name,
      nickname: s.nickname || s.full_name,
      className: s.class_name || '',
      status: s.status,
      streakDays: s.streak_days || 0,
      submissionCount: Number(s.submission_count || 0),
      averageScore: Number(s.average_score || 0),
      isOnline: live.isOnline,
      isTakingExam: live.isTakingExam,
      hasInProgressAttempt: live.hasInProgressAttempt,
      tabVisible: live.tabVisible,
      awaySince: live.awaySince,
      tabSwitchCount: live.tabSwitchCount,
      route: live.route,
      routeLabel: live.routeLabel,
      lastSeenAt: live.lastSeenAt,
      _lastSeenMs: live.lastSeenMs,
      activeAttempt: live.activeAttempt
        ? {
            attemptId: live.activeAttempt.attemptId,
            examId: live.activeAttempt.examId,
            examTitle: live.activeAttempt.examTitle,
            examType: live.activeAttempt.examType,
            questionIndex: live.activeAttempt.questionIndex,
            questionNumber: live.activeAttempt.questionNumber,
            totalQuestions: live.activeAttempt.totalQuestions,
            answeredCount: live.activeAttempt.answeredCount,
            flaggedCount: live.activeAttempt.flaggedCount,
            remainingSeconds: live.activeAttempt.remainingSeconds,
            isExpired: live.activeAttempt.isExpired,
            startedAt: live.activeAttempt.startedAt,
            lastAnswerAt: live.activeAttempt.lastAnswerAt,
          }
        : null,
    };
  });

  // Sắp xếp: Đang làm bài trực tiếp -> Đang Online -> Có bài làm dở -> Hoạt động gần nhất
  students.sort((a, b) => {
    const rank = (x) => {
      if (x.isTakingExam) return 0;
      if (x.isOnline) return 1;
      if (x.hasInProgressAttempt) return 2;
      return 3;
    };
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return (b._lastSeenMs || 0) - (a._lastSeenMs || 0) || b.id - a.id;
  });

  const cleanStudents = students.map(({ _lastSeenMs, ...rest }) => rest);

  return {
    serverTime: new Date(now).toISOString(),
    summary: {
      total: cleanStudents.length,
      online: cleanStudents.filter((s) => s.isOnline).length,
      takingExam: cleanStudents.filter((s) => s.isTakingExam).length,
      awayTab: cleanStudents.filter((s) => s.isOnline && s.tabVisible === false).length,
      inProgressTotal: cleanStudents.filter((s) => s.hasInProgressAttempt).length,
      offline: cleanStudents.filter((s) => !s.isOnline).length,
    },
    students: cleanStudents,
  };
}

/**
 * Chi tiết 1-1 toàn diện của 1 học sinh (#/admin/live/:studentId) — CHỈ ĐỌC
 */
export function buildAdminLiveStudentDetail(db, studentId, requestedAttemptId = null) {
  const sid = Number(studentId);
  if (!sid) return null;

  const studentRow = db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.nickname, u.class_name, u.status,
              u.last_login_at, u.last_logout_at, u.last_seen_at,
              u.total_online_seconds, u.streak_days, u.best_streak_days, u.created_at
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ? AND r.name = 'STUDENT'`
    )
    .get(sid);
  if (!studentRow) return null;

  const now = Date.now();
  const live = computeStudentLiveState(db, studentRow, now);

  const attempts = db
    .prepare(
      `SELECT ea.id, ea.exam_id, ea.status, ea.total_score, ea.max_score,
              ea.correct_count, ea.wrong_count, ea.blank_count,
              ea.selected_duration_minutes, ea.started_at, ea.expires_at, ea.submitted_at,
              e.title as exam_title, e.exam_type, c.name as chapter_name,
              (SELECT COUNT(*) FROM questions q WHERE q.exam_id = ea.exam_id) as total_questions,
              (SELECT COUNT(*) FROM student_answers sa WHERE sa.attempt_id = ea.id AND sa.is_answered = 1) as answered_count
       FROM exam_attempts ea
       JOIN exams e ON ea.exam_id = e.id
       LEFT JOIN chapters c ON e.chapter_id = c.id
       WHERE ea.user_id = ?
       ORDER BY CASE WHEN ea.status = 'IN_PROGRESS' THEN 0 ELSE 1 END, ea.id DESC`
    )
    .all(sid)
    .map((a) => {
      const expiresMs = parseUtcDateMs(a.expires_at);
      return {
        ...a,
        total_questions: Number(a.total_questions || 0),
        answered_count: Number(a.answered_count || 0),
        remainingSeconds:
          a.status === 'IN_PROGRESS' && a.expires_at
            ? Math.max(0, Math.floor((expiresMs - now) / 1000))
            : null,
        isExpired: Boolean(a.status === 'IN_PROGRESS' && a.expires_at && now >= expiresMs),
      };
    });

  let targetAttemptId = Number(requestedAttemptId) > 0 ? Number(requestedAttemptId) : null;
  if (targetAttemptId && !attempts.some((a) => a.id === targetAttemptId)) {
    targetAttemptId = null;
  }
  if (!targetAttemptId) {
    if (live.presence?.attemptId && attempts.some((a) => a.id === live.presence.attemptId)) {
      targetAttemptId = live.presence.attemptId;
    } else if (live.activeAttempt?.attemptId) {
      targetAttemptId = live.activeAttempt.attemptId;
    }
  }

  const activeAttempt = targetAttemptId ? buildAdminReadOnlyAttempt(db, sid, targetAttemptId) : null;

  const dashboardUser = {
    id: studentRow.id,
    username: studentRow.username,
    fullName: studentRow.full_name,
    nickname: studentRow.nickname || studentRow.full_name,
    className: studentRow.class_name || '',
    role: 'STUDENT',
    status: studentRow.status,
    streakDays: studentRow.streak_days || 0,
    bestStreakDays: studentRow.best_streak_days || 0,
  };
  const dashboard = buildStudentDashboardPayload(db, dashboardUser);

  const today = new Date().toISOString().slice(0, 10);
  const actRow = db
    .prepare('SELECT online_seconds_today FROM learning_activities WHERE user_id = ? AND activity_date = ?')
    .get(sid, today);

  const loginLogs = db
    .prepare('SELECT * FROM user_login_logs WHERE user_id = ? ORDER BY id DESC LIMIT 30')
    .all(sid);

  const activityLogs = db
    .prepare('SELECT * FROM student_activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 40')
    .all(sid);

  const dailyStats = db
    .prepare(
      `SELECT activity_date, submission_count, completed_exams_count, total_score_earned,
              ROUND(COALESCE(online_seconds_today, 0) / 60, 1) as online_minutes
       FROM learning_activities
       WHERE user_id = ?
       ORDER BY activity_date DESC LIMIT 14`
    )
    .all(sid);

  return {
    serverTime: new Date(now).toISOString(),
    student: {
      id: studentRow.id,
      username: studentRow.username,
      fullName: studentRow.full_name,
      nickname: studentRow.nickname || studentRow.full_name,
      className: studentRow.class_name || '',
      status: studentRow.status,
      streakDays: studentRow.streak_days || 0,
      bestStreakDays: studentRow.best_streak_days || 0,
      todayOnlineMinutes: Math.round((actRow?.online_seconds_today || 0) / 60),
      totalOnlineMinutes: Math.round((studentRow.total_online_seconds || 0) / 60),
      lastLoginAt: studentRow.last_login_at,
      lastLogoutAt: studentRow.last_logout_at,
      lastSeenAt: live.lastSeenAt,
      isOnline: live.isOnline,
      isTakingExam: live.isTakingExam,
      hasInProgressAttempt: live.hasInProgressAttempt,
      tabVisible: live.tabVisible,
      awaySince: live.awaySince,
      tabSwitchCount: live.tabSwitchCount,
      route: live.route,
      routeLabel: live.routeLabel,
      presence: live.presence,
      liveAttemptId: live.presence?.attemptId || live.activeAttempt?.attemptId || null,
      liveQuestionIndex: live.presence?.questionIndex ?? null,
      liveQuestionNumber: live.presence?.questionNumber ?? null,
      recentTrail: live.recentTrail,
    },
    dashboard,
    attempts,
    activeAttempt,
    loginLogs,
    activityLogs,
    dailyStats,
  };
}
