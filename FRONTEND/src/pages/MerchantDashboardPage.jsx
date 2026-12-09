import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter.jsx';
import StoreHero from '../components/StoreHero.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import Toast from '../components/Toast.jsx';
import { formatMoney, formatQuantity } from '../lib/formatters.js';
import { requestJson, resolveApiResource } from '../lib/api.js';
import { getCurrentCoordinates } from '../lib/geolocation.js';
import { clearSessionDraft, readSessionDraft, writeSessionDraft } from '../lib/sessionDrafts.js';

const NEXT_STATUS = {
  recibido: ['confirmado', 'cancelado'],
  confirmado: ['preparando', 'cancelado'],
  preparando: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: []
};

const STATUS_LABELS = {
  recibido: 'Recibido',
  confirmado: 'Confirmado',
  preparando: 'Preparando',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

const ORDER_GROUPS = [
  { id: 'pending', label: 'Pendientes', statuses: ['recibido', 'confirmado'] },
  { id: 'in-progress', label: 'En proceso', statuses: ['preparando'] },
  { id: 'finished', label: 'Finalizados', statuses: ['entregado', 'cancelado'] }
];

const NEXT_LABELS = {
  confirmado: 'Confirmar pedido',
  preparando: 'Empezar preparación',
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
  slogan: '',
  description: '',
  address: '',
  locality: '',
  city: '',
  department: '',
  latitude: null,
  longitude: null,
  hours_are_estimates: false,
  logo_url: null,
  banner_url: null
};
const ORDERS_PER_PAGE = 10;
const PRODUCTS_PER_PAGE = 10;
const MERCHANT_SECTIONS = ['orders', 'products', 'location', 'profile', 'hours'];

function merchantDraftKey(storeSlug) {
  return `merchant-dashboard:${storeSlug}`;
}

function formatOrderQuantity(quantity, unit) {
  const label = unit === 'unidad' && Number(quantity) !== 1 ? 'unidades' : unit;
  return `${formatQuantity(Number(quantity))} ${label}`;
}

function hasStoreCoordinates(profile) {
  if (
    profile.latitude === null
    || profile.latitude === undefined
    || profile.longitude === null
    || profile.longitude === undefined
    || String(profile.latitude).trim() === ''
    || String(profile.longitude).trim() === ''
  ) {
    return false;
  }

  const latitude = Number(profile.latitude);
  const longitude = Number(profile.longitude);
  return Number.isFinite(latitude)
    && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90
    && Math.abs(longitude) <= 180;
}

export default function MerchantDashboardPage() {
  const navigate = useNavigate();
  const [merchant, setMerchant] = useState(null);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [section, setSection] = useState('orders');
  const [productFormExpanded, setProductFormExpanded] = useState(true);
  const [selectedDate, setSelectedDate] = useState(DEFAULT_ORDER_DATE);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [orderPage, setOrderPage] = useState(1);
  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('all');
  const [productVisibility, setProductVisibility] = useState('all');
  const [productPage, setProductPage] = useState(1);
  const [expandedOrders, setExpandedOrders] = useState(() => new Set());
  const [storeProfile, setStoreProfile] = useState(EMPTY_STORE_PROFILE);
  const [storeHours, setStoreHours] = useState([]);
  const [storeHoursDirty, setStoreHoursDirty] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingProduct, setEditingProduct] = useState(null);
  const [paymentMethods, setPaymentMethods] = useState({});
  const [paymentProofFiles, setPaymentProofFiles] = useState({});
  const [savingPaymentOrders, setSavingPaymentOrders] = useState(() => new Set());
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const ordersRequestId = useRef(0);

  const dismissToast = useCallback(() => {
    setError('');
    setNotice('');
  }, []);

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
        const savedDraft = readSessionDraft(merchantDraftKey(identity.store_slug), null);
        setMerchant(identity);
        if (savedDraft) {
          if (MERCHANT_SECTIONS.includes(savedDraft.section)) setSection(savedDraft.section);
          setProductFormExpanded(savedDraft.productFormExpanded ?? true);
          setSelectedDate(savedDraft.selectedDate || DEFAULT_ORDER_DATE);
          setOrderSearch(savedDraft.orderSearch || '');
          setOrderStatus(savedDraft.orderStatus || 'all');
          setOrderPage(Number(savedDraft.orderPage) || 1);
          setProductSearch(savedDraft.productSearch || '');
          setProductCategory(savedDraft.productCategory || 'all');
          setProductVisibility(savedDraft.productVisibility || 'all');
          setProductPage(Number(savedDraft.productPage) || 1);
          setEditingProduct(savedDraft.editingProduct || null);
          setProductForm({ ...EMPTY_PRODUCT, ...savedDraft.productForm });
        }
        const [, productList, categoryList, profile, hours] = await Promise.all([
          loadOrders(savedDraft?.selectedDate || DEFAULT_ORDER_DATE),
          requestJson('/api/v1/merchant/products'),
          requestJson('/api/v1/merchant/categories'),
          requestJson('/api/v1/merchant/store/profile'),
          requestJson('/api/v1/merchant/store/hours')
        ]);
        if (!active) return;
        setProducts(productList);
        setCategories(categoryList);
        const savedProfileDraft = savedDraft?.storeProfile || profile;
        setStoreProfile({
          ...savedProfileDraft,
          latitude: profile.latitude,
          longitude: profile.longitude,
          hours_are_estimates: profile.hours_are_estimates,
          slogan: savedProfileDraft.slogan ?? profile.slogan ?? '',
          description: savedProfileDraft.description ?? profile.description ?? ''
        });
        const savedHoursDraft = savedDraft?.storeHours;
        const hasUnsavedHoursDraft = savedDraft?.storeHoursDirty === true
          && Array.isArray(savedHoursDraft)
          && savedHoursDraft.length === 7;
        setStoreHours(hasUnsavedHoursDraft ? savedHoursDraft : hours);
        setStoreHoursDirty(hasUnsavedHoursDraft);
        setProductForm(current => ({
          ...current,
          category_id: categoryList.some(category => String(category.id) === current.category_id)
            ? current.category_id
            : String(categoryList[0]?.id || '')
        }));
        setDraftHydrated(true);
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
    if (!draftHydrated || !merchant?.store_slug) return;
    writeSessionDraft(merchantDraftKey(merchant.store_slug), {
      section,
      productFormExpanded,
      selectedDate,
      orderSearch,
      orderStatus,
      orderPage,
      productSearch,
      productCategory,
      productVisibility,
      productPage,
      editingProduct,
      productForm,
      storeProfile,
      storeHours,
      storeHoursDirty
    });
  }, [
    draftHydrated,
    editingProduct,
    merchant,
    orderPage,
    orderSearch,
    orderStatus,
    productCategory,
    productForm,
    productFormExpanded,
    productPage,
    productSearch,
    productVisibility,
    section,
    storeHoursDirty,
    selectedDate,
    storeHours,
    storeProfile
  ]);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview(resolveApiResource(storeProfile.logo_url));
      return undefined;
    }
    const previewUrl = URL.createObjectURL(logoFile);
    setLogoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [logoFile, storeProfile.logo_url]);

  useEffect(() => {
    if (!bannerFile) {
      setBannerPreview(resolveApiResource(storeProfile.banner_url));
      return undefined;
    }
    const previewUrl = URL.createObjectURL(bannerFile);
    setBannerPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [bannerFile, storeProfile.banner_url]);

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
  const visibleOrderGroups = ORDER_GROUPS
    .map(group => ({
      ...group,
      orders: visibleOrders.filter(order => group.statuses.includes(order.status))
    }))
    .filter(group => group.orders.length > 0);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = productSearch.trim().toLocaleLowerCase('es-CO');
    return products.filter(product => {
      if (productCategory !== 'all' && String(product.category_id) !== productCategory) {
        return false;
      }
      if (productVisibility === 'published' && !product.active) return false;
      if (productVisibility === 'hidden' && product.active) return false;
      if (!normalizedSearch) return true;
      const searchableText = [product.name, product.cut, product.category]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('es-CO');
      return searchableText.includes(normalizedSearch);
    });
  }, [productCategory, productSearch, productVisibility, products]);
  const totalProductPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const visibleProductPage = Math.min(productPage, Math.max(totalProductPages, 1));
  const visibleProducts = filteredProducts.slice(
    (visibleProductPage - 1) * PRODUCTS_PER_PAGE,
    visibleProductPage * PRODUCTS_PER_PAGE
  );
  const hasSavedLocation = hasStoreCoordinates(storeProfile);

  useEffect(() => {
    setProductPage(page => Math.min(page, Math.max(totalProductPages, 1)));
  }, [totalProductPages]);

  async function logout() {
    setError('');
    try {
      await requestJson('/api/v1/merchant/auth/logout', { method: 'POST' });
      if (merchant?.store_slug) clearSessionDraft(merchantDraftKey(merchant.store_slug));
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
      const location = await requestJson('/api/v1/merchant/store/location', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: Number(coordinates.latitude.toFixed(6)),
          longitude: Number(coordinates.longitude.toFixed(6))
        })
      });
      setStoreProfile(current => ({
        ...current,
        latitude: location.latitude,
        longitude: location.longitude
      }));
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
      const result = await requestJson(`/api/v1/merchant/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes)
      });
      const refreshes = [loadOrders(selectedDate)];
      if (changes.status === 'confirmado' || changes.status === 'cancelado') {
        refreshes.push(loadProducts());
      }
      await Promise.all(refreshes);
      setNotice([
        successMessage,
        ...(result.notification_warnings || [])
      ].filter(Boolean).join(' '));
    } catch (requestError) {
      setError(requestError.message || 'No se pudo actualizar el pedido.');
    }
  }

  async function registerOrderPayment(order) {
    setError('');
    setNotice('');
    setSavingPaymentOrders(current => new Set(current).add(order.id));
    try {
      const formData = new FormData();
      formData.append('payment_method', paymentMethods[order.id] || 'efectivo');
      if (paymentProofFiles[order.id]) {
        formData.append('image', paymentProofFiles[order.id]);
      }
      const result = await requestJson(`/api/v1/merchant/orders/${order.id}/payment`, {
        method: 'POST',
        body: formData
      });
      setPaymentProofFiles(current => {
        const next = { ...current };
        delete next[order.id];
        return next;
      });
      await loadOrders(selectedDate);
      setNotice([
        `Pago registrado para el turno ${order.turn_number}.`,
        ...(result.notification_warnings || [])
      ].filter(Boolean).join(' '));
    } catch (requestError) {
      setError(requestError.message || 'No se pudo registrar el pago.');
    } finally {
      setSavingPaymentOrders(current => {
        const next = new Set(current);
        next.delete(order.id);
        return next;
      });
    }
  }

  async function attachOrderPaymentProof(order) {
    const image = paymentProofFiles[order.id];
    if (!image) return;

    setError('');
    setNotice('');
    setSavingPaymentOrders(current => new Set(current).add(order.id));
    try {
      const formData = new FormData();
      formData.append('image', image);
      await requestJson(`/api/v1/merchant/orders/${order.id}/payment-proof`, {
        method: 'POST',
        body: formData
      });
      setPaymentProofFiles(current => {
        const next = { ...current };
        delete next[order.id];
        return next;
      });
      await loadOrders(selectedDate);
      setNotice(`Soporte guardado para el turno ${order.turn_number}.`);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo adjuntar el soporte del pago.');
    } finally {
      setSavingPaymentOrders(current => {
        const next = new Set(current);
        next.delete(order.id);
        return next;
      });
    }
  }

  function editProduct(product) {
    setEditingProduct(product.id);
    setProductFormExpanded(true);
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
      setProductSearch('');
      setProductCategory('all');
      setProductVisibility('all');
      setProductPage(1);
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
      if (logoFile) {
        const formData = new FormData();
        formData.append('image', logoFile);
        const result = await requestJson('/api/v1/merchant/store/logo', {
          method: 'POST',
          body: formData
        });
        setStoreProfile(current => ({ ...current, logo_url: result.logo_url }));
        setLogoFile(null);
      }

      if (bannerFile) {
        const formData = new FormData();
        formData.append('image', bannerFile);
        const result = await requestJson('/api/v1/merchant/store/banner', {
          method: 'POST',
          body: formData
        });
        setStoreProfile(current => ({ ...current, banner_url: result.banner_url }));
        setBannerFile(null);
      }

      const savedProfile = await requestJson('/api/v1/merchant/store/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_name: storeProfile.store_name,
          slogan: storeProfile.slogan || null,
          description: storeProfile.description || null,
          address: storeProfile.address,
          locality: storeProfile.locality,
          city: storeProfile.city,
          department: storeProfile.department
        })
      });
      setStoreProfile({
        ...savedProfile,
        slogan: savedProfile.slogan || '',
        description: savedProfile.description || ''
      });
      setMerchant(current => current
        ? { ...current, store_name: savedProfile.store_name }
        : current);
      setNotice('Perfil e imágenes de la carnicería actualizados.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el perfil.');
    } finally {
      setSavingProfile(false);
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
      setStoreHoursDirty(false);
      setStoreProfile(current => ({ ...current, hours_are_estimates: false }));
      setNotice('Horarios de atención guardados.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudieron guardar los horarios.');
    } finally {
      setSavingHours(false);
    }
  }

  function updateStoreHour(weekday, changes) {
    setStoreHoursDirty(true);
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

            <Toast
              message={error || notice}
              onDismiss={dismissToast}
              type={error ? 'error' : 'success'}
            />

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
                      onChange={event => {
                        setOrderSearch(event.target.value);
                        setOrderPage(1);
                      }}
                      placeholder="Ej. turno, nombre o corte"
                      type="search"
                      value={orderSearch}
                    />
                  </label>
                  <label>
                    Estado
                    <select
                      onChange={event => {
                        setOrderStatus(event.target.value);
                        setOrderPage(1);
                      }}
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
                        setOrderPage(1);
                      }}
                      type="button"
                    >
                      Limpiar filtros
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="merchant-order-groups">
                      {visibleOrderGroups.map(group => (
                        <section
                          aria-labelledby={`merchant-order-group-${group.id}`}
                          className="merchant-order-group"
                          key={group.id}
                        >
                          <div className="merchant-order-group-heading">
                            <h3 id={`merchant-order-group-${group.id}`}>{group.label}</h3>
                            <span>
                              {group.orders.length} {group.orders.length === 1 ? 'turno' : 'turnos'}
                            </span>
                          </div>
                          <div className="merchant-order-list">
                            {group.orders.map(order => {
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
                                      {order.cancellation_reason ? (
                                        <p className="merchant-order-note">
                                          <strong>Motivo de cancelación:</strong> {order.cancellation_reason}
                                        </p>
                                      ) : null}
                                      <p className="merchant-payment-state">
                                        Pago: {order.payment_status === 'pagado' ? 'Pagado' : 'Pendiente'}
                                        {order.payment_method ? ` · ${order.payment_method}` : ''}
                                      </p>
                                      {order.payment_proof_url ? (
                                        <a
                                          className="merchant-payment-proof"
                                          href={resolveApiResource(order.payment_proof_url)}
                                          rel="noreferrer"
                                          target="_blank"
                                        >
                                          <img
                                            alt={`Soporte del pago del turno ${order.turn_number}`}
                                            src={resolveApiResource(order.payment_proof_url)}
                                          />
                                          Ver soporte adjunto
                                        </a>
                                      ) : null}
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
                                            <div className="merchant-payment-fields">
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
                                              <label className="merchant-payment-proof-input">
                                                Adjuntar soporte (opcional)
                                                <input
                                                  accept="image/jpeg,image/png,image/webp"
                                                  aria-label={`Adjuntar soporte de pago del turno ${order.turn_number}`}
                                                  onChange={event => setPaymentProofFiles(current => ({
                                                    ...current,
                                                    [order.id]: event.target.files?.[0] || null
                                                  }))}
                                                  type="file"
                                                />
                                                <small>
                                                  {paymentProofFiles[order.id]?.name || 'JPG, PNG o WebP · Máximo 5 MB'}
                                                </small>
                                              </label>
                                            </div>
                                            <button
                                              className="button button-outline"
                                              disabled={savingPaymentOrders.has(order.id)}
                                              onClick={() => registerOrderPayment(order)}
                                              type="button"
                                            >
                                              {savingPaymentOrders.has(order.id) ? 'Guardando…' : 'Registrar pago'}
                                            </button>
                                          </div>
                                        ) : null}
                                        {order.payment_status === 'pagado' ? (
                                          <div className="merchant-payment-action">
                                            <label className="merchant-payment-proof-input">
                                              {order.payment_proof_url
                                                ? 'Reemplazar soporte de pago'
                                                : 'Adjuntar soporte de pago'}
                                              <input
                                                accept="image/jpeg,image/png,image/webp"
                                                aria-label={`Adjuntar soporte de pago del turno ${order.turn_number}`}
                                                onChange={event => setPaymentProofFiles(current => ({
                                                  ...current,
                                                  [order.id]: event.target.files?.[0] || null
                                                }))}
                                                type="file"
                                              />
                                              <small>
                                                {paymentProofFiles[order.id]?.name || 'JPG, PNG o WebP · Máximo 5 MB'}
                                              </small>
                                            </label>
                                            <button
                                              className="button button-outline"
                                              disabled={!paymentProofFiles[order.id] || savingPaymentOrders.has(order.id)}
                                              onClick={() => attachOrderPaymentProof(order)}
                                              type="button"
                                            >
                                              {savingPaymentOrders.has(order.id) ? 'Guardando…' : 'Guardar soporte'}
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
                        </section>
                      ))}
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
                <div className="merchant-product-form">
                  <div className="merchant-product-form-heading">
                    <h3>{editingProduct ? 'Editar producto' : 'Agregar producto'}</h3>
                    <button
                      aria-controls="merchant-product-entry"
                      aria-expanded={productFormExpanded}
                      className="button button-outline"
                      onClick={() => setProductFormExpanded(expanded => !expanded)}
                      type="button"
                    >
                      {productFormExpanded ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                  <div hidden={!productFormExpanded} id="merchant-product-entry">
                    <form className="merchant-product-entry" onSubmit={saveProduct}>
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
                  </div>
                </div>
                {products.length === 0 ? (
                  <p className="merchant-empty">Todavía no hay productos en tu catálogo.</p>
                ) : (
                  <>
                    <div className="merchant-catalog-toolbar">
                      <div className="merchant-catalog-filters">
                        <label>
                          Buscar carne o corte
                          <input
                            onChange={event => {
                              setProductSearch(event.target.value);
                              setProductPage(1);
                            }}
                            placeholder="Ej. res, costilla, lomo"
                            type="search"
                            value={productSearch}
                          />
                        </label>
                        <label>
                          Tipo de carne
                          <select
                            onChange={event => {
                              setProductCategory(event.target.value);
                              setProductPage(1);
                            }}
                            value={productCategory}
                          >
                            <option value="all">Todas las carnes</option>
                            {categories.map(category => (
                              <option key={category.id} value={category.id}>{category.name}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Visibilidad
                          <select
                            onChange={event => {
                              setProductVisibility(event.target.value);
                              setProductPage(1);
                            }}
                            value={productVisibility}
                          >
                            <option value="all">Todos</option>
                            <option value="published">Publicados</option>
                            <option value="hidden">Ocultos</option>
                          </select>
                        </label>
                      </div>
                      <p aria-live="polite" className="merchant-catalog-count">
                        {filteredProducts.length === 1
                          ? '1 producto'
                          : `${filteredProducts.length} productos`}
                      </p>
                    </div>
                    {visibleProducts.length === 0 ? (
                      <p className="merchant-empty">No hay productos que coincidan con esos filtros.</p>
                    ) : (
                      <div className="merchant-product-list">
                        {visibleProducts.map(product => (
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
                    {totalProductPages > 1 ? (
                      <nav aria-label="Paginación del catálogo" className="merchant-pagination">
                        <button
                          className="button button-outline"
                          disabled={visibleProductPage === 1}
                          onClick={() => setProductPage(visibleProductPage - 1)}
                          type="button"
                        >
                          Anterior
                        </button>
                        <span>
                          Página {visibleProductPage} de {totalProductPages}
                        </span>
                        <button
                          className="button button-outline"
                          disabled={visibleProductPage === totalProductPages}
                          onClick={() => setProductPage(visibleProductPage + 1)}
                          type="button"
                        >
                          Siguiente
                        </button>
                      </nav>
                    ) : null}
                  </>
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
                  La dirección y las coordenadas guardadas se muestran aquí. Tus clientes las usan para encontrar la tienda y calcular la distancia.
                </p>
                <div className="merchant-location-card">
                  <div>
                    <p className="eyebrow">DIRECCIÓN DEL LOCAL</p>
                    <strong>{storeProfile.address || 'Dirección pendiente'}</strong>
                    <p>
                      {[storeProfile.locality, storeProfile.city, storeProfile.department]
                        .filter(Boolean)
                        .join(', ') || 'Completa la ubicación desde Perfil de la carnicería.'}
                    </p>
                  </div>
                  <div>
                    <p className="eyebrow">UBICACIÓN EN EL MAPA</p>
                    {hasSavedLocation ? (
                      <>
                        <p>
                          {Number(storeProfile.latitude).toFixed(6)}, {Number(storeProfile.longitude).toFixed(6)}
                        </p>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${storeProfile.latitude}&mlon=${storeProfile.longitude}#map=16/${storeProfile.latitude}/${storeProfile.longitude}`}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Ver ubicación en el mapa
                        </a>
                      </>
                    ) : (
                      <p>Aún no hay coordenadas guardadas para esta tienda.</p>
                    )}
                  </div>
                </div>
                <button
                  className="button button-primary"
                  disabled={savingLocation}
                  onClick={saveCurrentStoreLocation}
                  type="button"
                >
                  {savingLocation
                    ? 'Guardando ubicación…'
                    : hasSavedLocation
                      ? 'Actualizar ubicación desde el local'
                      : 'Usar ubicación actual del local'}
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
                  <div className="merchant-store-media">
                    <section className="merchant-store-media-card" aria-label="Foto de perfil">
                      <h3>Foto de perfil</h3>
                      <div className="merchant-store-logo">
                        {logoPreview ? (
                          <img alt={`Foto de perfil de ${storeProfile.store_name}`} src={logoPreview} />
                        ) : (
                          <div className="merchant-store-logo-placeholder">Sin imagen</div>
                        )}
                        <div className="merchant-store-logo-controls">
                          <label className="merchant-logo-picker">
                            Seleccionar foto
                            <input
                              accept="image/jpeg,image/png,image/webp"
                              onChange={event => {
                                setLogoFile(event.target.files?.[0] || null);
                                event.target.value = '';
                              }}
                              disabled={savingProfile}
                              type="file"
                            />
                          </label>
                          <small>JPG, PNG o WebP · máximo 5 MB. Se guarda con el perfil.</small>
                        </div>
                      </div>
                    </section>
                    <section className="merchant-store-media-card" aria-label="Banner de la tienda">
                      <h3>Banner del catálogo</h3>
                      <div className="merchant-store-banner-content">
                        {bannerPreview ? (
                          <img
                            alt={`Banner de ${storeProfile.store_name}`}
                            className="merchant-store-banner-preview"
                            src={bannerPreview}
                          />
                        ) : (
                          <div className="merchant-store-banner-placeholder">Sin banner</div>
                        )}
                        <div className="merchant-store-logo-controls">
                          <label className="merchant-logo-picker">
                            Seleccionar banner
                            <input
                              accept="image/jpeg,image/png,image/webp"
                              onChange={event => {
                                setBannerFile(event.target.files?.[0] || null);
                                event.target.value = '';
                              }}
                              disabled={savingProfile}
                              type="file"
                            />
                          </label>
                          <small>JPG, PNG o WebP · máximo 5 MB. Se guarda con el perfil.</small>
                        </div>
                      </div>
                    </section>
                  </div>
                  <div className="merchant-store-preview">
                    <p className="eyebrow">VISTA PREVIA DEL CATÁLOGO</p>
                    <StoreHero
                      bannerUrl={bannerPreview}
                      description={storeProfile.description}
                      logoUrl={logoPreview}
                      slogan={storeProfile.slogan}
                      titleAs="h2"
                    />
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
                      Lema del catálogo
                      <input
                        maxLength={160}
                        onChange={event => setStoreProfile(current => ({
                          ...current,
                          slogan: event.target.value
                        }))}
                        placeholder="Tu próximo corte empieza aquí."
                        value={storeProfile.slogan}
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
                      {savingProfile ? 'Guardando…' : 'Guardar perfil y cambios'}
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
