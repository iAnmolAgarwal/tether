"""Draw the Devpost thumbnail and gallery images from real frames of the app.

Frames come from docs/video/render/footage/run3-film.mp4. The lettering follows
docs/readme/header.svg. Needs ffmpeg and Google Chrome.
Run: python3 docs/devpost/make-images.py [name ...] [--work DIR]
"""
import argparse
import pathlib
import subprocess
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
FOOTAGE = HERE.parent / "video" / "render" / "footage" / "run3-film.mp4"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

WHITE, GOLD, AMBER, RED, BG = "#F4FEFF", "#FFD27A", "#FFA826", "#C8242B", "#05080C"
SKY = "#01020C"  # the empty background of the footage
W, H = 1500, 1000
FW, FH = 1594, 1834  # footage frame size
SANS = "-apple-system, 'Helvetica Neue', sans-serif"


def grab(work, seconds):
    target = work / ("f_%s.bmp" % seconds)  # BMP: no colour tags, so Chrome keeps the values
    subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-ss", str(seconds), "-i", str(FOOTAGE),
                    "-frames:v", "1", "-y", str(target)], check=True)
    return target


def corners():
    return "".join(
        '<path d="M%d %d %s" stroke="%s" stroke-width="5" fill="none"/>' % (x, y, d, RED)
        for x, y, d in [(24, 68, "v-44 h44"), (W - 68, 24, "h44 v44"),
                        (24, H - 68, "v44 h44"), (W - 68, H - 24, "h44 v-44")])


def lettering(x0, baseline):
    out, size, step, tall = [], 156, 142, 1.4
    for i, letter in enumerate("TETHER"):
        x = x0 + i * step
        out.append('<text transform="translate(%d %d) scale(1 %s)" font-family="Plate" font-size="%d" font-weight="850" '
                   'fill="url(#plate)" stroke="%s" stroke-width="9" paint-order="stroke" text-anchor="middle">%s</text>'
                   % (x, baseline, tall, size, RED, letter))
        dot = x + 69
        out.append('<circle cx="%d" cy="%d" r="15" fill="%s" stroke="%s" stroke-width="3.5"/>'
                   '<circle cx="%d" cy="%d" r="7" fill="%s" filter="url(#glow)"/>'
                   % (dot, baseline - 15, BG, GOLD, dot, baseline - 15, WHITE))
    return "".join(out)


def paint():
    """The gold plate fill and the reactor glow used by the lettering."""
    return """<linearGradient id="plate" x1="0" y1="%(captop).1f" x2="0" y2="0" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#FFF1CE"/><stop offset="0.48" stop-color="%(gold)s"/><stop offset="0.52" stop-color="%(amber)s"/><stop offset="1" stop-color="#D9760B"/>
</linearGradient>
<filter id="glow" x="-120%%" y="-120%%" width="340%%" height="340%%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>""" % {
        "captop": -156 * 0.705, "gold": GOLD, "amber": AMBER}


def thumbnail(work):
    frame = grab(work, 41.2)
    scale = H / 1820  # trims the thin strips above and below the app's picture
    left, top = W - FW * scale, -6 * scale
    baseline = 298
    return """<defs>%(paint)s
<linearGradient id="edge" x1="%(left).1f" y1="0" x2="%(fade).1f" y2="0" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="%(sky)s"/><stop offset="1" stop-color="%(sky)s" stop-opacity="0"/>
</linearGradient>
</defs>
<rect width="%(w)d" height="%(h)d" fill="%(sky)s"/>
<image href="%(frame)s" x="%(left).1f" y="%(top).1f" width="%(iw).1f" height="%(ih).1f" preserveAspectRatio="none"/>
<rect x="%(under).1f" y="0" width="%(span).1f" height="%(h)d" fill="url(#edge)"/>
%(corners)s
%(letters)s
<g font-family="%(sans)s" font-weight="700" font-size="92" fill="%(white)s" letter-spacing="-1">
<text x="60" y="584">See your fall</text>
<text x="60" y="692">before you take it.</text>
</g>""" % {"paint": paint(), "sky": SKY, "w": W, "h": H,
           "frame": frame.as_uri(), "left": left, "top": top, "iw": FW * scale, "ih": FH * scale,
           "under": left - 2, "span": 182, "fade": left + 180, "corners": corners(),
           "letters": lettering(112, baseline), "sans": SANS, "white": WHITE}


