import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { ENV } from '../config/env.mjs';
import { getDb, getResolvedDbPath, resetDbConnection } from '../db/database.mjs';

const MAX_LOCAL_SNAPSHOTS = 15;
const ENC_MAGIC = Buffer.from('SXENC1', 'ascii');
let cloudSyncTimer = null;
let cloudSyncInFlight = false;
let pendingCloudChanges = false;
let bootRestoreCompleted = true; // Sẽ bị đặt false nếu boot restore gặp lỗi/timeout khi có cấu hình Cloud
let lastCloudSyncInfo = {
  lastSyncAt: null,
  lastRestoreAt: null,
  lastError: null,
  status: 'IDLE',
  encrypted: true,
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
export function hasPendingCloudChanges() {
  return pendingCloudChanges;
}

export function exportDatabaseBuffer() {
  const db = getDb();
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // ignore
  }
  const stats = getDatabaseStats(db);
  const dbPath = getResolvedDbPath();
  const backupDir = getBackupDir();
  const tmpExport = path.join(backupDir, `_export_${Date.now()}_${process.pid}.db`);
  try {
    const escaped = tmpExport.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escaped}';`);
    const buffer = fs.readFileSync(tmpExport);
    return { buffer, stats, dbPath };
  } catch {
    const buffer = fs.readFileSync(dbPath);
    return { buffer, stats, dbPath };
  } finally {
    try {
      if (fs.existsSync(tmpExport)) fs.unlinkSync(tmpExport);
    } catch {
      // ignore
    }
  }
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

  // Hỗ trợ giải mã AES-256-GCM (SXENC1), file nén .db.gz và file .db thường
  let dbBuf = rawBuffer;
  if (dbBuf.length > ENC_MAGIC.length + 28 && dbBuf.subarray(0, ENC_MAGIC.length).equals(ENC_MAGIC)) {
    dbBuf = decryptBackupBuffer(dbBuf);
  }
  if (dbBuf[0] === 0x1f && dbBuf[1] === 0x8b) {
    dbBuf = zlib.gunzipSync(dbBuf);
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
// ĐỒNG BỘ SAO LƯU ĐÁM MÂY TỰ ĐỘNG (GITHUB GIT DATA API + MÃ HÓA AES-256-GCM)
// - Không bị giới hạn 1 MB như Contents API (hỗ trợ tới 100 MB)
// - Commit nguyên tử (atomic) 1 lần cho cả file DB mã hóa + meta.json
// - Lưu lịch sử phiên bản đầy đủ trên nhánh riêng (không trigger Render deploy)
// ============================================================================

function encryptBackupBuffer(plainBuffer) {
  const key = crypto.createHash('sha256').update(String(ENV.DB_BACKUP_ENCRYPTION_KEY || ENV.JWT_SECRET)).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([ENC_MAGIC, iv, tag, encrypted]);
}

function decryptBackupBuffer(encBuffer) {
  const candidates = Array.from(
    new Set([ENV.DB_BACKUP_ENCRYPTION_KEY, ENV.JWT_SECRET].filter(Boolean))
  );
  const iv = encBuffer.subarray(ENC_MAGIC.length, ENC_MAGIC.length + 12);
  const tag = encBuffer.subarray(ENC_MAGIC.length + 12, ENC_MAGIC.length + 28);
  const ciphertext = encBuffer.subarray(ENC_MAGIC.length + 28);

  let lastErr = null;
  for (const secret of candidates) {
    try {
      const key = crypto.createHash('sha256').update(String(secret)).digest();
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(`Không thể giải mã bản sao lưu (sai khóa DB_BACKUP_ENCRYPTION_KEY/JWT_SECRET): ${lastErr?.message || ''}`);
}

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

  const envToken = ENV.DB_BACKUP_GITHUB_TOKEN || '';
  const token = envToken || dbToken || '';
  const tokenSource = envToken ? 'env' : dbToken ? 'db' : 'none';
  const repo = dbRepo || ENV.DB_BACKUP_GITHUB_REPO || 'mytrick169-dot/toanSpaceX';
  const branch = dbBranch || ENV.DB_BACKUP_GITHUB_BRANCH || 'db-backup';

  return {
    configured: Boolean(token && repo),
    token,
    tokenSource,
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

function ghHeaders(token, accept = 'application/vnd.github+json', extra = {}) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept,
    'User-Agent': 'SpaceXMath-Backup/2.0',
    ...extra,
  };
}

async function githubGetBranchHeadSha(repo, branch, token) {
  const res = await fetch(`https://api.github.com/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`, {
    headers: ghHeaders(token),
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 404 || res.status === 409) return null;
  if (!res.ok) throw new Error(`GitHub GET ref/${branch} lỗi (${res.status})`);
  const data = await res.json();
  return data?.object?.sha || null;
}

async function githubGetTreeMap(repo, commitSha, token) {
  const res = await fetch(`https://api.github.com/repos/${repo}/git/trees/${commitSha}?recursive=1`, {
    headers: ghHeaders(token),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`GitHub GET tree lỗi (${res.status})`);
  const data = await res.json();
  const map = new Map();
  for (const item of data?.tree || []) {
    if (item.type === 'blob') map.set(item.path, item);
  }
  return map;
}

async function githubDownloadBlob(repo, sha, token, timeoutMs = 40000) {
  const res = await fetch(`https://api.github.com/repos/${repo}/git/blobs/${sha}`, {
    headers: ghHeaders(token, 'application/vnd.github.raw+json'),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`GitHub GET blob lỗi (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

async function githubCreateBlob(repo, contentBuffer, token, timeoutMs = 45000) {
  const res = await fetch(`https://api.github.com/repos/${repo}/git/blobs`, {
    method: 'POST',
    headers: ghHeaders(token, 'application/vnd.github+json', { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ content: contentBuffer.toString('base64'), encoding: 'base64' }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub POST blob lỗi (${res.status}): ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.sha;
}

function computeStatsScore(stats = {}) {
  return (
    (stats.totalExams || 0) * 1000 +
    (stats.questions || 0) * 10 +
    (stats.attempts || 0) * 50 +
    (stats.students || 0) * 20
  );
}

/**
 * Đẩy bản sao lưu SQLite nén & mã hóa (.db.gz.enc) lên nhánh riêng trên GitHub bằng Git Data API
 */
export async function pushBackupToCloud(reason = 'auto', force = false) {
  const cfg = getCloudBackupConfig();
  if (!cfg.configured) {
    return { synced: false, skipped: true, reason: 'Chưa cấu hình DB_BACKUP_GITHUB_TOKEN' };
  }
  if (!force && !bootRestoreCompleted) {
    return {
      synced: false,
      skipped: true,
      guarded: true,
      reason: 'Chưa hoàn tất kiểm tra khôi phục Cloud lúc khởi động nên tạm chặn ghi đè để bảo vệ dữ liệu.',
    };
  }
  if (cloudSyncInFlight) {
    pendingCloudChanges = true;
    return { synced: false, skipped: true, reason: 'Đang có tiến trình đồng bộ khác chạy' };
  }

  cloudSyncInFlight = true;
  lastCloudSyncInfo.status = 'SYNCING';
  try {
    const { buffer, stats } = exportDatabaseBuffer();
    const headSha = await githubGetBranchHeadSha(cfg.repo, cfg.branch, cfg.token);

    // Safety Guard: không bao giờ ghi đè bản Cloud nhiều dữ liệu hơn bằng bản rỗng/cũ trừ khi force=true
    if (!force && headSha) {
      try {
        const treeMap = await githubGetTreeMap(cfg.repo, headSha, cfg.token);
        const metaItem = treeMap.get('backups/meta.json');
        if (metaItem?.sha) {
          const metaBuf = await githubDownloadBlob(cfg.repo, metaItem.sha, cfg.token, 15000);
          const remoteMeta = JSON.parse(metaBuf.toString('utf-8'));
          const remoteWeight = computeStatsScore(remoteMeta.stats);
          const localWeight = computeStatsScore(stats);
          if (remoteWeight > localWeight + 1500) {
            console.warn(
              `[Cloud Sync Guard] Bỏ qua ghi đè vì bản Cloud (${remoteMeta.stats?.totalExams} đề, ${remoteMeta.stats?.attempts} lượt) lớn hơn bản hiện tại (${stats.totalExams} đề, ${stats.attempts} lượt).`
            );
            lastCloudSyncInfo.status = 'GUARDED';
            lastCloudSyncInfo.lastError = `Đã chặn ghi đè vì bản Cloud (${remoteMeta.stats?.totalExams} đề) nhiều dữ liệu hơn máy chủ hiện tại (${stats.totalExams} đề).`;
            return { synced: false, guarded: true, remoteStats: remoteMeta.stats, localStats: stats };
          }
        }
      } catch {
        // ignore corrupt meta
      }
    }

    const gzBuf = zlib.gzipSync(buffer, { level: 6 });
    const encBuf = encryptBackupBuffer(gzBuf);
    const meta = {
      version: 2,
      encrypted: true,
      file: 'backups/spacexmath.db.gz.enc',
      updatedAt: new Date().toISOString(),
      reason,
      rawBytes: buffer.length,
      gzipBytes: gzBuf.length,
      encryptedBytes: encBuf.length,
      sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
      stats,
    };

    const [dbBlobSha, metaBlobSha, readmeBlobSha] = await Promise.all([
      githubCreateBlob(cfg.repo, encBuf, cfg.token, 55000),
      githubCreateBlob(cfg.repo, Buffer.from(JSON.stringify(meta, null, 2), 'utf-8'), cfg.token, 15000),
      githubCreateBlob(
        cfg.repo,
        Buffer.from('# Space X Math Encrypted Database Backup\nNhánh này chứa bản sao lưu SQLite đã mã hóa AES-256-GCM tự động. Không chỉnh sửa thủ công.\n', 'utf-8'),
        cfg.token,
        15000
      ),
    ]);

    // Tạo orphan tree gọn sạch chỉ chứa 3 file backup
    const treeRes = await fetch(`https://api.github.com/repos/${cfg.repo}/git/trees`, {
      method: 'POST',
      headers: ghHeaders(cfg.token, 'application/vnd.github+json', { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        tree: [
          { path: 'README.md', mode: '100644', type: 'blob', sha: readmeBlobSha },
          { path: 'backups/meta.json', mode: '100644', type: 'blob', sha: metaBlobSha },
          { path: 'backups/spacexmath.db.gz.enc', mode: '100644', type: 'blob', sha: dbBlobSha },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!treeRes.ok) throw new Error(`GitHub POST tree lỗi (${treeRes.status}): ${(await treeRes.text()).slice(0, 200)}`);
    const treeData = await treeRes.json();

    const commitRes = await fetch(`https://api.github.com/repos/${cfg.repo}/git/commits`, {
      method: 'POST',
      headers: ghHeaders(cfg.token, 'application/vnd.github+json', { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        message: `backup: ${stats.totalExams} exams, ${stats.questions} qs, ${stats.students} students, ${stats.attempts} attempts [${reason}]`,
        tree: treeData.sha,
        parents: headSha ? [headSha] : [],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!commitRes.ok) throw new Error(`GitHub POST commit lỗi (${commitRes.status}): ${(await commitRes.text()).slice(0, 200)}`);
    const commitData = await commitRes.json();

    if (headSha) {
      const patchRes = await fetch(`https://api.github.com/repos/${cfg.repo}/git/refs/heads/${encodeURIComponent(cfg.branch)}`, {
        method: 'PATCH',
        headers: ghHeaders(cfg.token, 'application/vnd.github+json', { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ sha: commitData.sha, force: false }),
        signal: AbortSignal.timeout(20000),
      });
      if (!patchRes.ok) throw new Error(`GitHub PATCH ref lỗi (${patchRes.status}): ${(await patchRes.text()).slice(0, 200)}`);
    } else {
      const refRes = await fetch(`https://api.github.com/repos/${cfg.repo}/git/refs`, {
        method: 'POST',
        headers: ghHeaders(cfg.token, 'application/vnd.github+json', { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ ref: `refs/heads/${cfg.branch}`, sha: commitData.sha }),
        signal: AbortSignal.timeout(20000),
      });
      if (!refRes.ok) throw new Error(`GitHub POST ref lỗi (${refRes.status}): ${(await refRes.text()).slice(0, 200)}`);
    }

    pendingCloudChanges = false;
    lastCloudSyncInfo = {
      ...lastCloudSyncInfo,
      lastSyncAt: meta.updatedAt,
      lastError: null,
      status: 'SYNCED',
      encrypted: true,
    };
    console.log(
      `[Cloud Sync] ✅ Đã sao lưu mã hóa AES-256-GCM (${(encBuf.length / 1024 / 1024).toFixed(2)} MB, ${stats.totalExams} đề, ${stats.students} HS, ${stats.attempts} lượt).`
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
 * Khi Server khởi động (hoặc khi Admin bấm khôi phục): Tải & khôi phục bản DB mới hơn từ Cloud Backup
 */
export async function restoreFromCloudIfNewer(force = false) {
  const cfg = getCloudBackupConfig();
  if (!cfg.configured) {
    bootRestoreCompleted = true;
    return { restored: false, skipped: true, reason: 'Chưa cấu hình DB_BACKUP_GITHUB_TOKEN' };
  }

  bootRestoreCompleted = false;
  try {
    const headSha = await githubGetBranchHeadSha(cfg.repo, cfg.branch, cfg.token);
    if (!headSha) {
      bootRestoreCompleted = true;
      return { restored: false, reason: 'Chưa có nhánh sao lưu db-backup trên GitHub' };
    }

    const treeMap = await githubGetTreeMap(cfg.repo, headSha, cfg.token);
    const metaItem = treeMap.get('backups/meta.json');
    if (!metaItem?.sha) {
      bootRestoreCompleted = true;
      return { restored: false, reason: 'Chưa có backups/meta.json trên Cloud' };
    }

    const metaBuf = await githubDownloadBlob(cfg.repo, metaItem.sha, cfg.token, 15000);
    const remoteMeta = JSON.parse(metaBuf.toString('utf-8'));
    const localStats = getDatabaseStats();

    const remoteScore = computeStatsScore(remoteMeta.stats);
    const localScore = computeStatsScore(localStats);

    if (!force && remoteScore < localScore) {
      bootRestoreCompleted = true;
      console.log(
        `[Cloud Restore] Bản DB hiện tại (${localStats.totalExams} đề, ${localStats.attempts} lượt) mới hơn Cloud (${remoteMeta.stats?.totalExams} đề).`
      );
      return { restored: false, reason: 'Local DB has more data than Cloud' };
    }
    if (!force && remoteScore === localScore) {
      // Nếu cùng số lượng, chỉ bỏ qua khi khớp sha256 hoặc local mới hơn remoteMeta.updatedAt
      const localMtime = fs.existsSync(getResolvedDbPath()) ? fs.statSync(getResolvedDbPath()).mtimeMs : 0;
      const remoteTime = remoteMeta.updatedAt ? Date.parse(remoteMeta.updatedAt) : 0;
      if (!remoteTime || localMtime >= remoteTime) {
        bootRestoreCompleted = true;
        console.log(`[Cloud Restore] Bản DB hiện tại (${localStats.totalExams} đề, ${localStats.attempts} lượt) đã mới nhất.`);
        return { restored: false, reason: 'Local DB is up-to-date' };
      }
    }

    const dbBlobItem = treeMap.get('backups/spacexmath.db.gz.enc') || treeMap.get('backups/spacexmath.db.gz');
    if (!dbBlobItem?.sha) {
      bootRestoreCompleted = true;
      throw new Error('Không tìm thấy file DB sao lưu trong nhánh Cloud.');
    }

    const rawBuf = await githubDownloadBlob(cfg.repo, dbBlobItem.sha, cfg.token, 40000);
    const result = restoreDatabaseFromBuffer(rawBuf, force ? 'cloud_manual' : 'cloud_boot');
    bootRestoreCompleted = true;
    lastCloudSyncInfo.lastRestoreAt = new Date().toISOString();
    lastCloudSyncInfo.lastError = null;
    lastCloudSyncInfo.status = 'RESTORED';
    console.log(
      `[Cloud Restore] ✅ Đã khôi phục dữ liệu từ Cloud (${result.stats.totalExams} đề, ${result.stats.questions} câu, ${result.stats.students} HS, ${result.stats.attempts} lượt)!`
    );
    return { restored: true, stats: result.stats };
  } catch (err) {
    lastCloudSyncInfo.lastError = err.message;
    console.warn('[Cloud Restore Warning]:', err.message);
    return { restored: false, error: err.message };
  }
}

/**
 * Lên lịch tự động đồng bộ Cloud Backup sau mỗi thao tác ghi dữ liệu (gom sau 4 giây, ưu tiên ngay cho upload/submit)
 */
export function scheduleCloudBackup(reason = 'mutation', immediate = false) {
  pendingCloudChanges = true;
  const cfg = getCloudBackupConfig();
  if (!cfg.configured) return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  const delay = immediate ? 800 : 4000;
  cloudSyncTimer = setTimeout(() => {
    cloudSyncTimer = null;
    pushBackupToCloud(reason).catch(() => {});
  }, delay);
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
    isProduction: process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER),
    pendingCloudChanges,
    bootRestoreCompleted,
    stats,
    snapshots,
    cloud: {
      configured: cloud.configured,
      tokenSource: cloud.tokenSource,
      repo: cloud.repo,
      branch: cloud.branch,
      maskedToken: cloud.maskedToken,
      ...lastCloudSyncInfo,
    },
  };
}
