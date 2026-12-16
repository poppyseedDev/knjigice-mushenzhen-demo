/**
 * Shared HTML/CSS renderer for Knjigice CR80 (54.0 x 85.6 mm) NFC Story Cards.
 * Supports exact-trim rounded previews (bleedMm = 0, radius = 3.18mm) and
 * factory print PDFs with square full-bleed edges (bleedMm = 3mm or 2mm).
 */

export const CARD_CSS = `
  .nfc-card {
    position: relative;
    width: calc(54mm + var(--bleed, 0mm) * 2);
    height: calc(85.6mm + var(--bleed, 0mm) * 2);
    overflow: hidden;
    border-radius: var(--radius, 0mm);
    background: #FBF4E8;
    font-family: "Nunito Sans", "Noto Sans CJK SC", sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  /* Trim-box interior aligned cleanly inside the bleed margin */
  .trim-box {
    position: absolute;
    inset: var(--bleed, 0mm);
    width: 54mm;
    height: 85.6mm;
    pointer-events: none;
  }

  /* ==================== FRONT ==================== */
  .nfc-front .cover-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* Soft atmospheric sky scrim only at top so title pops naturally without harsh boxes */
  .scrim {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: calc(25mm + var(--bleed, 0mm));
    pointer-events: none;
  }
  .theme-dark-warm .scrim {
    background: linear-gradient(180deg, rgba(252, 232, 184, 0.72) 0%, rgba(252, 232, 184, 0.34) 55%, rgba(252, 232, 184, 0) 100%);
  }
  .theme-dark-sunset .scrim {
    background: linear-gradient(180deg, rgba(252, 232, 195, 0.86) 0%, rgba(252, 232, 195, 0.56) 54%, rgba(252, 232, 195, 0) 100%);
  }
  .theme-dark-peach .scrim {
    background: linear-gradient(180deg, rgba(253, 236, 224, 0.65) 0%, rgba(253, 236, 224, 0.25) 58%, rgba(253, 236, 224, 0) 100%);
  }
  .theme-dark-gold .scrim {
    background: linear-gradient(180deg, rgba(246, 225, 174, 0.76) 0%, rgba(246, 225, 174, 0.34) 55%, rgba(246, 225, 174, 0) 100%);
  }
  .theme-light-night .scrim {
    background: linear-gradient(180deg, rgba(20, 32, 62, 0.66) 0%, rgba(20, 32, 62, 0.28) 58%, rgba(20, 32, 62, 0) 100%);
  }
  .theme-light-lantern .scrim {
    background: linear-gradient(180deg, rgba(10, 26, 52, 0.68) 0%, rgba(10, 26, 52, 0.30) 58%, rgba(10, 26, 52, 0) 100%);
  }

  /* Title sits in top 2.9mm - 12.6mm: safely inside trim AND completely visible above 13mm reader rim! */
  .front-title-band {
    position: absolute;
    left: 3.4mm;
    right: 3.4mm;
    top: 2.9mm;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75mm;
  }

  .front-title {
    line-height: 1.04;
    white-space: nowrap;
  }
  .front-title.font-display {
    font-family: "Fraunces", Georgia, serif;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .front-title.font-cjk {
    font-family: "Noto Sans CJK SC", "Nunito Sans", sans-serif;
    font-weight: 700;
    letter-spacing: 0.04em;
    /* Crisp medium-bold optical weight for Noto Sans CJK Regular at print size */
    -webkit-text-stroke: 0.16mm currentColor;
    paint-order: stroke fill;
  }

  .front-sub {
    font-family: "Nunito Sans", "Atkinson Hyperlegible", sans-serif;
    font-weight: 700;
    font-size: 2.1mm;
    line-height: 1.12;
    letter-spacing: 0.015em;
    max-width: 47.2mm;
  }

  /* Theme colors for front titles */
  .theme-dark-warm .front-title { color: #2D2014; text-shadow: 0 0.25mm 1.6mm rgba(255, 244, 214, 0.85); }
  .theme-dark-warm .front-sub { color: #4C3620; text-shadow: 0 0.2mm 1.2mm rgba(255, 244, 214, 0.9); }

  .theme-dark-sunset .front-title { color: #25201A; text-shadow: 0 0.25mm 2.0mm rgba(255, 243, 214, 0.95); }
  .theme-dark-sunset .front-sub { color: #3A3127; text-shadow: 0 0.2mm 1.6mm rgba(255, 243, 214, 0.96); }

  .theme-dark-peach .front-title { color: #26342C; text-shadow: 0 0.25mm 1.6mm rgba(255, 246, 238, 0.85); }
  .theme-dark-peach .front-sub { color: #425349; text-shadow: 0 0.2mm 1.2mm rgba(255, 246, 238, 0.9); }

  .theme-dark-gold .front-title { color: #262319; text-shadow: 0 0.25mm 1.8mm rgba(252, 238, 198, 0.9); }
  .theme-dark-gold .front-sub { color: #433B28; text-shadow: 0 0.2mm 1.4mm rgba(252, 238, 198, 0.9); }

  .theme-light-night .front-title { color: #FFF8EC; text-shadow: 0 0.35mm 2.2mm rgba(12, 20, 44, 0.78); }
  .theme-light-night .front-sub { color: #E4ECFA; text-shadow: 0 0.25mm 1.6mm rgba(12, 20, 44, 0.85); }

  .theme-light-lantern .front-title { color: #FFF4DD; text-shadow: 0 0.35mm 2.2mm rgba(8, 18, 40, 0.82); }
  .theme-light-lantern .front-sub { color: #F9DCAA; text-shadow: 0 0.25mm 1.6mm rgba(8, 18, 40, 0.88); }

  /* ==================== BACK (Yoto-inspired minimal sage & cream collector back) ==================== */
  .nfc-back.back-sage {
    background: linear-gradient(175deg, #D3E2D7 0%, #C6D8CB 58%, #BBD0C1 100%);
    color: #21342A;
  }
  .nfc-back.back-cream-gold {
    background: linear-gradient(175deg, #F7EBD0 0%, #F2DFB8 58%, #ECD4A4 100%);
    color: #27322A;
  }

  .back-inner {
    position: absolute;
    inset: var(--bleed, 0mm);
    width: 54mm;
    height: 85.6mm;
    padding: 4.2mm 4.2mm 4.6mm;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    text-align: center;
  }

  /* Subtle inset frame inside trim */
  .back-frame {
    position: absolute;
    inset: calc(var(--bleed, 0mm) + 2.4mm);
    border-radius: 2.2mm;
    border: 0.28mm solid rgba(33, 52, 42, 0.14);
    pointer-events: none;
  }

  /* Top 13mm header (visible above reader slot even if inserted backwards) */
  .back-top {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.0mm;
    width: 100%;
  }
  .back-cat {
    font-family: "Atkinson Hyperlegible", "Noto Sans CJK SC", sans-serif;
    font-weight: 700;
    font-size: 2.35mm;
    letter-spacing: 0.05em;
    color: rgba(33, 52, 42, 0.78);
    text-transform: uppercase;
  }
  .back-slot-title {
    font-family: "Fraunces", "Noto Sans CJK SC", serif;
    font-weight: 800;
    font-size: 3.45mm;
    line-height: 1.12;
    color: #1F3228;
  }
  .back-slot-title.is-cjk {
    font-family: "Noto Sans CJK SC", sans-serif;
    font-weight: 700;
    letter-spacing: 0.04em;
    -webkit-text-stroke: 0.08mm currentColor;
    paint-order: stroke fill;
  }
  .back-nfc-pill {
    display: inline-flex;
    align-items: center;
    gap: 1.1mm;
    margin-top: 0.6mm;
    opacity: 0.72;
  }
  .back-nfc-pill svg {
    width: 3.8mm;
    height: 3.8mm;
    display: block;
  }
  .back-nfc-pill span {
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-weight: 700;
    font-size: 1.85mm;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }

  /* Center Book + Knjigice Emblem (echoing the playful Yoto center icon) */
  .back-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4.2mm;
    margin: 1mm 0;
  }
  .emblem-badge {
    width: 22.5mm;
    height: 22.5mm;
    border-radius: 5.5mm;
    background: rgba(255, 252, 245, 0.56);
    border: 0.45mm solid rgba(33, 52, 42, 0.18);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: inset 0 0.4mm 1.2mm rgba(255, 255, 255, 0.65);
  }
  .emblem-badge svg {
    width: 14.5mm;
    height: 13mm;
    display: block;
  }
  .back-wordmark {
    font-family: "Archivo", sans-serif;
    font-weight: 600;
    font-size: 6.8mm;
    letter-spacing: -0.035em;
    line-height: 1;
    color: #21342A;
  }

  /* Bottom book metadata (clean colophon, zero fake legal clutter) */
  .back-footer {
    width: 100%;
    padding-top: 2.2mm;
    border-top: 0.25mm solid rgba(33, 52, 42, 0.16);
    display: flex;
    flex-direction: column;
    gap: 0.9mm;
  }
  .bf-1 {
    font-family: "Nunito Sans", "Noto Sans CJK SC", sans-serif;
    font-weight: 700;
    font-size: 2.25mm;
    line-height: 1.25;
    color: #21342A;
  }
  .bf-2 {
    font-family: "Nunito Sans", sans-serif;
    font-weight: 400;
    font-size: 2.05mm;
    line-height: 1.26;
    color: rgba(33, 52, 42, 0.80);
  }
  .bf-3 {
    font-family: "Atkinson Hyperlegible", sans-serif;
    font-weight: 700;
    font-size: 1.9mm;
    letter-spacing: 0.03em;
    color: rgba(33, 52, 42, 0.66);
    margin-top: 0.4mm;
  }
`;

