#!/usr/bin/env python3
"""Automated QA verification for Knjigice Demo Day stand PDFs and previews."""
import re
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

STAND = Path(__file__).resolve().parent
PRINT = STAND / "print"
PREV = STAND / "previews"
SRC = STAND / "src"

EXPECTED_PDFS = {
    "01-top-sign-155x40cm.pdf": (1550.0, 400.0, 1),
    "01-top-sign-155x40cm-bleed10mm.pdf": (1570.0, 420.0, 1),
    "02-front-panel-155x70cm.pdf": (1550.0, 700.0, 1),
    "02-front-panel-155x70cm-bleed10mm.pdf": (1570.0, 720.0, 1),
    "03-tabletop-sign-A4.pdf": (210.0, 297.0, 1),
    "04-counter-demo-mat-A3.pdf": (420.0, 297.0, 1),
    "05-story-bookmarks-A4-duplex.pdf": (297.0, 210.0, 2),
}

SIGNUP_URL = "https://poppyseeddev.github.io/knjigice-mushenzhen-demo/signup.html"
QR_PREVIEWS = [
    ("02-front-panel-155x70cm.png", SIGNUP_URL),
    ("03-tabletop-sign-A4.png", SIGNUP_URL),
    ("04-counter-demo-mat-A3.png", SIGNUP_URL),
    ("05a-story-bookmarks-front-A4.png", SIGNUP_URL),
]

ok = True

print("=== 1. PDF DIMENSIONS & EMBEDDED FONTS ===")
for name, (exp_w, exp_h, exp_pages) in EXPECTED_PDFS.items():
    p = PRINT / name
    if not p.exists():
        print(f"FAIL missing PDF: {name}")
        ok = False
        continue
    raw = p.read_bytes()
    boxes = re.findall(rb"/MediaBox\s*\[\s*([0-9.\s]+)\]", raw)
    fonts = re.findall(rb"/FontFile2\b", raw)
    if len(boxes) != exp_pages:
        print(f"FAIL {name}: expected {exp_pages} pages, found {len(boxes)}")
        ok = False
    nums = [float(x) for x in boxes[0].split()]
    w_mm = (nums[2] - nums[0]) * 25.4 / 72.0
    h_mm = (nums[3] - nums[1]) * 25.4 / 72.0
    size_ok = abs(w_mm - exp_w) < 1.0 and abs(h_mm - exp_h) < 1.0
    font_ok = len(fonts) > 0
    status = "OK  " if (size_ok and font_ok) else "FAIL"
    if not (size_ok and font_ok):
        ok = False
    print(f"{status} {name:38s} {w_mm:7.2f} x {h_mm:6.2f} mm | pages={len(boxes)} | embedded_ttf={len(fonts)} | {len(raw)/1024:.0f} KB")

print("\n=== 2. PREVIEW DIMENSIONS & QR CODE SCAN CHECK ===")
det = cv2.QRCodeDetector()
for img_path in sorted(PREV.glob("*.png")):
    im = Image.open(img_path)
    print(f"PNG  {img_path.name:38s} {im.size[0]} x {im.size[1]} px")

for fname, expected_url in QR_PREVIEWS:
    p = PREV / fname
    img = cv2.imread(str(p))
    # Try whole image and multi-QR detection
    retval, decoded_list, _, _ = det.detectAndDecodeMulti(img)
    found = [d for d in (decoded_list or []) if d]
    if not found:
        single, _, _ = det.detectAndDecode(img)
        if single:
            found = [single]
    if not found:
        # Also test upscaled 2x crop of bottom-right quadrant for dense QR on wide banners
        h, w = img.shape[:2]
        roi = cv2.resize(img[h // 2 :, w // 2 :], None, fx=2.0, fy=2.0, interpolation=cv2.INTER_CUBIC)
        single, _, _ = det.detectAndDecode(roi)
        if single:
            found = [single]
    if expected_url in found:
        print(f"OK   QR scan {fname:32s} -> {found[0]} (count={len(found)})")
    else:
        print(f"FAIL QR scan {fname:32s} -> got {found!r}, expected {expected_url!r}")
        ok = False

print("\n=== 3. NO BOOTH NUMBER, NO STALE 4.7-INCH SPEC, NO 'NO PAYMENT' & NO REVISION LABELS ===")
bad_re = re.compile(r"\bbooth\s*(?:#|no\.?|number)?\s*\d+\b", re.I)
stale_re = re.compile(r"4\.7[\"″'’]|6[\"″'’]\s*e-?ink|kaleido\s*3", re.I)
nopay_re = re.compile(r"no\s+payment|zero\s+payment|payment\s+today|无需今日付款", re.I)
rev_re = re.compile(r"\b(v3|rev\s*[a-z0-9]|rev3)\b", re.I)
printed_srcs = [SRC / n for n in ("top-sign.html", "front-panel.html", "tabletop-sign.html", "counter-mat.html", "bookmarks-a4.html")]
check_files = sorted(SRC.glob("*.html")) + [STAND / "index.html", STAND / "README.md", STAND.parent / "preorder.html", STAND.parent / "support.html", STAND.parent / "signup.html"]
for f in check_files:
    txt = f.read_text()
    # Strip HTML comments & alt/title attributes when checking visible printed text for revision labels
    visible = re.sub(r"<!--.*?-->", "", txt, flags=re.S)
    visible = re.sub(r"<style.*?</style>", "", visible, flags=re.S)
    visible = re.sub(r"<[^>]+>", " ", visible)
    matches = bad_re.findall(txt) if f.parent == SRC else []
    stale = stale_re.findall(txt) if f.parent == SRC else []
    nopay = nopay_re.findall(txt)
    revs = rev_re.findall(visible) if f in printed_srcs else []
    if matches:
        print(f"FAIL invented booth number in {f.name}: {matches}")
        ok = False
    if stale:
        print(f"FAIL stale 4.7-inch spec in {f.name}: {stale}")
        ok = False
    if nopay:
        print(f"FAIL forbidden payment wording in {f.name}: {nopay}")
        ok = False
    if revs:
        print(f"FAIL visible revision label in {f.name}: {revs}")
        ok = False
    if not matches and not stale and not nopay and not revs:
        print(f"OK   clean text in {f.relative_to(STAND.parent)}")

sys.exit(0 if ok else 1)
