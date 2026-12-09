import { useEffect, useMemo, useRef } from 'react';
import { createOpenStreetMapHtml } from '../../utils/openStreetMapHtml.js';

export default function LocationMap({ center, showMarker, onLocationSelected, stores = [], radius = 1500 }) {
  const iframeRef = useRef(null);
  const { latitude, longitude } = center;
  const html = useMemo(
    () => createOpenStreetMapHtml({ latitude, longitude }, showMarker, stores, radius),
    [latitude, longitude, showMarker, stores, radius]
  );

  useEffect(() => {
    function handleMapMessage(event) {
      if (event.source !== iframeRef.current?.contentWindow || typeof event.data !== 'string') return;

      let point;
      try {
        point = JSON.parse(event.data);
      } catch {
        return;
      }

      const latitude = Number(point.latitude);
      const longitude = Number(point.longitude);
      if (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        Math.abs(latitude) <= 90 &&
        Math.abs(longitude) <= 180
      ) {
        onLocationSelected({ latitude, longitude });
      }
    }

    window.addEventListener('message', handleMapMessage);
    return () => window.removeEventListener('message', handleMapMessage);
  }, [onLocationSelected]);

  return (
    <iframe
      ref={iframeRef}
      className="location-map"
      title="Seleccionar ubicación en OpenStreetMap"
      srcDoc={html}
    />
  );
}
