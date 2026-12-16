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

1. **Sage & Cream Brand Cohesion (Honest Concept Framing):**
   - Matched directly to Aurora's sage-and-cream concept colorway (`#A9BAAC` sage frame, `#FBF4E8` warm cream faceplate, `#2A4236` deep forest sage for distance contrast, `#F4CB7C` warm amber key glow).
   - Because the sage-and-cream shell is an unapproved draft look, panels explicitly caption the renders as *"V3 sage & cream concept"* and point visitors up to test the working prototype on the counter.
   - `hardware/v3-2-blender-render` was read read-only and never modified or merged.

2. **High-Resolution Print Imagery (No 800 px Draft Upscaling):**
   - The existing `sage-renders/` drafts are 800 × 600 px (~33 DPI if enlarged on a 155 × 70 cm panel).
   - Fresh high-res Cycles renders (transparent RGBA with raytraced shadow catcher + studio close-ups) were generated directly from the Blender scene into `stand/assets/renders/` so panels stay sharp at full printed scale.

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
