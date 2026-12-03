export function createOpenStreetMapHtml(center, showMarker, stores = [], radius = 1500) {
  const initialCoordinates = JSON.stringify([center.latitude, center.longitude]);
  const storeMarkers = JSON.stringify(stores.filter(store => {
    if (
      store.latitude === null
      || store.latitude === undefined
      || store.longitude === null
      || store.longitude === undefined
      || String(store.latitude).trim() === ''
      || String(store.longitude).trim() === ''
    ) {
      return false;
    }

    const latitude = Number(store.latitude);
    const longitude = Number(store.longitude);
    return Number.isFinite(latitude)
      && Number.isFinite(longitude)
      && Math.abs(latitude) <= 90
      && Math.abs(longitude) <= 180;
  }).map(store => ({
    latitude: Number(store.latitude),
    longitude: Number(store.longitude),
    name: store.name
  }))).replace(/</g, '\\u003c');
  const initialMarker = showMarker
    ? `marker = L.marker(${initialCoordinates}, {
        icon: L.divIcon({
          className: 'user-marker',
          html: '<div style="width: 20px; height: 20px; background: #e74c3c; border: 3px solid white; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        })
      }).addTo(map);`
    : '';
  const searchRadius = showMarker
    ? `const searchRadius = L.circle(${initialCoordinates}, {
      radius: ${radius},
      color: '#b0202b',
      fillColor: '#b0202b',
      fillOpacity: 0.08,
      weight: 1
    }).addTo(map);`
    : '';
  const sendLocation = 'window.parent.postMessage(JSON.stringify(point), "*");';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <style>
    html, body, #map { width: 100%; height: 100%; margin: 0; }
    .leaflet-control-attribution { font-size: 10px; }
  </style>
</head>
<body>
  <div id="map" aria-label="Mapa para seleccionar ubicación"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map').setView(${initialCoordinates}, ${showMarker ? 15 : 5});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    let marker = null;
    ${initialMarker}
    ${searchRadius}
    const storeMarkers = ${storeMarkers};
    const storeBounds = [];
    storeMarkers.forEach(store => {
      const storeMarker = L.marker([store.latitude, store.longitude], {
        icon: L.divIcon({
          className: 'store-marker',
          html: '<div style="width: 16px; height: 16px; background: #3498db; border: 2px solid white; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        })
      }).addTo(map);
      const popup = document.createElement('span');
      popup.textContent = store.name;
      storeMarker.bindPopup(popup);
      storeBounds.push([store.latitude, store.longitude]);
    });
    if (${showMarker}) {
      const bounds = searchRadius.getBounds();
      storeBounds.forEach(point => bounds.extend(point));
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: 13 });
    } else if (storeBounds.length) {
      map.fitBounds(storeBounds, { padding: [24, 24], maxZoom: 13 });
    }
    map.on('click', event => {
      const point = {
        latitude: event.latlng.lat,
        longitude: event.latlng.lng
      };
      if (marker) marker.setLatLng(event.latlng);
      else marker = L.marker(event.latlng).addTo(map);
      ${sendLocation}
    });
  </script>
</body>
</html>`;
}
