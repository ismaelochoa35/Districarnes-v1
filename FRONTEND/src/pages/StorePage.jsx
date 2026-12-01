import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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

function productImage(product) {
  if (product.image_url && /^https?:\/\//i.test(product.image_url)) return product.image_url;
  return CATEGORY_IMAGES[product.category] || beefImage;
}

function quantityStep(product) {
  return product.unit === 'unidad' ? 1 : 0.5;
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

  useEffect(() => {
    setCart({});
    setActiveCategory('Todas');
    setSearch('');
  }, [slug]);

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

  function scrollToOrder() {
    document.getElementById('pedido')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="page-shell">
      <div className="container">
        <SiteHeader
          actionLabel="Ver carnicerías"
          actionTo="/explorar"
          cartCount={cartEntries.length}
          onCartClick={scrollToOrder}
        />
        <main className="catalog-page">
          <section className="catalog-hero">
            <div>
              <p className="eyebrow">ELIGE A TU GUSTO</p>
              <h1>Tu próximo corte empieza aquí.</h1>
              <p>Explora nuestro menú y arma tu pedido con calma.</p>
            </div>
            <span aria-hidden="true" className="catalog-hero-mark">IMO</span>
          </section>

          <div className="notice">
            El catálogo está conectado al inventario. Los pedidos y pagos en línea se habilitarán en una siguiente etapa.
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
                            <span>{formatMoney(product.price)} / {product.unit}</span>
                            <span className="cart-subtotal">
                              Subtotal estimado: {formatMoney(Number(product.price) * quantity)}
                            </span>
                          </div>
                          <div className="quantity-controls">
                            <button
                              aria-label={`Disminuir cantidad de ${product.name}`}
                              onClick={() => adjustQuantity(product.id, -1)}
                              type="button"
                            >
                              −
                            </button>
                            <span>{formatQuantity(quantity)}</span>
                            <button
                              aria-label={`Aumentar cantidad de ${product.name}`}
                              onClick={() => adjustQuantity(product.id, 1)}
                              type="button"
                            >
                              +
                            </button>
                            <button
                              aria-label={`Quitar ${product.name}`}
                              className="remove-item"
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
                  <div className="total-row">
                    <span>Total estimado</span>
                    <strong>{formatMoney(estimatedTotal)}</strong>
                  </div>
                  <p className="weight-note">
                    El valor final puede variar según el peso exacto al preparar tu pedido.
                  </p>
                  <button className="button button-disabled" disabled type="button">
                    Pedidos y pagos: próxima etapa
                  </button>
                </aside>
              </div>
            </>
          )}
        </main>
        <footer className="site-footer">Districarnes IMO · Menú digital</footer>
      </div>
    </div>
  );
}
