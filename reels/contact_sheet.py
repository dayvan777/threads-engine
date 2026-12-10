import sys, os
from PIL import Image, ImageDraw, ImageFont
d, out = sys.argv[1], sys.argv[2]
fs = sorted(f for f in os.listdir(d) if f.endswith('.png'))
cols, tw = 6, 270; th = tw * 1920 // 1080
rows = (len(fs) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (tw + 8) + 8, rows * (th + 40) + 8), '#1b1b1b')
dr = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(os.path.join(d, f)).convert('RGB').resize((tw, th), Image.LANCZOS)
    x, y = 8 + (i % cols) * (tw + 8), 8 + (i // cols) * (th + 40)
    sheet.paste(im, (x, y)); dr.text((x, y + th + 8), f"t={f.split('_')[1][:-4]}s", fill='#ddd')
sheet.save(out, quality=88); print('sheet ->', out)
