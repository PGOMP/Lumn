"""
Procedural luxury shader-grade app icon generator for Lumn.
Strictly zero text/letters: deep obsidian smoked glass squircle housing a
luminous travelling plasma halo & layered silk harmonic soundwave ribbons.
Outputs:
  - assets/branding/lumn-icon-raw.png (1024x1024 full bleed)
  - assets/branding/lumn-icon.png     (1024x1024 transparent squircle)
  - assets/branding/lumn-icon.ico     (16/24/32/48/64/128/256 multi-res)
  - web/public/lumn-icon.png          (256x256 favicon)
"""

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = Path(r"c:\Users\user\Desktop\music\assets\branding")
FAV_DIR = Path(r"c:\Users\user\Desktop\music\web\public")
OUT_DIR.mkdir(parents=True, exist_ok=True)
FAV_DIR.mkdir(parents=True, exist_ok=True)

SIZE = 1024
# Normalized coordinate grid [-1, 1]
lin = np.linspace(-1.0, 1.0, SIZE, dtype=np.float32)
xx, yy = np.meshgrid(lin, lin)
rr = np.sqrt(xx * xx + yy * yy)
theta = np.arctan2(yy, xx)  # [-pi, pi]

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

def squircle_sdf(x, y, half=0.915, p=5.2):
    # Superellipse SDF approximation for Apple/Raycast-style continuous curvature
    ax = np.abs(x) / half
    ay = np.abs(y) / half
    return (ax ** p + ay ** p) ** (1.0 / p) - 1.0

# 1. Deep Obsidian Glass Background
rgb = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
# Base velvet night-black -> subtle deep midnight core
core = np.exp(-rr * rr * 2.15)
rgb[..., 0] = 0.011 + 0.022 * core
rgb[..., 1] = 0.014 + 0.028 * core
rgb[..., 2] = 0.030 + 0.068 * core

# Subtle dual ambient off-axis light pools (top-left cyan-indigo, bottom-right orchid-violet)
d_tl = (xx + 0.56) ** 2 + (yy + 0.52) ** 2
d_br = (xx - 0.58) ** 2 + (yy - 0.56) ** 2
glow_tl = np.exp(-d_tl * 2.35)
glow_br = np.exp(-d_br * 2.35)
rgb[..., 0] += glow_tl * 0.036 + glow_br * 0.12
rgb[..., 1] += glow_tl * 0.105 + glow_br * 0.03
rgb[..., 2] += glow_tl * 0.25 + glow_br * 0.21

# 2. Inner Smoked-Glass Sphere / Acoustic Aperture (subtle depth)
sphere_r = 0.62
inside_sphere = smoothstep(sphere_r + 0.02, sphere_r - 0.01, rr)
# Soft inner vignette & top-left glass reflection
sphere_depth = np.exp(-((rr / sphere_r) ** 2) * 1.2)
rgb[..., 0] = rgb[..., 0] * (1.0 - 0.28 * inside_sphere) + 0.02 * sphere_depth * inside_sphere
rgb[..., 1] = rgb[..., 1] * (1.0 - 0.24 * inside_sphere) + 0.03 * sphere_depth * inside_sphere
rgb[..., 2] = rgb[..., 2] * (1.0 - 0.18 * inside_sphere) + 0.06 * sphere_depth * inside_sphere

# Specular crescent sheen across upper-left inner dome
gloss_r = np.sqrt((xx + 0.18) ** 2 + (yy + 0.34) ** 2)
gloss = np.exp(-gloss_r * gloss_r * 4.5) * smoothstep(sphere_r, sphere_r - 0.22, rr)
gloss_arc = smoothstep(0.08, -0.35, yy) * gloss
rgb += gloss_arc[..., None] * np.array([0.16, 0.22, 0.36], dtype=np.float32)

# 3. Primary Luminous Continuous Halo Ring (modulated organic plasma glow — Lumn signature!)
# Slight harmonic breathing radius gives subtle liquid luxury feel
ring_r = 0.565 + 0.016 * np.sin(theta * 2.0 + 0.65) + 0.008 * np.cos(theta * 3.0 - 0.9)
dist_ring = np.abs(rr - ring_r)

# Colour flow around the ring: cyan-sky -> royal indigo -> orchid-violet -> pearl ice
ang_t = (theta + np.pi) / (2.0 * np.pi)
c_cyan   = np.array([0.22, 0.78, 1.00], dtype=np.float32)
c_indigo = np.array([0.40, 0.48, 1.00], dtype=np.float32)
c_violet = np.array([0.74, 0.42, 1.00], dtype=np.float32)
c_pearl  = np.array([0.84, 0.93, 1.00], dtype=np.float32)

w1 = 0.5 + 0.5 * np.cos(theta - 2.35)   # bright upper-left cyan-pearl
w2 = 0.5 + 0.5 * np.cos(theta - 0.45)   # rich bottom-right violet
w3 = 0.5 + 0.5 * np.cos(theta + 1.15)   # deep indigo arc
norm_w = w1 + w2 + w3 + 1e-6
ring_col = (
    w1[..., None] * c_cyan
    + w2[..., None] * c_violet
    + w3[..., None] * c_indigo
) / norm_w[..., None]

# Subtle bright hot-spot travelling orb on upper-left & soft opposite counter-orb
orb1 = 0.62 + 0.65 * np.exp(-((np.sin((theta + 2.15) * 0.5)) ** 2) * 5.2)
orb2 = 0.38 * np.exp(-((np.sin((theta - 0.95) * 0.5)) ** 2) * 6.5)
ring_energy = orb1 + orb2

