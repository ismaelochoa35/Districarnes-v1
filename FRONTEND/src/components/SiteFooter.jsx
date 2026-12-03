import { Link } from 'react-router-dom';
import logo from '../../assets/logos/Logo blanco de distribución alimentaria.png';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <img alt="" className="footer-brand-mark" src={logo} />
          <div className="footer-brand-copy">
            <strong>Districarnes</strong>
            <small>Solución Integral en Distribución</small>
          </div>
        </div>
        <div className="footer-links">
          <div className="footer-section">
            <h4>Explorar</h4>
            <Link to="/explorar">Buscar carnicerías</Link>
          </div>
          <div className="footer-section">
            <h4>Nosotros</h4>
            <a href="#">Sobre Districarnes</a>
            <Link to="/?acceso=login">Para carniceros</Link>
          </div>
          <div className="footer-section">
            <h4>Legal</h4>
            <a href="#">Términos</a>
            <a href="#">Privacidad</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <p>© 2026 Districarnes IMO. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
