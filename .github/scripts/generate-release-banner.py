#!/usr/bin/env python3
"""Generate NodCord release banners (1600x500 PNG) in the branding style.

The visual style follows ``public/branding/nodcord-banner.svg``: dark
blue-grey background (#0B0F14 -> #141B24), subtle grid, cyan (#35C5E3) and
orange (#F5A623) accents, and the split-colour "N" mark. Version and
release title are typeset programmatically (never generated as part of an
image), measured against the available width, and rejected if they do not
fit, so every banner carries exact, readable text.

Usage:
    # one banner (future releases; version defaults to package.json)
    python3 .github/scripts/generate-release-banner.py --title "Security fixes"
    python3 .github/scripts/generate-release-banner.py --version 1.0.0-beta.1 \
        --title "First beta" --kind prerelease

    # every banner listed in the manifest
    python3 .github/scripts/generate-release-banner.py --all

    # QA only: manifest completeness, dimensions, sizes, text fit
    python3 .github/scripts/generate-release-banner.py --check

Requirements: Python 3.10+ and Pillow (``python3 -m pip install pillow``).
A bold sans font is searched in common locations (Noto Sans, DejaVu Sans,
Liberation Sans, Roboto); override with the environment variables
``NODCORD_BANNER_FONT_BOLD`` and ``NODCORD_BANNER_FONT_REGULAR``.
Output defaults to ``docs/releases/banners/v<version>.png``.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

WIDTH, HEIGHT = 1600, 500
SCALE = 2  # supersample, then downscale for clean edges
BG_TOP = (11, 15, 20)        # #0B0F14
BG_BOTTOM = (20, 27, 36)     # #141B24
CYAN = (53, 197, 227)        # #35C5E3
ORANGE = (245, 166, 35)      # #F5A623
WHITE = (255, 255, 255)
LIGHT = (216, 221, 229)      # #D8DDE5
MUTED = (126, 135, 148)      # #7E8794

# This script lives in .github/scripts/, so the repository root is
# three levels up from the file.
REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_MANIFEST = REPO_ROOT / "docs" / "releases" / "banners" / "titles.json"
DEFAULT_OUT_DIR = REPO_ROOT / "docs" / "releases" / "banners"

FONT_CANDIDATES = {
    "bold": [
        "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/roboto/unhinted/RobotoTTF/Roboto-Bold.ttf",
    ],
    "regular": [
        "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/usr/share/fonts/truetype/roboto/unhinted/RobotoTTF/Roboto-Regular.ttf",
    ],
}

KIND_LABELS = {
    "milestone": "MILESTONE",
    "release": "RELEASE",
    "prerelease": "PRE-RELEASE",
}

VERSION_RE = re.compile(r"^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$")


def find_font(weight: str) -> str:
    env = os.environ.get(f"NODCORD_BANNER_FONT_{weight.upper()}")
    candidates = ([env] if env else []) + FONT_CANDIDATES[weight]
    for path in candidates:
        if path and Path(path).is_file():
            return path
    raise SystemExit(
        f"No {weight} sans font found. Install fonts-noto-core or "
        f"fonts-dejavu-core, or set NODCORD_BANNER_FONT_{weight.upper()}."
    )


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(find_font(weight), size * SCALE)


def text_width(draw: ImageDraw.ImageDraw, text: str, fnt) -> float:
    return draw.textlength(text, font=fnt) / SCALE


def fit_font(draw, text, weight, start_size, max_width, min_size=28):
    """Largest font size <= start_size at which text fits max_width."""
    size = start_size
    while size > min_size:
        fnt = font(weight, size)
        if text_width(draw, text, fnt) <= max_width:
            return fnt, size
        size -= 2
    fnt = font(weight, min_size)
    if text_width(draw, text, fnt) > max_width:
        raise ValueError(f"Text does not fit ({max_width}px): {text!r}")
    return fnt, min_size


def wrap_title(draw, title, max_width, start_size=56):
    """Wrap the title to at most two lines, shrinking the font if needed."""
    words = title.split()
    for size in range(start_size, 33, -2):
        fnt = font("regular", size)
        lines, current = [], ""
        for word in words:
            trial = f"{current} {word}".strip()
            if text_width(draw, trial, fnt) <= max_width or not current:
                current = trial
            else:
                lines.append(current)
                current = word
        if current:
            lines.append(current)
        if len(lines) <= 2 and all(
            text_width(draw, line, fnt) <= max_width for line in lines
        ):
            return lines, fnt, size
    raise ValueError(f"Title does not fit in two lines: {title!r}")


def draw_background(img: Image.Image) -> None:
    w, h = img.size
    gradient = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(h - 1, 1)
        gradient.putpixel(
            (0, y),
            tuple(round(BG_TOP[i] + (BG_BOTTOM[i] - BG_TOP[i]) * t) for i in range(3)),
        )
    img.paste(gradient.resize((w, h)), (0, 0))

    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        [(w * 0.58, -h * 0.55), (w * 1.12, h * 0.62)], fill=CYAN + (52,)
    )
    gd.ellipse(
        [(-w * 0.18, h * 0.55), (w * 0.34, h * 1.35)], fill=ORANGE + (40,)
    )
    img.paste(
        Image.alpha_composite(img.convert("RGBA"), glow.filter(ImageFilter.GaussianBlur(90 * SCALE))).convert("RGB"),
        (0, 0),
    )

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    step = 40 * SCALE
    for x in range(0, w, step):
        od.line([(x, 0), (x, h)], fill=(255, 255, 255, 9), width=SCALE)
    for y in range(0, h, step):
        od.line([(0, y), (w, y)], fill=(255, 255, 255, 9), width=SCALE)
    # Node network, echoing the cords in the branding banner.
    nodes = [(0.925, 0.38), (0.965, 0.58), (0.915, 0.80), (0.97, 0.94)]
    cords = [(0, 1), (1, 2), (2, 3)]
    for a, b in cords:
        od.line(
            [(nodes[a][0] * w, nodes[a][1] * h), (nodes[b][0] * w, nodes[b][1] * h)],
            fill=CYAN + (70,),
            width=2 * SCALE,
        )
    for i, (nx, ny) in enumerate(nodes):
        colour = ORANGE if i % 2 else CYAN
        r = 7 * SCALE
        od.ellipse(
            [(nx * w - r, ny * h - r), (nx * w + r, ny * h + r)],
            outline=colour + (200,),
            width=2 * SCALE,
        )
        r = 2.5 * SCALE
        od.ellipse(
            [(nx * w - r, ny * h - r), (nx * w + r, ny * h + r)],
            fill=colour + (230,),
        )
    img.paste(Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB"), (0, 0))


def draw_n_mark(img: Image.Image, x: int, y: int, size: int) -> None:
    """Split-colour N: cyan above a diagonal, orange below it."""
    w, h = img.size
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    s = SCALE
    # N as a thick polyline: up the left stem, down the diagonal, up right.
    points = [
        ((x + size * 0.14) * s, (y + size) * s),
        ((x + size * 0.30) * s, y * s),
        ((x + size * 0.72) * s, (y + size) * s),
        ((x + size * 0.88) * s, (y + size * 0.10) * s),
    ]
    md.line(points, fill=255, width=round(size * 0.21) * s, joint="curve")
    for px, py in (points[0], points[1], points[2], points[3]):
        r = size * 0.105 * s
        md.ellipse([(px - r, py - r), (px + r, py + r)], fill=255)

    colour = Image.new("RGB", (w, h), CYAN)
    cd = ImageDraw.Draw(colour)
    # Diagonal split, like the branding mark.
    cd.polygon(
        [
            (0, (y + size * 0.60) * s),
            (w, (y + size * 0.36) * s),
            (w, h),
            (0, h),
        ],
        fill=ORANGE,
    )
    img.paste(colour, (0, 0), mask)


def draw_pill(draw, x, y, text, colour):
    fnt = font("bold", 25)
    tracking = 3
    width = sum(text_width(draw, ch, fnt) + tracking for ch in text) - tracking
    pad_x, height = 22, 46
    s = SCALE
    draw.rounded_rectangle(
        [(x * s, y * s), ((x + width + pad_x * 2) * s, (y + height) * s)],
        radius=height // 2 * s,
        outline=colour + (255,),
        width=2 * s,
    )
    cx = x + pad_x
    for ch in text:
        draw.text((cx * s, (y + height / 2) * s), ch, font=fnt, fill=colour, anchor="lm")
        cx += text_width(draw, ch, fnt) + tracking
    return width + pad_x * 2


def draw_tracked(draw, x, y, text, fnt, fill, tracking):
    cx = x
    for ch in text:
        draw.text((cx * SCALE, y * SCALE), ch, font=fnt, fill=fill, anchor="lm")
        cx += text_width(draw, ch, fnt) + tracking
    return cx - x - tracking


def render_banner(version: str, title: str, kind: str = "release") -> Image.Image:
    if not VERSION_RE.match(version):
        raise ValueError(f"Not a semantic version: {version!r}")
    if kind not in KIND_LABELS:
        raise ValueError(f"Unknown kind {kind!r}, expected one of {sorted(KIND_LABELS)}")
    if not title.strip():
        raise ValueError("Title must not be empty")

    img = Image.new("RGB", (WIDTH * SCALE, HEIGHT * SCALE), BG_TOP)
    draw_background(img)
    draw = ImageDraw.Draw(img, "RGBA")
    s = SCALE

    draw_n_mark(img, x=96, y=118, size=210)
    draw = ImageDraw.Draw(img, "RGBA")

    text_x, text_right = 400, WIDTH - 96
    max_width = text_right - text_x

    # Eyebrow: wordmark + kind pill on one line.
    eyebrow = font("bold", 30)
    draw_tracked(draw, text_x, 104, "NODCORD", eyebrow, CYAN, tracking=8)
    pill_colour = ORANGE if kind == "prerelease" else CYAN
    pill_text = KIND_LABELS[kind]
    pill_font = font("bold", 25)
    pill_w = (
        sum(text_width(draw, ch, pill_font) + 3 for ch in pill_text) - 3 + 44
    )
    draw_pill(draw, text_right - pill_w, 81, pill_text, pill_colour)

    # Version, the dominant element.
    version_text = f"v{version}"
    version_font, _ = fit_font(draw, version_text, "bold", 168, max_width, min_size=84)
    draw.text((text_x * s, 132 * s), version_text, font=version_font, fill=WHITE, anchor="la")

    # Release title, up to two lines.
    lines, title_font, title_size = wrap_title(draw, title.strip(), max_width)
    line_height = round(title_size * 1.22)
    title_y = 322
    for i, line in enumerate(lines):
        draw.text(
            (text_x * s, (title_y + i * line_height) * s),
            line,
            font=title_font,
            fill=LIGHT,
            anchor="la",
        )

    # Gradient accent rule under the title block.
    rule_y = title_y + len(lines) * line_height + 20
    rule_w = 340
    for i in range(rule_w):
        t = i / max(rule_w - 1, 1)
        colour = tuple(round(CYAN[c] + (ORANGE[c] - CYAN[c]) * t) for c in range(3))
        draw.line(
            [((text_x + i) * s, rule_y * s), ((text_x + i) * s, (rule_y + 6) * s)],
            fill=colour,
            width=s,
        )

    # Tagline, bottom left under the mark.
    tagline = font("bold", 21)
    draw_tracked(draw, 96, 392, "DISCORD", tagline, MUTED, tracking=5)
    draw_tracked(draw, 96, 424, "AUTOMATION", tagline, MUTED, tracking=5)

    return img.resize((WIDTH, HEIGHT), Image.LANCZOS)


def expected_chain() -> list[str]:
    chain = [f"0.{minor}.{patch}" for minor in range(1, 10) for patch in range(10)]
    return chain + ["1.0.0-beta.1"]


def load_manifest(path: Path) -> list[dict]:
    data = json.loads(path.read_text(encoding="utf-8"))
    entries = data["releases"] if isinstance(data, dict) else data
    for entry in entries:
        if not VERSION_RE.match(entry["version"]):
            raise ValueError(f"Manifest: bad version {entry['version']!r}")
        if entry.get("kind", "release") not in KIND_LABELS:
            raise ValueError(f"Manifest: bad kind for {entry['version']}")
        if not entry["title"].strip():
            raise ValueError(f"Manifest: empty title for {entry['version']}")
    return entries


def check(manifest: Path, out_dir: Path) -> int:
    entries = load_manifest(manifest)
    versions = [e["version"] for e in entries]
    problems: list[str] = []
    if versions != expected_chain():
        problems.append(
            "Manifest does not match the 0.1.0-0.9.9 + 1.0.0-beta.1 chain "
            f"({len(versions)} entries)"
        )
    sizes = []
    for entry in entries:
        path = out_dir / f"v{entry['version']}.png"
        if not path.is_file():
            problems.append(f"Missing banner: {path.name}")
            continue
        with Image.open(path) as img:
            if img.size != (WIDTH, HEIGHT):
                problems.append(f"{path.name}: size {img.size}, expected {(WIDTH, HEIGHT)}")
            if img.mode != "RGB":
                problems.append(f"{path.name}: mode {img.mode}, expected RGB")
        sizes.append(path.stat().st_size)
        # Re-measure the text exactly as rendering does (fit or raise).
        probe = ImageDraw.Draw(Image.new("RGB", (WIDTH * SCALE, HEIGHT * SCALE)))
        try:
            fit_font(probe, f"v{entry['version']}", "bold", 168, WIDTH - 96 - 400, min_size=84)
            wrap_title(probe, entry["title"].strip(), WIDTH - 96 - 400)
        except ValueError as exc:
            problems.append(f"v{entry['version']}: {exc}")
    if sizes:
        print(
            f"Checked {len(entries)} manifest entries, {len(sizes)} PNG files, "
            f"sizes {min(sizes)}-{max(sizes)} bytes, "
            f"total {sum(sizes)} bytes."
        )
    if problems:
        for problem in problems:
            print(f"ERROR: {problem}", file=sys.stderr)
        return 1
    print("All banners present, 1600x500 RGB, titles fit.")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--version", help="semantic version, e.g. 0.4.8 (default: package.json)")
    parser.add_argument("--title", help="release title shown on the banner")
    parser.add_argument("--kind", default="release", choices=sorted(KIND_LABELS))
    parser.add_argument("--out", type=Path, help="output PNG path (single banner)")
    parser.add_argument("--all", action="store_true", help="render every manifest entry")
    parser.add_argument("--check", action="store_true", help="QA only, render nothing")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    args = parser.parse_args(argv)

    if args.check:
        return check(args.manifest, args.out_dir)

    if args.all:
        entries = load_manifest(args.manifest)
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for entry in entries:
            img = render_banner(entry["version"], entry["title"], entry.get("kind", "release"))
            path = args.out_dir / f"v{entry['version']}.png"
            img.save(path, optimize=True)
            print(f"{path.relative_to(REPO_ROOT)}  {entry['title']}")
        print(f"{len(entries)} banners written to {args.out_dir}")
        return 0

    version = args.version
    if not version:
        package = json.loads((REPO_ROOT / "package.json").read_text(encoding="utf-8"))
        version = package["version"]
    if not args.title:
        parser.error("--title is required for a single banner")
    out = args.out or (args.out_dir / f"v{version}.png")
    out.parent.mkdir(parents=True, exist_ok=True)
    render_banner(version, args.title, args.kind).save(out, optimize=True)
    print(f"{out}  v{version}  {args.title}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except ValueError as exc:
        raise SystemExit(f"error: {exc}") from exc
