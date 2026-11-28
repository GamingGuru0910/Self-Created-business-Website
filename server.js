const express = require('express');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const cron = require('node-cron');

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER_KEY = process.env.OWNER_API_KEY || 'shororitu-owner-2026';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite SQL Database
const db = new Database(path.join(__dirname, 'shororitu.db'));
db.pragma('journal_mode = WAL');
const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schemaSql);

// Helper: YYYY-MM-DD in Asia/Dhaka (+06:00)
function getDhakaDateISO() {
  const now = new Date(Date.now() + 6 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

// Auto-Daily Sync Function (runs at startup + every day at 00:05 Asia/Dhaka)
function runDailySync(reason = 'Scheduled daily auto-sync') {
  const today = getDhakaDateISO();

  const checkedOut = db.prepare(`
    UPDATE bookings
    SET status = 'Checked-Out'
    WHERE status IN ('Confirmed', 'Checked-In') AND check_out < ?
  `).run(today).changes;

  const checkedIn = db.prepare(`
    UPDATE bookings
    SET status = 'Checked-In'
    WHERE status = 'Confirmed' AND check_in = ?
  `).run(today).changes;

  const stats = db.prepare(`
    SELECT
      COUNT(*) AS total_bookings,
      SUM(CASE WHEN status NOT IN ('Checked-Out', 'Cancelled') THEN 1 ELSE 0 END) AS active_stays,
      COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN total_bdt ELSE 0 END), 0) AS total_revenue_bdt
    FROM bookings
  `).get();

  const notes = (checkedOut + checkedIn) > 0
    ? `${reason}: auto-updated ${checkedIn} check-in(s) and ${checkedOut} check-out(s)`
    : `${reason}: all stay dates up to date`;

  db.prepare(`
    INSERT INTO daily_sync_log (sync_date, total_bookings, active_stays, total_revenue_bdt, notes, synced_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(sync_date) DO UPDATE SET
      total_bookings = excluded.total_bookings,
      active_stays = excluded.active_stays,
      total_revenue_bdt = excluded.total_revenue_bdt,
      notes = excluded.notes,
      synced_at = CURRENT_TIMESTAMP
  `).run(today, stats.total_bookings || 0, stats.active_stays || 0, stats.total_revenue_bdt || 0, notes);

  return { sync_date: today, ...stats, notes };
}

// Schedule automatic daily update at 00:05 Bangladesh Standard Time (Asia/Dhaka)
cron.schedule('5 0 * * *', () => {
  console.log('[Daily SQL Sync]', runDailySync('Midnight automatic daily sync'));
}, { timezone: 'Asia/Dhaka' });

// Run once on server boot
runDailySync('Server startup sync');

// Simple owner auth middleware
function requireOwner(req, res, next) {
  const key = req.headers['x-owner-key'] || req.query.key;
  if (key !== OWNER_KEY) return res.status(401).json({ error: 'Unauthorized owner key' });
  next();
}

// Public API: Submit a guest booking
app.post('/api/bookings', (req, res) => {
  const b = req.body;
  const count = db.prepare('SELECT COUNT(*) AS c FROM bookings').get().c;
  const bookingId = `SR-${new Date().getFullYear()}-${101 + count}`;

  db.prepare(`
    INSERT INTO bookings (
      booking_id, guest_name, guest_phone, room_id, room_name,
      check_in, check_out, nights, guests, regular_bdt, total_bdt, status, special_requests
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
  `).run(
    bookingId, b.guest_name, b.guest_phone, b.room_id, b.room_name,
    b.check_in, b.check_out, b.nights, b.guests, b.regular_bdt, b.total_bdt, b.special_requests || ''
  );

  runDailySync('New booking sync');
  res.status(201).json({ booking_id: bookingId, status: 'Pending' });
});

// Public API: Submit a quick inquiry
app.post('/api/inquiries', (req, res) => {
  const q = req.body;
  const count = db.prepare('SELECT COUNT(*) AS c FROM inquiries').get().c;
  const inquiryId = `INQ-${new Date().getFullYear()}-${String(count + 1).padStart(2, '0')}`;
  db.prepare(`
    INSERT INTO inquiries (inquiry_id, guest_name, contact, topic, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(inquiryId, q.guest_name, q.contact, q.topic || 'General', q.message);
  res.status(201).json({ inquiry_id: inquiryId });
});

// Owner API: View all bookings separately per user
app.get('/api/owner/bookings', requireOwner, (req, res) => {
  const rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all();
  res.json(rows);
});

// Owner API: Update booking status
app.patch('/api/owner/bookings/:id', requireOwner, (req, res) => {
  db.prepare('UPDATE bookings SET status = ? WHERE booking_id = ?').run(req.body.status, req.params.id);
  const summary = runDailySync('Owner status update');
  res.json({ updated: req.params.id, summary });
});

// Owner API: View daily auto-sync history & inquiries
app.get('/api/owner/daily-logs', requireOwner, (req, res) => {
  const logs = db.prepare('SELECT * FROM daily_sync_log ORDER BY sync_date DESC').all();
  const inquiries = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all();
  res.json({ logs, inquiries });
});

app.listen(PORT, () => {
  console.log(`Shororitu Resort SQL Server running at http://localhost:${PORT}`);
});
