#!/usr/bin/env node
/**
 * Local Dev Server for testing BIG SHOT MMA Online Mode across two browser tabs!
 * Serves the static game files AND /api/online using the exact same handler as Vercel.
 *
 * Usage:
 *   node online-dev-server.js
 * Then open http://localhost:3000 in two browser tabs!
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const onlineHandler = require("./api/online.js");

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon"
};

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  if (urlObj.pathname === "/api/online") {
    req.query = Object.fromEntries(urlObj.searchParams.entries());
    return onlineHandler(req, res);
  }

  let relPath = decodeURIComponent(urlObj.pathname);
  if (relPath === "/") relPath = "/index.html";
  const filePath = path.normalize(path.join(ROOT, relPath));
  if (!filePath.startsWith(ROOT)) {
    res.statusCode = 403;
    return res.end("Forbidden");
  }

  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.statusCode = 404;
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`\n🥊 BIG SHOT MMA Online Dev Server running at http://localhost:${PORT}`);
  console.log(`   Open TWO tabs to http://localhost:${PORT} to test Public & Private Rooms!\n`);
});
