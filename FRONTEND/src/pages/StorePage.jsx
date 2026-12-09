import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter.jsx';
import StoreHero from '../components/StoreHero.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { useToast } from '../components/Toast.jsx';
import { requestJson, resolveApiResource } from '../lib/api.js';
import { formatMoney, formatQuantity } from '../lib/formatters.js';
import { readSessionDraft, writeSessionDraft } from '../lib/sessionDrafts.js';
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
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};
const PAYMENT_STATUS_LABELS = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  reembolsado: 'Reembolsado'
};
const PAYMENT_METHOD_LABELS = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia'
};

function trackingStorageKey(slug) {
  return `districarnes:order:${slug}`;
}

function readTrackingCodes(slug) {
  try {
    const storedValue = window.localStorage.getItem(trackingStorageKey(slug));
    if (!storedValue) return [];
    if (UUID_PATTERN.test(storedValue)) return [storedValue];

    const parsedValue = JSON.parse(storedValue);
    if (!Array.isArray(parsedValue)) return [];
    return [...new Set(parsedValue.filter(code => typeof code === 'string' && UUID_PATTERN.test(code)))];
  } catch (storageError) {
    console.warn('No se pudo recuperar el historial de pedidos.', storageError);
    return [];
  }
}

function storeDraftKey(slug) {
  return `store-page:${slug}`;
}

