import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { OAuth2Client } from "google-auth-library";
import crypto from "crypto";
import { execFile } from "child_process";
import Database from "better-sqlite3";

// Database Setup
const dbPath = path.join(process.cwd(), "engine_rust", "anubis.db");
let db: any = null;
try {
  if (process.env.NODE_ENV !== 'test') {
    db = new Database(dbPath);
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          auth_type TEXT NOT NULL,
          encrypted_token TEXT,
          iv TEXT,
          password TEXT
      );
      CREATE TABLE IF NOT EXISTS system_settings (
          key TEXT PRIMARY KEY,
          value TEXT
      );
      CREATE TABLE IF NOT EXISTS blacklist_urls (url TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS blacklist_emails (email TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS stats (
          key TEXT PRIMARY KEY,
          value INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS vision_scans (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          filename TEXT NOT NULL,
          is_suspicious INTEGER NOT NULL DEFAULT 0,
          vision_score REAL NOT NULL DEFAULT 0,
          confidence REAL NOT NULL DEFAULT 0,
          tags TEXT,
          diagnostics TEXT,
          scanned_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS email_image_alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sender_email TEXT NOT NULL,
          subject TEXT DEFAULT '',
          image_filename TEXT NOT NULL,
          vision_score REAL NOT NULL DEFAULT 0,
          confidence REAL NOT NULL DEFAULT 0,
          tags TEXT,
          is_suspicious INTEGER NOT NULL DEFAULT 0,
          action_taken TEXT DEFAULT 'none',
          created_at TEXT DEFAULT (datetime('now')),
          dismissed INTEGER NOT NULL DEFAULT 0
      );
    `);

    // Ensure Encryption Key exists
    const encKeyRow = db.prepare("SELECT value FROM system_settings WHERE key = 'ENCRYPTION_KEY'").get();
    if (!encKeyRow) {
      const generatedKey = crypto.randomBytes(16).toString("hex"); // 32 characters
      db.prepare("INSERT INTO system_settings (key, value) VALUES ('ENCRYPTION_KEY', ?)").run(generatedKey);
    }
    
    // Ensure stats exist
    const statsKeys = ['phish_detected', 'phish_image_detected', 'emails_trashed'];
    for (const k of statsKeys) {
        db.prepare("INSERT OR IGNORE INTO stats (key, value) VALUES (?, 0)").run(k);
    }
  }
} catch (e) {
  console.log("DB init error:", e);
}

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '20mb' }));

// Helper to get settings
function getSetting(key: string): string {
  if (!db) return "";
  const row = db.prepare("SELECT value FROM system_settings WHERE key = ?").get(key);
  return row ? row.value : "";
}

// Helper to set settings
function setSetting(key: string, value: string) {
  if (!db) return;
  db.prepare("INSERT INTO system_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}

// API Routes
app.get("/api/settings", (req, res) => {
  res.json({
    googleClientId: getSetting("GOOGLE_CLIENT_ID"),
    hasGoogleClientSecret: !!getSetting("GOOGLE_CLIENT_SECRET"),
    encryptionKey: getSetting("ENCRYPTION_KEY")
  });
});

app.post("/api/settings", (req, res) => {
  const { googleClientId, googleClientSecret } = req.body;
  if (googleClientId) setSetting("GOOGLE_CLIENT_ID", googleClientId);
  if (googleClientSecret) setSetting("GOOGLE_CLIENT_SECRET", googleClientSecret);
  res.json({ success: true });
});

app.get("/api/status", (req, res) => {
  if (!db) {
    return res.json({
      status: "online", 
      engine: "Anubis Core v2 (Test Mode)",
      monitoring: true,
      stats: { phishDetected: 0, phishImageDetected: 0, emailsTrashed: 0, lastCheck: "now" }
    });
  }
  
  const statsRows = db.prepare("SELECT key, value FROM stats").all();
  const stats: any = {};
  for (const r of statsRows) {
    stats[r.key] = r.value;
  }
  
  res.json({ 
    status: "online", 
    engine: "Anubis Core v2 (Rust-Ready Hybrid)",
    monitoring: true,
    stats: {
      phishDetected: stats.phish_detected || 0,
      phishImageDetected: stats.phish_image_detected || 0,
      emailsTrashed: stats.emails_trashed || 0,
      lastCheck: new Date().toISOString()
    }
  });
});

// Blacklist URLs
app.get("/api/blacklist/urls", (req, res) => {
  if (!db) return res.json([]);
  const rows = db.prepare("SELECT url FROM blacklist_urls").all();
  res.json(rows.map((r: any) => r.url));
});
app.post("/api/blacklist/urls", (req, res) => {
  const { url } = req.body;
  if (url && db) db.prepare("INSERT OR IGNORE INTO blacklist_urls (url) VALUES (?)").run(url);
  res.json({ success: true });
});
app.delete("/api/blacklist/urls/:url", (req, res) => {
  if (db) db.prepare("DELETE FROM blacklist_urls WHERE url = ?").run(req.params.url);
  res.json({ success: true });
});

// Blacklist Emails
app.get("/api/blacklist/emails", (req, res) => {
  if (!db) return res.json([]);
  const rows = db.prepare("SELECT email FROM blacklist_emails").all();
  res.json(rows.map((r: any) => r.email));
});
app.post("/api/blacklist/emails", (req, res) => {
  const { email } = req.body;
  if (email && db) db.prepare("INSERT OR IGNORE INTO blacklist_emails (email) VALUES (?)").run(email);
  res.json({ success: true });
});
app.delete("/api/blacklist/emails/:email", (req, res) => {
  if (db) db.prepare("DELETE FROM blacklist_emails WHERE email = ?").run(req.params.email);
  res.json({ success: true });
});

// OAuth2 Routes
app.get("/api/auth/google/url", (req, res) => {
  const clientId = getSetting("GOOGLE_CLIENT_ID");
  const clientSecret = getSetting("GOOGLE_CLIENT_SECRET");

  if (!clientId || !clientSecret) {
    return res.status(400).json({ error: "Missing Google OAuth credentials in settings." });
  }

  const oauth2Client = new OAuth2Client(
    clientId,
    clientSecret,
    "http://localhost:3000/api/auth/google/callback"
  );

  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://mail.google.com/", "https://www.googleapis.com/auth/userinfo.email"],
    prompt: "consent", // Force consent to get refresh token
  });
  res.json({ url });
});

app.get("/api/auth/google/callback", async (req, res) => {
  try {
    const code = req.query.code as string;
    if (!code) return res.status(400).send("No code provided. Please try again.");

    const clientId = getSetting("GOOGLE_CLIENT_ID");
    const clientSecret = getSetting("GOOGLE_CLIENT_SECRET");
    const encryptionKey = getSetting("ENCRYPTION_KEY") || "01234567890123456789012345678901";

    if (!clientId || !clientSecret) {
      return res.status(400).send("Missing Google OAuth credentials in settings.");
    }

    const oauth2Client = new OAuth2Client(
      clientId,
      clientSecret,
      "http://localhost:3000/api/auth/google/callback"
    );

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    
    // Get user email
    const userInfo = await oauth2Client.request({ url: 'https://www.googleapis.com/oauth2/v2/userinfo' });
    const email = (userInfo.data as any).email;

    if (!tokens.refresh_token) {
      return res.status(400).send("No refresh token. Go to your Google Account -> Security -> Third-party apps with account access, remove Anubis Engine, and try logging in again to force a new refresh token.");
    }

    // Encrypt the refresh token
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", Buffer.from(encryptionKey), iv);
    let encrypted = cipher.update(tokens.refresh_token, "utf8", "base64");
    encrypted += cipher.final("base64");
    const authTag = cipher.getAuthTag().toString("base64");

    const ivAndTag = iv.toString("base64") + ":" + authTag;

    // Save to DB
    if (db) {
      const stmt = db.prepare(`
        INSERT INTO users (email, auth_type, encrypted_token, iv) 
        VALUES (?, 'OAUTH', ?, ?)
        ON CONFLICT(email) DO UPDATE SET 
        auth_type='OAUTH', encrypted_token=excluded.encrypted_token, iv=excluded.iv
      `);
      stmt.run(email, encrypted, ivAndTag);
    }

    // Redirect back to dashboard on success
    res.redirect("/");
  } catch (error) {
    console.error("Auth error:", error);
    res.status(500).send("Authentication failed: " + error);
  }
});

// Local Heuristic Scan API (Simulating the Rust Engine logic for the frontend)
app.post("/api/scan", (req, res) => {
  const { content } = req.body;
  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  const text = content.toLowerCase();
  let score = 0;
  const reasons = [];

  const suspiciousKeywords: Record<string, number> = {
    "urgente": 3,
    "senha": 2,
    "atualizar": 2,
    "banco": 2,
    "conta suspensa": 5,
    "paypal": 3,
    "login": 2
  };

  for (const [word, weight] of Object.entries(suspiciousKeywords)) {
    if (text.includes(word)) {
      score += weight;
      reasons.push(`Palavra suspeita encontrada: "${word}"`);
    }
  }

  // Basic URL check
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const urls = content.match(urlRegex) || [];
  if (urls.length > 0) {
    score += 2;
    reasons.push(`Contém links (${urls.length})`);
    
    // Check simulated blacklist
    for (const url of urls) {
      if (url.includes("paypal-fixed") || url.includes("update-secure")) {
        score += 5;
        reasons.push(`URL maliciosa detectada na blacklist: ${url}`);
      }
    }
  }

  let judgment = 'CLEAN';
  if (score >= 7) {
    judgment = 'THREAT';
  } else if (score >= 3) {
    judgment = 'SUSPICIOUS';
  }

  if (score === 0) {
    reasons.push("Nenhuma ameaça detectada nos padrões locais");
  }

  // Cap score at 10 for UI purposes
  const finalScore = Math.min(score, 10);

  res.json({
    score: finalScore,
    judgment,
    reasons
  });
});

// ──── OpenCV Vision Engine API ────
// Accepts base64 image data for vision analysis
app.post("/api/vision/analyze", async (req, res) => {
  try {
    const { imageData, filename } = req.body;
    if (!imageData) {
      return res.status(400).json({ error: "imageData (base64) is required" });
    }

    // Decode base64 and write to temp file
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
    const tmpDir = path.join(process.cwd(), "engine_rust", ".tmp_vision");
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
    
    const tmpFile = path.join(tmpDir, `scan_${Date.now()}.png`);
    fs.writeFileSync(tmpFile, Buffer.from(base64Data, "base64"));

    const visionScript = path.join(process.cwd(), "engine_rust", "vision_engine.py");
    
    // Use venv Python if available, fallback to system python3
    const venvPython = path.join(process.cwd(), ".venv", "bin", "python3");
    const pythonBin = fs.existsSync(venvPython) ? venvPython : "python3";

    execFile(pythonBin, [visionScript, tmpFile], { timeout: 30000 }, (error, stdout, stderr) => {
      // Cleanup temp file
      try { fs.unlinkSync(tmpFile); } catch (_) {}

      if (error) {
        console.error("Vision engine error:", stderr);
        return res.status(500).json({ 
          error: "Vision engine failed", 
          details: stderr || error.message 
        });
      }

      try {
        const result = JSON.parse(stdout.trim());
        
        // Save scan result to DB
        if (db) {
          db.prepare(`
            INSERT INTO vision_scans (filename, is_suspicious, vision_score, confidence, tags, diagnostics)
            VALUES (?, ?, ?, ?, ?, ?)
          `).run(
            filename || "unknown",
            result.is_suspicious ? 1 : 0,
            result.vision_score,
            result.confidence || 0,
            JSON.stringify(result.tags),
            JSON.stringify(result.diagnostics)
          );

          // Incrementar stat se suspeito
          if (result.is_suspicious) {
            db.prepare("UPDATE stats SET value = value + 1 WHERE key = 'phish_image_detected'").run();
          }
        }

        res.json(result);
      } catch (parseErr) {
        console.error("Failed to parse vision output:", stdout);
        res.status(500).json({ error: "Invalid vision engine output" });
      }
    });
  } catch (err) {
    console.error("Vision API error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Vision scan history
app.get("/api/vision/history", (req, res) => {
  if (!db) return res.json([]);
  const rows = db.prepare(
    "SELECT id, filename, is_suspicious, vision_score, confidence, tags, diagnostics, scanned_at FROM vision_scans ORDER BY id DESC LIMIT 50"
  ).all();
  
  const parsed = rows.map((r: any) => ({
    ...r,
    is_suspicious: !!r.is_suspicious,
    tags: JSON.parse(r.tags || '[]'),
    diagnostics: JSON.parse(r.diagnostics || '{}')
  }));
  
  res.json(parsed);
});

// Delete vision scan from history
app.delete("/api/vision/history/:id", (req, res) => {
  if (db) db.prepare("DELETE FROM vision_scans WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// ──── Email Image Alerts API ────
// Fetches alerts generated by the Rust engine when it finds suspicious images in emails
app.get("/api/alerts/images", (req, res) => {
  if (!db) return res.json([]);
  const showDismissed = req.query.dismissed === 'true';
  const rows = db.prepare(
    `SELECT id, sender_email, subject, image_filename, vision_score, confidence, tags, is_suspicious, action_taken, created_at, dismissed
     FROM email_image_alerts
     ${showDismissed ? '' : 'WHERE dismissed = 0'}
     ORDER BY id DESC LIMIT 100`
  ).all();
  
  const parsed = rows.map((r: any) => ({
    ...r,
    is_suspicious: !!r.is_suspicious,
    dismissed: !!r.dismissed,
    tags: JSON.parse(r.tags || '[]'),
  }));
  
  res.json(parsed);
});

// Count of active (non-dismissed) alerts
app.get("/api/alerts/images/count", (req, res) => {
  if (!db) return res.json({ count: 0 });
  const row = db.prepare("SELECT COUNT(*) as count FROM email_image_alerts WHERE dismissed = 0 AND is_suspicious = 1").get() as any;
  res.json({ count: row?.count || 0 });
});

// Dismiss an alert
app.post("/api/alerts/images/:id/dismiss", (req, res) => {
  if (db) db.prepare("UPDATE email_image_alerts SET dismissed = 1 WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// Dismiss all alerts
app.post("/api/alerts/images/dismiss-all", (req, res) => {
  if (db) db.prepare("UPDATE email_image_alerts SET dismissed = 1 WHERE dismissed = 0").run();
  res.json({ success: true });
});

// Delete an alert permanently
app.delete("/api/alerts/images/:id", (req, res) => {
  if (db) db.prepare("DELETE FROM email_image_alerts WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// ──── Simulação: Inserir alerta de teste (para demonstrar o fluxo sem precisar de e-mails reais) ────
app.post("/api/alerts/images/simulate", async (req, res) => {
  if (!db) return res.status(500).json({ error: "DB not available" });
  
  const { senderEmail, subject, imageData, imageFilename } = req.body;
  
  if (!imageData) {
    return res.status(400).json({ error: "imageData (base64) is required for simulation" });
  }

  // Run vision engine on the image
  const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
  const tmpDir = path.join(process.cwd(), "engine_rust", ".tmp_vision");
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
  
  const tmpFile = path.join(tmpDir, `sim_${Date.now()}.png`);
  fs.writeFileSync(tmpFile, Buffer.from(base64Data, "base64"));

  const visionScript = path.join(process.cwd(), "engine_rust", "vision_engine.py");
  const venvPython = path.join(process.cwd(), ".venv", "bin", "python3");
  const pythonBin = fs.existsSync(venvPython) ? venvPython : "python3";

  execFile(pythonBin, [visionScript, tmpFile], { timeout: 30000 }, (error, stdout, stderr) => {
    try { fs.unlinkSync(tmpFile); } catch (_) {}

    if (error) {
      return res.status(500).json({ error: "Vision engine failed", details: stderr });
    }

    try {
      const result = JSON.parse(stdout.trim());
      
      const action = result.is_suspicious ? "quarantined" : "none";
      
      db.prepare(`
        INSERT INTO email_image_alerts (sender_email, subject, image_filename, vision_score, confidence, tags, is_suspicious, action_taken)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        senderEmail || "suspicious@phishing-domain.com",
        subject || "Urgente: Atualize seus dados bancários",
        imageFilename || "attachment.png",
        result.vision_score,
        result.confidence || 0,
        JSON.stringify(result.tags),
        result.is_suspicious ? 1 : 0,
        action
      );

      if (result.is_suspicious) {
        db.prepare("UPDATE stats SET value = value + 1 WHERE key = 'phish_image_detected'").run();
      }

      res.json({
        alert_created: true,
        ...result,
        action_taken: action
      });
    } catch (parseErr) {
      res.status(500).json({ error: "Invalid vision engine output" });
    }
  });
});

// Export app for testing
export { app };

// Vite Integration
async function main() {
  if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (process.env.NODE_ENV === "production") {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  if (process.env.NODE_ENV !== "test") {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Anubis Server running on http://localhost:${PORT}`);
    });
  }
}

if (process.env.NODE_ENV !== "test") {
  main();
}
