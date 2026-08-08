/* =============================================================================
   Andrey Bikepacking — interactive map
   -----------------------------------------------------------------------------
   Core behaviour requested:
     • Pinch to zoom (spread two fingers) — enabled natively by Leaflet's
       `touchZoom`, which is on by default. Nothing disables it here.
     • The closer you zoom, the more detail you get. This happens two ways:
         1. Tile maps load higher-detail imagery at each zoom level.
         2. Bikepacking points of interest are grouped into "detail tiers" and
            revealed progressively as you zoom in (see DETAIL_TIERS below).
   ========================================================================== */

// ---- Configuration: change `center` to your own riding area ----------------
const CONFIG = {
  center: [34.9229, 32.8543], // Troodos Mountains, Cyprus — swap for yours
  zoom: 12,
  minZoom: 3,
  maxZoom: 20,
};

// -----------------------------------------------------------------------------
// 1. Create the map. Pinch-zoom, drag and inertia are on by default; we tune a
//    few options so the pinch gesture feels smooth and can push in close.
// -----------------------------------------------------------------------------
const map = L.map("map", {
  center: CONFIG.center,
  zoom: CONFIG.zoom,
  minZoom: CONFIG.minZoom,
  maxZoom: CONFIG.maxZoom,
  zoomControl: true,
  touchZoom: true, // pinch to zoom (default true — stated for clarity)
  bounceAtZoomLimits: true,
  zoomSnap: 0.25, // allow fractional zoom so pinch settles smoothly
  zoomDelta: 0.5,
  wheelPxPerZoomLevel: 90,
  worldCopyJump: true,
});

// -----------------------------------------------------------------------------
// 2. Base tile layers. Each renders sharper as you zoom; `maxNativeZoom` lets
//    Leaflet upscale ("overzoom") tiles past a provider's limit so you can keep
//    pinching closer without the map going blank.
// -----------------------------------------------------------------------------
const baseLayers = {
  "Cycle (CyclOSM)": L.tileLayer(
    "https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png",
    {
      maxZoom: CONFIG.maxZoom,
      maxNativeZoom: 20,
      attribution:
        'Tiles © <a href="https://www.cyclosm.org/">CyclOSM</a> · Data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }
  ),
  Standard: L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: CONFIG.maxZoom,
    maxNativeZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }),
  "Topographic": L.tileLayer(
    "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    {
      maxZoom: CONFIG.maxZoom,
      maxNativeZoom: 17,
      attribution:
        'Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Tiles © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    }
  ),
};

// Cycling map first — most useful for bikepacking (shows tracks & gradients).
baseLayers["Cycle (CyclOSM)"].addTo(map);

// -----------------------------------------------------------------------------
// 3. A sample bikepacking route (loop around the default area).
//    Replace these coordinates with a real GPX-derived track when you have one.
// -----------------------------------------------------------------------------
const route = [
  [34.9200, 32.865],
  [34.9285, 32.8705],
  [34.9367, 32.8617],
  [34.9330, 32.8500],
  [34.9180, 32.8455],
  [34.8990, 32.8560],
  [34.8930, 32.8690],
  [34.9060, 32.8720],
  [34.9200, 32.865],
];

L.polyline(route, {
  color: "#e11d48",
  weight: 5,
  opacity: 0.85,
  lineJoin: "round",
  dashArray: "1 10",
}).addTo(map);

// -----------------------------------------------------------------------------
// 4. Detail tiers. Each point of interest belongs to a tier with a `minZoom`.
//    As you pinch closer and cross a threshold, that tier's markers appear —
//    literally "more detail as you go closer".
// -----------------------------------------------------------------------------
function emojiIcon(emoji) {
  return L.divIcon({
    html: `<div class="poi">${emoji}</div>`,
    className: "poi-wrap",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
  });
}

