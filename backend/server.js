const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const crypto = require('crypto');

// ── Load .env manually (zero dependencies) ─────────────────
const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf-8')
    .split('\n')
    .forEach((line) => {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2];
      }
    });
}

const app = express();
const PORT = process.env.PORT || 4000;

// ── Security Middleware ────────────────────────────────────
// Helmet-equivalent headers (no extra dependency)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; connect-src 'self';"
  );
  res.setHeader('Permissions-Policy', 'microphone=(self)');
  // Strip server identity
  res.removeHeader('X-Powered-By');
  next();
});

// CORS — only allow our own frontend origins
const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  process.env.FRONTEND_URL,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
].filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      // Allow requests with no origin (curl, server-side, same-origin)
      if (
        !origin ||
        ALLOWED_ORIGINS.includes(origin) ||
        (process.env.VERCEL && origin.endsWith('.vercel.app'))
      ) {
        return cb(null, true);
      }
      cb(new Error('CORS blocked'));
    },
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    maxAge: 86400,
  })
);

app.use(express.json({ limit: '1mb' }));

// ── Rate Limiter (in-memory, simple) ───────────────────────
const rateMap = new Map();
const RATE_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_MAX = 60; // requests per window per IP

function rateLimiter(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress;
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, start: now };

  if (now - entry.start > RATE_WINDOW_MS) {
    entry.count = 1;
    entry.start = now;
  } else {
    entry.count++;
  }

  rateMap.set(ip, entry);
  if (entry.count > RATE_MAX) {
    return res.status(429).json({ error: 'Too many requests. Try again later.' });
  }
  next();
}

app.use(rateLimiter);

// Clean up rate-limit map every 5 minutes
const cleanupTimer = setInterval(() => {
  const cutoff = Date.now() - RATE_WINDOW_MS;
  for (const [ip, entry] of rateMap) {
    if (entry.start < cutoff) rateMap.delete(ip);
  }
}, 5 * 60 * 1000);
if (cleanupTimer.unref) cleanupTimer.unref();

// ── Static Files (uploaded audio) ──────────────────────────
const isVercel = Boolean(process.env.VERCEL);
const uploadsDir = isVercel ? '/tmp/uploads' : path.join(__dirname, 'uploads');
const dataDir = path.join(__dirname, 'data');
[uploadsDir, ...(isVercel ? [] : [dataDir])].forEach((d) => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

app.use('/uploads', express.static(uploadsDir));

const SEED_FILE = path.join(dataDir, 'memories.json');
const MEMORIES_FILE = isVercel ? '/tmp/memories.json' : SEED_FILE;
if (isVercel && !fs.existsSync(MEMORIES_FILE) && fs.existsSync(SEED_FILE)) {
  fs.copyFileSync(SEED_FILE, MEMORIES_FILE);
}

// ── Multer (audio uploads) — strict validation ─────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, _file, cb) => cb(null, `${crypto.randomUUID()}.webm`),
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    // Only allow audio MIME types
    if (file.mimetype.startsWith('audio/')) return cb(null, true);
    cb(new Error('Only audio files are allowed'));
  },
});

// ── Helpers ────────────────────────────────────────────────
function readMemories() {
  try {
    return JSON.parse(fs.readFileSync(MEMORIES_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function writeMemories(memories) {
  fs.writeFileSync(MEMORIES_FILE, JSON.stringify(memories, null, 2), 'utf-8');
}

// Sanitize user input — strip HTML/script tags
function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[<>]/g, '') // strip angle brackets
    .replace(/javascript:/gi, '') // strip JS protocol
    .replace(/on\w+\s*=/gi, '') // strip inline event handlers
    .trim()
    .slice(0, 5000); // cap length
}

const VALID_LANGS = ['te-IN', 'hi-IN', 'en-IN'];
const VALID_CATEGORIES = ['Blessings', 'Recipes', 'Life Stories', 'Check-ins'];

// ── Routes ─────────────────────────────────────────────────

app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AayuSutra API',
    endpoints: ['/api/health', '/api/memories'],
  });
});

// Health — reports key status (NEVER the actual key values)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AayuSutra API',
    version: '1.0.0',
    keys: {
      SPEECH_API_KEY: process.env.SPEECH_API_KEY ? 'set' : 'not set',
      GOOGLE_SPEECH_KEY: process.env.GOOGLE_SPEECH_KEY ? 'set' : 'not set',
      OPENAI_API_KEY: process.env.OPENAI_API_KEY ? 'set' : 'not set',
    },
  });
});

// List all memories (newest first)
app.get('/api/memories', (_req, res) => {
  res.json(readMemories());
});

// Create a memory
app.post('/api/memories', upload.single('audio'), (req, res) => {
  const transcript = sanitize(req.body.transcript);
  if (!transcript) {
    return res.status(400).json({ error: 'Transcript is required' });
  }

  const language = VALID_LANGS.includes(req.body.language)
    ? req.body.language
    : 'en-IN';
  const category = VALID_CATEGORIES.includes(req.body.category)
    ? req.body.category
    : 'Life Stories';

  const memories = readMemories();
  const memory = {
    id: crypto.randomUUID(),
    transcript,
    speaker: sanitize(req.body.speaker) || 'Elder',
    language,
    category,
    audioFile: req.file ? req.file.filename : null,
    createdAt: new Date().toISOString(),
  };

  memories.unshift(memory);
  writeMemories(memories);
  res.status(201).json(memory);
});

// Delete a memory by ID
app.delete('/api/memories/:id', (req, res) => {
  const id = req.params.id;
  // Validate UUID format to prevent path traversal
  if (!/^[\w-]{1,64}$/.test(id)) {
    return res.status(400).json({ error: 'Invalid memory ID' });
  }

  let memories = readMemories();
  const target = memories.find((m) => m.id === id);
  if (!target) return res.status(404).json({ error: 'Memory not found' });

  // Safely remove audio file
  if (target.audioFile) {
    const safeName = path.basename(target.audioFile); // prevent traversal
    const audioPath = path.join(uploadsDir, safeName);
    if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
  }

  memories = memories.filter((m) => m.id !== id);
  writeMemories(memories);
  res.json({ success: true, id });
});

// ── Block everything else ──────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ── Global Error Handler (never leak stack traces) ─────────
app.use((err, _req, res, _next) => {
  console.error('Server error:', err.message);
  res.status(err.status || 500).json({ error: 'Internal server error' });
});

// ── Start ──────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🙏 AayuSutra API running on http://0.0.0.0:${PORT}`);
    console.log(`   Health → http://localhost:${PORT}/api/health`);
    console.log(
      `   SPEECH_API_KEY: ${process.env.SPEECH_API_KEY ? '✅ loaded' : '⚠️ not set'}`
    );
  });
}

module.exports = app;
