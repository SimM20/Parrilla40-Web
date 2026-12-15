# Parrilla 40 · Publisher pitch

A sales pitch told as a drive up Route 40. The viewer travels from Río Gallegos to Cachi in our pickup; the
game's own art is the scenery (landscapes, traffic with spinning wheels and night headlights, penguins,
customers, cuts, coal, UI pieces) and the copy appears at each stop. The hour follows the trip: dawn at the
start, night at the end, like one shift in the game.

Static, offline (no CDN), works from `file://` and from the site at `/pitch/`. Linked from the index hero.

## Presenting

| Input | Action |
| --- | --- |
| → / ↓ / Space / Enter | Drive to the next stop |
| ← / ↑ | Back one stop |
| Wheel, trackpad, drag, swipe | Drive freely; on release it finishes the trip to the next stop |
| Dots in the route bar, 1–9, 0, Home, End | Jump to a stop |
| L | Switch language (ES / EN) |
| F | Full screen |

The URL keeps the place (`#stop`), so a reload or a shared link lands on the same stop. `?lang=en` opens in
English. Reduced motion jumps between stops instead of driving. No audio.

## The stops

1. Departure (logo) · 2. The ritual (asado) · 3. The opening (Steam has no Argentine asado game; cozy growth)
· 4. The game · 5. How it plays · 6. The pressure · 7. The road is the progression · 8. Between shifts
· 9. Why Parrilla 40 · 10. Where it stands · 11. The road goes on (contact) · 12. Financial appendix (LATAM-only sales simulator).

## Editing

- Copy (both languages), stop order and roadside props: `js/content.js`. Props are drawn in game pixels
  (the game canvas is 480 × 270) next to their stop.
- Engine (camera, day cycle, traffic, penguins, copy reveal, route bar, loading curtain): `js/pitch.js`. Styles: `css/pitch.css`.
- Motion from the LoopSmith animation library (`D:\Git\LibreriaDeAnimaciones`): `js/vendor/loopsmith/` holds its
  `type` (masked letter reveal of the titles) and `loader` (the KM odometer curtain); `js/motion.js` adapts its
  letter cascade (logo) and scramble (kickers) to plain text and counts up the big number.
- Version 1 is saved as the git tag `pitch-v1`.
- Facts come from the game project (`D:\Git\Project_Parripollo`, read only). The cozy figure is from PC Gamer
  (2026, "'Cozy' has grown over 250% on Steam since 2024").

## Rebuilding

```powershell
python tools/build-pitch-assets.py   # sprites, wheel strips and fonts from the game project -> pitch/assets, css/fonts.css
node tests/pitch.cjs                 # needs the site served at http://127.0.0.1:8740 (TEST_URL to change; SHOTS=0 skips screenshots)
```

## Pending

- Mendoza and Cachi have no landscape of their own in the game yet: they show the game's road landscape,
  as the game does.
- `shots/` and `tools/build-pitch-shots.py` belong to the previous version and are no longer used.
