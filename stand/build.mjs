#!/usr/bin/env node
/**
 * Build print-ready vector PDFs and high-res PNG previews for the Knjigice muShenzhen Demo Day stand.
 * Uses local chrome-headless-shell via playwright-core and serves stand/ over localhost for clean font/SVG loading.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("/home/aurora/layon-site/node_modules/playwright-core");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const STAND_DIR = __dirname;
const PRINT_DIR = path.join(STAND_DIR, "print");
const PREVIEW_DIR = path.join(STAND_DIR, "previews");

const CHROME_BIN =
  "/home/aurora/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".js": "application/javascript",
};

function startServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const filePath = path.join(rootDir, urlPath);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function waitForAssets(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((res) => {
              img.addEventListener("load", res, { once: true });
              img.addEventListener("error", res, { once: true });
            })
      )
    );
    // Also wait inside iframes (for bleed wrappers)
    const frames = Array.from(document.querySelectorAll("iframe"));
    for (const f of frames) {
      if (f.contentDocument) {
        await f.contentDocument.fonts.ready;
        const fimgs = Array.from(f.contentDocument.querySelectorAll("img"));
        await Promise.all(
          fimgs.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((res) => {
                  img.addEventListener("load", res, { once: true });
                  img.addEventListener("error", res, { once: true });
                })
          )
        );
      }
    }
  });
}

const MM_TO_PX = 96 / 25.4;

const PDF_JOBS = [
  {
    src: "stand/src/top-sign.html",
    pdf: "01-top-sign-155x40cm.pdf",
    preview: "01-top-sign-155x40cm.png",
    wMm: 1550,
    hMm: 400,
    previewW: 2400,
  },
  {
    src: "stand/src/top-sign-bleed.html",
    pdf: "01-top-sign-155x40cm-bleed10mm.pdf",
    wMm: 1570,
    hMm: 420,
  },
  {
    src: "stand/src/front-panel.html",
    pdf: "02-front-panel-155x70cm.pdf",
    preview: "02-front-panel-155x70cm.png",
    wMm: 1550,
    hMm: 700,
    previewW: 2400,
  },
  {
    src: "stand/src/front-panel-bleed.html",
    pdf: "02-front-panel-155x70cm-bleed10mm.pdf",
    wMm: 1570,
    hMm: 720,
  },
  {
    src: "stand/src/tabletop-sign.html",
    pdf: "03-tabletop-sign-A4.pdf",
    preview: "03-tabletop-sign-A4.png",
    wMm: 210,
    hMm: 297,
    previewW: 1600,
  },
  {
    src: "stand/src/counter-mat.html",
    pdf: "04-counter-demo-mat-A3.pdf",
    preview: "04-counter-demo-mat-A3.png",
    wMm: 420,
    hMm: 297,
    previewW: 2200,
  },
  {
    src: "stand/src/bookmarks-a4.html",
    pdf: "05-story-bookmarks-A4-duplex.pdf",
    multiPreview: [
      { selector: "#sheet-front", out: "05a-story-bookmarks-front-A4.png" },
      { selector: "#sheet-back", out: "05b-story-bookmarks-back-A4.png" },
    ],
    wMm: 297,
    hMm: 210,
    previewW: 2000,
  },
];

async function main() {
  fs.mkdirSync(PRINT_DIR, { recursive: true });
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });

  const { server, port } = await startServer(REPO_ROOT);
  const browser = await chromium.launch({
    executablePath: CHROME_BIN,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--font-render-hinting=none"],
  });

  try {
    for (const job of PDF_JOBS) {
      const url = `http://127.0.0.1:${port}/${job.src}`;
      const cssW = Math.round(job.wMm * MM_TO_PX);
      const cssH = Math.round(job.hMm * MM_TO_PX);

      // 1. Export exact-mm vector PDF
      {
        const ctx = await browser.newContext({ viewport: { width: cssW, height: cssH } });
        const page = await ctx.newPage();
        await page.goto(url, { waitUntil: "networkidle" });
        await waitForAssets(page);
        const pdfPath = path.join(PRINT_DIR, job.pdf);
        await page.pdf({
          path: pdfPath,
          width: `${job.wMm}mm`,
          height: `${job.hMm}mm`,
          printBackground: true,
          preferCSSPageSize: true,
          margin: { top: 0, right: 0, bottom: 0, left: 0 },
        });
        console.log(`PDF  ${job.pdf} (${job.wMm}x${job.hMm} mm)`);
        await ctx.close();
      }

      // 2. Export crisp preview PNG(s) scaled cleanly to target preview width
      if (job.preview || job.multiPreview) {
        const scale = job.previewW / cssW;
        const vpW = Math.round(cssW * Math.min(scale, 1));
        const vpH = Math.round(cssH * Math.min(scale, 1));
        const dpr = scale > 1 ? scale : 1;

        const ctx = await browser.newContext({
          viewport: { width: cssW, height: cssH },
          deviceScaleFactor: scale > 1 ? Math.min(scale, 3) : 1,
        });
        const page = await ctx.newPage();
        await page.goto(url, { waitUntil: "networkidle" });
        await waitForAssets(page);

        if (job.preview) {
          // For large banners (cssW > previewW), scale the viewport cleanly with CSS zoom so PNG is crisp & right-sized
          if (cssW > job.previewW) {
            const z = job.previewW / cssW;
            const outW = job.previewW;
            const outH = Math.round(cssH * z);
            await page.setViewportSize({ width: outW, height: outH });
            await page.evaluate((zoom) => {
              document.documentElement.style.zoom = String(zoom);
            }, z);
            await page.waitForTimeout(100);
          }
          const outPath = path.join(PREVIEW_DIR, job.preview);
          await page.screenshot({ path: outPath, fullPage: false });
          console.log(`PNG  ${job.preview}`);
        }

        if (job.multiPreview) {
          for (const mp of job.multiPreview) {
            const el = page.locator(mp.selector);
            const outPath = path.join(PREVIEW_DIR, mp.out);
            await el.screenshot({ path: outPath });
            console.log(`PNG  ${mp.out}`);
          }
        }
        await ctx.close();
      }
    }

    // 3. Export Full Booth Elevation Mockup (depends on previews generated above!)
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1280 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/stand/src/booth-mockup.html`, { waitUntil: "networkidle" });
      await waitForAssets(page);
      const outPath = path.join(PREVIEW_DIR, "00-booth-elevation-mockup.png");
      await page.screenshot({ path: outPath });
      console.log(`PNG  00-booth-elevation-mockup.png`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
