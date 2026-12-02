import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createSeedDatabase } from './src/data/seed';
import { Announcement, AppDatabase, AttendanceRecord, Employee, KopSettings } from './src/types';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function ensureDb(): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as AppDatabase;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function writeDb(db: AppDatabase): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const updated: AppDatabase = {
    ...db,
    lastUpdated: new Date().toISOString(),
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

const sseClients = new Set<express.Response>();

function broadcastUpdate(db: AppDatabase) {
  const payload = `data: ${JSON.stringify({ lastUpdated: db.lastUpdated })}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Real-time SSE stream for multi-device updates
  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ connected: true })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.get('/api/db', (_req, res) => {
    res.json(ensureDb());
  });

  app.post('/api/db/employees/upsert', (req, res) => {
    const emp = req.body as Employee;
    if (!emp || !emp.id) return res.status(400).json({ error: 'Invalid employee payload' });
    const db = ensureDb();
    const idx = db.employees.findIndex((e) => e.id === emp.id);
    if (idx >= 0) db.employees[idx] = emp;
    else db.employees.push(emp);
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  app.post('/api/db/employees/bulk', (req, res) => {
    const { employees } = req.body as { employees: Employee[] };
    if (!Array.isArray(employees)) return res.status(400).json({ error: 'Invalid employees list' });
    const db = ensureDb();
    const map = new Map(db.employees.map((e) => [e.id, e]));
    employees.forEach((emp) => {
      if (emp && emp.id) map.set(emp.id, emp);
    });
    db.employees = Array.from(map.values());
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  app.post('/api/db/employees/delete', (req, res) => {
    const { id } = req.body as { id: string };
    const db = ensureDb();
    db.employees = db.employees.filter((e) => e.id !== id);
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  app.post('/api/db/attendance/upsert', (req, res) => {
    const record = req.body as AttendanceRecord;
    if (!record || !record.id) return res.status(400).json({ error: 'Invalid attendance payload' });
    const db = ensureDb();
    const idx = db.attendance.findIndex((a) => a.id === record.id);
    if (idx >= 0) db.attendance[idx] = record;
    else db.attendance.unshift(record);
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  app.post('/api/db/attendance/delete', (req, res) => {
    const { id } = req.body as { id: string };
    const db = ensureDb();
    db.attendance = db.attendance.filter((a) => a.id !== id);
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  app.post('/api/db/announcements/upsert', (req, res) => {
    const ann = req.body as Announcement;
    if (!ann || !ann.id) return res.status(400).json({ error: 'Invalid announcement payload' });
    const db = ensureDb();
    const idx = db.announcements.findIndex((a) => a.id === ann.id);
    if (idx >= 0) db.announcements[idx] = ann;
    else db.announcements.unshift(ann);
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  app.post('/api/db/announcements/delete', (req, res) => {
    const { id } = req.body as { id: string };
    const db = ensureDb();
    db.announcements = db.announcements.filter((a) => a.id !== id);
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  app.post('/api/db/settings', (req, res) => {
    const settings = req.body as KopSettings;
    const db = ensureDb();
    db.settings = settings;
    const saved = writeDb(db);
    broadcastUpdate(saved);
    res.json(saved);
  });

  // Image proxy helper for PDF logo embedding
  app.get('/api/image-proxy', async (req, res) => {
    const url = req.query.url;
    if (typeof url !== 'string' || !url.startsWith('https://')) {
      return res.status(400).send('Invalid URL');
    }
    try {
      const response = await fetch(url);
      if (!response.ok) return res.status(502).send('Failed to fetch image');
      const contentType = response.headers.get('content-type') || 'image/png';
      const buffer = Buffer.from(await response.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(502).send('Proxy error');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIPRESENSI server running on http://localhost:${PORT}`);
  });
}

startServer();