function formatTurnDate(value) {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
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

function hasPaymentConfirmation(order) {
  return ['pagado', 'reembolsado'].includes(order.payment_status);
}

function OrderReceiptDetails({
  order,
  open,
  onToggle,
  onPaymentProofOpen,
  onRefresh,
  onCancel
}) {
  const [cancelFormOpen, setCancelFormOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const canCancelOrder = ['recibido', 'confirmado'].includes(order.status)
    && order.payment_status === 'pendiente';

  useEffect(() => {
    setCancelFormOpen(false);
    setCancelReason('');
    setCancelError('');
  }, [order.tracking_code]);

  async function submitCancellation(event) {
    event.preventDefault();
    setCancelSubmitting(true);
    setCancelError('');
    try {
      await onCancel(order, cancelReason.trim());
      setCancelFormOpen(false);
      setCancelReason('');
    } catch (requestError) {
      setCancelError(requestError.message || 'No se pudo cancelar el pedido.');
    } finally {
      setCancelSubmitting(false);
    }
  }

  return (
    <details
      className="order-history-detail"
      onToggle={event => onToggle(event.currentTarget.open)}
      open={open}
    >
      <summary>Detalle del turno {order.turn_number}</summary>
      <section className="order-receipt">
        <div className="receipt-overview">
          <div>
            <p className="eyebrow">DETALLE DEL PEDIDO</p>
            <strong className="receipt-turn">{order.turn_number}</strong>
          </div>
          <div className="receipt-overview-info">
            {formatTurnDate(order.turn_date) ? (
              <p>Fecha del turno: {formatTurnDate(order.turn_date)}</p>
            ) : null}
            <p
              aria-live="polite"
              className={`receipt-status status-${order.status}`}
              role="status"
            >
              Estado: {ORDER_STATUS_LABELS[order.status] || order.status}
            </p>
            <p className="receipt-live-note">
              El estado se actualiza automáticamente mientras mantienes abierta esta página.
            </p>
            <p className="receipt-tracking">
              Código de seguimiento: <code>{order.tracking_code}</code>
            </p>
          </div>
        </div>
        <div className="receipt-items-block">
          <h3 className="receipt-items-title">Lo que pediste</h3>
          <ul className="receipt-items">
            {(order.items || []).map((item, index) => (
              <li key={`${item.name}-${index}`}>
                <span>
                  <strong>{item.name}</strong>
                  <span>{formatCartQuantity(Number(item.quantity), item.unit)}</span>
                </span>
                <strong>{formatMoney(item.subtotal)}</strong>
              </li>
            ))}
          </ul>
          <p className="receipt-total">
            Total estimado: <strong>{formatMoney(order.estimated_total)}</strong>
          </p>
        </div>
        <div className="receipt-payment-block">
          <p>
            Pago: {PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}.
            {order.payment_method
              ? ` Forma de pago: ${PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}.`
              : order.payment_status === 'pendiente'
                ? ' Realiza el pago en la carnicería.'
                : ''}
          </p>
          {order.cancellation_reason ? (
            <p className="order-cancellation-reason">
              <strong>Motivo de cancelación:</strong> {order.cancellation_reason}
            </p>
          ) : null}
          {order.payment_proof_url ? (
            <button
              className="receipt-payment-proof"
              onClick={onPaymentProofOpen}
              type="button"
            >
              <img
                alt="Soporte adjunto del pago"
                src={resolveApiResource(order.payment_proof_url)}
              />
              Ver soporte del pago
            </button>
          ) : null}
          <button
            className="button button-outline receipt-refresh"
            onClick={onRefresh}
            type="button"
          >
            Actualizar estado y soporte
          </button>
          {canCancelOrder && !cancelFormOpen ? (
            <button
              className="button button-outline order-cancel-button"
              onClick={() => setCancelFormOpen(true)}
              type="button"
            >
              Cancelar pedido
            </button>
          ) : null}
          {canCancelOrder && cancelFormOpen ? (
            <form className="order-cancel-form" onSubmit={submitCancellation}>
              <p>
                Puedes cancelar antes de que comience la preparación y mientras no esté pagado.
              </p>
              <label>
                Motivo de cancelación
                <textarea
                  maxLength={300}
                  minLength={5}
                  onChange={event => {
                    setCancelReason(event.target.value);
                    setCancelError('');
                  }}
                  required
                  value={cancelReason}
                />
              </label>
              {cancelError ? <p className="order-error" role="alert">{cancelError}</p> : null}
              <div className="order-cancel-actions">
                <button
                  className="button button-outline"
                  disabled={cancelSubmitting}
                  onClick={() => setCancelFormOpen(false)}
                  type="button"
                >
                  Volver
                </button>
                <button
                  className="button button-outline order-cancel-button"
                  disabled={cancelSubmitting}
                  type="submit"
                >
                  {cancelSubmitting ? 'Cancelando…' : 'Confirmar cancelación'}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      </section>
    </details>
  );
}

export default function StorePage() {
  const { slug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToast();
  const [savedDraft] = useState(() => readSessionDraft(storeDraftKey(slug), {}));
  const [initialTrackingCodes] = useState(() => readTrackingCodes(slug));
  const savedCart = savedDraft.cart
    && typeof savedDraft.cart === 'object'
    && !Array.isArray(savedDraft.cart)
    ? savedDraft.cart
    : {};
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activeCategory, setActiveCategory] = useState(savedDraft.activeCategory || 'Todas');
  const [search, setSearch] = useState(savedDraft.search || '');
  const [cart, setCart] = useState(savedCart);
  const [customerName, setCustomerName] = useState(savedDraft.customerName || '');
  const [customerEmail, setCustomerEmail] = useState('');
  const [orderNotes, setOrderNotes] = useState(savedDraft.orderNotes || '');
  const [draftSlug, setDraftSlug] = useState(slug);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderReceipt, setOrderReceipt] = useState(null);
  const [orderHistory, setOrderHistory] = useState([]);
  const [recoveredOrders, setRecoveredOrders] = useState([]);
  const [orderDetailsOpen, setOrderDetailsOpen] = useState(true);
  const [trackingCodes, setTrackingCodes] = useState(initialTrackingCodes);
  const [trackingSlug, setTrackingSlug] = useState(slug);
  const [trackingOrder, setTrackingOrder] = useState(
    initialTrackingCodes[0]
      ? { slug, storeName: '', trackingCode: initialTrackingCodes[0] }
      : null
  );
  const [trackingError, setTrackingError] = useState('');
  const [trackingRefresh, setTrackingRefresh] = useState(0);
  const [orderHistoryOpen, setOrderHistoryOpen] = useState(false);
  const [historyEmail, setHistoryEmail] = useState('');
  const [historyTrackingCodesInput, setHistoryTrackingCodesInput] = useState('');
  const [historyCode, setHistoryCode] = useState('');
  const [historyCodeRequested, setHistoryCodeRequested] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyMessage, setHistoryMessage] = useState('');
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderModalPendingCode, setOrderModalPendingCode] = useState(null);
  const [paymentProofOpen, setPaymentProofOpen] = useState(false);

  useEffect(() => {
    if (!paymentProofOpen && !orderHistoryOpen && !orderModalOpen) return undefined;

    function closeOnEscape(event) {
      if (event.key !== 'Escape') return;
      if (paymentProofOpen) {
        setPaymentProofOpen(false);
      } else if (orderHistoryOpen) {
        setOrderHistoryOpen(false);
      } else {
        setOrderModalOpen(false);
        setOrderModalPendingCode(null);
      }
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [orderHistoryOpen, orderModalOpen, paymentProofOpen]);

  useEffect(() => {
    const draft = readSessionDraft(storeDraftKey(slug), {});
    setCart(
      draft.cart && typeof draft.cart === 'object' && !Array.isArray(draft.cart)
        ? draft.cart
        : {}
    );
    setActiveCategory(draft.activeCategory || 'Todas');
    setSearch(draft.search || '');
    setCustomerName(draft.customerName || '');
    setCustomerEmail('');
    setOrderNotes(draft.orderNotes || '');
    setDraftSlug(slug);
    setSubmittingOrder(false);
    setOrderError('');
    setOrderReceipt(null);
    setOrderDetailsOpen(true);
    setTrackingError('');
    setOrderHistoryOpen(false);
    setOrderModalOpen(false);
    setOrderModalPendingCode(null);
    setPaymentProofOpen(false);
    const savedCodes = readTrackingCodes(slug);
    setTrackingCodes(savedCodes);
    setOrderHistory([]);
    setRecoveredOrders([]);
    setHistoryEmail('');
    setHistoryTrackingCodesInput('');
    setHistoryCode('');
    setHistoryCodeRequested(false);
    setHistoryBusy(false);
    setHistoryError('');
    setHistoryMessage('');
    setTrackingSlug(slug);
    setTrackingOrder(
      savedCodes[0] ? { slug, storeName: '', trackingCode: savedCodes[0] } : null
    );
  }, [slug]);

  useEffect(() => {
    const trackingCode = searchParams.get('pedido');
    if (!trackingCode) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('pedido');
    setSearchParams(nextParams, { replace: true });
    if (!UUID_PATTERN.test(trackingCode)) {
      setTrackingError('El enlace de seguimiento no contiene un código válido.');
      return;
    }
    setTrackingOrder({
      slug,
      storeName: catalog?.store.name || '',
      trackingCode
    });
    setTrackingCodes(current => [
      trackingCode,
      ...current.filter(code => code !== trackingCode)
    ]);
    setTrackingSlug(slug);
    setOrderModalPendingCode(trackingCode);
    setOrderModalOpen(true);
    setOrderHistoryOpen(false);
  }, [catalog?.store.name, searchParams, setSearchParams, slug]);

  useEffect(() => {
    if (trackingSlug !== slug) return;
    try {
      if (trackingCodes.length) {
        window.localStorage.setItem(
          trackingStorageKey(slug),
          JSON.stringify(trackingCodes)
        );
      } else {
        window.localStorage.removeItem(trackingStorageKey(slug));
      }
    } catch (storageError) {
      console.warn('No se pudo guardar el historial de pedidos.', storageError);
      setTrackingError('No pudimos guardar el historial de pedidos en este navegador.');
    }
  }, [slug, trackingCodes, trackingSlug]);

  useEffect(() => {
    if (trackingSlug !== slug || trackingCodes.length === 0) {
      setOrderHistory([]);
      return undefined;
    }

    let active = true;
    const controller = new AbortController();
    async function loadOrderHistory() {
      try {
        const results = await Promise.all(trackingCodes.map(async trackingCode => {
          try {
            return await requestJson(
              `/api/v1/stores/${encodeURIComponent(slug)}/orders/${trackingCode}`,
              { signal: controller.signal }
            );
          } catch (requestError) {
            if (requestError.status === 404) return null;
            throw requestError;
          }
        }));
        if (!active) return;
        const availableOrders = results.filter(Boolean);
        setOrderHistory(availableOrders);
        const availableCodes = new Set(availableOrders.map(order => order.tracking_code));
        if (availableCodes.size !== trackingCodes.length) {
          setTrackingCodes(current => current.filter(code => availableCodes.has(code)));
        }
      } catch (requestError) {
        if (!active || requestError.name === 'AbortError') return;
        setTrackingError(
          requestError.message || 'No pudimos cargar el historial de pedidos.'
        );
      }
    }

    loadOrderHistory();
    return () => {
      active = false;
      controller.abort();
    };
  }, [slug, trackingCodes, trackingRefresh, trackingSlug]);

  useEffect(() => {
    if (draftSlug !== slug) return;
    writeSessionDraft(storeDraftKey(slug), {
      activeCategory,
      search,
      cart,
      customerName,
      orderNotes
    });
  }, [activeCategory, cart, customerName, draftSlug, orderNotes, search, slug]);

  useEffect(() => {
    if (!trackingOrder) return undefined;

    let active = true;
    let timeoutId;
    const controller = new AbortController();
    async function refreshOrderStatus() {
      try {
        const receipt = await requestJson(
          `/api/v1/stores/${encodeURIComponent(trackingOrder.slug)}/orders/${trackingOrder.trackingCode}`,
          { signal: controller.signal }
        );
        if (!active) return;
        const updatedReceipt = {
          ...receipt,
          store_slug: trackingOrder.slug,
          store_name: trackingOrder.storeName || catalog?.store.name || ''
        };
        setOrderReceipt(updatedReceipt);
        setOrderHistory(current => current.map(order => (
          order.tracking_code === receipt.tracking_code ? { ...order, ...updatedReceipt } : order
        )));
        setRecoveredOrders(current => current.map(order => (
          order.tracking_code === receipt.tracking_code ? { ...order, ...updatedReceipt } : order
        )));
        setTrackingError('');
        if (
          orderModalOpen
          && orderModalPendingCode === receipt.tracking_code
          && hasPaymentConfirmation(updatedReceipt)
        ) {
          setOrderModalOpen(false);
          setOrderModalPendingCode(null);
          setOrderDetailsOpen(true);
          setOrderHistoryOpen(true);
        }
        if (!['entregado', 'cancelado'].includes(updatedReceipt.status)) {
          timeoutId = window.setTimeout(refreshOrderStatus, TRACKING_INTERVAL_MS);
        }
      } catch (requestError) {
        if (!active || requestError.name === 'AbortError') return;
        if (requestError.status === 404) {
          setTrackingOrder(null);
          setOrderReceipt(null);
          if (trackingOrder.slug === slug) {
            setTrackingCodes(current => current.filter(
              code => code !== trackingOrder.trackingCode
            ));
          }
          setTrackingError('No encontramos ese pedido. Revisa el código de seguimiento.');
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
  }, [catalog?.store.name, orderModalOpen, orderModalPendingCode, slug, trackingOrder, trackingRefresh]);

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
  const ordersByTrackingCode = new Map(
    [...orderHistory, ...recoveredOrders].map(order => [order.tracking_code, order])
  );
  const displayedOrders = [...ordersByTrackingCode.values()].map(order => (
    order.tracking_code === orderReceipt?.tracking_code
      ? { ...order, ...orderReceipt }
      : order
  ));
  if (
    orderReceipt
    && !displayedOrders.some(order => order.tracking_code === orderReceipt.tracking_code)
  ) {
    displayedOrders.unshift(orderReceipt);
  }
  const displayedOrderHistory = displayedOrders.filter(
    order => hasPaymentConfirmation(order) || order.status === 'cancelado'
  );
  const pendingOrders = displayedOrders.filter(
    order => !hasPaymentConfirmation(order) && order.status !== 'cancelado'
  );
  const enteredTrackingCodes = historyTrackingCodesInput
    .split(/[,\s;]+/)
    .filter(Boolean);
  const invalidTrackingCodes = enteredTrackingCodes.filter(
    code => !UUID_PATTERN.test(code)
  );
  const recoveryTrackingCodes = [
    ...new Set([
      ...trackingCodes,
      ...displayedOrders.map(order => order.tracking_code),
      ...enteredTrackingCodes.filter(code => UUID_PATTERN.test(code))
    ])
  ]
    .slice(0, 50);
  const selectedHistoryOrder = displayedOrderHistory.find(
    order => order.tracking_code === orderReceipt?.tracking_code
  ) || displayedOrderHistory[0] || pendingOrders.find(
    order => order.tracking_code === orderReceipt?.tracking_code
  ) || pendingOrders[0] || null;
  const selectedPendingOrder = pendingOrders.find(
    order => order.tracking_code === orderReceipt?.tracking_code
  ) || pendingOrders[0] || null;
  const estimatedTotal = cartEntries.reduce(
    (total, entry) => total + Number(entry.product.price) * entry.quantity,
    0
  );

  function addProduct(product) {
    setOrderDetailsOpen(false);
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
            customer_email: customerEmail,
            notes: orderNotes || null,
            items: cartEntries.map(({ product, quantity }) => ({
              product_id: product.id,
              quantity
            }))
          })
        }
      );
      showToast(receipt.notification_warnings?.length
        ? `Pedido creado. ${receipt.notification_warnings.join(' ')}`
        : 'Pedido creado exitosamente. Revisa el resumen de tu pedido.');
      setOrderReceipt(receipt);
      setOrderDetailsOpen(true);
      setTrackingOrder({
        slug,
        storeName: catalog?.store.name || '',
        trackingCode: receipt.tracking_code
      });
      setTrackingCodes(current => [
        receipt.tracking_code,
        ...current.filter(code => code !== receipt.tracking_code)
      ]);
      setTrackingSlug(slug);
      setOrderHistory(current => [
        receipt,
        ...current.filter(order => order.tracking_code !== receipt.tracking_code)
      ]);
      setCart({});
      setOrderNotes('');
      setOrderModalPendingCode(receipt.tracking_code);
      setOrderModalOpen(true);
      setOrderHistoryOpen(false);
    } catch (requestError) {
      setOrderError(requestError.message || 'No pudimos registrar tu pedido.');
    } finally {
      setSubmittingOrder(false);
    }
  }

  function openOrderModal() {
    setOrderError('');
    setOrderHistoryOpen(false);
    if (pendingOrders.length > 0) {
      const pendingOrder = pendingOrders[0];
      setOrderReceipt(pendingOrder);
      setOrderDetailsOpen(true);
      setOrderModalPendingCode(pendingOrder.tracking_code);
      setTrackingOrder({
        slug: pendingOrder.store_slug || slug,
        storeName: pendingOrder.store_name || catalog?.store.name || '',
        trackingCode: pendingOrder.tracking_code
      });
    } else {
      setOrderModalPendingCode(null);
    }
    setOrderModalOpen(true);
  }

  function openOrderHistory() {
    setHistoryError('');
    setHistoryMessage('');
    setHistoryEmail(current => current || customerEmail);
    if (selectedHistoryOrder) {
      setOrderReceipt(selectedHistoryOrder);
      setOrderDetailsOpen(true);
      setTrackingOrder({
        slug: selectedHistoryOrder.store_slug || slug,
        storeName: selectedHistoryOrder.store_name || catalog?.store.name || '',
        trackingCode: selectedHistoryOrder.tracking_code
      });
    }
    setOrderModalOpen(false);
    setOrderModalPendingCode(null);
    setOrderHistoryOpen(true);
  }

  async function requestHistoryAccessCode(event) {
    event.preventDefault();
    if (invalidTrackingCodes.length) {
      setHistoryError('Revisa los códigos: pega el UUID completo del enlace de seguimiento.');
      return;
    }
    setHistoryBusy(true);
    setHistoryError('');
    setHistoryMessage('');
    try {
      const result = await requestJson('/api/v1/customer/orders/access-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: historyEmail,
          tracking_codes: recoveryTrackingCodes
        })
      });
      setHistoryCodeRequested(true);
      setHistoryMessage(result.message);
    } catch (requestError) {
      setHistoryError(requestError.message || 'No se pudo enviar el código.');
    } finally {
      setHistoryBusy(false);
    }
  }

  async function verifyHistoryAccessCode(event) {
    event.preventDefault();
    if (invalidTrackingCodes.length) {
      setHistoryError('Revisa los códigos: pega el UUID completo del enlace de seguimiento.');
      return;
    }
    setHistoryBusy(true);
    setHistoryError('');
    setHistoryMessage('');
    try {
      const orders = await requestJson('/api/v1/customer/orders/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: historyEmail,
          code: historyCode,
          tracking_codes: recoveryTrackingCodes
        })
      });
      setRecoveredOrders(orders);
      setHistoryMessage(
        orders.length
          ? `Encontramos ${orders.length} ${orders.length === 1 ? 'pedido' : 'pedidos'} asociados a este correo.`
          : 'No encontramos pedidos asociados a este correo.'
      );
      setHistoryCode('');
    } catch (requestError) {
      setHistoryError(requestError.message || 'No se pudo verificar el código.');
    } finally {
      setHistoryBusy(false);
    }
  }

  async function cancelCustomerOrder(order, reason) {
    const storeSlug = order.store_slug || trackingOrder?.slug || slug;
    const result = await requestJson(
      `/api/v1/stores/${encodeURIComponent(storeSlug)}/orders/${order.tracking_code}/cancel`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      }
    );
    const cancellation = {
      status: 'cancelado',
      cancellation_reason: result.cancellation_reason
    };
    setOrderReceipt(current => (
      current?.tracking_code === order.tracking_code
        ? { ...current, ...cancellation }
        : current
    ));
    setOrderHistory(current => current.map(existing => (
      existing.tracking_code === order.tracking_code
        ? { ...existing, ...cancellation }
        : existing
    )));
    setRecoveredOrders(current => current.map(existing => (
      existing.tracking_code === order.tracking_code
        ? { ...existing, ...cancellation }
        : existing
    )));
    setTrackingOrder({
      slug: storeSlug,
      storeName: order.store_name || catalog?.store.name || '',
      trackingCode: order.tracking_code
    });
    setTrackingRefresh(current => current + 1);
    setTrackingError('');
    showToast(result.notification_warnings?.length
      ? `Pedido cancelado. ${result.notification_warnings.join(' ')}`
      : `El turno ${order.turn_number} fue cancelado.`);
  }

  const storeLogoUrl = catalog?.store.logo_url
    ? resolveApiResource(catalog.store.logo_url)
    : null;
  const storeBannerUrl = catalog?.store.banner_url
    ? resolveApiResource(catalog.store.banner_url)
    : null;

  return (
    <div className="page-shell">
      <SiteHeader
        actionLabel="Ver carnicerías"
        actionTo="/explorar"
        cartCount={cartEntries.length}
        historyCount={displayedOrderHistory.length}
        pendingOrderCount={pendingOrders.length}
        onCartClick={openOrderModal}
        onHistoryClick={openOrderHistory}
      />
      <div className="container">
        <main className="catalog-page">
          <Link className="button button-outline catalog-back" to="/explorar">
            ← Volver al directorio
          </Link>
          <StoreHero
            bannerUrl={storeBannerUrl}
            description={catalog?.store.description}
            logoUrl={storeLogoUrl}
            slogan={catalog?.store.slogan}
          />

          <div className="notice">
            Cada pedido recibe un turno independiente. Puedes recuperar tus pedidos desde cualquier dispositivo con el correo usado al comprar.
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

              </div>
            </>
          )}
        </main>
      </div>
      {orderModalOpen ? (
        <div
          className="order-modal"
          onClick={event => {
            if (event.target === event.currentTarget) {
              setOrderModalOpen(false);
              setOrderModalPendingCode(null);
            }
          }}
        >
          <aside
            aria-labelledby="order-title"
            aria-modal="true"
            className="order-panel order-dialog"
            id="pedido"
            role="dialog"
          >
            <p className="eyebrow">TU SELECCIÓN</p>
            <div className="order-heading">
              <h2 id="order-title">Mi pedido</h2>
              <span className="count-badge">{cartEntries.length}</span>
              <button
                autoFocus
                className="order-modal-close"
                onClick={() => {
                  setOrderModalOpen(false);
                  setOrderModalPendingCode(null);
                }}
                type="button"
              >
                Cerrar
              </button>
            </div>
            {pendingOrders.length > 0 ? (
              <section aria-labelledby="pending-orders-title" className="pending-orders">
                <div className="pending-orders-heading">
                  <div>
                    <p className="eyebrow">FALTA CONFIRMAR EL PAGO</p>
                    <h3 id="pending-orders-title">Pedidos pendientes</h3>
                  </div>
                  <span className="count-badge">{pendingOrders.length}</span>
                </div>
                <p className="pending-orders-note">
                  Estos pedidos pasarán al historial cuando la carnicería confirme el pago.
                </p>
                <div className="order-history-list">
                  {pendingOrders.map(order => (
                    <button
                      aria-current={order.tracking_code === selectedPendingOrder?.tracking_code ? 'true' : undefined}
                      className="order-history-item"
                      key={order.tracking_code}
                      onClick={() => {
                        setOrderReceipt(order);
                        setOrderDetailsOpen(true);
                        setOrderModalPendingCode(order.tracking_code);
                        setTrackingOrder({
                          slug: order.store_slug || slug,
                          storeName: order.store_name || catalog?.store.name || '',
                          trackingCode: order.tracking_code
                        });
                        setTrackingError('');
                      }}
                      type="button"
                    >
                      <strong>
                        Turno {order.turn_number}
                        {formatTurnDate(order.turn_date) ? ` · ${formatTurnDate(order.turn_date)}` : ''}
                      </strong>
                      <span>
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                        {' · '}
                        {PAYMENT_STATUS_LABELS[order.payment_status] || 'Por confirmar'}
                      </span>
                      <span>Total: {formatMoney(order.estimated_total)}</span>
                    </button>
                  ))}
                </div>
                {selectedPendingOrder ? (
                  <OrderReceiptDetails
                    onCancel={cancelCustomerOrder}
                    onPaymentProofOpen={() => setPaymentProofOpen(true)}
                    onRefresh={() => setTrackingRefresh(current => current + 1)}
                    onToggle={setOrderDetailsOpen}
                    open={orderDetailsOpen}
                    order={selectedPendingOrder}
                  />
                ) : null}
              </section>
            ) : null}
            {cartEntries.length === 0 ? (
              <p className="empty-message">Todavía no agregas productos a este pedido.</p>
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
            {cartEntries.length > 0 ? (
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
                  Correo electrónico
                  <input
                    autoComplete="email"
                    maxLength={254}
                    onChange={event => setCustomerEmail(event.target.value)}
                    required
                    type="email"
                    value={customerEmail}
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
      ) : null}
      {orderHistoryOpen ? (
        <div
          className="order-history-modal"
          onClick={event => {
            if (event.target === event.currentTarget) setOrderHistoryOpen(false);
          }}
        >
          <section
            aria-labelledby="order-history-title"
            aria-modal="true"
            className="order-history-dialog"
            role="dialog"
          >
            <div className="order-history-heading">
              <div className="order-history-title-group">
                <div>
                  <p className="eyebrow">TUS PEDIDOS ANTERIORES Y ACTUALES</p>
                  <h2 id="order-history-title">Historial de compras</h2>
                </div>
                <span className="count-badge">{displayedOrderHistory.length}</span>
              </div>
              <button
                autoFocus
                className="order-history-close"
                onClick={() => setOrderHistoryOpen(false)}
                type="button"
              >
                Cerrar
              </button>
            </div>
            <section aria-label="Recuperar pedidos por correo" className="order-history-access">
              <p>
                Ingresa el correo que usaste al comprar. Si tus pedidos antiguos no aparecen en este navegador, pega sus códigos de seguimiento (el valor después de <code>pedido=</code>, puedes separar varios con coma). Al verificar el correo, vincularemos esos pedidos.
              </p>
              <form className="order-form" onSubmit={historyCodeRequested ? verifyHistoryAccessCode : requestHistoryAccessCode}>
                <label>
                  Correo electrónico
                  <input
                    autoComplete="email"
                    maxLength={254}
                    onChange={event => {
                      setHistoryEmail(event.target.value);
                      setHistoryCodeRequested(false);
                      setHistoryCode('');
                      setRecoveredOrders([]);
                      setHistoryMessage('');
                    }}
                    required
                    type="email"
                    value={historyEmail}
                  />
                </label>
                <label>
                  Códigos de seguimiento antiguos (opcional)
                  <input
                    autoComplete="off"
                    maxLength={2000}
                    onChange={event => {
                      setHistoryTrackingCodesInput(event.target.value);
                      setHistoryError('');
                    }}
                    placeholder="Pega uno o más UUID de seguimiento"
                    type="text"
                    value={historyTrackingCodesInput}
                  />
                </label>
                {historyCodeRequested ? (
                  <label>
                    Código de 6 dígitos
                    <input
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      maxLength={6}
                      onChange={event => setHistoryCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                      pattern="\d{6}"
                      required
                      value={historyCode}
                    />
                  </label>
                ) : null}
                {historyError ? <p className="order-error" role="alert">{historyError}</p> : null}
                {historyMessage ? <p className="history-access-message" role="status">{historyMessage}</p> : null}
                <button className="button button-primary" disabled={historyBusy} type="submit">
                  {historyBusy
                    ? 'Procesando…'
                    : historyCodeRequested
                      ? 'Verificar código y recuperar'
                      : 'Enviar código de acceso'}
                </button>
                {historyCodeRequested ? (
                  <button
                    className="text-link history-access-resend"
                    disabled={historyBusy}
                    onClick={requestHistoryAccessCode}
                    type="button"
                  >
                    Reenviar código
                  </button>
                ) : null}
              </form>
            </section>
            {pendingOrders.length > 0 ? (
              <>
                <h3 className="order-history-section-title">Pedidos en curso</h3>
                <div className="order-history-list">
                  {pendingOrders.map(order => (
                    <button
                      aria-current={order.tracking_code === orderReceipt?.tracking_code ? 'true' : undefined}
                      className="order-history-item"
                      key={order.tracking_code}
                      onClick={() => {
                        setOrderReceipt(order);
                        setOrderDetailsOpen(true);
                        setTrackingOrder({
                          slug: order.store_slug || slug,
                          storeName: order.store_name || catalog?.store.name || '',
                          trackingCode: order.tracking_code
                        });
                        setTrackingError('');
                      }}
                      type="button"
                    >
                      <strong>
                        {order.store_name ? `${order.store_name} · ` : ''}
                        Turno {order.turn_number}
                        {formatTurnDate(order.turn_date) ? ` · ${formatTurnDate(order.turn_date)}` : ''}
                      </strong>
                      <span>
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                        {' · '}
                        {PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}
                      </span>
                      <span>Total: {formatMoney(order.estimated_total)}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            {displayedOrderHistory.length > 0 ? (
              <div className="order-history-list">
                {displayedOrderHistory.map(order => (
                  <button
                    aria-current={order.tracking_code === orderReceipt?.tracking_code ? 'true' : undefined}
                    className="order-history-item"
                    key={order.tracking_code}
                    onClick={() => {
                      setOrderReceipt(order);
                      setOrderDetailsOpen(true);
                      setTrackingOrder({
                        slug: order.store_slug || slug,
                        storeName: order.store_name || catalog?.store.name || '',
                        trackingCode: order.tracking_code
                      });
                      setTrackingError('');
                    }}
                    type="button"
                  >
                    <strong>
                      {order.store_name ? `${order.store_name} · ` : ''}
                      Turno {order.turn_number}
                      {formatTurnDate(order.turn_date) ? ` · ${formatTurnDate(order.turn_date)}` : ''}
                    </strong>
                    <span>
                      {ORDER_STATUS_LABELS[order.status] || order.status}
                      {' · '}
                      {PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}
                      {order.payment_method
                        ? ` · ${PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}`
                        : ''}
                    </span>
                    <span>Total: {formatMoney(order.estimated_total)}</span>
                  </button>
                ))}
              </div>
            ) : null}
            {selectedHistoryOrder ? (
              <OrderReceiptDetails
                onCancel={cancelCustomerOrder}
                onPaymentProofOpen={() => setPaymentProofOpen(true)}
                onRefresh={() => setTrackingRefresh(current => current + 1)}
                onToggle={setOrderDetailsOpen}
                open={orderDetailsOpen}
                order={selectedHistoryOrder}
              />
            ) : null}
            {trackingError ? (
              <p className="order-error" role="alert">{trackingError}</p>
            ) : null}
          </section>
        </div>
      ) : null}
      {paymentProofOpen && orderReceipt?.payment_proof_url ? (
        <div
          className="payment-proof-modal"
          onClick={event => {
            if (event.target === event.currentTarget) setPaymentProofOpen(false);
          }}
        >
          <section
            aria-label="Soporte de pago del pedido"
            aria-modal="true"
            className="payment-proof-dialog"
            role="dialog"
          >
            <button
              autoFocus
              className="payment-proof-close"
              onClick={() => setPaymentProofOpen(false)}
              type="button"
            >
              Cerrar
            </button>
            <img
              alt="Soporte de pago del pedido ampliado"
              src={resolveApiResource(orderReceipt.payment_proof_url)}
            />
          </section>
        </div>
      ) : null}
      <SiteFooter />
    </div>
  );
}
