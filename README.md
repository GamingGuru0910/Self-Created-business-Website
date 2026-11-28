# Shororitu Resort — Full-Stack Installable App (PWA + SQLite SQL Server)

A complete working mobile/desktop Progressive Web App (PWA) with a Node.js + Express + SQLite (`shororitu.db`) SQL backend and automatic daily midnight sync (`Asia/Dhaka`).

## Run Locally or Deploy (3 Steps)
1. `npm install`
2. `npm start`
3. Open `http://localhost:3000` (or your HTTPS domain) and click **Install App** to add **Shororitu Resort** to Android, iOS, Windows, or macOS home screens!

## Included Files
- `public/index.html` — Complete Liquid Glass PWA frontend (Dark/Light mode, Six Seasons, Rooms & Official Rates, Digital Guest Pass, Owner SQL Portal).
- `public/manifest.json`, `public/sw.js`, `public/icon-192.png`, `public/icon-512.png` — Installable PWA manifest, offline service worker, and Shororitu Resort app icons.
- `server.js` & `schema.sql` — Express + SQLite SQL database server with automated daily midnight booking status rollover & revenue snapshots.
