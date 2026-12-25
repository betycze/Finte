# Makes public/font/EhmckeFederfraktur.woff2 out of the original next to this file: the same letters, but the ones people
# misread are redrawn with the same pen. Run from the root. Needs: pip install fonttools brotli skia-pathops
import os
import sys
import pathops
from fontTools.misc.transform import Transform
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

font = TTFont(os.path.join(os.path.dirname(__file__), 'EhmckeFederfraktur.woff2'))
glyphs, glyf, hmtx = font.getGlyphSet(), font['glyf'], font['hmtx']

def shape(*paths):
    p = pathops.Path()
    for d in paths:
        q = pathops.Path()
        parse_path(d, q.getPen())
        p = pathops.op(p, q, pathops.PathOp.UNION)
    return p

def letter(name, matrix=(1, 0, 0, 1, 0, 0)):
    p = pathops.Path()
    glyphs[name].draw(TransformPen(p.getPen(glyphSet=glyphs), Transform(*matrix)))
    return p

both = lambda a, b: pathops.op(a, b, pathops.PathOp.UNION)
within = lambda a, d: pathops.op(a, shape(d), pathops.PathOp.INTERSECTION)
new = {}

# T: the sweep at the bottom made it an L. The old bar on a straight stem with the foot of the small t.
new['T'] = both(within(letter('T'), 'M-50 800 L700 800 L700 380 L420 495 L345 540 L300 560 L200 560 L200 380 L-50 380 Z'),
    shape('M292 640 C288 560 258 520 250 470 C246 360 250 250 250 176 C244 144 220 114 202 78 C250 46 306 22 344 -9 C396 24 434 70 452 116 C430 134 408 146 386 164 C396 250 398 380 396 470 C396 510 404 540 428 562 L428 640 Z')), 545
# V: closed at the waist, so a B.
new['V'] = shape('M14 560 C44 660 126 734 214 734 C284 732 312 690 316 620 C322 470 344 320 388 172 C438 280 476 420 478 530 C476 588 452 622 418 648 L532 738 C600 700 634 640 622 556 C598 372 508 146 356 -10 C250 88 190 290 180 508 C176 586 158 622 122 622 C84 620 50 600 28 552 Z'), 628
# v: the same, small. It was an n in some words and a b in others.
new['v'] = shape('M6 424 L92 520 C140 492 160 450 166 396 C174 300 190 220 218 150 C252 230 272 310 274 380 C272 420 256 446 236 466 L318 524 C364 492 384 446 378 390 C364 250 304 96 212 -10 C130 76 84 210 74 340 C68 390 44 414 6 424 Z'), 382
# A: open at the top, so a U.
new['A'] = shape('M206 640 L334 742 C392 640 448 410 506 196 C518 158 544 142 588 146 L604 122 C572 66 526 20 478 -10 C432 14 396 54 382 108 C346 272 300 470 250 584 C240 606 224 624 206 640 Z',
    'M296 640 C254 470 196 300 124 160 C102 124 72 100 28 84 L34 66 C84 54 122 24 154 -10 C192 14 226 42 262 62 L250 84 C218 90 202 112 210 152 C234 290 282 440 326 560 Z',
    'M112 262 C150 312 196 318 246 296 C300 274 360 284 432 322 L452 236 C390 190 330 180 262 204 C210 222 164 226 122 196 Z'), 600
# H: a bowl on a tail that nobody took for a letter. Two stems and a bar, the first with the hook of V.
new['H'] = shape('M14 560 C44 660 110 734 196 734 C252 732 276 690 276 620 C270 440 270 270 276 172 C292 148 316 132 338 114 C318 66 278 22 232 -9 C190 22 134 46 84 78 C104 112 126 140 132 176 C126 300 126 420 130 530 C132 596 120 624 94 622 C66 620 44 598 28 552 Z',
    'M362 604 L478 738 L608 636 C574 606 558 586 556 540 C550 400 550 260 556 172 C574 150 602 134 626 114 C606 66 562 22 514 -9 C472 22 414 46 362 78 C382 112 406 140 412 176 C406 300 406 440 410 540 C408 576 390 590 362 604 Z',
    'M200 306 C250 350 300 376 352 366 C392 360 430 368 480 404 L480 312 C436 270 392 254 340 262 C290 268 244 248 200 210 Z'), 644
# I: the twin of J.
new['I'] = shape('M66 604 L182 738 L312 636 C278 606 262 586 260 540 C254 400 254 260 260 172 C278 150 306 134 330 114 C310 66 266 22 218 -9 C176 22 118 46 66 78 C86 112 110 142 116 176 C110 300 110 440 114 540 C112 576 94 590 66 604 Z'), 350
# k: a t with a flag.
new['k'] = both(letter('l'), shape('M118 262 C142 300 168 345 186 402 C210 440 262 482 290 508 L306 503 C334 478 358 468 384 454 C376 420 330 372 284 352 C252 350 226 366 204 392 C186 350 160 300 118 236 Z',
    'M118 318 C150 330 182 350 208 384 C250 340 276 262 292 180 C300 146 322 126 366 112 L372 97 C346 56 316 18 282 -8 C260 2 242 20 226 40 C240 74 232 120 222 160 C206 222 178 268 118 288 Z')), 372
