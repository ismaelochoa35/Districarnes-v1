export function createOpenStreetMapHtml(center, showMarker) {
  const initialCoordinates = JSON.stringify([center.latitude, center.longitude]);
  const initialMarker = showMarker
    ? `marker = L.marker(${initialCoordinates}).addTo(map);`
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
