const DEFAULT_SLOGAN = 'Tu próximo corte empieza aquí.';
const DEFAULT_DESCRIPTION = 'Explora nuestro menú y arma tu pedido con calma.';

export default function StoreHero({
  bannerUrl,
  description,
  logoUrl,
  slogan,
  titleAs = 'h1'
}) {
  const Heading = titleAs;

  return (
    <section
      aria-label={titleAs === 'h1' ? undefined : 'Vista previa del catálogo'}
      className={`catalog-hero${bannerUrl ? ' has-store-banner' : ''}`}
      style={bannerUrl
        ? { '--catalog-banner-image': `url("${bannerUrl}")` }
        : undefined}
    >
      <div>
        <p className="eyebrow">ELIGE A TU GUSTO</p>
        <Heading>{slogan?.trim() || DEFAULT_SLOGAN}</Heading>
        <p>{description?.trim() || DEFAULT_DESCRIPTION}</p>
      </div>
      <span
        aria-hidden="true"
        className={`catalog-hero-mark${logoUrl ? ' has-store-logo' : ''}`}
      >
        <img alt="" src={logoUrl || '/favicon-white.png'} />
      </span>
    </section>
  );
}
