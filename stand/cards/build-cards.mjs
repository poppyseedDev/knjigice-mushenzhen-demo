#!/usr/bin/env node
/**
 * Build all Knjigice CR80 (54.0 x 85.6 mm) NFC Story Card print PDFs & review PNGs.
 * Outputs:
 *   stand/cards/print/<id>.pdf                    (60.0 x 91.6 mm = CR80 + 3mm bleed, 2 pages: Front + Back)
 *   stand/cards/print/all-6-cards-A4-sheets.pdf   (A4 Landscape 297 x 210 mm, 2 pages: 6 Fronts + 6 Backs, 2mm bleed + crop marks)
 *   stand/cards/previews/<id>.png                 (High-res rounded Front & Back review pair)
 *   stand/cards/previews/00-nfc-cards-collection-preview.png (All 6 primary cards + Anka alt + 13mm reader slot fit)
 *   stand/cards/previews/a4-sheet-fronts.png & a4-sheet-backs.png
 *   stand/cards/assets/rendered-fronts/<id>.png   (Clean rounded front PNGs for Counter Demo Mat & Booth Mockup)
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { CARDS } from "./cards-data.mjs";
import { CARD_CSS, renderCardFront, renderCardBack } from "./card-template.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("/home/aurora/layon-site/node_modules/playwright-core");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const CARDS_DIR = __dirname;
const SRC_DIR = path.join(CARDS_DIR, "src");
const PRINT_DIR = path.join(CARDS_DIR, "print");
const PREVIEW_DIR = path.join(CARDS_DIR, "previews");
const FRONTS_DIR = path.join(CARDS_DIR, "assets/rendered-fronts");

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
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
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
  });
}

function buildSingleCardPrintHTML(card) {
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<title>${card.id} — CR80 + 3mm Bleed Print</title>
<link rel="stylesheet" href="../../src/theme.css">
<style>
  @page { size: 60mm 91.6mm; margin: 0; }
  html, body { margin: 0; padding: 0; width: 60mm; background: transparent; }
  .page {
    width: 60mm; height: 91.6mm; overflow: hidden;
    page-break-after: always; break-after: page;
  }
  .page:last-child { page-break-after: auto; break-after: auto; }
  ${CARD_CSS}
</style>
</head>
<body>
  <section class="page">${renderCardFront(card, "../assets/covers", { bleedMm: 3, radiusMm: 0 })}</section>
  <section class="page">${renderCardBack(card, { bleedMm: 3, radiusMm: 0 })}</section>
</body>
</html>`;
}

function buildSingleCardPreviewHTML(card) {
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<title>${card.id} — Front & Back Preview</title>
<link rel="stylesheet" href="../../src/theme.css">
<style>
  html, body {
    margin: 0; padding: 0;
    width: 1440px; height: 1020px; overflow: hidden;
    background: #F4EFE6;
    font-family: "Nunito Sans", "Noto Sans CJK SC", sans-serif;
    color: #212A24;
  }
  .board {
    width: 1440px; height: 1020px;
    background: radial-gradient(ellipse 1100px 560px at 50% 0%, #FFFDF8 0%, #F4EFE6 70%, #EAE2D4 100%);
    padding: 40px 64px 36px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .head {
    display: flex; justify-content: space-between; align-items: flex-end;
    border-bottom: 2px solid #DDD3C2; padding-bottom: 14px;
  }
  .kicker {
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-weight: 700; font-size: 13px; letter-spacing: 0.13em;
    text-transform: uppercase; color: #61806D;
  }
  .title {
    font-family: "Fraunces", "Noto Sans CJK SC", serif;
    font-weight: 800; font-size: 32px; color: #2A4236; margin-top: 4px;
  }
  .meta {
    text-align: right; font-family: "Atkinson Hyperlegible", sans-serif;
    font-size: 14px; color: #4C5C52; line-height: 1.45;
  }
  .meta strong { color: #2A4236; }

  .pair-stage {
    flex: 1; display: flex; align-items: center; justify-content: center; gap: 136px;
  }
  .card-col {
    display: flex; flex-direction: column; align-items: center; gap: 18px;
  }
  .card-scale {
    /* Scale CR80 (54 x 85.6 mm = 204.1 x 323.5 px at 96dpi) by 2.25x -> 459 x 728 px */
    width: 459px; height: 728px;
    position: relative;
    filter: drop-shadow(0 20px 34px rgba(33, 42, 36, 0.22));
  }
  .card-scale-inner {
    transform: scale(2.25);
    transform-origin: top left;
    width: 54mm; height: 85.6mm;
  }
  .slot-guide {
    position: absolute;
    left: -12px; right: -12px;
    top: 110.5px; /* exact 13mm scaled by 2.25x */
    border-top: 2px dashed rgba(97, 128, 109, 0.72);
    pointer-events: none;
  }
  .slot-guide span {
    position: absolute; left: calc(100% + 6px); top: -11px;
    white-space: nowrap;
    background: #F4EFE6; padding: 2px 8px; border-radius: 999px;
    border: 1px solid #A9BAAC;
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-weight: 700; font-size: 11px; color: #2A4236;
  }
  .side-label {
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-weight: 700; font-size: 15px; letter-spacing: 0.08em;
    text-transform: uppercase; color: #4C5C52;
  }

  .foot {
    display: flex; justify-content: space-between; align-items: center;
    border-top: 1.5px solid #DDD3C2; padding-top: 12px;
    font-family: "Atkinson Hyperlegible", "Noto Sans CJK SC", sans-serif; font-size: 13.5px; color: #4C5C52;
  }
  .foot strong { color: #2A4236; }
  ${CARD_CSS}
</style>
</head>
<body>
  <div class="board">
    <div class="head">
      <div>
        <div class="kicker">Knjigice NFC Story Card · ISO CR80 (54.0 × 85.6 mm, R 3.18 mm)</div>
        <div class="title">${card.frontTitle} <span style="font-weight:600;color:#61806D;font-size:24px;">· ${card.frontSub}</span></div>
      </div>
      <div class="meta">
        <strong>Print PDF (+3 mm bleed):</strong> stand/cards/print/${card.id}.pdf<br>
        Dashed line = 13 mm top protrusion above Knjigice reader rim
      </div>
    </div>

    <div class="pair-stage">
      <div class="card-col">
        <div class="card-scale" id="front-only">
          <div class="card-scale-inner">
            ${renderCardFront(card, "../assets/covers", { bleedMm: 0, radiusMm: 3.18 })}
          </div>
          <div class="slot-guide"><span>13 mm reader rim</span></div>
        </div>
        <div class="side-label">Front · Full-Bleed Book Cover</div>
      </div>

      <div class="card-col">
        <div class="card-scale">
          <div class="card-scale-inner">
            ${renderCardBack(card, { bleedMm: 0, radiusMm: 3.18 })}
          </div>
          <div class="slot-guide"><span>13 mm reader rim</span></div>
        </div>
        <div class="side-label">Back · Knjigice Story Card</div>
      </div>
    </div>

    <div class="foot">
      <span><strong>Colophon:</strong> ${card.backCreditsLine1} — ${card.backCreditsLine2}</span>
      <span>Matches Yoto CR80 reference &amp; Knjigice V3.2 CAD card slot (54.0 × 85.6 mm)</span>
    </div>
  </div>
</body>
</html>`;
}

function buildCleanFrontOnlyHTML(card) {
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="../../src/theme.css">
<style>
  html, body { margin: 0; padding: 0; background: transparent; width: 54mm; height: 85.6mm; overflow: hidden; }
  ${CARD_CSS}
</style>
</head>
<body>${renderCardFront(card, "../assets/covers", { bleedMm: 0, radiusMm: 3.18 })}</body>
</html>`;
}

