import type { ComplaintStatus } from '../types';

export const statusLabels: Record<ComplaintStatus, string> = {
  pending: 'En attente',
  approved: 'Approuvée',
  rejected: 'Rejetée',
};

export const statusVariants: Record<ComplaintStatus, 'warning' | 'success' | 'destructive'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'destructive',
};
