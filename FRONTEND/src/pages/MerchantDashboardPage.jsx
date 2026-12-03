import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { formatMoney, formatQuantity } from '../lib/formatters.js';
import { requestJson, resolveApiResource } from '../lib/api.js';
import { getCurrentCoordinates } from '../lib/geolocation.js';

const NEXT_STATUS = {
  recibido: ['confirmado', 'cancelado'],
  confirmado: ['preparando', 'cancelado'],
  preparando: ['listo', 'cancelado'],
  listo: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: []
};

const STATUS_LABELS = {
  recibido: 'Recibido',
  confirmado: 'Confirmado',
  preparando: 'Preparando',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

const NEXT_LABELS = {
  confirmado: 'Confirmar pedido',
  preparando: 'Empezar preparación',
  listo: 'Marcar como listo',
  entregado: 'Marcar entregado',
  cancelado: 'Cancelar pedido'
};

const EMPTY_PRODUCT = {
  name: '',
  cut: '',
  category_id: '',
  unit: 'kg',
  price: '',
  stock: '',
  image_url: '',
  active: true
};

const WEEKDAYS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado'
];
const DEFAULT_ORDER_DATE = (() => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
})();
const EMPTY_STORE_PROFILE = {
  store_name: '',
  description: '',
  address: '',
  locality: '',
  city: '',
  department: '',
  logo_url: null
};
const ORDERS_PER_PAGE = 10;

function formatOrderQuantity(quantity, unit) {
  const label = unit === 'unidad' && Number(quantity) !== 1 ? 'unidades' : unit;
  return `${formatQuantity(Number(quantity))} ${label}`;
}

