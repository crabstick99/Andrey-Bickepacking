# Andrey Bikepacking

An interactive bikepacking map. **Pinch to zoom** (spread two fingers) and the
closer you get, the more detail appears.

## What it does

- **Pinch-to-zoom** on any touch device (and scroll / +− buttons on desktop) —
  powered by [Leaflet](https://leafletjs.com/).
- **Progressive detail** as you zoom in, two ways:
  1. **Sharper maps** — tile imagery loads higher detail at every zoom level.
  2. **Revealing points of interest** — bikepacking features are grouped into
     detail tiers that appear as you get closer:
     - Zoom **10+** → landmarks & villages
     - Zoom **12+** → services (bike repair, shops, trailheads)
     - Zoom **14+** → camp spots, water sources, viewpoints, hazards
- **Base-map switcher**: Cycle (CyclOSM), Standard (OpenStreetMap), Topographic.
- **"Find my location"** button for use out on the trail.
- A sample route loop you can replace with your own.

The heads-up panel (top-right) shows the current zoom and how much detail is
live, so the "more detail as you go closer" behaviour is visible.

## Run it

No build step — it's plain HTML/CSS/JS. Either:

```bash
# Option A: just open the file
open index.html            # macOS  (use `xdg-open` on Linux)

# Option B: serve locally (recommended; needed for "find my location")
python3 -m http.server 8000
# then visit http://localhost:8000
```

> Browsers only allow geolocation on `https://` or `localhost`, so use Option B
> if you want the locate button to work.

## Make it yours

Open `app.js` and edit the `CONFIG` block at the top to set your own map
`center` and zoom. Replace the `route` array with a real track and the `POIS`
list with your own waypoints (each has a `z` = the zoom level it appears at).

## Files

| File          | Purpose                                            |
| ------------- | -------------------------------------------------- |
| `index.html`  | Page structure and Leaflet includes                |
| `styles.css`  | Full-screen map + floating UI                      |
| `app.js`      | Map setup, pinch-zoom, tile layers, detail tiers   |
