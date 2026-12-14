"""Copy and optimize the game assets used by the publisher pitch (pitch/assets).

Reads the Unity project (never writes to it) and writes web-ready copies:
- pixel art reduced to its native pixel size (lossless, rendered with image-rendering: pixelated);

Usage: python tools/build-pitch-assets.py [path/to/Project_Parripollo]
"""
import base64
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageChops

GAME = Path(sys.argv[1] if len(sys.argv) > 1 else "D:/Git/Project_Parripollo")
S = GAME / "Assets/Art/Sprites"
OUT = Path(__file__).resolve().parent.parent / "pitch/assets"
manifest = []


def native_scale(im):
    """Largest k such that the image is made of k x k blocks (art upscaled in the editor)."""
    for k in (8, 6, 5, 4, 3, 2):
        if im.width % k or im.height % k:
            continue
        small = im.resize((im.width // k, im.height // k), Image.NEAREST)
        if ImageChops.difference(im, small.resize(im.size, Image.NEAREST)).getbbox() is None:
            return k
    return 1


def img(src, dest, reduce=True):
    src = S / src if not Path(src).is_absolute() else Path(src)
    im = Image.open(src).convert("RGBA")
    k = native_scale(im) if reduce else 1
    if k > 1:
        im = im.resize((im.width // k, im.height // k), Image.NEAREST)
    out = OUT / "img" / dest
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, optimize=True)
    manifest.append((str(src.relative_to(GAME)), f"img/{dest}", f"{im.width}x{im.height}", f"/{k}" if k > 1 else ""))


if OUT.exists():
    shutil.rmtree(OUT)

# Scene: day-cycle layers, landscapes per stop, traffic, penguins
D = "Environment/DayCycle"
for name, dest in [("PaisajeRioGallegos", "rio-gallegos"), ("PaisajeBariloche", "bariloche"), ("PaisajeRuta", "ruta")]:
    img(f"{D}/{name}.png", f"scene/paisaje-{dest}.png")
for name, dest in [("CieloFranjas", "cielo-franjas"), ("Estrellas", "estrellas"), ("Sol", "sol"), ("HaloSol", "halo-sol"),
                   ("Luna", "luna"), ("NubesLejanas", "nubes-lejanas"), ("NubesCercanas", "nubes-cercanas"),
                   ("Cartel Ruta 40", "cartel-ruta-40"), ("Pinguino/Pinguino", "pinguino")]:
    img(f"{D}/{name}.png", f"scene/{dest}.png")
for f in sorted((S / D / "Vehicles").glob("*.png")):
    if "_Sheet" in f.stem:
        continue
    img(f, f"vehicles/{f.stem.lower().replace('_', '-')}.png")
    # Wheel animation: the editor sheet (a grid of frames at 4x) becomes one strip of native frames.
    sheet = Image.open(f.with_name(f.stem + "_Sheet.png")).convert("RGBA")
    fw, fh = Image.open(f).size
    k = next(k for k in (4, 3, 2, 1) if sheet.width % (fw * k) == 0 and sheet.height % (fh * k) == 0)
    sheet = sheet.resize((sheet.width // k, sheet.height // k), Image.NEAREST)
    frames = [sheet.crop((c * fw, r * fh, c * fw + fw, r * fh + fh))
              for r in range(sheet.height // fh) for c in range(sheet.width // fw)]
    frames = [fr for fr in frames if fr.getbbox()]
    strip = Image.new("RGBA", (fw * len(frames), fh))
    for i, fr in enumerate(frames):
        strip.paste(fr, (i * fw, 0))
    dest = f"vehicles/{f.stem.lower().replace('_', '-')}-sheet.png"
    strip.save(OUT / "img" / dest, optimize=True)
    manifest.append((str(f.with_name(f.stem + "_Sheet.png").relative_to(GAME)), f"img/{dest}", f"{strip.width}x{fh}", f"/{k}"))
img(GAME / "Assets/Art/Textures/VFX/T_SmokePuff_256.png", "scene/humo.png", reduce=False)

# Stall
for name, dest in [("Parrilla Pixel", "parrilla"), ("Tabla Pixel", "tabla"), ("Tabla Mesa", "tabla-mesa"),
                   ("Mostrador Parrilla Frente", "mostrador-frente"), ("Mostrador Parrilla Borde", "mostrador-borde")]:
    img(f"Stall/{name}.png", f"stall/{dest}.png")

# Food: cuts in their six states
STATES = ["crudo", "jugoso", "hecho", "muy-hecho", "pasado", "quemado"]
CUTS = {"Chorizo": "chorizo", "Tira de Asado": "tira", "Vacio": "vacio", "Costilla": "costillita",
        "Paty": "paty", "Chinchulin": "chinchulin", "Pollo": "pata-de-pollo", "Matambre": "matambre", "Choripan": "choripan"}
for folder, key in CUTS.items():
    files = sorted(p for p in (S / "Food/Cuts" / folder).glob("*.png") if " 90" not in p.stem)
    for f in files:
        low = f.stem.lower()
        # File names use both genders ("Chorizo Hecho", "Tira de Asado Hecha"): match the stem
        stems = [("muy hech", "muy-hecho"), ("crud", "crudo"), ("jugos", "jugoso"), ("hech", "hecho"),
                 ("pasad", "pasado"), ("quemad", "quemado")]
        state = next((s for stem, s in stems if stem in low), None)
        if state:
            img(f, f"food/{key}-{state}.png")
for f in sorted((S / "Food/Breads").glob("*.png")) + sorted((S / "Food/Sides").glob("*.png")) + \
        sorted((S / "Food/Sauces").glob("*.png")):
    img(f, f"food/{f.stem.lower().replace(' ', '-')}.png")
for f in sorted((S / "Coal").glob("Carbon*.png")):
    img(f, f"coal/{f.stem.lower().replace(' ', '-').replace('(', '').replace(')', '')}.png")

# Customers: stills, idle and angry sheets (300x500 frames, drawn 1:1). POV 4 is the special customer.
for n in range(1, 7):
    img(f"Customers/Personaje POV {n}.png", f"customers/pov{n}.png")
    img(f"Customers/Idle/Personaje POV {n} Idle.png", f"customers/pov{n}-idle.png")
    img(f"Customers/Enojado/Personaje POV {n} Enojado.png", f"customers/pov{n}-enojado.png")

# UI
for f in sorted((S / "UI/HUD").glob("*.png")):
    if f.stem.lower() == "moneda":
        continue  # not native pixel art
    img(f, f"ui/{f.stem.lower().replace(' ', '-')}.png")
P = "UI/Buttons/Proposals"
for name, dest in [(f"{P}/Panel_Ruta", "panel-ruta"), (f"{P}/Night/Panel_Ruta_Noche", "panel-ruta-noche"),
                   (f"{P}/Boton_Ruta", "boton-ruta"), (f"{P}/Boton_Ruta_Seleccionado", "boton-ruta-sel"),
                   (f"{P}/Night/Boton_Ruta_Noche", "boton-ruta-noche"), (f"{P}/Flecha_Ruta_Der", "flecha-der"),
                   ("UI/Menus/Panel_Ruta_Clausurado", "panel-clausurado"), ("UI/Menus/Faja_Clausurado", "faja-clausurado"),
                   ("UI/Icono/Icono Parrilla40 1024", "icono"), ("UI/Elements/Alerta Quemado", "alerta-quemado"),
                   ("UI/Elements/Fondo para Textos Corto", "fondo-textos"), ("UI/Ticket/TicketPaper", "ticket-paper")]:
    img(f"{name}.png", f"ui/{dest}.png")
for f in sorted((S / "UI/Cursor").glob("*.png")):
    img(f, f"ui/{f.stem.lower().replace('_', '-')}.png")

# Fonts: the game's own pixel face
(OUT / "fonts").mkdir(parents=True, exist_ok=True)
shutil.copy(GAME / "Assets/Art/Fonts/ParripolloPixel.ttf", OUT / "fonts/ParripolloPixel.ttf")
manifest.append(("Assets/Art/Fonts/ParripolloPixel.ttf", "fonts/ParripolloPixel.ttf", "", ""))

with open(OUT / "manifest.tsv", "w", encoding="utf-8") as fh:
    fh.write("source\tweb\tsize\treduced\n")
    for row in manifest:
        fh.write("\t".join(row) + "\n")
# Fonts as data URIs: Chromium blocks font files over file://, and the pitch must open from disk too.
PITCH = OUT.parent
FACES = [("Bungee", "400", PITCH / "fonts/Bungee-Regular.woff2", "woff2"),
         ("Nunito", "400", PITCH / "fonts/Nunito-Regular.woff2", "woff2"),
         ("Nunito", "700", PITCH / "fonts/Nunito-Bold.woff2", "woff2"),
         ("Nunito", "900", PITCH / "fonts/Nunito-Black.woff2", "woff2"),
         ("Parripollo Pixel", "400", OUT / "fonts/ParripolloPixel.ttf", "truetype")]
with open(PITCH / "css/fonts.css", "w", encoding="ascii") as fh:
    fh.write("/* Generated by tools/build-pitch-assets.py from pitch/fonts and the game's pixel font. Do not edit. */\n")
    for family, weight, path, fmt in FACES:
        mime = "font/woff2" if fmt == "woff2" else "font/ttf"
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        fh.write(f'@font-face {{ font-family: "{family}"; font-weight: {weight}; font-display: swap; '
                 f'src: url(data:{mime};base64,{data}) format("{fmt}"); }}\n')
print(f"{len(manifest)} files -> {OUT}")
