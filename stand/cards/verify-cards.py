#!/usr/bin/env python3
"""Automated QA verification for Knjigice CR80 NFC Story Cards (PDFs, fonts, CJK embedding, dims)."""
import re
import sys
from pathlib import Path
from PIL import Image

CARDS = Path(__file__).resolve().parent
PRINT = CARDS / "print"
PREV = CARDS / "previews"

SINGLE_PDFS = [
    "01-anka-bananka.pdf",
    "01b-anka-bananka-alt.pdf",
    "02-kamen-ki-odgovarja.pdf",
    "03-stolp-ki-je-iskal-dim.pdf",
    "04-sedem-vil-na-sedmih-vrhovih.pdf",
    "05-ples-ribjih-luck.pdf",
    "06-mazu-in-velika-ladja.pdf",
]

ok = True
print("=== 1. INDIVIDUAL CR80 (+3mm BLEED) PRINT PDFs ===")
for name in SINGLE_PDFS:
    p = PRINT / name
    if not p.exists():
        print(f"FAIL missing {name}")
        ok = False
        continue
    raw = p.read_bytes()
    boxes = re.findall(rb"/MediaBox\s*\[\s*([0-9.\s]+)\]", raw)
    # Chrome embeds TTF as /FontFile2 and CFF/OTF (Noto Sans CJK) as /FontFile3
    fonts = re.findall(rb"/FontFile[23]\b", raw)
    nums = [float(x) for x in boxes[0].split()]
    w_mm = (nums[2] - nums[0]) * 25.4 / 72.0
    h_mm = (nums[3] - nums[1]) * 25.4 / 72.0
    size_ok = abs(w_mm - 60.0) < 0.6 and abs(h_mm - 91.6) < 0.6 and len(boxes) == 2
    font_ok = len(fonts) >= 3
    if not (size_ok and font_ok):
        ok = False
    status = "OK  " if (size_ok and font_ok) else "FAIL"
    print(f"{status} {name:34s} {w_mm:5.2f} x {h_mm:5.2f} mm | pages={len(boxes)} | fonts={len(fonts)} | {len(raw)/1024:6.0f} KB")

print("\n=== 2. A4 6-UP SHEET PDF ===")
p = PRINT / "all-6-cards-A4-sheets.pdf"
raw = p.read_bytes()
boxes = re.findall(rb"/MediaBox\s*\[\s*([0-9.\s]+)\]", raw)
fonts = re.findall(rb"/FontFile[23]\b", raw)
nums = [float(x) for x in boxes[0].split()]
w_mm = (nums[2] - nums[0]) * 25.4 / 72.0
h_mm = (nums[3] - nums[1]) * 25.4 / 72.0
size_ok = abs(w_mm - 297.0) < 0.6 and abs(h_mm - 210.0) < 0.6 and len(boxes) == 2
font_ok = len(fonts) >= 4
if not (size_ok and font_ok):
    ok = False
print(f"{'OK  ' if (size_ok and font_ok) else 'FAIL'} all-6-cards-A4-sheets.pdf          {w_mm:5.2f} x {h_mm:5.2f} mm | pages={len(boxes)} | fonts={len(fonts)} | {len(raw)/1024:6.0f} KB")

print("\n=== 3. PREVIEW PNGs ===")
for img_path in sorted(PREV.glob("*.png")):
    im = Image.open(img_path)
    print(f"PNG  {img_path.name:40s} {im.size[0]} x {im.size[1]} px")

sys.exit(0 if ok else 1)