function buildA4SixUpHTML(primaryCards) {
  // 3 columns x 2 rows on A4 Landscape (297 x 210 mm)
  // Each card trim = 54.0 x 85.6 mm + 2.0 mm bleed -> 58.0 x 89.6 mm slot
  // 3 * 54 + 2 * 18 = 198mm width -> left/right trim margin = (297 - 198)/2 = 49.5mm (exact symmetric!)
  // 2 * 85.6 + 1 * 12 = 183.2mm height -> top/bottom trim margin = (210 - 183.2)/2 = 13.4mm (exact symmetric!)
  const makeSlot = (innerHtml) => `
    <div class="slot">
      <span class="cm tl-h"></span><span class="cm tl-v"></span>
      <span class="cm tr-h"></span><span class="cm tr-v"></span>
      <span class="cm bl-h"></span><span class="cm bl-v"></span>
      <span class="cm br-h"></span><span class="cm br-v"></span>
      <div class="bleed-box">${innerHtml}</div>
    </div>`;

  const fronts = primaryCards
    .map((c) => makeSlot(renderCardFront(c, "../assets/covers", { bleedMm: 2, radiusMm: 0 })))
    .join("\n");

  // Mirror columns horizontally within each 3-card row for standard long-edge/horizontal flip?
  // Note: for A4 landscape, printing Page 1 & Page 2 separately on adhesive vinyl sticker sheets (or duplex flip on short edge)
  // matches straight order; we mirror left<->right per row ONLY if flipping on short edge of landscape (wait: flipping landscape along vertical spine mirrors columns 1<->3!).
  // For adhesive vinyl sticker sheets (the primary OCT-LOFT workflow for PVC NFC cards!), keeping identical positions makes matching effortless,
  // and for duplex cardstock, "Flip on Long Edge (top-to-bottom)" flips rows 1<->2 while keeping columns 1-2-3 aligned!
  // Let's keep straight order on Page 2 AND print clear instructions on the sheet footer!
  const backs = primaryCards
    .map((c) => makeSlot(renderCardBack(c, { bleedMm: 2, radiusMm: 0 })))
    .join("\n");

  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<title>Knjigice — All 6 NFC Story Cards (A4 Landscape 6-Up Sheet)</title>
<link rel="stylesheet" href="../../src/theme.css">
<style>
  @page { size: 297mm 210mm; margin: 0; }
  html, body { margin: 0; padding: 0; width: 297mm; background: #FFFFFF; }
  .sheet {
    position: relative;
    width: 297mm; height: 210mm;
    background: #FFFFFF;
    padding: 13.4mm 49.5mm;
    display: grid;
    grid-template-columns: repeat(3, 54mm);
    grid-template-rows: repeat(2, 85.6mm);
    column-gap: 18mm;
    row-gap: 12mm;
    page-break-after: always;
    break-after: page;
  }
  .sheet:last-child { page-break-after: auto; break-after: auto; }
  .slot {
    position: relative;
    width: 54mm; height: 85.6mm;
  }
  .bleed-box {
    position: absolute;
    left: -2mm; top: -2mm;
    width: 58mm; height: 89.6mm;
  }
  /* Hairline trim marks aligned strictly to the 54.0 x 85.6 mm trim rectangle */
  .cm { position: absolute; background: #5A665E; z-index: 10; }
  .tl-h { top: 0; left: -6.5mm; width: 3.6mm; height: 0.2mm; }
  .tl-v { top: -6.5mm; left: 0; width: 0.2mm; height: 3.6mm; }
  .tr-h { top: 0; right: -6.5mm; width: 3.6mm; height: 0.2mm; }
  .tr-v { top: -6.5mm; right: 0; width: 0.2mm; height: 3.6mm; }
  .bl-h { bottom: 0; left: -6.5mm; width: 3.6mm; height: 0.2mm; }
  .bl-v { bottom: -6.5mm; left: 0; width: 0.2mm; height: 3.6mm; }
  .br-h { bottom: 0; right: -6.5mm; width: 3.6mm; height: 0.2mm; }
  .br-v { bottom: -6.5mm; right: 0; width: 0.2mm; height: 3.6mm; }

  .sheet-meta {
    position: absolute;
    left: 16mm; right: 16mm; bottom: 3.4mm;
    display: flex; justify-content: space-between;
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-size: 2.5mm; color: #707D75;
  }
  ${CARD_CSS}
</style>
</head>
<body>
  <section class="sheet" id="a4-fronts">
    ${fronts}
    <div class="sheet-meta">
      <span>KNJIGICE NFC STORY CARDS · PAGE 1 (6 FRONTS) · TRIM 54.0 × 85.6 mm (+2 mm BLEED)</span>
      <span>PRINT 100% SCALE ON MATTE ADHESIVE VINYL (FOR BLANK CR80 NFC CARDS) OR 350 GSM CARDSTOCK</span>
    </div>
  </section>
  <section class="sheet" id="a4-backs">
    ${backs}
    <div class="sheet-meta">
      <span>KNJIGICE NFC STORY CARDS · PAGE 2 (6 BACKS · SAME CARD ORDER) · TRIM 54.0 × 85.6 mm (+2 mm BLEED)</span>
      <span>FOR BLANK PVC NFC CARDS: PRINT PAGE 1 &amp; PAGE 2 AS SEPARATE MATTE STICKER SHEETS &amp; APPLY FRONT/BACK</span>
    </div>
  </section>
</body>
</html>`;
}

function buildCollectionOverviewHTML(primaryCards, altCard) {
  const cardTile = (c, badge) => `
    <div class="tile">
      <div class="tile-cards">
        <div class="mini-wrap">
          <div class="mini-scale">${renderCardFront(c, "../assets/covers", { bleedMm: 0, radiusMm: 3.18 })}</div>
        </div>
        <div class="mini-wrap">
          <div class="mini-scale">${renderCardBack(c, { bleedMm: 0, radiusMm: 3.18 })}</div>
        </div>
      </div>
      <div class="tile-cap">
        <div class="tc-title">${c.frontTitle}</div>
        <div class="tc-sub">${badge || c.frontSub}</div>
      </div>
    </div>`;

  // Slot-fit demonstration showing 3 cards seated inside the Knjigice sage-and-cream top rim (13mm protruding!)
  const slotDemoCard = (c) => `
    <div class="slot-demo">
      <div class="slot-card-wrap">
        <div class="slot-card-scale">${renderCardFront(c, "../assets/covers", { bleedMm: 0, radiusMm: 3.18 })}</div>
      </div>
      <div class="reader-top-mask">
        <div class="reader-collar-cutout"></div>
        <span>Reader Top Rim · 13 mm exposed</span>
      </div>
    </div>`;

  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<title>Knjigice — NFC Story Cards Collection Preview</title>
<link rel="stylesheet" href="../../src/theme.css">
<style>
  html, body {
    margin: 0; padding: 0;
    width: 2040px; height: 1480px; overflow: hidden;
    background: #F4EFE6;
    font-family: "Nunito Sans", "Noto Sans CJK SC", sans-serif;
    color: #212A24;
  }
  .page {
    width: 2040px; height: 1480px;
    background: radial-gradient(ellipse 1500px 620px at 50% 0%, #FFFDF8 0%, #F4EFE6 68%, #EAE2D4 100%);
    padding: 42px 58px 34px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .header {
    display: flex; justify-content: space-between; align-items: flex-end;
    border-bottom: 2px solid #DDD3C2; padding-bottom: 16px;
  }
  .h-kicker {
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-weight: 700; font-size: 14px; letter-spacing: 0.14em;
    text-transform: uppercase; color: #61806D;
  }
  .h-title {
    font-family: "Fraunces", serif;
    font-weight: 800; font-size: 38px; color: #2A4236; margin-top: 4px;
  }
  .h-meta {
    text-align: right; font-family: "Atkinson Hyperlegible", sans-serif;
    font-size: 14.5px; color: #4C5C52; line-height: 1.48;
  }
  .h-meta strong { color: #2A4236; }

  .grid-6 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 24px 28px;
    margin: 22px 0 18px;
  }
  .tile {
    background: #FFFDF8;
    border: 1.5px solid #DFD4C2;
    border-radius: 18px;
    padding: 18px 20px 14px;
    box-shadow: 0 8px 22px rgba(33, 42, 36, 0.06);
    display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .tile-cards {
    display: flex; gap: 18px; align-items: center; justify-content: center;
  }
  /* CR80 (204.1 x 323.5 px) scaled by 1.24x -> 253 x 401 px */
  .mini-wrap {
    width: 253px; height: 401px;
    filter: drop-shadow(0 9px 16px rgba(33, 42, 36, 0.18));
  }
  .mini-scale {
    transform: scale(1.24);
    transform-origin: top left;
    width: 54mm; height: 85.6mm;
  }
  .tile-cap { text-align: center; }
  .tc-title {
    font-family: "Fraunces", "Noto Sans CJK SC", serif;
    font-weight: 800; font-size: 19px; color: #2A4236;
  }
  .tc-sub {
    font-family: "Nunito Sans", sans-serif;
    font-size: 13.5px; color: #536459; margin-top: 2px;
  }

  /* Bottom strip: Alternate Anka Bananka cover comparison + 13mm Reader Slot Fit check */
  .bottom-strip {
    display: grid;
    grid-template-columns: 600px 1fr;
    gap: 28px;
    align-items: stretch;
  }
  .sub-panel {
    background: #FFFDF8;
    border: 1.5px solid #DFD4C2;
    border-radius: 18px;
    padding: 16px 22px;
    display: flex; align-items: center; justify-content: space-between; gap: 20px;
  }
  .sp-info { max-width: 310px; }
  .sp-tag {
    display: inline-block; padding: 3px 10px; border-radius: 999px;
    background: #FCECD0; color: #704907;
    font-family: "Atkinson Hyperlegible", sans-serif; font-weight: 700;
    font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase;
    margin-bottom: 6px;
  }
  .sp-tag--sage { background: #E3EDE6; color: #2A4236; }
  .sp-info h3 {
    font-family: "Fraunces", serif; font-weight: 800;
    font-size: 19px; color: #2A4236; margin-bottom: 5px;
  }
  .sp-info p { font-size: 13.5px; line-height: 1.42; color: #4C5C52; }

  .alt-mini-wrap {
    width: 143px; height: 226px;
    filter: drop-shadow(0 6px 12px rgba(33, 42, 36, 0.16));
    flex-shrink: 0;
  }
  .alt-mini-scale {
    transform: scale(0.70);
    transform-origin: top left;
    width: 54mm; height: 85.6mm;
  }

  .slot-demos {
    display: flex; gap: 22px; align-items: flex-end;
  }
  .slot-demo {
    position: relative;
    width: 245px; height: 226px;
    display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
    overflow: hidden;
  }
  .slot-card-wrap {
    position: absolute; top: 8px;
    width: 184px; height: 291px; /* 0.90x scale -> 13mm = 44.2px */
    filter: drop-shadow(0 4px 10px rgba(33, 42, 36, 0.14));
  }
  .slot-card-scale {
    transform: scale(0.90);
    transform-origin: top left;
    width: 54mm; height: 85.6mm;
  }
  .reader-top-mask {
    position: relative; z-index: 4;
    width: 236px; height: 170px; /* leaves exact 48px (~14mm) of card sticking above rim! */
    border-radius: 22px 22px 0 0;
    background: linear-gradient(180deg, #A9BAAC 0%, #99AD9D 100%);
    border: 3px solid #8EA393;
    border-bottom: 0;
    box-shadow: 0 -4px 14px rgba(33, 42, 36, 0.14);
    display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
    padding-bottom: 14px;
  }
  .reader-top-mask::before {
    content: "";
    position: absolute; top: 14px; left: 14px; right: 14px; bottom: 0;
    border-radius: 14px 14px 0 0;
    background: #FBEFDD;
  }
  .reader-top-mask span {
    position: relative; z-index: 2;
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-weight: 700; font-size: 11.5px; color: #4C5C52;
    background: rgba(255, 253, 248, 0.92);
    padding: 4px 10px; border-radius: 999px;
    border: 1px solid #C8D6CB;
  }

  .footer {
    display: flex; justify-content: space-between;
    font-family: "Atkinson Hyperlegible", sans-serif; font-size: 13.5px; color: #4C5C52;
    padding-top: 10px;
  }
  .footer strong { color: #2A4236; }
  ${CARD_CSS}
</style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div>
        <div class="h-kicker">Knjigice Demo Day · ISO CR80 (54.0 × 85.6 mm, R 3.18 mm) · Full Front &amp; Back Set</div>
        <div class="h-title">NFC Story Cards — Anka Bananka &amp; 5 Shenzhen Folk Tales</div>
      </div>
      <div class="h-meta">
        <strong>Format:</strong> Matches Yoto reference cards &amp; Knjigice V3.2 CAD slot<br>
        <strong>Print PDFs (+3 mm bleed &amp; A4 6-up):</strong> stand/cards/print/
      </div>
    </div>

    <div class="grid-6">
      ${primaryCards.map((c) => cardTile(c)).join("\n")}
    </div>

    <div class="bottom-strip">
      <div class="sub-panel">
        <div class="sp-info">
          <span class="sp-tag">Alternate Cover Option</span>
          <h3>Anka Bananka (9:16 Watercolor)</h3>
          <p><strong>cover-images.png</strong> shows a single boy matching <em>book.json</em> with generous sky headroom, while <strong>cover-images-34.png</strong> (top-left) has richer gouache color matching the Shenzhen tales. Both print PDFs are included.</p>
        </div>
        <div class="alt-mini-wrap">
          <div class="alt-mini-scale">${renderCardFront(altCard, "../assets/covers", { bleedMm: 0, radiusMm: 3.18 })}</div>
        </div>
      </div>

      <div class="sub-panel">
        <div class="sp-info" style="max-width:295px;">
          <span class="sp-tag sp-tag--sage">Reader Slot Fit Check</span>
          <h3>Title Visible Above 13 mm Rim</h3>
          <p>When seated in the Knjigice reader’s top slot (13 mm exposed), each primary title stays cleanly above the sage frame so kids &amp; parents can spot the active book at a glance.</p>
        </div>
        <div class="slot-demos">
          ${slotDemoCard(primaryCards[0])}
          ${slotDemoCard(primaryCards[3])}
          ${slotDemoCard(primaryCards[4])}
        </div>
      </div>
    </div>

    <div class="footer">
      <span><strong>Fonts:</strong> Fraunces, Archivo, Nunito Sans, Atkinson Hyperlegible &amp; Noto Sans CJK SC (all embedded in print PDFs)</span>
      <span><strong>Individual previews:</strong> stand/cards/previews/01..06 · <strong>A4 6-up sheet:</strong> all-6-cards-A4-sheets.pdf</span>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(SRC_DIR, { recursive: true });
  fs.mkdirSync(PRINT_DIR, { recursive: true });
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  fs.mkdirSync(FRONTS_DIR, { recursive: true });

  const primaryCards = CARDS.filter((c) => c.primary);
  const altCard = CARDS.find((c) => !c.primary);

  // Write generated HTML templates into stand/cards/src/
  for (const card of CARDS) {
    fs.writeFileSync(path.join(SRC_DIR, `${card.id}-print.html`), buildSingleCardPrintHTML(card));
    fs.writeFileSync(path.join(SRC_DIR, `${card.id}-preview.html`), buildSingleCardPreviewHTML(card));
    fs.writeFileSync(path.join(SRC_DIR, `${card.id}-front.html`), buildCleanFrontOnlyHTML(card));
  }
  fs.writeFileSync(path.join(SRC_DIR, "all-6-cards-a4.html"), buildA4SixUpHTML(primaryCards));
  fs.writeFileSync(path.join(SRC_DIR, "collection-overview.html"), buildCollectionOverviewHTML(primaryCards, altCard));

  const { server, port } = await startServer(REPO_ROOT);
  const browser = await chromium.launch({
    executablePath: CHROME_BIN,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--font-render-hinting=none"],
  });

  try {
    // 1. Individual CR80 + 3mm bleed PDFs, side-by-side previews, and clean front-only PNGs
    for (const card of CARDS) {
      // Print PDF (60.0 x 91.6 mm, 2 pages)
      {
        const ctx = await browser.newContext({ viewport: { width: 227, height: 346 } });
        const page = await ctx.newPage();
        await page.goto(`http://127.0.0.1:${port}/stand/cards/src/${card.id}-print.html`, { waitUntil: "networkidle" });
        await waitForAssets(page);
        await page.pdf({
          path: path.join(PRINT_DIR, `${card.id}.pdf`),
          width: "60mm",
          height: "91.6mm",
          printBackground: true,
          preferCSSPageSize: true,
          margin: { top: 0, right: 0, bottom: 0, left: 0 },
        });
        console.log(`PDF  ${card.id}.pdf (60.0 x 91.6 mm, 2p)`);
        await ctx.close();
      }

      // Side-by-side Front & Back preview PNG (1440 x 1020)
      {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 1020 }, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        await page.goto(`http://127.0.0.1:${port}/stand/cards/src/${card.id}-preview.html`, { waitUntil: "networkidle" });
        await waitForAssets(page);
        await page.screenshot({ path: path.join(PREVIEW_DIR, `${card.id}.png`) });
        console.log(`PNG  ${card.id}.png`);
        await ctx.close();
      }

      // Clean high-res rounded front-only PNG (for Counter Demo Mat & Booth Mockup)
      {
        const ctx = await browser.newContext({ viewport: { width: 204, height: 324 }, deviceScaleFactor: 4 });
        const page = await ctx.newPage();
        await page.goto(`http://127.0.0.1:${port}/stand/cards/src/${card.id}-front.html`, { waitUntil: "networkidle" });
        await waitForAssets(page);
        await page.screenshot({ path: path.join(FRONTS_DIR, `${card.id}.png`), omitBackground: true });
        await ctx.close();
      }
    }

    // 2. Combined A4 Landscape 6-Up Sheet PDF & Preview PNGs
    {
      const ctx = await browser.newContext({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/stand/cards/src/all-6-cards-a4.html`, { waitUntil: "networkidle" });
      await waitForAssets(page);
      await page.pdf({
        path: path.join(PRINT_DIR, "all-6-cards-A4-sheets.pdf"),
        width: "297mm",
        height: "210mm",
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
      });
      console.log(`PDF  all-6-cards-A4-sheets.pdf (297 x 210 mm, 2p)`);
      await page.locator("#a4-fronts").screenshot({ path: path.join(PREVIEW_DIR, "a4-sheet-fronts.png") });
      await page.locator("#a4-backs").screenshot({ path: path.join(PREVIEW_DIR, "a4-sheet-backs.png") });
      console.log(`PNG  a4-sheet-fronts.png & a4-sheet-backs.png`);
      await ctx.close();
    }

    // 3. Full Collection + Reader-Slot Fit Overview Preview PNG
    {
      const ctx = await browser.newContext({ viewport: { width: 2040, height: 1480 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/stand/cards/src/collection-overview.html`, { waitUntil: "networkidle" });
      await waitForAssets(page);
      await page.screenshot({ path: path.join(PREVIEW_DIR, "00-nfc-cards-collection-preview.png") });
      console.log(`PNG  00-nfc-cards-collection-preview.png`);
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
