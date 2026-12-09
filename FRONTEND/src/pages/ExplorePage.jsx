import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import LocationMap from '../components/LocationMap.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { requestJson, resolveApiResource } from '../lib/api.js';
import { getCurrentCoordinates } from '../lib/geolocation.js';
import { readSessionDraft, writeSessionDraft } from '../lib/sessionDrafts.js';

const DEFAULT_CENTER = { latitude: 4.5709, longitude: -74.2973 };
const MAX_DISTANCE_KM = 2.5;
const RESULTS_PER_PAGE = 10;
const WEEKDAYS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado'
];

function isValidLocation(location) {
  return location
    && Number.isFinite(location.latitude)
    && Number.isFinite(location.longitude)
    && Math.abs(location.latitude) <= 90
    && Math.abs(location.longitude) <= 180;
}

function getStoreCoordinates(store) {
  if (
    store.latitude === null
    || store.latitude === undefined
    || store.longitude === null
    || store.longitude === undefined
    || String(store.latitude).trim() === ''
    || String(store.longitude).trim() === ''
  ) {
    return null;
  }

  const coordinates = {
    latitude: Number(store.latitude),
    longitude: Number(store.longitude)
  };
  return isValidLocation(coordinates) ? coordinates : null;
}

function distanceBetween(first, second) {
  const radians = value => value * Math.PI / 180;
  const latitudeDelta = radians(second.latitude - first.latitude);
  const longitudeDelta = radians(second.longitude - first.longitude);
  const distance = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(first.latitude))
    * Math.cos(radians(second.latitude))
    * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(distance), Math.sqrt(1 - distance));
}

