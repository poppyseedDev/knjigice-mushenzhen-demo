/**
 * Write-only Vercel Serverless Function for Knjigice muShenzhen Demo Day signups.
 *
 * Stores each visitor signup as a private JSON file in a dedicated Private Vercel Blob store
 * (access: "private" — never publicly readable via URL).
 *
 * Required Vercel Environment Variable (auto-injected when a new Private Blob store is attached):
 *   BLOB_READ_WRITE_TOKEN
 */

const { put } = require("@vercel/blob");
const crypto = require("crypto");

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (origin === "https://poppyseeddev.github.io") return true;
  if (origin === "https://knjigice-mushenzhen-demo.vercel.app") return true;
  if (/^https:\/\/knjigice-mushenzhen-demo-[a-z0-9-]+\.vercel\.app$/.test(origin)) return true;
  if (/^https:\/\/([a-z0-9-]+\.)?knjigice\.si$/.test(origin)) return true;
  return false;
}

function setCors(req, res) {
  const origin = req.headers.origin || "";
  if (isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
  res.setHeader("Cache-Control", "no-store");
}

function clean(val, maxLen) {
  if (typeof val !== "string") return "";
  return val.replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

function slugify(val) {
  const s = (val || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return s || "visitor";
}

async function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.length > 0) {
    try {
      return JSON.parse(req.body);
    } catch {
      return Object.fromEntries(new URLSearchParams(req.body).entries());
    }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return Object.fromEntries(new URLSearchParams(raw).entries());
  }
}

module.exports = async function handler(req, res) {
  setCors(req, res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  // Strictly write-only: never expose stored signups via GET or other methods.
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let data;
  try {
    data = await parseBody(req);
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid request body" });
  }

  // Honeypot anti-spam field
  if (clean(data._hp, 80)) {
    return res.status(200).json({ ok: true });
  }

  const name = clean(data.name, 120);
  const email = clean(data.email, 160);
  const wechat = clean(data.wechat, 120);
  const contactFallback = clean(data.contact, 160);
  const bookLanguage = clean(data.book_language || data.langs, 100);
  const format = clean(data.format, 100);
  const note = clean(data.note, 1500);
  const source = clean(data.source, 60) || "signup-page";
  const isTest = Boolean(data.is_test);

  const primaryContact = email || wechat || contactFallback;
  if (!name || !primaryContact) {
    return res.status(400).json({
      ok: false,
      error: "Please provide your name and an email or WeChat ID."
    });
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return res.status(503).json({
      ok: false,
      error: "Signup storage is not configured on the server yet."
    });
  }

  const now = new Date().toISOString();
  const signupId = crypto.randomBytes(6).toString("hex");
  const tsSlug = now.replace(/[:.]/g, "-");
  const prefix = isTest ? "signups/TEST-" : "signups/";
  const pathname = `${prefix}${tsSlug}-${slugify(name)}-${signupId}.json`;

  const record = {
    id: signupId,
    is_test: isTest,
    submitted_at: now,
    name,
    email: email || (contactFallback.includes("@") ? contactFallback : ""),
    wechat: wechat || (!contactFallback.includes("@") ? contactFallback : ""),
    book_language: bookLanguage,
    format,
    note,
    source
  };

  try {
    await put(pathname, JSON.stringify(record, null, 2) + "\n", {
      access: "private",
      addRandomSuffix: true,
      contentType: "application/json; charset=utf-8",
      token
    });

    // Return only an opaque confirmation ID — never echo personal data or blob URLs.
    return res.status(201).json({ ok: true, id: signupId });
  } catch (err) {
    console.error("Private Blob signup write failed:", err && err.message ? err.message : err);
    return res.status(502).json({
      ok: false,
      error: "Could not store signup right now. Please try again."
    });
  }
};
