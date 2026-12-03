import { Link } from 'react-router-dom';
import logo from '../../assets/logos/Logo blanco de distribución alimentaria.png';

export default function SiteHeader({
  actionLabel = 'Explorar carnicerías',
  actionTo = '/explorar',
  onActionClick,
  cartCount,
  onCartClick
}) {
  return (
    <header className="site-header">
      <div className="container">
        <Link aria-label="Districarnes IMO, inicio" className="site-brand" to="/">
          <img alt="" className="brand-mark" src={logo} />
          <span className="brand-copy">
            <strong>Districarnes</strong>
            <small>Solución Integral en Distribución</small>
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
