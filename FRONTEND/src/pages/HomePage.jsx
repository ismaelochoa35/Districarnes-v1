import { Link } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader.jsx';

const steps = [
  ['01', 'Encuentra', 'Busca carnicerías disponibles en tu zona.'],
  ['02', 'Explora', 'Mira categorías, cortes y precios sin crear una cuenta.'],
  ['03', 'Elige', 'Prepara tu selección y consulta el menú con calma.']
];

export default function HomePage() {
  return (
    <div className="page-shell">
      <div className="container">
        <SiteHeader />
        <main>
          <section className="home-hero">
            <div className="home-hero-copy">
              <p className="eyebrow">CARNES FRESCAS, MÁS FÁCIL</p>
              <h1>Tu próxima compra empieza cerca de ti.</h1>
              <p className="hero-description">
                Encuentra carnicerías, explora sus productos y elige con calma.
                Puedes consultar los catálogos sin registrarte.
              </p>
              <Link className="button button-primary" to="/explorar">
                Encontrar carnicerías
              </Link>
              <p className="hero-hint">Busca por zona o selecciona un punto en el mapa.</p>
            </div>
            <aside className="home-highlight">
              <span aria-hidden="true" className="meat-symbol">🥩</span>
              <h2>Compra a tu manera</h2>
              <p>Descubre opciones de tu zona en un solo lugar.</p>
              <span className="highlight-badge">Sin cuenta para explorar</span>
            </aside>
          </section>

          <section aria-labelledby="steps-title" className="steps-section">
            <p className="eyebrow centered">ASÍ DE SIMPLE</p>
            <h2 className="section-heading centered" id="steps-title">De tu zona a tu mesa</h2>
            <div className="steps-grid">
              {steps.map(([number, title, description]) => (
                <article className="step-card" key={number}>
                  <span className="step-number">{number}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="merchant-banner">
            <div>
              <h2>¿Tienes una carnicería?</h2>
              <p>
                Estamos preparando el registro para que cada negocio administre su propio
                catálogo y sus pedidos.
              </p>
            </div>
            <span>Registro de negocios: siguiente etapa</span>
          </section>
        </main>
        <footer className="site-footer">Districarnes IMO · Explora sin crear una cuenta</footer>
      </div>
    </div>
  );
}