const POIS = [
  // Tier 1 — visible from an overview (zoom ≥ 10): major landmarks / towns
  { z: 10, emoji: "⛰️", name: "Mount Olympus (Chionistra) — 1952 m", at: [34.9367, 32.8617] },
  { z: 10, emoji: "🏘️", name: "Troodos village", at: [34.9200, 32.865] },
  { z: 10, emoji: "🏘️", name: "Platres", at: [34.8930, 32.869] },

  // Tier 2 — local detail (zoom ≥ 12): resupply & services
  { z: 12, emoji: "🔧", name: "Bike repair & spares", at: [34.8945, 32.8705] },
  { z: 12, emoji: "🛒", name: "Village shop — resupply", at: [34.9205, 32.8668] },
  { z: 12, emoji: "🅿️", name: "Trailhead parking", at: [34.9250, 32.8590] },

  // Tier 3 — close-up field detail (zoom ≥ 14): camp, water, viewpoints
  { z: 14, emoji: "🏕️", name: "Wild camp spot", at: [34.9288, 32.8702] },
  { z: 14, emoji: "💧", name: "Spring — drinking water", at: [34.9142, 32.8586] },
  { z: 14, emoji: "💧", name: "Caledonia Falls — water", at: [34.9098, 32.8578] },
  { z: 14, emoji: "👁️", name: "Viewpoint", at: [34.9331, 32.8560] },
  { z: 14, emoji: "⚠️", name: "Steep loose descent — caution", at: [34.9040, 32.8600] },
];

// One layer group per tier so we can toggle whole tiers at once.
const tierGroups = new Map(); // minZoom -> L.layerGroup
for (const poi of POIS) {
  if (!tierGroups.has(poi.z)) tierGroups.set(poi.z, L.layerGroup());
  L.marker(poi.at, { icon: emojiIcon(poi.emoji) })
    .bindPopup(`<strong>${poi.emoji} ${poi.name}</strong>`)
    .addTo(tierGroups.get(poi.z));
}

// -----------------------------------------------------------------------------
// 5. Reveal / hide tiers based on the current zoom, and update the HUD.
// -----------------------------------------------------------------------------
const hudZoom = document.getElementById("hud-zoom");
const hudDetail = document.getElementById("hud-detail");

function detailLabel(zoom) {
  if (zoom >= 14) return "Full · camp, water";
  if (zoom >= 12) return "Local · services";
  if (zoom >= 10) return "Area · landmarks";
  return "Overview";
}

function refreshDetail() {
  const zoom = map.getZoom();

  // Show a tier only once the map is zoomed to (or past) its threshold.
  for (const [minZoom, group] of tierGroups) {
    const shouldShow = zoom >= minZoom;
    const isShown = map.hasLayer(group);
    if (shouldShow && !isShown) group.addTo(map);
    else if (!shouldShow && isShown) map.removeLayer(group);
  }

  hudZoom.textContent = zoom.toFixed(1).replace(/\.0$/, "");
  hudDetail.textContent = detailLabel(zoom);
}

map.on("zoom zoomend", refreshDetail);
refreshDetail();

// -----------------------------------------------------------------------------
// 6. Layer switcher (base maps + toggleable detail tiers).
// -----------------------------------------------------------------------------
L.control
  .layers(
    baseLayers,
    {
      "Landmarks": tierGroups.get(10),
      "Services": tierGroups.get(12),
      "Camp / water / hazards": tierGroups.get(14),
    },
    { collapsed: true, position: "topleft" }
  )
  .addTo(map);

L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

// -----------------------------------------------------------------------------
// 7. "Find my location" button — handy on a phone out on the trail.
// -----------------------------------------------------------------------------
const locateBtn = document.getElementById("locate");
let youMarker = null;

locateBtn.addEventListener("click", () => {
  locateBtn.classList.add("is-active");
  map.locate({ setView: true, maxZoom: 15, enableHighAccuracy: true });
});

map.on("locationfound", (e) => {
  locateBtn.classList.remove("is-active");
  if (youMarker) map.removeLayer(youMarker);
  youMarker = L.circleMarker(e.latlng, {
    radius: 8,
    color: "#2563eb",
    fillColor: "#3b82f6",
    fillOpacity: 1,
    weight: 3,
  })
    .addTo(map)
    .bindPopup("You are here")
    .openPopup();
});

map.on("locationerror", () => {
  locateBtn.classList.remove("is-active");
  alert("Couldn't get your location. Check location permissions and try again.");
});

// -----------------------------------------------------------------------------
// 8. Dismiss the gesture hint after the first interaction (or a short delay).
// -----------------------------------------------------------------------------
const hint = document.getElementById("hint");
function dismissHint() {
  hint.classList.add("is-hidden");
  map.off("zoomstart", dismissHint);
  map.off("dragstart", dismissHint);
}
map.on("zoomstart", dismissHint);
map.on("dragstart", dismissHint);
setTimeout(dismissHint, 6000);

// Expose the map for tinkering in the browser console (e.g. `bikeMap.setView`).
window.bikeMap = map;
