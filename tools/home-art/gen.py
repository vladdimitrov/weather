#!/usr/bin/env python3
"""Procedural pictures of the new home page (no photographs, no licences): the Earth at sunrise seen from space (hero),
the aurora and the snowy mountains (tiles). Run: python3 tools/home-art/gen.py  ->  images/home/*.webp
Swap any of them for a licensed photo with the same file name; nothing else has to change."""
import numpy as np
from PIL import Image, ImageFilter
import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'images', 'home')
rng = np.random.default_rng(7)

def fbm(h, w, octaves=6, base=4, persistence=0.55, seed=0):
    r = np.random.default_rng(seed)
    total = np.zeros((h, w), np.float32); amp = 1.0; norm = 0
    for o in range(octaves):
        n = base * (2 ** o)
        g = r.random((max(2, int(n * h / w)) + 1, n + 1)).astype(np.float32)
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        total += amp * (np.asarray(img, np.float32) / 255.0); norm += amp; amp *= persistence
    return total / norm

def stars(h, w, n, sky_mask=None, seed=1):
    r = np.random.default_rng(seed)
    layer = np.zeros((h, w), np.float32)
    ys = r.integers(0, h, n); xs = r.integers(0, w, n); br = r.random(n) ** 4
    layer[ys, xs] = br
    big = (br > 0.55)
    layer = np.asarray(Image.fromarray((layer * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3 if True else 1)), np.float32) / 255
    layer = layer * 1.6
    if sky_mask is not None: layer *= sky_mask
    return np.clip(layer, 0, 1)

