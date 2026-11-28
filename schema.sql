-- Shororitu Resort — Production SQL Database Schema (SQLite / PostgreSQL compatible)

CREATE TABLE IF NOT EXISTS bookings (
  booking_id TEXT PRIMARY KEY,
  guest_name TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  room_id TEXT NOT NULL,
  room_name TEXT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  nights INTEGER NOT NULL,
  guests INTEGER NOT NULL,
  regular_bdt INTEGER NOT NULL,
  total_bdt INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  special_requests TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inquiries (
  inquiry_id TEXT PRIMARY KEY,
  guest_name TEXT NOT NULL,
  contact TEXT NOT NULL,
  topic TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS daily_sync_log (
  sync_date DATE PRIMARY KEY,
  total_bookings INTEGER NOT NULL,
  active_stays INTEGER NOT NULL,
  total_revenue_bdt INTEGER NOT NULL,
  notes TEXT,
  synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_bookings_guest ON bookings(guest_name);
