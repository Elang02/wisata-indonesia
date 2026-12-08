/**
 * NusantaraGo - Sprint 5 - Squad 3 (Issue #23)
 * Server HTTP lokal tanpa dependensi eksternal (Node.js built-in http/fs/path)
 * Port default: 3005 (agar tidak bentrok dengan kpi-app di port 3000)
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { PACKAGES } = require("./data");
const { PROFILES, rankOptions, calculateBundlePricing } = require("./spk-engine");

const PORT = Number(process.env.PORT || 3005);
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const BUNDLES_FILE = path.join(DATA_DIR, "saved_bundles.json");
const PACKAGES_FILE = path.join(DATA_DIR, "packages_state.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function ensureStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(BUNDLES_FILE)) {
    fs.writeFileSync(BUNDLES_FILE, "[]", "utf8");
  }
  if (!fs.existsSync(PACKAGES_FILE)) {
    fs.writeFileSync(PACKAGES_FILE, JSON.stringify(PACKAGES, null, 2), "utf8");
  }
}

function loadPackages() {
  ensureStore();
  try {
    return JSON.parse(fs.readFileSync(PACKAGES_FILE, "utf8"));
  } catch {
    return structuredClone(PACKAGES);
  }
}

function savePackages(pkgs) {
  ensureStore();
  fs.writeFileSync(PACKAGES_FILE, JSON.stringify(pkgs, null, 2), "utf8");
}

function loadBundles() {
  ensureStore();
  try {
    return JSON.parse(fs.readFileSync(BUNDLES_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveBundles(list) {
  ensureStore();
  fs.writeFileSync(BUNDLES_FILE, JSON.stringify(list, null, 2), "utf8");
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error("Payload terlalu besar"));
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("JSON tidak valid"));
      }
    });
    req.on("error", reject);
  });
}

function handleApi(req, res, urlPath) {
  if (req.method === "GET" && urlPath === "/api/packages") {
    return sendJson(res, 200, { packages: loadPackages(), profiles: PROFILES });
  }

  if (req.method === "GET" && urlPath === "/api/bundles") {
    return sendJson(res, 200, { bundles: loadBundles() });
  }

  if (req.method === "POST" && urlPath === "/api/spk/rank") {
    return readBody(req)
      .then((body) => {
        const pkgs = loadPackages();
        const pkg = pkgs.find((p) => p.package_id === body.package_id) || pkgs[0];
        const weights = body.weights || (PROFILES[body.profile] && PROFILES[body.profile].weights) || PROFILES.seimbang.weights;
        const ranked = rankOptions(pkg.options, weights);
        sendJson(res, 200, { package_id: pkg.package_id, ranked });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
  }

  if (req.method === "POST" && urlPath === "/api/bundles/calculate") {
    return readBody(req)
      .then((body) => {
        const pkgs = loadPackages();
        const pkg = pkgs.find((p) => p.package_id === body.package_id);
        if (!pkg) return sendJson(res, 404, { error: "Paket tidak ditemukan" });
        const opt = pkg.options.find((o) => o.option_id === body.option_id) || pkg.options[0];
        const pricing = calculateBundlePricing(pkg, opt, body.pax, body.trip_type);
        sendJson(res, 200, { package_id: pkg.package_id, option_id: opt.option_id, pricing });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
  }

  if (req.method === "POST" && urlPath === "/api/bundles") {
    return readBody(req)
      .then((body) => {
        const pkgs = loadPackages();
        const pkg = pkgs.find((p) => p.package_id === body.package_id);
        if (!pkg) return sendJson(res, 404, { error: "Paket tidak ditemukan" });
        const opt = pkg.options.find((o) => o.option_id === body.option_id);
        if (!opt) return sendJson(res, 404, { error: "Opsi penginapan tidak ditemukan" });

        const pricing = calculateBundlePricing(pkg, opt, body.pax, body.trip_type);
        if (!pricing.has_stock) {
          return sendJson(res, 409, { error: "Stok kamar tidak mencukupi untuk jumlah kamar yang dibutuhkan." });
        }

        const record = {
          booking_code: "NG-B5-" + Date.now().toString(36).toUpperCase().slice(-6),
          created_at: new Date().toISOString(),
          package_id: pkg.package_id,
          package_title: pkg.title,
          option_id: opt.option_id,
          accommodation_name: opt.accommodation_name,
          room_name: opt.room_name,
          tier: opt.tier,
          departure_date: body.departure_date || "2026-12-15",
          profile_used: body.profile_used || "seimbang",
          ...pricing,
        };
        const list = loadBundles();
        list.unshift(record);
        saveBundles(list.slice(0, 30));
        sendJson(res, 201, { bundle: record });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
  }

  if (req.method === "PUT" && urlPath === "/api/packages") {
    return readBody(req)
      .then((body) => {
        if (!Array.isArray(body.packages)) {
          return sendJson(res, 400, { error: "Field packages wajib berupa array" });
        }
        savePackages(body.packages);
        sendJson(res, 200, { ok: true, packages: body.packages });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
  }

  if (req.method === "POST" && urlPath === "/api/packages/reset") {
    const fresh = structuredClone(PACKAGES);
    savePackages(fresh);
    return sendJson(res, 200, { ok: true, packages: fresh });
  }

  if (req.method === "DELETE" && urlPath.startsWith("/api/bundles/")) {
    const code = decodeURIComponent(urlPath.slice("/api/bundles/".length));
    const list = loadBundles();
    const next = list.filter((b) => b.booking_code !== code);
    saveBundles(next);
    return sendJson(res, 200, { ok: true, bundles: next });
  }

  return sendJson(res, 404, { error: "Endpoint tidak ditemukan" });
}

function createServer() {
  return http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    if (cleanUrl.startsWith("/api/")) {
      return handleApi(req, res, cleanUrl);
    }

    const rel = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
    const safePath = path.normalize(path.join(ROOT_DIR, rel));
    if (!safePath.startsWith(ROOT_DIR)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }

    fs.readFile(safePath, (err, content) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("Not Found");
      }
      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      res.end(content);
    });
  });
}

if (require.main === module) {
  ensureStore();
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`NusantaraGo Bundling Homestay (Sprint 5 - Issue #23) berjalan di http://localhost:${PORT}`);
  });
}

module.exports = { createServer };
