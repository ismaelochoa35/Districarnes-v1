import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import MerchantAccessModal from '../components/MerchantAccessModal.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import beefImage from '../../assets/meats/res.jpg';
import porkImage from '../../assets/meats/cerdo.jpg';
import { clearSessionDraft, readSessionDraft, writeSessionDraft } from '../lib/sessionDrafts.js';

const steps = [
  [
    '01',
    'Encuentra',
    'Explora las carnicerías publicadas en el directorio.',
    <svg key="find" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
  ],
  [
    '02',
    'Explora',
    'Consulta las categorías, cortes y precios de cada catálogo.',
    <svg key="explore" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
  ],
  [
    '03',
    'Elige',
    'Revisa el menú digital y arma tu selección antes de decidir.',
    <svg key="choose" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
  ]
];

const benefits = [
  {
    icon: <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    title: 'Información a la vista',
    description: 'Consulta categorías, cortes y precios publicados por cada negocio.'
  },
  {
    icon: <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
    title: 'Ubicación disponible',
    description: 'Consulta la dirección y el mapa cuando la carnicería haya registrado su ubicación.'
  },
  {
    icon: <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
    title: 'Consulta sin registro',
    description: 'Explora los catálogos públicos sin crear una cuenta.'
  }
];

export default function HomePage() {
  const [savedModalDraft] = useState(() => readSessionDraft('merchant-modal-state', {}));
  const [merchantModalOpen, setMerchantModalOpen] = useState(savedModalDraft.open === true);
  const [merchantModalMode, setMerchantModalMode] = useState(savedModalDraft.mode || 'login');
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (merchantModalOpen) {
      writeSessionDraft('merchant-modal-state', {
        open: true,
        mode: merchantModalMode
      });
    } else {
      clearSessionDraft('merchant-modal-state');
    }
  }, [merchantModalMode, merchantModalOpen]);

  useEffect(() => {
    const requestedMode = searchParams.get('acceso');
    if (requestedMode !== 'login' && requestedMode !== 'register') return;

    setMerchantModalMode(requestedMode);
    setMerchantModalOpen(true);
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete('acceso');
    setSearchParams(nextSearchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  function openMerchantModal(mode) {
    setMerchantModalMode(mode);
    setMerchantModalOpen(true);
  }

  return (
    <div className="page-shell">
      <SiteHeader />
      <div className="container">
        <main>
          <section className="home-hero">
            <div className="home-hero-text">
              <p className="eyebrow">LA TRADICIÓN EN TU PUERTA</p>
              <h1>Carnicerías y catálogos, todo en un lugar</h1>
              <p className="hero-description">
                Explora el directorio y revisa los cortes y precios publicados
                por cada carnicería, sin crear una cuenta.
              </p>
              <div className="hero-actions">
                <Link className="button button-primary" to="/explorar">
                  Buscar carnicerías
                </Link>
                <p className="hero-hint">Sin registro · Catálogos públicos</p>
              </div>
            </div>
            <div className="home-hero-image">
              <img alt="Corte de carne fresca" className="hero-meat-image" src={beefImage} />
            </div>
          </section>

          <section aria-labelledby="steps-title" className="steps-section">
            <p className="eyebrow centered">¿CÓMO FUNCIONA?</p>
            <h2 className="section-heading centered" id="steps-title">Así funciona</h2>
            <div className="steps-grid">
              {steps.map(([number, title, description, icon]) => (
                <article className="step-card" key={number}>
                  <span className="step-number">{number}</span>
                  <div className="step-icon">{icon}</div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="benefits-title" className="benefits-section">
            <p className="eyebrow centered">VENTAJAS DEL DIRECTORIO</p>
            <h2 className="section-heading centered" id="benefits-title">Explora con más claridad</h2>
            <div className="benefits-grid">
              {benefits.map((benefit, index) => (
                <article className="benefit-card" key={index}>
                  <div className="benefit-icon">{benefit.icon}</div>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="merchant-promo-title" className="promo-banner">
            <div className="promo-content">
              <span className="promo-kicker">
                <span aria-hidden="true" className="promo-kicker-dot" />
                PARA CARNICERÍAS
              </span>
              <h2 id="merchant-promo-title">Tu tienda, más cerca de tus clientes</h2>
              <p>
                Publica tu catálogo y organiza los pedidos de tu carnicería desde
                un solo lugar.
              </p>
              <ul className="promo-benefits">
                <li>
                  <svg aria-hidden="true" viewBox="0 0 20 20">
                    <path d="m5 10 3.2 3.2L15.5 6" />
                  </svg>
                  Catálogo digital
                </li>
                <li>
                  <svg aria-hidden="true" viewBox="0 0 20 20">
                    <path d="m5 10 3.2 3.2L15.5 6" />
                  </svg>
                  Pedidos organizados por turno
                </li>
              </ul>
              <div className="merchant-access-actions">
                <button
                  className="promo-tag promo-tag-secondary"
                  onClick={() => openMerchantModal('login')}
                  type="button"
                >
                  Ingresar
                </button>
                <button
                  className="promo-tag promo-tag-primary"
                  onClick={() => openMerchantModal('register')}
                  type="button"
                >
                  Crear cuenta
                </button>
              </div>
            </div>
            <div aria-hidden="true" className="merchant-promo-visual">
              <div className="merchant-promo-photo-frame">
                <img className="merchant-promo-photo" src={porkImage} alt="" />
                <div className="merchant-promo-photo-shade" />
                <div className="merchant-promo-photo-caption">
                  <span>HECHO PARA TU NEGOCIO</span>
                  <strong>Tu tienda, más visible</strong>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
      <SiteFooter />
      <MerchantAccessModal
        onClose={() => setMerchantModalOpen(false)}
        initialMode={merchantModalMode}
        open={merchantModalOpen}
      />
    </div>
  );
}