export function renderCardFront(card, coverBaseUrl, { bleedMm = 0, radiusMm = 3.18 } = {}) {
  const fontCls = card.frontFont === "cjk" ? "font-cjk" : "font-display";
  const scaleTransform = card.scale && card.scale !== 1 ? `transform: scale(${card.scale});` : "";
  return `
  <div class="nfc-card nfc-front theme-${card.titleTheme}" style="--bleed:${bleedMm}mm; --radius:${radiusMm}mm;">
    <img class="cover-img" src="${coverBaseUrl}/${card.cover}" alt="${card.frontTitle}"
         style="object-position:${card.posX} ${card.posY}; ${scaleTransform}">
    <div class="scrim"></div>
    <div class="trim-box">
      <div class="front-title-band">
        <div class="front-title ${fontCls}" style="font-size:${card.titleSizeMm}mm;">${card.frontTitle}</div>
        <div class="front-sub">${card.frontSub}</div>
      </div>
    </div>
  </div>`;
}

export function renderCardBack(card, { bleedMm = 0, radiusMm = 3.18 } = {}) {
  const accentFill = card.backTheme === "sage" ? "#D99A32" : "#5D806B";
  const titleCls = card.lang === "zh" ? "is-cjk" : "";
  return `
  <div class="nfc-card nfc-back back-${card.backTheme}" style="--bleed:${bleedMm}mm; --radius:${radiusMm}mm;">
    <div class="back-frame"></div>
    <div class="back-inner">
      <div class="back-top">
        <div class="back-cat">${card.backCategory}</div>
        <div class="back-slot-title ${titleCls}">${card.backSlotTitle}</div>
        <div class="back-nfc-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M7.5 14.5a6.5 6.5 0 0 1 9 0"/>
            <path d="M10 17a3 3 0 0 1 4 0"/>
            <circle cx="12" cy="19.5" r="0.9" fill="currentColor"/>
            <path d="M4.8 11.8a10.2 10.2 0 0 1 14.4 0"/>
          </svg>
          <span>Tap or Slide NFC</span>
        </div>
      </div>

      <div class="back-center">
        <div class="emblem-badge">
          <svg viewBox="170 205 684 615" xmlns="http://www.w3.org/2000/svg" aria-label="Knjigice mark">
            <rect x="260.61" y="290.84" width="112.64" height="419.84" rx="56.32" fill="#21342A"/>
            <rect x="401.92" y="229.40" width="112.64" height="481.28" rx="56.32" fill="#21342A"/>
            <rect x="543.23" y="242.71" width="112.64" height="440.32" rx="56.32" fill="${accentFill}" transform="rotate(14 543.23 683.03)"/>
            <rect x="194.56" y="738.33" width="634.88" height="56.32" rx="28.16" fill="#21342A"/>
          </svg>
        </div>
        <div class="back-wordmark">Knjigice</div>
      </div>

      <div class="back-footer">
        <div class="bf-1">${card.backCreditsLine1}</div>
        <div class="bf-2">${card.backCreditsLine2}</div>
        <div class="bf-3">${card.backCreditsLine3}</div>
      </div>
    </div>
  </div>`;
}