function getOpenStatus(store, now = new Date()) {
  if (!store.hours?.length) return null;

  const timeToMinutes = value => {
    if (!value) return null;
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  const today = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const todayHours = store.hours.find(hours => hours.weekday === today);
  const yesterdayHours = store.hours.find(hours => hours.weekday === (today + 6) % 7);

  if (todayHours && !todayHours.closed) {
    const opens = timeToMinutes(todayHours.opens_at);
    const closes = timeToMinutes(todayHours.closes_at);
    if (opens !== null && closes !== null) {
      if (closes > opens && currentMinutes >= opens && currentMinutes < closes) return true;
      if (closes <= opens && currentMinutes >= opens) return true;
    }
  }

  if (yesterdayHours && !yesterdayHours.closed) {
    const opens = timeToMinutes(yesterdayHours.opens_at);
    const closes = timeToMinutes(yesterdayHours.closes_at);
    if (opens !== null && closes !== null && closes <= opens && currentMinutes < closes) return true;
  }

  return todayHours ? false : null;
}

function formatDistance(distance) {
  return distance < 1
    ? `${Math.round(distance * 1000)} m`
    : `${distance.toFixed(1)} km`;
}

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [savedDraft] = useState(() => readSessionDraft('explore-page', {}));
  const initialLocation = {
    latitude: Number(searchParams.get('lat')),
    longitude: Number(searchParams.get('lon'))
  };
  const hasInitialLocation = searchParams.has('lat')
    && searchParams.has('lon')
    && isValidLocation(initialLocation);
  const savedLocation = isValidLocation(savedDraft.selectedLocation)
    ? savedDraft.selectedLocation
    : null;
  const [search, setSearch] = useState(() => searchParams.get('q') || savedDraft.search || '');
  const [openNowOnly, setOpenNowOnly] = useState(savedDraft.openNowOnly || false);
  const [sortBy, setSortBy] = useState(
    savedDraft.sortBy || (hasInitialLocation ? 'distance' : 'name')
  );
  const [viewMode, setViewMode] = useState(savedDraft.viewMode || 'map');
  const [stores, setStores] = useState([]);
  const [selectedHoursStore, setSelectedHoursStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [locationError, setLocationError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(
    hasInitialLocation ? initialLocation : savedLocation
  );
  const [mapCenter, setMapCenter] = useState(
    hasInitialLocation
      ? initialLocation
      : isValidLocation(savedDraft.mapCenter)
        ? savedDraft.mapCenter
        : savedLocation || DEFAULT_CENTER
  );
  const [showMarker, setShowMarker] = useState(hasInitialLocation || savedDraft.showMarker || false);
  const [currentPage, setCurrentPage] = useState(Number(savedDraft.currentPage) || 1);

  useEffect(() => {
    if (!selectedHoursStore) return undefined;

    function closeOnEscape(event) {
      if (event.key === 'Escape') setSelectedHoursStore(null);
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedHoursStore]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      const query = params.toString();
      requestJson(`/api/v1/stores${query ? `?${query}` : ''}`, { signal: controller.signal })
        .then(setStores)
        .catch(requestError => {
          if (requestError.name !== 'AbortError') {
            setError(requestError.message || 'No se pudo conectar con el directorio.');
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [reloadKey, search]);

  useEffect(() => {
    writeSessionDraft('explore-page', {
      search,
      openNowOnly,
      sortBy,
      viewMode,
      selectedLocation,
      mapCenter,
      showMarker,
      currentPage
    });
  }, [
    currentPage,
    mapCenter,
    openNowOnly,
    search,
    selectedLocation,
    showMarker,
    sortBy,
    viewMode
  ]);

  const visibleStores = useMemo(() => {
    const results = stores
      .map(store => {
        const coordinates = getStoreCoordinates(store);
        const distance = selectedLocation && coordinates
          ? distanceBetween(selectedLocation, coordinates)
          : null;
        return { ...store, distance, openStatus: getOpenStatus(store) };
      })
      .filter(store => {
        if (!selectedLocation) return true;
        return store.distance === null || store.distance <= MAX_DISTANCE_KM;
      })
      .filter(store => !openNowOnly || store.openStatus === true);

    results.sort((first, second) => {
      if (sortBy === 'recent') {
        return new Date(second.created_at || 0) - new Date(first.created_at || 0)
          || first.name.localeCompare(second.name, 'es');
      }
      if (sortBy === 'distance' && first.distance !== null && second.distance !== null) {
        return first.distance - second.distance;
      }
      if (sortBy === 'distance' && first.distance !== null) return -1;
      if (sortBy === 'distance' && second.distance !== null) return 1;
      return first.name.localeCompare(second.name, 'es');
    });
    return results;
  }, [openNowOnly, selectedLocation, sortBy, stores]);
  const totalPages = Math.ceil(visibleStores.length / RESULTS_PER_PAGE);
  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));
  useEffect(() => {
    setCurrentPage(page => Math.min(page, Math.max(totalPages, 1)));
  }, [totalPages]);

  const paginatedStores = useMemo(() => {
    const firstResult = (safeCurrentPage - 1) * RESULTS_PER_PAGE;
    return visibleStores.slice(firstResult, firstResult + RESULTS_PER_PAGE);
  }, [safeCurrentPage, visibleStores]);

  // Lista separada para el mapa - muestra todas las carnicerías visibles
  const mapStores = useMemo(() => visibleStores, [visibleStores]);

  const selectMapLocation = useCallback(coordinates => {
    setSelectedLocation(coordinates);
    setMapCenter(coordinates);
    setShowMarker(true);
    setSortBy('distance');
    setCurrentPage(1);
    setLocationError('');
  }, []);

  async function useCurrentLocation() {
    setLocationError('');
    try {
      const coordinates = await getCurrentCoordinates();
      setSelectedLocation(coordinates);
      setMapCenter(coordinates);
      setShowMarker(true);
      setSortBy('distance');
      setViewMode('map');
      setCurrentPage(1);
    } catch (requestError) {
      setLocationError(requestError.message);
    }
  }

  function clearSearch() {
    setSearch('');
    setCurrentPage(1);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('q');
    setSearchParams(nextParams, { replace: true });
  }

  function clearLocation() {
    setSelectedLocation(null);
    setMapCenter(DEFAULT_CENTER);
    setShowMarker(false);
    setCurrentPage(1);
  }

  return (
    <div className="page-shell">
      <SiteHeader actionLabel="Inicio" actionTo="/" />
      <div className="container">
        <main className="explore-page">
          <section className="page-intro">
            <p className="eyebrow">DIRECTORIO PÚBLICO</p>
            <h1>Encuentra una carnicería</h1>
            <p>Busca carnicerías, barrios, productos o cortes. Puedes elegir una ubicación si quieres ver las distancias disponibles.</p>
          </section>

          <section aria-labelledby="stores-title" className="store-directory">
            <div className="directory-heading">
              <div>
                <h2 id="stores-title">Carnicerías disponibles</h2>
                <p>
                  {loading
                    ? 'Buscando en el directorio…'
                    : `${visibleStores.length} ${visibleStores.length === 1 ? 'resultado' : 'resultados'}${selectedLocation ? ' a máximo 2,5 km o sin distancia disponible' : ''} · Catálogos públicos`}
                </p>
              </div>
            </div>

            <label className="explore-search">
              <span className="visually-hidden">Buscar carnicería, barrio, producto o corte</span>
              <input
                onChange={event => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Carnicería, barrio, producto o corte"
                type="search"
                value={search}
              />
            </label>

            <div className="directory-filters">
              <label className="open-filter">
                <input
                  checked={openNowOnly}
                  onChange={event => {
                    setOpenNowOnly(event.target.checked);
                    setCurrentPage(1);
                  }}
                  type="checkbox"
                />
                Abiertas ahora
              </label>
              <label className="sort-filter">
                <span>Ordenar:</span>
                <select
                  onChange={event => {
                    setSortBy(event.target.value);
                    setCurrentPage(1);
                  }}
                  value={sortBy}
                >
                  <option value="name">Nombre</option>
                  <option value="recent">Recientes</option>
                  <option value="distance">Más cercanas</option>
                </select>
              </label>
              <div aria-label="Vista de resultados" className="view-switch">
                <button
                  aria-pressed={viewMode === 'list'}
                  className={viewMode === 'list' ? 'is-selected' : ''}
                  onClick={() => setViewMode('list')}
                  type="button"
                >
                  Lista
                </button>
                <button
                  aria-pressed={viewMode === 'map'}
                  className={viewMode === 'map' ? 'is-selected' : ''}
                  onClick={() => setViewMode('map')}
                  type="button"
                >
                  Mapa
                </button>
              </div>
            </div>

            {sortBy === 'distance' && !selectedLocation ? (
              <p className="directory-note">Elige un punto en el mapa o comparte tu ubicación para ordenar por cercanía.</p>
            ) : null}
            {(search.trim() || openNowOnly || selectedLocation) ? (
              <div aria-label="Filtros activos" className="active-filters">
                {search.trim() ? (
                  <button className="filter-chip" onClick={clearSearch} type="button">
                    Búsqueda: {search.trim()} <span aria-hidden="true">×</span>
                  </button>
                ) : null}
                {openNowOnly ? (
                  <button
                    className="filter-chip"
                    onClick={() => {
                      setOpenNowOnly(false);
                      setCurrentPage(1);
                    }}
                    type="button"
                  >
                    Abiertas ahora <span aria-hidden="true">×</span>
                  </button>
                ) : null}
                {selectedLocation ? (
                  <button className="filter-chip" onClick={clearLocation} type="button">
                    Ubicación elegida <span aria-hidden="true">×</span>
                  </button>
                ) : null}
              </div>
            ) : null}

            {error ? (
              <div className="feedback-card" role="alert">
                <p className="inline-error">{error}</p>
                <button className="button button-outline" onClick={() => setReloadKey(key => key + 1)} type="button">
                  Intentar de nuevo
                </button>
              </div>
            ) : null}

            {locationError ? <p className="inline-error" role="alert">{locationError}</p> : null}

            {!loading && !error && stores.length === 0 ? (
              <div className="feedback-card">
                <h3>Todavía no hay carnicerías publicadas</h3>
                <p>Vuelve pronto; estamos incorporando negocios al directorio.</p>
              </div>
            ) : null}

            {!loading && !error && stores.length > 0 && visibleStores.length === 0 ? (
              <div className="feedback-card">
                <h3>{selectedLocation ? 'No hay carnicerías cercanas' : 'No encontramos resultados'}</h3>
                <p>
                  {selectedLocation
                    ? 'No encontramos carnicerías con ubicación registrada dentro de 2,5 km y los filtros activos.'
                    : 'Prueba con otro término o quita alguno de los filtros activos.'}
                </p>
                <button
                  className="button button-outline"
                  onClick={() => {
                    clearSearch();
                    setOpenNowOnly(false);
                    if (selectedLocation) clearLocation();
                  }}
                  type="button"
                >
                  Limpiar filtros
                </button>
              </div>
            ) : null}

            <div className={`directory-results${viewMode === 'map' ? ' has-map' : ''}`}>
              {viewMode === 'map' ? (
                <section aria-labelledby="location-title" className="location-panel">
                  <div className="panel-heading">
                    <div>
                      <h2 id="location-title">Explora el mapa</h2>
                      <p>
                        {selectedLocation
                          ? 'El punto elegido se conserva solo en esta pestaña durante la sesión. Las tiendas sin coordenadas también aparecen en la lista, sin cálculo de distancia.'
                          : 'El punto elegido se conserva solo en esta pestaña durante la sesión. Toca el mapa para elegirlo.'}
                      </p>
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
                      stores={mapStores}
                      radius={MAX_DISTANCE_KM * 1000}
                    />
                  </div>
                  <p className="map-caption">Mapa © OpenStreetMap contributors.</p>
                  {selectedLocation ? (
                    <p className="selected-location" aria-live="polite">
                      <span aria-hidden="true" />
                      Punto elegido: {selectedLocation.latitude.toFixed(4)}, {selectedLocation.longitude.toFixed(4)}
                    </p>
                  ) : null}
                </section>
              ) : null}

              {paginatedStores.length > 0 ? (
                <div className="store-list">
                  {paginatedStores.map(store => {
                    const openStatus = store.openStatus;
                    const location = [store.locality, store.city, store.region].filter(Boolean).join(', ');
                    const address = [store.address, location].filter(Boolean).join(' · ');
                    const logo = resolveApiResource(store.logo_url);
                    return (
                      <article className="store-card" key={store.slug}>
                        {logo ? (
                          <img alt="" className="store-card-image" src={logo} />
                        ) : (
                          <span aria-hidden="true" className="store-mark">
                            {store.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()}
                          </span>
                        )}
                        <div className="store-card-copy">
                          <h3>{store.name}</h3>
                          {address ? <p className="store-address">{address}</p> : null}
                          <div className="store-meta">
                            {store.distance !== null
                              ? <span>{formatDistance(store.distance)}</span>
                              : selectedLocation
                                ? <span>Distancia no disponible</span>
                                : null}
                            {openStatus === true ? (
                              <span className="store-open">Abierta ahora</span>
                            ) : null}
                            {openStatus === false ? (
                              <span className="store-closed">Cerrada</span>
                            ) : null}
                            {openStatus === null ? <span>Horario no registrado</span> : null}
                            {store.categories?.length ? <span>{store.categories.join(' · ')}</span> : null}
                          </div>
                        </div>
                        <div className="store-card-actions">
                          <button
                            aria-label={`Ver horarios de ${store.name}`}
                            className="button button-outline"
                            onClick={() => setSelectedHoursStore(store)}
                            type="button"
                          >
                            Ver horarios
                          </button>
                          <Link className="button button-primary" to={`/tienda/${encodeURIComponent(store.slug)}`}>
                            Ver catálogo
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : null}
              {totalPages > 1 ? (
                <nav aria-label="Paginación de carnicerías" className="store-pagination">
                  <button
                    aria-label="Página anterior"
                    className="button button-outline"
                    disabled={safeCurrentPage === 1}
                    onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                    type="button"
                  >
                    Anterior
                  </button>
                  <span aria-live="polite">Página {safeCurrentPage} de {totalPages}</span>
                  <button
                    aria-label="Página siguiente"
                    className="button button-outline"
                    disabled={safeCurrentPage === totalPages}
                    onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                    type="button"
                  >
                    Siguiente
                  </button>
                </nav>
              ) : null}
            </div>
          </section>
        </main>
      </div>
      {selectedHoursStore ? (
        <div
          className="store-hours-modal"
          onClick={event => {
            if (event.target === event.currentTarget) setSelectedHoursStore(null);
          }}
        >
          <section
            aria-labelledby="store-hours-title"
            aria-modal="true"
            className="store-hours-dialog"
            role="dialog"
          >
            <div className="store-hours-heading">
              <div>
                <p className="eyebrow">HORARIO DE ATENCIÓN</p>
                <h2 id="store-hours-title">{selectedHoursStore.name}</h2>
              </div>
              <button
                autoFocus
                className="order-history-close"
                onClick={() => setSelectedHoursStore(null)}
                type="button"
              >
                Cerrar
              </button>
            </div>
            {selectedHoursStore.hours?.length ? (
              <ul className="store-hours-list">
                {WEEKDAYS.map((day, weekday) => {
                  const hours = selectedHoursStore.hours.find(item => item.weekday === weekday);
                  return (
                    <li key={weekday}>
                      <strong>{day}</strong>
                      <span>
                        {!hours || hours.closed
                          ? 'Cerrado'
                          : `${hours.opens_at} - ${hours.closes_at}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="store-hours-empty">Esta carnicería aún no tiene horarios publicados.</p>
            )}
          </section>
        </div>
      ) : null}
      <SiteFooter />
    </div>
  );
}
