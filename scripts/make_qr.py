#!/usr/bin/env python3
"""Create a QR code for the final deployed birthday-gift URL."""
from __future__ import annotations
import argparse
from pathlib import Path
import sys

try:
    import qrcode
except ImportError:
    print('Missing dependency. Install it with: pip install "qrcode[pil]"', file=sys.stderr)
    raise SystemExit(1)

parser = argparse.ArgumentParser(description="Create a QR code for a birthday-gift website.")
parser.add_argument("url", help="Final public Netlify URL, including https://")
parser.add_argument("--output", default="birthday-gift-qr.png", help="Output PNG path")
args = parser.parse_args()

if not args.url.startswith("https://"):
    parser.error("Use the final HTTPS URL, for example https://your-site.netlify.app")

qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=12, border=4)
qr.add_data(args.url)
qr.make(fit=True)
image = qr.make_image(fill_color="#5b172d", back_color="#fff8f3")
output = Path(args.output)
image.save(output)
print(f"QR code saved to: {output.resolve()}")
