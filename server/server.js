const http = require('http');
const url  = require('url');
const db   = require('./db');

const PORT = 3000;

// ---------- Утилиты ----------
function json(res, data, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache'
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => resolve(body ? JSON.parse(body) : {}));
  });
}

// ---------- SQL ----------
const upsertResult = db.prepare(`
  INSERT INTO results (user_id, date, score, answers_json)
  VALUES (@userId, @date, @score, @answers)
  ON CONFLICT(user_id, date) DO UPDATE SET
    score = excluded.score,
    answers_json = excluded.answers_json
`);

const getHistory = db.prepare(`
  SELECT date, score FROM results
  WHERE user_id = ?
  ORDER BY date
`);

const getMonthlyStats = db.prepare(`
  SELECT date, score FROM results
  WHERE user_id = ? AND date BETWEEN ? AND ?
`);

// Проверка, проходил ли опрос сегодня
const checkTodayResult = db.prepare(`
  SELECT id FROM results 
  WHERE user_id = ? AND date = ?
`);

// ---------- Сервер ----------
const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);

    if (req.method === 'OPTIONS') {
        return json(res, { ok: true });
    }

    // POST /api/results
    if (req.method === 'POST' && parsed.pathname === '/api/results') {
    const body = await readBody(req);
    const { userId, score, answers } = body;

    if (!userId || typeof score !== 'number') {
      return json(res, { error: 'Нужны userId и score' }, 400);
    }

    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    try {
      upsertResult.run({
        userId: String(userId),
        date,
        score,
        answers: JSON.stringify(answers ?? {})
      });
      json(res, { ok: true, date });
    } catch (e) {
      json(res, { error: e.message }, 500);
    }
    return;
  }

    if (req.method === 'GET' && parsed.pathname === '/api/debug/all') {
        try {
        const allRows = db.prepare('SELECT * FROM results').all();
        return json(res, allRows);
        } catch (e) {
        return json(res, { error: e.message }, 500);
        }
    }

    // GET /api/check/:userId — проверяет, есть ли запись за сегодня
    if (req.method === 'GET' && parsed.pathname.startsWith('/api/check/')) {
        const userId = parsed.pathname.split('/').pop();
        
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        
        const row = checkTodayResult.get(userId, today);
        
        return json(res, { completed: !!row }); // true, если запись есть
    }

  // GET /api/history/:userId
  if (req.method === 'GET' && parsed.pathname.startsWith('/api/history/')) {
    const userId = parsed.pathname.split('/').pop();
    return json(res, getHistory.all(userId));
  }

  // GET /api/stats/:userId?month=YYYY-MM
  if (req.method === 'GET' && parsed.pathname.startsWith('/api/stats/')) {
    const userId = parsed.pathname.split('/').pop();
    const month  = parsed.query.month;

    if (!month) return json(res, { error: 'Нужен ?month=YYYY-MM' }, 400);

    const start = `${month}-01`;
    const end   = `${month}-31`;
    const rows  = getMonthlyStats.all(userId, start, end);

    const groups = { excellent: 0, good: 0, normal: 0, bad: 0, terrible: 0 };
    for (const r of rows) {
      if      (r.score >= 4)  groups.excellent++;
      else if (r.score >= 1)  groups.good++;
      else if (r.score === 0) groups.normal++;
      else if (r.score >= -3) groups.bad++;
      else                    groups.terrible++;
    }

    return json(res, { month, total: rows.length, groups });
  }

  json(res, { error: 'Not found' }, 404);
});

server.listen(PORT, () => {
  console.log(`Server: http://localhost:${PORT}`);
});