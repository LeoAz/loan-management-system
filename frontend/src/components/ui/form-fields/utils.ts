export function formatCurrency(value: number, locale = 'fr-FR', currency = 'XOF'): string {
  return new Intl.NumberFormat(locale, {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value).replace(/\u202f/g, ' ') + ' ' + currency;
}
