# Redraws the capital T of public/font/EhmckeFederfraktur.woff2: the old one, with its sweep at the bottom, read as an L.
# The bar is the original one, the straight stem ends in the foot of the small t. Needs: pip install fonttools brotli skia-pathops
import pathops
from fontTools.ttLib import TTFont
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

FILE = 'public/font/EhmckeFederfraktur.woff2'
BAR = 'M-50 800 L700 800 L700 380 L420 495 L345 540 L300 560 L200 560 L200 380 L-50 380 Z'  # what stays of the old letter
STEM = 'M292 640 C288 560 258 520 250 470 C246 360 250 250 250 176 C244 144 220 114 202 78 C250 46 306 22 344 -9 C396 24 434 70 452 116 C430 134 408 146 386 164 C396 250 398 380 396 470 C396 510 404 540 428 562 L428 640 Z'

def shape(d):
    p = pathops.Path()
    parse_path(d, p.getPen())
    return p

font = TTFont(FILE)
glyphs, old, pen = font.getGlyphSet(), pathops.Path(), TTGlyphPen(None)
glyphs['T'].draw(old.getPen(glyphSet=glyphs))
bar = pathops.op(old, shape(BAR), pathops.PathOp.INTERSECTION)
pathops.op(bar, shape(STEM), pathops.PathOp.UNION).draw(Cu2QuPen(pen, 1))
font['glyf']['T'] = pen.glyph()
font['glyf']['T'].recalcBounds(font['glyf'])
font['hmtx']['T'] = (545, font['glyf']['T'].xMin)
if 'hdmx' in font: del font['hdmx']  # widths of the old letter for small sizes
font.save(FILE)
