import crypto from 'node:crypto';
import { ENV } from '../config/env.mjs';
import { getDb } from '../db/database.mjs';
import { parseUtcDateMs, clearStudentPresence } from './presenceService.mjs';

/**
 * Băm mật khẩu an toàn sử dụng thuật toán Scrypt (tương đương Argon2/Bcrypt về độ an toàn chống brute-force)
 * Định dạng: $scrypt$salt_hex$hash_hex
 */
export function hashPassword(plainPassword) {
  const cleanPwd = String(plainPassword ?? '');
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(cleanPwd, salt, 64).toString('hex');
  return `$scrypt$${salt}$${derivedKey}`;
}

/**
 * Kiểm tra mật khẩu chống tấn công timing-attack (Hỗ trợ cả trường hợp dư khoảng trắng đầu/cuối do bàn phím/autofill)
 */
export function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || !storedHash.startsWith('$scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4) return false;
  const salt = parts[2];
  const hashHex = parts[3];
  const storedBuf = Buffer.from(hashHex, 'hex');

  const rawPwd = String(plainPassword ?? '');
  const candidates = rawPwd.trim() !== rawPwd ? [rawPwd, rawPwd.trim()] : [rawPwd];

  for (const candidate of candidates) {
    const derivedKey = crypto.scryptSync(candidate, salt, 64);
    if (derivedKey.length === storedBuf.length && crypto.timingSafeEqual(derivedKey, storedBuf)) {
      return true;
    }
  }
  return false;
}

/**
 * Tạo JWT Token chuẩn RFC 7519 (HMAC-SHA256)
 */
export function signJwt(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + ENV.JWT_EXPIRES_IN_HOURS * 3600;
  const fullPayload = { ...payload, iat: nowSec, exp: expSec };

  const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  const base64Payload = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const data = `${base64Header}.${base64Payload}`;
  const signature = crypto
    .createHmac('sha256', ENV.JWT_SECRET)
    .update(data)
    .digest('base64url');

  return `${data}.${signature}`;
}

/**
 * Xác thực và giải mã JWT Token
 */
export function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [base64Header, base64Payload, signature] = parts;
  const data = `${base64Header}.${base64Payload}`;
  const expectedSig = crypto
    .createHmac('sha256', ENV.JWT_SECRET)
    .update(data)
    .digest('base64url');

  if (signature !== expectedSig) return null;

  try {
    const payload = JSON.parse(Buffer.from(base64Payload, 'base64url').toString('utf-8'));
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < nowSec) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Tự động gia hạn JWT Token (Sliding Session) nếu thời hạn còn lại nhỏ hơn 60 ngày
 * giúp học sinh đang làm bài hoặc học tập KHÔNG BAO GIỜ bị hết phiên giữa chừng.
 */
export function maybeRefreshJwt(token, user) {
  if (!token || !user) return null;
  const decoded = verifyJwt(token);
  if (!decoded) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const remainingSec = (decoded.exp || 0) - nowSec;
  const sixtyDaysSec = 60 * 24 * 3600;
  if (remainingSec < sixtyDaysSec) {
    return signJwt({
      userId: user.id,
      username: user.username,
      role: user.role,
      fullName: user.fullName,
    });
  }
  return null;
}

/**
 * Đăng nhập bằng username (hoặc Họ tên / Biệt danh) & password
 */
