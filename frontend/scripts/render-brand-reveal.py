"""Render the HarStream logo reveal. Requires Pillow and ffmpeg on PATH.
Run from the repository root: python frontend/scripts/render-brand-reveal.py
"""
from pathlib import Path
import math
import subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'public' / 'brand'
OUT.mkdir(parents=True, exist_ok=True)
W, H, FPS, SECONDS = 1280, 720, 30, 3.6
font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 62)
small = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 15)
def ease(x):
    x = max(0, min(1, x))
    return 1 - (1-x)**3

def curve(points):
    result = []
    for i in range(61):
        t = i/60
        result.append(tuple((1-t)**3*points[0][j] + 3*(1-t)**2*t*points[1][j] + 3*(1-t)*t*t*points[2][j] + t**3*points[3][j] for j in (0,1)))
    return result

# The same curves, colours and play symbol as public/harstream-mark.svg.
blue = curve([(32,20),(32,20),(24,45),(42,50)]) + curve([(42,50),(54,53),(40,80),(40,80)])
red = curve([(68,20),(68,20),(76,45),(58,50)]) + curve([(58,50),(46,53),(60,80),(60,80)])
base = Image.new('RGB', (W,H))
pix = base.load()
for y in range(H):
    for x in range(W):
        light = math.exp(-(((x-640)/480)**2 + ((y-310)/310)**2)*2)
        pix[x,y] = (int(7+7*light), int(12+12*light), int(19+17*light))

process = subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart',str(OUT/'harstream-reveal.mp4')], stdin=subprocess.PIPE)
for frame in range(round(SECONDS*FPS)):
    t = frame/FPS
    im = base.copy()
    layer = Image.new('RGBA',(W,H)); d = ImageDraw.Draw(layer)
    progress = ease((t-.15)/1.25)
    scale = 1.65 + .12*(1-progress)
    def pt(p): return (640+(p[0]-50)*scale, 277+(p[1]-50)*scale)
    for points, colour in [(blue,(0,210,244)),(red,(249,67,115))]:
        count = max(0, int(len(points)*progress))
        line = [pt(p) for p in points[:count]]
        if len(line)>1:
            for k in range(1,len(line)):
                f = k/len(points)
                c = tuple(int(v*(1-.25*f)) for v in colour)+(255,)
                d.line([line[k-1],line[k]],fill=c,width=18)
                x,y=line[k]; d.ellipse((x-9,y-9,x+9,y+9),fill=c)
    glow=layer.filter(ImageFilter.GaussianBlur(22))
    im = Image.alpha_composite(im.convert('RGBA'), glow)
    im = Image.alpha_composite(im, layer)
    layer=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(layer)
    alpha=int(255*ease((t-.9)/.55))
    d.polygon([pt((45,41)),pt((62,50)),pt((45,59))],fill=(246,244,238,alpha))
    a=ease((t-1.05)/.8)
    text='HarStream'; box=d.textbbox((0,0),text,font=font)
    d.text(((W-(box[2]-box[0]))/2, 370+12*(1-a)),text,font=font,fill=(242,236,226,int(255*a)))
    subtitle='A LITTLE WONDER. EVERY WATCH.'
    widths=[d.textlength(c,font=small)+3 for c in subtitle]
    x=(W-sum(widths))/2
    for c,width in zip(subtitle,widths):
        d.text((x,466),c,font=small,fill=(192,173,149,int(220*ease((t-1.5)/.7))))
        x+=width
    length=150*ease((t-1.45)/.9)
    d.line((640-length/2,516,640+length/2,516),fill=(181,150,111,int(140*a)),width=1)
    im=Image.alpha_composite(im,layer).convert('RGB')
    if frame == 83: im.save(OUT/'harstream-reveal-poster.jpg', quality=92)
    process.stdin.write(im.tobytes())
process.stdin.close()
if process.wait(): raise RuntimeError('ffmpeg failed')
print(OUT/'harstream-reveal.mp4')
