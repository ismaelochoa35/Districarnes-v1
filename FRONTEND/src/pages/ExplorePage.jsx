import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LocationMap from '../components/LocationMap.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { requestJson } from '../lib/api.js';

const DEFAULT_CENTER = { latitude: 4.5709, longitude: -74.2973 };

function getCurrentCoordinates() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Este navegador no permite consultar la ubicación.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      }),
      error => {
        const messages = {
          1: 'No se concedió permiso para usar la ubicación.',
          2: 'No pudimos determinar tu ubicación.',
          3: 'La consulta de ubicación tardó demasiado.'
        };
        reject(new Error(messages[error.code] || 'No pudimos obtener tu ubicación.'));
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  });
}

export default function ExplorePage() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [locationError, setLocationError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const [showMarker, setShowMarker] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    requestJson('/api/v1/stores', { signal: controller.signal })
      .then(setStores)
      .catch(requestError => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'No se pudo conectar con el directorio.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const selectMapLocation = useCallback(coordinates => {
    setSelectedLocation(coordinates);
    setLocationError('');
  }, []);

  async function useCurrentLocation() {
    setLocationError('');
    try {
      const coordinates = await getCurrentCoordinates();
      setSelectedLocation(coordinates);
      setMapCenter(coordinates);
      setShowMarker(true);
    } catch (requestError) {
      setLocationError(requestError.message);
    }
  }

  return (
    <div className="page-shell">
      <div className="container">
        <SiteHeader actionLabel="Inicio" actionTo="/" />
        <main className="explore-page">
          <section className="page-intro">
            <p className="eyebrow">DIRECTORIO PÚBLICO</p>
            <h1>Encuentra una carnicería</h1>
            <p>Usa tu ubicación actual o toca el mapa para elegir dónde quieres buscar.</p>
          </section>

          <section aria-labelledby="location-title" className="location-panel">
            <div className="panel-heading">
              <div>
                <h2 id="location-title">¿Desde dónde buscas?</h2>
                <p>Tu ubicación no se guarda en una cuenta.</p>
              </div>
              <button className="button button-primary" onClick={useCurrentLocation} type="button">
                Usar mi ubicación
              </button>
            </div>
            <div className="map-frame">
              <LocationMap
                center={mapCenter}
                onLocationSelected={selectMapLocation}
                showMarker={showMarker}
              />
            </div>
            <p className="map-caption">
              Toca el mapa para marcar una ubicación. Mapa © OpenStreetMap contributors.
            </p>
            {selectedLocation ? (
              <p className="selected-location" aria-live="polite">
                <span aria-hidden="true" />
                Punto elegido: {selectedLocation.latitude.toFixed(4)}, {selectedLocation.longitude.toFixed(4)}
              </p>
            ) : null}
            {locationError ? <p className="inline-error" role="alert">{locationError}</p> : null}
          </section>

          <section aria-labelledby="stores-title" className="store-directory">
            <div className="directory-heading">
              <div>
                <h2 id="stores-title">Carnicerías disponibles</h2>
                <p>Explora sin iniciar sesión</p>
              </div>
              {loading ? <span className="loading-label">Cargando…</span> : null}
            </div>

            {error ? (
              <div className="feedback-card" role="alert">
                <p className="inline-error">{error}</p>
                <button className="button button-outline" onClick={() => setReloadKey(key => key + 1)} type="button">
                  Intentar de nuevo
                </button>
              </div>
            ) : null}

            {!loading && !error && stores.length === 0 ? (
              <div className="feedback-card">
                <h3>Todavía no hay carnicerías publicadas</h3>
                <p>Vuelve pronto; estamos incorporando negocios a la zona.</p>
              </div>
            ) : null}

            <div className="store-list">
              {stores.map(store => (
                <article className="store-card" key={store.slug}>
                  <span aria-hidden="true" className="store-mark">IMO</span>
                  <div className="store-card-copy">
                    <h3>{store.name}</h3>
                    <p>Carnicería registrada</p>
                  </div>
                  <Link className="button button-primary" to={`/tienda/${encodeURIComponent(store.slug)}`}>
                    Ver catálogo
                  </Link>
                </article>
              ))}
            </div>

            <p className="directory-note">
              La búsqueda por cercanía se activará cuando cada carnicería tenga su ubicación registrada.
            </p>
          </section>
        </main>
        <footer className="site-footer">Districarnes IMO · Directorio público</footer>
      </div>
    </div>
  );
}
