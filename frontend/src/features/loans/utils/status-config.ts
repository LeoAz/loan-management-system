import type { LoanStatus } from '../types';

export interface StatusConfig {
  label: string;
  bar: string;
  badge: string;
  dot: string;
}

export const STATUS_CONFIG: Record<LoanStatus | string, StatusConfig> = {
  creation: {
    label: 'Création',
    bar: 'bg-gradient-to-b from-orange-400 to-orange-500',
    badge: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100',
    dot: 'bg-orange-500',
  },
  submitted: {
    label: 'Soumis',
    bar: 'bg-gradient-to-b from-blue-400 to-blue-500',
    badge: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
    dot: 'bg-blue-500',
  },
  validated: {
    label: 'Validé',
    bar: 'bg-gradient-to-b from-emerald-400 to-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    dot: 'bg-emerald-500',
  },
  rejected: {
    label: 'Rejeté',
    bar: 'bg-gradient-to-b from-red-400 to-red-500',
    badge: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100',
    dot: 'bg-red-500',
  },
  closed: {
    label: 'Clos',
    bar: 'bg-gradient-to-b from-slate-400 to-slate-500',
    badge: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
    dot: 'bg-slate-500',
  },
  terminated: {
    label: 'Résilié',
    bar: 'bg-gradient-to-b from-gray-400 to-gray-500',
    badge: 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100',
    dot: 'bg-gray-500',
  },
} as const;

export const getStatusConfig = (status: LoanStatus | string): StatusConfig => {
  return STATUS_CONFIG[status] || {
    label: status,
    bar: 'bg-gradient-to-b from-gray-400 to-gray-500',
    badge: 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100',
    dot: 'bg-gray-500',
  };
};

export const REPAYMENT_STATUS_LABELS: Record<string, string> = {
  active: 'En cours',
  completed: 'Soldé',
  overdue: 'En retard',
  not_started: 'Non commencé',
};