def render(work, name, body):
    page = work / (name + ".html")
    shot = work / (name + ".png")
    page.write_text(
        '<!doctype html><meta charset="utf-8"><style>'
        '@font-face{font-family:Plate;src:url("file:///System/Library/Fonts/SFNSMono.ttf");font-weight:100 900}'
        'html,body{margin:0;padding:0;background:%s;overflow:hidden}svg{display:block}</style>'
        '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>'
        % (SKY, W, H, W, H, body))
    shot.unlink(missing_ok=True)
    command = [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
               "--allow-file-access-from-files", "--force-device-scale-factor=1",
               "--user-data-dir=%s" % (work / "chrome"), "--window-size=%d,%d" % (W, H + 200),
               "--virtual-time-budget=4000", "--screenshot=%s" % shot, page.as_uri()]
    try:
        subprocess.run(command, check=False, timeout=60, capture_output=True)
    except subprocess.TimeoutExpired:
        pass  # headless Chrome can linger after the screenshot is written
    target = HERE / (name + ".jpg")
    subprocess.run(["ffmpeg", "-v", "error", "-i", str(shot), "-vf", "crop=%d:%d:0:0" % (W, H),
                    "-q:v", "2", "-pix_fmt", "yuvj444p", "-y", str(target)], check=True)
    print(target, target.stat().st_size, "bytes")


# name: (second in the film, crop x, y, width, height, heading, heading colour, caption)
GALLERY = {
    "gallery-1": (60.0, 0, 8, 1594, 1818, ["Choose your", "anchor"], "#A8ECF7",
                  ["At your feet, on a", "shoulder-height post,", "or on the overhead beam."]),
    "gallery-2": (76.0, 90, 230, 1360, 1360, ["Clearance", "short"], AMBER,
                  ["Shoulder-height post,", "1.8 m rope, 3.00 m drop.", "The card names a set-up", "to try instead."]),
    "gallery-3": (94.5, 0, 400, 1400, 1400, ["Hits the", "floor"], "#FF5546",
                  ["First person, past the", "roof edge: your fall at", "full size, measured", "part by part."]),
    "gallery-4": (120.2, 0, 60, 1594, 1700, ["Clear"], "#6BFF9E",
                  ["Overhead beam with the", "retractable lifeline:", "0.20 m beyond the", "safety margin."]),
    "gallery-5": (213.2, 0, 60, 1320, 1320, ["The safe", "area"], "#A8ECF7",
                  ["Seen from outside:", "the area drawn on the", "deck around your anchor."]),
    "gallery-6": (139.0, 94, 322, 1500, 1500, ["Column", "strike"], "#FF5546",
                  ["Walk past the safe area", "and a fall swings you", "into the column."]),
}


def gallery(name):
    def draw(work):
        seconds, cx, cy, cw, ch, heading, colour, caption = GALLERY[name]
        frame = grab(work, seconds)
        scale = H / ch
        left = W - cw * scale
        title = "".join('<text x="50" y="%d">%s</text>' % (500 - 84 * (len(heading) - 1 - i), line)
                        for i, line in enumerate(heading))
        body = "".join('<text x="52" y="%d">%s</text>' % (592 + 48 * i, line) for i, line in enumerate(caption))
        return (
            '<defs>%s<clipPath id="shot"><rect x="%.1f" y="0" width="%.1f" height="%d"/></clipPath></defs>'
            % (paint(), left, W - left, H)
            + '<rect width="%d" height="%d" fill="%s"/>' % (W, H, SKY)
            + '<g clip-path="url(#shot)"><image href="%s" x="%.1f" y="%.1f" width="%.1f" height="%.1f" preserveAspectRatio="none"/></g>'
            % (frame.as_uri(), left - cx * scale, -cy * scale, FW * scale, FH * scale)
            + '<rect x="%.1f" y="0" width="5" height="%d" fill="%s"/>' % (left - 5, H, RED)
            + '<g transform="translate(50 126) scale(0.45)">%s</g>' % lettering(48, 0)
            + '<g font-family="%s" font-weight="750" font-size="76" letter-spacing="-1" fill="%s">%s</g>' % (SANS, colour, title)
            + '<g font-family="%s" font-weight="500" font-size="34" fill="%s">%s</g>' % (SANS, WHITE, body))
    return draw


IMAGES = {"thumbnail": thumbnail, **{name: gallery(name) for name in GALLERY}}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("names", nargs="*")
    parser.add_argument("--work")
    args = parser.parse_args()
    work = pathlib.Path(args.work or tempfile.mkdtemp(prefix="devpost-")).resolve()
    work.mkdir(parents=True, exist_ok=True)
    for name in args.names or IMAGES:
        render(work, name, IMAGES[name](work))


if __name__ == "__main__":
    main()
