"""Draw the README header: T.E.T.H.E.R. powering up.

Original line art: a reactor core that ignites coil by coil, armour-plate
lettering, a reactor in place of every dot, and an assistant's voice wave.
Run: python3 docs/readme/make-header.py
"""
import math
import pathlib

ICE, WHITE, GOLD, AMBER = "#A8ECF7", "#F4FEFF", "#FFD27A", "#FFA826"
RED, DEEP, DIM, BG = "#C8242B", "#5C0E13", "#2C4650", "#05080C"
WORDS = [("T", "Tie-off"), ("E", "Evaluation"), ("T", "Trajectory"),
         ("H", "Hazard"), ("E", "Early"), ("R", "Readout")]
W, H = 1200, 450
MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
CX, CY = 188, 176


def point(r, degrees):
    a = math.radians(degrees - 90)
    return CX + r * math.cos(a), CY + r * math.sin(a)


def sector(r_in, r_out, start, end):
    p1, p2 = point(r_out, start), point(r_out, end)
    p3, p4 = point(r_in, end), point(r_in, start)
    return "M%.1f %.1f A%d %d 0 0 1 %.1f %.1f L%.1f %.1f A%d %d 0 0 0 %.1f %.1f Z" % (
        p1 + (r_out, r_out) + p2 + p3 + (r_in, r_in) + p4)


def circle(r, extra, cx=CX, cy=CY):
    return '<circle cx="%d" cy="%d" r="%d" %s/>' % (cx, cy, r, extra)


def spin(inner, cls="spin"):
    return '<g class="%s" style="transform-origin:%dpx %dpx">%s</g>' % (cls, CX, CY, inner)


def ticks(r, count):
    out = []
    for i in range(count):
        a, long = i * 360 / count, 11 if i % 6 == 0 else 5
        (x1, y1), (x2, y2) = point(r, a), point(r + long, a)
        out.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s"/>' % (x1, y1, x2, y2, DIM))
    return "".join(out)


def reactor():
    coils = []
    for i in range(10):
        start, end = i * 36 + 4, i * 36 + 32
        windings = "".join(
            '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="1.6"/>'
            % (point(57, start + k * 7) + point(83, start + k * 7) + (AMBER,))
            for k in (1, 2, 3))
        coils.append(
            '<path d="%s" fill="#0E1D24" stroke="%s"/>'
            '<g class="ignite" style="animation-delay:%.2fs"><path d="%s" fill="%s" opacity="0.88" filter="url(#glow)"/>%s</g>'
            % (sector(55, 85, start, end), DIM, 0.25 + i * 0.11, sector(55, 85, start, end), ICE, windings))
    return "".join([
        '<circle class="halo" cx="%d" cy="%d" r="132" fill="url(#aura)"/>' % (CX, CY),
        spin(ticks(114, 96), "spin slow"),
        circle(101, 'fill="none" stroke="%s" stroke-width="11"' % DEEP),
        circle(107, 'fill="none" stroke="%s" stroke-width="2"' % RED),
        circle(94, 'fill="none" stroke="%s" stroke-width="1.5"' % AMBER),
        "".join(coils),
        spin(circle(48, 'fill="none" stroke="%s" stroke-width="2" stroke-dasharray="38 12"' % ICE), "spin back"),
        circle(40, 'fill="%s" stroke="%s" stroke-width="3"' % (BG, GOLD)),
        '<circle class="core" cx="%d" cy="%d" r="33" fill="url(#core)"/>' % (CX, CY),
        spin(circle(22, 'fill="none" stroke="%s" stroke-width="1.5" stroke-dasharray="10 6"' % WHITE)),
    ])


def worker():
    top = CY + 108
    return "".join([
        '<g class="swing" style="transform-origin:%dpx %dpx">' % (CX, CY),
        '<line class="tether" x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="2.5"/>' % (CX, CY + 34, CX, top + 38, ICE),
        circle(10, 'fill="%s" stroke="%s" stroke-width="2"' % (BG, ICE), cy=top + 50),
        '<path d="M%d %d a14 11 0 0 1 28 0 z" fill="%s"/>' % (CX - 14, top + 46, AMBER),
        '<path d="M%d %d v26 M%d %d l-18 12 M%d %d l18 12 M%d %d l-11 23 M%d %d l11 23" stroke="%s" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
        % (CX, top + 60, CX, top + 66, CX, top + 66, CX, top + 86, CX, top + 86, ICE),
        "</g>",
    ])


def lettering():
    out, x0, step = [], 392, 128
    for i, (letter, word) in enumerate(WORDS):
        x, delay = x0 + i * step, 1.35 + i * 0.26
        glyph = ('<text x="%d" y="224" font-family="%s" font-size="112" font-weight="800" fill="url(#plate)" '
                 'stroke="%s" stroke-width="5" paint-order="stroke" text-anchor="middle">%s</text>' % (x, MONO, RED, letter))
        for half, cls in (("upper", "drop"), ("lower", "rise")):
            out.append('<g class="%s" style="animation-delay:%.2fs"><g clip-path="url(#%s)">%s</g></g>' % (cls, delay, half, glyph))
        dot = x + 55
        out.append(
            '<g class="lit" style="animation-delay:%.2fs">'
            '<circle cx="%d" cy="215" r="9" fill="%s" stroke="%s" stroke-width="2"/>'
            '<circle cx="%d" cy="215" r="4.5" fill="%s" filter="url(#glow)"/></g>' % (delay + 0.34, dot, BG, GOLD, dot, WHITE))
        out.append(
            '<g class="lit" style="animation-delay:%.2fs">'
            '<line x1="%d" y1="250" x2="%d" y2="250" stroke="%s" stroke-width="2"/>'
            '<text x="%d" y="276" font-family="%s" font-size="16" fill="%s" text-anchor="middle">%s</text></g>'
            % (delay + 0.2, x - 40, x + 40, DEEP, x, SANS, ICE, word))
    return "".join(out)


