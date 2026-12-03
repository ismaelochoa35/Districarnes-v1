import { Link } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';

export default function NotFoundPage() {
  return (
    <div className="page-shell">
      <div className="container">
        <SiteHeader />
        <main className="feedback-card not-found">
          <p className="eyebrow">PÁGINA NO ENCONTRADA</p>
          <h1>Este enlace no existe.</h1>
          <p>Regresa al inicio o explora las carnicerías disponibles.</p>
          <Link className="button button-primary" to="/">Ir al inicio</Link>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