export function loginUser(username, password, clientMeta = {}) {
  const db = getDb();
  const cleanUsername = String(username || '').trim();
  const cleanLower = cleanUsername.toLowerCase();

  let candidates = db.prepare(`
    SELECT u.*, r.name as role_name
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE LOWER(TRIM(u.username)) = LOWER(?)
  `).all(cleanUsername);

  if (candidates.length === 0 && cleanLower) {
    const allUsers = db.prepare(`
      SELECT u.*, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
    `).all();
    candidates = allUsers.filter((u) =>
      [u.username, u.full_name, u.nickname].some(
        (val) => String(val || '').trim().toLowerCase() === cleanLower
      )
    );
  }

  if (candidates.length === 0) {
    throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
  }

  let matchedUser = null;
  let lockedCandidate = null;

  for (const candidate of candidates) {
    if (verifyPassword(password, candidate.password_hash)) {
      if (candidate.status === 'LOCKED') {
        lockedCandidate = candidate;
      } else {
        matchedUser = candidate;
        break;
      }
    }
  }

  if (!matchedUser && lockedCandidate) {
    throw new Error('Tài khoản của bạn đã bị khóa bởi Giáo viên quản trị. Vui lòng liên hệ Giáo viên.');
  }

  if (!matchedUser) {
    throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
  }

  // Ghi nhận thời gian đăng nhập & lịch sử phiên làm việc
  try {
    db.prepare(`
      UPDATE users
      SET last_login_at = datetime('now'),
          last_seen_at = datetime('now'),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(matchedUser.id);

    db.prepare(`
      INSERT INTO user_login_logs (user_id, login_at, last_active_at, ip_address, user_agent, device_type)
      VALUES (?, datetime('now'), datetime('now'), ?, ?, ?)
    `).run(
      matchedUser.id,
      clientMeta.ip || '127.0.0.1',
      clientMeta.userAgent || '',
      clientMeta.deviceType || 'Web'
    );

    db.prepare(`
      INSERT INTO student_activity_logs (user_id, action_type, details, ip_address)
      VALUES (?, 'LOGIN', ?, ?)
    `).run(
      matchedUser.id,
      `Đăng nhập thành công vào hệ thống qua thiết bị ${clientMeta.deviceType || 'Web'}`,
      clientMeta.ip || ''
    );
  } catch (logErr) {
    console.warn('[Login Audit Log Warning]:', logErr.message);
  }

  const token = signJwt({
    userId: matchedUser.id,
    username: matchedUser.username,
    role: matchedUser.role_name,
    fullName: matchedUser.full_name,
  });

  return {
    token,
    user: sanitizeUser(matchedUser),
  };
}

/**
 * Ghi nhận sự kiện Đăng xuất (Logout) của học sinh
 */
export function logoutUser(userId, clientMeta = {}) {
  const db = getDb();
  if (!userId) return;
  try {
    db.prepare(`
      UPDATE users
      SET last_logout_at = datetime('now'),
          last_seen_at = datetime('now'),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(userId);

    // Đóng phiên đăng nhập gần nhất
    const lastSession = db.prepare(`
      SELECT id, login_at FROM user_login_logs
      WHERE user_id = ? AND logout_at IS NULL
      ORDER BY id DESC LIMIT 1
    `).get(userId);

    if (lastSession) {
      db.prepare(`
        UPDATE user_login_logs
        SET logout_at = datetime('now'),
            last_active_at = datetime('now'),
            duration_seconds = MAX(60, CAST((strftime('%s', 'now') - strftime('%s', login_at)) AS INTEGER))
        WHERE id = ?
      `).run(lastSession.id);
    }

    db.prepare(`
      INSERT INTO student_activity_logs (user_id, action_type, details, ip_address)
      VALUES (?, 'LOGOUT', 'Đăng xuất khỏi hệ thống', ?)
    `).run(userId, clientMeta.ip || '');
  } catch (err) {
    console.warn('[Logout Audit Log Warning]:', err.message);
  } finally {
    lastHeartbeatWriteMs.delete(Number(userId));
    clearStudentPresence(userId);
  }
}

const lastHeartbeatWriteMs = new Map();
const HEARTBEAT_MIN_DB_INTERVAL_MS = 8000;
const HEARTBEAT_MAX_DELTA_SECONDS = 90;

/**
 * Ghi nhận tín hiệu nhịp tim (Heartbeat) theo thời gian thực trôi qua
 * (tránh cộng dồn sai khi học sinh chuyển câu nhanh hoặc gọi heartbeat mỗi 10s lúc làm bài)
 */
export function recordHeartbeat(userId, options = {}) {
  const db = getDb();
  const uid = Number(userId);
  if (!uid) return;
  try {
    const nowMs = Date.now();
    const tabVisible = options?.tabVisible !== false;
    const prevMemMs = lastHeartbeatWriteMs.get(uid) || 0;

    if (prevMemMs > 0 && nowMs - prevMemMs < HEARTBEAT_MIN_DB_INTERVAL_MS) {
      return;
    }

    let prevMs = prevMemMs;
    if (!prevMs) {
      const row = db.prepare('SELECT last_seen_at FROM users WHERE id = ?').get(uid);
      prevMs = parseUtcDateMs(row?.last_seen_at);
    }

    let deltaSec = 0;
    if (tabVisible && prevMs > 0) {
      const elapsedSec = Math.round((nowMs - prevMs) / 1000);
      if (elapsedSec >= 1 && elapsedSec <= 180) {
        deltaSec = Math.min(HEARTBEAT_MAX_DELTA_SECONDS, elapsedSec);
      }
    }

    lastHeartbeatWriteMs.set(uid, nowMs);
    const today = new Date(nowMs).toISOString().slice(0, 10);

    // 1. Cập nhật bảng users
    db.prepare(`
      UPDATE users
      SET last_seen_at = datetime('now'),
          total_online_seconds = COALESCE(total_online_seconds, 0) + ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(deltaSec, uid);

    // 2. Cập nhật bảng learning_activities của ngày hôm nay
    if (deltaSec > 0) {
      db.prepare(`
        INSERT INTO learning_activities (user_id, activity_date, online_seconds_today)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, activity_date)
        DO UPDATE SET online_seconds_today = COALESCE(online_seconds_today, 0) + ?,
                      updated_at = datetime('now')
      `).run(uid, today, deltaSec, deltaSec);
    }

    // 3. Cập nhật phiên đăng nhập gần nhất
    const lastSession = db.prepare(`
      SELECT id FROM user_login_logs
      WHERE user_id = ? AND logout_at IS NULL
      ORDER BY id DESC LIMIT 1
    `).get(uid);

    if (lastSession) {
      db.prepare(`
        UPDATE user_login_logs
        SET last_active_at = datetime('now'),
            duration_seconds = COALESCE(duration_seconds, 0) + ?
        WHERE id = ?
      `).run(deltaSec, lastSession.id);
    }
  } catch (err) {
    console.warn('[Heartbeat Log Warning]:', err.message);
  }
}

/**
 * Học sinh tự đăng ký tài khoản (chỉ cần Họ tên, Username, Mật khẩu, Lớp)
 */
export function registerStudent({ fullName, username, password, className, nickname }) {
  const db = getDb();
  const cleanUsername = String(username || '').trim();
  const cleanName = String(fullName || '').trim();
  const cleanPassword = String(password ?? '');

  if (!cleanUsername || cleanUsername.length < 3) {
    throw new Error('Username phải có ít nhất 3 ký tự.');
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
    throw new Error('Username chỉ được chứa chữ cái không dấu, chữ số và dấu gạch dưới.');
  }
  if (!cleanName) {
    throw new Error('Vui lòng nhập họ và tên học sinh.');
  }
  if (!cleanPassword || cleanPassword.trim().length < 6) {
    throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
  }

  const existing = db.prepare('SELECT id FROM users WHERE LOWER(TRIM(username)) = LOWER(?)').get(cleanUsername);
  if (existing) {
    throw new Error('Username này đã được sử dụng. Vui lòng chọn username khác.');
  }

  const rawPwd = cleanPassword.trim();
  const passwordHash = hashPassword(rawPwd);
  const studentRole = db.prepare("SELECT id FROM roles WHERE name = 'STUDENT'").get();
  const roleId = studentRole ? studentRole.id : 2;

  const info = db.prepare(`
    INSERT INTO users (username, password_hash, plain_password, full_name, nickname, class_name, role_id, status, last_login_at, last_seen_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', datetime('now'), datetime('now'))
  `).run(
    cleanUsername,
    passwordHash,
    rawPwd,
    cleanName,
    nickname ? String(nickname).trim() : cleanName,
    className ? String(className).trim() : '12A1',
    roleId
  );

  const newUser = db.prepare(`
    SELECT u.*, r.name as role_name
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE u.id = ?
  `).get(info.lastInsertRowid);

  // Ghi nhật ký đăng ký & phiên login đầu tiên
  try {
    db.prepare(`
      INSERT INTO user_login_logs (user_id, login_at, last_active_at, device_type)
      VALUES (?, datetime('now'), datetime('now'), 'Web')
    `).run(newUser.id);

    db.prepare(`
      INSERT INTO student_activity_logs (user_id, action_type, details)
      VALUES (?, 'REGISTER', 'Học sinh đăng ký tài khoản thành công')
    `).run(newUser.id);
  } catch {}

  const token = signJwt({
    userId: newUser.id,
    username: newUser.username,
    role: newUser.role_name,
    fullName: newUser.full_name,
  });

  return {
    token,
    user: sanitizeUser(newUser),
  };
}

/**
 * Loại bỏ tuyệt đối password_hash trước khi trả về phía client
 */
export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    nickname: user.nickname || user.full_name,
    className: user.class_name,
    role: user.role_name || (user.role_id === 1 ? 'ADMIN' : 'STUDENT'),
    status: user.status,
    plainPassword: user.plain_password || null,
    streakDays: user.streak_days || 0,
    bestStreakDays: user.best_streak_days || 0,
    lastActiveDate: user.last_active_date,
    lastLoginAt: user.last_login_at || null,
    lastLogoutAt: user.last_logout_at || null,
    lastSeenAt: user.last_seen_at || null,
    totalOnlineSeconds: user.total_online_seconds || 0,
    createdAt: user.created_at,
  };
}

