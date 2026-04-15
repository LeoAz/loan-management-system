export const formatAmount = (amount: number | string | null | undefined, currency: string = 'XOF'): string => {
  if (amount === null || amount === undefined) return `0 ${currency}`;
  
  const num = Number(amount);
  const formatted = num.toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    useGrouping: true,
  }).replace(/\u202f/g, ' ');
  
  return `${formatted} ${currency}`;
};

export const formatNumber = (num: number | string | null | undefined): string => {
  if (num === null || num === undefined) return '0';
  
  return Number(num).toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    useGrouping: true,
  }).replace(/\u202f/g, ' ');
};

export const formatDate = (date: string | Date | null | undefined): string => {
  if (!date) return 'N/A';
  
  try {
    return new Date(date).toLocaleDateString('fr-FR');
  } catch {
    return 'N/A';
  }
};
