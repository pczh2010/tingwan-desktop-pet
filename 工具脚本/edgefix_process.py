import sys, glob
from PIL import Image
import numpy as np

d = sys.argv[1]
for f in sorted(glob.glob(d + "/frame_*.png")):
    im = Image.open(f).convert("RGBA")
    a = np.array(im)
    alpha = a[:,:,3].astype(np.int16)
    lum = a[:,:,:3].astype(np.int16).mean(axis=2)
    bg = alpha < 10
    near = bg.copy()
    for _ in range(2):
        grown = near.copy()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            grown |= np.roll(np.roll(near, dy, axis=0), dx, axis=1)
        near = grown
    dark_edge = (alpha > 100) & (lum < 105) & near
    alpha[dark_edge] = 0
    semi = (alpha > 10) & (alpha <= 100) & (lum < 105) & near
    alpha[semi] = (alpha[semi] * 0.4).astype(np.int16)
    a[:,:,3] = alpha.astype(np.uint8)
    Image.fromarray(a, "RGBA").save(f)
