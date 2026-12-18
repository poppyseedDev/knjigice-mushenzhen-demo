/**
 * Write-only Vercel Serverless Function for Knjigice Demo Day signups.
 *
 * Stores each visitor signup as a private GitHub Issue in:
 *   poppyseedDev/knjigice-demo-signups (private repo)
 *
 * Required Vercel Environment Variable:
 *   SIGNUPS_GITHUB_TOKEN — Fine-grained PAT scoped ONLY to:
 *     Repository: poppyseedDev/knjigice-demo-signups
 *     Permissions: Issues (Read and write)
 *
 * Optional Environment Variable:
 *   SIGNUPS_REPO — defaults to "poppyseedDev/knjigice-demo-signups"
 */

const DEFAULT_REPO = "poppyseedDev/knjigice-demo-signups";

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

function mdCell(val) {
  return (val || "—").replace(/\|/g, "\\|").replace(/\n/g, " ");
}

async function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.length > 0) {
    try {
      return JSON.parse(req.body);
    } catch {
      const params = new URLSearchParams(req.body);
      return Object.fromEntries(params.entries());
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

  const token = process.env.SIGNUPS_GITHUB_TOKEN;
  const repo = process.env.SIGNUPS_REPO || DEFAULT_REPO;
  if (!token) {
    return res.status(503).json({
      ok: false,
      error: "Signup storage is not configured on the server yet."
    });
  }

  const now = new Date().toISOString();
  const titlePrefix = isTest ? "[TEST] Signup" : "Signup";
  const title = `${titlePrefix}: ${name} (${primaryContact})`.slice(0, 200);
  const bodyLines = [
    "| Field | Value |",
    "| --- | --- |",
    `| Name | ${mdCell(name)} |`,
    `| Email | ${mdCell(email || (contactFallback.includes("@") ? contactFallback : ""))} |`,
    `| WeChat | ${mdCell(wechat || (!contactFallback.includes("@") ? contactFallback : ""))} |`,
    `| Preferred Book Language | ${mdCell(bookLanguage)} |`,
    `| Story Format | ${mdCell(format)} |`,
    `| Source | ${mdCell(source)} |`,
    `| Submitted (UTC) | ${now} |`,
    "",
    "**Story Ideas / Note:**",
    note ? note : "_(none)_"
  ];

  try {
    const ghRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "knjigice-demo-signup-api",
        "X-GitHub-Api-Version": "2022-11-28"
      },
      body: JSON.stringify({
        title,
        body: bodyLines.join("\n"),
        labels: ["demo-day-signup"]
      })
    });

    if (!ghRes.ok) {
      const errText = await ghRes.text();
      console.error("GitHub issue create failed:", ghRes.status, errText.slice(0, 300));
      return res.status(502).json({
        ok: false,
        error: "Could not store signup right now. Please try again."
      });
    }

    const issue = await ghRes.json();
    return res.status(201).json({ ok: true, id: issue.number });
  } catch (err) {
    console.error("Signup storage error:", err);
    return res.status(502).json({
      ok: false,
      error: "Could not reach signup storage right now."
    });
  }
};
