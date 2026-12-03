# Paleta de Colores - Districarnes IMO

## Colores Principales (5 colores RGB)

| Nombre | RGB | Hex | Uso |
|--------|-----|-----|-----|
| Color 1 | 37, 9, 2 | `#250902` | Texto principal, fondos oscuros, encabezados |
| Color 2 | 56, 4, 14 | `#38040e` | Gradientes oscuros, detalles |
| Color 3 | 100, 13, 20 | `#640d14` | Acentos, efectos gradiente |
| Color 4 | 128, 14, 19 | `#800e13` | Estado hover de botones |
| Color 5 | 173, 40, 49 | `#ad2831` | Color principal, botones, badges, elementos destacados |

## Variables CSS

Solo las 5 variables de color principales más los neutros básicos:

```css
:root {
  /* Paleta principal RGB (37,9,2 | 56,4,14 | 100,13,20 | 128,14,19 | 173,40,49) */
  --color-1: #250902;
  --color-2: #38040e;
  --color-3: #640d14;
  --color-4: #800e13;
  --color-5: #ad2831;

  /* Colores neutros básicos (necesarios) */
  --white: #fff;
  --black: #000;
}
```

## Reglas de Uso

1. **Solo usar los 5 colores principales** — No crear variables derivadas
2. **Blanco y negro puros** — Solo para casos donde es estrictamente necesario (fondos de botones, texto sobre fondos de color)
3. **Colores neutros** — Para bordes, fondos claros, texto secundario, usar valores directos en hex
4. **Transparencias** — Usar `rgba()` solo cuando sea necesario para sombras o overlays
5. **Gradientes** — Crear inline usando los 5 colores principales

## Ejemplos de Uso

```css
/* Botón primario */
.button-primary {
  background: var(--color-5);
  color: var(--white);
}

/* Gradiente de hero */
.home-hero {
  background: linear-gradient(135deg, #fff5f2 0%, #f8e8e0 100%);
}

/* Texto principal */
h1, h2, h3 {
  color: var(--color-1);
}

/* Borde de tarjeta */
.product-card {
  border: 1px solid #e8e0da;
}
```

## Modificación de la Paleta

Para modificar la paleta:
1. Editar los 5 colores principales en `src/styles.css` en el `:root`
2. Probar cambios en modo desarrollo (`pnpm dev` o Docker Compose)
3. Verificar contraste y accesibilidad
4. Actualizar este documento