def save(arr, name, q=80):
    img = Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8))
    img.save(os.path.join(OUT, name), 'WEBP', quality=q, method=6)
    print(name, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')

def lerp(a, b, t): return a + (b - a) * t

# ------------------------------------------------------------------ hero: Earth at sunrise
def hero(W=1600, H=640):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy, R = 1000.0, 1850.0, 1500.0     # the limb crosses the picture
    d = np.hypot(xx - cx, yy - cy)
    inside = d < R
    ang = np.arctan2(yy - cy, xx - cx)               # -pi/2 is straight up
    sun_ang = np.deg2rad(-74)                         # the Sun just behind the limb, upper right
    toward = np.cos(ang - sun_ang)                    # 1 near the sunrise point
    depth = (R - d) / R
    space = np.zeros((H, W, 3), np.float32)
    # background: deep navy, a little lighter near the horizon
    g = (yy / H)[..., None]
    space[:] = np.array([0.012, 0.03, 0.08]) * (0.6 + 0.8 * g)
    st = stars(H, W, 900)
    space += (st * (1 - np.clip(1.5 * (1 - d / (R + 260)), 0, 1)))[..., None] * np.array([0.9, 0.95, 1.0])
    # atmosphere glow outside the limb
    out = np.maximum(d - R, 0)
    glow = np.exp(-out / 34.0) * 0.9 + np.exp(-out / 120.0) * 0.35
    glow *= np.clip(0.28 + 1.1 * (toward + 0.2), 0, 1)
    atm = np.array([0.30, 0.62, 1.0])
    space += (glow * (~inside))[..., None] * atm
    # the planet: oceans and clouds on the day side, city lights on the night side
    f = fbm(H, W, 7, 5, 0.58, seed=3); c = fbm(H, W, 7, 7, 0.55, seed=11)
    day = np.clip((toward + 0.35) / 1.35, 0, 1) ** 1.2
    ocean = np.array([0.04, 0.22, 0.52]) * (0.45 + 0.9 * f[..., None]) 
    land = np.array([0.20, 0.28, 0.22]) * (0.5 + f[..., None])
    surf = np.where((f > 0.57)[..., None], land, ocean)
    cloud = np.clip((c - 0.5) * 3.2, 0, 1)[..., None] * np.array([0.95, 0.97, 1.0])
    surf = surf * (1 - 0.7 * cloud) + cloud * 0.9
    planet = surf * (day ** 1.4)[..., None] * 1.6
    rim = np.exp(-(R - d) / 26.0)
    planet += (rim * np.clip(toward + 0.5, 0, 1) ** 1.5)[..., None] * np.array([0.35, 0.65, 1.0]) * 1.4
    planet += (np.exp(-np.clip(R - d, 0, 400) / 5.0) * np.clip(toward + 0.6, 0, 1))[..., None] * np.array([0.7, 0.9, 1.0]) * 0.9
    # city lights where it is dark and the land is
    dark = np.clip(0.55 - toward, 0, 1)
    lights = np.clip((fbm(H, W, 6, 10, 0.6, seed=21) - 0.58) * 6, 0, 1) * (f > 0.52) * dark * np.clip(depth * 12, 0, 1)
    spk = (rng.random((H, W)) > 0.965).astype(np.float32)
    lights = lights * (0.35 + spk)
    planet += lights[..., None] * np.array([1.0, 0.72, 0.32]) * 1.2
    img = np.where(inside[..., None], planet, space)
    # the Sun: flare on the limb
    sx = cx + R * np.cos(sun_ang); sy = cy + R * np.sin(sun_ang)
    ds = np.hypot(xx - sx, yy - sy)
    flare = np.exp(-ds / 14.0) * 1.8 + np.exp(-ds / 70.0) * 0.8 + np.exp(-ds / 240.0) * 0.35
    streak = np.exp(-np.abs(yy - sy) / 5.0) * np.exp(-np.abs(xx - sx) / 380.0) * 0.55
    col = np.array([1.0, 0.86, 0.55])
    img += ((flare + streak)[..., None]) * col
    img = img / (1 + img * 0.25)                                # soft tone mapping
    img = np.power(np.clip(img, 0, 1), 0.92)
    save(img, 'hero-earth.webp', 78)

# ------------------------------------------------------------------ tile: aurora
def aurora(W=640, H=560):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    sky = np.zeros((H, W, 3), np.float32)
    t = (yy / H)[..., None]
    sky[:] = np.array([0.01, 0.03, 0.09]) * (1 - t) + np.array([0.02, 0.09, 0.16]) * t
    sky += stars(H, W, 380, seed=5)[..., None] * 0.9
    streaks = fbm(H, W, 6, 3, 0.6, seed=8)
    stripe = np.asarray(Image.fromarray((rng.random((8, 90)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
    warp = np.sin(xx / 70.0 + streaks * 5) * 38
    cy = H * 0.42 + warp + (streaks - 0.5) * 120
    prof = np.exp(-((yy - cy) / 62.0) ** 2) * (0.45 + 0.9 * stripe)
    top = np.exp(-np.clip(yy - cy, 0, None) / 70.0)
    prof = prof * (0.35 + 0.65 * top)
    k = np.clip((yy - cy + 80) / 220, 0, 1)[..., None]
    green = np.array([0.15, 1.0, 0.55]); teal = np.array([0.1, 0.8, 0.9]); purple = np.array([0.62, 0.25, 0.95])
    colr = green * (1 - k) + teal * k * 0.7
    colr = colr * (1 - np.clip((cy - yy) / 140, 0, 1)[..., None]) + purple * np.clip((cy - yy) / 140, 0, 1)[..., None]
    sky += prof[..., None] * colr * 1.3
    # a dark ridge with firs in front
    ridge = H * 0.80 + 40 * (fbm(1, W, 5, 3, 0.6, seed=13)[0] - 0.5) * 2
    m = (yy > ridge[None, :]).astype(np.float32)
    sky = sky * (1 - m[..., None]) + m[..., None] * np.array([0.012, 0.025, 0.04])
    firs = np.zeros((H, W), np.float32)
    for x0 in rng.integers(0, W, 40):
        base = ridge[min(x0, W - 1)] + 6; h = rng.integers(28, 70)
        for j in range(h):
            half = (j / h) * h * 0.18
            y = int(base - h + j)
            if 0 <= y < H: firs[y, max(0, int(x0 - half)):min(W, int(x0 + half) + 1)] = 1
    sky = sky * (1 - firs[..., None]) + firs[..., None] * np.array([0.008, 0.018, 0.03])
    save(np.clip(sky / (1 + sky * 0.2), 0, 1), 'tile-aurora.webp', 80)

# ------------------------------------------------------------------ tile: snowy mountains at sunrise
def smooth1d(a, sigma):
    k = np.exp(-0.5 * (np.arange(-4 * sigma, 4 * sigma + 1) / sigma) ** 2); k /= k.sum()
    return np.convolve(np.pad(a, (len(k) // 2, len(k) // 2), mode='edge'), k, mode='valid')

def ridged(W, seed, octaves=6, base=3):
    r = np.random.default_rng(seed); x = np.linspace(0, 1, W); total = np.zeros(W); amp = 1.0
    for o in range(octaves):
        n = base * 2 ** o; g = r.random(n + 2); i = np.linspace(0, n, W)
        v = np.interp(i, np.arange(n + 2), g); v = np.cos((v - 0.5) * np.pi) * 0 + v
        total += amp * (1 - np.abs(2 * v - 1)); amp *= 0.5
    return total / (2 - 2 ** (1 - octaves))

def mountains(W=640, H=560):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = yy / H
    top = np.array([0.10, 0.22, 0.52]); mid = np.array([0.45, 0.58, 0.85]); low = np.array([1.0, 0.78, 0.55])
    k = np.clip(t / 0.62, 0, 1)[..., None]
    sky = np.where(k < 0.6, top * (1 - k / 0.6) + mid * (k / 0.6), mid * (1 - (k - 0.6) / 0.4) + low * ((k - 0.6) / 0.4)).astype(np.float32)
    sx, sy = W * 0.78, H * 0.46
    ds = np.hypot(xx - sx, yy - sy)
    sky += (np.exp(-ds / 16.0) * 1.3 + np.exp(-ds / 100.0) * 0.55)[..., None] * np.array([1.0, 0.85, 0.55])
    img = sky
    for base, amp, seed, shade in [(H * 0.66, 230, 4, np.array([0.30, 0.38, 0.62])), (H * 0.80, 190, 9, np.array([0.20, 0.27, 0.46]))]:
        line = smooth1d(base - amp * ridged(W, seed) ** 1.4, 2)
        slope = smooth1d(np.gradient(line), 8)
        lit = np.clip(0.62 - slope * 0.9, 0.25, 1.0)[None, :]
        dist = np.clip(yy - line[None, :], 0, None)
        m = yy > line[None, :]
        tex = fbm(H, W, 6, 7, 0.6, seed=seed + 40)
        snow = np.clip(1.2 - dist / 150.0 + (tex - 0.5) * 1.6, 0, 1)[..., None]
        snowcol = np.array([0.95, 0.97, 1.0])[None, None, :] * (0.5 + 0.55 * lit[..., None])
        warm = np.clip(1 - np.abs(xx - sx) / 260, 0, 1)[..., None] * np.array([0.12, 0.05, -0.04]) * lit[..., None]
        rock = shade * (0.45 + 0.6 * tex[..., None]) * (0.6 + 0.5 * lit[..., None])
        c = snowcol * snow + rock * (1 - snow) + warm
        img = np.where(m[..., None], c, img)
    fg = smooth1d(H * 0.90 - 70 * ridged(W, 17, 4, 2), 6)
    m = yy > fg[None, :]
    img = np.where(m[..., None], np.array([0.93, 0.96, 1.0]) * (0.82 + 0.18 * fbm(H, W, 4, 6, 0.5, seed=70)[..., None]), img)
    firs = np.zeros((H, W), np.float32)
    for x0 in rng.integers(0, W, 22):
        base = fg[min(x0, W - 1)] + 10; h = rng.integers(45, 120)
        for j in range(h):
            half = (j / h) * h * 0.2; y = int(base - h + j)
            if 0 <= y < H: firs[y, max(0, int(x0 - half)):min(W, int(x0 + half) + 1)] = 1
    img = img * (1 - firs[..., None]) + firs[..., None] * np.array([0.05, 0.11, 0.14])
    save(np.clip(img / (1 + 0.1 * img), 0, 1), 'tile-mountains.webp', 80)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    aurora()  # the hero and the ski and sea tiles are the owner's pictures (hero-peak, tile-ski, tile-sea)