# f: the arm hung on a hair and looked like the dot of a j.
new['f'] = both(within(letter('f'), 'M-100 -300 L600 -300 L600 500 L-100 500 Z'),
    shape('M44 430 C48 600 84 722 192 742 C250 738 296 712 344 704 C334 656 296 610 250 588 C222 606 192 616 172 602 C156 576 158 520 158 430 Z')), 335
# x: an r.
new['x'] = shape('M8 408 L104 516 C150 490 172 452 188 408 L276 172 C290 132 314 116 356 122 L370 104 C340 52 300 14 258 -10 C218 10 188 40 172 84 L84 336 C70 376 46 398 8 408 Z',
    'M330 510 C362 494 384 466 388 430 C346 420 318 396 296 360 L134 96 C122 54 92 18 54 -10 C30 14 12 42 6 76 C44 86 66 108 86 140 L248 412 C268 452 296 484 330 510 Z'), 384
# y: an n with a tail.
new['y'] = both(letter('u'), shape('M218 140 L330 150 C338 60 300 -40 226 -112 C176 -160 120 -192 60 -206 C36 -190 20 -166 14 -138 C70 -132 130 -108 172 -64 C214 -20 232 50 218 140 Z')), None
# the hyphen: two strokes, so an equals sign
new['hyphen'] = pathops.op(letter('hyphen', (1, 0, 0, 1, -40, -90)), shape('M-100 236 L600 236 L600 600 L-100 600 Z'), pathops.PathOp.INTERSECTION), 350
# The figures: some sat on the line and some hung below it, so a score jumped up and down in its box. Now all stand on the line,
# are equally tall and no longer touch.
for name in 'zero one two three four five six seven eight nine'.split():
    g = glyf[name]
    tall = 645 / (g.yMax - g.yMin)
    wide = 1 + (tall - 1) * .5
    new[name] = letter(name, (wide, 0, 0, tall, 12 - 2 * wide, -6 - g.yMin * tall)), round(hmtx[name][0] * wide) + 20

# Czech: the accents of the font on the letters it does not have. d and t carry an apostrophe, as they do in print.
def box(p): return p.bounds
def accent(mark, base, lift, dx=0):
    b, m = box(letter(base)) if base not in new else box(new[base][0]), box(letter(mark))
    return both(new[base][0] if base in new else letter(base), letter(mark, (1, 0, 0, 1, (b[0] + b[2] - m[0] - m[2]) / 2 + dx, b[3] + lift - m[1])))
def beside(base, x, top):
    m = box(letter('quoteright'))
    return both(letter(base), letter('quoteright', (.8, 0, 0, .8, x - m[0] * .8, top - m[3] * .8)))
CZECH = {'č': ('ccaron', 'c'), 'ě': ('ecaron', 'e'), 'ň': ('ncaron', 'n'), 'ř': ('rcaron', 'r'), 'Č': ('Ccaron', 'C'), 'Ď': ('Dcaron', 'D'), 'Ě': ('Ecaron', 'E'), 'Ň': ('Ncaron', 'N'), 'Ř': ('Rcaron', 'R'), 'Ť': ('Tcaron', 'T')}
for name, base in CZECH.values():
    new[name] = accent('caron', base, 14 if base.islower() else 6), new[base][1] if base in new else hmtx[base][0]
new['uring'], new['Uring'] = (accent('ring', 'u', 14), hmtx['u'][0]), (accent('ring', 'U', 6), hmtx['U'][0])
new['dcaron'], new['tcaron'] = (beside('d', hmtx['d'][0] - 4, 770), hmtx['d'][0] + 96), (beside('t', hmtx['t'][0] + 22, 770), hmtx['t'][0] + 118)
CZECH |= {'ů': ('uring', 'u'), 'Ů': ('Uring', 'U'), 'ď': ('dcaron', 'd'), 'ť': ('tcaron', 't')}
font.setGlyphOrder(font.getGlyphOrder() + [name for name, _ in CZECH.values()])
for char, (name, _) in CZECH.items():
    for table in font['cmap'].tables:
        if table.isUnicode(): table.cmap[ord(char)] = name

for name, (path, width) in new.items():
    pen = TTGlyphPen(None)
    path.draw(Cu2QuPen(pen, 1))
    glyf[name] = pen.glyph()
    glyf[name].recalcBounds(glyf)
    hmtx[name] = (width or hmtx['u'][0], glyf[name].xMin)
for name in font.getGlyphOrder():  # letters with accents are as wide as the letter under them
    g = glyf[name]
    if g.isComposite() and g.components[0].glyphName in new:
        g.recalcBounds(glyf)
        hmtx[name] = (hmtx[g.components[0].glyphName][0], g.xMin)
for table in 'hdmx', 'LTSH', 'VDMX':
    if table in font: del font[table]  # widths of the old letters for small sizes
font.save(sys.argv[1] if len(sys.argv) > 1 else 'public/font/EhmckeFederfraktur.woff2')
