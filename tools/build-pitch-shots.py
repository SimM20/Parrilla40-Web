"""Turn real editor captures of the game (2560x1440 PNG, GameScene in Play mode) into the pitch's shots.

Usage: python tools/build-pitch-shots.py [captures folder, default test-artifacts/game]
Writes pitch/shots/<name>.webp at 1920x1080. Missing captures are reported, not invented.
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "test-artifacts/game"
OUT = ROOT / "pitch/shots"
SHOTS = {
    "menu": "s10-main-menu-title.png",
    "dia1-0735": "g01-start.png",
    "dia1-0940": "g02-run.png",
    "dia1-1130": "s06-busy-3-customers-grill-traffic.png",
    "dia1-1235": "g05-run.png",
    "dia1-1630": "s07a-afternoon-1630.png",
    "dia1-1815": "s07b-sunset-1815.png",
    "dia1-2015": "s07d-night-2015-headlights.png",
    "carbon": "s01b-coal-layer-with-customers.png",
    "carne": "s02-meat-cooking-mixed-doneness.png",
    "paneles": "s03b-toppings-panel-open.png",
    "salsa": "s04b-pouring-salsa-criolla.png",
    "entrega": "s05a-delivery-hover-preview.png",
    "propina": "s05b-happy-delivery-tip.png",
    "strike": "s05c-angry-customer-strike.png",
    "pedido-mal": "s05d-delivery-wrong-extras-feedback.png",
    "cartel": "s05f-closed-early-notice-te-clavaron-el-cartel.png",
    "tienda-mejoras": "s08d-shop-tab-mejoras.png",
    "tienda-ruta": "s08e-shop-tab-ruta-stops.png",
    "bariloche": "s09a-bariloche-stop-1030.png",
    "bariloche-noche": "s09c-bariloche-stop-night-2035.png",
}

OUT.mkdir(parents=True, exist_ok=True)
for name, file in SHOTS.items():
    path = SRC / file
    if not path.exists():
        print(f"missing {file} for {name}")
        continue
    im = Image.open(path).convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=90, method=6)
    print(f"{name}.webp <- {file}")
