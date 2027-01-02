require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');

const connectDB = require('./config/db');
const { ensureAdmin, ensureJobs, ensureJobTranslations } = require('./utils/seed');
const { runAutoReports } = require('./utils/reports');
const { uploadsDir } = require('./middleware/upload');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Uploaded photos and documents
app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/jobs', require('./routes/jobs'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', name: 'Util Building 2006 SRL API' }));

app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// Error handler (multer, validation, unexpected errors)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'File is too large', code: 'FILE_TOO_LARGE' });
  }
  if (err && err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({ message: 'Invalid file type', code: 'INVALID_FILE_TYPE' });
  }
  if (err && err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier', code: 'INVALID_ID' });
  }
  console.error('[error]', err);
  res.status(500).json({ message: err && err.message ? err.message : 'Server error' });
});

async function start() {
  try {
    await connectDB();
    await ensureAdmin();
    await ensureJobs();
    await ensureJobTranslations();

    // Hosting platforms (Render, etc.) need the server on 0.0.0.0. Localhost still works.
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Util Building 2006 SRL API running on port ${PORT}`);
    });

    // Automatic payment reports: the 1st (period 16 -> end of month) and the 16th (period 1 -> 15) at 00:05, server time.
    cron.schedule('5 0 1,16 * *', () => {
      runAutoReports().catch((err) => console.error('[auto-reports] failed:', err));
    });
    console.log('Cron scheduled: auto payment reports on day 1 and day 16 at 00:05');
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