def voice_wave():
    bars, count = [], 52
    for i in range(count):
        height = 5 + 20 * abs(math.sin(i * 0.52)) * math.sin(math.pi * (i + 0.5) / count)
        x = 756 + i * 6.8
        bars.append('<rect class="talk" x="%.1f" y="%.1f" width="3" height="%.1f" rx="1.5" fill="%s" '
                    'style="transform-origin:%.1fpx 386px;animation-delay:-%.2fs"/>'
                    % (x, 386 - height / 2, height, ICE if i % 7 else AMBER, x, (i * 0.137) % 1.1))
    return "".join(bars)


def build():
    frame = "".join(
        '<path d="M%d %d %s" stroke="%s" stroke-width="3" fill="none"/>' % (x, y, d, RED)
        for x, y, d in [(18, 50, "v-32 h32"), (W - 50, 18, "h32 v32"),
                        (18, H - 50, "v32 h32"), (W - 50, H - 18, "h32 v-32")])
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %(w)d %(h)d" width="%(w)d" height="%(h)d" role="img" aria-labelledby="t">
<title id="t">A reactor core powers up beside the letters T.E.T.H.E.R., Tie-off Evaluation and Trajectory Hazard Early Readout, as they lock together like armour plates; a worker swings below on a tether</title>
<defs>
<linearGradient id="plate" x1="0" y1="130" x2="0" y2="226" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#FFF1CE"/><stop offset="0.48" stop-color="%(gold)s"/><stop offset="0.52" stop-color="%(amber)s"/><stop offset="1" stop-color="#D9760B"/>
</linearGradient>
<radialGradient id="core"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.45" stop-color="%(ice)s"/><stop offset="1" stop-color="%(ice)s" stop-opacity="0.05"/></radialGradient>
<radialGradient id="aura"><stop offset="0.25" stop-color="%(ice)s" stop-opacity="0.34"/><stop offset="1" stop-color="%(ice)s" stop-opacity="0"/></radialGradient>
<filter id="glow" x="-60%%" y="-60%%" width="220%%" height="220%%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="upper"><rect x="300" y="110" width="860" height="72"/></clipPath>
<clipPath id="lower"><rect x="300" y="181.5" width="860" height="60"/></clipPath>
</defs>
<style>
.ignite{animation:on .35s ease-out both}
@keyframes on{0%%{opacity:0}45%%{opacity:1}65%%{opacity:.35}100%%{opacity:1}}
.core{animation:flare 1s ease-out 1.15s both,beat 2.6s ease-in-out 2.2s infinite}
@keyframes flare{0%%{opacity:0}35%%{opacity:1}55%%{opacity:.4}100%%{opacity:1}}
@keyframes beat{50%%{opacity:.72}}
.halo{animation:flare 1s ease-out 1.15s both,beat 2.6s ease-in-out 2.2s infinite}
.drop{animation:drop .42s cubic-bezier(.2,.9,.25,1.15) both}
.rise{animation:rise .42s cubic-bezier(.2,.9,.25,1.15) both}
@keyframes drop{from{opacity:0;transform:translateY(-46px)}40%%{opacity:1}to{opacity:1;transform:none}}
@keyframes rise{from{opacity:0;transform:translateY(46px)}40%%{opacity:1}to{opacity:1;transform:none}}
.lit{animation:on .4s ease-out both}
.spin{animation:spin 16s linear infinite}.spin.back{animation-duration:9s;animation-direction:reverse}.spin.slow{animation-duration:70s}
@keyframes spin{to{transform:rotate(360deg)}}
.swing{animation:swing 3s ease-in-out infinite alternate}
@keyframes swing{from{transform:rotate(7deg)}to{transform:rotate(-7deg)}}
.talk{animation:talk 1.1s ease-in-out infinite alternate}
@keyframes talk{from{transform:scaleY(.25)}to{transform:scaleY(1.25)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="%(w)d" height="%(h)d" rx="18" fill="%(bg)s"/>
%(frame)s
%(worker)s
%(reactor)s
<g class="lit" style="animation-delay:.9s"><text x="352" y="76" font-family="%(mono)s" font-size="15" letter-spacing="4" fill="#7FA9B8">&gt; FALL CLEARANCE SYSTEM ONLINE</text></g>
%(letters)s
<line x1="352" y1="314" x2="1112" y2="314" stroke="%(deep)s" stroke-width="2"/>
<g class="lit" style="animation-delay:3.1s"><text x="352" y="356" font-family="%(sans)s" font-size="26" fill="%(white)s">See your fall before you take it.</text>
<text x="352" y="391" font-family="%(mono)s" font-size="15" letter-spacing="2" fill="%(amber)s">A LENS FOR SNAP SPECS</text>
%(wave)s</g>
</svg>
""" % {"w": W, "h": H, "ice": ICE, "white": WHITE, "gold": GOLD, "amber": AMBER, "bg": BG, "deep": DEEP,
       "mono": MONO, "sans": SANS, "frame": frame, "worker": worker(), "reactor": reactor(),
       "letters": lettering(), "wave": voice_wave()}


if __name__ == "__main__":
    target = pathlib.Path(__file__).with_name("header.svg")
    target.write_text(build())
    print(target, target.stat().st_size, "bytes")
