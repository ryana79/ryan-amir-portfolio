#!/usr/bin/env python3
"""Produce the public résumé PDF (no phone) from a full copy.

Usage:
  cp ~/Ryan_Amir_Resume_full.pdf images/Ryan_Amir_Resume.full.pdf
  python3 scripts/redact-resume.py

Reads images/Ryan_Amir_Resume.full.pdf if present, else redacts images/Ryan_Amir_Resume.pdf in place.
Writes images/Ryan_Amir_Resume.pdf (never commit the .full.pdf — see .gitignore).
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

try:
    import pymupdf
    import pypdf
except ImportError:
    print("Install deps: pip install pymupdf pypdf", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "images" / "Ryan_Amir_Resume.pdf"
FULL = ROOT / "images" / "Ryan_Amir_Resume.full.pdf"
PHONE_BITS = ("732-397-5773", "7323975773", "(732) 397-5773")


def redact(src: Path, dest: Path) -> None:
    doc = pymupdf.open(src)
    hits = 0
    for page in doc:
        for bit in PHONE_BITS:
            for rect in page.search_for(bit):
                expanded = pymupdf.Rect(rect.x0 - 14, rect.y0, rect.x1, rect.y1)
                page.add_redact_annot(expanded, fill=(1, 1, 1))
                hits += 1
        page.apply_redactions()
    if hits == 0:
        print("warning: no phone number matched in PDF", file=sys.stderr)
    tmp = dest.with_suffix(".tmp.pdf")
    doc.save(tmp, garbage=4, deflate=True)
    doc.close()
    shutil.move(tmp, dest)

    text = "".join((p.extract_text() or "") for p in pypdf.PdfReader(dest).pages)
    if any(b in text for b in PHONE_BITS) or "732" in text and "5773" in text:
        print("error: phone may still be present in output", file=sys.stderr)
        sys.exit(1)
    print(f"wrote {dest} ({hits} redaction(s))")


def main() -> None:
    source = FULL if FULL.is_file() else PUBLIC
    if not source.is_file():
        print(f"no PDF at {PUBLIC} or {FULL}", file=sys.stderr)
        sys.exit(1)
    redact(source, PUBLIC)


if __name__ == "__main__":
    main()