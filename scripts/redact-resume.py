"""Build a phone-free repository PDF or a separate visitor PDF with image-only phone."""
import argparse
from pathlib import Path
import re
import pymupdf
import pypdf

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "images/Ryan_Amir_Resume.pdf"
PHONE = re.compile(r"(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, nargs="?", default=PUBLIC.with_suffix(".full.pdf"))
    parser.add_argument("--visitor-copy", type=Path, help="Output outside the public checkout")
    args = parser.parse_args()
    dest = (args.visitor_copy or PUBLIC).resolve()
    if dest == args.source.resolve() or (args.visitor_copy and ROOT in dest.parents):
        parser.error("Use a separate visitor copy outside the public checkout")
    doc = pymupdf.open(args.source)
    page = doc[0]
    numbers = PHONE.findall(page.get_text())
    if len(numbers) != 1:
        parser.error("Expected one contact number on page one")
    rect, = page.search_for(numbers[0])
    if args.visitor_copy:
        image = page.get_pixmap(matrix=pymupdf.Matrix(6, 6), clip=rect)
    else:
        rect.x0 -= 14
    page.add_redact_annot(rect, fill=(1, 1, 1))
    page.apply_redactions()
    if args.visitor_copy:
        page.insert_image(rect, pixmap=image, keep_proportion=False)
    tmp = dest.with_suffix(".tmp.pdf")
    doc.save(tmp, garbage=4, deflate=True)
    doc.close()
    text = "".join(p.extract_text() or "" for p in pypdf.PdfReader(tmp).pages)
    if PHONE.search(text):
        tmp.unlink()
        parser.error("Phone still present in extracted text")
    tmp.replace(dest)


if __name__ == "__main__":
    main()
