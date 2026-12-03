import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { requestJson } from '../lib/api.js';
import { formatMoney, formatQuantity } from '../lib/formatters.js';
import porkImage from '../../assets/meats/cerdo.jpg';
import fishImage from '../../assets/meats/pescado.jpg';
import chickenImage from '../../assets/meats/pollo.jpg';
import beefImage from '../../assets/meats/res.jpg';
import offalImage from '../../assets/meats/visceras.jpg';

const CATEGORY_IMAGES = {
  Res: beefImage,
  Cerdo: porkImage,
  Pollo: chickenImage,
  Pescado: fishImage,
  Vísceras: offalImage
};
const TRACKING_INTERVAL_MS = 8000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ORDER_STATUS_LABELS = {
  recibido: 'Recibido',
  confirmado: 'Confirmado',
  preparando: 'En preparación',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};
const PAYMENT_STATUS_LABELS = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  reembolsado: 'Reembolsado'
};

function trackingStorageKey(slug) {
  return `districarnes:order:${slug}`;
}

function productImage(product) {
  if (product.image_url && /^https?:\/\//i.test(product.image_url)) return product.image_url;
  return CATEGORY_IMAGES[product.category] || beefImage;
}

function quantityStep(product) {
  return product.unit === 'unidad' ? 1 : 0.5;
}

function formatCartQuantity(quantity, unit) {
  const formattedQuantity = formatQuantity(quantity);
  if (unit === 'kg') return `${formattedQuantity} kg`;
  if (unit === 'lb') return `${formattedQuantity} lb`;
  return `${formattedQuantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
}

function formatQuantityEquivalent(quantity, unit) {
  return unit === 'kg' && quantity === 0.5 ? '(500 g)' : '';
}

export default function StorePage() {
  const { slug = '' } = useParams();
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activeCategory, setActiveCategory] = useState('Todas');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderReceipt, setOrderReceipt] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [trackingError, setTrackingError] = useState('');

  useEffect(() => {
    setCart({});
    setActiveCategory('Todas');
    setSearch('');
    setCustomerName('');
    setOrderNotes('');
    setSubmittingOrder(false);
    setOrderError('');
    setOrderReceipt(null);
    setTrackingError('');
    try {
      const savedCode = window.localStorage.getItem(trackingStorageKey(slug));
      if (savedCode && UUID_PATTERN.test(savedCode)) {
        setTrackingOrder({ slug, trackingCode: savedCode });
      } else {
        if (savedCode) window.localStorage.removeItem(trackingStorageKey(slug));
        setTrackingOrder(null);
      }
    } catch {
      setTrackingOrder(null);
      setTrackingError('No pudimos recuperar el seguimiento guardado en este navegador.');
    }
  }, [slug]);

  useEffect(() => {
    if (!trackingOrder || trackingOrder.slug !== slug) return undefined;

    let active = true;
    let timeoutId;
    const controller = new AbortController();
    const storageKey = trackingStorageKey(slug);

    async function refreshOrderStatus() {
      try {
        const receipt = await requestJson(
          `/api/v1/stores/${encodeURIComponent(slug)}/orders/${trackingOrder.trackingCode}`,
          { signal: controller.signal }
        );
        if (!active) return;
        setOrderReceipt(receipt);
        setTrackingError('');
        if (!['entregado', 'cancelado'].includes(receipt.status)) {
          timeoutId = window.setTimeout(refreshOrderStatus, TRACKING_INTERVAL_MS);
        }
      } catch (requestError) {
        if (!active || requestError.name === 'AbortError') return;
        if (requestError.status === 404) {
          setTrackingOrder(null);
          setOrderReceipt(null);
          setTrackingError('No encontramos ese pedido. Revisa el código de seguimiento.');
          try {
            window.localStorage.removeItem(storageKey);
          } catch {
            setTrackingError('No encontramos ese pedido y no se pudo borrar el seguimiento local.');
          }
          return;
        }
        setTrackingError(
          requestError.message || 'No se pudo actualizar el estado. Volveremos a intentarlo.'
        );
        timeoutId = window.setTimeout(refreshOrderStatus, TRACKING_INTERVAL_MS);
      }
    }

    refreshOrderStatus();
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [slug, trackingOrder]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setCatalog(null);
    setError('');

    requestJson(`/api/v1/stores/${encodeURIComponent(slug)}/catalog`, {
      signal: controller.signal
    })
      .then(setCatalog)
      .catch(requestError => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'No se pudo conectar con el catálogo.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [slug, reloadKey]);

  const categories = useMemo(
    () => ['Todas', ...(catalog?.categories || []).map(category => category.name)],
    [catalog]
  );
  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es');
    return (catalog?.products || []).filter(product => {
      const matchesCategory = activeCategory === 'Todas' || product.category === activeCategory;
      const searchText = `${product.name} ${product.cut || ''} ${product.category}`.toLocaleLowerCase('es');
      return matchesCategory && searchText.includes(normalizedSearch);
    });
  }, [activeCategory, catalog, search]);

  const cartEntries = Object.values(cart);
  const estimatedTotal = cartEntries.reduce(
    (total, entry) => total + Number(entry.product.price) * entry.quantity,
    0
  );

  function addProduct(product) {
    setCart(current => {
      const existing = current[product.id];
      return {
        ...current,
        [product.id]: {
          product,
          quantity: existing
            ? existing.quantity + quantityStep(product)
            : quantityStep(product)
        }
      };
    });
  }

  function adjustQuantity(productId, direction) {
    setCart(current => {
      const entry = current[productId];
      if (!entry) return current;
      const step = quantityStep(entry.product);
      const quantity = Math.max(step, entry.quantity + step * direction);
      return { ...current, [productId]: { ...entry, quantity } };
    });
  }

  function removeProduct(productId) {
    setCart(current => {
      const updated = { ...current };
      delete updated[productId];
      return updated;
    });
  }

  async function submitOrder(event) {
    event.preventDefault();
    setSubmittingOrder(true);
    setOrderError('');
    setTrackingError('');

    try {
      const receipt = await requestJson(
        `/api/v1/stores/${encodeURIComponent(slug)}/orders`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_name: customerName,
            notes: orderNotes || null,
            items: cartEntries.map(({ product, quantity }) => ({
              product_id: product.id,
              quantity
            }))
          })
        }
      );
      setOrderReceipt(receipt);
      setTrackingOrder({ slug, trackingCode: receipt.tracking_code });
      try {
        window.localStorage.setItem(
          trackingStorageKey(slug),
          receipt.tracking_code
        );
      } catch {
        setTrackingError('Pedido guardado, pero no se pudo conservar su seguimiento en este navegador.');
      }
      setCart({});
      setCustomerName('');
      setOrderNotes('');
    } catch (requestError) {
      setOrderError(requestError.message || 'No pudimos registrar tu pedido.');
    } finally {
      setSubmittingOrder(false);
    }
  }

  function scrollToOrder() {
    document.getElementById('pedido')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="page-shell">
      <SiteHeader
        actionLabel="Ver carnicerías"
        actionTo="/explorar"
        cartCount={cartEntries.length}
        onCartClick={scrollToOrder}
      />
      <div className="container">
        <main className="catalog-page">
          <Link className="button button-outline catalog-back" to="/explorar">
            ← Volver al directorio
          </Link>
          <section className="catalog-hero">
            <div>
              <p className="eyebrow">ELIGE A TU GUSTO</p>
              <h1>Tu próximo corte empieza aquí.</h1>
              <p>Explora nuestro menú y arma tu pedido con calma.</p>
            </div>
            <span aria-hidden="true" className="catalog-hero-mark">
              <img alt="" src="/favicon-white.png" />
            </span>
          </section>

          <div className="notice">
            Envía tu pedido para recibir un turno de atención de hoy. El pago se realiza en la carnicería.
          </div>

          {loading ? (
            <div className="feedback-card state-card" role="status">Cargando el menú…</div>
          ) : error ? (
            <div className="feedback-card state-card" role="alert">
              <h2>No pudimos cargar el menú</h2>
              <p>{error}</p>
              <button className="button button-primary" onClick={() => setReloadKey(key => key + 1)} type="button">
                Intentar de nuevo
              </button>
              <Link className="text-link" to="/explorar">Volver al directorio</Link>
            </div>
          ) : (
            <>
              <div className="catalog-heading">
                <div>
                  <p className="eyebrow">NUESTRO MENÚ</p>
                  <h2>{catalog?.store.name || 'Carnes frescas'}</h2>
                </div>
                <label className="search-field">
                  <span className="sr-only">Buscar productos</span>
                  <input
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Buscar un corte"
                    type="search"
                    value={search}
                  />
                </label>
              </div>

              <div aria-label="Filtrar por categoría" className="category-list">
                {categories.map(category => (
                  <button
                    aria-pressed={activeCategory === category}
                    className={`category-chip${activeCategory === category ? ' is-selected' : ''}`}
                    key={category}
                    onClick={() => setActiveCategory(category)}
                    type="button"
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="catalog-layout">
                <section aria-label="Productos" className="product-section">
                  <p aria-live="polite" className="result-count">
                    {visibleProducts.length} {visibleProducts.length === 1 ? 'producto' : 'productos'}
                  </p>
                  <div className="product-grid">
                    {visibleProducts.map(product => (
                      <article className="product-card" key={product.id}>
                        <img
                          alt={`${product.category}: ${product.name}`}
                          className="product-image"
                          loading="lazy"
                          src={productImage(product)}
                        />
                        <div className="product-info">
                          <p className="product-category">{product.category}</p>
                          <h3>{product.name}</h3>
                          {product.cut ? <p className="product-cut">{product.cut}</p> : null}
                          <p className="product-price">
                            {formatMoney(product.price)}
                            <span> / {product.unit}</span>
                          </p>
                          <button
                            className="button button-primary product-add"
                            disabled={submittingOrder}
                            onClick={() => addProduct(product)}
                            type="button"
                          >
                            Agregar al pedido
                          </button>
                        </div>
                      </article>
                    ))}
                    {visibleProducts.length === 0 ? (
                      <p className="empty-message">No encontramos productos para esa búsqueda.</p>
                    ) : null}
                  </div>
                </section>

                <aside aria-labelledby="order-title" className="order-panel" id="pedido">
                  <p className="eyebrow">TU SELECCIÓN</p>
                  <div className="order-heading">
                    <h2 id="order-title">Mi pedido</h2>
                    <span className="count-badge">{cartEntries.length}</span>
                  </div>
                  {cartEntries.length === 0 ? (
                    <p className="empty-message">Todavía no agregas productos.</p>
                  ) : (
                    <ul className="cart-list">
                      {cartEntries.map(({ product, quantity }) => (
                        <li className="cart-item" key={product.id}>
                          <div className="cart-product">
                            <strong>{product.name}</strong>
                            <span>{formatMoney(product.price)} por {product.unit}</span>
                            <span className="cart-subtotal">
                              Subtotal estimado: {formatMoney(Number(product.price) * quantity)}
                            </span>
                          </div>
                          <div aria-label={`Cantidad de ${product.name}`} className="quantity-controls" role="group">
                            <button
                              aria-label={`Disminuir cantidad de ${product.name}`}
                              disabled={submittingOrder}
                              onClick={() => adjustQuantity(product.id, -1)}
                              type="button"
                            >
                              −
                            </button>
                            <span className="quantity-value">{formatCartQuantity(quantity, product.unit)}</span>
                            <button
                              aria-label={`Aumentar cantidad de ${product.name}`}
                              disabled={submittingOrder}
                              onClick={() => adjustQuantity(product.id, 1)}
                              type="button"
                            >
                              +
                            </button>
                            {formatQuantityEquivalent(quantity, product.unit) ? (
                              <span className="quantity-equivalent">
                                {formatQuantityEquivalent(quantity, product.unit)}
                              </span>
                            ) : null}
                            <button
                              aria-label={`Quitar ${product.name}`}
                              className="remove-item"
                              disabled={submittingOrder}
                              onClick={() => removeProduct(product.id)}
                              type="button"
                            >
                              Quitar
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!orderReceipt ? (
                    <>
                      <div className="total-row">
                        <span>Total estimado</span>
                        <strong>{formatMoney(estimatedTotal)}</strong>
                      </div>
                      <p className="weight-note">
                        El valor final puede variar según el peso exacto al preparar tu pedido.
                      </p>
                    </>
                  ) : null}
                  {orderReceipt ? (
                    <section className="order-receipt">
                      <p className="eyebrow">ESTADO DE TU PEDIDO</p>
                      <strong className="receipt-turn">{orderReceipt.turn_number}</strong>
                      <p
                        aria-live="polite"
                        className={`receipt-status status-${orderReceipt.status}`}
                        role="status"
                      >
                        Estado: {ORDER_STATUS_LABELS[orderReceipt.status] || orderReceipt.status}
                      </p>
                      <p>
                        Este estado se actualiza automáticamente mientras mantienes abierta esta página.
                      </p>
                      <p className="receipt-tracking">
                        Código de seguimiento: <code>{orderReceipt.tracking_code}</code>
                      </p>
                      <h3 className="receipt-items-title">Lo que pediste</h3>
                      <ul className="receipt-items">
                        {(orderReceipt.items || []).map((item, index) => (
                          <li key={`${item.name}-${index}`}>
                            <span>
                              <strong>{item.name}</strong>
                              <span>{formatCartQuantity(Number(item.quantity), item.unit)}</span>
                            </span>
                            <strong>{formatMoney(item.subtotal)}</strong>
                          </li>
                        ))}
                      </ul>
                      <p>
                        Total estimado: <strong>{formatMoney(orderReceipt.estimated_total)}</strong>
                      </p>
                      <p>
                        Pago: {PAYMENT_STATUS_LABELS[orderReceipt.payment_status] || orderReceipt.payment_status}.
                        {' '}Realiza el pago en la carnicería.
                      </p>
                    </section>
                  ) : null}
                  {trackingError ? (
                    <p className="order-error" role="alert">{trackingError}</p>
                  ) : null}
                  {cartEntries.length > 0 ? (
                    <form className="order-form" onSubmit={submitOrder}>
                      <h3>Datos para tu pedido</h3>
                      <label>
                        Nombre
                        <input
                          autoComplete="name"
                          maxLength={120}
                          minLength={2}
                          onChange={event => setCustomerName(event.target.value)}
                          required
                          value={customerName}
                        />
                      </label>
                      <label>
                        Nota para la carnicería (opcional)
                        <textarea
                          maxLength={500}
                          onChange={event => setOrderNotes(event.target.value)}
                          rows={3}
                          value={orderNotes}
                        />
                      </label>
                      {orderError ? <p className="order-error" role="alert">{orderError}</p> : null}
                      <button
                        className="button button-primary"
                        disabled={submittingOrder}
                        type="submit"
                      >
                        {submittingOrder ? 'Registrando pedido…' : 'Enviar pedido y obtener turno'}
                      </button>
                    </form>
                  ) : null}
                </aside>
              </div>
            </>
          )}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
