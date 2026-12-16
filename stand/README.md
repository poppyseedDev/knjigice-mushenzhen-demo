# Knjigice Stand Drafts — muShenzhen Demo Day (18 Dec 2026)

Visual review gallery: open `stand/index.html` in a browser (or view previews in `stand/previews/`).

## Deliverables

| Piece | Physical Size | Print Files (`stand/print/`) | Preview (`stand/previews/`) | Recommended Print Spec (Room 302, Bldg C3, OCT-LOFT) |
|---|---|---|---|---|
| **Full Booth Mockup** | 200 × 155 cm cart | — | `00-booth-elevation-mockup.png` | Visual review of all pieces together on the market cart |
| **1. Top Sign** *(guide required)* | **155 × 40 cm** | `01-top-sign-155x40cm.pdf` (+ `...-bleed10mm.pdf`) | `01-top-sign-155x40cm.png` | 5 mm KT board or PVC foam board, **matte** lamination |
| **2. Front Panel** *(guide required)* | **155 × 70 cm** | `02-front-panel-155x70cm.pdf` (+ `...-bleed10mm.pdf`) | `02-front-panel-155x70cm.png` | 5 mm KT board or PVC foam board, **matte** lamination |
| **3. Tabletop Sign Insert** | **A4** (210 × 297 mm; scales identically to **A5**) | `03-tabletop-sign-A4.pdf` | `03-tabletop-sign-A4.png` | 250–300 gsm matte cardstock (fits organizer sign holder) |
| **4. Counter Demo Mat & Card Tray** | **A3** landscape (420 × 297 mm) | `04-counter-demo-mat-A3.pdf` | `04-counter-demo-mat-A3.png` | 250–300 gsm + **matte lamination** (3× real-size CR80 card slots) |
| **5. Takeaway Story Bookmarks** | **55 × 165 mm** (4-up A4 duplex) | `05-story-bookmarks-A4-duplex.pdf` | `05a-story-bookmarks-front-A4.png`, `05b-story-bookmarks-back-A4.png` | 10–15 sheets 300–350 gsm matte cardstock, duplex 100% scale, trim at crop marks |
| **6. NFC Story Cards (6 Books + 1 Alt)** | **54.0 × 85.6 mm** (ISO CR80, R 3.18 mm) | `stand/cards/print/01..06.pdf` (+3 mm bleed) & `all-6-cards-A4-sheets.pdf` | `stand/cards/previews/00-nfc-cards-collection-preview.png` & `01..06.png` | UV print on blank CR80 NTAG215 PVC cards (+3 mm bleed PDFs) or print A4 matte adhesive vinyl stickers & apply to blank CR80 cards |

## Design & Print Safeguards Applied

1. **Latest Print Design (V3.2-D2 rev C) + Sage & Cream Stand Style:**
   - Stand colors follow Aurora's sage-and-cream palette (`#A9BAAC` sage frame, `#FBF4E8` warm cream, `#2A4236` deep forest sage, `#F4CB7C` amber glow).
   - Product images are fresh Cycles renders of the latest committed print STLs (`revC-fcc0c1cc`: 5.2″ e-ink display, centered bottom USB-C at `X = 0`, left-shifted 9×3 pill-slot speaker grille, glowing `< ○ >` keys, debossed back mark) paired with our new Demo Day NFC story cards.
   - Because no committed STL closes the top card-holder gap or widens the card entry ramp yet (handled in a separate redesign), renders frame the completed rev C angles cleanly and captions note that card-slot entry is still being finalized.

2. **Preorder Reservation Main CTA (`preorder.html`):**
   - All stand QR codes point to `https://poppyseeddev.github.io/knjigice-mushenzhen-demo/preorder.html` (`stand/assets/qr-preorder.svg`, pure vector SVG with 4-module quiet zone, verified with OpenCV) — a bilingual EN/中文 early-access reservation page (zero payment today, prefilled email + 1-tap copy for WeChat).
   - Screen spec updated across all stand pieces from `4.7″` to **`5.2″`** (`64.44 × 114.56 mm` = `5.17″` active area in `case_v3_d2.py`).

3. **Real Fonts Embedded (Zero Print-Shop Substitution):**
   - Uses Knjigice's official OFL fonts (`Archivo SemiBold` wordmark, `Fraunces ExtraBold` display serif, `Nunito Sans` UI copy, `Atkinson Hyperlegible` specs/URLs), embedded inside every print PDF.

4. **Large-Format Ergonomics & Safe Zones:**
   - **No booth number invented** (Knjigice is not assigned a booth number in the exhibitor guide).
   - **Top Sign:** 54 mm top safe margin clears the yellow-and-white canopy overhang & mounting ties; 11 cm wordmark + 6 cm headline readable across Space B.
   - **Front Panel:** 50 mm top clearance (counter overhang) & 68 mm bottom clearance (floor shadow/shoes); bold copy kept in the upper 75%.
   - **QR Code Height & Quiet Zone:** Replaced the repo's 360 px raster QR (which had an undersized ~0.9-module white border) with an exact infinite-resolution vector SVG (`stand/assets/qr-knjigice.svg`) with a full 4-module quiet zone, verified programmatically to decode to `https://www.knjigice.si/knjige`. Primary easy-scan QR sits at eye/counter height on the Tabletop Sign and Takeaway Bookmarks.

## Rebuilding After Edits

```sh
node stand/build.mjs
```

Regenerates all print PDFs (`stand/print/`) and preview PNGs (`stand/previews/`).
