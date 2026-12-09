import { Link } from 'react-router-dom';
import logo from '../../assets/logos/Logo blanco de distribución alimentaria.png';

export default function SiteHeader({
  actionLabel = 'Explorar carnicerías',
  actionTo = '/explorar',
  onActionClick,
  cartCount,
  pendingOrderCount = 0,
  onCartClick,
  historyCount = 0,
  onHistoryClick
}) {
  return (
    <header className={`site-header${onCartClick ? ' site-header-with-cart' : ''}`}>
      <div className="container">
        <Link aria-label="Districarnes IMO, inicio" className="site-brand" to="/">
          <img alt="" className="brand-mark" src={logo} />
          <span className="brand-copy">
            <strong>Districarnes</strong>
            <small>Solución Integral en Distribución</small>
          </span>
        </Link>
        {onCartClick ? (
          <div className="header-actions">
            {onHistoryClick ? (
              <button
                aria-label={`Ver historial de compras, ${historyCount} ${historyCount === 1 ? 'pedido' : 'pedidos'}`}
                className="button button-outline header-history"
                onClick={onHistoryClick}
                type="button"
              >
                <span className="header-history-full">Historial</span>
                <span aria-hidden="true" className="header-history-short">Hist.</span>
                <span className="count-badge">{historyCount}</span>
              </button>
            ) : null}
            <button
              aria-label={`Ver pedido, ${cartCount} ${cartCount === 1 ? 'producto' : 'productos'}${pendingOrderCount > 0
                ? `, ${pendingOrderCount} ${pendingOrderCount === 1 ? 'pedido pendiente' : 'pedidos pendientes'}`
                : ''}`}
              className="button button-outline header-cart"
              onClick={onCartClick}
              type="button"
            >
              Mi pedido <span className="count-badge">{cartCount || pendingOrderCount}</span>
            </button>
          </div>
        ) : onActionClick ? (
          <button
            className="button button-outline header-action"
            onClick={onActionClick}
            type="button"
          >
            {actionLabel}
          </button>
        ) : (
          <Link className="button button-outline header-action" to={actionTo}>
            {actionLabel}
          </Link>
        )}
      </div>
    </header>
  );
}
