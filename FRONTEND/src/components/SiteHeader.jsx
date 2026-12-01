import { Link } from 'react-router-dom';

export default function SiteHeader({
  actionLabel = 'Explorar carnicerías',
  actionTo = '/explorar',
  cartCount,
  onCartClick
}) {
  return (
    <header className="site-header">
      <Link aria-label="Districarnes IMO, inicio" className="site-brand" to="/">
        <span aria-hidden="true" className="brand-mark">IMO</span>
        <span className="brand-copy">
          <strong>Districarnes</strong>
          <small>Compra cerca, elige con calma</small>
        </span>
      </Link>
      {onCartClick ? (
        <button
          aria-label={`Ver pedido, ${cartCount} ${cartCount === 1 ? 'producto' : 'productos'}`}
          className="button button-outline header-cart"
          onClick={onCartClick}
          type="button"
        >
          Mi pedido <span className="count-badge">{cartCount}</span>
        </button>
      ) : (
        <Link className="button button-outline header-action" to={actionTo}>
          {actionLabel}
        </Link>
      )}
    </header>
  );
}
