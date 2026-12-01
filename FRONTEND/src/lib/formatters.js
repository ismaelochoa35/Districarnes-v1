const moneyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
});

const quantityFormatter = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 3
});

export function formatMoney(value) {
  return moneyFormatter.format(Number(value));
}

export function formatQuantity(value) {
  return quantityFormatter.format(value);
}