export default function MerchantDashboardPage() {
  const navigate = useNavigate();
  const [merchant, setMerchant] = useState(null);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [section, setSection] = useState('orders');
  const [selectedDate, setSelectedDate] = useState(DEFAULT_ORDER_DATE);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [orderPage, setOrderPage] = useState(1);
  const [expandedOrders, setExpandedOrders] = useState(() => new Set());
  const [storeProfile, setStoreProfile] = useState(EMPTY_STORE_PROFILE);
  const [storeHours, setStoreHours] = useState([]);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingProduct, setEditingProduct] = useState(null);
  const [paymentMethods, setPaymentMethods] = useState({});
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const ordersRequestId = useRef(0);

  const loadOrders = useCallback(async (date = DEFAULT_ORDER_DATE) => {
    const requestId = ++ordersRequestId.current;
    setLoadingOrders(true);
    try {
      const dateQuery = `?date=${encodeURIComponent(date)}`;
      const [orderList, orderSummary] = await Promise.all([
        requestJson(`/api/v1/merchant/orders${dateQuery}`),
        requestJson(`/api/v1/merchant/orders/summary${dateQuery}`)
      ]);
      if (requestId === ordersRequestId.current) {
        setOrders(orderList);
        setSummary(orderSummary);
      }
    } catch (requestError) {
      if (requestId === ordersRequestId.current) throw requestError;
    } finally {
      if (requestId === ordersRequestId.current) setLoadingOrders(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    const [productList, categoryList] = await Promise.all([
      requestJson('/api/v1/merchant/products'),
      requestJson('/api/v1/merchant/categories')
    ]);
    setProducts(productList);
    setCategories(categoryList);
    setProductForm(current => ({
      ...current,
      category_id: current.category_id || String(categoryList[0]?.id || '')
    }));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadPanel() {
      setLoading(true);
      try {
        const identity = await requestJson('/api/v1/merchant/auth/me');
        if (!active) return;
        if (identity.must_change_password) {
          navigate('/carnicero/cambiar-clave', { replace: true });
          return;
        }
        setMerchant(identity);
        const [, productList, categoryList, profile, hours] = await Promise.all([
          loadOrders(DEFAULT_ORDER_DATE),
          requestJson('/api/v1/merchant/products'),
          requestJson('/api/v1/merchant/categories'),
          requestJson('/api/v1/merchant/store/profile'),
          requestJson('/api/v1/merchant/store/hours')
        ]);
        if (!active) return;
        setProducts(productList);
        setCategories(categoryList);
        setStoreProfile({
          ...profile,
          description: profile.description || ''
        });
        setStoreHours(hours);
        setProductForm(current => ({
          ...current,
          category_id: current.category_id || String(categoryList[0]?.id || '')
        }));
      } catch (requestError) {
        if (requestError.status === 401) {
          navigate('/?acceso=login', { replace: true });
          return;
        }
        if (active) setError(requestError.message || 'No se pudo cargar el panel.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPanel();
    return () => {
      active = false;
    };
  }, [loadOrders, navigate]);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview(resolveApiResource(storeProfile.logo_url));
      return undefined;
    }
    const previewUrl = URL.createObjectURL(logoFile);
    setLogoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [logoFile, storeProfile.logo_url]);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = orderSearch.trim().toLocaleLowerCase('es-CO');
    return orders.filter(order => {
      if (orderStatus !== 'all' && order.status !== orderStatus) return false;
      if (!normalizedSearch) return true;
      const searchableText = [
        order.turn_number,
        order.customer_name,
        order.notes,
        ...order.items.flatMap(item => [item.name, item.cut])
      ].filter(Boolean).join(' ').toLocaleLowerCase('es-CO');
      return searchableText.includes(normalizedSearch);
    });
  }, [orderSearch, orderStatus, orders]);
  const totalOrderPages = Math.ceil(filteredOrders.length / ORDERS_PER_PAGE);
  const visibleOrderPage = Math.min(orderPage, Math.max(totalOrderPages, 1));
  const visibleOrders = filteredOrders.slice(
    (visibleOrderPage - 1) * ORDERS_PER_PAGE,
    visibleOrderPage * ORDERS_PER_PAGE
  );

  useEffect(() => {
    setOrderPage(1);
  }, [orderSearch, orderStatus, selectedDate]);

  async function logout() {
    setError('');
    try {
      await requestJson('/api/v1/merchant/auth/logout', { method: 'POST' });
      navigate('/?acceso=login', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'No se pudo cerrar sesión.');
    }
  }

  async function saveCurrentStoreLocation() {
    setSavingLocation(true);
    setError('');
    setNotice('');
    try {
      const coordinates = await getCurrentCoordinates();
      await requestJson('/api/v1/merchant/store/location', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: Number(coordinates.latitude.toFixed(6)),
          longitude: Number(coordinates.longitude.toFixed(6))
        })
      });
      setNotice('Ubicación guardada. Tu carnicería ya puede aparecer en el mapa.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar la ubicación de la carnicería.');
    } finally {
      setSavingLocation(false);
    }
  }

  async function updateOrder(orderId, changes, successMessage) {
    setError('');
    setNotice('');
    try {
      await requestJson(`/api/v1/merchant/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes)
      });
      await loadOrders(selectedDate);
      setNotice(successMessage);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo actualizar el pedido.');
    }
  }

  function editProduct(product) {
    setEditingProduct(product.id);
    setProductForm({
      name: product.name,
      cut: product.cut || '',
      category_id: String(product.category_id),
      unit: product.unit,
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url || '',
      active: Boolean(product.active)
    });
    setSection('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveProduct(event) {
    event.preventDefault();
    setSavingProduct(true);
    setError('');
    setNotice('');
    const payload = {
      ...productForm,
      category_id: Number(productForm.category_id),
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      cut: productForm.cut || null,
      image_url: productForm.image_url || null
    };

    try {
      await requestJson(
        editingProduct
          ? `/api/v1/merchant/products/${editingProduct}`
          : '/api/v1/merchant/products',
        {
          method: editingProduct ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );
      await loadProducts();
      setProductForm({
        ...EMPTY_PRODUCT,
        category_id: String(categories[0]?.id || '')
      });
      setEditingProduct(null);
      setNotice(editingProduct ? 'Producto actualizado.' : 'Producto agregado al catálogo.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el producto.');
    } finally {
      setSavingProduct(false);
    }
  }

  function cancelProductEdit() {
    setEditingProduct(null);
    setProductForm({
      ...EMPTY_PRODUCT,
      category_id: String(categories[0]?.id || '')
    });
  }

  async function changeOrderDate(event) {
    const date = event.target.value;
    if (!date) return;
    setSelectedDate(date);
    setOrderPage(1);
    setOrders([]);
    setSummary(null);
    setError('');
    setNotice('');
    try {
      await loadOrders(date);
    } catch (requestError) {
      setError(requestError.message || 'No se pudieron cargar los pedidos de esa fecha.');
    }
  }

  async function saveStoreProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    setError('');
    setNotice('');
    try {
      const savedProfile = await requestJson('/api/v1/merchant/store/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_name: storeProfile.store_name,
          description: storeProfile.description || null,
          address: storeProfile.address,
          locality: storeProfile.locality,
          city: storeProfile.city,
          department: storeProfile.department
        })
      });
      setStoreProfile({
        ...savedProfile,
        description: savedProfile.description || ''
      });
      setMerchant(current => current
        ? { ...current, store_name: savedProfile.store_name }
        : current);
      setNotice('Perfil de la carnicería actualizado.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el perfil.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function uploadStoreLogo() {
    if (!logoFile) {
      setError('Selecciona una imagen desde tu dispositivo.');
      return;
    }
    setUploadingLogo(true);
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.append('image', logoFile);
      const result = await requestJson('/api/v1/merchant/store/logo', {
        method: 'POST',
        body: formData
      });
      setStoreProfile(current => ({ ...current, logo_url: result.logo_url }));
      setLogoFile(null);
      setNotice('Imagen de la carnicería actualizada.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo subir la imagen.');
    } finally {
      setUploadingLogo(false);
    }
  }

  async function saveStoreHours(event) {
    event.preventDefault();
    setSavingHours(true);
    setError('');
    setNotice('');
    try {
      const savedHours = await requestJson('/api/v1/merchant/store/hours', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hours: storeHours })
      });
      setStoreHours(savedHours);
      setNotice('Horarios de atención guardados.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudieron guardar los horarios.');
    } finally {
      setSavingHours(false);
    }
  }

  function updateStoreHour(weekday, changes) {
    setStoreHours(current => current.map(hour => (
      hour.weekday === weekday ? { ...hour, ...changes } : hour
    )));
  }

  function toggleOrderDetails(orderId) {
    setExpandedOrders(current => {
      const next = new Set(current);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  }

  return (
    <div className="page-shell">
      <SiteHeader actionLabel="Cerrar sesión" onActionClick={logout} />
      <main className="merchant-dashboard">
        {loading ? (
          <div className="feedback-card state-card" role="status">Cargando tu panel…</div>
        ) : error && !merchant ? (
          <div className="feedback-card state-card" role="alert">
            <h1>No pudimos abrir el panel</h1>
            <p>{error}</p>
            <button
              className="button button-outline"
              onClick={() => window.location.reload()}
              type="button"
            >
              Intentar de nuevo
            </button>
          </div>
        ) : merchant ? (
          <>
            <section className="merchant-dashboard-heading">
              <div>
                <p className="eyebrow">PANEL DE CARNICERÍA</p>
                <h1>{merchant.store_name}</h1>
                <p>Hola, {merchant.name}. Aquí puedes organizar tu tienda.</p>
              </div>
            </section>

            {error ? <p className="merchant-error merchant-message" role="alert">{error}</p> : null}
            {notice ? <p className="merchant-success merchant-message" role="status">{notice}</p> : null}

            <div aria-label="Secciones del panel" className="merchant-tabs" role="tablist">
              <button
                aria-selected={section === 'orders'}
                className={section === 'orders' ? 'is-selected' : ''}
                onClick={() => setSection('orders')}
                role="tab"
                type="button"
              >
                Pedidos y turnos
              </button>
              <button
                aria-selected={section === 'products'}
                className={section === 'products' ? 'is-selected' : ''}
                onClick={() => setSection('products')}
                role="tab"
                type="button"
              >
                Catálogo
              </button>
              <button
                aria-selected={section === 'location'}
                className={section === 'location' ? 'is-selected' : ''}
                onClick={() => setSection('location')}
                role="tab"
                type="button"
              >
                Ubicación
              </button>
              <button
                aria-selected={section === 'profile'}
                className={section === 'profile' ? 'is-selected' : ''}
                onClick={() => setSection('profile')}
                role="tab"
                type="button"
              >
                Perfil
              </button>
              <button
                aria-selected={section === 'hours'}
                className={section === 'hours' ? 'is-selected' : ''}
                onClick={() => setSection('hours')}
                role="tab"
                type="button"
              >
                Horarios
              </button>
            </div>

            {section === 'orders' ? (
              <section aria-labelledby="merchant-orders-title">
                <div className="merchant-section-heading">
                  <div>
                    <p className="eyebrow">PEDIDOS DEL DÍA</p>
                    <h2 id="merchant-orders-title">Pedidos y turnos</h2>
                  </div>
                  <button
                    className="button button-outline"
                    disabled={loadingOrders}
                    onClick={() => loadOrders(selectedDate).catch(loadError => setError(loadError.message))}
                    type="button"
                  >
                    {loadingOrders ? 'Actualizando…' : 'Actualizar'}
                  </button>
                </div>
                <div className="merchant-stats">
                  <article><span>Pedidos</span><strong>{summary?.total ?? 0}</strong></article>
                  <article><span>Por confirmar</span><strong>{summary?.pending ?? 0}</strong></article>
                  <article><span>En atención</span><strong>{summary?.in_progress ?? 0}</strong></article>
                </div>

                <div className="merchant-order-filters">
                  <label>
                    Fecha
                    <input
                      onChange={changeOrderDate}
                      required
                      type="date"
                      value={selectedDate}
                    />
                  </label>
                  <label>
                    Buscar pedido, cliente o producto
                    <input
                      onChange={event => setOrderSearch(event.target.value)}
                      placeholder="Ej. turno, nombre o corte"
                      type="search"
                      value={orderSearch}
                    />
                  </label>
                  <label>
                    Estado
                    <select
                      onChange={event => setOrderStatus(event.target.value)}
                      value={orderStatus}
                    >
                      <option value="all">Todos los estados</option>
                      {Object.entries(STATUS_LABELS).map(([status, label]) => (
                        <option key={status} value={status}>{label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {loadingOrders ? (
                  <p className="merchant-empty" role="status">Cargando pedidos…</p>
                ) : orders.length === 0 ? (
                  <p className="merchant-empty">
                    {selectedDate === DEFAULT_ORDER_DATE
                      ? 'Todavía no han llegado pedidos para hoy.'
                      : 'No hay pedidos para esta fecha.'}
                  </p>
                ) : filteredOrders.length === 0 ? (
                  <div className="merchant-empty">
                    <p>No hay pedidos que coincidan con los filtros.</p>
                    <button
                      className="button button-outline"
                      onClick={() => {
                        setOrderSearch('');
                        setOrderStatus('all');
                      }}
                      type="button"
                    >
                      Limpiar filtros
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="merchant-order-list">
                      {visibleOrders.map(order => {
                        const nextStatus = NEXT_STATUS[order.status] || [];
                        const primaryNext = nextStatus.find(status => status !== 'cancelado');
                        const isExpanded = expandedOrders.has(order.id);
                        return (
                          <article className="merchant-order-card" key={order.id}>
                            <div className="merchant-order-head">
                              <div>
                                <span className="merchant-turn-label">Turno</span>
                                <strong className="merchant-turn">{order.turn_number || '—'}</strong>
                              </div>
                              <div className="merchant-order-head-actions">
                                <span className={`merchant-status status-${order.status}`}>
                                  {STATUS_LABELS[order.status] || order.status}
                                </span>
                                <button
                                  aria-controls={`merchant-order-details-${order.id}`}
                                  aria-expanded={isExpanded}
                                  className="merchant-order-toggle"
                                  onClick={() => toggleOrderDetails(order.id)}
                                  type="button"
                                >
                                  {isExpanded ? 'Ocultar detalles' : 'Ver detalles'}
                                </button>
                              </div>
                            </div>
                            <div className="merchant-order-meta">
                              <strong>{order.customer_name}</strong>
                              <span>
                                {new Date(order.created_at).toLocaleTimeString('es-CO', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                                {' · Total: '}
                                {formatMoney(order.estimated_total)}
                              </span>
                            </div>
                            {isExpanded ? (
                              <div id={`merchant-order-details-${order.id}`}>
                                <ul className="merchant-order-items">
                                  {order.items.map((item, index) => (
                                    <li key={`${order.id}-${index}`}>
                                      <span>
                                        {item.name}{item.cut ? ` · ${item.cut}` : ''}
                                        <small>{formatOrderQuantity(item.quantity, item.unit)}</small>
                                      </span>
                                      <strong>{formatMoney(item.subtotal)}</strong>
                                    </li>
                                  ))}
                                </ul>
                                {order.notes ? (
                                  <p className="merchant-order-note">
                                    <strong>Nota:</strong> {order.notes}
                                  </p>
                                ) : null}
                                <p className="merchant-payment-state">
                                  Pago: {order.payment_status === 'pagado' ? 'Pagado' : 'Pendiente'}
                                  {order.payment_method ? ` · ${order.payment_method}` : ''}
                                </p>
                                <div className="merchant-order-actions">
                                  {primaryNext ? (
                                    <button
                                      className="button button-primary"
                                      onClick={() => updateOrder(
                                        order.id,
                                        { status: primaryNext },
                                        `Turno ${order.turn_number}: ${STATUS_LABELS[primaryNext].toLowerCase()}.`
                                      )}
                                      type="button"
                                    >
                                      {NEXT_LABELS[primaryNext]}
                                    </button>
                                  ) : null}
                                  {nextStatus.includes('cancelado') ? (
                                    <button
                                      className="button button-outline"
                                      onClick={() => updateOrder(
                                        order.id,
                                        { status: 'cancelado' },
                                        `Turno ${order.turn_number} cancelado.`
                                      )}
                                      type="button"
                                    >
                                      Cancelar
                                    </button>
                                  ) : null}
                                  {order.payment_status === 'pendiente' && order.status !== 'cancelado' ? (
                                    <div className="merchant-payment-action">
                                      <select
                                        aria-label={`Método de pago del turno ${order.turn_number}`}
                                        onChange={event => setPaymentMethods(current => ({
                                          ...current,
                                          [order.id]: event.target.value
                                        }))}
                                        value={paymentMethods[order.id] || 'efectivo'}
                                      >
                                        <option value="efectivo">Efectivo</option>
                                        <option value="tarjeta">Tarjeta</option>
                                        <option value="transferencia">Transferencia</option>
                                      </select>
                                      <button
                                        className="button button-outline"
                                        onClick={() => updateOrder(
                                          order.id,
                                          {
                                            mark_paid: true,
                                            payment_method: paymentMethods[order.id] || 'efectivo'
                                          },
                                          `Pago registrado para el turno ${order.turn_number}.`
                                        )}
                                        type="button"
                                      >
                                        Registrar pago
                                      </button>
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                    {totalOrderPages > 1 ? (
                      <nav aria-label="Paginación de pedidos" className="merchant-pagination">
                        <button
                          className="button button-outline"
                          disabled={visibleOrderPage === 1}
                          onClick={() => setOrderPage(visibleOrderPage - 1)}
                          type="button"
                        >
                          Anterior
                        </button>
                        <span>Página {visibleOrderPage} de {totalOrderPages}</span>
                        <button
                          className="button button-outline"
                          disabled={visibleOrderPage === totalOrderPages}
                          onClick={() => setOrderPage(visibleOrderPage + 1)}
                          type="button"
                        >
                          Siguiente
                        </button>
                      </nav>
                    ) : null}
                  </>
                )}
              </section>
            ) : section === 'products' ? (
              <section aria-labelledby="merchant-products-title">
                <div className="merchant-section-heading">
                  <div>
                    <p className="eyebrow">MENÚ DE TU TIENDA</p>
                    <h2 id="merchant-products-title">Administra tu catálogo</h2>
                  </div>
                  <button
                    className="button button-outline"
                    onClick={() => loadProducts().catch(loadError => setError(loadError.message))}
                    type="button"
                  >
                    Actualizar
                  </button>
                </div>
                <form className="merchant-product-form" onSubmit={saveProduct}>
                  <h3>{editingProduct ? 'Editar producto' : 'Agregar producto'}</h3>
                  <div className="merchant-product-fields">
                    <label>
                      Nombre
                      <input
                        maxLength={100}
                        onChange={event => setProductForm(current => ({ ...current, name: event.target.value }))}
                        required
                        value={productForm.name}
                      />
                    </label>
                    <label>
                      Categoría
                      <select
                        onChange={event => setProductForm(current => ({ ...current, category_id: event.target.value }))}
                        required
                        value={productForm.category_id}
                      >
                        {categories.map(category => (
                          <option key={category.id} value={category.id}>{category.name}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Corte o detalle (opcional)
                      <input
                        maxLength={100}
                        onChange={event => setProductForm(current => ({ ...current, cut: event.target.value }))}
                        value={productForm.cut}
                      />
                    </label>
                    <label>
                      Unidad
                      <select
                        onChange={event => setProductForm(current => ({ ...current, unit: event.target.value }))}
                        value={productForm.unit}
                      >
                        <option value="kg">Kilogramo (kg)</option>
                        <option value="lb">Libra (lb)</option>
                        <option value="unidad">Unidad</option>
                      </select>
                    </label>
                    <label>
                      Precio
                      <input
                        min="0"
                        onChange={event => setProductForm(current => ({ ...current, price: event.target.value }))}
                        required
                        step="0.01"
                        type="number"
                        value={productForm.price}
                      />
                    </label>
                    <label>
                      Stock disponible
                      <input
                        min="0"
                        onChange={event => setProductForm(current => ({ ...current, stock: event.target.value }))}
                        required
                        step="0.001"
                        type="number"
                        value={productForm.stock}
                      />
                    </label>
                    <label className="merchant-field-wide">
                      URL de imagen (opcional)
                      <input
                        maxLength={255}
                        onChange={event => setProductForm(current => ({ ...current, image_url: event.target.value }))}
                        type="url"
                        value={productForm.image_url}
                      />
                    </label>
                  </div>
                  <label className="merchant-checkbox">
                    <input
                      checked={productForm.active}
                      onChange={event => setProductForm(current => ({ ...current, active: event.target.checked }))}
                      type="checkbox"
                    />
                    Producto visible en el catálogo
                  </label>
                  <div className="merchant-form-actions">
                    <button className="button button-primary" disabled={savingProduct} type="submit">
                      {savingProduct ? 'Guardando…' : editingProduct ? 'Guardar cambios' : 'Agregar al catálogo'}
                    </button>
                    {editingProduct ? (
                      <button className="button button-outline" onClick={cancelProductEdit} type="button">
                        Cancelar edición
                      </button>
                    ) : null}
                  </div>
                </form>
                {products.length === 0 ? (
                  <p className="merchant-empty">Todavía no hay productos en tu catálogo.</p>
                ) : (
                  <div className="merchant-product-list">
                    {products.map(product => (
                      <article className="merchant-product-card" key={product.id}>
                        <div>
                          <span className="merchant-product-category">{product.category}</span>
                          <h3>{product.name}</h3>
                          {product.cut ? <p>{product.cut}</p> : null}
                          <p>{formatMoney(product.price)} por {product.unit} · Stock: {formatQuantity(Number(product.stock))}</p>
                        </div>
                        <div className="merchant-product-actions">
                          <span className={product.active ? 'merchant-active' : 'merchant-inactive'}>
                            {product.active ? 'Publicado' : 'Oculto'}
                          </span>
                          <button
                            className="button button-outline"
                            onClick={() => editProduct(product)}
                            type="button"
                          >
                            Editar
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ) : section === 'location' ? (
              <section aria-labelledby="merchant-location-title">
                <div className="merchant-section-heading">
                  <div>
                    <p className="eyebrow">UBICACIÓN PÚBLICA</p>
                    <h2 id="merchant-location-title">Ubicación de tu carnicería</h2>
                  </div>
                </div>
                <p className="merchant-empty">
                  Guarda la ubicación desde el local para que tus clientes puedan verla en el mapa y calcular la distancia.
                </p>
                <button
                  className="button button-primary"
                  disabled={savingLocation}
                  onClick={saveCurrentStoreLocation}
                  type="button"
                >
                  {savingLocation ? 'Guardando ubicación…' : 'Usar ubicación actual del local'}
                </button>
              </section>
            ) : section === 'profile' ? (
              <section aria-labelledby="merchant-profile-title">
                <div className="merchant-section-heading">
                  <div>
                    <p className="eyebrow">INFORMACIÓN PÚBLICA</p>
                    <h2 id="merchant-profile-title">Perfil de la carnicería</h2>
                  </div>
                </div>
                <form className="merchant-product-form" onSubmit={saveStoreProfile}>
                  <div className="merchant-store-logo">
                    {logoPreview ? (
                      <img alt={`Logo de ${storeProfile.store_name}`} src={logoPreview} />
                    ) : (
                      <div className="merchant-store-logo-placeholder">Sin imagen</div>
                    )}
                    <div className="merchant-store-logo-controls">
                      <label className="merchant-logo-picker">
                        Seleccionar imagen
                        <input
                          accept="image/jpeg,image/png,image/webp"
                          onChange={event => {
                            setLogoFile(event.target.files?.[0] || null);
                            event.target.value = '';
                          }}
                          type="file"
                        />
                      </label>
                      <button
                        className="button button-outline"
                        disabled={!logoFile || uploadingLogo}
                        onClick={uploadStoreLogo}
                        type="button"
                      >
                        {uploadingLogo ? 'Subiendo…' : 'Subir imagen'}
                      </button>
                      <small>JPG, PNG o WebP · máximo 5 MB</small>
                    </div>
                  </div>
                  <div className="merchant-product-fields">
                    <label>
                      Nombre comercial
                      <input
                        maxLength={120}
                        onChange={event => setStoreProfile(current => ({
                          ...current,
                          store_name: event.target.value
                        }))}
                        required
                        value={storeProfile.store_name}
                      />
                    </label>
                    <label className="merchant-field-wide">
                      Descripción
                      <textarea
                        maxLength={500}
                        onChange={event => setStoreProfile(current => ({
                          ...current,
                          description: event.target.value
                        }))}
                        rows={3}
                        value={storeProfile.description}
                      />
                    </label>
                    <label className="merchant-field-wide">
                      Dirección
                      <input
                        maxLength={200}
                        onChange={event => setStoreProfile(current => ({
                          ...current,
                          address: event.target.value
                        }))}
                        required
                        value={storeProfile.address}
                      />
                    </label>
                    <label>
                      Localidad
                      <input
                        maxLength={100}
                        onChange={event => setStoreProfile(current => ({
                          ...current,
                          locality: event.target.value
                        }))}
                        required
                        value={storeProfile.locality}
                      />
                    </label>
                    <label>
                      Ciudad
                      <input
                        maxLength={100}
                        onChange={event => setStoreProfile(current => ({
                          ...current,
                          city: event.target.value
                        }))}
                        required
                        value={storeProfile.city}
                      />
                    </label>
                    <label>
                      Departamento
                      <input
                        maxLength={100}
                        onChange={event => setStoreProfile(current => ({
                          ...current,
                          department: event.target.value
                        }))}
                        required
                        value={storeProfile.department}
                      />
                    </label>
                  </div>
                  <div className="merchant-form-actions">
                    <button className="button button-primary" disabled={savingProfile} type="submit">
                      {savingProfile ? 'Guardando…' : 'Guardar perfil'}
                    </button>
                  </div>
                </form>
              </section>
            ) : (
              <section aria-labelledby="merchant-hours-title">
                <div className="merchant-section-heading">
                  <div>
                    <p className="eyebrow">ATENCIÓN AL CLIENTE</p>
                    <h2 id="merchant-hours-title">Horarios de atención</h2>
                  </div>
                </div>
                <form className="merchant-hours-form" onSubmit={saveStoreHours}>
                  <div className="merchant-hours-list">
                    {WEEKDAYS.map((day, weekday) => {
                      const hour = storeHours.find(item => item.weekday === weekday) || {
                        weekday,
                        opens_at: null,
                        closes_at: null,
                        closed: true
                      };
                      return (
                        <fieldset className="merchant-hours-day" key={weekday}>
                          <legend>{day}</legend>
                          <label className="merchant-checkbox">
                            <input
                              checked={!hour.closed}
                              onChange={event => updateStoreHour(weekday, {
                                closed: !event.target.checked,
                                opens_at: event.target.checked ? hour.opens_at || '09:00' : null,
                                closes_at: event.target.checked ? hour.closes_at || '18:00' : null
                              })}
                              type="checkbox"
                            />
                            Abierto
                          </label>
                          <div className="merchant-hours-times">
                            <label>
                              Apertura
                              <input
                                disabled={hour.closed}
                                onChange={event => updateStoreHour(weekday, {
                                  opens_at: event.target.value
                                })}
                                required={!hour.closed}
                                type="time"
                                value={hour.opens_at || ''}
                              />
                            </label>
                            <label>
                              Cierre
                              <input
                                disabled={hour.closed}
                                onChange={event => updateStoreHour(weekday, {
                                  closes_at: event.target.value
                                })}
                                required={!hour.closed}
                                type="time"
                                value={hour.closes_at || ''}
                              />
                            </label>
                          </div>
                          {hour.closed ? <small>Cerrado</small> : null}
                        </fieldset>
                      );
                    })}
                  </div>
                  <button className="button button-primary" disabled={savingHours} type="submit">
                    {savingHours ? 'Guardando…' : 'Guardar horarios'}
                  </button>
                </form>
              </section>
            )}
          </>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
