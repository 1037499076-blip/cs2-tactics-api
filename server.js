const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_FILE = path.join(__dirname, 'data.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const name = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext;
    cb(null, name);
  }
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

// Middleware
app.use(cors());
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ limit: '200mb', extended: true }));

// Serve static files (index.html, admin.html, css, js, images etc.)
app.use(express.static(__dirname));

// ===== API: Get data =====
app.get('/api/data', async (req, res) => {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return res.status(404).json({ error: 'data.json not found' });
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(raw);
    res.json(data);
  } catch (e) {
    console.error('GET /api/data error:', e);
    res.status(500).json({ error: e.message });
  }
});

// ===== API: Save data =====
app.post('/api/data', async (req, res) => {
  try {
    const data = req.body;
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ error: 'Invalid data' });
    }
    // Backup before overwriting
    if (fs.existsSync(DATA_FILE)) {
      const backupPath = DATA_FILE + '.bak';
      fs.copyFileSync(DATA_FILE, backupPath);
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    console.log('[SAVE] data.json updated at', new Date().toISOString());
    res.json({ success: true, message: '数据已保存' });
  } catch (e) {
    console.error('POST /api/data error:', e);
    res.status(500).json({ error: e.message });
  }
});

// ===== API: Upload image (multer) =====
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '没有收到文件' });
    }
    const url = '/uploads/' + req.file.filename;
    console.log('[UPLOAD]', req.file.originalname, '->', url);
    res.json({ success: true, url });
  } catch (e) {
    console.error('POST /api/upload error:', e);
    res.status(500).json({ error: e.message });
  }
});

// Serve uploads directory
app.use('/uploads', express.static(UPLOADS_DIR));

// ===== Health check =====
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('  CS2 Tactics API Server');
  console.log('  ======================');
  console.log('  Local:   http://localhost:' + PORT);
  console.log('  Network: http://0.0.0.0:' + PORT);
  console.log('  API:     ' + 'http://0.0.0.0:' + PORT + '/api/data');
  console.log('');
});
