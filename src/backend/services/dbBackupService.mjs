import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import { ENV } from '../config/env.mjs';
import { getDb, getResolvedDbPath, resetDbConnection } from '../db/database.mjs';

const MAX_LOCAL_SNAPSHOTS = 15;
let cloudSyncTimer = null;
let cloudSyncInFlight = false;
let lastCloudSyncInfo = {
  lastSyncAt: null,
  lastRestoreAt: null,
  lastError: null,
  status: 'IDLE',
};

export function getBackupDir() {
  const dbPath = getResolvedDbPath();
  const dir = path.join(path.dirname(dbPath), 'backups');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getDatabaseStats(dbObj = null) {
  const db = dbObj || getDb();
  const safeCount = (sql) => {
    try {
      return Number(db.prepare(sql).get()?.c || 0);
    } catch {
      return 0;
    }
  };
  return {
    exams: safeCount("SELECT COUNT(*) as c FROM exams WHERE status != 'TRASHED'"),
    trashedExams: safeCount("SELECT COUNT(*) as c FROM exams WHERE status = 'TRASHED'"),
    totalExams: safeCount('SELECT COUNT(*) as c FROM exams'),
    questions: safeCount('SELECT COUNT(*) as c FROM questions'),
    students: safeCount('SELECT COUNT(*) as c FROM users WHERE role_id = 2'),
    attempts: safeCount('SELECT COUNT(*) as c FROM exam_attempts'),
    lessons: safeCount('SELECT COUNT(*) as c FROM lessons WHERE COALESCE(is_deleted, 0) = 0'),
  };
}

/**
 * Tạo bản chụp sao lưu SQLite an toàn (atomic) vào thư mục data/backups/
 */
export function createLocalSnapshot(reason = 'auto') {
  try {
    const db = getDb();
    const backupDir = getBackupDir();
    const safeReason = String(reason || 'auto').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `spacexmath_${stamp}_${safeReason}.db`;
    const targetPath = path.join(backupDir, fileName);

    try {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      const escaped = targetPath.replace(/'/g, "''");
      db.exec(`VACUUM INTO '${escaped}';`);
    } catch {
      // Fallback copy nếu môi trường SQLite không hỗ trợ VACUUM INTO
      fs.copyFileSync(getResolvedDbPath(), targetPath);
    }

    pruneOldSnapshots(backupDir);
    return {
      fileName,
      fullPath: targetPath,
      size: fs.existsSync(targetPath) ? fs.statSync(targetPath).size : 0,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('[DB Snapshot Warning]:', err.message);
    return null;
  }
}

function pruneOldSnapshots(backupDir) {
  try {
    const files = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('spacexmath_') && f.endsWith('.db'))
      .map((f) => {
        const fullPath = path.join(backupDir, f);
        return { f, fullPath, mtime: fs.statSync(fullPath).mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);

    for (const old of files.slice(MAX_LOCAL_SNAPSHOTS)) {
      try {
        fs.unlinkSync(old.fullPath);
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }
}

export function listLocalSnapshots() {
  try {
    const backupDir = getBackupDir();
    return fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('spacexmath_') && f.endsWith('.db'))
      .map((f) => {
        const fullPath = path.join(backupDir, f);
        const st = fs.statSync(fullPath);
        return {
          fileName: f,
          size: st.size,
          createdAt: st.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

/**
 * Xuất toàn bộ file SQLite nguyên vẹn ra Buffer để tải về hoặc đẩy lên Cloud
 */
export function exportDatabaseBuffer() {
  const db = getDb();
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // ignore
  }
  const stats = getDatabaseStats(db);
  const dbPath = getResolvedDbPath();
  const buffer = fs.readFileSync(dbPath);
  return { buffer, stats, dbPath };
}

/**
 * Xác thực file SQLite hợp lệ trước khi khôi phục (chống ghi đè file hỏng)
 */
function validateSqliteFile(filePath) {
  let testDb = null;
  try {
    testDb = new DatabaseSync(filePath, { readOnly: true });
    const chk = testDb.prepare('PRAGMA integrity_check;').get();
    const status = chk ? Object.values(chk)[0] : '';
    if (String(status).toLowerCase() !== 'ok') {
      throw new Error(`File SQLite không toàn vẹn (${status}).`);
    }
    const tables = testDb
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all()
      .map((r) => r.name);
    for (const reqTable of ['users', 'subjects', 'chapters', 'lessons', 'exams', 'questions']) {
      if (!tables.includes(reqTable)) {
        throw new Error(`File sao lưu thiếu bảng dữ liệu bắt buộc "${reqTable}".`);
      }
    }
    const stats = getDatabaseStats(testDb);
    return stats;
  } finally {
    if (testDb) {
      try {
        testDb.close();
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Khôi phục toàn bộ CSDL từ Buffer file .db đã xác thực (tự chụp backup trước khi thay thế)
 */
export function restoreDatabaseFromBuffer(rawBuffer, reason = 'manual_restore') {
  if (!Buffer.isBuffer(rawBuffer) || rawBuffer.length < 4096) {
    throw new Error('File sao lưu cơ sở dữ liệu không hợp lệ hoặc quá nhỏ.');
  }

  // Hỗ trợ cả file .db thường lẫn file nén .db.gz
  let dbBuf = rawBuffer;
  if (rawBuffer[0] === 0x1f && rawBuffer[1] === 0x8b) {
    dbBuf = zlib.gunzipSync(rawBuffer);
  }

  const magic = dbBuf.subarray(0, 16).toString('utf-8');
  if (!magic.startsWith('SQLite format 3')) {
    throw new Error('Định dạng file không phải cơ sở dữ liệu SQLite (.db) hợp lệ.');
  }

  const backupDir = getBackupDir();
  const tempPath = path.join(backupDir, `_validate_${Date.now()}.db`);
  fs.writeFileSync(tempPath, dbBuf);

  let validatedStats;
  try {
    validatedStats = validateSqliteFile(tempPath);
  } catch (err) {
    try {
      fs.unlinkSync(tempPath);
    } catch {
      // ignore
    }
    throw err;
  }

  // Luôn chụp 1 bản bảo vệ trước khi ghi đè
  createLocalSnapshot(`before_${reason}`);

  const targetDbPath = getResolvedDbPath();
  resetDbConnection();

  try {
    // Xóa các file WAL/SHM cũ nếu còn sót
    for (const suffix of ['-wal', '-shm', '-journal']) {
      if (fs.existsSync(targetDbPath + suffix)) {
        try {
          fs.unlinkSync(targetDbPath + suffix);
        } catch {
          // ignore
        }
      }
    }
    fs.copyFileSync(tempPath, targetDbPath);
  } finally {
    try {
      fs.unlinkSync(tempPath);
    } catch {
      // ignore
    }
  }

  // Mở lại kết nối & chạy migration an toàn
  const db = getDb();
  return {
    stats: getDatabaseStats(db),
    validatedStats,
  };
}

export function restoreFromLocalSnapshot(fileName) {
  const safeName = path.basename(String(fileName || ''));
  if (!safeName.startsWith('spacexmath_') || !safeName.endsWith('.db')) {
    throw new Error('Tên bản sao lưu không hợp lệ.');
  }
  const fullPath = path.join(getBackupDir(), safeName);
  if (!fs.existsSync(fullPath)) {
    throw new Error('Không tìm thấy bản sao lưu này trên máy chủ.');
  }
  const buf = fs.readFileSync(fullPath);
  return restoreDatabaseFromBuffer(buf, 'snapshot');
}

// ============================================================================
// ĐỒNG BỘ SAO LƯU ĐÁM MÂY TỰ ĐỘNG (GITHUB BACKUP BRANCH - MIỄN PHÍ 100%)
// ============================================================================

export function getCloudBackupConfig() {
  let dbToken = '';
  let dbRepo = '';
  let dbBranch = '';
  try {
    const db = getDb();
    const rows = db
      .prepare("SELECT setting_key, setting_value FROM system_settings WHERE setting_key LIKE 'cloud_backup_%'")
      .all();
    for (const r of rows) {
      if (r.setting_key === 'cloud_backup_github_token') dbToken = r.setting_value;
      if (r.setting_key === 'cloud_backup_github_repo') dbRepo = r.setting_value;
      if (r.setting_key === 'cloud_backup_github_branch') dbBranch = r.setting_value;
    }
  } catch {
    // ignore if db not ready yet
  }

  const token = ENV.DB_BACKUP_GITHUB_TOKEN || dbToken || '';
  const repo = dbRepo || ENV.DB_BACKUP_GITHUB_REPO || 'mytrick169-dot/toanSpaceX';
  const branch = dbBranch || ENV.DB_BACKUP_GITHUB_BRANCH || 'db-backup';

  return {
    configured: Boolean(token && repo),
    token,
    repo,
    branch,
    maskedToken: token ? `${token.slice(0, 6)}...${token.slice(-4)}` : '',
  };
}

export function saveCloudBackupConfig({ token, repo, branch }) {
  const db = getDb();
  const upsert = db.prepare(`
    INSERT INTO system_settings (setting_key, setting_value, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')
  `);
  if (token !== undefined && String(token).trim() !== '') {
    upsert.run('cloud_backup_github_token', String(token).trim());
  }
  if (repo !== undefined && String(repo).trim() !== '') {
    upsert.run('cloud_backup_github_repo', String(repo).trim());
  }
  if (branch !== undefined && String(branch).trim() !== '') {
    upsert.run('cloud_backup_github_branch', String(branch).trim());
  }
  return getCloudBackupConfig();
}

async function ensureGithubBranchExists(repo, branch, token) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SpaceXMath-Backup/1.0',
  };

  const refRes = await fetch(`https://api.github.com/repos/${repo}/git/ref/heads/${branch}`, { headers });
  if (refRes.ok) return true;

  // Lấy SHA từ nhánh main/master để tạo nhánh backup riêng (không đụng nhánh main)
  let baseSha = null;
  for (const candidate of ['main', 'master']) {
    const baseRes = await fetch(`https://api.github.com/repos/${repo}/git/ref/heads/${candidate}`, { headers });
    if (baseRes.ok) {
      const baseData = await baseRes.json();
      baseSha = baseData?.object?.sha;
      break;
    }
  }
  if (!baseSha) throw new Error('Không tìm thấy nhánh gốc main/master trên GitHub.');

  const createRes = await fetch(`https://api.github.com/repos/${repo}/git/refs`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha }),
  });
  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Không thể tạo nhánh sao lưu ${branch}: ${errText}`);
  }
  return true;
}

async function githubGetFile(repo, branch, filePath, token) {
  const res = await fetch(
    `https://api.github.com/repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'SpaceXMath-Backup/1.0',
      },
    }
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub GET ${filePath} lỗi (${res.status})`);
  return await res.json();
}

async function githubPutFile(repo, branch, filePath, contentBuffer, message, token) {
  const existing = await githubGetFile(repo, branch, filePath, token);
  const body = {
    message,
    content: contentBuffer.toString('base64'),
    branch,
  };
  if (existing?.sha) body.sha = existing.sha;

  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${filePath}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'SpaceXMath-Backup/1.0',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub PUT ${filePath} lỗi (${res.status}): ${errText}`);
  }
  return await res.json();
}

/**
 * Đẩy bản sao lưu SQLite nén (.db.gz) lên nhánh riêng trên GitHub (không trigger Render redeploy)
 */
export async function pushBackupToCloud(reason = 'auto', force = false) {
  const cfg = getCloudBackupConfig();
  if (!cfg.configured) {
    return { synced: false, skipped: true, reason: 'Chưa cấu hình DB_BACKUP_GITHUB_TOKEN' };
  }
  if (cloudSyncInFlight) {
    return { synced: false, skipped: true, reason: 'Đang có tiến trình đồng bộ khác chạy' };
  }

  cloudSyncInFlight = true;
  lastCloudSyncInfo.status = 'SYNCING';
  try {
    await ensureGithubBranchExists(cfg.repo, cfg.branch, cfg.token);
    const { buffer, stats } = exportDatabaseBuffer();

    // Safety Guard: không bao giờ ghi đè bản Cloud nhiều dữ liệu hơn bằng bản rỗng trừ khi force=true
    if (!force) {
      const remoteMetaFile = await githubGetFile(cfg.repo, cfg.branch, 'backups/meta.json', cfg.token);
      if (remoteMetaFile?.content) {
        try {
          const remoteMeta = JSON.parse(Buffer.from(remoteMetaFile.content, 'base64').toString('utf-8'));
          const remoteWeight = (remoteMeta.stats?.totalExams || 0) * 100 + (remoteMeta.stats?.attempts || 0) * 10;
          const localWeight = (stats.totalExams || 0) * 100 + (stats.attempts || 0) * 10;
          if (remoteWeight > localWeight + 200) {
            console.warn(
              `[Cloud Sync Guard] Bỏ qua ghi đè vì bản Cloud (${remoteMeta.stats?.totalExams} đề) lớn hơn bản hiện tại (${stats.totalExams} đề).`
            );
            lastCloudSyncInfo.status = 'GUARDED';
            return { synced: false, guarded: true, remoteStats: remoteMeta.stats, localStats: stats };
          }
        } catch {
          // ignore corrupt meta
        }
      }
    }

    const gzBuf = zlib.gzipSync(buffer, { level: 9 });
    const meta = {
      updatedAt: new Date().toISOString(),
      reason,
      rawBytes: buffer.length,
      gzipBytes: gzBuf.length,
      stats,
    };

    await githubPutFile(
      cfg.repo,
      cfg.branch,
      'backups/spacexmath.db.gz',
      gzBuf,
      `chore(backup): auto sync db (${stats.totalExams} exams, ${stats.students} students, ${stats.attempts} attempts) [${reason}]`,
      cfg.token
    );
    await githubPutFile(
      cfg.repo,
      cfg.branch,
      'backups/meta.json',
      Buffer.from(JSON.stringify(meta, null, 2), 'utf-8'),
      `chore(backup): update metadata [${reason}]`,
      cfg.token
    );

    lastCloudSyncInfo = {
      ...lastCloudSyncInfo,
      lastSyncAt: meta.updatedAt,
      lastError: null,
      status: 'SYNCED',
    };
    console.log(
      `[Cloud Sync] ✅ Đã sao lưu đám mây (${(gzBuf.length / 1024 / 1024).toFixed(2)} MB gzip, ${stats.totalExams} đề, ${stats.students} HS).`
    );
    return { synced: true, meta };
  } catch (err) {
    lastCloudSyncInfo = {
      ...lastCloudSyncInfo,
      lastError: err.message,
      status: 'ERROR',
    };
    console.warn('[Cloud Sync Warning]:', err.message);
    return { synced: false, error: err.message };
  } finally {
    cloudSyncInFlight = false;
  }
}

/**
 * Khi Server khởi động: Tự động kiểm tra và khôi phục bản DB mới hơn từ Cloud Backup (nếu có)
 */
export async function restoreFromCloudIfNewer() {
  const cfg = getCloudBackupConfig();
  if (!cfg.configured) return { restored: false, skipped: true };

  try {
    const remoteMetaFile = await githubGetFile(cfg.repo, cfg.branch, 'backups/meta.json', cfg.token);
    if (!remoteMetaFile?.content) return { restored: false, reason: 'Chưa có bản backup trên Cloud' };

    const remoteMeta = JSON.parse(Buffer.from(remoteMetaFile.content, 'base64').toString('utf-8'));
    const localStats = getDatabaseStats();

    const remoteScore =
      (remoteMeta.stats?.totalExams || 0) * 1000 +
      (remoteMeta.stats?.questions || 0) * 10 +
      (remoteMeta.stats?.attempts || 0) * 50 +
      (remoteMeta.stats?.students || 0) * 20;
    const localScore =
      (localStats.totalExams || 0) * 1000 +
      (localStats.questions || 0) * 10 +
      (localStats.attempts || 0) * 50 +
      (localStats.students || 0) * 20;

    if (remoteScore <= localScore) {
      console.log(
        `[Cloud Restore] Bản DB hiện tại (${localStats.totalExams} đề, ${localStats.attempts} lượt thi) đã mới nhất.`
      );
      return { restored: false, reason: 'Local DB is up-to-date' };
    }

    // Tải file nén qua raw/blob URL (hỗ trợ file > 1MB vì Contents API giới hạn base64 1MB)
    const blobRes = await fetch(
      `https://api.github.com/repos/${cfg.repo}/contents/backups/spacexmath.db.gz?ref=${encodeURIComponent(cfg.branch)}`,
      {
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          Accept: 'application/vnd.github.raw+json',
          'User-Agent': 'SpaceXMath-Backup/1.0',
        },
      }
    );
    if (!blobRes.ok) throw new Error(`Không tải được backups/spacexmath.db.gz (${blobRes.status})`);

    const gzBuf = Buffer.from(await blobRes.arrayBuffer());
    const result = restoreDatabaseFromBuffer(gzBuf, 'cloud_boot');
    lastCloudSyncInfo.lastRestoreAt = new Date().toISOString();
    console.log(
      `[Cloud Restore] ✅ Đã tự động khôi phục dữ liệu từ Cloud (${result.stats.totalExams} đề, ${result.stats.students} HS, ${result.stats.attempts} lượt thi)!`
    );
    return { restored: true, stats: result.stats };
  } catch (err) {
    console.warn('[Cloud Restore Warning]:', err.message);
    return { restored: false, error: err.message };
  }
}

/**
 * Lên lịch tự động đồng bộ Cloud Backup sau mỗi thao tác ghi dữ liệu (gom sau 12 giây)
 */
export function scheduleCloudBackup(reason = 'mutation') {
  const cfg = getCloudBackupConfig();
  if (!cfg.configured) return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    cloudSyncTimer = null;
    pushBackupToCloud(reason).catch(() => {});
  }, 12000);
}

export function getBackupSystemStatus() {
  const dbPath = getResolvedDbPath();
  const dbSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
  const stats = getDatabaseStats();
  const cloud = getCloudBackupConfig();
  const snapshots = listLocalSnapshots();

  return {
    dbPath,
    dbSize,
    isPersistentDisk: dbPath.startsWith('/var/data') || dbPath.startsWith('/data'),
    stats,
    snapshots,
    cloud: {
      configured: cloud.configured,
      repo: cloud.repo,
      branch: cloud.branch,
      maskedToken: cloud.maskedToken,
      ...lastCloudSyncInfo,
    },
  };
}