# Multi-layered optical ring falloff (crisp specular core + silky bloom + wide mist)
ring_core = np.exp(-((dist_ring / 0.017) ** 2))
ring_mid = np.exp(-((dist_ring / 0.052) ** 2))
ring_mist = np.exp(-((dist_ring / 0.145) ** 2))

rgb += ring_col * ring_mist[..., None] * (0.28 * ring_energy[..., None])
rgb += ring_col * ring_mid[..., None] * (0.72 * ring_energy[..., None])
core_tint = ring_col * 0.45 + c_pearl * 0.55
rgb += core_tint * ring_core[..., None] * (0.95 * np.clip(ring_energy[..., None], 0.55, 1.28))

# Secondary ultra-thin inner glass orbital hair-ring (tilted subtle offset for depth)
ring2_r = np.sqrt((xx - 0.015) ** 2 + (yy + 0.012) ** 2)
d_ring2 = np.abs(ring2_r - 0.488)
ring2_line = np.exp(-((d_ring2 / 0.0065) ** 2)) * (0.22 + 0.48 * (0.5 + 0.5 * np.cos(theta + 1.8)))
rgb += ring2_line[..., None] * np.array([0.62, 0.78, 1.0], dtype=np.float32)

# 4. Central Minimal Silk Harmonic Soundwave Ribbons (NO cartoon bars!)
# Smooth cosine window fades wave neatly into the dark sphere edges
win_env = np.exp(-((xx / 0.31) ** 2) * 1.45) * smoothstep(0.46, 0.24, np.abs(xx))

waves = [
    # (freq, phase, amp, thickness, glow_spread, color, intensity)
    (7.6, -0.35, 0.165, 0.016, 0.058, np.array([0.92, 0.96, 1.00], dtype=np.float32), 1.05),
    (5.2,  0.90, 0.125, 0.012, 0.052, np.array([0.32, 0.78, 1.00], dtype=np.float32), 0.78),
    (9.4,  2.15, 0.095, 0.010, 0.044, np.array([0.74, 0.46, 1.00], dtype=np.float32), 0.68),
]

for freq, ph, amp, thick, g_spread, col, inten in waves:
    wy = np.sin(xx * freq + ph) * amp * win_env
    dy = np.abs(yy - wy)
    # Tapered stroke: fuller in center crest, razor fine at tails
    local_t = thick * (0.45 + 0.85 * np.exp(-((xx / 0.28) ** 2)))
    w_core = np.exp(-((dy / local_t) ** 2)) * win_env
    w_glow = np.exp(-((dy / g_spread) ** 2)) * win_env
    rgb += col * (w_core[..., None] * 0.95 + w_glow[..., None] * 0.34) * inten

# Soft luminous center crest bead where primary harmonic peaks
crest_d = xx ** 2 + yy ** 2
rgb += np.exp(-crest_d * 18.0)[..., None] * np.array([0.14, 0.16, 0.34], dtype=np.float32)

# 5. Soft Outer Glass Rim Highlight along the squircle contour
sdf = squircle_sdf(xx, yy, half=0.915, p=5.2)
edge_rim = np.exp(-(((sdf + 0.016) / 0.012) ** 2))
# Directional lighting on rim: brighter top-left cyan, subtle bottom-right violet
rim_light = 0.28 + 0.55 * smoothstep(0.6, -0.8, xx * 0.6 + yy * 0.8)
rim_col = (
    smoothstep(0.8, -0.8, xx + yy)[..., None] * np.array([0.52, 0.76, 1.00], dtype=np.float32)
    + smoothstep(-0.8, 0.8, xx + yy)[..., None] * np.array([0.62, 0.38, 0.98], dtype=np.float32)
)
rgb += rim_col * edge_rim[..., None] * rim_light[..., None] * 0.72

# Subtle soft inner shadow near extreme edges for tactile glass bezel feel
bezel = smoothstep(-0.18, 0.02, sdf)
rgb *= (1.0 - 0.38 * bezel[..., None])

# Tone mapping (ACES-like soft rolloff so highlights stay silky & luminous, never clipped ugly)
rgb = 1.0 - np.exp(-np.clip(rgb, 0.0, None) * 1.32)
# Subtle dithering eliminates 8-bit gradient banding on obsidian darks
rng = np.random.default_rng(42)
rgb = np.clip(rgb * 255.0 + rng.uniform(-0.45, 0.45, rgb.shape), 0, 255).astype(np.uint8)

full_rgba = np.dstack([rgb, np.full((SIZE, SIZE), 255, dtype=np.uint8)])
raw_img = Image.fromarray(full_rgba, mode="RGBA")
raw_img.save(OUT_DIR / "lumn-icon-raw.png", format="PNG")

# Anti-aliased superellipse alpha mask (2x supersampled edge -> razor crisp!)
alpha_f = np.clip((-sdf) / 0.0085, 0.0, 1.0)
alpha_u8 = (alpha_f * 255.0).astype(np.uint8)
squircle_rgba = np.dstack([rgb, alpha_u8])
squircle_img = Image.fromarray(squircle_rgba, mode="RGBA")
squircle_img.save(OUT_DIR / "lumn-icon.png", format="PNG")

# Web favicon
squircle_img.resize((256, 256), Image.Resampling.LANCZOS).save(FAV_DIR / "lumn-icon.png", format="PNG")

# Multi-resolution Windows .ico (16 -> 256)
ico_sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
squircle_img.save(OUT_DIR / "lumn-icon.ico", format="ICO", sizes=ico_sizes)
print("LUMN_ICON_GENERATED_OK")
