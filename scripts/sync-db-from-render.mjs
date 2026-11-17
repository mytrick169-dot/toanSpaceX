import fs from 'node:fs';
import { getDb } from '../src/backend/db/database.mjs';

const BASE_URL = process.env.BASE_URL || 'https://toanspacex.onrender.com';

async function main() {
  const db = getDb();
  const localExams = db.prepare('SELECT COUNT(*) as c FROM exams').get()?.c || 0;
  const localQuestions = db.prepare('SELECT COUNT(*) as c FROM questions').get()?.c || 0;
  console.log(`[Sync Check] Database trên máy: ${localExams} bộ đề (${localQuestions} câu hỏi).`);

  try {
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: process.env.ADMIN_INITIAL_PASSWORD || 'admin123' }),
    });
    if (!loginRes.ok) return;
    const { token } = await loginRes.json();
    if (!token) return;

    const expRes = await fetch(`${BASE_URL}/api/admin/system/export-db`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!expRes.ok) return;

    const remoteExams = Number(expRes.headers.get('x-exam-count') || 0);
    const remoteQuestions = Number(expRes.headers.get('x-question-count') || 0);
    console.log(`[Sync Check] Database trên Cloud Render: ${remoteExams} bộ đề (${remoteQuestions} câu hỏi).`);

    if (remoteExams > localExams || (remoteExams === localExams && remoteQuestions > localQuestions)) {
      const arrayBuf = await expRes.arrayBuffer();
      const buf = Buffer.from(arrayBuf);
      if (buf.length > 100000) {
        fs.writeFileSync('./data/spacexmath.db', buf);
        console.log(`✅ Đã tự động tải ${remoteExams} bộ đề mới nhất từ Cloud Render về máy trước khi đồng bộ GitHub!`);
      }
    } else {
      console.log(`✅ Database trên máy đang mới hơn hoặc đầy đủ hơn (${localExams} bộ đề). Sẽ đẩy bản đầy đủ này lên Cloud!`);
    }
  } catch (err) {
    console.log(`[Sync Info] Bỏ qua bước tải từ Render (${err.message}). Giữ nguyên dữ liệu trên máy.`);
  }
}

main();
